begin;
alter table public.erp_factures add column if not exists annule_le timestamptz;
alter table public.erp_factures add column if not exists annule_par uuid;
alter table public.erp_factures add column if not exists motif_annulation text;
create or replace function public.erp_facture_annuler(p_id uuid,p_motif text) returns void language plpgsql security definer set search_path='' as $$
declare f public.erp_factures%rowtype; c public.erp_compta_ecritures%rowtype;
begin
if not coalesce(public.erp_compta_acces(),false) then raise exception 'Accès interdit'; end if;
select * into f from public.erp_factures where id=p_id and statut='Validée' and type_document='Facture' and annule_le is null for update;
if not found then raise exception 'Facture indisponible'; end if;
if coalesce(trim(p_motif),'')='' or exists(select 1 from public.erp_facture_paiements where facture_id=p_id) or exists(select 1 from public.erp_factures where origine=p_id) then raise exception 'Motif requis et aucun paiement ou avoir autorisé'; end if;
if f.ecriture_id is not null then
select * into c from public.erp_compta_ecritures where id=f.ecriture_id for update;
if not found then raise exception 'Écriture introuvable'; end if;
if c.statut='Brouillon' then
update public.erp_factures set ecriture_id=null where id=p_id;
delete from public.erp_compta_ecritures where id=c.id;
else
raise exception 'Écriture déjà comptabilisée : utiliser un avoir';
end if;
end if;
update public.erp_factures set annule_le=now(),annule_par=auth.uid(),motif_annulation=trim(p_motif) where id=p_id;
end $$;
revoke all on function public.erp_facture_annuler(uuid,text) from public,anon;
grant execute on function public.erp_facture_annuler(uuid,text) to authenticated;
create or replace function public.erp_facture_bloquer_annulee() returns trigger language plpgsql set search_path='' as $$
declare a timestamptz; begin
select annule_le into a from public.erp_factures where id=case when TG_TABLE_NAME='erp_facture_paiements' then (to_jsonb(new)->>'facture_id')::uuid else (to_jsonb(new)->>'origine')::uuid end for update;
if a is not null then raise exception 'Facture annulée'; end if; return new;
end $$;
drop trigger if exists facture_annulee_paiement on public.erp_facture_paiements;
create trigger facture_annulee_paiement before insert on public.erp_facture_paiements for each row execute function public.erp_facture_bloquer_annulee();
drop trigger if exists facture_annulee_avoir on public.erp_factures;
create trigger facture_annulee_avoir before insert on public.erp_factures for each row execute function public.erp_facture_bloquer_annulee();
commit;