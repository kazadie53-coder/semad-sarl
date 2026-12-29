(function(){
'use strict';
const TYPES=SemadOrg.routes.map(([name,i,path])=>[SemadOrg.units[i],name,path]);
const $=(tag,parent,content)=>{const n=document.createElement(tag);if(content!==undefined)n.textContent=content;parent.append(n);return n};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function button(parent,title,click){const b=$('button',parent,title);b.type='button';b.onclick=async()=>{b.disabled=true;try{await click()}catch(e){const status=parent.closest('.semad-flux')?.previousElementSibling;if(status){status.textContent='Action impossible · '+e.message;status.scrollIntoView({block:'center'})}else alert(e.message)}finally{b.disabled=false}};return b}
function pick(parent,label,items){const l=$('label',parent,label);const e=$('select',l);e.required=true;for(const [v,t] of items)e.add(new Option(t,v));return e}
window.erpInterdepartement=function(host,client,profile,options={}){
 if(!client){$('p',host,'Connexion ERP indisponible. Reconnectez-vous.');return}
 const status=$('p',host,'Chargement des circuits…');status.setAttribute('role','status');
 const box=$('div',host);box.className='semad-flux';
 const orig=profile?.departmentId;
 if(!orig){status.textContent='Aucun département associé au compte ERP. Contactez l’administration.';return}
 const css=$('style',box,'.semad-flux :is(input,select,textarea,label){min-width:0;max-width:100%}.semad-flux article{overflow-wrap:anywhere}.semad-flux select{width:100%}');
 const title=$('h3',box,'Circuits de travail entre départements');
 $('p',box,'Chaque service saisit son dossier une fois. Le service destinataire le prend en charge, peut le transmettre à un autre service, puis clôture ou rejette avec un motif. La Direction suit les opérations.');
 SemadOrg.handbook(box);
 $('p',box,'Les parcours proposés orientent la transmission. Le destinataire doit être habilité. Une clôture ne remplace ni une approbation écrite ni un mandat de signature.');
 const template=$('section',box);
 $('h4',template,'Modèles de fonctionnement par département');
 const templatePick=pick(template,'Type de circuit',TYPES.map((x,i)=>[String(i),x[1]+' — '+x[0]]));
 const route=$('p',template,TYPES[0][2]);route.style.color='#365d83';
 templatePick.onchange=()=>{route.textContent=TYPES[Number(templatePick.value)][2]};
 const create=$('form',box);create.style.cssText='border:1px solid #d8e2ed;border-radius:10px;padding:15px;margin:20px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px';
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
 const mode=pick(box,'Afficher',[['all','Tous les dossiers accessibles'],['mine','À traiter par mon service'],['sent','Envoyés par mon service'],['late','En retard'],['urgent','Urgents ou critiques ouverts'],['done','Terminés ou rejetés']]);
 let initial=options.dossierId?'all':new URL(location.href).searchParams.get('flux');
 if(['mine','late','sent','all'].includes(initial))mode.value=initial;
 mode.onchange=()=>render();
 const list=$('div',box);
 create.hidden=true;create.style.display='none';submit.disabled=true;
 const refresh=button(box,'Actualiser les dossiers',()=>load());
 let depts=[],rows=[],events=[];
 const depName=id=>depts.find(d=>d.id===id)?.nom||'Département';
 let active=null;
 const unavailable=id=>id&&active&&!active.has(id);
 const destinationName=d=>(SemadOrg.unit(d.nom)===d.nom?d.nom:SemadOrg.unit(d.nom)+' · '+d.nom)+(unavailable(d.id)?' — sans agent actif':'');
 const notice=$('p',create);notice.style.cssText='grid-column:1/-1;color:#834800';notice.setAttribute('role','status');
 const warn=()=>{notice.textContent=unavailable(dep.value)?'Aucun agent actif dans cette unité. Le dossier restera en attente et la direction pourra le suivre.':active?'':'Disponibilité des destinataires non vérifiée.'};
 dep.onchange=warn;
 const setter=()=>{const x=TYPES[Number(templatePick.value)];nt.value=x[1];
 const matches=depts.filter(d=>d.id!==orig&&SemadOrg.unit(d.nom)===x[0]);
 dep.value=matches.length===1?matches[0].id:'';warn();
 };
 templatePick.addEventListener('change',setter);
 async function rpc(name,args){const {data,error}=await client.rpc(name,args);if(error)throw Error(SemadOrg.message(error));return data}
 let generation=0;
 async function load(receipt=''){
 const ticket=++generation;status.textContent='Actualisation des services…';submit.disabled=true;
 try{
 const read=SemadOrg.read;
 const [a,b,c,roster]=await Promise.all([read(client,'erp_departements','id,nom'),read(client,'erp_interdepartement_dossiers','*'),read(client,'erp_interdepartement_etapes','*'),client.rpc('semad_services_destinataires')]);
 if(ticket!==generation)return;
 active=Array.isArray(roster.data)?new Set(roster.data.map(x=>x.departement_id)):null;
 depts=a.sort((x,y)=>x.nom.localeCompare(y.nom,'fr'));rows=b.sort((x,y)=>y.modifie_le.localeCompare(x.modifie_le));events=c;
 const selected=dep.value;dep.replaceChildren();dep.add(new Option('Choisir une unité destinataire',''));
 for(const d of depts.filter(d=>d.id!==orig))dep.add(new Option(destinationName(d),d.id));
 if(!nt.value)setter();else dep.value=selected;warn();
 if(options.dossierId){
   const found=rows.find(item=>item.id===options.dossierId);
   query.value=found?.reference||'';
   if(!found)receipt='Ce dossier ne figure plus parmi les dossiers accessibles. ';
   options.dossierId=null;
 }
 create.hidden=false;create.style.display="grid";submit.disabled=false;render();
 status.textContent=receipt+'Dossiers accessibles · '+rows.length+' | À traiter par mon service · '+rows.filter(d=>d.departement_courant===orig&&['Transmis','En cours'].includes(d.statut)).length+' | En retard · '+rows.filter(SemadOrg.late).length;
 window.refreshDossiers?.();
 if(query.value&&initial)query.focus();else if(initial==='new')templatePick.focus();
 else if(initial)mode.focus();
 initial=null;
 }catch(e){if(ticket!==generation)return;status.textContent=receipt+'Lecture indisponible · '+SemadOrg.message(e);rows=[];events=[];list.replaceChildren();create.hidden=true;create.style.display='none'}
 }
 function render(){list.replaceChildren();const term=norm(query.value);const visible=rows.filter(x=>{
 const open=['En cours','Transmis'].includes(x.statut);
 return ({all:true,mine:open&&x.departement_courant===orig,sent:x.departement_origine===orig,late:SemadOrg.late(x),urgent:open&&x.priorite!=='Normale',done:!open})[mode.value]
 }).filter(x=>!term||norm([x.reference,x.titre,x.nature,x.description,depName(x.departement_origine),depName(x.departement_courant)].join(' ')).includes(term));if(!visible.length){$('p',list,'Aucun dossier correspondant pour votre compte.');return}
 for(const d of visible){
 const card=$('article',list);card.style.cssText='margin:10px 0;padding:14px;border:1px solid #d9e3ef;border-radius:10px';
 $('strong',card,(SemadOrg.late(d)?'EN RETARD · ':'')+d.reference+' — '+d.titre);
 $('p',card,'Nature : '+d.nature+' | Priorité : '+d.priorite+' | Statut : '+d.statut);
 $('p',card,'Origine : '+depName(d.departement_origine)+' → Responsable actuel : '+depName(d.departement_courant));
 $('p',card,d.description);
 if(unavailable(d.departement_courant)&&['En cours','Transmis'].includes(d.statut))$('strong',card,'En attente · Aucun agent actif dans cette unité');
 const extra=$('p',card,'Créé le '+new Date(d.cree_le).toLocaleString('fr-FR')+(d.echeance?' · Échéance '+new Date(d.echeance+'T12:00:00').toLocaleDateString('fr-FR'):''));
 extra.style.color='#52708e';
 const hist=$('details',card);const summary=$('summary',hist,'Historique des transmissions');const items=events.filter(e=>e.dossier_id===d.id).sort((a,b)=>new Date(a.cree_le)-new Date(b.cree_le));
 if(!items.length)$('p',hist,'Aucun événement visible.');for(const e of items)$('p',hist,new Date(e.cree_le).toLocaleString('fr-FR')+' · '+e.action+' · '+depName(e.departement_source)+' → '+depName(e.departement_destination)+' · '+(e.commentaire||''));
 const own=d.departement_courant===orig||profile?.roles?.some(x=>['DG','ADMIN'].includes(x));if(!own||['Terminé','Rejeté'].includes(d.statut))continue;
 const actions=$('div',card);actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:end';
 async function run(action,comment,destination){
 if(action==='transmettre'&&!destination)throw Error('Choisissez un destinataire.');
 if(action!=='prendre'&&(comment||'').trim().length<8)throw Error('Précisez le motif, la consigne ou le bilan en huit caractères au moins.');
 if(actions.dataset.busy)return;actions.dataset.busy='1';try{status.textContent='Enregistrement de '+d.reference+'…';await rpc('erp_interdepartement_action',{p_id:d.id,p_action:action,p_commentaire:comment||null,p_destination:destination||null});await load(d.reference+(unavailable(destination)?' · En attente, aucun agent actif dans cette unité. ':' · Action enregistrée. '))}finally{delete actions.dataset.busy}}
 if(d.statut==='Transmis')button(actions,'Prendre en charge',()=>run('prendre'));
 if(d.statut==='En cours'){
 const note=$('textarea',actions);note.placeholder='Consigne de transmission ou bilan de clôture';note.maxLength=1500;
 const to=pick(actions,'Transmettre à',[['','Choisir le destinataire'],...depts.filter(x=>x.id!==d.departement_courant).map(x=>[x.id,destinationName(x)])]);
 button(actions,'Transmettre',()=>run('transmettre',note.value,to.value));
 button(actions,'Clôturer',()=>run('terminer',note.value));
 }
 const motivation=$('input',actions);motivation.placeholder='Motif de rejet (obligatoire)';motivation.style.maxWidth='290px';
 button(actions,'Rejeter',()=>run('rejeter',motivation.value));
 }
 }
 query.oninput=render;
 create.onsubmit=async ev=>{ev.preventDefault();submit.disabled=true;status.textContent='Transmission en cours…';try{
  const v=await rpc('erp_interdepartement_creer',{p_nature:nt.value,p_titre:titleInput.value,p_description:desc.value,p_destination:dep.value,p_priorite:pri.value,p_echeance:due.value||null});
  const wait=unavailable(dep.value);create.reset();nt.value='';mode.value='sent';query.value='';await load(wait?'Dossier enregistré en attente. Aucun agent actif dans cette unité. ':'Dossier enregistré. ');
  const registered=rows.find(d=>d.id===v);if(registered)status.textContent=registered.reference+' · '+status.textContent;
  status.scrollIntoView({block:'center'});
 }catch(e){status.textContent='Échec de transmission : '+e.message}finally{submit.disabled=create.hidden}};
 load();
};
})();