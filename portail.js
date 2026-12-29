// Avant publication : remplacez la valeur ci-dessous par l'adresse e-mail officielle de SEMAD SARL.
// Exemple après création : const CONTACT_EMAIL = 'contact@semadsarl.com';
const CONTACT_EMAIL = 'semad.developpementsarl@gmail.com';
const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.navigation');
menuButton.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? '✕' : '☰';
});
// Menus déroulants : un seul groupe ouvert à la fois
const dropdownButtons = [...document.querySelectorAll('.nav-dropdown-toggle')];
function closeDropdowns() {
  dropdownButtons.forEach(button => {
    button.setAttribute('aria-expanded', 'false');
    document.getElementById(button.getAttribute('aria-controls')).hidden = true;
  });
}
dropdownButtons.forEach(button => button.addEventListener('click', () => {
  const shouldOpen = button.getAttribute('aria-expanded') !== 'true';
  closeDropdowns();
  if (shouldOpen) {
    button.setAttribute('aria-expanded', 'true');
    document.getElementById(button.getAttribute('aria-controls')).hidden = false;
  }
}));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  closeDropdowns();
  nav.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.textContent = '☰';
}));
document.addEventListener('click', event => {
  if (!event.target.closest('.nav-group')) closeDropdowns();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') { closeDropdowns(); nav.classList.remove('open'); menuButton.setAttribute('aria-expanded','false'); menuButton.textContent='☰'; menuButton.focus(); }
});
document.getElementById('year').textContent = new Date().getFullYear();

document.getElementById('quote-form').addEventListener('submit', async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const status = document.getElementById('form-status');
  const button = form.querySelector('button[type="submit"]');

  if (!CONTACT_EMAIL || !CONTACT_EMAIL.includes('@')) {
    status.textContent = 'Erreur : l’adresse e-mail de SEMAD SARL doit être configurée.';
    return;
  }

  const data = new FormData(form);

  const message = {
    name: data.get('name'),
    email: data.get('email'),
    service: data.get('service'),
    message: data.get('message'),
    _subject: 'Demande de devis SEMAD SARL — ' + data.get('service')
  };

  button.disabled = true;
  button.textContent = 'Envoi en cours…';
  status.textContent = 'Transmission de votre demande…';

  try {
    const response = await fetch(
      'https://formsubmit.co/ajax/' + CONTACT_EMAIL,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(message)
      }
    );

    const result = await response.json();

    if (!response.ok || String(result.success) !== 'true') {
      throw new Error('Échec de l’envoi');
    }

    status.textContent =
      'Merci ! Votre demande a été envoyée à SEMAD SARL.';
    form.reset();
  } catch (error) {
    status.textContent =
      'L’envoi a échoué. Vérifiez votre connexion et réessayez, ou contactez-nous par WhatsApp.';
  } finally {
    button.disabled = false;
    button.textContent = 'Envoyer ma demande';
  }
});


// Fenêtres de présentation des services
const serviceDetails = [
  {
    "title": "Commerce et distribution",
    "intro": "Vous ouvrez une boutique, équipez un bureau ou approvisionnez plusieurs points de vente ? Le commerce commence par le choix des produits. La distribution organise leur arrivée au bon endroit, dans les quantités et les délais convenus.",
    "heading1": "Pour préparer votre demande",
    "body1": "Précisez les références, les quantités et le lieu de livraison. Joignez les dimensions ou normes attendues à votre cahier des charges.",
    "topics": [
      [
        "Constituer un premier stock",
        "Distinguez les produits indispensables des articles à tester. Pour une papeterie, prévoyez par exemple des cahiers de différents formats, des stylos vendus à l’unité et du papier par rame. Notez ce que les clients demandent sans le trouver."
      ],
      [
        "Équiper une organisation",
        "Regroupez le mobilier, les fournitures et les consommables par poste de travail. Pour une imprimante, indiquez le modèle exact afin de comparer des cartouches compatibles et leur rendement annoncé."
      ],
      [
        "Comparer les offres",
        "Ramenez chaque prix à la même unité. Ajoutez les frais de transport et de manutention, puis vérifiez les délais, les conditions de retour et la garantie. Une boîte de 10 et une boîte de 12 peuvent avoir le même prix affiché."
      ],
      [
        "Distribuer sur plusieurs sites",
        "Une commande groupée peut être répartie en lots identifiés par destinataire. Un bordereau par site permet de confirmer les quantités reçues et de signaler les articles manquants."
      ]
    ],
    "caseTitle": "Quand recommander du papier ?",
    "example": "Un bureau utilise 5 rames par semaine. Si la livraison prend 2 semaines, il consommera environ 10 rames pendant ce délai. Avec une marge de 3 rames, il peut relancer la commande dès que son stock disponible atteint 13 rames. Si la consommation augmente à la rentrée, il faudra revoir ce seuil.",
    "idea": "Et si votre activité grandit ?",
    "more": "Comparez une livraison mensuelle groupée à plusieurs petites livraisons. La première peut réduire les trajets, la seconde libère de la place et évite d’immobiliser trop d’argent en stock. Demandez deux variantes chiffrées pour décider.",
    "other": 5
  },
  {
    "title": "Agriculture et élevage",
    "intro": "Un projet agricole peut partir d’un débouché précis. Une cantine recherche des légumes chaque semaine, une boutique veut vendre des œufs par plateau, une coopérative souhaite mieux valoriser sa récolte. Chaque client attend un volume, une présentation et un rythme différents.",
    "heading1": "Pour préparer votre demande",
    "body1": "Indiquez les produits, le conditionnement, les volumes et la fréquence souhaitée.",
    "topics": [
      [
        "Cultures vivrières et maraîchères",
        "Repérez les périodes de demande et les saisons de production. Pour le maïs, le manioc ou les légumes, distinguez la part destinée à la vente directe de celle qui sera transformée."
      ],
      [
        "Aviculture",
        "Dans un projet de poules pondeuses, suivez séparément les œufs collectés, ceux écartés et ceux vendus. Le nombre de poules ne suffit pas à prévoir les quantités livrables."
      ],
      [
        "Transformation et conditionnement",
        "Comparez la vente en vrac, le tri par calibre et les petits emballages. Tenez compte du poids réellement vendu après tri et du coût des contenants."
      ]
    ],
    "caseTitle": "Combien de plateaux prévoir ?",
    "example": "Trois boutiques souhaitent chacune quatre plateaux de 30 œufs par semaine. Il faut donc prévoir 360 œufs commercialisables. Si seulement 330 sont disponibles, il manque un plateau. Définir à l’avance une règle de répartition permet de prévenir les clients avant la tournée.",
    "idea": "Du producteur au client",
    "more": "Un point de collecte commun peut aider plusieurs petites exploitations à répondre à une commande. Un registre par lot indique la provenance, la date de collecte, le volume accepté et le destinataire. Il facilite le suivi des écarts.",
    "other": 0
  },
  {
    "title": "Services aux entreprises",
    "intro": "Un inventaire qui retarde les ventes, des colis mal orientés ou des dossiers introuvables peuvent mobiliser toute une équipe. Pour déterminer quelle tâche confier à un prestataire, commencez par décrire le problème et le résultat que votre entreprise veut pouvoir vérifier.",
    "heading1": "Pour préparer votre demande",
    "body1": "Décrivez les tâches, le site, les délais et le résultat attendu. Précisez les conditions d’accès.",
    "topics": [
      [
        "Inventaires physiques",
        "Découpez le magasin en zones, identifiez les articles et fixez une heure de référence. Consignez séparément les entrées et sorties qui continuent pendant le comptage."
      ],
      [
        "Appui logistique",
        "Une mission peut concerner la réception, le classement, la préparation des commandes ou le contrôle des expéditions. Précisez à quel moment votre équipe reprend la responsabilité des articles."
      ],
      [
        "Sous-traitance administrative",
        "Pour le classement des bons de livraison, convenez d’une numérotation, des personnes autorisées à consulter les dossiers et d’une liste des pièces manquantes."
      ]
    ],
    "caseTitle": "Un écart de huit cartons",
    "example": "Le logiciel affiche 120 cartons et le comptage en relève 112. Avant de corriger le stock, vérifiez les unités, faites recompter la zone et recherchez les bons de sortie récents. Un transfert de huit cartons vers une autre agence peut expliquer l’écart. Conservez la pièce qui le justifie.",
    "idea": "Mesurer le résultat de la mission",
    "more": "Demandez un état initial, un relevé des anomalies et un plan d’action avec un responsable par tâche. Un mois plus tard, comparez le nombre de commandes incomplètes au volume total traité pour voir si la situation s’améliore.",
    "other": 6
  },
  {
    "title": "Formation professionnelle",
    "intro": "Que souhaitez-vous être capable de faire à la fin de la formation ? Construire un tableau de caisse, réaliser un vêtement ou contrôler une livraison sont des objectifs que le participant peut démontrer par un exercice pratique.",
    "heading1": "Pour préparer votre demande",
    "body1": "Indiquez la matière, le niveau des participants, leur nombre et les dates souhaitées.",
    "topics": [
      [
        "Informatique et bureautique",
        "Partir d’un document brut, le mettre en forme, organiser les fichiers et produire un tableau avec des calculs vérifiables. Le niveau peut aller de la prise en main de l’ordinateur à l’analyse de données."
      ],
      [
        "Coupe et couture",
        "Un parcours peut relier la prise de mesures, le choix du tissu, la préparation du patron, l’assemblage et la vérification des finitions autour d’une pièce choisie."
      ],
      [
        "Gestion et logistique",
        "Travailler sur des documents fictifs pour enregistrer une vente, suivre une caisse, remplir une fiche de stock et rapprocher une commande de sa livraison."
      ]
    ],
    "caseTitle": "Un atelier de gestion de stock",
    "example": "Le groupe reçoit un stock initial de 40 unités, un bon d’entrée de 15 et deux bons de sortie de 8 et 12. Chaque participant établit le solde de 35 unités, puis explique comment examiner un comptage physique de 34. L’évaluation porte aussi sur la justification de l’écart.",
    "idea": "Choisir le bon format",
    "more": "Pour un groupe de niveaux différents, un court exercice de départ peut orienter les débutants vers les bases et les plus avancés vers une étude de cas. Précisez le matériel disponible et les horaires compatibles avec le travail.",
    "other": 2
  },
  {
    "title": "Sécurité et gardiennage",
    "intro": "L’accueil des visiteurs, le suivi des livraisons et la surveillance des locaux demandent une organisation adaptée au site. Une résidence, un bureau et un dépôt ne reçoivent ni les mêmes visiteurs ni les mêmes mouvements de marchandises.",
    "heading1": "Pour préparer votre demande",
    "body1": "Indiquez le type de site et les plages horaires. Gardez les plans, codes et consignes sensibles pour un échange confidentiel.",
    "topics": [
      [
        "Accueil et orientation",
        "Définissez qui peut confirmer un rendez-vous, qui accueille le visiteur et comment le prévenir d’une attente. Prévoyez une consigne claire pour les personnes sans rendez-vous."
      ],
      [
        "Suivi des mouvements",
        "Distinguez les personnes, les véhicules et les biens. Pour une sortie de matériel, identifiez le document de référence et la fonction habilitée à donner son accord."
      ],
      [
        "Relève et compte rendu",
        "Une consigne en attente doit être transmise à l’équipe suivante. Le rapport distingue les faits observés, les personnes avisées et les suites attendues."
      ]
    ],
    "caseTitle": "Une livraison en attente",
    "example": "Un transporteur se présente avant l’arrivée du responsable du dépôt. La procédure convenue précise qui prévenir et où orienter le livreur. Le registre indique l’heure d’arrivée et la décision reçue. Si la relève intervient entre-temps, le nouvel agent sait quelle réponse reste à obtenir.",
    "idea": "Définir la mission",
    "more": "Une fiche de poste peut préciser les tâches d’accueil, la fréquence des comptes rendus et les limites d’intervention. Les modalités de gardiennage dépendent des autorisations applicables. Les informations sensibles sont à réserver à un échange confidentiel.",
    "other": 7
  },
  {
    "title": "Transport et logistique",
    "intro": "Un déplacement réussi se prépare du point de départ jusqu’à la remise au destinataire. Le choix entre un trajet dédié, un envoi groupé ou une tournée dépend du volume, des horaires et des contraintes d’accès.",
    "heading1": "Pour préparer votre demande",
    "body1": "Précisez le départ, la destination, la date, le nombre de passagers ou le volume des marchandises.",
    "topics": [
      [
        "Déplacements de voyageurs",
        "Pour un groupe, indiquez le nombre de places, les bagages, les points de rassemblement et les heures d’arrivée souhaitées. Distinguez un aller simple d’un retour prévu le même jour."
      ],
      [
        "Colis et marchandises",
        "Précisez le nombre de pièces, leur poids et leurs dimensions emballées. Signalez les objets fragiles ou les contraintes particulières et identifiez la personne chargée de la réception."
      ],
      [
        "Gestion de flotte",
        "Un carnet de bord peut réunir les kilomètres parcourus, les dépenses de carburant, les périodes d’indisponibilité et les entretiens programmés. Ces données permettent de comparer les coûts par trajet."
      ]
    ],
    "caseTitle": "Trois boutiques, une tournée",
    "example": "Un grossiste livre 12 cartons à trois magasins. Il prépare des lots de 5, 4 et 3 cartons et attribue un bon à chaque destinataire. Si la deuxième boutique ne reçoit que 3 cartons, le rapprochement des bons fait apparaître le carton à localiser avant de clôturer la tournée.",
    "idea": "Réduire les trajets à vide",
    "more": "Repérez les emballages à récupérer ou les retours de produits sur le trajet du retour. Comparez le temps supplémentaire et le coût du détour avec ceux d’une collecte séparée.",
    "other": 0
  },
  {
    "title": "Informatique et télécoms",
    "intro": "Un projet numérique devient plus facile à définir quand on part d’une tâche quotidienne. Un client souhaite demander un devis depuis son téléphone. Un magasinier veut connaître le stock disponible. Deux agences ont besoin de partager les mêmes informations.",
    "heading1": "Pour préparer votre demande",
    "body1": "Décrivez les équipements ou le projet numérique, les utilisateurs concernés et les contraintes de connexion. Ne transmettez aucun mot de passe.",
    "topics": [
      [
        "Sites web et formulaires",
        "Définissez le parcours du visiteur, depuis la découverte d’un service jusqu’à la confirmation de sa demande. Prévoyez qui recevra le message et qui mettra les contenus à jour."
      ],
      [
        "Applications de gestion",
        "Reliez les commandes, les stocks et les rapports. Séparez les droits de saisie, de validation et de consultation selon le rôle de chaque utilisateur."
      ],
      [
        "Assistance et connectivité",
        "Identifiez les postes concernés, les logiciels utilisés et les endroits où la connexion est instable. Distinguez une panne sur un seul appareil d’une interruption qui touche toute l’équipe."
      ]
    ],
    "caseTitle": "Du cahier de vente au suivi numérique",
    "example": "Une boutique note ses ventes sur papier. Pour tester une application, elle peut commencer avec dix références fictives. L’équipe simule une vente, un retour et une annulation, puis vérifie que le stock et le rapport de fin de journée concordent.",
    "idea": "Préparer la suite",
    "more": "Avant d’étendre l’outil à plusieurs agences, convenez du fonctionnement en cas de coupure, des modalités de sauvegarde et de la récupération des données. Demandez aussi une démonstration de l’export des rapports.",
    "other": 3
  },
  {
    "title": "Qualité et prévention QHSE",
    "intro": "La démarche QHSE associe qualité, hygiène, sécurité et environnement. Dans un dépôt, elle peut concerner à la fois les erreurs de livraison, la propreté des locaux, les conditions de travail et le devenir des emballages.",
    "heading1": "Pour préparer votre demande",
    "body1": "Indiquez votre secteur, le nombre de sites et le besoin de formation, de prévention ou de suivi environnemental.",
    "topics": [
      [
        "Qualité des opérations",
        "Définissez les critères d’acceptation d’une commande. Lorsqu’un client signale un défaut, reliez sa réclamation au lot concerné et notez la réponse apportée."
      ],
      [
        "Hygiène et sécurité",
        "Recueillez les observations des équipes sur leurs tâches. Une visite avec les responsables compétents permet de documenter les situations à examiner et de suivre les mesures retenues."
      ],
      [
        "Environnement",
        "Distinguez les déchets par catégorie et relevez les quantités produites. Identifiez les filières de collecte adaptées et conservez les justificatifs de remise disponibles."
      ]
    ],
    "caseTitle": "Des colis régulièrement endommagés",
    "example": "Sur 100 colis livrés, 6 arrivent détériorés. L’équipe compare les types de cartons, les étapes de manutention et les destinations. Elle teste un autre conditionnement sur une série comparable. Si 2 colis sur 100 sont ensuite endommagés, la baisse observée mérite d’être vérifiée sur plusieurs envois.",
    "idea": "Passer du constat au suivi",
    "more": "Un tableau simple peut indiquer le problème, l’action décidée, la personne responsable, la date prévue et la preuve du résultat. Une action terminée reste à évaluer pour savoir si le problème revient.",
    "other": 2
  },
  {
    "title": "Construction et équipements",
    "intro": "Pour rénover une salle, aménager un bureau ou équiper un atelier, commencez par décrire l’usage futur du lieu. Cela aide à distinguer les travaux nécessaires, les fournitures à acheter et les équipements à installer.",
    "heading1": "Pour préparer votre demande",
    "body1": "Indiquez le lieu du chantier, les quantités, les caractéristiques techniques et le calendrier.",
    "topics": [
      [
        "Matériaux et finitions",
        "Établissez une liste par zone et par unité de mesure. Pour un revêtement, indiquez la surface concernée, le support existant et le niveau de finition recherché."
      ],
      [
        "Outillage et équipements",
        "Précisez l’usage, la fréquence d’utilisation et les accessoires indispensables. Comparez le coût d’achat avec les besoins d’entretien et la disponibilité des pièces de remplacement."
      ],
      [
        "Réhabilitation",
        "Recensez les défauts visibles et les contraintes d’accès. Les travaux qui touchent à la structure ou aux installations techniques demandent une évaluation par des professionnels qualifiés."
      ]
    ],
    "caseTitle": "Transformer un local en salle de formation",
    "example": "Pour accueillir 20 participants, distinguez la remise en état du local, le mobilier et le matériel pédagogique. Un plan coté aide à vérifier les possibilités d’aménagement. Un devis par lot permet de comparer les options et de repérer les frais de transport ou de pose.",
    "idea": "Organiser la réception",
    "more": "Préparez une liste des éléments à vérifier par pièce. À la livraison, relevez les références et les quantités. À la fin des travaux, notez les réserves éventuelles et convenez d’une date pour vérifier les corrections.",
    "other": 3
  },
  {
    "title": "Eau et assainissement",
    "intro": "Une école, une exploitation agricole et un quartier ont des besoins en eau différents. Avant d’envisager une nouvelle installation, il est utile de savoir à quel moment l’eau manque, pour quels usages et quelles installations existent déjà.",
    "heading1": "Pour préparer votre demande",
    "body1": "Précisez la localité, la population desservie, l’usage prévu et les études disponibles.",
    "topics": [
      [
        "Sources et forages",
        "Recensez les points d’eau, leur disponibilité selon les saisons et les études existantes. Une étude spécialisée permet d’examiner les possibilités d’aménagement ou de forage avant de retenir une solution."
      ],
      [
        "Stockage et distribution",
        "Repérez les lieux de puisage, les heures de forte demande et les interruptions signalées. Le diagnostic peut porter sur le stockage, le réseau ou l’accès aux points de distribution."
      ],
      [
        "Assainissement",
        "Distinguez les besoins liés aux sanitaires, aux eaux usées et à l’écoulement des eaux de pluie. Prévoyez dès le départ qui assurera l’entretien et comment les problèmes seront signalés."
      ]
    ],
    "caseTitle": "Une école manque d’eau à la récréation",
    "example": "L’établissement peut relever pendant une semaine les heures de coupure, les files d’attente et les points d’eau indisponibles. Ces observations aideront un technicien à distinguer un problème d’approvisionnement d’un problème de distribution. La qualité de l’eau destinée à la consommation doit être évaluée séparément.",
    "idea": "Prévoir le fonctionnement dans la durée",
    "more": "Demandez que l’étude distingue le coût initial, les dépenses d’exploitation, les contrôles de qualité et les réparations. Un registre des interventions aide à repérer les pannes répétées.",
    "other": 8
  }
];
const serviceDialog = document.getElementById('service-dialog');
let lastServiceTrigger = null;
const serviceDialogTitle = document.getElementById('service-dialog-title');
const serviceDialogContent = document.getElementById('service-dialog-content');
function readDomain(index) {
  const item = serviceDetails[index];
  if (!item) return;
  serviceDialogTitle.textContent = item.title;
  serviceDialog.querySelector('.eyebrow').textContent = 'SEMAD SARL  ·  Domaine ' + String(index+1).padStart(2,'0') + ' / 10';
  serviceDialogContent.replaceChildren();
  function add(parent,tag,value,style) {
    const el=document.createElement(tag);
    if(style) el.className=style;
    el.textContent=value;
    parent.appendChild(el);
    return el;
  }
  const article=add(serviceDialogContent,'article','','domain-article');
  add(article,'p',item.intro,'lead-domain');
  for(const [title,text] of item.topics) {
    add(article,'h3',title);
    add(article,'p',text);
  }
  const box=add(article,'div','','domain-example');
  add(box,'span','Exemple pratique');
  add(box,'h3',item.caseTitle);
  add(box,'p',item.example);
  add(article,'h3',item.idea);
  add(article,'p',item.more);
  add(article,'h3',item.heading1);
  add(article,'p',item.body1);
  add(article,'p','SEMAD SARL vérifie la faisabilité, la disponibilité et les autorisations nécessaires avant tout engagement.','conditions-domain');
  add(article,'h3','À découvrir aussi');
  const next=add(article,'button',serviceDetails[item.other].title+' →','related-domain');
  next.type='button';
  next.onclick=()=>readDomain(item.other);
  if(!serviceDialog.open) serviceDialog.showModal();
  serviceDialogContent.scrollTop=0;
  serviceDialogTitle.tabIndex=-1;
  serviceDialogTitle.focus({preventScroll:true});
}
document.querySelectorAll('.service-open').forEach(button => button.addEventListener('click', () => {
  lastServiceTrigger=button;
  readDomain(Number(button.dataset.service));
}));
document.querySelector('.service-close').addEventListener('click', () => serviceDialog.close());
serviceDialog.addEventListener('close', () => { if (lastServiceTrigger) lastServiceTrigger.focus(); });
serviceDialog.addEventListener('click', event => { if (event.target === serviceDialog) serviceDialog.close(); });
document.getElementById('service-dialog-contact').addEventListener('click', () => {
  const select = document.getElementById('service');
  const current = serviceDetails.find(item => item.title === serviceDialogTitle.textContent);
  if(current) select.value=current.title;
  serviceDialog.close();
});

// Préselection du domaine lors d'une demande d'informations depuis une carte.
document.querySelectorAll('[data-contact-service]').forEach(link => link.addEventListener('click', () => {
  const item = serviceDetails[Number(link.dataset.contactService)];
  const select = document.getElementById('service');
  if (!item || !select) return;
  const label = item.title === 'Agriculture & élevage' ? 'Agriculture et élevage' : item.title === 'Sécurité & gardiennage' ? 'Sécurité et gardiennage' : item.title;
  if ([...select.options].some(option => option.value === label)) select.value = label;
}));
// Affichage indépendant de chaque rubrique (navigation par vues)
const pageViews = ['accueil','apropos','services','valeurs','actualites','carrieres','devis','faq','galerie'];
const relationViews = ['emplois','fournisseurs','clients','partenaires','investissement','suivi'];
const viewSections = pageViews.map(id => document.getElementById(id));
const relationCards = relationViews.map(id => document.getElementById(id));
const relationsHeading = document.querySelector('#carrieres > .section-heading');
const relationsOverview = document.getElementById('relations-overview');
function showView() {
  const requested = location.hash.slice(1);
  const current = [...pageViews,...relationViews].includes(requested) ? requested : 'accueil';
  const isRelation = relationViews.includes(current);
  viewSections.forEach(section => { section && (section.hidden = section.id !== (isRelation ? 'carrieres' : current)); });
  relationCards.forEach(card => { card.hidden = !isRelation || card.id !== current; });
  if (relationsOverview) relationsOverview.hidden = current !== 'carrieres';
  if (relationsHeading) relationsHeading.hidden = isRelation;
  document.title = (current === 'accueil' ? 'Commerce, formation et logistique en RDC' : ({
    apropos:'À propos',services:'Nos services',valeurs:'Nos valeurs',actualites:'Actualités',
    faq:'Questions fréquentes',galerie:'Galerie multimédia',devis:'Contact & devis',emplois:'Emplois & recrutement',fournisseurs:'Fournisseurs',
    clients:'Clients',partenaires:'Partenaires',investissement:'Investissement',suivi:'Suivi des demandes',carrieres:'Carrières & relations'
  }[current] || 'SEMAD SARL')) + ' | SEMAD SARL';
  document.querySelectorAll('.navigation a').forEach(link => { const active=link.getAttribute('href')==='#'+current; if(active) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current'); });
  document.querySelectorAll('.nav-group').forEach(group=>{const active=!!group.querySelector('a[aria-current="page"]');group.classList.toggle('nav-group-active',active);});
  window.scrollTo({top:0,behavior:'auto'});
}
window.addEventListener('hashchange',showView);
showView();



// Le navigateur soumet directement le formulaire multipart/form-data à FormSubmit.
// Le champ CV est requis et son type est restreint dans index.html.
// La réception du fichier doit être confirmée dans la boîte e-mail.

const finder=document.querySelector('#finder');
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
finder.addEventListener('input',()=>{
 let count=0;
 for(const b of document.querySelectorAll('#services .sector')){
  b.hidden=!norm(b.textContent+" "+JSON.stringify(serviceDetails[Number(b.dataset.service)].topics)).includes(norm(finder.value.trim()));if(!b.hidden)count++;
 }
 document.querySelector('#found').textContent=count?count+' domaine'+(count>1?'s':''):'Aucun résultat. Essayez un autre mot.';
});
document.addEventListener('click',e=>{if(!e.target.closest('.site-header')&&nav.classList.contains('open')) menuButton.click()});
