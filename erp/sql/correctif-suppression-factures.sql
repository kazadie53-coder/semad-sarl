begin;
create or replace function public.erp_essai_supprimer_facture(p_id uuid)
returns text language plpgsql security definer set search_path='' as $$
declare f public.erp_factures%rowtype; commande_rec record; snapshot jsonb; pay_ids uuid[];
begin
 if not coalesce(public.erp_agent_actif() and (public.erp_a_role('DG') or public.erp_a_role('ADMIN')),false)
  then raise exception 'Nettoyage des factures réservé à la Direction'; end if;
 select * into f from public.erp_factures where id=p_id for update;
 if not found then raise exception 'Facture introuvable'; end if;
 if exists(select 1 from public.erp_factures where origine=p_id) then
  raise exception 'Facture liée à un avoir : régularisation comptable nécessaire'; end if;
 if exists(select 1 from public.erp_circuit_commandes where facture_id=p_id and statut='Livrée')
  then raise exception 'Marchandise déjà livrée : retour et régularisation nécessaires'; end if;
 if exists(
  select 1 from public.erp_compta_ecritures e
  where (e.id=f.ecriture_id
     or e.reference=f.numero
     or e.reference in (select 'REG-'||p.id::text from public.erp_facture_paiements p where p.facture_id=p_id)
     or e.id in (select p.ecriture_id from public.erp_facture_paiements p where p.facture_id=p_id))
    and e.statut<>'Brouillon'
 ) then raise exception 'Écriture comptable déjà validée : suppression impossible'; end if;
 select to_jsonb(cmd) into snapshot from public.erp_circuit_commandes cmd where cmd.facture_id=p_id;
 select jsonb_build_object(
 'facture',to_jsonb(f),
 'commande',snapshot,
 'lignes_commande',coalesce((select jsonb_agg(to_jsonb(l)) from public.erp_circuit_lignes l join public.erp_circuit_commandes cmd on cmd.id=l.commande_id where cmd.facture_id=p_id),'[]'::jsonb),
 'paiements',coalesce((select jsonb_agg(to_jsonb(p)) from public.erp_facture_paiements p where p.facture_id=p_id),'[]'::jsonb),
 'ecritures',coalesce((select jsonb_agg(to_jsonb(e)) from public.erp_compta_ecritures e
  where e.id=f.ecriture_id or e.reference=f.numero
   or e.reference in (select 'REG-'||p.id::text from public.erp_facture_paiements p where p.facture_id=p_id)
   or e.id in (select p.ecriture_id from public.erp_facture_paiements p where p.facture_id=p_id)),'[]'::jsonb))
 into snapshot;
 -- Les commandes intégrées doivent être retirées pour lever leurs réservations.
 for commande_rec in select id,statut from public.erp_circuit_commandes where facture_id=p_id for update loop
  if commande_rec.statut<>'Payée' then raise exception 'Commande non purgeable : statut %',commande_rec.statut; end if;
  delete from public.erp_circuit_lignes where commande_id=commande_rec.id;
  delete from public.erp_circuit_commandes where id=commande_rec.id;
 end loop;
 select array_agg(id) into pay_ids from public.erp_facture_paiements where facture_id=p_id;
 -- Rupture des relations par suppression des paiements et de la facture, suivie des brouillons.
 delete from public.erp_facture_paiements where facture_id=p_id;
 delete from public.erp_factures where id=p_id;
 delete from public.erp_compta_ecritures e
  where e.statut='Brouillon' and
    (e.id=f.ecriture_id or e.reference=f.numero
     or (pay_ids is not null and e.reference=any(select 'REG-'||x::text from unnest(pay_ids) x)));
 insert into public.erp_nettoyage_historique(type_element,reference_element,operation,sauvegarde)
 values('facture',f.numero,'SUPPRESSION_ESSAI',snapshot);
 return 'Facture d’essai supprimée, écritures provisoires retirées : '||f.numero;
end $$;

revoke all on function public.erp_essai_supprimer_facture(uuid) from public,anon;
grant execute on function public.erp_essai_supprimer_facture(uuid) to authenticated;
commit;
select 'Correction de la suppression des factures installée' as resultat;
