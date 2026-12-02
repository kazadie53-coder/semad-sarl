begin;
-- Communication SEMAD : acheminement interne sans nouveau menu ni changement de workflow.
create table if not exists public.erp_messages_internes (
 id bigint generated always as identity primary key,
 destinataire uuid not null references public.erp_agents(id),
 origine text not null check (origine in ('NETPRO','EFLOW','PO')),
 objet_id uuid,
 titre text not null,
 message text not null,
 evenement text not null,
 cle_evenement text not null,
 lu boolean not null default false,
 cree_le timestamptz not null default now(),
 unique(destinataire,cle_evenement)
);
create index if not exists erp_messages_destinataire_idx on public.erp_messages_internes(destinataire,lu,cree_le desc);
alter table public.erp_messages_internes enable row level security;
revoke all on public.erp_messages_internes from public,anon,authenticated;
grant select on public.erp_messages_internes to authenticated;
grant update(lu) on public.erp_messages_internes to authenticated;
drop policy if exists messages_destinataire_lecture on public.erp_messages_internes;
create policy messages_destinataire_lecture on public.erp_messages_internes
 for select to authenticated using (destinataire=auth.uid() and public.erp_agent_actif());
drop policy if exists messages_destinataire_marquage on public.erp_messages_internes;
create policy messages_destinataire_marquage on public.erp_messages_internes
 for update to authenticated using (destinataire=auth.uid() and public.erp_agent_actif())
 with check (destinataire=auth.uid() and public.erp_agent_actif());

-- Destinataires identifiés à partir des dossiers existants, sans sélection supplémentaire.
create or replace function public.erp_message_interne_ajouter(
 p_destinataire uuid,p_origine text,p_objet uuid,p_titre text,p_message text,p_evenement text,p_cle text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_destinataire is null or p_cle is null then return;end if;
 insert into public.erp_messages_internes(destinataire,origine,objet_id,titre,message,evenement,cle_evenement)
 select a.id,p_origine,p_objet,left(p_titre,200),left(p_message,1000),p_evenement,left(p_cle,320)
 from public.erp_agents a where a.id=p_destinataire and a.actif=true
 on conflict(destinataire,cle_evenement) do nothing;
end $$;
revoke all on function public.erp_message_interne_ajouter(uuid,text,uuid,text,text,text,text) from public,anon,authenticated;

-- NetPro : une demande notifie les responsables du département, sans e-mail personnel.
create or replace function public.erp_comm_demande()
returns trigger language plpgsql security definer set search_path='' as $$
declare dep uuid; auteur uuid; ref text; title text; dest record; old_state text; new_state text;
begin
 dep:=nullif(to_jsonb(new)->>'departement_id','')::uuid;
 if dep is null then dep:=nullif(to_jsonb(new)->>'departement','')::uuid;end if;
 auteur:=nullif(to_jsonb(new)->>'demandeur_id','')::uuid;
 ref:=coalesce(to_jsonb(new)->>'reference','Demande');
 title:=coalesce(to_jsonb(new)->>'titre',ref);
 if tg_op='INSERT' then
  if dep is not null then
   for dest in select a.id from public.erp_agents a
    where a.departement_id=dep and a.actif=true and a.id is distinct from auteur
    and lower(coalesce(a.fonction,'')) ~ '(directeur|responsable|chef|manager)'
   loop
    perform public.erp_message_interne_ajouter(dest.id,'NETPRO',new.id,'Nouvelle demande '+ref,
     title||' — à examiner dans NetPro','DEMANDE_CREEE','demande:'||new.id::text||':creation');
   end loop;
  end if;
 else
  old_state:=coalesce(to_jsonb(old)->>'statut','');
  new_state:=coalesce(to_jsonb(new)->>'statut','');
  if new_state is distinct from old_state and auteur is not null then
   perform public.erp_message_interne_ajouter(auteur,'NETPRO',new.id,'Évolution '+ref,
    title||' — nouveau statut : '||new_state,'DEMANDE_STATUT',
    'demande:'||new.id::text||':statut:'||new_state);
  end if;
  -- Dès que la demande atteint une nouvelle étape, seul le signataire actif est averti.
  if new_state='En validation' and
    ((to_jsonb(old)->>'etape_actuelle') is distinct from (to_jsonb(new)->>'etape_actuelle')
      or old_state is distinct from new_state) then
   for dest in select v.signataire_id as id,v.ordre from public.erp_validations v
    where v.demande_id=new.id and v.ordre=new.etape_actuelle and
      v.statut not in ('Validé','Rejeté')
   loop
    perform public.erp_message_interne_ajouter(dest.id,'EFLOW',new.id,
     'Validation à traiter',title||' — votre validation est maintenant attendue',
     'VALIDATION_ACTIVE','validation:'||new.id::text||':'||dest.ordre::text||':attribuee');
   end loop;
  end if;
 end if;
 return new;
end $$;

-- E-Flow : le signataire sélectionné reçoit directement sa notification ; l'émetteur suit la réponse.
create or replace function public.erp_comm_validation()
returns trigger language plpgsql security definer set search_path='' as $$
declare dest uuid; demandeur uuid; ref text; state_old text; state_new text;
begin
 dest:=nullif(to_jsonb(new)->>'signataire_id','')::uuid;
 ref:=coalesce(to_jsonb(new)->>'demande_id','Dossier');
 state_new:=coalesce(to_jsonb(new)->>'statut','');
 if tg_op='INSERT' then
  -- Ne pas avertir les signataires des étapes futures.
  if exists(select 1 from public.erp_demandes d where d.id=new.demande_id
    and d.statut='En validation' and d.etape_actuelle=new.ordre) then
   perform public.erp_message_interne_ajouter(dest,'EFLOW',new.demande_id,'Validation à traiter',
    'Demande '||ref||' — votre signature ou validation est demandée','VALIDATION_ASSIGNEE',
    'validation:'||new.demande_id::text||':'||coalesce(to_jsonb(new)->>'ordre','0')||':attribuee');
  end if;
 else
  state_old:=coalesce(to_jsonb(old)->>'statut','');
  if state_new is distinct from state_old then
   select d.demandeur_id into demandeur from public.erp_demandes d where d.id=new.demande_id;
   perform public.erp_message_interne_ajouter(demandeur,'EFLOW',new.demande_id,'Décision sur votre demande',
    'Dossier '||ref||' — décision : '||state_new,'VALIDATION_DECISION',
    'validation:'||new.demande_id::text||':'||coalesce(to_jsonb(new)->>'ordre','0')||':statut:'||state_new);
  end if;
 end if;
 return new;
end $$;

-- PO : la demande à laquelle le bon est rattaché reçoit une information d'avancement.
create or replace function public.erp_comm_po()
returns trigger language plpgsql security definer set search_path='' as $$
declare demandeur uuid; po_num text; state_new text; state_old text;
begin
 po_num:=coalesce(to_jsonb(new)->>'numero','PO');
 state_new:=coalesce(to_jsonb(new)->>'statut','');
 if tg_op='UPDATE' then
  state_old:=coalesce(to_jsonb(old)->>'statut','');
  if state_new is not distinct from state_old then return new;end if;
 end if;
 if new.demande_id is null then return new;end if;
 select d.demandeur_id into demandeur from public.erp_demandes d where d.id=new.demande_id;
 perform public.erp_message_interne_ajouter(demandeur,'PO',new.demande_id,'Purchase Order '+po_num,
  'Le bon de commande '||po_num||' est au statut : '||state_new,'PO_STATUT',
  'po:'||coalesce(to_jsonb(new)->>'id',new.demande_id::text)||':statut:'||state_new);
 return new;
end $$;
revoke all on function public.erp_comm_demande(),public.erp_comm_validation(),public.erp_comm_po() from public,anon,authenticated;

drop trigger if exists erp_comm_demande_tg on public.erp_demandes;
create trigger erp_comm_demande_tg after insert or update on public.erp_demandes
 for each row execute function public.erp_comm_demande();
drop trigger if exists erp_comm_validation_tg on public.erp_validations;
create trigger erp_comm_validation_tg after insert or update on public.erp_validations
 for each row execute function public.erp_comm_validation();
drop trigger if exists erp_comm_po_tg on public.erp_po;
create trigger erp_comm_po_tg after insert or update on public.erp_po
 for each row execute function public.erp_comm_po();

commit;
select 'Communication interne NetPro, E-Flow et PO installée sans nouveau menu' as resultat;
