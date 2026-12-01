(function(){'use strict';
window.erpNettoyage=function(panel,client,profile){
 const host=document.createElement('section');panel.append(host);
 const title=document.createElement('h3');title.textContent='Gestion des données et des essais';host.append(title);
 const note=document.createElement('p');note.textContent='Vous pouvez retirer individuellement les données d’essai. Les factures déjà comptabilisées, les marchandises livrées et les stocks incohérents sont protégés. Aucune suppression automatique de toutes les données.';host.append(note);
 const info=document.createElement('p');info.setAttribute('role','status');host.append(info);
 const filter=document.createElement('input');filter.placeholder='Rechercher un client, numéro, produit ou référence';filter.type='search';host.append(filter);
 const list=document.createElement('div');host.append(list);
 const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Actualiser';host.append(refresh);
 const allowed=profile?.roles?.some(r=>r==='DG'||r==='ADMIN');
 if(!allowed){info.textContent='Réservé à la Direction générale et à l’administration ERP.';return}
 let rows=[];
 const txt=(p,str,tag='p')=>{const n=document.createElement(tag);n.textContent=str;p.append(n);return n};
 const row=(kind,id,label,detail,action)=>{rows.push({kind,id,label,detail,action})};
 async function read(table){const r=await client.from(table).select('*').limit(500);if(r.error)throw Error(table+': '+r.error.message);return r.data||[]}
 async function load(){
  info.textContent='Chargement des dossiers…';list.replaceChildren();rows=[];
  try{
   const [invoices,orders,transfers,productions,products,partners,history]=await Promise.all([
    read('erp_factures'),read('erp_circuit_commandes'),read('erp_circuit_transferts'),
    read('erp_circuit_productions'),read('erp_circuit_produits'),read('erp_circuit_partenaires'),
    read('erp_nettoyage_historique')
   ]);
   for(const f of invoices){
    const paid=orders.find(o=>o.facture_id===f.id);
    const hint=paid?.statut==='Livrée'?'Livrée — régularisation obligatoire':'À vérifier : réservé aux essais et aux brouillons comptables';
    row('Facture',f.id,f.numero+' — '+f.client,(f.total||0)+' '+f.devise+' — '+f.statut+' — '+hint,()=>client.rpc('erp_essai_supprimer_facture',{p_id:f.id}));
   }
   for(const c of orders.filter(x=>x.statut==='Préparée'))row('Commande',c.id,c.numero+' — '+c.client,c.statut,()=>client.rpc('erp_circuit_supprimer',{p_type:'commande',p_id:c.id}));
   for(const t of transfers)row('Transfert',t.id,t.reference,t.de_lieu+' → '+t.vers_lieu+' · '+t.quantite+' · '+t.statut,()=>client.rpc('erp_circuit_supprimer',{p_type:'transfert',p_id:t.id}));
   for(const p of productions)row('Production',p.id,products.find(x=>x.id===p.produit_id)?.designation||p.produit_id,(p.quantite-p.pertes)+' unités nettes',()=>client.rpc('erp_circuit_supprimer',{p_type:'production',p_id:p.id}));
   for(const p of products.filter(x=>x.actif))row('Produit',p.id,p.code+' — '+p.designation,p.unite,()=>client.rpc('erp_circuit_supprimer',{p_type:'produit',p_id:p.id}));
   for(const p of partners.filter(x=>!x.archive_le))row('Partenaire',p.id,p.nom,p.type_partenaire,()=>client.rpc('erp_circuit_supprimer',{p_type:'partenaire',p_id:p.id}));
   function paint(){
    list.replaceChildren();const term=filter.value.trim().toLocaleLowerCase('fr');
    let count=0;for(const x of rows){if(term&&!(''+x.kind+' '+x.label+' '+x.detail).toLocaleLowerCase('fr').includes(term))continue;
     count++;const card=document.createElement('div');card.style.cssText='padding:12px;margin:8px 0;border:1px solid #dae3ee;border-radius:8px';list.append(card);
     txt(card,x.kind+' — '+x.label,'strong');txt(card,x.detail);
     const b=document.createElement('button');b.type='button';b.textContent='Supprimer cet essai';b.style.cssText='border-color:#ab4242;color:#9c1e1e';card.append(b);
     b.onclick=async()=>{b.disabled=true;info.textContent='Traitement de '+x.label+'…';try{const res=await x.action();if(res.error)throw res.error;info.textContent=typeof res.data==='string'?res.data:'Élément traité. Historique conservé.';await load()}catch(err){info.textContent=err.message;b.disabled=false}};
    }
    if(!count)txt(list,'Aucun élément correspondant.');
   }
   filter.oninput=paint;paint();
   txt(list,'Nettoyages précédents : '+history.length+' opération(s) conservée(s) dans le journal.');
   info.textContent='Dossiers disponibles : '+rows.length+'. Les suppressions sont unitaires et immédiatement appliquées.';
  }catch(e){info.textContent='Impossible de charger les données : '+e.message}
 }
 refresh.onclick=load;load();
};
})();