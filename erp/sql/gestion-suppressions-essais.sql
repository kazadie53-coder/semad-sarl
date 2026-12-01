begin;

-- Traçabilité des suppressions d'essais : accessible uniquement à la Direction.
create table if not exists public.erp_nettoyage_historique (
 id uuid primary key default gen_random_uuid(),
 fait_le timestamptz not null default now(),
 fait_par uuid not null default auth.uid(),
 type_element text not null,
 reference_element text not null,
 operation text not null,
 sauvegarde jsonb not null
);
alter table public.erp_nettoyage_historique enable row level security;
revoke all on public.erp_nettoyage_historique from anon,authenticated;
grant select on public.erp_nettoyage_historique to authenticated;
drop policy if exists nettoyage_direction_lecture on public.erp_nettoyage_historique;
create policy nettoyage_direction_lecture on public.erp_nettoyage_historique for select to authenticated
using (public.erp_agent_actif() and (public.erp_a_role('DG') or public.erp_a_role('ADMIN')));

alter table public.erp_circuit_partenaires add column if not exists archive_le timestamptz;

create or replace function public.erp_circuit_supprimer(p_type text,p_id uuid)
returns text language plpgsql security definer set search_path='' as $$
declare rec record; dispo numeric; reserve numeric; texte text; snapshot jsonb;
begin
 if not coalesce(public.erp_agent_actif(),false) then raise exception 'Accès refusé'; end if;
 if p_type='commande' then
  if not public.erp_circuit_droit('commande') then raise exception 'Accès commercial refusé'; end if;
  select * into rec from public.erp_circuit_commandes where id=p_id for update;
  if not found then raise exception 'Commande introuvable'; end if;
  if rec.statut<>'Préparée' or rec.facture_id is not null then raise exception 'Commande déjà payée : suppression réservée au nettoyage comptable des essais'; end if;
  select jsonb_build_object('commande',to_jsonb(rec),'lignes',coalesce(jsonb_agg(to_jsonb(l)), '[]'::jsonb))
    into snapshot from public.erp_circuit_lignes l where l.commande_id=p_id;
  delete from public.erp_circuit_lignes where commande_id=p_id;
  delete from public.erp_circuit_commandes where id=p_id;
  texte:=rec.numero;
 elsif p_type='transfert' then
  if not public.erp_circuit_droit('logistique') then raise exception 'Accès logistique requis'; end if;
  select * into rec from public.erp_circuit_transferts where id=p_id for update;
  if not found then raise exception 'Transfert introuvable'; end if;
  snapshot:=to_jsonb(rec);texte:=rec.reference;
  if rec.statut='Réceptionné' then
   select quantite into dispo from public.erp_circuit_stocks where produit_id=rec.produit_id and lieu=rec.vers_lieu for update;
   if coalesce(dispo,0)<rec.quantite then raise exception 'Stock déjà utilisé : retour physique préalable nécessaire'; end if;
   if rec.vers_lieu='VENTE' then
    select coalesce(sum(l.quantite),0) into reserve
      from public.erp_circuit_lignes l
      join public.erp_circuit_commandes c on c.id=l.commande_id
      where l.produit_id=rec.produit_id and c.statut in ('Préparée','Payée');
    if dispo-rec.quantite<reserve then raise exception 'Stock réservé aux commandes : supprimer les commandes en attente avant ce transfert'; end if;
   end if;
   update public.erp_circuit_stocks set quantite=quantite-rec.quantite where produit_id=rec.produit_id and lieu=rec.vers_lieu;
   insert into public.erp_circuit_stocks(produit_id,lieu,quantite) values(rec.produit_id,rec.de_lieu,rec.quantite)
    on conflict(produit_id,lieu) do update set quantite=public.erp_circuit_stocks.quantite+excluded.quantite;
   delete from public.erp_circuit_mouvements where nature='TRANSFERT' and piece_id=p_id;
  end if;
  delete from public.erp_circuit_transferts where id=p_id;
 elsif p_type='production' then
  if not public.erp_circuit_droit('production') then raise exception 'Accès production requis'; end if;
  select * into rec from public.erp_circuit_productions where id=p_id for update;
  if not found then raise exception 'Production introuvable'; end if;
  select quantite into dispo from public.erp_circuit_stocks where produit_id=rec.produit_id and lieu='PRODUCTION' for update;
  if coalesce(dispo,0)<rec.quantite-rec.pertes then raise exception 'Production déjà transférée : annuler les transferts associés avant de supprimer cet essai'; end if;
  snapshot:=to_jsonb(rec);texte:=p_id::text;
  update public.erp_circuit_stocks set quantite=quantite-(rec.quantite-rec.pertes) where produit_id=rec.produit_id and lieu='PRODUCTION';
  delete from public.erp_circuit_mouvements where nature='PRODUCTION' and piece_id=p_id;
  delete from public.erp_circuit_productions where id=p_id;
 elsif p_type='produit' then
  if not public.erp_circuit_droit('catalogue') then raise exception 'Accès catalogue refusé'; end if;
  select * into rec from public.erp_circuit_produits where id=p_id for update;
  if not found then raise exception 'Produit introuvable'; end if;
  snapshot:=to_jsonb(rec);texte:=rec.code;
  if exists(select 1 from public.erp_circuit_productions where produit_id=p_id)
     or exists(select 1 from public.erp_circuit_transferts where produit_id=p_id)
     or exists(select 1 from public.erp_circuit_lignes where produit_id=p_id)
     or exists(select 1 from public.erp_circuit_mouvements where produit_id=p_id)
     or exists(select 1 from public.erp_circuit_stocks where produit_id=p_id and quantite<>0) then
   update public.erp_circuit_produits set actif=false where id=p_id;
   insert into public.erp_nettoyage_historique(type_element,reference_element,operation,sauvegarde)
   values(p_type,texte,'ARCHIVAGE',snapshot);
   return 'Produit archivé : historique et stocks conservés';
  end if;
  delete from public.erp_circuit_stocks where produit_id=p_id and quantite=0;
  delete from public.erp_circuit_produits where id=p_id;
 elsif p_type='partenaire' then
  if not public.erp_circuit_droit('partenaires') then raise exception 'Accès partenaires refusé'; end if;
  select * into rec from public.erp_circuit_partenaires where id=p_id for update;
  if not found then raise exception 'Partenaire introuvable'; end if;
  snapshot:=to_jsonb(rec);texte:=rec.nom;
  if exists(select 1 from public.erp_circuit_commandes where partenaire_id=p_id) then
   update public.erp_circuit_partenaires set archive_le=now() where id=p_id;
   insert into public.erp_nettoyage_historique(type_element,reference_element,operation,sauvegarde)
   values(p_type,texte,'ARCHIVAGE',snapshot);
   return 'Partenaire archivé : commandes conservées';
  end if;
  delete from public.erp_circuit_partenaires where id=p_id;
 else
  raise exception 'Catégorie de suppression inconnue';
 end if;
 insert into public.erp_nettoyage_historique(type_element,reference_element,operation,sauvegarde)
 values(p_type,texte,'SUPPRESSION',snapshot);
 return 'Élément retiré : '||coalesce(texte,p_id::text);
end $$;

-- Suppression de factures d'essai : uniquement lorsque toutes les pièces comptables restent provisoires.
-- Les factures déjà comptabilisées et les marchandises déjà livrées ne sont pas purgées.
create or replace function public.erp_essai_supprimer_facture(p_id uuid)
returns text language plpgsql security definer set search_path='' as $$
declare f public.erp_factures%rowtype; commande_rec record; snapshot jsonb; pay_ids uuid[];
begin
 if not coalesce(public.erp_agent_actif() and (public.erp_a_role('DG') or public.erp_a_role('ADMIN')),false)
  then raise exception 'Nettoyage des factures réservé à la Direction'; end if;
 select * into f from public.erp_factures where id=p_id for update;
 if not found then raise exception 'Facture introuvable'; end if;
 if exists(select 1 from public.erp_factures where origine=p_id) then
  raise exception 'Facture liée à un avoir : régularisation comptable nécessaire'; end if;
 if exists(select 1 from public.erp_circuit_commandes where facture_id=p_id and statut='Livrée')
  then raise exception 'Marchandise déjà livrée : retour et régularisation nécessaires'; end if;
 if exists(
  select 1 from public.erp_compta_ecritures e
  where (e.id=f.ecriture_id
     or e.reference=f.numero
     or e.reference in (select 'REG-'||p.id::text from public.erp_facture_paiements p where p.facture_id=p_id)
     or e.id in (select p.ecriture_id from public.erp_facture_paiements p where p.facture_id=p_id))
    and e.statut<>'Brouillon'
 ) then raise exception 'Écriture comptable déjà validée : suppression impossible'; end if;
 select to_jsonb(cmd) into snapshot from public.erp_circuit_commandes cmd where cmd.facture_id=p_id;
 select jsonb_build_object(
 'facture',to_jsonb(f),
 'commande',snapshot,
 'lignes_commande',coalesce((select jsonb_agg(to_jsonb(l)) from public.erp_circuit_lignes l join public.erp_circuit_commandes cmd on cmd.id=l.commande_id where cmd.facture_id=p_id),'[]'::jsonb),
 'paiements',coalesce((select jsonb_agg(to_jsonb(p)) from public.erp_facture_paiements p where p.facture_id=p_id),'[]'::jsonb),
 'ecritures',coalesce((select jsonb_agg(to_jsonb(e)) from public.erp_compta_ecritures e
  where e.id=f.ecriture_id or e.reference=f.numero
   or e.reference in (select 'REG-'||p.id::text from public.erp_facture_paiements p where p.facture_id=p_id)
   or e.id in (select p.ecriture_id from public.erp_facture_paiements p where p.facture_id=p_id)),'[]'::jsonb))
 into snapshot;
 -- Les commandes intégrées doivent être retirées pour lever leurs réservations.
 for commande_rec in select id,statut from public.erp_circuit_commandes where facture_id=p_id for update loop
  if commande_rec.statut<>'Payée' then raise exception 'Commande non purgeable : statut %',commande_rec.statut; end if;
  delete from public.erp_circuit_lignes where commande_id=commande_rec.id;
  delete from public.erp_circuit_commandes where id=commande_rec.id;
 end loop;
 select array_agg(id) into pay_ids from public.erp_facture_paiements where facture_id=p_id;
 -- Rupture des relations par suppression des paiements et de la facture, suivie des brouillons.
 delete from public.erp_facture_paiements where facture_id=p_id;
 delete from public.erp_factures where id=p_id;
 delete from public.erp_compta_ecritures e
  where e.statut='Brouillon' and
    (e.id=f.ecriture_id or e.reference=f.numero
     or (pay_ids is not null and e.reference=any(select 'REG-'||x::text from unnest(pay_ids) x)));
 insert into public.erp_nettoyage_historique(type_element,reference_element,operation,sauvegarde)
 values('facture',f.numero,'SUPPRESSION_ESSAI',snapshot);
 return 'Facture d’essai supprimée, écritures provisoires retirées : '||f.numero;
end $$;

revoke all on function public.erp_circuit_supprimer(text,uuid),public.erp_essai_supprimer_facture(uuid)
 from public,anon;
grant execute on function public.erp_circuit_supprimer(text,uuid),public.erp_essai_supprimer_facture(uuid)
 to authenticated;
commit;
select 'Gestion des suppressions ERP installée' as resultat;
