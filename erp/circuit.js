(function(){
'use strict';
const configs={
 'Tableau de bord opérationnel':{type:'dashboard'},
 'Catalogue produits':{type:'catalogue',title:'Catalogue central des produits'},
 'Production avicole':{type:'production',sector:'Avicole'},
 'Production végétale':{type:'production',sector:'Végétal'},
 'Stocks':{type:'stocks'},
 'Transferts de stock':{type:'transferts'},
 'Ventes':{type:'ventes'},
 'Commandes clients':{type:'ventes'},
 'Encaissement commandes':{type:'encaissement'},
 'Partenariats':{type:'partenaires'},
 'Livraisons':{type:'livraisons'},
 'Coûts et marges':{type:'marges'}
};
const el=(tag,parent,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;parent.append(n);return n};
function field(form,title,kind,opts){const l=el('label',form,title);const n=el(opts?'select':'input',l);if(opts)for(const [v,t] of opts)n.add(new Option(t,v));else n.type=kind||'text';if(kind==='number'){n.step='0.01';n.min='0.01'}n.required=true;return n}
function btn(p,label,fn){const b=el('button',p,label);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){const m=p.closest('section')?.querySelector('.circuit-status');if(m)m.textContent=e.message;else alert(e.message)}finally{b.disabled=false}};return b}
const num=x=>Number(x||0).toLocaleString('fr-FR',{maximumFractionDigits:2});
function printDoc(title,reference,infos,items){
const w=window.open('','_blank');if(!w)throw Error('Autorisez les fenêtres pop-up pour l’aperçu');
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const logo=new URL('../logo-semad.png',location.href).href;
const rows=items.map((x,i)=>'<tr><td>'+String(i+1)+'</td><td>'+safe(x.description)+'</td><td>'+safe(x.quantite)+'</td></tr>').join('');
const meta=infos.map(x=>'<p><strong>'+safe(x[0])+' : </strong>'+safe(x[1])+'</p>').join('');
w.document.open();w.document.write('<!doctype html><html lang="fr"><meta charset="utf-8"><title>'+safe(title)+'</title><style>body{font:14px Arial;margin:45px;color:#102b4b}header{display:flex;align-items:center;border-bottom:3px solid #c5a45e;padding-bottom:18px;gap:15px}header img{width:78px}table{width:100%;border-collapse:collapse;margin:20px 0}td,th{border:1px solid #b6c0cd;padding:10px;text-align:left}th{background:#102b4b;color:white}button{padding:12px 20px;background:#102b4b;color:white;border:0;cursor:pointer}@media print{button{display:none}}</style><button onclick="window.print()">Imprimer</button><header><img src="'+logo+'"><div><h2>SEMAD SARL</h2><p>SAINT ÉTIENNE MWAMBA DÉVELOPPEMENT — RDC</p></div></header><h1>'+safe(title)+'</h1><p><strong>Référence : '+safe(reference)+'</strong></p>'+meta+'<table><thead><tr><th>N°</th><th>Désignation</th><th>Quantité</th></tr></thead><tbody>'+rows+'</tbody></table><p>Établi par le service concerné — contrôle et signature</p></html>');w.document.close()
}

window.circuitModule=function(module,panel){
 const c=configs[module];if(!c)return false;
 const root=el('section',panel);root.className='circuit-module';
 const stat=el('p',root,'Chargement…');stat.className='circuit-status';
 const content=el('div',root);
 (async()=>{const client=window.getCircuitClient?.();if(!client)throw Error('Connexion ERP indisponible');
 async function rpc(name,args){const {data,error}=await client.rpc(name,args);if(error)throw error;stat.textContent='Opération enregistrée';await draw();return data}
 async function read(table,cols='*'){const all=[];const pageSize=500;for(let offset=0;offset<5000;offset+=pageSize){const {data,error}=await client.from(table).select(cols).range(offset,offset+pageSize-1);if(error)throw error;const rows=data||[];all.push(...rows);if(rows.length<pageSize)return all}throw Error('Trop de données pour afficher un total fiable dans '+table+'. Utilisez un rapport paginé.');}
 function line(p,text){return el('p',p,text)}
 function form(p){const f=el('form',p);f.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px';return f}
 function submit(f,label,cb){const b=el('button',f,label);b.className='primary';f.onsubmit=async ev=>{ev.preventDefault();b.disabled=true;stat.textContent='Enregistrement…';try{await cb()}catch(err){stat.textContent=err.message}finally{b.disabled=false}}}
 function selection(f,label,rows,labeler){return field(f,label,'select',rows.map(r=>[r.id,labeler(r)]))}
 async function draw(){content.replaceChildren();const products=c.type==='partenaires'?[]:await read('erp_circuit_produits');const pOpts=products.filter(p=>p.actif);const productName=id=>products.find(x=>x.id===id)?.designation||id;
 if(c.type==='dashboard'){
 const [stocks,productions,transfers,orders,lines]=await Promise.all([
 read('erp_circuit_stocks'),read('erp_circuit_productions'),read('erp_circuit_transferts'),read('erp_circuit_commandes'),read('erp_circuit_lignes')
 ]);
 const sum=(arr,key)=>arr.reduce((a,r)=>a+Number(r[key]||0),0);
 const cards=el('div',content);cards.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:12px;margin:16px 0';
 function metric(title,value,caption){const box=el('section',cards);box.style.cssText='background:#f1f5fa;border:1px solid #d8e4ef;padding:16px;border-radius:12px';const h=el('p',box,title);h.style.margin='0 0 6px';const n=el('strong',box,String(value));n.style.cssText='font-size:24px;color:#102b4b';const c=el('p',box,caption);c.style.cssText='color:#61758c;font-size:12px;margin:8px 0 0'}
 metric('Articles actifs',pOpts.length,'Catalogue central');
 metric('Production enregistrée',productions.length,'Opérations de production');
 metric('Transferts en attente',transfers.filter(x=>x.statut==='En attente').length,'Réception à effectuer');
 metric('Commandes à encaisser',orders.filter(x=>x.statut==='Préparée').length,'Commerce → Caisse');
 metric('Payées à livrer',orders.filter(x=>x.statut==='Payée').length,'Paiement enregistré');
 metric('Commandes livrées',orders.filter(x=>x.statut==='Livrée').length,'Marchandise remise');
 el('h3',content,'Situation des stocks disponibles');
 const tbl=el('table',content);const hd=el('tr',tbl);
 for(const h of ['Produit','Production','Magasin central','Point de vente','Réservé','Disponible vente'])el('th',hd,h);
 const active=orders.filter(o=>o.statut==='Préparée'||o.statut==='Payée');
 for(const prod of pOpts){const val=lieu=>Number(stocks.find(x=>x.produit_id===prod.id&&x.lieu===lieu)?.quantite||0);
 const reserved=sum(lines.filter(x=>x.produit_id===prod.id&&active.some(o=>o.id===x.commande_id)),'quantite');
 const tr=el('tr',tbl);for(const value of [prod.designation,num(val('PRODUCTION')),num(val('CENTRAL')),num(val('VENTE')),num(reserved),num(val('VENTE')-reserved)])el('td',tr,value);
 if(val('PRODUCTION')+val('CENTRAL')+val('VENTE')<=Number(prod.seuil))tr.style.background='#fff1da';
 }
 if(!pOpts.length)line(content,'Aucun article actif. Commencez par enregistrer un produit dans le catalogue.');
 el('h3',content,'Encaissements issus des commandes intégrées');
 for(const dev of ['CDF','USD']){const paid=orders.filter(x=>x.devise===dev&&['Payée','Livrée'].includes(x.statut));const total=sum(paid,'total');line(content,dev+' — '+num(total)+' encaissé sur '+paid.length+' commande(s)');}
 line(content,'Ces indicateurs sont calculés uniquement sur la nouvelle chaîne commerciale. Ils ne représentent pas le solde comptable global de SEMAD SARL.');
 const quick=el('div',content);quick.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:18px';
 for(const [name,mod] of [['Catalogue des produits','Catalogue produits'],['Suivi des stocks','Stocks'],['Transferts','Transferts de stock'],['Commandes clients','Commandes clients'],['Encaissement','Encaissement commandes'],['Livraisons','Livraisons']]){
 const b=btn(quick,name,()=>window.erpOpenModule?.(mod));b.style.cssText='padding:10px;border:1px solid #bdcde0;border-radius:7px';}
 }
 if(c.type==='catalogue'){
 const f=form(content);const code=field(f,'Code article'),name=field(f,'Désignation'),unit=field(f,'Unité'),pack=field(f,'Conditionnement'),price=field(f,'Prix de vente','number'),dev=field(f,'Devise','select',[['CDF','CDF'],['USD','USD']]),cost=field(f,'Coût unitaire indicatif','number'),threshold=field(f,'Seuil d’alerte','number');cost.min='0';threshold.min='0';cost.value='0';threshold.value='0';pack.required=false;
 submit(f,'Enregistrer le produit',()=>rpc('erp_circuit_ajouter_produit',{p_code:code.value,p_nom:name.value,p_unite:unit.value,p_conditionnement:pack.value,p_prix:Number(price.value),p_devise:dev.value,p_cout:Number(cost.value),p_seuil:Number(threshold.value)}));
 const h=el('h3',content,'Produits enregistrés');for(const p of products){const box=el('div',content);box.style.cssText='border-bottom:1px solid #dde6f2;padding:8px';line(box,p.code+' — '+p.designation+' ('+p.unite+') — '+num(p.prix)+' '+p.devise+' — coût indicatif '+num(p.cout_unitaire)+(p.actif?'':' — Archivé'));if(p.actif)btn(box,'Supprimer / Archiver',()=>rpc('erp_circuit_supprimer',{p_type:'produit',p_id:p.id}))}}
 if(c.type==='production'){
 const f=form(content);const p=selection(f,'Produit',pOpts,x=>x.code+' — '+x.designation),qty=field(f,'Quantité produite','number'),loss=field(f,'Pertes / rebuts','number');loss.min='0';loss.value='0';submit(f,'Enregistrer la production',()=>rpc('erp_circuit_produire',{p_produit:p.value,p_secteur:c.sector,p_quantite:Number(qty.value),p_pertes:Number(loss.value)}));
 const prod=await read('erp_circuit_productions');for(const x of prod.filter(x=>x.secteur===c.sector).reverse().slice(0,30)){const box=el('div',content);box.style.cssText='border-bottom:1px solid #dde6f2;padding:8px';line(box,x.date_production+' — '+productName(x.produit_id)+' : '+num(x.quantite)+' produites, '+num(x.pertes)+' pertes');btn(box,'Supprimer cet essai',()=>rpc('erp_circuit_supprimer',{p_type:'production',p_id:x.id}))}}
 if(c.type==='stocks'){
 const stock=await read('erp_circuit_stocks');
 const head=el('h3',content,'Stocks par emplacement');
 const table=el('table',content);const tr=el('tr',table);for(const h of ['Article','Production','Central','Vente','Total','Seuil'])el('th',tr,h);
 for(const p of products){const row=el('tr',table),q=place=>Number(stock.find(x=>x.produit_id===p.id&&x.lieu===place)?.quantite||0),total=q('PRODUCTION')+q('CENTRAL')+q('VENTE');for(const value of [p.designation,num(q('PRODUCTION')),num(q('CENTRAL')),num(q('VENTE')),num(total),total<=Number(p.seuil)?'⚠ '+num(p.seuil):num(p.seuil)])el('td',row,value)}
 line(content,'Stock physique par lieu. Les commandes non livrées réservent une partie du stock commercial.');
 const moves=await read('erp_circuit_mouvements');el('h3',content,'Journal des mouvements');for(const m of moves.slice().reverse().slice(0,60))line(content,new Date(m.created_at).toLocaleString('fr-FR')+' — '+m.nature+' — '+productName(m.produit_id)+' — '+num(m.quantite)+' — '+(m.origine||'-')+' → '+(m.destination||'-'));}
 if(c.type==='transferts'){
 const f=form(content);const p=selection(f,'Produit',pOpts,x=>x.designation),route=field(f,'Transfert','select',[['PRODUCTION,CENTRAL','Production → Magasin central'],['CENTRAL,VENTE','Magasin central → Vente']]),q=field(f,'Quantité à transférer','number');
 submit(f,'Demander un transfert',()=>rpc('erp_circuit_demander_transfert',{p_produit:p.value,p_de:route.value.split(',')[0],p_vers:route.value.split(',')[1],p_quantite:Number(q.value)}));
 const transfers=await read('erp_circuit_transferts');el('h3',content,'Transferts et réceptions');for(const t of transfers.slice().reverse().slice(0,60)){const row=el('div',content);row.style.cssText='padding:8px;border-bottom:1px solid #ddd';line(row,t.reference+' — '+productName(t.produit_id)+' — '+num(t.quantite)+' — '+t.de_lieu+' → '+t.vers_lieu+' — '+t.statut);btn(row,'Bon de transfert / Imprimer',()=>printDoc('BON DE TRANSFERT',t.reference,[['Origine',t.de_lieu],['Destination',t.vers_lieu],['Statut',t.statut]], [{description:productName(t.produit_id),quantite:num(t.quantite)}]));if(t.statut==='En attente')btn(row,'Confirmer réception réelle',()=>rpc('erp_circuit_receptionner',{p_id:t.id}));btn(row,'Supprimer le transfert',()=>rpc('erp_circuit_supprimer',{p_type:'transfert',p_id:t.id}))}}
 if(c.type==='partenaires'){
 const f=form(content),name=field(f,'Partenaire'),type=field(f,'Catégorie'),contact=field(f,'Contact'),phone=field(f,'Téléphone');contact.required=false;phone.required=false;submit(f,'Enregistrer le partenaire',()=>rpc('erp_circuit_ajouter_partenaire',{p_nom:name.value,p_type:type.value,p_contact:contact.value,p_telephone:phone.value}));
 for(const p of (await read('erp_circuit_partenaires')).filter(x=>!x.archive_le)){const row=el('div',content);line(row,p.nom+' — '+p.type_partenaire+' — '+(p.contact||''));btn(row,'Supprimer / Archiver',()=>rpc('erp_circuit_supprimer',{p_type:'partenaire',p_id:p.id}))}}
 if(c.type==='ventes'||c.type==='livraisons'||c.type==='encaissement'){
 const orders=await read('erp_circuit_commandes'),items=await read('erp_circuit_lignes');const partners=c.type==='ventes'?await read('erp_circuit_partenaires'):[];
 if(c.type==='ventes')line(content,'Le commercial prépare la commande et réserve les articles. Le paiement s’enregistre ensuite dans Finance → Encaissement commandes.');
 if(c.type==='ventes'){
 const f=form(content),clientName=field(f,'Client'),civ=field(f,'Civilité','select',[['Monsieur','Monsieur'],['Madame','Madame'],['Entreprise','Entreprise']]),addr=field(f,'Adresse'),phone=field(f,'Téléphone'),partner=field(f,'Partenaire','select',[['','Sans partenaire'],...partners.map(p=>[p.id,p.nom])]);addr.required=false;phone.required=false;partner.required=false;
 const lines=el('div',f);lines.style.gridColumn='1/-1';
 const add=()=>{if(lines.children.length>=10)return;const frow=el('div',lines);frow.style.cssText='display:grid;grid-template-columns:minmax(160px,2fr) minmax(95px,1fr) auto;gap:10px;align-items:end';const prod=selection(frow,'Produit',pOpts,x=>x.designation+' — '+num(x.prix)+' '+x.devise),qty=field(frow,'Quantité','number');btn(frow,'Retirer',()=>{if(lines.children.length>1)frow.remove()});frow._product=prod;frow._quantity=qty};add();
 const addButton=btn(f,'+ Ajouter un produit',add);addButton.style.gridColumn='1/-1';
 submit(f,'Enregistrer la commande',()=>rpc('erp_circuit_commander',{p_client:clientName.value,p_civilite:civ.value,p_adresse:addr.value,p_telephone:phone.value,p_partenaire:partner.value||null,p_lignes:Array.from(lines.children).map(row=>({produit_id:row._product.value,quantite:Number(row._quantity.value)}))}));
 }
 el('h3',content,c.type==='livraisons'?'Bons de livraison':c.type==='encaissement'?'Commandes à encaisser':'Commandes commerciales');
 for(const o of orders.filter(o=>c.type!=='encaissement'||o.statut==='Préparée').slice().reverse().slice(0,80)){const row=el('article',content);el('strong',row,o.numero+' — '+o.client+' — '+num(o.total)+' '+o.devise+' — '+o.statut);for(const l of items.filter(x=>x.commande_id===o.id))line(row,productName(l.produit_id)+' × '+num(l.quantite));
 btn(row,'Bon de commande / Imprimer',()=>printDoc('BON DE COMMANDE',o.numero,[['Client',o.client],['Statut',o.statut]],items.filter(x=>x.commande_id===o.id).map(x=>({description:productName(x.produit_id),quantite:num(x.quantite)}))));if(o.statut==='Livrée')btn(row,'Bon de livraison / Imprimer',()=>printDoc('BON DE LIVRAISON',o.numero,[['Client',o.client],['Date de livraison',new Date(o.livree_le).toLocaleDateString('fr-FR')]],items.filter(x=>x.commande_id===o.id).map(x=>({description:productName(x.produit_id),quantite:num(x.quantite)}))));if(o.statut==='Préparée'&&c.type==='encaissement'){const modes=field(row,'Paiement effectivement reçu','select',[['CA','Espèces / Caisse'],['BQ','Banque']]);btn(row,'Valider paiement et facture',()=>rpc('erp_circuit_facturer',{p_commande:o.id,p_mode:modes.value}))}
 if(o.statut==='Préparée'&&c.type==='ventes'){line(row,'Commande préparée — en attente de paiement à la caisse');btn(row,'Supprimer la commande',()=>rpc('erp_circuit_supprimer',{p_type:'commande',p_id:o.id}))}if(o.statut==='Payée'){line(row,'Paiement confirmé — marchandise à livrer');if(c.type==='livraisons')btn(row,'Confirmer la livraison',()=>rpc('erp_circuit_livrer',{p_commande:o.id}))}
 if(o.statut==='Livrée')line(row,'Livraison effectuée '+new Date(o.livree_le).toLocaleString('fr-FR'));
 }}
 if(c.type==='marges'){
 const orders=await read('erp_circuit_commandes'),lines=await read('erp_circuit_lignes');for(const d of ['CDF','USD']){const sold=orders.filter(o=>o.devise===d&&o.statut==='Livrée');const revenue=sold.reduce((a,o)=>a+Number(o.total),0);const cost=lines.filter(l=>sold.some(o=>o.id===l.commande_id)).reduce((a,l)=>a+Number(l.cout)*Number(l.quantite),0);el('h3',content,d+' — Ventes livrées : '+num(revenue));line(content,'Coût indicatif : '+num(cost)+' | Marge brute estimative : '+num(revenue-cost)+' '+d)}
 line(content,'Marge indicative fondée sur les coûts unitaires du catalogue au moment de la commande. Ne constitue pas un bénéfice comptable net.');}
 stat.textContent='Données synchronisées avec ERP-SEMAD';
 }await draw()})().catch(e=>{stat.textContent='Module indisponible : '+e.message});
 return true;
};
})();