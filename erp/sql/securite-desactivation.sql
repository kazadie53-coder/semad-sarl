begin;
create or replace function public.erp_securite_desactiver(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
if not coalesce(public.erp_securite_acces(),false) then raise exception 'Accès interdit'; end if;
update public.erp_securite_personnel set actif=false where id=p_id;
if not found then raise exception 'Agent de terrain introuvable'; end if;
update public.erp_securite_affectations set fin=now() where personnel_id=p_id and fin is null;
end $$;
revoke all on function public.erp_securite_desactiver(uuid) from public,anon;
grant execute on function public.erp_securite_desactiver(uuid) to authenticated;
commit;