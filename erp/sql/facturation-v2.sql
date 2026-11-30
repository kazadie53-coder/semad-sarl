begin;
alter table public.erp_factures add column if not exists type_document text not null default 'Facture' check(type_document in ('Facture','Pro forma','Avoir'));
alter table public.erp_factures add column if not exists origine uuid references public.erp_factures(id);
alter table public.erp_factures add column if not exists ecriture_id uuid references public.erp_compta_ecritures(id);
alter table public.erp_facture_paiements add column if not exists ecriture_id uuid references public.erp_compta_ecritures(id);
grant insert(type_document) on public.erp_factures to authenticated;
drop policy if exists facture_insert on public.erp_factures;
create policy facture_insert on public.erp_factures for insert to authenticated with check(public.erp_compta_acces() and auteur=auth.uid() and statut='Brouillon' and type_document in ('Facture','Pro forma'));
create or replace function public.erp_facture_avoir(p_id uuid,p_montant numeric,p_motif text) returns void language plpgsql security definer set search_path='' as $$ declare f public.erp_factures%rowtype; reste numeric; begin
if not coalesce(public.erp_compta_acces(),false) then raise exception 'Accès interdit'; end if;
select * into f from public.erp_factures where id=p_id and type_document='Facture' and statut='Validée' for update;
if not found then raise exception 'Facture validée requise'; end if;
select f.total-coalesce((select sum(total) from public.erp_factures where origine=p_id and type_document='Avoir'),0)-coalesce((select sum(montant) from public.erp_facture_paiements where facture_id=p_id),0) into reste;
if p_montant is null or p_montant<=0 or p_montant<>round(p_montant,2) or p_montant>reste or coalesce(trim(p_motif),'')='' then raise exception 'Avoir supérieur au solde disponible ou motif invalide'; end if;
insert into public.erp_factures(client,adresse,objet,quantite,prix,devise,type_document,origine) values(f.client,f.adresse,p_motif,1,p_montant,f.devise,'Avoir',f.id);
end $$;
create or replace function public.erp_facture_valider(p_id uuid) returns void language plpgsql security definer set search_path='' as $$ declare f public.erp_factures%rowtype; eid uuid; begin
if not coalesce(public.erp_agent_actif() and (public.erp_a_role('DG') or public.erp_a_role('ADMIN')),false) then raise exception 'Accès direction requis'; end if;
select * into f from public.erp_factures where id=p_id and statut='Brouillon' for update;
if not found then raise exception 'Document indisponible'; end if;
if f.type_document<>'Pro forma' then
insert into public.erp_compta_ecritures(date_piece,reference,journal,libelle,compte_debit,compte_credit,montant,devise,auteur) values(f.date_piece,f.numero,'VE',f.type_document||' '||f.client,case when f.type_document='Avoir' then '70' else '411' end,case when f.type_document='Avoir' then '411' else '70' end,f.total,f.devise,auth.uid()) returning id into eid;
end if;
update public.erp_factures set statut='Validée',ecriture_id=eid where id=p_id;
end $$;
create or replace function public.erp_facture_payer(p_id uuid,p_montant numeric,p_reference text) returns void language plpgsql security definer set search_path='' as $$ declare f public.erp_factures%rowtype; reste numeric; begin
if not coalesce(public.erp_compta_acces(),false) then raise exception 'Accès interdit'; end if;
select * into f from public.erp_factures where id=p_id and statut='Validée' and type_document='Facture' for update;
if not found then raise exception 'Facture validée requise'; end if;
select f.total-coalesce((select sum(total) from public.erp_factures where origine=p_id and type_document='Avoir'),0)-coalesce((select sum(montant) from public.erp_facture_paiements where facture_id=p_id),0) into reste;
if p_montant is null or p_montant<=0 or p_montant<>round(p_montant,2) or p_montant>reste or coalesce(trim(p_reference),'')='' then raise exception 'Montant ou référence invalide'; end if;
insert into public.erp_facture_paiements(facture_id,montant,reference) values(p_id,p_montant,trim(p_reference));
end $$;
create or replace function public.erp_facture_compta_paiement(p_id uuid,p_mode text) returns void language plpgsql security definer set search_path='' as $$ declare p public.erp_facture_paiements%rowtype; f public.erp_factures%rowtype; eid uuid; begin
if not coalesce(public.erp_compta_acces(),false) then raise exception 'Accès interdit'; end if;
if p_mode is null or p_mode not in ('CA','BQ') then raise exception 'Mode invalide'; end if;
select * into p from public.erp_facture_paiements where id=p_id and ecriture_id is null for update;
if not found then raise exception 'Paiement déjà synchronisé ou introuvable'; end if;
select * into f from public.erp_factures where id=p.facture_id;
insert into public.erp_compta_ecritures(date_piece,reference,journal,libelle,compte_debit,compte_credit,montant,devise,auteur) values(p.date_paiement,'REG-'||p.id,p_mode,'Paiement '||f.numero,case when p_mode='CA' then '57' else '52' end,'411',p.montant,f.devise,auth.uid()) returning id into eid;
update public.erp_facture_paiements set ecriture_id=eid where id=p_id;
end $$;
revoke all on function public.erp_facture_avoir(uuid,numeric,text),public.erp_facture_compta_paiement(uuid,text) from public,anon;
grant execute on function public.erp_facture_avoir(uuid,numeric,text),public.erp_facture_compta_paiement(uuid,text) to authenticated;
commit;