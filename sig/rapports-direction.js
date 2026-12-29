(function(){'use strict';
function n(tag,parent,text,cls){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);parent.append(e);return e}
const fmt=v=>Number(v||0).toLocaleString('fr-FR');
const date=v=>new Date(v).toLocaleDateString('fr-FR');
const normal=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function isOverdue(r){if(!r.echeance||r.statut==='Clôturé')return false;return r.echeance<new Date().toLocaleDateString('en-CA')}
window.sigDepartmentDetail=async function(container,dept,records,client){
 if(!container||!dept||!container.isConnected)return;
 const title=n('div',container,null,'sig-dept-title');n('h2',title,'Vue départementale — '+dept);
 n('p',title,'Synthèse du service, dossiers, échéances et informations ERP disponibles.','sig-muted');
 const local=records.filter(r=>r.service===dept),closed=local.filter(r=>r.statut==='Clôturé').length,late=local.filter(isOverdue).length;
 const grid=n('div',container,null,'sig-dept-summary');
 for(const [label,value] of [['Dossiers SIG',local.length],['En cours',local.filter(r=>r.statut==='En cours').length],['Clôturés',closed],['En retard',late]]){const box=n('div',grid,null,'sig-dept-stat');n('span',box,label);n('strong',box,fmt(value))}
 const cols=n('div',container,null,'sig-dept-columns');
 const current=n('article',cols,null,'sig-pane');n('h3',current,'Dossiers et activités du département');
 if(!local.length)n('p',current,'Aucun dossier enregistré dans le registre SIG pour ce département. Les autres registres ERP sont vérifiés séparément.','sig-empty');
 for(const r of [...local].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,7)){const line=n('div',current,null,'sig-dept-row');n('strong',line,r.titre||'Dossier');n('small',line,(r.statut||'Sans statut')+(r.echeance?' · Échéance : '+r.echeance:''))}
 const erp=n('article',cols,null,'sig-pane');n('h3',erp,'Données des services ERP');const state=n('p',erp,'Vérification des données ERP…','sig-muted');
 if(!client){state.textContent='Connexion ERP indisponible.';return}
 try{const result=await client.rpc('sig_erp_synthese');if(!container.isConnected)return;
 if(result.error)throw Error(result.error.message);
 const part=(result.data||[]).filter(x=>normal(SemadOrg.unit(x.departement))===normal(dept)||normal(SemadOrg.unit(x.service))===normal(dept));
 state.textContent=part.length?'Registres ERP associés au département :':'Aucun dossier ERP trouvé pour ce département dans le registre de synchronisation.';
 for(const e of part.slice(0,14))n('p',erp,(e.service||e.departement||'Service')+' · '+(e.statut||'Sans statut')+' : '+fmt(e.total),'sig-dept-row');
 }catch(e){state.textContent='Indicateurs ERP indisponibles : '+e.message}
};
function buildReport(records,dept,kind){
 const now=new Date(),data=records.filter(r=>!dept||r.service===dept),total=data.length;
 const start=new Date(now.getFullYear(),now.getMonth(),1);
 const end=new Date(now.getFullYear(),now.getMonth()+1,1);
 const subset=kind==='monthly'?data.filter(r=>r.created_at&&new Date(r.created_at)>=start&&new Date(r.created_at)<end):data;
 const overdue=r=>r.statut!=='Clôturé'&&r.echeance&&r.echeance<now.toLocaleDateString('en-CA');
 const report=document.createElement('div');report.id='sigPrintReport';report.className='sig-print-report';
 const header=n('header',report,null,'sig-print-header');
 const logo=n('img',header);logo.src='../logo-semad.png';logo.alt='SEMAD SARL';
 const identity=n('div',header);n('strong',identity,'SEMAD SARL');n('p',identity,'Système d’Information de Gestion — SIG-SEMAD');n('p',identity,'Rapport institutionnel de pilotage');
 n('h1',report,kind==='monthly'?'Rapport mensuel de gestion':'Rapport stratégique de gestion');
 n('p',report,'Périmètre : '+(dept||'Toutes les unités')+'  |  Période : '+(kind==='monthly'?now.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):'Situation au '+date(now)),'sig-print-meta');
 n('p',report,'Émis le '+now.toLocaleString('fr-FR')+' · Données : registre SIG-SEMAD. Les données ERP non intégrées au registre SIG ne sont pas incluses.','sig-print-meta');
 const stats=n('div',report,null,'sig-print-stats');
 for(const [label,count] of [['Dossiers de la période',subset.length],['Ouverts',subset.filter(x=>x.statut==='Ouvert').length],['En cours',subset.filter(x=>x.statut==='En cours').length],['Clôturés',subset.filter(x=>x.statut==='Clôturé').length],['En retard',subset.filter(overdue).length]]){
 const box=n('div',stats);n('span',box,label);n('strong',box,fmt(count))}
 n('h2',report,'Situation par département');
 const t=n('table',report);const th=n('tr',n('thead',t));for(const label of ['Département','Dossiers','Ouverts','En cours','Clôturés','Retards'])n('th',th,label);
 const body=n('tbody',t);const depts=dept?[dept]:[...new Set(data.map(r=>r.service).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
 for(const name of depts){const group=subset.filter(r=>r.service===name);const tr=n('tr',body);
 for(const val of [name,group.length,group.filter(r=>r.statut==='Ouvert').length,group.filter(r=>r.statut==='En cours').length,group.filter(r=>r.statut==='Clôturé').length,group.filter(overdue).length])n('td',tr,val)}
 if(!depts.length){const row=n('tr',body);const cell=n('td',row,'Aucun dossier enregistré sur cette période.');cell.colSpan=6}
 n('h2',report,'Alertes et échéances');
 const risk=subset.filter(overdue).sort((a,b)=>String(a.echeance).localeCompare(String(b.echeance))).slice(0,12);
 if(!risk.length)n('p',report,'Aucune échéance dépassée parmi les dossiers enregistrés.');
 else for(const r of risk)n('p',report,(r.echeance||'—')+' · '+(r.service||'Service')+' · '+(r.titre||'Dossier'),'sig-print-entry');
 n('h2',report,'Dernières activités enregistrées');
 const recent=[...subset].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,10);
 if(!recent.length)n('p',report,'Aucune activité enregistrée pour la période.');
 else for(const r of recent)n('p',report,(r.created_at?date(r.created_at):'—')+' · '+(r.service||'Service')+' · '+(r.titre||'Dossier')+' — '+(r.statut||'Sans statut'),'sig-print-entry');
 n('p',report,'Document généré à partir des données disponibles dans SIG-SEMAD. Les chiffres ne constituent pas des états financiers certifiés.','sig-print-legal');
 return report
}
window.sigExportReport=function(kind,records,dept){
 document.getElementById('sigPrintReport')?.remove();
 const report=buildReport(records,dept,kind);
 document.body.appendChild(report);
 const original=document.title;document.title='SEMAD SARL — '+(kind==='monthly'?'Rapport mensuel':'Rapport stratégique');
 try{window.print()}finally{document.title=original}
};
})();