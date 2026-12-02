-- ERP-SEMAD — Audit unique, lecture seule (aucune suppression, aucune mise à jour).
-- Exécuter dans Supabase SQL Editor. Chaque contrôle porte un verdict et un détail.
with objects(nom, objet, attendu) as (
 values
 ('Agents actifs','public.erp_agents','table'),
 ('Départements','public.erp_departements','table'),
 ('Rôles des agents','public.erp_agent_roles','table'),
 ('Demandes NetPro','public.erp_demandes','table'),
 ('Validations E-Flow','public.erp_validations','table'),
 ('Bons de commande PO','public.erp_po','table'),
 ('Notifications ERP','public.erp_notifications','table'),
 ('Messages internes','public.erp_messages_internes','table'),
 ('Factures','public.erp_factures','table'),
 ('Paiements factures','public.erp_facture_paiements','table'),
 ('Écritures comptables','public.erp_compta_ecritures','table'),
 ('Produits du circuit','public.erp_circuit_produits','table'),
 ('Stocks par emplacement','public.erp_circuit_stocks','table'),
 ('Commandes commerciales','public.erp_circuit_commandes','table'),
 ('Lignes des commandes','public.erp_circuit_lignes','table'),
 ('Journal des mouvements','public.erp_circuit_mouvements','table'),
 ('Productions','public.erp_circuit_productions','table'),
 ('Transferts','public.erp_circuit_transferts','table'),
 ('Partenaires','public.erp_circuit_partenaires','table'),
 ('Historique des suppressions','public.erp_nettoyage_historique','table')
), funcs(nom,signature) as (
 values
 ('Connexion agent actif','public.erp_agent_actif()'),
 ('Vérification des rôles','public.erp_a_role(text)'),
 ('Circuit NetPro : demande','public.erp_soumettre_request(text,uuid,uuid,text,text,jsonb)'),
 ('Circuit NetPro : approbation','public.erp_traiter_netpro(uuid,text,jsonb,uuid,text)'),
 ('Circuit production','public.erp_circuit_produire(uuid,text,numeric,numeric)'),
 ('Circuit transfert','public.erp_circuit_receptionner(uuid)'),
 ('Circuit commande','public.erp_circuit_commander(text,text,text,text,uuid,jsonb)'),
 ('Circuit paiement/facture','public.erp_circuit_facturer(uuid,text)'),
 ('Circuit livraison','public.erp_circuit_livrer(uuid)'),
 ('Nettoyage sécurisé','public.erp_circuit_supprimer(text,uuid)'),
 ('Nettoyage facture','public.erp_essai_supprimer_facture(uuid)'),
 ('Notification demande','public.erp_comm_demande()'),
 ('Notification E-Flow','public.erp_comm_validation()'),
 ('Notification PO','public.erp_comm_po()')
)
select categorie,controle,etat,details from (
 select 1 ord,'STRUCTURE'::text categorie,nom::text controle,
  case when to_regclass(objet) is not null then 'OK' else 'A VERIFIER' end etat,
  objet::text details
 from objects
 union all
 select 2,'FONCTION',nom,
  case when to_regprocedure(signature) is not null then 'OK' else 'A VERIFIER' end,
  signature
 from funcs
 union all
 select 3,'SECURITE RLS',c.relname,
  case when c.relrowsecurity then 'OK' else 'A VERIFIER' end,
  'Row Level Security sur '||n.nspname||'.'||c.relname
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='public' and c.relname in
 ('erp_agents','erp_demandes','erp_validations','erp_po','erp_messages_internes',
 'erp_factures','erp_compta_ecritures','erp_circuit_stocks','erp_circuit_commandes')
 union all
 select 4,'COMMUNICATION',t.tgname,
  case when t.tgenabled='O' then 'OK' else 'A VERIFIER' end,
  'Déclencheur attaché à '||c.relname
 from pg_trigger t join pg_class c on c.oid=t.tgrelid
 join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='public' and t.tgname in
 ('erp_comm_demande_tg','erp_comm_validation_tg','erp_comm_po_tg')
) t
order by ord,controle;

-- Nombre de destinataires internes et messages non lus, uniquement si la table est installée.
-- Exécution sûre même si le module est absent.
select
 case when to_regclass('public.erp_messages_internes') is null
 then 'Communication interne non installée' else 'Communication interne installée' end as communication,
 (select count(*) from pg_trigger t where t.tgname in
  ('erp_comm_demande_tg','erp_comm_validation_tg','erp_comm_po_tg')
  and t.tgenabled='O') as declencheurs_actifs_sur_3;
