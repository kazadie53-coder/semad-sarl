-- SEMAD SARL - AUDIT ERP GLOBAL
-- Lecture seule : aucun changement de schema, aucune suppression de donnees.
with objets(nom,objet) as (
 values
 ('Agents et profils','public.erp_agents'),
 ('Departements','public.erp_departements'),
 ('Roles des agents','public.erp_agent_roles'),
 ('Demandes NetPro / E-Flow','public.erp_demandes'),
 ('Etapes de validation','public.erp_validations'),
 ('Purchase Orders','public.erp_po'),
 ('Notifications classiques','public.erp_notifications'),
 ('Notifications interservices','public.erp_messages_internes'),
 ('Factures','public.erp_factures'),
 ('Paiements factures','public.erp_facture_paiements'),
 ('Ecritures SYSCOHADA','public.erp_compta_ecritures'),
 ('Catalogue produits','public.erp_circuit_produits'),
 ('Stocks par lieu','public.erp_circuit_stocks'),
 ('Mouvements de stock','public.erp_circuit_mouvements'),
 ('Transferts de stock','public.erp_circuit_transferts'),
 ('Commandes commerciales','public.erp_circuit_commandes'),
 ('Lignes des commandes','public.erp_circuit_lignes'),
 ('Productions','public.erp_circuit_productions'),
 ('Historique nettoyage','public.erp_nettoyage_historique'),
 ('RH Presences','public.erp_rh_presences'),
 ('RH Paie','public.erp_rh_paie')
), controle as (
 select 'Table / RLS'::text as categorie, o.nom as element,
 case when c.oid is null then 'ABSENT'
      when c.relrowsecurity then 'OK : RLS active'
      else 'A VERIFIER : RLS inactive' end as resultat
 from objets o left join pg_class c on c.oid=to_regclass(o.objet)
 union all
 select 'Fonction',f.nom,
 case when to_regprocedure(f.signature) is not null then 'OK' else 'ABSENTE' end
 from (values
 ('Creation demande NetPro','public.erp_soumettre_request(text,uuid,uuid,text,text,jsonb)'),
 ('Transmission facture comptant','public.erp_facture_valider_comptant(uuid)'),
 ('Creer commande commerciale','public.erp_circuit_commander(text,text,text,text,uuid,jsonb)'),
 ('Valider paiement commande','public.erp_circuit_facturer(uuid,text)'),
 ('Enregistrer livraison','public.erp_circuit_livrer(uuid)'),
 ('Notification interne','public.erp_message_interne_ajouter(uuid,text,uuid,text,text,text,text)'),
 ('Nettoyage test facture','public.erp_essai_supprimer_facture(uuid)')
 ) as f(nom,signature)
 union all
 select 'Declencheur',t.nom,
 case when exists(select 1 from pg_trigger g where g.tgname=t.nom and not g.tgisinternal)
 then 'OK' else 'ABSENT' end
 from (values
 ('erp_comm_demande_tg'),('erp_comm_validation_tg'),('erp_comm_po_tg')
 ) as t(nom)
)
select categorie,element,resultat from controle
order by categorie,element;
