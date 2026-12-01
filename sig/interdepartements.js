(function(){'use strict';window.loadSigFlux=async function(){
 const status=document.getElementById('fluxStatus'),out=document.getElementById('fluxSummary');if(!status||!out)return;
 const client=window.sigCircuitClient?.();if(!client){status.textContent='Connexion SIG indisponible';return}
 status.textContent='Actualisation des circuits ERP…';out.replaceChildren();
 try{const [dr,rr,er]=await Promise.all([
 client.from('erp_departements').select('id,nom').limit(100),
 client.from('erp_interdepartement_dossiers').select('*').order('cree_le',{ascending:false}).limit(500),
 client.from('erp_interdepartement_etapes').select('dossier_id,action,cree_le').limit(1000)
 ]);for(const r of [dr,rr,er])if(r.error)throw Error(r.error.message);
 const depts=dr.data||[],rows=rr.data||[],events=er.data||[];
 const label=id=>depts.find(x=>x.id===id)?.nom||'Service';
 const metric=document.createElement('div');metric.className='metrics';out.append(metric);
 function tile(name,value){const x=document.createElement('div');const title=document.createElement('small');title.textContent=name;const num=document.createElement('h2');num.textContent=String(value);x.append(title,num);metric.append(x)}
 tile('Dossiers enregistrés',rows.length);
 tile('À prendre en charge',rows.filter(x=>x.statut==='Transmis').length);
 tile('En cours',rows.filter(x=>x.statut==='En cours').length);
 tile('Terminés',rows.filter(x=>x.statut==='Terminé').length);
 tile('Rejetés',rows.filter(x=>x.statut==='Rejeté').length);
 tile('En retard',rows.filter(x=>x.echeance&&x.echeance<new Date().toISOString().slice(0,10)&&!['Terminé','Rejeté'].includes(x.statut)).length);
 const h=document.createElement('h3');h.textContent='Dossiers par département actuellement responsable';out.append(h);
 const names=[...new Set(rows.map(x=>x.departement_courant))];for(const id of names){const p=document.createElement('p');p.textContent=label(id)+' : '+rows.filter(x=>x.departement_courant===id&&!['Terminé','Rejeté'].includes(x.statut)).length+' dossier(s) en attente ou en cours';out.append(p)}
 const hist=document.createElement('h3');hist.textContent='Dernières transmissions';out.append(hist);
 for(const x of rows.slice(0,25)){const p=document.createElement('p');p.textContent=x.reference+' | '+x.titre+' | '+label(x.departement_courant)+' | '+x.statut+(x.echeance?' | Échéance : '+x.echeance:'');out.append(p)}
 if(!rows.length){const p=document.createElement('p');p.textContent='Aucun dossier interservices enregistré.';out.append(p)}
 const note=document.createElement('p');note.textContent='Les chiffres concernent exclusivement les nouveaux dossiers interservices. Ils ne remplacent pas les registres métier existants.';out.append(note);
 status.textContent='Données ERP : '+rows.length+' dossier(s), '+events.length+' événement(s) chargé(s).';
 }catch(e){status.textContent='Synchronisation indisponible : '+e.message}
}})();