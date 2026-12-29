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
const serviceDetails = [{"title": "Commerce et distribution", "intro": "Fournitures, équipements et consommables.", "heading1": "Pour préparer votre demande", "body1": "Précisez les références, les quantités et le lieu de livraison. Joignez les dimensions ou normes attendues à votre cahier des charges.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}, {"title": "Agriculture et élevage", "intro": "Cultures, aviculture et transformation alimentaire.", "heading1": "Pour préparer votre demande", "body1": "Indiquez les produits, le conditionnement, les volumes et la fréquence souhaitée.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}, {"title": "Services aux entreprises", "intro": "Inventaires, appui logistique et sous-traitance.", "heading1": "Pour préparer votre demande", "body1": "Décrivez les tâches, le site, les délais et le résultat attendu. Précisez les conditions d’accès.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}, {"title": "Formation professionnelle", "intro": "Informatique, coupe et couture, gestion et logistique.", "heading1": "Pour préparer votre demande", "body1": "Indiquez la matière, le niveau des participants, leur nombre et les dates souhaitées.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}, {"title": "Sécurité et gardiennage", "intro": "Étude des besoins de surveillance et de contrôle d’accès.", "heading1": "Pour préparer votre demande", "body1": "Indiquez le type de site et les plages horaires. Gardez les plans, codes et consignes sensibles pour un échange confidentiel.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}, {"title": "Transport et logistique", "intro": "Voyageurs, colis, marchandises et gestion de flotte.", "heading1": "Pour préparer votre demande", "body1": "Précisez le départ, la destination, la date, le nombre de passagers ou le volume des marchandises.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}, {"title": "Informatique et télécoms", "intro": "Sites web, applications de gestion et assistance technique.", "heading1": "Pour préparer votre demande", "body1": "Décrivez les équipements ou le projet numérique, les utilisateurs concernés et les contraintes de connexion. Ne transmettez aucun mot de passe.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}, {"title": "Qualité et prévention QHSE", "intro": "Qualité, hygiène, sécurité et environnement.", "heading1": "Pour préparer votre demande", "body1": "Indiquez votre secteur, le nombre de sites et le besoin de formation, de prévention ou de suivi environnemental.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}, {"title": "Construction et équipements", "intro": "Matériaux, outillage et réhabilitation.", "heading1": "Pour préparer votre demande", "body1": "Indiquez le lieu du chantier, les quantités, les caractéristiques techniques et le calendrier.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}, {"title": "Eau et assainissement", "intro": "Aménagement de sources, forage et distribution d’eau.", "heading1": "Pour préparer votre demande", "body1": "Précisez la localité, la population desservie, l’usage prévu et les études disponibles.", "heading2": "Disponibilité", "body2": "La direction confirme la faisabilité et les autorisations nécessaires avant tout engagement."}];
const serviceDialog = document.getElementById('service-dialog');
let lastServiceTrigger = null;
const serviceDialogTitle = document.getElementById('service-dialog-title');
const serviceDialogContent = document.getElementById('service-dialog-content');
document.querySelectorAll('.service-open').forEach(button => button.addEventListener('click', () => {
  const item = serviceDetails[Number(button.dataset.service)];
  lastServiceTrigger = button;
  if (!item) return;
  serviceDialogTitle.textContent = item.title;
  serviceDialogContent.replaceChildren();
  const section = document.createElement('section');
  section.className = 'service-detail';
  for (const [tag, value] of [['p',item.intro],['h3',item.heading1],['p',item.body1],['h3',item.heading2],['p',item.body2]]) {
    const element = document.createElement(tag);
    element.textContent = value;
    section.appendChild(element);
  }
  serviceDialogContent.appendChild(section);
  serviceDialog.showModal();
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
  document.title = (current === 'accueil' ? 'Commerce, formation et logistique à Kolwezi' : ({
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
  b.hidden=!norm(b.textContent).includes(norm(finder.value.trim()));if(!b.hidden)count++;
 }
 document.querySelector('#found').textContent=count?count+' domaine'+(count>1?'s':''):'Aucun résultat. Essayez un autre mot.';
});
document.addEventListener('click',e=>{if(!e.target.closest('.site-header')&&nav.classList.contains('open')) menuButton.click()});
