begin;
alter table public.erp_factures add column if not exists mode_paiement text check(mode_paiement in ('CA','BQ'));
grant insert(mode_paiement) on public.erp_factures to authenticated;
create or replace function public.erp_facture_valider_comptant(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare f public.erp_factures%rowtype;
begin
if not coalesce(public.erp_compta_acces(),false) then raise exception 'Accès interdit'; end if;
select * into f from public.erp_factures where id=p_id and statut='Brouillon' and annule_le is null for update;
if not found then raise exception 'Brouillon introuvable'; end if;
if f.type_document='Facture' and f.mode_paiement is null then raise exception 'Mode de paiement requis'; end if;
perform public.erp_facture_valider(p_id);
if f.type_document='Facture' then
perform public.erp_facture_encaisser(p_id,f.total,f.numero,f.mode_paiement);
end if;
end $$;
revoke all on function public.erp_facture_valider_comptant(uuid) from public,anon;
grant execute on function public.erp_facture_valider_comptant(uuid) to authenticated;
commit;