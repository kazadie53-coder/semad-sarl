begin;
grant select on public.erp_factures, public.erp_facture_paiements to authenticated;
grant insert(client,adresse,objet,quantite,prix,devise,echeance,type_document,lignes,telephone,civilite,mode_paiement) on public.erp_factures to authenticated;
grant usage on sequence public.erp_facture_num to authenticated;
alter function public.erp_facture_bloquer_annulee() security definer;
alter function public.erp_facture_bloquer_annulee() set search_path = '';
revoke all on function public.erp_facture_bloquer_annulee() from public,anon,authenticated;
commit;