begin;
create or replace function public.erp_facture_supprimer(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
if not coalesce(public.erp_compta_acces(),false) then raise exception 'Accès interdit'; end if;
delete from public.erp_factures f where f.id=p_id and f.statut='Brouillon' and f.ecriture_id is null and not exists(select 1 from public.erp_facture_paiements p where p.facture_id=f.id) and not exists(select 1 from public.erp_factures a where a.origine=f.id);
if not found then raise exception 'Seul un brouillon sans paiement ni document lié peut être supprimé'; end if;
end $$;
revoke all on function public.erp_facture_supprimer(uuid) from public,anon;
grant execute on function public.erp_facture_supprimer(uuid) to authenticated;
commit;