# Nettoyer les essais dans ERP-SEMAD

## Activation (une seule fois)
1. Dans Supabase SQL Editor, exécuter `erp/sql/gestion-suppressions-essais.sql`.
2. Actualiser ERP-SEMAD avec Ctrl + F5.
3. Ouvrir **Administration → Gestion des essais** avec un compte DG ou ADMIN.

## Fonctionnement
- Chercher l'enregistrement par numéro, client ou désignation.
- Cliquer sur **Supprimer cet essai**. Pas de deuxième boîte de dialogue.
- Le système vérifie automatiquement les dépendances et sauvegarde l'enregistrement supprimé dans `erp_nettoyage_historique`.
- Les enregistrements liés à des écritures comptables définitives ou marchandises livrées sont bloqués : il faut traiter la régularisation séparément.

## Ordre conseillé pour effacer le scénario de 5 000 œufs
1. Facture d'essai et encaissement correspondant **uniquement si les écritures sont encore en brouillon et aucune marchandise n'a été livrée**.
2. Commandes non encaissées.
3. Transfert CENTRE → VENTE (1 000 œufs), puis PRODUCTION → CENTRE (5 000 œufs).
4. Production avicole de 5 000 œufs.
5. Produit « OEUF001 » du catalogue s'il n'est plus utilisé.

Le script n'efface pas automatiquement toute la base de production et ne reconnaît pas les essais par le seul nom de client. Choisir explicitement les éléments à retirer. Aucune nouvelle exécution du script n'est nécessaire pour les suppressions suivantes.

## Boutons disponibles
- Catalogue produits : Supprimer / Archiver.
- Production avicole et végétale : Supprimer cet essai.
- Transferts de stock : Supprimer le transfert.
- Commerce / commandes : Supprimer la commande préparée.
- Partenariats : Supprimer / Archiver.
- Administration / Gestion des essais : liste transversale et purge des factures d'essai non comptabilisées (DG/ADMIN).

Certaines données historiques de registres antérieurs ne sont pas intégrées à cet outil de nettoyage. Les fonctions de suppression en comptabilité officielle restent soumises à contrôle.
