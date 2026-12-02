begin;
-- SEMAD : recrutement piloté dans le module métier, sans menu de circuit indépendant.
create sequence if not exists public.erp_rh_besoin_seq;
create table if not exists public.erp_rh_besoins (
 id uuid primary key default gen_random_uuid(),
 reference text not null unique default ('RH-'||to_char(current_date,'YYYY')||'-'||lpad(nextval('public.erp_rh_besoin_seq')::text,6,'0')),
 departement_id uuid not null references public.erp_departements(id),
 demandeur uuid not null references public.erp_agents(id),
 poste text not null check(char_length(trim(poste)) between 3 and 150),
 effectif integer not null check(effectif between 1 and 100),
 criteres text not null check(char_length(trim(criteres)) between 10 and 3000),
 justification text not null check(char_length(trim(justification)) between 10 and 3000),
 cout_mensuel numeric(16,2) not null check(cout_mensuel>=0),
 devise text not null check(devise in ('CDF','USD')),
 statut text not null default 'Soumis' check(statut in (
 'Soumis','Étude RH','Avis financier','Décision Direction','Recrutement autorisé',
 'Candidatures ouvertes','Présélection','Tests département','Résultats transmis','Clôturé','Rejeté')),
 commentaire_rh text,
 avis_finance text,
 decision_direction text,
 date_limite date,
 cree_le timestamptz not null default now(),
 modifie_le timestamptz not null default now(),
 ferme_le timestamptz
);
create table if not exists public.erp_rh_candidats (
 id uuid primary key default gen_random_uuid(),
 besoin_id uuid not null references public.erp_rh_besoins(id),
 nom_complet text not null check(char_length(trim(nom_complet)) between 4 and 160),
 telephone text,
 email text,
 statut text not null default 'Reçue' check(statut in ('Reçue','Présélectionnée','Non retenue','Convoquée','Testé','Retenue')),
 note_test numeric(5,2) check(note_test between 0 and 100),
 appreciation text,
 saisi_par uuid not null references public.erp_agents(id),
 cree_le timestamptz not null default now(),
 unique(besoin_id,nom_complet)
);
create table if not exists public.erp_rh_etapes (
 id bigint generated always as identity primary key,
 besoin_id uuid not null references public.erp_rh_besoins(id),
 acteur uuid not null references public.erp_agents(id),
 action text not null,
 statut_avant text,
 statut_apres text not null,
 commentaire text,
 cree_le timestamptz not null default now()
);
create index if not exists erp_rh_besoins_depart_idx on public.erp_rh_besoins(departement_id,statut);
create index if not exists erp_rh_candidats_besoin_idx on public.erp_rh_candidats(besoin_id);
create index if not exists erp_rh_etapes_besoin_idx on public.erp_rh_etapes(besoin_id);

create or replace function public.erp_rh_flux_role()
returns text language sql stable security definer set search_path='' as $$
select case
 when coalesce(public.erp_agent_actif() and (public.erp_a_role('DG') or public.erp_a_role('ADMIN')),false) then 'DIRECTION'
 when exists(select 1 from public.erp_agents a join public.erp_departements d on d.id=a.departement_id where a.id=auth.uid() and a.actif
 and lower(d.nom) ~ '(ressources humaines|^rh$)') then 'RH'
 when exists(select 1 from public.erp_agents a join public.erp_departements d on d.id=a.departement_id where a.id=auth.uid() and a.actif
 and lower(d.nom) ~ '(finance|comptab|trésorerie|tresorerie)') then 'FINANCE'
 else 'SERVICE' end
$$;
create or replace function public.erp_rh_flux_departement()
returns uuid language sql stable security definer set search_path='' as $$
select a.departement_id from public.erp_agents a where a.id=auth.uid() and a.actif
$$;
create or replace function public.erp_rh_flux_visible(p_depart uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.erp_rh_flux_departement() is not null and
  (public.erp_rh_flux_role() in ('DIRECTION','RH','FINANCE') or p_depart=public.erp_rh_flux_departement())
$$;
alter table public.erp_rh_besoins enable row level security;
alter table public.erp_rh_candidats enable row level security;
alter table public.erp_rh_etapes enable row level security;
revoke all on public.erp_rh_besoins,public.erp_rh_candidats,public.erp_rh_etapes from anon,authenticated;
grant select on public.erp_rh_besoins,public.erp_rh_candidats,public.erp_rh_etapes to authenticated;
drop policy if exists rh_besoins_consultation on public.erp_rh_besoins;
create policy rh_besoins_consultation on public.erp_rh_besoins for select to authenticated
 using(public.erp_rh_flux_visible(departement_id));
drop policy if exists rh_candidats_consultation on public.erp_rh_candidats;
create policy rh_candidats_consultation on public.erp_rh_candidats for select to authenticated
 using(public.erp_rh_flux_role() in ('DIRECTION','RH') or exists
 (select 1 from public.erp_rh_besoins b where b.id=besoin_id and b.departement_id=public.erp_rh_flux_departement()));
drop policy if exists rh_etapes_consultation on public.erp_rh_etapes;
create policy rh_etapes_consultation on public.erp_rh_etapes for select to authenticated
 using(exists(select 1 from public.erp_rh_besoins b where b.id=besoin_id and public.erp_rh_flux_visible(b.departement_id)));

create or replace function public.erp_rh_creer_besoin(
 p_poste text,p_effectif integer,p_criteres text,p_justification text,p_cout numeric,p_devise text)
returns uuid language plpgsql security definer set search_path='' as $$
declare dep uuid; ident uuid;begin
 dep:=public.erp_rh_flux_departement();
 if dep is null then raise exception 'Compte ERP actif requis';end if;
 if char_length(trim(coalesce(p_poste,''))) not between 3 and 150 or p_effectif not between 1 and 100
 or char_length(trim(coalesce(p_criteres,''))) not between 10 and 3000
 or char_length(trim(coalesce(p_justification,''))) not between 10 and 3000
 or p_cout is null or p_cout<0 or p_devise not in ('USD','CDF')
 then raise exception 'Complétez le poste, les effectifs, les critères, le motif et le coût estimé';end if;
 insert into public.erp_rh_besoins(departement_id,demandeur,poste,effectif,criteres,justification,cout_mensuel,devise)
 values(dep,auth.uid(),trim(p_poste),p_effectif,trim(p_criteres),trim(p_justification),p_cout,p_devise)
 returning id into ident;
 insert into public.erp_rh_etapes(besoin_id,acteur,action,statut_apres,commentaire)
 values(ident,auth.uid(),'Demande de recrutement','Soumis','Transmise au service RH');
 return ident;
end $$;

create or replace function public.erp_rh_traiter_besoin(p_id uuid,p_action text,p_commentaire text default null,p_date_limite date default null)
returns text language plpgsql security definer set search_path='' as $$
declare b public.erp_rh_besoins%rowtype; who text; next_status text;begin
 who:=public.erp_rh_flux_role();
 if public.erp_rh_flux_departement() is null then raise exception 'Agent ERP actif requis';end if;
 select * into b from public.erp_rh_besoins where id=p_id for update;
 if not found then raise exception 'Besoin introuvable';end if;
 if p_action='etudier' and who='RH' and b.statut='Soumis' then next_status:='Étude RH';
 elsif p_action='envoyer_finance' and who='RH' and b.statut='Étude RH' then next_status:='Avis financier';
 elsif p_action='avis_favorable' and who='FINANCE' and b.statut='Avis financier' then next_status:='Décision Direction';
 elsif p_action='avis_defavorable' and who='FINANCE' and b.statut='Avis financier' then next_status:='Rejeté';
 elsif p_action='autoriser' and who='DIRECTION' and b.statut='Décision Direction' then next_status:='Recrutement autorisé';
 elsif p_action='refuser' and who='DIRECTION' and b.statut='Décision Direction' then next_status:='Rejeté';
 elsif p_action='publier' and who='RH' and b.statut='Recrutement autorisé' then next_status:='Candidatures ouvertes';
 elsif p_action='preselection' and who='RH' and b.statut='Candidatures ouvertes' then
  if not exists(select 1 from public.erp_rh_candidats where besoin_id=p_id and statut='Présélectionnée')
   then raise exception 'Présélectionnez au moins un candidat avant de poursuivre';end if;
  next_status:='Présélection';
 elsif p_action='convoquer' and who='RH' and b.statut='Présélection' then
  if not exists(select 1 from public.erp_rh_candidats where besoin_id=p_id and statut in ('Présélectionnée','Convoquée'))
   then raise exception 'Aucun candidat présélectionné';end if;
  update public.erp_rh_candidats set statut='Convoquée' where besoin_id=p_id and statut='Présélectionnée';
  next_status:='Tests département';
 elsif p_action='transmettre_resultats' and b.statut='Tests département'
  and (who='DIRECTION' or (b.departement_id=public.erp_rh_flux_departement()
  and exists(select 1 from public.erp_agents a where a.id=auth.uid() and lower(a.fonction) ~ '(chef|responsable|directeur|superviseur|manager)')))
 then
  if not exists(select 1 from public.erp_rh_candidats where besoin_id=p_id and statut='Testé')
   then raise exception 'Enregistrez les résultats du test départemental';end if;
  next_status:='Résultats transmis';
 elsif p_action='cloturer' and who='RH' and b.statut='Résultats transmis' then next_status:='Clôturé';
 else raise exception 'Action interdite à cette étape ou pour votre département';end if;
 if p_action in ('avis_favorable','avis_defavorable','autoriser','refuser','transmettre_resultats')
   and char_length(trim(coalesce(p_commentaire,'')))<8 then
  raise exception 'Avis ou décision motivé(e) requis(e) : 8 caractères minimum';end if;
 if p_action='publier' and (p_date_limite is null or p_date_limite<current_date) then
  raise exception 'Date limite de candidature valide requise';end if;
 update public.erp_rh_besoins set statut=next_status,modifie_le=now(),
 commentaire_rh=case when who='RH' and p_commentaire is not null then p_commentaire else commentaire_rh end,
 avis_finance=case when who='FINANCE' then p_commentaire else avis_finance end,
 decision_direction=case when who='DIRECTION' and p_action in ('autoriser','refuser') then p_commentaire else decision_direction end,
 date_limite=case when p_action='publier' then p_date_limite else date_limite end,
 ferme_le=case when next_status in ('Clôturé','Rejeté') then now() else ferme_le end
 where id=p_id;
 insert into public.erp_rh_etapes(besoin_id,acteur,action,statut_avant,statut_apres,commentaire)
 values(p_id,auth.uid(),p_action,b.statut,next_status,p_commentaire);
 return next_status;
end $$;

create or replace function public.erp_rh_ajouter_candidat(p_besoin uuid,p_nom text,p_telephone text default null,p_email text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare b public.erp_rh_besoins%rowtype; ident uuid;begin
 if public.erp_rh_flux_role()<>'RH' then raise exception 'Saisie réservée au service RH';end if;
 select * into b from public.erp_rh_besoins where id=p_besoin;
 if not found or b.statut not in ('Candidatures ouvertes','Présélection') then raise exception 'Réception des candidatures non ouverte';end if;
 if char_length(trim(coalesce(p_nom,''))) not between 4 and 160 then raise exception 'Nom complet requis';end if;
 insert into public.erp_rh_candidats(besoin_id,nom_complet,telephone,email,saisi_par)
 values(p_besoin,trim(p_nom),nullif(trim(p_telephone),''),nullif(trim(p_email),''),auth.uid())
 returning id into ident;
 return ident;
end $$;

create or replace function public.erp_rh_evaluer_candidat(
 p_id uuid,p_statut text,p_note numeric default null,p_appreciation text default null)
returns void language plpgsql security definer set search_path='' as $$
declare c public.erp_rh_candidats%rowtype; b public.erp_rh_besoins%rowtype; who text;begin
 who:=public.erp_rh_flux_role();
 select * into c from public.erp_rh_candidats where id=p_id for update;
 if not found then raise exception 'Candidat introuvable';end if;
 select * into b from public.erp_rh_besoins where id=c.besoin_id for update;
 if who='RH' and b.statut in ('Candidatures ouvertes','Présélection')
  and p_statut in ('Présélectionnée','Non retenue') then
  update public.erp_rh_candidats set statut=p_statut where id=p_id;
 elsif b.statut='Tests département' and p_statut='Testé'
  and (who='DIRECTION' or (b.departement_id=public.erp_rh_flux_departement()
  and exists(select 1 from public.erp_agents a where a.id=auth.uid() and lower(a.fonction) ~ '(chef|responsable|directeur|superviseur|manager)')))
 then
  if c.statut<>'Convoquée' or p_note is null or p_note<0 or p_note>100
  or char_length(trim(coalesce(p_appreciation,'')))<8 then
   raise exception 'Candidat convoqué, note sur 100 et appréciation requises';end if;
  update public.erp_rh_candidats set statut='Testé',note_test=p_note,appreciation=p_appreciation where id=p_id;
 elsif who='RH' and b.statut='Résultats transmis' and p_statut in ('Retenue','Non retenue') then
  if c.statut<>'Testé' then raise exception 'Candidat non évalué';end if;
  if p_statut='Retenue' and
    (select count(*) from public.erp_rh_candidats where besoin_id=b.id and statut='Retenue')>=b.effectif
    then raise exception 'Nombre de candidats retenus supérieur aux postes autorisés';end if;
  update public.erp_rh_candidats set statut=p_statut where id=p_id;
 else raise exception 'Action candidat interdite pour ce rôle ou cette étape';end if;
end $$;

revoke all on function public.erp_rh_flux_role(),public.erp_rh_flux_departement(),
 public.erp_rh_flux_visible(uuid),
 public.erp_rh_creer_besoin(text,integer,text,text,numeric,text),
 public.erp_rh_traiter_besoin(uuid,text,text,date),
 public.erp_rh_ajouter_candidat(uuid,text,text,text),
 public.erp_rh_evaluer_candidat(uuid,text,numeric,text) from public,anon;
grant execute on function public.erp_rh_flux_role(),public.erp_rh_flux_departement(),
 public.erp_rh_flux_visible(uuid),
 public.erp_rh_creer_besoin(text,integer,text,text,numeric,text),
 public.erp_rh_traiter_besoin(uuid,text,text,date),
 public.erp_rh_ajouter_candidat(uuid,text,text,text),
 public.erp_rh_evaluer_candidat(uuid,text,numeric,text) to authenticated;
grant usage on sequence public.erp_rh_besoin_seq to authenticated;
commit;
select 'Circuit RH intégré aux départements installé' as resultat;