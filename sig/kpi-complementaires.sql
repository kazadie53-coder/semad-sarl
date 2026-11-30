begin;
create or replace function public.sig_kpi_complementaires()
returns table(module text, indicateur text, valeur numeric)
language plpgsql stable security definer set search_path='' as $$
begin
if not coalesce(public.erp_agent_actif(),false) or not coalesce(public.erp_a_role('DG') or public.erp_a_role('ADMIN'),false) then raise exception 'Accès direction requis' using errcode='42501'; end if;
return query
select 'Approvisionnement'::text,'Bons de commande'::text,count(*)::numeric from public.erp_po
union all select 'Approvisionnement','Fournisseurs qualifiés',count(*)::numeric from public.erp_fournisseurs where statut='Qualifié'
union all select 'Trésorerie','Écritures caisse validées',count(*)::numeric from public.erp_compta_ecritures where journal='CA' and statut='Validé'
union all select 'Trésorerie','Écritures banque validées',count(*)::numeric from public.erp_compta_ecritures where journal='BQ' and statut='Validé';
end $$;
revoke all on function public.sig_kpi_complementaires() from public,anon,authenticated;
grant execute on function public.sig_kpi_complementaires() to authenticated;
commit;