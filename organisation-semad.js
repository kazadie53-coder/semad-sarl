(function(){
'use strict';
const departments=['Commerce','Agriculture et Élevage','Sécurité privée et Gardiennage','Finances et Comptabilité','Formation professionnelle','QHSE','Logistique interne','Ressources humaines'];
const support=['Secrétariat de direction','Conseiller juridique et conformité','Contrôle interne'];
const direction=['Direction générale','Direction générale adjointe'];
const technical=['Transport commercial','Support informatique'];
const units=[...departments,...direction,...support,...technical];
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' et ').replace(/[^a-z0-9]+/g,' ').trim();
const index=new Map(units.map(s=>[norm(s),s]));
for(const [i,aliases] of [
 [0,['Commerce et prestations de services','Marketing et communication','Marketing','Achats','Bureau Achats','Ventes','Commerce et ventes','Commercial','Marketing et Com','Achats et approvisionnements']],
 [2,['Sécurité et gardiennage','Sécurité privée']], [3,['Finance et comptabilité','Finance','Finances','Administratif et financier','Comptabilité']],
 [4,['Formation']], [5,['QHSE / Safety','QHSE Safety','HSE']], [6,['Logistique','Stocks et approvisionnements','Gestion logistique','Magasin et gestion des stocks']],
 [7,['RH']], [8,['DG','Gérance']], [9,['DGA']], [10,['Secrétariat']], [11,['Juridique et conformité','Juridique']],
 [13,['Transport et Location','Transport']], [14,['Informatique et support IT','IT','Informatique','IT et support']]
])for(const a of aliases)index.set(norm(a),units[i]);
const unit=s=>index.get(norm(s))||s;
const routes=[
 ['Coordination et arbitrage',8,'Département → DG → Retour au demandeur'],
 ['Demande d’achat',0,'Service demandeur → Commerce · Achats → Finances → Autorité compétente → Réception par la logistique'],
 ['Contrôle de dépense',3,'Service demandeur → Finances → DG et associés selon le ROI → Trésorerie'],
 ['Vente, facture et recouvrement',0,'Commerce · Ventes → Finances → Suivi client par les Ventes'],
 ['Écart de caisse ou de stock',8,'Alerter immédiatement le gérant puis documenter le contrôle.'],
 ['Stock et distribution interne',6,'Demandeur → Logistique interne → Réception et contrôle'],
 ['Transport commercial',0,'Commerce · Ventes → Chargé de transport désigné par la DG → Ventes et Finances'],
 ['Production agricole et avicole',1,'Agriculture et Élevage → Logistique interne → Commerce'],
 ['Incident et prévention',5,'Alerter sans délai la hiérarchie et le QHSE. Documenter les mesures et la reprise.'],
 ['Sécurité de site',2,'Agent → Inspecteur → Commandant → DG. Gardiennage soumis aux autorisations requises.'],
 ['Formation professionnelle',4,'Formation · Informatique ou Coupe et Couture → Suivi pédagogique'],
 ['Recrutement et congés',7,'Service → RH → DG → Service demandeur'],
 ['Paie',7,'RH → Finances → Validation habilitée → Paiement'],
 ['Courrier et archivage',10,'Secrétariat → Destinataire habilité → Archivage'],
 ['Examen de contrat',11,'Juridique et conformité → Gérance'],
 ['Contrôle et recommandations',12,'Contrôle interne → Gérance → Suivi des corrections'],
 ['Mission déléguée',9,'DG → DGA dans les limites du mandat écrit → DG'],
 ['Assistance technique',14,'Référent technique → Service demandeur'],
 ['Rapport trimestriel',8,'Départements → Gérant → Associés avec preuve de transmission']
];
function guidance(amount,rate=1){
 if(!Number.isFinite(amount)||!Number.isFinite(rate)||amount<=0||rate<=0)return 'Renseignez le total frais inclus et, en CDF, le taux de référence.';
 return amount<=100*rate?'Autorisation du DG dans le budget approuvé.':amount<=300*rate?'Justification et information des associés. Conserver la preuve de transmission.':'Approbation écrite préalable des associés requise.';
}
function handbook(host){
 const box=document.createElement('details');box.style.cssText='margin:12px 0;padding:14px;border:1px solid #8598ad;border-radius:10px;text-align:left';
 host.append(box);
 function line(tag,value){const e=document.createElement(tag);e.textContent=value;box.append(e);return e}
 line('summary','Organisation et responsabilités · Statuts et ROI').style.cursor='pointer';
 line('h3','Gérance et direction');
 line('p','Les huit départements rendent compte directement au gérant / DG. La DGA coordonne les missions déléguées dans les limites écrites de son mandat. Le secrétariat assure la transmission documentaire sans validation hiérarchique.');
 line('h3','Huit départements · ROI, articles 7 à 9');
 departments.forEach((d,i)=>line('p',(i+1)+'. '+d+[' — Marketing, Achats et Ventes',' — Filières et suivi des lots',' — Commandant, inspecteurs et agents',' — Préparation, validation et paiement séparés',' — Informatique, Coupe et Couture',' — Prévention, inspections et actions correctives',' — Stocks, équipements et distribution interne',' — Personnel, recrutement et paie avec les Finances'][i]));
 line('h3','Appuis directs à la DG');
 line('p',support.join(' • '));
 line('p','Le transport commercial relève du chargé désigné par la DG avec suivi par les Ventes. Le support technique reste distinct de la formation informatique.');
 line('h3','Suivi trimestriel des associés');
 line('p','Le gérant consolide ventes, résultats par activité, dépenses, créances échues, dettes, trésorerie, stocks, contrats, engagements, risques et incidents. Conserver le compte rendu et la preuve de remise aux deux associés.');
 line('h3','Orientation des dépenses · ROI, article 14');
 line('p','Jusqu’à 100 USD inclus, autorisation du DG. Au-delà et jusqu’à 300 USD inclus, justification et information des associés. Au-delà de 300 USD, approbation écrite préalable des associés.');
 const input=(type,label)=>{const l=line('label',label);l.style.cssText='display:block;margin:8px 0';const e=document.createElement(type);e.style.cssText='display:block;max-width:100%;padding:8px';l.append(e);return e};
 const amount=input('input','Total frais inclus');amount.type='number';amount.min='0';amount.step='any';
 const currency=input('select','Devise');for(const dev of ['USD','CDF'])currency.add(new Option(dev,dev));
 const rate=input('input','Taux de référence en CDF pour 1 USD');rate.type='number';rate.step='any';
 const answer=line('p','');answer.setAttribute('role','status');
 const refresh=()=>{rate.parentElement.hidden=currency.value!=='CDF';answer.textContent=guidance(amount.valueAsNumber,currency.value==='CDF'?rate.valueAsNumber:1)};
 for(const field of [amount,currency,rate])field.addEventListener('input',refresh);refresh();
 line('p','Calcul indicatif, sans approbation ni paiement. Documenter le taux, sa source et sa date. Fractionnement interdit. Les actes réservés restent soumis aux associés. L’autorisation de dépense ne vaut pas mandat bancaire.');
}
const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const late=r=>r.echeance&&r.echeance<dateKey()&&!['Terminé','Rejeté','Clôturé'].includes(r.statut);
const message=e=>['42P01','PGRST205','PGRST202','42883'].includes(e.code)?'Circuit interservices à activer dans Supabase. Contacter le responsable informatique.':e.message;
async function read(client,table,cols){
 const out=[];
 for(let start=0;start<50000;start+=500){
  const {data,error}=await client.from(table).select(cols).order('id').range(start,start+499);
  if(error)throw error;
  out.push(...data);
  if(data.length<500)return out;
 }
 throw Error('Volume trop élevé pour un relevé complet.');
}
window.SemadOrg={units,departments,support,technical,direction,unit,routes,norm,guidance,handbook,late,dateKey,message,read};
})();

(function(){
'use strict';
function reconcile(invoices,payments,orders){
 const cents=v=>{const n=Math.round(Number(v)*100);if(v==null||!Number.isSafeInteger(n)||n<0)throw Error('Montant non exploitable');return n};
 const live=invoices.filter(f=>f.statut==='Validée'&&!f.annule_le);
 const rows=new Map(live.filter(f=>f.type_document==='Facture').map(f=>[f.id,{f,billed:cents(f.total),paid:0,credit:0}]));
 const checks=[];
 for(const a of live.filter(f=>f.type_document==='Avoir')){
  const r=rows.get(a.origine);
  if(!r||r.f.devise!==a.devise)checks.push(a.numero+' · Avoir à rapprocher');
  else r.credit+=cents(a.total);
 }
 for(const p of payments){
  const r=rows.get(p.facture_id);
  if(!r){checks.push('Paiement à rapprocher · '+p.id);continue}
  r.paid+=cents(p.montant);
  if(!p.ecriture_id)checks.push(r.f.numero+' · Écriture de paiement à vérifier');
 }
 for(const o of orders.filter(o=>['Payée','Livrée'].includes(o.statut))){
  const r=rows.get(o.facture_id);
  if(!r||o.devise!==r.f.devise||cents(o.total)!==r.billed||r.paid+r.credit!==r.billed)checks.push(o.numero+' · Vérifier commande, facture et règlement');
 }
 const totals=['CDF','USD'].map(dev=>{
  let billed=0,paid=0,credit=0,due=0,late=0;
  for(const r of rows.values()){
   if(r.f.devise!==dev)continue;
   billed+=r.billed;paid+=r.paid;credit+=r.credit;
   const balance=r.billed-r.credit-r.paid;
   if(balance<0)checks.push(r.f.numero+' · Solde créditeur à examiner');
   if(balance>0){due+=balance;if(SemadOrg.late(r.f))late+=balance}
  }
  return {dev,billed,paid,credit,due,late};
 });
 return {totals,checks};
}
async function finance(root,client){
 const draw=(tag,t)=>{const el=document.createElement(tag);el.textContent=t;root.append(el);return el};
 root.replaceChildren();
 const pane=draw('div','Vérification des droits financiers…');
 try{
  const a=await client.rpc('erp_compta_acces');if(a.error)throw a.error;if(a.data!==true)throw Error('Accès réservé aux comptes habilités en comptabilité.');
  const sets=await Promise.all([['erp_factures','id,numero,devise,total,echeance,statut,annule_le,type_document,origine'],['erp_facture_paiements','id,facture_id,montant,ecriture_id'],['erp_circuit_commandes','id,numero,facture_id,total,devise,statut']].map(([t,c])=>SemadOrg.read(client,t,c)));
  const {totals,checks}=reconcile(...sets);
  if(!pane.isConnected)return;
  pane.textContent='Situation cumulée des pièces accessibles au '+new Date().toLocaleString('fr-FR')+'. Factures et avoirs validés, hors annulations et pro forma. Les commandes sont contrôlées sans être ajoutées aux ventes.';
  if(!sets[0].length)draw('p','Aucune pièce de facturation visible pour ce compte.');
  for(const r of totals){
   draw('h3',r.dev+' · Facturation et paiements');
   for(const [name,v] of [['Facturé brut',r.billed],['Avoirs',r.credit],['Facturé net',r.billed-r.credit],['Encaissements rattachés',r.paid],['Créances ouvertes',r.due],['Dont échues',r.late]])draw('p',name+' · '+(v/100).toLocaleString('fr-FR',{minimumFractionDigits:2})+' '+r.dev);
  }
  draw('h3','Points à vérifier · '+checks.length);
  for(const item of checks)draw('p',item);
  draw('p','Les droits de lecture peuvent limiter les rapprochements. Vérifiez les pièces sources avant toute décision.');
 }catch(e){if(pane.isConnected)pane.textContent='Rapprochement indisponible · '+e.message}
 if(pane.isConnected)draw('button','Actualiser').onclick=()=>finance(root,client);
}
Object.assign(window.SemadOrg,{finance,reconcile});
})();
