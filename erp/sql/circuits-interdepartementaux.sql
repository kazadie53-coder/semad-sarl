begin;

-- Circuit interdepartemental SEMAD : suivi, transmission et historique sans doublon.
create sequence if not exists public.erp_interdepartement_seq;

create table if not exists public.erp_interdepartement_dossiers (
 id uuid primary key default gen_random_uuid(),
 reference text not null unique default ('SEMAD-FLUX-'||to_char(current_date,'YYYY')||'-'||lpad(nextval('public.erp_interdepartement_seq')::text,6,'0')),
 nature text not null check (char_length(trim(nature)) between 3 and 100),
 titre text not null check (char_length(trim(titre)) between 3 and 180),
 description text not null check (char_length(trim(description)) between 8 and 3000),
 priorite text not null default 'Normale' check (priorite in ('Normale','Urgente','Critique')),
 departement_origine uuid not null references public.erp_departements(id),
 departement_courant uuid not null references public.erp_departements(id),
 cree_par uuid not null references public.erp_agents(id),
 statut text not null default 'Transmis' check (statut in ('Transmis','En cours','Terminé','Rejeté')),
 echeance date,
 cree_le timestamptz not null default now(),
 termine_le timestamptz,
 modifie_le timestamptz not null default now(),
 check (departement_origine <> departement_courant)
);

create table if not exists public.erp_interdepartement_etapes (
 id bigint generated always as identity primary key,
 dossier_id uuid not null references public.erp_interdepartement_dossiers(id),
 action text not null check(action in ('Création','Prise en charge','Transmission','Clôture','Rejet')),
 auteur uuid not null references public.erp_agents(id),
 departement_source uuid references public.erp_departements(id),
 departement_destination uuid references public.erp_departements(id),
 commentaire text,
 cree_le timestamptz not null default now()
);
create index if not exists erp_interdepartement_courant_idx on public.erp_interdepartement_dossiers(departement_courant,statut);
create index if not exists erp_interdepartement_etapes_dossier_idx on public.erp_interdepartement_etapes(dossier_id,cree_le);

create or replace function public.erp_interdepartement_identite()
returns uuid language sql stable security definer set search_path='' as $$
 select a.departement_id from public.erp_agents a where a.id=auth.uid() and a.actif=true
$$;

create or replace function public.erp_interdepartement_direction()
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(public.erp_agent_actif() and (public.erp_a_role('DG') or public.erp_a_role('ADMIN')),false)
$$;

create or replace function public.erp_interdepartement_visibilite(p_origine uuid,p_courant uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.erp_interdepartement_direction() or
  (public.erp_interdepartement_identite() is not null and
   (p_origine=public.erp_interdepartement_identite() or p_courant=public.erp_interdepartement_identite()))
$$;

alter table public.erp_interdepartement_dossiers enable row level security;
alter table public.erp_interdepartement_etapes enable row level security;
revoke all on public.erp_interdepartement_dossiers, public.erp_interdepartement_etapes from anon,authenticated;
grant select on public.erp_interdepartement_dossiers,public.erp_interdepartement_etapes to authenticated;

drop policy if exists interdepartement_dossier_lecture on public.erp_interdepartement_dossiers;
create policy interdepartement_dossier_lecture on public.erp_interdepartement_dossiers for select to authenticated
 using(public.erp_interdepartement_visibilite(departement_origine,departement_courant));

drop policy if exists interdepartement_etape_lecture on public.erp_interdepartement_etapes;
create policy interdepartement_etape_lecture on public.erp_interdepartement_etapes for select to authenticated
 using(exists(select 1 from public.erp_interdepartement_dossiers d where d.id=dossier_id
 and public.erp_interdepartement_visibilite(d.departement_origine,d.departement_courant)));

-- Seule la RPC peut créer un dossier : les services ne modifient pas directement la destination ou le statut.
create or replace function public.erp_interdepartement_creer(
 p_nature text,p_titre text,p_description text,p_destination uuid,p_priorite text default 'Normale',p_echeance date default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare d uuid; ident uuid;begin
 d:=public.erp_interdepartement_identite();
 if d is null then raise exception 'Compte agent actif requis';end if;
 if p_destination is null or p_destination=d
  or not exists(select 1 from public.erp_departements where id=p_destination)
  then raise exception 'Choisissez un département destinataire différent du vôtre';end if;
 if char_length(trim(coalesce(p_nature,''))) not between 3 and 100
  or char_length(trim(coalesce(p_titre,''))) not between 3 and 180
  or char_length(trim(coalesce(p_description,''))) not between 8 and 3000
  or coalesce(p_priorite,'') not in ('Normale','Urgente','Critique')
  then raise exception 'Renseignez la nature, le titre, la description et la priorité';end if;
 insert into public.erp_interdepartement_dossiers(nature,titre,description,priorite,departement_origine,departement_courant,cree_par,echeance)
 values(trim(p_nature),trim(p_titre),trim(p_description),p_priorite,d,p_destination,auth.uid(),p_echeance)
 returning id into ident;
 insert into public.erp_interdepartement_etapes(dossier_id,action,auteur,departement_source,departement_destination,commentaire)
 values(ident,'Création',auth.uid(),d,p_destination,'Transmission initiale');
 return ident;
end $$;

create or replace function public.erp_interdepartement_action(
 p_id uuid,p_action text,p_commentaire text default null,p_destination uuid default null)
returns text language plpgsql security definer set search_path='' as $$
declare d public.erp_interdepartement_dossiers%rowtype; dept uuid; new_status text; action_libelle text; destination uuid;begin
 dept:=public.erp_interdepartement_identite();
 if dept is null then raise exception 'Compte agent actif requis';end if;
 select * into d from public.erp_interdepartement_dossiers where id=p_id for update;
 if not found then raise exception 'Dossier introuvable';end if;
 if d.statut in ('Terminé','Rejeté') then raise exception 'Dossier déjà clôturé : aucun nouvel événement autorisé';end if;
 if not (public.erp_interdepartement_direction() or d.departement_courant=dept)
 then raise exception 'Seul le service destinataire ou la Direction peut traiter ce dossier';end if;
 if p_action='prendre' and d.statut='Transmis' then
  new_status:='En cours';action_libelle:='Prise en charge';destination:=d.departement_courant;
 elsif p_action='transmettre' and d.statut='En cours' then
  if p_destination is null or p_destination=d.departement_courant
    or not exists(select 1 from public.erp_departements where id=p_destination)
   then raise exception 'Département destinataire différent requis';end if;
  new_status:='Transmis';action_libelle:='Transmission';destination:=p_destination;
 elsif p_action='terminer' and d.statut='En cours' then
  new_status:='Terminé';action_libelle:='Clôture';destination:=d.departement_courant;
 elsif p_action='rejeter' and d.statut in ('Transmis','En cours') then
  if char_length(trim(coalesce(p_commentaire,'')))<8 then raise exception 'Motif de rejet requis (8 caractères minimum)';end if;
  new_status:='Rejeté';action_libelle:='Rejet';destination:=d.departement_courant;
 else
  raise exception 'Action impossible pour le statut actuel : %',d.statut;
 end if;
 update public.erp_interdepartement_dossiers
 set statut=new_status,departement_courant=destination,modifie_le=now(),
 termine_le=case when new_status in ('Terminé','Rejeté') then now() else null end
 where id=p_id;
 insert into public.erp_interdepartement_etapes(dossier_id,action,auteur,departement_source,departement_destination,commentaire)
 values(p_id,action_libelle,auth.uid(),d.departement_courant,destination,nullif(trim(p_commentaire),''));
 return new_status;
end $$;

revoke all on function public.erp_interdepartement_identite(),public.erp_interdepartement_direction(),public.erp_interdepartement_visibilite(uuid,uuid),
public.erp_interdepartement_creer(text,text,text,uuid,text,date),public.erp_interdepartement_action(uuid,text,text,uuid)
from public,anon;
grant execute on function public.erp_interdepartement_identite(),public.erp_interdepartement_direction(),public.erp_interdepartement_visibilite(uuid,uuid),
public.erp_interdepartement_creer(text,text,text,uuid,text,date),public.erp_interdepartement_action(uuid,text,text,uuid)
to authenticated;

grant usage on sequence public.erp_interdepartement_seq to authenticated;
commit;
select 'Circuits interdepartementaux ERP installés' as resultat;
