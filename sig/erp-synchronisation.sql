begin;
create or replace function public.sig_erp_synthese()
returns table(departement text, service text, statut text, total bigint)
language plpgsql stable security definer set search_path='' as $$
begin
if not public.erp_agent_actif() or not (public.erp_a_role('DG') or public.erp_a_role('ADMIN')) then raise exception 'Accès direction requis' using errcode='42501'; end if;
return query select r.departement::text,r.service::text,r.statut::text,count(*) from public.erp_registres_departements r group by 1,2,3;
end $$;
revoke all on function public.sig_erp_synthese() from public,anon,authenticated;
grant execute on function public.sig_erp_synthese() to authenticated;
commit;