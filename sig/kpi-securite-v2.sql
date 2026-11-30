begin;
create or replace function public.sig_kpi_specialises()
returns table(module text, indicateur text, unite text, valeur numeric)
language plpgsql stable security definer set search_path='' as $$
begin
if not coalesce(public.erp_agent_actif(),false) or not coalesce(public.erp_a_role('DG') or public.erp_a_role('ADMIN'),false) then raise exception 'Accès direction requis' using errcode='42501'; end if;
return query
select 'Finance'::text,'Écritures validées'::text,'nombre'::text,count(*)::numeric from public.erp_compta_ecritures where statut='Validé'
union all select 'Finance','Écritures en brouillon','nombre',count(*)::numeric from public.erp_compta_ecritures where statut='Brouillon'
union all select 'RH','Agents actifs','nombre',count(*)::numeric from public.erp_agents where actif
union all select 'RH','Absences ce mois','jours',count(*)::numeric from public.erp_rh_presences where statut='Absent' and jour>=date_trunc('month',current_date)::date and jour<=current_date
union all select 'Paie','Net du mois','USD',coalesce(sum(net),0) from public.erp_rh_paie where devise='USD' and mois=date_trunc('month',current_date)::date
union all select 'Paie','Net du mois','CDF',coalesce(sum(net),0) from public.erp_rh_paie where devise='CDF' and mois=date_trunc('month',current_date)::date
union all select 'Sécurité','Sites opérationnels','nombre',count(*)::numeric from public.erp_securite_sites where cloture is null
union all select 'Sécurité','Sites clôturés','nombre',count(*)::numeric from public.erp_securite_sites where cloture is not null
union all select 'Sécurité','Agents de terrain actifs','nombre',count(*)::numeric from public.erp_securite_personnel where actif
union all select 'Sécurité','Agents de terrain disponibles','nombre',count(*)::numeric from public.erp_securite_personnel p where actif and not exists(select 1 from public.erp_securite_affectations a where a.personnel_id=p.id and a.fin is null)
union all select 'Sécurité','Agents déployés','nombre',count(distinct coalesce(personnel_id,agent_id))::numeric from public.erp_securite_affectations where fin is null
union all select 'E-learning','Cours actifs','nombre',count(*)::numeric from public.erp_learning_courses where active
union all select 'E-learning','Certificats délivrés','nombre',count(*)::numeric from public.erp_learning_certificates;
end $$;
revoke all on function public.sig_kpi_specialises() from public,anon,authenticated;
grant execute on function public.sig_kpi_specialises() to authenticated;
commit;