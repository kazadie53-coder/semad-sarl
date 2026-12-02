(function(){'use strict';
const el=(tag,parent,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;parent.append(node);return node};
const fmt=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2});
const field=(parent,label,type='text')=>{const wrap=el('label',parent,label);const input=el(type==='textarea'?'textarea':'input',wrap);if(type!=='textarea')input.type=type;input.style.width='100%';return input};
const action=(parent,text,handler,report)=>{const btn=el('button',parent,text);btn.type='button';btn.style.margin='4px';btn.onclick=async()=>{btn.disabled=true;try{await handler()}catch(e){report.textContent='Opération impossible : '+e.message}finally{btn.disabled=false}};return btn};
window.erpRhFlux=async function(host,client,profile){
 const status=el('p',host,'Chargement des besoins…');status.setAttribute('role','status');
 if(!client||!profile?.departmentId){status.textContent='Session ou département ERP indisponible';return}
 const roles=profile.roles||[],dn=(profile.department||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const direction=roles.includes('ADMIN')||roles.includes('DG');
 const rh=!direction&&(/ressources humaines|^rh$/.test(dn));
 const finance=!direction&&!rh&&(/finance|comptab|tresorerie/.test(dn));
 const who=direction?'DIRECTION':rh?'RH':finance?'FINANCE':'SERVICE';
 const intro=el('p',host,'Le besoin est transmis automatiquement : Département demandeur → RH → Finance (avis budgétaire) → Direction (décision) → RH (recrutement et présélection) → Chef de département (test) → RH (sélection).');
 intro.style.color='#46627d';
 const creation=el('details',host);const summary=el('summary',creation,'+ Présenter un besoin de personnel');summary.style.cursor='pointer';
 const f=el('form',creation);f.style.cssText='padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;border:1px solid #d7e1ee;margin:10px 0;border-radius:8px';
 const poste=field(f,'Poste recherché'),nombre=field(f,'Effectif demandé','number'),criteres=field(f,'Critères du département','textarea'),justification=field(f,'Justification du besoin','textarea'),cout=field(f,'Coût mensuel estimatif par agent','number');
 nombre.min='1';nombre.max='100';nombre.value='1';nombre.required=true;poste.required=true;criteres.required=true;justification.required=true;cout.min='0';cout.step='.01';cout.required=true;
 const cL=el('label',f,'Devise');const currency=el('select',cL);for(const v of ['CDF','USD'])currency.add(new Option(v,v));
 const submit=el('button',f,'Transmettre au service RH');submit.type='submit';submit.style.alignSelf='end';
 const tools=el('div',host);const search=field(tools,'Rechercher un besoin');search.type='search';search.placeholder='Référence, poste ou département';
 const filter=el('select',tools);for(const st of ['Tous les statuts','Soumis','Étude RH','Avis financier','Décision Direction','Recrutement autorisé','Candidatures ouvertes','Présélection','Tests département','Résultats transmis','Clôturé','Rejeté'])filter.add(new Option(st,st));
 filter.style.margin='10px 0';filter.style.maxWidth='340px';
 const display=el('div',host);
 let besoins=[],depts=[],candidates=[],events=[];
 async function query(table,columns='*'){const {data,error}=await client.from(table).select(columns).limit(500);if(error)throw Error(table+' : '+error.message);return data||[]}
 async function call(name,data){const r=await client.rpc(name,data);if(r.error)throw Error(r.error.message);return r.data}
 const depName=id=>depts.find(x=>x.id===id)?.nom||'Département';
 async function refresh(message){status.textContent='Actualisation des dossiers RH…';try{
  const [d,b,c,e]=await Promise.all([query('erp_departements','id,nom'),query('erp_rh_besoins'),query('erp_rh_candidats'),query('erp_rh_etapes')]);
  depts=d;besoins=b.sort((a,b)=>new Date(b.cree_le)-new Date(a.cree_le));candidates=c;events=e;
  render();status.textContent=message||besoins.length+' besoin(s) accessible(s).';
 }catch(e){status.textContent='Erreur de chargement RH : '+e.message}}
 f.onsubmit=async ev=>{ev.preventDefault();submit.disabled=true;try{
  const id=await call('erp_rh_creer_besoin',{p_poste:poste.value,p_effectif:Number(nombre.value),p_criteres:criteres.value,p_justification:justification.value,p_cout:Number(cout.value),p_devise:currency.value});
  f.reset();creation.open=false;await refresh('Demande enregistrée et transmise au service RH : '+id);
 }catch(e){status.textContent=e.message}finally{submit.disabled=false}};
 function render(){display.replaceChildren();const term=search.value.toLocaleLowerCase('fr');
 const visible=besoins.filter(b=>(filter.value==='Tous les statuts'||b.statut===filter.value)
  &&[b.reference,b.poste,b.criteres,depName(b.departement_id)].join(' ').toLocaleLowerCase('fr').includes(term));
 if(!visible.length){el('p',display,'Aucun besoin correspondant.');return}
 for(const b of visible){
 const card=el('article',display);card.style.cssText='padding:16px;margin:12px 0;border:1px solid #d6e2ed;border-radius:10px';
 el('h3',card,b.reference+' — '+b.poste);
 el('p',card,depName(b.departement_id)+' | '+b.effectif+' poste(s) | Coût mensuel estimé / agent : '+fmt(b.cout_mensuel)+' '+b.devise);
 el('strong',card,'Étape : '+b.statut);
 el('p',card,'Critères : '+b.criteres);el('p',card,'Justification : '+b.justification);
 if(b.avis_finance)el('p',card,'Finance : '+b.avis_finance);
 if(b.decision_direction)el('p',card,'Direction : '+b.decision_direction);
 if(b.date_limite)el('p',card,'Date limite de réception : '+new Date(b.date_limite+'T12:00:00').toLocaleDateString('fr-FR'));
 const hist=el('details',card);el('summary',hist,'Historique des décisions');
 for(const item of events.filter(x=>x.besoin_id===b.id).sort((a,c)=>new Date(a.cree_le)-new Date(c.cree_le))){
 el('p',hist,new Date(item.cree_le).toLocaleString('fr-FR')+' | '+item.statut_avant+' → '+item.statut_apres+(item.commentaire?' | '+item.commentaire:''))}
 const section=el('div',card);section.style.cssText='border-top:1px solid #e0e7f0;margin-top:12px;padding-top:10px';
 function transition(act,label,requireReason=false,deadline=false){
 action(section,label,async()=>{let reason=null,until=null;
 if(requireReason){reason=window.prompt('Avis ou décision motivée (au moins 8 caractères)');if(reason===null)return;if(reason.trim().length<8)throw Error('Veuillez justifier votre décision en au moins 8 caractères')}
 if(deadline){until=window.prompt('Date limite de candidature (AAAA-MM-JJ)');if(until===null)return;if(!/^\d{4}-\d{2}-\d{2}$/.test(until))throw Error('Format de date incorrect')}
 await call('erp_rh_traiter_besoin',{p_id:b.id,p_action:act,p_commentaire:reason,p_date_limite:until});await refresh('Étape enregistrée');},status)}
 if(rh&&b.statut==='Soumis')transition('etudier','Prendre en charge (RH)');
 if(rh&&b.statut==='Étude RH')transition('envoyer_finance','Transmettre à la Finance');
 if(finance&&b.statut==='Avis financier'){transition('avis_favorable','Avis budgétaire favorable',true);transition('avis_defavorable','Avis budgétaire défavorable',true)}
 if(direction&&b.statut==='Décision Direction'){transition('autoriser','Autoriser le recrutement',true);transition('refuser','Refuser la demande',true)}
 if(rh&&b.statut==='Recrutement autorisé')transition('publier','Ouvrir les candidatures',false,true);
 if(rh&&b.statut==='Candidatures ouvertes')transition('preselection','Confirmer la présélection RH');
 if(rh&&b.statut==='Présélection')transition('convoquer','Convoquer les candidats présélectionnés');
 const own=(b.departement_id===profile.departmentId&&/chef|responsable|directeur|superviseur|manager/i.test(profile.fonction||''))||direction;
 if(own&&b.statut==='Tests département')transition('transmettre_resultats','Transmettre les résultats des tests',true);
 if(rh&&b.statut==='Résultats transmis')transition('cloturer','Clôturer le recrutement');
 if(rh&&b.statut==='Candidatures ouvertes'){
 const cForm=el('form',section);cForm.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:10px 0';
 const nom=field(cForm,'Nom du candidat'),tel=field(cForm,'Téléphone'),mail=field(cForm,'E-mail');
 nom.required=true;mail.type='email';const add=el('button',cForm,'Ajouter une candidature');add.type='submit';
 cForm.onsubmit=async ev=>{ev.preventDefault();add.disabled=true;try{await call('erp_rh_ajouter_candidat',{p_besoin:b.id,p_nom:nom.value,p_telephone:tel.value,p_email:mail.value});await refresh('Candidature enregistrée')}catch(e){status.textContent=e.message}finally{add.disabled=false}};
 }
 const cs=candidates.filter(x=>x.besoin_id===b.id);
 if(!cs.length){if(['Candidatures ouvertes','Présélection','Tests département','Résultats transmis'].includes(b.statut))el('p',section,'Aucun candidat encore enregistré.');continue}
 const details=el('details',section);details.open=['Candidatures ouvertes','Présélection','Tests département','Résultats transmis'].includes(b.statut);
 el('summary',details,'Candidatures et évaluations ('+cs.length+')');
 for(const c of cs){const row=el('div',details);row.style.cssText='padding:9px;border-bottom:1px solid #e4e9f1';
 el('strong',row,c.nom_complet+' — '+c.statut);
 if(c.note_test!==null)el('p',row,'Note : '+fmt(c.note_test)+'/100 · '+(c.appreciation||''));
 const candidateAction=(stat,label,needsTest=false)=>action(row,label,async()=>{
 let mark=null,app=null;if(needsTest){mark=window.prompt('Note du candidat sur 100');if(mark===null)return;app=window.prompt('Appréciation du responsable (minimum 8 caractères)');if(app===null)return;if(app.trim().length<8)throw Error('Appréciation trop courte')}
 await call('erp_rh_evaluer_candidat',{p_id:c.id,p_statut:stat,p_note:mark===null?null:Number(mark),p_appreciation:app});await refresh('Évaluation enregistrée')},status);
 if(rh&&b.statut==='Candidatures ouvertes'&&c.statut==='Reçue'){candidateAction('Présélectionnée','Présélectionner');candidateAction('Non retenue','Écarter')}
 if(own&&b.statut==='Tests département'&&c.statut==='Convoquée')candidateAction('Testé','Enregistrer la note du test',true);
 if(rh&&b.statut==='Résultats transmis'&&c.statut==='Testé'){candidateAction('Retenue','Retenir le candidat');candidateAction('Non retenue','Non retenu')}
 }
 }
 }
 search.oninput=render;filter.onchange=render;await refresh();
};
})();