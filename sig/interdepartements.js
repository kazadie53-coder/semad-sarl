(function(){'use strict';let version=0;window.loadSigFlux=async function(){const ticket=++version;
 const status=document.getElementById('fluxStatus'),out=document.getElementById('fluxSummary');if(!status||!out)return;
 const client=window.sigCircuitClient?.();if(!client){status.textContent='Connexion SIG indisponible';return}
 status.textContent='Actualisation des circuits ERP…';out.replaceChildren();
 try{
 const [depts,rows,events]=await Promise.all([
 SemadOrg.read(client,'erp_departements','id,nom'),
 SemadOrg.read(client,'erp_interdepartement_dossiers','id,reference,titre,statut,priorite,departement_courant,echeance,modifie_le'),
 SemadOrg.read(client,'erp_interdepartement_etapes','id')]);
 if(ticket!==version)return;
 rows.sort((a,b)=>b.modifie_le.localeCompare(a.modifie_le));
 const label=id=>SemadOrg.unit(depts.find(x=>x.id===id)?.nom)||'Unité non renseignée';
 const metric=document.createElement('div');metric.className='metrics';out.append(metric);
 function tile(name,value){const x=document.createElement('div');const title=document.createElement('small');title.textContent=name;const num=document.createElement('h2');num.textContent=String(value);x.append(title,num);metric.append(x)}
 tile('Dossiers enregistrés',rows.length);
 tile('À prendre en charge',rows.filter(x=>x.statut==='Transmis').length);
 tile('En cours',rows.filter(x=>x.statut==='En cours').length);
 tile('Terminés',rows.filter(x=>x.statut==='Terminé').length);
 tile('Rejetés',rows.filter(x=>x.statut==='Rejeté').length);
 tile('En retard',rows.filter(SemadOrg.late).length);
 const open=rows.filter(x=>['Transmis','En cours'].includes(x.statut));
 tile('Urgents ou critiques ouverts',open.filter(x=>x.priorite!=='Normale').length);
 const h=document.createElement('h3');h.textContent='Dossiers ouverts par responsable';out.append(h);
 for(const name of new Set(open.map(x=>label(x.departement_courant)))){
 const group=open.filter(x=>label(x.departement_courant)===name);
 const p=document.createElement('p');p.textContent=name+' · '+group.length+' ouverts dont '+group.filter(SemadOrg.late).length+' en retard';out.append(p)}
 const hist=document.createElement('h3');hist.textContent='Derniers dossiers modifiés · 25 maximum';out.append(hist);
 for(const x of rows.slice(0,25)){const p=document.createElement('p');p.textContent=x.reference+' | '+x.priorite+' | '+x.titre+' | '+label(x.departement_courant)+' | '+x.statut+(x.echeance?' | Échéance : '+x.echeance:'');out.append(p)}
 if(!rows.length){const p=document.createElement('p');p.textContent='Aucun dossier interservices enregistré.';out.append(p)}
 const note=document.createElement('p');note.textContent='Les chiffres concernent exclusivement les nouveaux dossiers interservices. Ils ne remplacent pas les registres métier existants.';out.append(note);
 status.textContent='Données ERP : '+rows.length+' dossier(s), '+events.length+' événement(s) chargé(s).';
 }catch(e){if(ticket===version)status.textContent='Synchronisation indisponible · '+SemadOrg.message(e)}
}})();