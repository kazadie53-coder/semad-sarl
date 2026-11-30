begin;
alter table public.erp_securite_sites add column if not exists cloture timestamptz;
create table if not exists public.erp_securite_personnel(id uuid primary key default gen_random_uuid(),matricule text not null unique,nom_complet text not null,fonction text not null default 'Agent de gardiennage',telephone text,actif boolean not null default true);
alter table public.erp_securite_personnel enable row level security;
revoke all on public.erp_securite_personnel from anon,authenticated;
grant select on public.erp_securite_personnel to authenticated;
drop policy if exists terrain_read on public.erp_securite_personnel;
create policy terrain_read on public.erp_securite_personnel for select to authenticated using(public.erp_securite_acces());
alter table public.erp_securite_affectations alter column agent_id drop not null;
alter table public.erp_securite_affectations add column if not exists personnel_id uuid references public.erp_securite_personnel(id);
create unique index if not exists terrain_personnel_actif on public.erp_securite_affectations(personnel_id) where fin is null;
create or replace function public.erp_securite_ajouter(p_matricule text,p_nom text,p_fonction text,p_telephone text) returns void language plpgsql security definer set search_path='' as $$ begin
if not coalesce(public.erp_securite_acces(),false) then raise exception 'Accès interdit'; end if;
if coalesce(trim(p_matricule),'')='' or coalesce(trim(p_nom),'')='' or coalesce(trim(p_fonction),'')='' then raise exception 'Champs obligatoires'; end if;
insert into public.erp_securite_personnel(matricule,nom_complet,fonction,telephone) values(upper(trim(p_matricule)),trim(p_nom),trim(p_fonction),p_telephone);
end $$;
create or replace function public.erp_securite_cloturer(p_site uuid) returns void language plpgsql security definer set search_path='' as $$ begin
if not coalesce(public.erp_securite_acces(),false) then raise exception 'Accès interdit'; end if;
update public.erp_securite_sites set cloture=now() where id=p_site and cloture is null;
update public.erp_securite_affectations set fin=now() where site_id=p_site and fin is null;
end $$;
create or replace function public.erp_securite_deployer(p_agent uuid,p_site uuid,p_service text) returns void language plpgsql security definer set search_path='' as $$ declare terrain boolean; begin
if not coalesce(public.erp_securite_acces(),false) then raise exception 'Accès interdit'; end if;
perform 1 from public.erp_securite_sites where id=p_site and cloture is null for update;
if not found then raise exception 'Site opérationnel requis'; end if;
perform 1 from public.erp_securite_personnel where id=p_agent and actif for update;
terrain:=found;
if not terrain then
perform 1 from public.erp_agents a join public.erp_departements d on d.id=a.departement_id where a.id=p_agent and a.actif and lower(d.nom) ~ '(sécurité|securite|gardiennage)' and lower(d.nom) !~ '(qhse|hse|qualité)' for update of a;
if not found then raise exception 'Agent actif requis'; end if;
end if;
update public.erp_securite_affectations set fin=now() where fin is null and (agent_id=p_agent or personnel_id=p_agent);
insert into public.erp_securite_affectations(agent_id,personnel_id,site_id,service,cree_par) values(case when not terrain then p_agent end,case when terrain then p_agent end,p_site,p_service,auth.uid());
end $$;
revoke all on function public.erp_securite_ajouter(text,text,text,text),public.erp_securite_cloturer(uuid) from public,anon;
grant execute on function public.erp_securite_ajouter(text,text,text,text),public.erp_securite_cloturer(uuid) to authenticated;
commit;