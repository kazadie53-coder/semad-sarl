// Lecture seule. Unité de calcul : centième d'unité du catalogue.
(function () {
  'use strict';
  function units(value) {
    const n = Math.round(Number(value) * 100);
    if (value == null || !Number.isSafeInteger(n) || n < 0) throw Error('Quantité de stock à vérifier');
    return n;
  }
  function inventory(products, stocks, orders, lines) {
    const open = new Set(orders.filter(o => ['Préparée','Payée'].includes(o.statut)).map(o => o.id));
    const rows = new Map(products.map(p => [p.id, {p, PRODUCTION:0,CENTRAL:0,VENTE:0,held:0}]));
    for (const s of stocks) {
      const row = rows.get(s.produit_id);
      if (row && ['PRODUCTION','CENTRAL','VENTE'].includes(s.lieu)) row[s.lieu] = units(s.quantite);
    }
    for (const l of lines) {
      const row = rows.get(l.produit_id);
      if (row && open.has(l.commande_id)) row.held += units(l.quantite);
    }
    return [...rows.values()].map(r => {
      const total = r.PRODUCTION + r.CENTRAL + r.VENTE;
      const free = r.VENTE - r.held;
      const alerts = [];
      if (total <= units(r.p.seuil)) alerts.push('Seuil physique atteint');
      if (free < 0) alerts.push('Réservations supérieures au stock de vente');
      else if (!free) alerts.push('Indisponible à la vente');
      return {...r,total,free,alerts};
    }).sort((a,b) => a.p.designation.localeCompare(b.p.designation,'fr'));
  }
  function render(root, products, stocks, orders, lines) {
    const rows = inventory(products,stocks,orders,lines);
    const fmt = n => (n/100).toLocaleString('fr-FR',{maximumFractionDigits:2});
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    function add(parent,tag,value) {
      const e = document.createElement(tag);
      if (value !== undefined) e.textContent = value;
      parent.append(e);
      return e;
    }
    const panel = add(root,'div');
    panel.style.cssText='margin:16px 0;max-width:100%;min-width:0';
    add(panel,'h3','Stocks et disponibilités');
    add(panel,'p','Le seuil porte sur le stock physique des trois emplacements. Les commandes préparées ou payées réservent les quantités du point de vente jusqu’à leur livraison.');
    const controls = add(panel,'div');
    controls.style.cssText='display:flex;gap:10px;flex-wrap:wrap';
    const search = add(controls,'input');
    search.type='search';
    search.placeholder='Code ou désignation';
    search.setAttribute('aria-label','Rechercher un article');
    const select = add(controls,'select');
    select.setAttribute('aria-label','Filtrer les articles');
    for (const [key,name] of [['active','Articles actifs'],['alerts','Alertes des articles actifs'],['inactive','Articles inactifs']]) {
      add(select,'option',name).value=key;
    }
    for (const el of [search,select]) el.style.cssText='flex:1 1 190px;min-width:0;max-width:100%;padding:10px';
    const summary = add(panel,'p');
    summary.setAttribute('role','status');
    const scroller = add(panel,'div');
    scroller.style.cssText='overflow-x:auto;max-width:100%';
    scroller.tabIndex=0;
    const table = add(scroller,'table');
    table.style.cssText='width:100%;border-collapse:collapse;font-size:14px';
    const header = add(add(table,'thead'),'tr');
    for (const name of ['Article · unité','Production','Central','Vente','Total physique','Seuil','Réservé','Disponible vente','État']) {
      const th=add(header,'th',name);
      th.scope='col';
      th.style.cssText='text-align:left;padding:9px;white-space:nowrap';
    }
    const body=add(table,'tbody');
    function update() {
      body.replaceChildren();
      const q=norm(search.value.trim());
      const displayed=rows.filter(r => (select.value==='inactive' ? !r.p.actif : r.p.actif)
        && (select.value!=='alerts' || r.alerts.length)
        && norm(r.p.code+' '+r.p.designation).includes(q));
      summary.textContent=displayed.length ? 'Articles affichés · '+displayed.length+'   |   Avec alerte · '+displayed.filter(r=>r.alerts.length).length : 'Aucun article pour cette sélection.';
      table.hidden=!displayed.length;
      for (const r of displayed) {
        const tr=add(body,'tr');
        const fields=[r.p.code+' — '+r.p.designation+' · '+r.p.unite,
          ...[r.PRODUCTION,r.CENTRAL,r.VENTE,r.total,units(r.p.seuil),r.held,r.free].map(fmt),
          r.alerts.join(' · ') || 'Aucune alerte'];
        fields.forEach((value,i)=>{
          const td=add(tr,'td',value);
          td.style.cssText='padding:9px;border-top:1px solid #8796a566;'+(i===0||i===8?'min-width:155px':'text-align:right;white-space:nowrap');
          if(i===8 && r.alerts.length) td.style.cssText+=';background:#fff1da;color:#6d3800;font-weight:600';
        });
      }
    }
    search.addEventListener('input',update);
    select.addEventListener('change',update);
    update();
  }
  window.semadInventory={inventory,render};
})();
