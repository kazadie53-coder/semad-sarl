# Circuits interservices SEMAD SARL

## Activation initiale
1. Dans Supabase SQL Editor du projet de production ERP-SEMAD, copier puis exécuter le script **erp/sql/circuits-interdepartementaux.sql** une seule fois.
2. Actualiser ERP et SIG avec Ctrl + F5.
3. Dans ERP, ouvrir **E-Flow → Circuits interservices**. Les utilisateurs actifs peuvent saisir et transmettre des dossiers selon leur département.
4. Dans SIG, ouvrir **Circuits interservices** pour la vue Direction générale.

## Fonctions installées
- Création d'un dossier référencé `SEMAD-FLUX-AAAA-NNNNNN`, avec objet, motif, détail, échéance et priorité.
- Transmission à un département distinct du service créateur.
- Prise en charge par le service destinataire.
- Nouvelle transmission vers un autre service.
- Clôture ou rejet motivé par le département destinataire.
- Historique immuable des passages, avec auteurs et dates.
- Vision consolidée de la Direction générale.
- Sécurité par profil ERP existant : les services ordinaires voient les dossiers qu'ils ont créés et ceux qui leur sont actuellement adressés ; la Direction et ADMIN voient tout.

## Exemples de circuits proposés
| Origine | Étapes proposées | Dossier |
|---|---|---|
| Secrétariat | Direction → Service | Courrier |
| RH | Direction → Service | Recrutement / absence |
| Un service | Finance → Direction → Trésorerie | Demande de paiement |
| Production agricole/avicole | Logistique → Production | Consommables / intrants |
| Logistique | Commerce → Finance | Approvisionnement et commandes |
| Commerce | Juridique → Direction | Contrat / partenariat |
| Marketing | Commerce → Direction | Campagne / prospection |
| Sécurité et gardiennage | QHSE → Direction | Incident ou renfort |
| QHSE | Service concerné → Direction | Non-conformité |
| Juridique | Direction → Service | Contrat validé |
| Contrôle interne | Département → Direction | Audit / recommandation |
| Formation | RH → Direction | Demande de formation |
| Informatique / IT | Service → IT → Service | Assistance et résolution |

Ces circuits sont **des modèles d'orientation**, pas des approbations automatiques imposées.
Le service émetteur choisit le département destinataire selon l'organisation.

## Distinction essentielle
Ce module crée le **workflow de transmission et de traçabilité**. Il ne remplace pas les fonctions métier déjà présentes : facturation, encaissements, caisse, comptabilité SYSCOHADA, magasin, commandes, paie, congés, formation, QHSE ou sécurité. La validation d'un dossier interservices ne déclenche pas à elle seule une opération bancaire, une écriture comptable, une paie ou une sortie physique de stock. Ces actions restent soumises aux modules et autorisations métier.

## Test sans données réelles
1. Avec un compte d'un département opérationnel, transmettre un dossier portant le titre **TEST - Demande de support informatique** au service Informatique.
2. Avec le compte IT, prendre en charge, écrire un compte rendu puis transmettre au département créateur.
3. Avec le compte créateur, reprendre et clôturer.
4. Vérifier l'historique dans le dossier et le suivi dans SIG.

Les dossiers de test doivent être explicitement étiquetés **TEST** et ne pas contenir de données personnelles réelles.

## Limites
La visualisation des intermédiaires n'est pas exhaustive une fois qu'un dossier est transmis au service suivant, sauf si ces intermédiaires sont le service d'origine ou la Direction.
L'interface liste jusqu'à 300 dossiers et 900 événements par chargement. Les volumes importants nécessiteront une pagination.
Aucun e-mail ou notification externe automatique n'est envoyé à ce stade.
