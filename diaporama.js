/* Diaporama SEMAD SARL : autonome des autres scripts du site. */
(function () {
  'use strict';
const slides=[["République démocratique du Congo", "De la production <em>à la distribution.</em>", "SEMAD SARL développe des projets agricoles, commerciaux et logistiques pour les entreprises et les particuliers en RDC.", "Nos activités →", "#services"], ["Formation professionnelle", "Apprendre par <em>la pratique.</em>", "Informatique, coupe et couture, gestion et logistique. Précisez le niveau et les objectifs de votre équipe.", "Les formations →", "formation-professionnelle.html"], ["Transport et logistique", "Un trajet, <em>un besoin précis.</em>", "Indiquez votre point de départ, votre destination et la date prévue pour le transport de personnes ou de biens.", "Transport →", "transport.html"], ["Agriculture et élevage", "Développer <em>l’aviculture.</em>", "Présentez votre besoin en produits avicoles, les volumes souhaités et la fréquence de livraison.", "Agriculture et élevage →", "agriculture-elevage.html"], ["Formation professionnelle", "Coupe <em>et couture.</em>", "Préparez votre demande de formation en précisant votre niveau et les techniques que vous souhaitez apprendre.", "Les formations →", "formation-professionnelle.html"]];const photos=["champ-mais","formation-informatique","transport","poules-pondeuses","coupe-couture"].map(n=>"media/"+n+".jpg"); function init() {
    const hero=document.querySelector('.field');
    const dots=document.getElementById('slide-dots');
    const prev=document.getElementById('slide-prev');
    const next=document.getElementById('slide-next');
    const eyebrow=document.getElementById('slide-eyebrow');
    const title=document.getElementById('slide-title');
    const description=document.getElementById('slide-description');
    const primary=document.getElementById('slide-primary');
    const photo=document.getElementById('slide-photo');
    if (![hero,dots,prev,next,eyebrow,title,description,primary,photo].every(Boolean)) return;
    let index=0;
    let timer;
    dots.replaceChildren();
    function show(i) {
      index=(i+slides.length)%slides.length;
      const s=slides[index];
      hero.dataset.slide=String(index);
      hero.style.setProperty("--slide-photo", "url(\'"+photos[index]+"\')");
      photo.onerror=function(){this.onerror=null;this.src="logo-semad.png";};
      photo.src=photos[index];
      photo.alt="Photo illustrative : "+s[0];
      eyebrow.textContent=s[0];title.innerHTML=s[1];description.textContent=s[2];
      primary.textContent=s[3];primary.href=s[4];
      [...dots.children].forEach((dot,n)=>{dot.classList.toggle('active',n===index);dot.setAttribute('aria-pressed',String(n===index));});
    }
    slides.forEach((_,n)=>{const dot=document.createElement('button');dot.type='button';dot.setAttribute('aria-label','Afficher la diapositive '+(n+1));dot.addEventListener('click',()=>{show(n);restart();});dots.appendChild(dot);});
    function restart(){}
    prev.addEventListener('click',()=>{show(index-1);restart();});
    next.addEventListener('click',()=>{show(index+1);restart();});
    show(0);
    restart();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();