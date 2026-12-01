(function(){
'use strict';
const TYPES=[
 ['Secrétariat','Courrier et correspondances','Secrétariat → Direction → Service concerné'],
 ['Ressources humaines','Recrutement et intégration','Demande de personnel → RH → Direction → Service'],
 ['Ressources humaines','Congés et absences','Agent / Service → RH → Direction'],
 ['Finance et comptabilité','Demande de paiement','Service demandeur → Finance → Direction → Trésorerie'],
 ['Finance et comptabilité','Contrôle de dépense','Demande → Contrôle interne → Finance'],
 ['Logistique','Demande d’approvisionnement','Service demandeur → Logistique → Achats → Réception'],
 ['Logistique','Maintenance et transport','Service demandeur → Logistique → Exécution'],
 ['Commerce','Prospection commerciale','Marketing → Commerce → Direction'],
 ['Commerce','Contrat et partenariat','Commerce → Juridique → Direction'],
 ['Agriculture et élevage','Demande de consommables','Production → Logistique → Production'],
 ['Agriculture et élevage','Incident de production','Production → QHSE → Direction'],
 ['Sécurité et gardiennage','Incident de site','Chef de site → Sécurité → Direction / QHSE'],
 ['Sécurité et gardiennage','Demande de renfort','Site → Sécurité → RH'],
 ['QHSE','Non-conformité / action corrective','Service concerné → QHSE → Direction'],
 ['Juridique','Revue de contrat','Service demandeur → Juridique → Direction'],
 ['Contrôle interne','Audit et recommandation','Contrôle interne → Département → Direction'],
 ['Formation professionnelle','Demande de formation','Service → Formation → RH → Direction'],
 ['Informatique','Support informatique','Service demandeur → IT → Service demandeur'],
 ['Marketing et communication','Campagne et communication','Marketing → Direction → Commerce'],
 ['Direction générale','Décision et instruction','Direction → Service concerné → Direction']
];
const $=(tag,parent,content)=>{const n=document.createElement(tag);if(content!==undefined)n.textContent=content;parent.append(n);return n};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function button(parent,title,click){const b=$('button',parent,title);b.type='button';b.onclick=async()=>{b.disabled=true;try{await click()}catch(e){const status=parent.closest('.semad-flux')?.previousElementSibling;if(status)status.textContent='Action impossible : '+e.message;else alert(e.message)}finally{b.disabled=false}};return b}
function pick(parent,label,items){const l=$('label',parent,label);const e=$('select',l);e.required=true;for(const [v,t] of items)e.add(new Option(t,v));return e}
window.erpInterdepartement=function(host,client,profile,options={}){
 if(!client){$('p',host,'Connexion ERP indisponible. Reconnectez-vous.');return}
 const status=$('p',host,'Chargement des circuits…');status.setAttribute('role','status');
 const box=$('div',host);box.className='semad-flux';
 const orig=profile?.departmentId;
 if(!orig){status.textContent='Aucun département associé au compte ERP. Contactez l’administration.';return}
 const title=$('h3',box,'Circuits de travail entre départements');
 $('p',box,'Chaque service saisit son dossier une fois. Le service destinataire le prend en charge, peut le transmettre à un autre service, puis clôture ou rejette avec un motif. La Direction suit les opérations.');
 const template=$('section',box);
 $('h4',template,'Modèles de fonctionnement par département');
 const templatePick=pick(template,'Type de circuit',TYPES.map((x,i)=>[String(i),x[1]+' — '+x[0]]));
 const route=$('p',template,TYPES[0][2]);route.style.color='#365d83';
 templatePick.onchange=()=>{route.textContent=TYPES[Number(templatePick.value)][2]};
 const create=$('form',box);create.style.cssText='border:1px solid #d8e2ed;border-radius:10px;padding:15px;margin:20px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px';
 $('h3',create,'Créer et transmettre un dossier').style.gridColumn='1/-1';
 const nature=$('label',create,'Nature du dossier');const nt=$('input',nature);nt.required=true;nt.maxLength=100;nt.placeholder='Ex. Demande de personnel';
 const titleL=$('label',create,'Objet');const titleInput=$('input',titleL);titleInput.required=true;titleInput.maxLength=180;titleInput.placeholder='Ex. Recrutement de 2 agents';
 const dep=pick(create,'Transmettre au département',[]);
 const pri=pick(create,'Priorité',[['Normale','Normale'],['Urgente','Urgente'],['Critique','Critique']]);
 const dateL=$('label',create,'Échéance (facultative)');const due=$('input',dateL);due.type='date';
 const descL=$('label',create,'Description et consignes');descL.style.gridColumn='1/-1';const desc=$('textarea',descL);desc.rows=4;desc.maxLength=3000;desc.required=true;desc.placeholder='Besoins, justification, contexte et résultat attendu';
 const submit=$('button',create,'Transmettre le dossier');submit.type='submit';submit.className='primary';
 const listTitle=$('h3',box,'Registre interservices');
 const query=$('input',box);query.type='search';query.placeholder='Rechercher référence, objet, département…';
 const list=$('div',box);
 const refresh=button(box,'Actualiser les dossiers',()=>load());
 let depts=[],rows=[],events=[];
 const depName=id=>depts.find(d=>d.id===id)?.nom||'Département';
 const setter=()=>{const x=TYPES[Number(templatePick.value)];nt.value=x[1];if(!titleInput.value)titleInput.placeholder='Objet : '+x[1];const target=norm((x[2].split('→')[1]||'').trim()).split(' ')[0];const dest=target?depts.find(d=>d.id!==orig&&norm(d.nom).includes(target)):null;if(dest)dep.value=dest.id};
 templatePick.addEventListener('change',setter);
 async function rpc(name,args){const {data,error}=await client.rpc(name,args);if(error)throw Error(error.message);return data}
 async function load(){status.textContent='Synchronisation des services…';try{
  const [dr,rr,er]=await Promise.all([client.from('erp_departements').select('id,nom').order('nom'),
    client.from('erp_interdepartement_dossiers').select('*').order('cree_le',{ascending:false}).limit(300),
    client.from('erp_interdepartement_etapes').select('*').order('cree_le',{ascending:false}).limit(900)]);
  for(const r of [dr,rr,er])if(r.error)throw Error(r.error.message);
  depts=dr.data||[];rows=rr.data||[];events=er.data||[];dep.replaceChildren();
  for(const d of depts.filter(d=>d.id!==orig))dep.add(new Option(d.nom,d.id));
  if(!nt.value)setter();render();status.textContent=rows.length+' dossier(s) accessible(s).';
 }catch(e){status.textContent='Erreur de lecture : '+e.message;list.replaceChildren();}}
 function render(){list.replaceChildren();const term=norm(query.value);const visible=rows.filter(x=>!term||norm([x.reference,x.titre,x.nature,x.description,depName(x.departement_origine),depName(x.departement_courant)].join(' ')).includes(term));if(!visible.length){$('p',list,'Aucun dossier correspondant pour votre compte.');return}
 for(const d of visible){
 const card=$('article',list);card.style.cssText='margin:10px 0;padding:14px;border:1px solid #d9e3ef;border-radius:10px';
 $('strong',card,d.reference+' — '+d.titre);
 $('p',card,'Nature : '+d.nature+' | Priorité : '+d.priorite+' | Statut : '+d.statut);
 $('p',card,'Origine : '+depName(d.departement_origine)+' → Responsable actuel : '+depName(d.departement_courant));
 $('p',card,d.description);
 const extra=$('p',card,'Créé le '+new Date(d.cree_le).toLocaleString('fr-FR')+(d.echeance?' · Échéance '+new Date(d.echeance+'T12:00:00').toLocaleDateString('fr-FR'):''));
 extra.style.color='#52708e';
 const hist=$('details',card);const summary=$('summary',hist,'Historique des transmissions');const items=events.filter(e=>e.dossier_id===d.id).sort((a,b)=>new Date(a.cree_le)-new Date(b.cree_le));
 if(!items.length)$('p',hist,'Aucun événement visible.');for(const e of items)$('p',hist,new Date(e.cree_le).toLocaleString('fr-FR')+' · '+e.action+' · '+depName(e.departement_source)+' → '+depName(e.departement_destination)+' · '+(e.commentaire||''));
 const own=d.departement_courant===orig||profile?.roles?.some(x=>['DG','ADMIN'].includes(x));if(!own||['Terminé','Rejeté'].includes(d.statut))continue;
 const actions=$('div',card);actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:end';
 async function run(action,comment,destination){status.textContent='Enregistrement de '+d.reference+'…';await rpc('erp_interdepartement_action',{p_id:d.id,p_action:action,p_commentaire:comment||null,p_destination:destination||null});await load()}
 if(d.statut==='Transmis')button(actions,'Prendre en charge',()=>run('prendre'));
 if(d.statut==='En cours'){
 const to=pick(actions,'Transmettre à',depts.filter(x=>x.id!==d.departement_courant).map(x=>[x.id,x.nom]));
 button(actions,'Transmettre',()=>run('transmettre',null,to.value));
 button(actions,'Clôturer',()=>run('terminer'));
 }
 const motivation=$('input',actions);motivation.placeholder='Motif de rejet (obligatoire)';motivation.style.maxWidth='290px';
 button(actions,'Rejeter',()=>run('rejeter',motivation.value));
 }
 }
 query.oninput=render;
 create.onsubmit=async ev=>{ev.preventDefault();submit.disabled=true;status.textContent='Transmission en cours…';try{
  const v=await rpc('erp_interdepartement_creer',{p_nature:nt.value,p_titre:titleInput.value,p_description:desc.value,p_destination:dep.value,p_priorite:pri.value,p_echeance:due.value||null});
  create.reset();nt.value=TYPES[Number(templatePick.value)][1];status.textContent='Dossier transmis : '+v;await load();
 }catch(e){status.textContent='Échec de transmission : '+e.message}finally{submit.disabled=false}};
 load();
};
})();