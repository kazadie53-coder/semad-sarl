begin;
-- SEMAD: chain of custody, inventory and cash sales. No existing ERP tables are dropped.
create sequence if not exists public.erp_circuit_commande_seq;
create sequence if not exists public.erp_circuit_transfert_seq;
create table if not exists public.erp_circuit_produits(
 id uuid primary key default gen_random_uuid(),code text not null unique,designation text not null,
 unite text not null,conditionnement text,prix numeric(18,2) not null check(prix>0),
 devise text not null check(devise in ('USD','CDF')),
 cout_unitaire numeric(18,2) not null default 0 check(cout_unitaire>=0),
 seuil numeric(18,2) not null default 0 check(seuil>=0),
 actif boolean not null default true,created_at timestamptz not null default now(),cree_par uuid default auth.uid());
create table if not exists public.erp_circuit_stocks(
 produit_id uuid not null references public.erp_circuit_produits(id),
 lieu text not null check(lieu in ('PRODUCTION','CENTRAL','VENTE')),
 quantite numeric(18,2) not null default 0 check(quantite>=0),
 primary key(produit_id,lieu));
create table if not exists public.erp_circuit_productions(
 id uuid primary key default gen_random_uuid(),produit_id uuid not null references public.erp_circuit_produits(id),
 secteur text not null check(secteur in ('Avicole','Végétal','Autre')),
 quantite numeric(18,2) not null check(quantite>0),
 pertes numeric(18,2) not null default 0 check(pertes>=0 and pertes<quantite),
 date_production date not null default current_date,cree_par uuid not null default auth.uid(),
 created_at timestamptz not null default now());
create table if not exists public.erp_circuit_transferts(
 id uuid primary key default gen_random_uuid(),
 reference text unique not null default ('SEMAD-BT-'||to_char(current_date,'YYYY')||'-'||lpad(nextval('public.erp_circuit_transfert_seq')::text,7,'0')),
 produit_id uuid not null references public.erp_circuit_produits(id),
 de_lieu text not null check(de_lieu in ('PRODUCTION','CENTRAL')),
 vers_lieu text not null check(vers_lieu in ('CENTRAL','VENTE')),
 quantite numeric(18,2) not null check(quantite>0),statut text not null default 'En attente' check(statut in ('En attente','Réceptionné')),
 expediteur uuid not null default auth.uid(),recepteur uuid,date_reception timestamptz,created_at timestamptz not null default now(),
 check(de_lieu<>vers_lieu));
create table if not exists public.erp_circuit_partenaires(
 id uuid primary key default gen_random_uuid(),nom text not null,type_partenaire text not null default 'Commercial',
 contact text,telephone text,created_at timestamptz not null default now(),cree_par uuid default auth.uid());
create table if not exists public.erp_circuit_commandes(
 id uuid primary key default gen_random_uuid(),
 numero text unique not null default ('SEMAD-BC-'||to_char(current_date,'YYYY')||'-'||lpad(nextval('public.erp_circuit_commande_seq')::text,7,'0')),
 client text not null,adresse text,telephone text,civilite text not null default 'Monsieur',
 partenaire_id uuid references public.erp_circuit_partenaires(id),
 devise text not null check(devise in ('USD','CDF')),
 total numeric(18,2) not null check(total>0),
 statut text not null default 'Préparée' check(statut in ('Préparée','Payée','Livrée')),
 facture_id uuid unique references public.erp_factures(id),
 created_at timestamptz not null default now(),cree_par uuid not null default auth.uid(),
 payee_le timestamptz,livree_le timestamptz,livree_par uuid);
create table if not exists public.erp_circuit_lignes(
 commande_id uuid not null references public.erp_circuit_commandes(id),
 produit_id uuid not null references public.erp_circuit_produits(id),
 quantite numeric(18,2) not null check(quantite>0),
 prix numeric(18,2) not null check(prix>0),
 cout numeric(18,2) not null check(cout>=0),
 primary key(commande_id,produit_id));
create table if not exists public.erp_circuit_mouvements(
 id uuid primary key default gen_random_uuid(),produit_id uuid not null references public.erp_circuit_produits(id),
 nature text not null check(nature in ('PRODUCTION','TRANSFERT','LIVRAISON')),
 origine text,destination text,quantite numeric(18,2) not null check(quantite>0),
 piece_id uuid not null,fait_par uuid not null default auth.uid(),created_at timestamptz not null default now(),
 unique(nature,piece_id,produit_id));
create or replace function public.erp_circuit_droit(p_action text) returns boolean
language sql stable security definer set search_path='' as $$
select coalesce(public.erp_agent_actif(),false) and (
 public.erp_a_role('DG') or public.erp_a_role('ADMIN') or exists(
 select 1 from public.erp_agents a join public.erp_departements d on d.id=a.departement_id
 where a.id=auth.uid() and
 case
 when p_action='catalogue' then lower(d.nom) ~ '(logistique|commerce|vente)'
 when p_action='production' then lower(d.nom) ~ '(agriculture|élevage|elevage|production)'
 when p_action='logistique' then lower(d.nom) ~ '(logistique|approvisionnement|magasin|stock)'
 when p_action='commande' then lower(d.nom) ~ '(commerce|vente|commercial)'
 when p_action='facturation' then lower(d.nom) ~ '(finance|comptab|caisse)'
 when p_action='livraison' then lower(d.nom) ~ '(logistique|commerce|vente|magasin)'
 when p_action='partenaires' then lower(d.nom) ~ '(commerce|marketing)'
 when p_action='lecture' then lower(d.nom) ~ '(agriculture|élevage|elevage|production|logistique|commerce|vente|finance|comptab|magasin)'
 else false end
 )) $$;
do $$ declare t text;begin
 foreach t in array array['erp_circuit_produits','erp_circuit_stocks','erp_circuit_productions','erp_circuit_transferts','erp_circuit_partenaires','erp_circuit_commandes','erp_circuit_lignes','erp_circuit_mouvements'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('drop policy if exists circuit_lecture on public.%I',t);
 execute format('create policy circuit_lecture on public.%I for select to authenticated using(public.erp_circuit_droit(''lecture''))',t);
 end loop;
end $$;
-- Marketing can read partner records without visibility into operational costs or payments.
drop policy if exists circuit_partenaire_marketing on public.erp_circuit_partenaires;
create policy circuit_partenaire_marketing on public.erp_circuit_partenaires for select to authenticated
using(public.erp_circuit_droit('partenaires'));
create or replace function public.erp_circuit_ajouter_produit(p_code text,p_nom text,p_unite text,p_conditionnement text,p_prix numeric,p_devise text,p_cout numeric,p_seuil numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare ident uuid;begin
 if not public.erp_circuit_droit('catalogue') then raise exception 'Accès catalogue refusé';end if;
 if coalesce(trim(p_code),'')='' or coalesce(trim(p_nom),'')='' or coalesce(trim(p_unite),'')='' or p_prix is null or p_prix<=0 or p_devise not in ('USD','CDF') or coalesce(p_cout,-1)<0 or coalesce(p_seuil,-1)<0 then raise exception 'Produit invalide';end if;
 insert into public.erp_circuit_produits(code,designation,unite,conditionnement,prix,devise,cout_unitaire,seuil)
 values(upper(trim(p_code)),trim(p_nom),trim(p_unite),p_conditionnement,p_prix,p_devise,p_cout,p_seuil) returning id into ident;
 return ident;
end $$;
create or replace function public.erp_circuit_produire(p_produit uuid,p_secteur text,p_quantite numeric,p_pertes numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare ident uuid;begin
 if not public.erp_circuit_droit('production') then raise exception 'Accès production refusé';end if;
 if p_secteur not in ('Avicole','Végétal','Autre') or p_quantite is null or p_quantite<=0 or p_pertes is null or p_pertes<0 or p_pertes>=p_quantite then raise exception 'Production invalide';end if;
 insert into public.erp_circuit_productions(produit_id,secteur,quantite,pertes) values(p_produit,p_secteur,p_quantite,p_pertes) returning id into ident;
 insert into public.erp_circuit_stocks(produit_id,lieu,quantite) values(p_produit,'PRODUCTION',p_quantite-p_pertes)
 on conflict(produit_id,lieu) do update set quantite=public.erp_circuit_stocks.quantite+excluded.quantite;
 insert into public.erp_circuit_mouvements(produit_id,nature,origine,destination,quantite,piece_id)
 values(p_produit,'PRODUCTION',null,'PRODUCTION',p_quantite-p_pertes,ident);
 return ident;
end $$;
create or replace function public.erp_circuit_demander_transfert(p_produit uuid,p_de text,p_vers text,p_quantite numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare ident uuid;begin
 if not public.erp_circuit_droit('logistique') and not public.erp_circuit_droit('production') then raise exception 'Accès transfert refusé';end if;
 if (p_de,p_vers) not in (('PRODUCTION','CENTRAL'),('CENTRAL','VENTE')) or p_quantite is null or p_quantite<=0 then raise exception 'Transfert invalide';end if;
 insert into public.erp_circuit_transferts(produit_id,de_lieu,vers_lieu,quantite) values(p_produit,p_de,p_vers,p_quantite) returning id into ident;
 return ident;
end $$;
create or replace function public.erp_circuit_receptionner(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare t public.erp_circuit_transferts%rowtype; n numeric;begin
 if not public.erp_circuit_droit('logistique') then raise exception 'Réception réservée à la logistique';end if;
 select * into t from public.erp_circuit_transferts where id=p_id for update;
 if not found or t.statut<>'En attente' then raise exception 'Transfert indisponible';end if;
 select quantite into n from public.erp_circuit_stocks where produit_id=t.produit_id and lieu=t.de_lieu for update;
 if coalesce(n,0)<t.quantite then raise exception 'Stock source insuffisant';end if;
 update public.erp_circuit_stocks set quantite=quantite-t.quantite where produit_id=t.produit_id and lieu=t.de_lieu;
 insert into public.erp_circuit_stocks(produit_id,lieu,quantite) values(t.produit_id,t.vers_lieu,t.quantite)
 on conflict(produit_id,lieu) do update set quantite=public.erp_circuit_stocks.quantite+excluded.quantite;
 update public.erp_circuit_transferts set statut='Réceptionné',recepteur=auth.uid(),date_reception=now() where id=p_id;
 insert into public.erp_circuit_mouvements(produit_id,nature,origine,destination,quantite,piece_id)
 values(t.produit_id,'TRANSFERT',t.de_lieu,t.vers_lieu,t.quantite,t.id);
end $$;
create or replace function public.erp_circuit_ajouter_partenaire(p_nom text,p_type text,p_contact text,p_telephone text)
returns uuid language plpgsql security definer set search_path='' as $$
declare ident uuid;begin
 if not public.erp_circuit_droit('partenaires') then raise exception 'Accès partenaire refusé';end if;
 if coalesce(trim(p_nom),'')='' then raise exception 'Nom requis';end if;
 insert into public.erp_circuit_partenaires(nom,type_partenaire,contact,telephone)
 values(trim(p_nom),coalesce(nullif(trim(p_type),''),'Commercial'),p_contact,p_telephone) returning id into ident;
 return ident;
end $$;
create or replace function public.erp_circuit_commander(p_client text,p_civilite text,p_adresse text,p_telephone text,p_partenaire uuid,p_lignes jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare ident uuid; l jsonb; item uuid; n numeric; available numeric; reserved numeric; p public.erp_circuit_produits%rowtype; currency text; total numeric:=0;begin
 if not public.erp_circuit_droit('commande') then raise exception 'Accès vente refusé';end if;
 if coalesce(trim(p_client),'')='' or p_lignes is null or jsonb_typeof(p_lignes)<>'array' or jsonb_array_length(p_lignes) not between 1 and 10 then raise exception 'Client et 1 à 10 produits requis';end if;
 -- All stock locks acquired in UUID order; independent requests cannot oversell reserved stock.
 for l in select value from jsonb_array_elements(p_lignes) order by value->>'produit_id' loop
 item:=(l->>'produit_id')::uuid;n:=(l->>'quantite')::numeric;
 if n is null or n<=0 then raise exception 'Quantité invalide';end if;
 select * into p from public.erp_circuit_produits where id=item and actif;
 if not found then raise exception 'Produit inconnu';end if;
 if currency is not null and p.devise<>currency then raise exception 'Devises différentes : commandes distinctes requises';end if;
 currency:=p.devise;
 select quantite into available from public.erp_circuit_stocks where produit_id=item and lieu='VENTE' for update;
 select coalesce(sum(lg.quantite),0) into reserved from public.erp_circuit_lignes lg
 join public.erp_circuit_commandes c on c.id=lg.commande_id
 where lg.produit_id=item and c.statut in ('Préparée','Payée');
 if coalesce(available,0)-reserved<n then raise exception 'Stock commercial disponible insuffisant pour %',p.designation;end if;
 total:=total+round(p.prix*n,2);
 end loop;
 insert into public.erp_circuit_commandes(client,civilite,adresse,telephone,partenaire_id,devise,total)
 values(trim(p_client),coalesce(nullif(trim(p_civilite),''),'Monsieur'),p_adresse,p_telephone,p_partenaire,currency,total)
 returning id into ident;
 for l in select value from jsonb_array_elements(p_lignes) loop
 item:=(l->>'produit_id')::uuid;n:=(l->>'quantite')::numeric;
 select * into p from public.erp_circuit_produits where id=item;
 insert into public.erp_circuit_lignes(commande_id,produit_id,quantite,prix,cout)
 values(ident,item,n,p.prix,p.cout_unitaire);
 end loop;
 return ident;
end $$;
create or replace function public.erp_circuit_facturer(p_commande uuid,p_mode text)
returns uuid language plpgsql security definer set search_path='' as $$
declare c public.erp_circuit_commandes%rowtype; fid uuid; data jsonb;begin
 if not public.erp_circuit_droit('facturation') then raise exception 'Accès facturation refusé';end if;
 if p_mode not in ('CA','BQ') then raise exception 'Mode de paiement invalide';end if;
 select * into c from public.erp_circuit_commandes where id=p_commande for update;
 if not found or c.statut<>'Préparée' then raise exception 'Commande indisponible ou déjà payée';end if;
 select jsonb_agg(jsonb_build_object('designation',p.designation,'quantite',l.quantite,'prix',l.prix) order by p.code) into data
 from public.erp_circuit_lignes l join public.erp_circuit_produits p on p.id=l.produit_id where l.commande_id=c.id;
 if data is null then raise exception 'Commande vide';end if;
 insert into public.erp_factures(client,adresse,telephone,civilite,objet,quantite,prix,devise,type_document,lignes,mode_paiement)
 values(c.client,c.adresse,c.telephone,c.civilite,'Commande '||c.numero,1,c.total,c.devise,'Facture',data,p_mode)
 returning id into fid;
 perform public.erp_facture_valider_comptant(fid);
 update public.erp_circuit_commandes set facture_id=fid,statut='Payée',payee_le=now() where id=c.id;
 return fid;
end $$;
create or replace function public.erp_circuit_livrer(p_commande uuid) returns void language plpgsql security definer set search_path='' as $$
declare c public.erp_circuit_commandes%rowtype; l record;n numeric;begin
 if not public.erp_circuit_droit('livraison') then raise exception 'Accès livraison refusé';end if;
 select * into c from public.erp_circuit_commandes where id=p_commande for update;
 if not found or c.statut<>'Payée' or c.facture_id is null then raise exception 'Livraison interdite : paiement requis ou livraison déjà faite';end if;
 for l in select * from public.erp_circuit_lignes where commande_id=c.id order by produit_id loop
 select quantite into n from public.erp_circuit_stocks where produit_id=l.produit_id and lieu='VENTE' for update;
 if coalesce(n,0)<l.quantite then raise exception 'Stock insuffisant pour livraison';end if;
 update public.erp_circuit_stocks set quantite=quantite-l.quantite where produit_id=l.produit_id and lieu='VENTE';
 insert into public.erp_circuit_mouvements(produit_id,nature,origine,destination,quantite,piece_id)
 values(l.produit_id,'LIVRAISON','VENTE','CLIENT',l.quantite,c.id);
 end loop;
 update public.erp_circuit_commandes set statut='Livrée',livree_le=now(),livree_par=auth.uid() where id=c.id;
end $$;
revoke all on function public.erp_circuit_droit(text),
 public.erp_circuit_ajouter_produit(text,text,text,text,numeric,text,numeric,numeric),
 public.erp_circuit_produire(uuid,text,numeric,numeric),
 public.erp_circuit_demander_transfert(uuid,text,text,numeric),
 public.erp_circuit_receptionner(uuid),
 public.erp_circuit_ajouter_partenaire(text,text,text,text),
 public.erp_circuit_commander(text,text,text,text,uuid,jsonb),
 public.erp_circuit_facturer(uuid,text),public.erp_circuit_livrer(uuid) from public,anon;
grant execute on function public.erp_circuit_droit(text),
 public.erp_circuit_ajouter_produit(text,text,text,text,numeric,text,numeric,numeric),
 public.erp_circuit_produire(uuid,text,numeric,numeric),
 public.erp_circuit_demander_transfert(uuid,text,text,numeric),
 public.erp_circuit_receptionner(uuid),
 public.erp_circuit_ajouter_partenaire(text,text,text,text),
 public.erp_circuit_commander(text,text,text,text,uuid,jsonb),
 public.erp_circuit_facturer(uuid,text),public.erp_circuit_livrer(uuid) to authenticated;
grant usage on sequence public.erp_circuit_commande_seq,public.erp_circuit_transfert_seq to authenticated;
commit;
select 'Chaîne ERP installée : produits, production, stocks, transferts, ventes, caisse, livraison' as resultat;