create schema if not exists semad_interne;
alter table public.erp_messages_internes drop constraint erp_messages_internes_origine_check,
 add constraint erp_messages_internes_origine_check check (origine in ('NETPRO','EFLOW','PO','INTERSERVICES'));
create or replace function semad_interne.notifier_dossier()
returns trigger language plpgsql security definer set search_path='' as $$
declare d public.erp_interdepartement_dossiers%rowtype; recipient uuid; pending boolean;
begin
 select * into strict d from public.erp_interdepartement_dossiers where id=new.dossier_id;
 pending:=new.action in ('Création','Transmission') and not exists (
  select 1 from public.erp_agents a where a.departement_id=d.departement_courant and a.actif
  and coalesce(a.fonction,'') !~* '(^|[^a-z])(chauffeur|conducteur)([^a-z]|$)');
 for recipient in
  select a.id from public.erp_agents a where a.actif and
   coalesce(a.fonction,'') !~* '(^|[^a-z])(chauffeur|conducteur)([^a-z]|$)' and
   ((a.id is distinct from new.auteur and (
     (a.id=d.cree_par and a.departement_id=d.departement_origine)
     or (a.departement_id=d.departement_courant and new.action in ('Création','Transmission'))))
    or (pending and a.id=new.auteur))
 loop
  perform public.erp_message_interne_ajouter(recipient,'INTERSERVICES',d.id,
    d.reference||' · '||new.action,
    case when pending then 'Dossier enregistré en attente. Aucun agent actif dans le service destinataire. Prévenir la direction.'
    when new.action in ('Création','Transmission') then 'Transmission enregistrée. Priorité '||d.priorite||'. Consultez le registre interservices.'
    else 'Suivi du dossier · '||d.statut||'. Consultez le registre interservices.' end,
    new.action,'interservices:'||new.id::text);
 end loop;
 return new;
end $$;
revoke all on function semad_interne.notifier_dossier() from public,anon,authenticated;
create trigger semad_notifier_dossier after insert on public.erp_interdepartement_etapes
for each row execute function semad_interne.notifier_dossier();
create function public.semad_services_destinataires()
returns table(departement_id uuid) language sql stable security invoker set search_path='' as $$
select distinct a.departement_id from public.erp_agents a
where public.erp_agent_actif() and a.actif and a.departement_id is not null and coalesce(a.fonction,'') !~* '(^|[^a-z])(chauffeur|conducteur)([^a-z]|$)'
$$;
revoke all on function public.semad_services_destinataires() from public,anon;
grant execute on function public.semad_services_destinataires() to authenticated;
notify pgrst,'reload schema';
