begin;
create or replace function public.erp_facture_valider(p_id uuid) returns void language plpgsql security definer set search_path='' as $$ declare f public.erp_factures%rowtype; eid uuid; begin
if not coalesce(public.erp_compta_acces(),false) then raise exception 'Accès finance requis'; end if;
select * into f from public.erp_factures where id=p_id and statut='Brouillon' for update;
if not found then raise exception 'Document indisponible'; end if;
if f.type_document<>'Pro forma' then
insert into public.erp_compta_ecritures(date_piece,reference,journal,libelle,compte_debit,compte_credit,montant,devise,auteur) values(f.date_piece,f.numero,'VE',f.type_document||' '||f.client,case when f.type_document='Avoir' then '70' else '411' end,case when f.type_document='Avoir' then '411' else '70' end,f.total,f.devise,auth.uid()) returning id into eid;
end if;
update public.erp_factures set statut='Validée',ecriture_id=eid where id=p_id;
end $$;
create or replace function public.erp_facture_encaisser(p_id uuid,p_montant numeric,p_reference text,p_mode text) returns void language plpgsql security definer set search_path='' as $$ declare f public.erp_factures%rowtype; reste numeric; pid uuid; begin
if not coalesce(public.erp_compta_acces(),false) then raise exception 'Accès interdit'; end if;
select * into f from public.erp_factures where id=p_id and statut='Validée' and type_document='Facture' for update;
if not found then raise exception 'Facture validée requise'; end if;
select f.total-coalesce((select sum(total) from public.erp_factures where origine=p_id and type_document='Avoir'),0)-coalesce((select sum(montant) from public.erp_facture_paiements where facture_id=p_id),0) into reste;
if p_montant is null or p_montant<=0 or p_montant<>round(p_montant,2) or p_montant>reste or coalesce(trim(p_reference),'')='' then raise exception 'Montant ou référence invalide'; end if;
insert into public.erp_facture_paiements(facture_id,montant,reference) values(p_id,p_montant,trim(p_reference)) returning id into pid;
perform public.erp_facture_compta_paiement(pid,p_mode);
end $$;
revoke all on function public.erp_facture_encaisser(uuid,numeric,text,text) from public,anon;
grant execute on function public.erp_facture_encaisser(uuid,numeric,text,text) to authenticated;
commit;