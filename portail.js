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


const domaines = [{"title": "Commerce et distribution", "slug": "commerce-distribution", "keywords": "accessoires accompagne accord achat achats afin agence approvisionnement approvisionnements articles avec besoins bureau capacité cartouches chaque client commande commandes commerce-distribution commerces commerciale commun comparaison compatibilité compte conditionnement conditions consommables consommation consultation contrat contrôler corrections couvre dans dates destinataire destinations différents dimensions distingue distribution durée délais département emballages entreprises entretien examinons existants faciliter fonction format fournisseur fournitures frais fréquence garantie gestion groupés identifiables impression indiquez informatique institutions lieux livraison maintenance matériel mobilier nous nécessaires offre offres organisons outillage papeterie permet point ponctuelles pour prix produits professionnels proposition précisez précisées quantités rapprochement regroupons restent reviennent rythme réapprovisionnement réception récurrent références réguliers répartition sarl selon semad services signaler site sont souhaitées soumises stockage substitutions suivre sélection tient unitaires unité validité vente volumes écarts équipements établissement état"}, {"title": "Agriculture et élevage", "slug": "agriculture-elevage", "keywords": "acheteurs affectées agricole agriculture-elevage agroalimentaire alimentaires animales approche approvisionnement attendues avec avicole aviculture besoins calendrier campagnes capacités caractéristiques collecte collectivités collectée commandes commercialisation compte conditionnement conditions critères cultures dans dates destination directe disponibilités disponibles distingue distributeurs distribution débouchés définis détermine emballage engagements facilite filière filières fréquence identification intervient livraison livraisons lots maraîchères mouvements notamment notre organisation planification pondeuses porte portent poules pour production produit produits provenance précisez préparent période quantités recherché regroupement regrouper relations relie restaurateurs retenus récoltes saisonnières saisons sarl selon semad sont suivi surfaces tient transformation valorisation vente vivrières volume volumes végétales échanges élevage œufs"}, {"title": "Services aux entreprises", "slug": "services-entreprises", "keywords": "accompagne actions administratives appui articles attendus avec chaque classement client commandes comptage compte concernés confier consignés constatés consultation convenus couvrent distingue documentaire documenter documents dossiers droits décisions décrivez dédiée définissent délais déléguer engager enregistrements entreprises expéditions facilitent gestion identification indexation indicateurs inventaires justifier leur leurs logistiques magasin marchandises mission missions mouvements numérisation opérationnel opérations partie permettent physiques pièces prestation précise préparation périmètre quantités rangement rapprochement recherche recompter registres relevé relient relèvent rendu représentant responsabilités responsable règles réalisées réception résultats sarl semad service services-entreprises sites sont souhaitent sous-traitance stocks suivi séparément transfert transmission travail volume zones écarts équipe"}, {"title": "Formation professionnelle", "slug": "formation-professionnelle", "keywords": "abordent achats acquisition actuel adapté adressent analyse assemblage associe associent attention avancés avant bureautique caisse capacité choisi choix classement communiquées complète compte compétences connaissances contenu contrôle coupe couture couvrent disponibilités documents données début définir encadrée entreprise entreprises fichiers filière finitions fonctions formation-professionnelle formations gestion indiquez informatique initial inventaires liées logistique main matières matériel maîtrise mesures modalités modules métier métiers niveau nombre objectifs opérations ordinateur organisation outils parcours participants particuliers particulière patronage permet peut pièce pièces portent porteurs portée positionnement pour pratique prise professionnels programme progression projets préparation pédagogique rapports recherchées requis rythme réaliser sarl semad sont stocks tableurs techniques texte tient traitement équipes évaluation être"}, {"title": "Sécurité et gardiennage", "slug": "securite-gardiennage", "keywords": "accueil accueillies accès activités anomalies autorisations avant avec besoins cadre chaque commerciaux compte comptes confidentialité confidentiel confiées consignes continuité contrôle convenus distinguent documents données définis définition déploiement entrées faits gardiennage géographique horaires informations interlocuteurs intervention matériel mission modalités mouvements nature observés organisation orientation personnel personnes plans prestations procédures professionnels propres précise précisent précisez prévenir périmètre registre relève rendez-vous rendus repose requises responsabilités responsable règles référence réservez résidentiels sarl securite-gardiennage semad sensibles service signalement site sites sont sorties souhaités soumises suites supervision surveillance tenue tiennent tient tout transmission visiteurs véhicules vérification zone échange établissement étudie événements"}, {"title": "Transport et logistique", "slug": "transport-logistique", "keywords": "accès acheminement associe autorisations avant bagages biens caractéristiques charge chargement choix colis collectifs commandes communiquez conditionnement conditions confirmation consommation contacter contraintes convenus coordination créneaux date demandes destinataire destination destinations dimensions disponibilité distribution documents départ déplacement déplacements effectifs entretien expéditeur flotte font frais gestion horaires identifient individuels itinéraires leur lieux livraison logistique manutention marchandises mobilité modalités moyen moyens nombre nécessaires objet organisation orientent personnes planification poids points porte prise précise préparation périodes rassemblement relie remise rotations réalisés réception réguliers sarl selon semad sont suivi tournées trajet trajets transport transport-logistique voyageurs véhicules vérifiées étudie étudiés"}, {"title": "Informatique et télécoms", "slug": "informatique-telecoms", "keywords": "accompagne accompagnement activité affichage applications assistance associe attribuées aucun avant avec besoins chaque charge client commerciales communication communiquez conception concernés conditions connectivité connexion consultation contact contenus contraintes coordination couvre dans documentation données définies dépendant existants fonctionnalités fonctions formation formulaires gestion incidents indiquez informatique-telecoms installation institutionnelle interventions jour leurs ligne mise modalités mouvements nombre numériques numérisation opérateur opérations organisation organisations outils part passe postes pour prioritaires processus projet précise présentation publication périmètre rapports recensement relie responsabilités réels saisie sarl sauvegarde selon semad service services sites solutions sont stock suivi travail télécommunications téléphone usages utilisateurs validation vérifiées équipements équipes"}, {"title": "Qualité et prévention QHSE", "slug": "qualite-prevention-qhse", "keywords": "accompagne accompagnement action actions activités aide amélioration appuie associent avec causes celles chacun chaque collecte concernées conditions confirmer consignes consommations contrôle correctives critères dans distingue documentaire documentés dont déchets définition démarche déterminer efficacité environnement environnementale environnementales examiner exercées facilitent formalisation gestion hygiène identifier interventions intégrés justificatifs leur leurs management mesures nature nombre observation organisations participation permettant permettent personnel pilotage plan pour prestations priorités procédures précise précisez prévention périodique qhse qualite-prevention-qhse qualité recherché relever remise responsabilités responsables reste revue risques réalisées réception réclamations résultats sarl secteur semad sensibilisation site sites situations sont structuration suivi suivre sécurité terrain traitement tâches visites vérifier écarts échanges échéances éléments équipes"}, {"title": "Construction et équipements", "slug": "construction-equipements", "keywords": "accessoires accompagne aménagement approvisionnements attendues autorisations avec besoins bâtiment calendrier caractéristiques chantier collectifs commerciaux compte conditions construction construction-equipements consultation contraintes contrôle convenues coordination dimensions distingue décrivez désignations détail entretien espaces examinés facilite finitions fournir fournitures fréquence garantie interventions lieu lieux livraison livrées locaux lors matériaux matériel mesure nécessaires occupation opérations outillage permet pièces planification porte prend prescriptions professionnels projet projets préciser préparation prévisionnel qualifiés quantités rapprochées rechange recherchés réaliser réception réhabilitation réserves sarl semad site sont soumises spécialisées sélection techniques traiter travaux unités usage utilisation équipements établi état évaluation éventuelles"}, {"title": "Eau et assainissement", "slug": "eau-assainissement", "keywords": "accompagne accès agricoles aménagement analyse applicables assainissement attendus autorisations avec besoins captage collectivités compte concernés conditions continuité contraintes contrôle contrôles demande desserte desservie difficultés disponibles distingue distribution dossier définis définition dépenses eau-assainissement eaux entretien examen existantes existants exploitation exploitations forage forte gestion gestionnaire indiquez infrastructures initial installations interruptions interventions investigations investissement localisation localité maintenance modalités nécessitent observées oriente ouvrages pluviales points population pour prend projet projets préalables précisés préparation prévu prévus périodes qualité responsabilités ressources saisonnières sanitaires sarl selon semad service sont sources spécialisées stockage suivi terrain tient usage usages usées utilisateurs utilisation variations volumes établissements études étudiés évacuation"}];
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
  b.hidden=!norm(b.textContent+" "+domaines[Number(b.dataset.service)].keywords).includes(norm(finder.value.trim()));if(!b.hidden)count++;
 }
 document.querySelector('#found').textContent=count?count+' domaine'+(count>1?'s':''):'Aucun résultat. Essayez un autre mot.';
});
document.addEventListener('click',e=>{if(!e.target.closest('.site-header')&&nav.classList.contains('open')) menuButton.click()});

if(location.hash==='#devis'){
  const slug=new URLSearchParams(location.search).get('domaine');
  const domain=domaines.find(d=>d.slug===slug);
  if(domain)document.getElementById('service').value=domain.title;
}
