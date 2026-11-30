# Installation du circuit intégré ERP-SEMAD

## Prérequis

Ce script s'ajoute à la base Supabase déjà utilisée par ERP-SEMAD. Les modules de facturation et de comptabilité doivent avoir été installés auparavant, notamment :
- `erp/sql/erp-compta-core.sql`
- `erp/sql/facturation.sql`
- `erp/sql/facturation-v2.sql`
- `erp/sql/facturation-lignes.sql`
- `erp/sql/facturation-annulation.sql`
- `erp/sql/facturation-circuit.sql`
- `erp/sql/facturation-comptant.sql`

### Activation

1. Ouvrir Supabase > SQL Editor du projet SEMAD.
2. Exécuter **en une seule fois** `erp/sql/chaine-commerciale.sql`.
3. Vérifier la dernière ligne de résultat d'installation.
4. Ouvrir ERP-SEMAD et faire Ctrl + F5.
5. Ouvrir SIG-SEMAD et faire Ctrl + F5.

La transaction ne supprime ni les anciennes factures, ni les anciennes données de stock. Les anciens registres `erp_stocks` et `erp_ventes` ne sont **pas migrés automatiquement** : il faut rapprocher les soldes physiques avant l'utilisation en production. Ne pas enregistrer deux fois un stock d'ouverture.

## Scénario de recette — 5000 œufs

1. **Catalogue produits** (Logistique) : code OEUF001, désignation Œufs frais, unité « œuf », devise CDF, prix de vente 500 CDF/unité, coût unitaire indicatif, seuil.
2. **Production avicole** : enregistrer 5 000 œufs, pertes 0.
3. **Transferts de stock** : demander PRODUCTION vers CENTRAL pour 5 000 ; le magasinier confirme la réception. Le stock central passe à 5 000.
4. Demander CENTRAL vers VENTE pour 1 000 ; le magasinier confirme. Stock central 4 000 ; stock commercial 1 000.
5. **Ventes** : saisir le client et une commande de 300 œufs. Le système réserve 300 unités sans les sortir physiquement.
6. **Finance > Encaissement commandes**, ou **Facturation > Commandes commerciales à encaisser** : sélectionner le mode de paiement réellement reçu, valider une fois. Une facture et un encaissement sont créés dans la même transaction, avec les écritures comptables en brouillon.
7. **Livraisons** : vérifier le paiement, puis confirmer la livraison une fois. Le stock VENTE passe à 700.
8. **Finance > Trésorerie** : consulter l'encaissement par facture.
9. **Comptabilité** : vérifier les deux écritures en brouillon ; validation définitive selon la procédure comptable de SEMAD.
10. **SIG > Chaîne commerciale et stocks** : consulter les quantités, commandes et marge brute indicative.

## Contrôles

- Les commandes réservent le stock et interdisent la vente au-delà du stock commercial disponible.
- Un transfert n'augmente le stock destinataire qu'après réception.
- La validation du paiement est atomique : en cas d'échec, l'opération revient en arrière.
- Une commande ne peut pas être payée ou livrée deux fois.
- Les prix et coûts proviennent du catalogue, pas du formulaire commercial.
- Les données de la chaîne ne remplacent pas les soldes financiers officiels, ni les stocks déjà présents dans les anciens registres.
- Les comptes comptables et règles fiscales doivent être contrôlés par le responsable financier avant tout usage officiel.

## Limites de cette première livraison

- Le catalogue utilise un prix et un coût unitaire par produit et une devise unique par commande.
- Le total de stock est suivi en trois emplacements : production, magasin central, vente ; il n'y a pas encore de gestion par lots, dates de péremption ou magasins multiples.
- La marge est indicative : elle n'intègre pas les salaires, charges fixes, TVA, pertes ultérieures ni coûts indirects.
- Les tableaux à l'écran chargent un nombre limité de lignes ; une pagination sera nécessaire avec de gros volumes.
- L'impression des bons fonctionne via l'aperçu du navigateur et doit être vérifiée.
- La facturation « directe » existante reste disponible indépendamment des commandes de stock. Pour éviter les incohérences, utiliser **Encaissement commandes** pour les ventes de produits suivis en stock.
