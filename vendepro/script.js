/* ═══════════════════════════════════════
   VENDEPRO — script.js
   Firebase Auth + Firestore (compat SDK)
   Datos aislados por usuario: /users/{uid}/...
═══════════════════════════════════════ */
'use strict';

/* ──────────────────────────────────────
   FIREBASE CONFIG
────────────────────────────────────── */
const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyB5aBqMgaOSvzcdOu4Ak8CByCTQOENsjrs",
  authDomain:        "vendepro-efa0c.firebaseapp.com",
  projectId:         "vendepro-efa0c",
  storageBucket:     "vendepro-efa0c.firebasestorage.app",
  messagingSenderId: "230720113724",
  appId:             "1:230720113724:web:bbf4e2e97a57b3f3ec4739"
};

const DEFAULT_PRODUCTS = [
  { id:'p1',  name:'Coca-Cola 600ml',          price:3500,  sku:'CC-600',  img:'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=300&q=80' },
  { id:'p2',  name:'Agua Natural 1L',           price:1500,  sku:'AG-1L',   img:'https://images.unsplash.com/photo-1564419320461-6870880221ad?w=300&q=80' },
  { id:'p3',  name:'Papas Fritas',              price:4500,  sku:'PAP-OR',  img:'https://images.unsplash.com/photo-1621447504864-d8686e12698c?w=300&q=80' },
  { id:'p4',  name:'Chocolate de Leche',        price:5000,  sku:'CHO-LE',  img:'https://images.unsplash.com/photo-1511381939415-e44015466834?w=300&q=80' },
  { id:'p5',  name:'Galletas de Vainilla',      price:3800,  sku:'GAL-VA',  img:'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=300&q=80' },
  { id:'p6',  name:'Leche Entera 1L',           price:4200,  sku:'LEC-1L',  img:'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=300&q=80' },
  { id:'p7',  name:'Jabón de Tocador',          price:3200,  sku:'JAB-TO',  img:'https://images.unsplash.com/photo-1584305574647-0cc949a2bb9f?w=300&q=80' },
  { id:'p8',  name:'Pan de Caja Blanco',        price:7500,  sku:'PAN-BL',  img:'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300&q=80' },
  { id:'p9',  name:'Huevo (12 piezas)',          price:12000, sku:'HUE-12',  img:'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=300&q=80' },
  { id:'p10', name:'Frijoles Negros 500g',       price:5500,  sku:'FRJ-NG',  img:'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300&q=80' },
  { id:'p11', name:'Arroz Blanco 1kg',           price:4800,  sku:'ARR-BL',  img:'https://images.unsplash.com/photo-1536304993881-ff86e0c9c2c6?w=300&q=80' },
  { id:'p12', name:'Café Molido 250g',           price:14000, sku:'CAF-MO',  img:'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=300&q=80' },
  { id:'p13', name:'Aceite Vegetal 900ml',       price:18000, sku:'ACE-VG',  img:'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=300&q=80' },
  { id:'p14', name:'Azúcar Refinada 1kg',        price:4500,  sku:'AZU-1K',  img:'https://images.unsplash.com/photo-1568347877321-f8935c7dc5e4?w=300&q=80' },
  { id:'p15', name:'Detergente Líquido 500ml',   price:8500,  sku:'DET-LQ',  img:'https://images.unsplash.com/photo-1563453392212-326f5e854473?w=300&q=80' },
  { id:'p16', name:'Papel Higiénico x4',         price:9000,  sku:'PAP-HG',  img:'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=300&q=80' },
];

const DEFAULT_CLIENTS = [
  { id:'c1', name:'Tienda Doña Rosa',   address:'Calle 5 #23, Centro' },
  { id:'c2', name:'Abarrotes El Chavo', address:'Av. Principal #102'  },
  { id:'c3', name:'Minisuper Lupita',   address:'Calle Morelos #67'   },
];

let db, auth, currentUser;
let _barChart = null;
let _unsubscribers = []; // realtime listeners to clean up on logout

let state = {
  products: [], clients: [], orders: [],
  currentOrder: { clientId:'', items:[], notes:'' },
  currentDetailOrder: null,
  report: { period: 'daily', dateFrom: '', dateTo: '' }
};

/* ════════════════════════════════════════
   HELPERS — path bajo el uid del usuario
════════════════════════════════════════ */
const userCol = (col) => db.collection('users').doc(currentUser.uid).collection(col);

/* ════════════════════════════════════════
   APP
════════════════════════════════════════ */
const App = {

  async init() {
    // Init Firebase una sola vez
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    db   = firebase.firestore();
    auth = firebase.auth();

    // Esperar resolución de autenticación
    auth.onAuthStateChanged(async user => {
      if (!user) {
        window.location.replace('index.html');
        return;
      }
      currentUser = user;
      this.showLoading(true);
      try {
        await Promise.all([this.loadProducts(), this.loadClients(), this.loadOrders()]);
        if (!state.products.length) await this.seedProducts();
        if (!state.clients.length)  await this.seedClients();
        this.listenRealtime();
      } catch(e) {
        console.error(e);
        this.toast('Error conectando con Firebase. Verifica tu internet.', 'error');
      }
      this.showLoading(false);
      this.renderAll();
      this.showView('home');
      // Nombre de usuario en topbar / sidebar
      this._updateUserUI();
      document.addEventListener('click', e => {
        if (!e.target.closest('.product-search-wrap'))
          document.getElementById('order-product-dropdown')?.classList.add('hidden');
      });
    });
  },

  _updateUserUI() {
    const displayName = currentUser.displayName || currentUser.email?.split('@')[0] || 'Proveedor';
    const emailEl = document.getElementById('sidebar-user-email');
    const nameEl  = document.getElementById('sidebar-user-name');
    if (emailEl) emailEl.textContent = currentUser.email || '';
    if (nameEl)  nameEl.textContent  = displayName;
    // También actualiza el home
    this._set('home-username', displayName);
  },

  showLoading(show) {
    let el = document.getElementById('app-loading');
    if (!el && show) {
      el = document.createElement('div');
      el.id = 'app-loading';
      el.style.cssText = 'position:fixed;inset:0;background:rgba(15,17,23,0.97);z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;font-family:DM Sans,sans-serif';
      el.innerHTML = '<div style="font-size:2.8rem;animation:vpSpin 0.8s linear infinite">⚡</div><div style="font-weight:700;color:#f97316;font-size:1rem">Cargando VendePro...</div><style>@keyframes vpSpin{to{transform:rotate(360deg)}}</style>';
      document.body.appendChild(el);
    }
    if (el) el.style.display = show ? 'flex' : 'none';
  },

  /* ── FIREBASE LEER (rutas por usuario) ── */
  async loadProducts() {
    const s = await userCol('products').get();
    state.products = s.docs.map(d => ({id:d.id,...d.data()}));
  },
  async loadClients() {
    const s = await userCol('clients').get();
    state.clients = s.docs.map(d => ({id:d.id,...d.data()}));
  },
  async loadOrders() {
    const s = await userCol('orders').orderBy('date','desc').get();
    state.orders = s.docs.map(d => ({id:d.id,...d.data()}));
  },

  /* ── TIEMPO REAL ── */
  listenRealtime() {
    // Cancelar listeners anteriores (por si re-login)
    _unsubscribers.forEach(u => u());
    _unsubscribers = [];

    _unsubscribers.push(
      userCol('products').onSnapshot(s => {
        state.products = s.docs.map(d => ({id:d.id,...d.data()}));
        this.renderProducts(); this.renderHome();
      })
    );
    _unsubscribers.push(
      userCol('clients').onSnapshot(s => {
        state.clients = s.docs.map(d => ({id:d.id,...d.data()}));
        this.renderClients(); this.populateClientSelects();
      })
    );
    _unsubscribers.push(
      userCol('orders').orderBy('date','desc').onSnapshot(s => {
        state.orders = s.docs.map(d => ({id:d.id,...d.data()}));
        this.renderHistory(); this.renderHome();
        if (document.getElementById('view-reports')?.classList.contains('active')) {
          this.renderReports();
        }
      })
    );
  },

  /* ── SEEDS ── */
  async seedProducts() {
    const b = db.batch();
    DEFAULT_PRODUCTS.forEach(p => b.set(userCol('products').doc(p.id), {name:p.name,price:p.price,sku:p.sku,img:p.img}));
    await b.commit();
    await this.loadProducts();
  },
  async seedClients() {
    const b = db.batch();
    DEFAULT_CLIENTS.forEach(c => b.set(userCol('clients').doc(c.id), {name:c.name,address:c.address,phone:''}));
    await b.commit();
    await this.loadClients();
  },

  renderAll() {
    this.renderProducts(); this.renderClients();
    this.renderHistory(); this.populateClientSelects();
    this.updateCartBadge(); this.renderHome();
  },

  /* ── LOGOUT ── */
  async logout() {
    _unsubscribers.forEach(u => u());
    _unsubscribers = [];
    await auth.signOut();
    window.location.href = 'index.html';
  },

  /* ── VIEWS ── */
  showView(name) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.getElementById('view-'+name)?.classList.add('active');
    document.querySelector(`.tab[data-view="${name}"]`)?.classList.add('active');
    if (name==='home') this.renderHome();
    if (name==='reports') this.renderReports();
  },
  toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebar-overlay').classList.toggle('show');
  },
  closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('show');
  },

  /* ── HOME ── */
  renderHome() {
    const h = new Date().getHours();
    const g = h<12 ? 'Buenos días,' : h<20 ? 'Buenas tardes,' : 'Buenas noches,';
    this._set('home-greeting', g);
    const displayName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Proveedor';
    this._set('home-username', displayName);
    this._set('home-date', new Date().toLocaleDateString('es-CO',{weekday:'long',day:'numeric',month:'long',year:'numeric'}));

    const today    = new Date().toDateString();
    const todayOrd = state.orders.filter(o => this._d(o).toDateString()===today);
    const revenue  = todayOrd.reduce((s,o)=>s+(o.total||0),0);
    this._set('stat-orders',   todayOrd.length);
    this._set('stat-revenue',  this.fmtShort(revenue));
    this._set('stat-clients',  state.clients.length);
    this._set('stat-products', state.products.length);

    const re = document.getElementById('home-recent-orders');
    if (re) re.innerHTML = state.orders.slice(0,5).length
      ? state.orders.slice(0,5).map(o=>{
          const d=this._d(o);
          return `<div class="home-recent-card" onclick="App.openOrderDetail('${o.id}')">
            <div class="home-recent-left">
              <div class="store-name">🏪 ${o.clientName}</div>
              <div class="order-date">${d.toLocaleDateString('es-CO',{day:'2-digit',month:'short'})} · ${d.toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'})} · ${(o.items||[]).length} prod.</div>
            </div>
            <div class="home-recent-right">${this.fmt(o.total)}</div>
          </div>`;
        }).join('')
      : '<div class="empty-state">Aún no hay pedidos 📋</div>';

    const te = document.getElementById('home-top-products');
    if (te) {
      const cm={};
      state.orders.forEach(o=>(o.items||[]).forEach(i=>{cm[i.productId]=(cm[i.productId]||0)+i.qty;}));
      const sorted=Object.entries(cm).sort((a,b)=>b[1]-a[1]).slice(0,5);
      const mx=sorted[0]?.[1]||1;
      te.innerHTML = sorted.length
        ? sorted.map(([pid,cnt])=>{
            const p=state.products.find(x=>x.id===pid); if(!p) return '';
            return `<div class="top-product-row">
              <img class="top-product-img" src="${p.img||''}" loading="lazy" onerror="this.style.display='none'"/>
              <span class="top-product-name">${p.name}</span>
              <span class="top-product-count">${cnt} uds</span>
              <div class="top-product-bar-wrap"><div class="top-product-bar" style="width:${Math.round(cnt/mx*100)}%"></div></div>
            </div>`;
          }).join('')
        : '<div class="empty-state">Sin datos de ventas aún 📊</div>';
    }
  },

  /* ═══════════════════════════════════════
     REPORTS
  ═══════════════════════════════════════ */
  switchReportPeriod(period) {
    state.report.period = period;
    document.querySelectorAll('.rpt-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.period === period);
    });
    const cr = document.getElementById('report-custom-range');
    if (cr) cr.classList.toggle('hidden', period !== 'custom');
    this.renderReports();
  },

  _reportDateRange() {
    const now = new Date();
    let from, to;
    switch(state.report.period) {
      case 'daily':
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        to   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
        break;
      case 'weekly': {
        const day = now.getDay();
        const diff = (day === 0) ? -6 : 1 - day;
        from = new Date(now); from.setDate(now.getDate() + diff); from.setHours(0,0,0,0);
        to   = new Date(from); to.setDate(from.getDate() + 6); to.setHours(23,59,59,999);
        break;
      }
      case 'monthly':
        from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
        to   = new Date(now.getFullYear(), now.getMonth()+1, 0, 23, 59, 59);
        break;
      case 'custom': {
        const df = document.getElementById('report-date-from')?.value;
        const dt = document.getElementById('report-date-to')?.value;
        from = df ? new Date(df+'T00:00:00') : new Date(now.getFullYear(), now.getMonth(), 1);
        to   = dt ? new Date(dt+'T23:59:59') : new Date();
        break;
      }
      default:
        from = new Date(0); to = new Date();
    }
    return { from, to };
  },

  _filteredOrders() {
    const { from, to } = this._reportDateRange();
    return state.orders.filter(o => {
      if (o.status !== 'entregado') return false;
      const d = o.deliveredAt?.toDate ? o.deliveredAt.toDate() : this._d(o);
      return d >= from && d <= to;
    });
  },

  renderReports() {
    const orders = this._filteredOrders();
    const { from, to } = this._reportDateRange();
    const periodLabel = document.getElementById('chart-period-label');
    if (periodLabel) {
      const fmtDate = d => d.toLocaleDateString('es-CO',{day:'2-digit',month:'short',year:'numeric'});
      periodLabel.textContent = `${fmtDate(from)} — ${fmtDate(to)}`;
    }
    const totalRevenue = orders.reduce((s,o) => s + (o.total||0), 0);
    const totalUnits   = orders.reduce((s,o) => s + (o.items||[]).reduce((su,i)=>su+i.qty,0), 0);
    const avgTicket    = orders.length ? Math.round(totalRevenue / orders.length) : 0;
    this._set('kpi-revenue', this.fmt(totalRevenue));
    this._set('kpi-orders',  orders.length);
    this._set('kpi-avg',     this.fmt(avgTicket));
    this._set('kpi-units',   totalUnits);
    const countEl = document.getElementById('report-orders-count');
    if (countEl) countEl.textContent = `${orders.length} pedido${orders.length !== 1 ? 's' : ''}`;
    this._renderBarChart(orders, from, to);
    this._renderTopProducts(orders);
    this._renderTopClients(orders);
    this._renderOrdersTable(orders);
  },

  _renderBarChart(orders, from, to) {
    const canvas = document.getElementById('report-bar-chart');
    const emptyEl = document.getElementById('report-chart-empty');
    if (!canvas) return;
    const days = [];
    const cur = new Date(from); cur.setHours(0,0,0,0);
    const end = new Date(to);   end.setHours(23,59,59,999);
    const diffDays = Math.round((end - cur) / 86400000) + 1;
    const maxDays  = Math.min(diffDays, 31);
    for (let i=0; i<maxDays; i++) {
      const d = new Date(cur); d.setDate(cur.getDate() + i); days.push(d);
    }
    const labels = days.map(d => d.toLocaleDateString('es-CO',{day:'2-digit',month:'short'}));
    const data   = days.map(d => {
      const ds = d.toDateString();
      return orders.filter(o => this._d(o).toDateString()===ds).reduce((s,o)=>s+(o.total||0),0);
    });
    const hasData = data.some(v => v > 0);
    if (emptyEl) emptyEl.classList.toggle('hidden', hasData);
    if (_barChart) { _barChart.destroy(); _barChart = null; }
    if (!hasData) return;
    const renderChart = () => {
      if (typeof Chart === 'undefined') return;
      const ctx = canvas.getContext('2d');
      _barChart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Ventas',
            data,
            backgroundColor: data.map(v => v > 0 ? 'rgba(249,115,22,0.75)' : 'rgba(42,48,69,0.5)'),
            borderColor:     data.map(v => v > 0 ? '#f97316' : '#2a3045'),
            borderWidth: 1.5, borderRadius: 5,
            hoverBackgroundColor: '#fb923c',
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: { label: ctx => ' ' + this.fmt(ctx.parsed.y) },
              backgroundColor: '#1e2334', titleColor: '#8890a8', bodyColor: '#eef0f6',
              borderColor: '#2a3045', borderWidth: 1,
            }
          },
          scales: {
            x: { ticks: { color: '#8890a8', font:{size:10}, maxRotation:45 }, grid:{color:'rgba(42,48,69,0.5)'} },
            y: { ticks: { color: '#8890a8', font:{size:10}, callback: v => this.fmtShort(v) },
                 grid: { color: 'rgba(42,48,69,0.5)' }, beginAtZero: true }
          }
        }
      });
    };
    if (typeof Chart !== 'undefined') { renderChart(); }
    else {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
      s.onload = renderChart;
      document.head.appendChild(s);
    }
  },

  _renderTopProducts(orders) {
    const el = document.getElementById('report-top-products'); if(!el) return;
    const cm = {};
    orders.forEach(o => (o.items||[]).forEach(i => {
      if (!cm[i.productId]) cm[i.productId] = { name:i.name, qty:0, revenue:0 };
      cm[i.productId].qty     += i.qty;
      cm[i.productId].revenue += i.price * i.qty;
    }));
    const sorted = Object.values(cm).sort((a,b)=>b.revenue-a.revenue).slice(0,6);
    const maxRev = sorted[0]?.revenue || 1;
    if (!sorted.length) { el.innerHTML='<div class="rpt-empty" style="position:relative;padding:1rem">Sin datos</div>'; return; }
    el.innerHTML = sorted.map((p,i)=>`
      <div class="rpt-rank-row">
        <span class="rpt-rank-num">${i+1}</span>
        <span class="rpt-rank-name" title="${p.name}">${p.name}</span>
        <span style="font-size:0.68rem;color:var(--c-text-muted);flex-shrink:0">${p.qty}u</span>
        <div class="rpt-rank-bar-wrap"><div class="rpt-rank-bar" style="width:${Math.round(p.revenue/maxRev*100)}%"></div></div>
        <span class="rpt-rank-val">${this.fmtShort(p.revenue)}</span>
      </div>`).join('');
  },

  _renderTopClients(orders) {
    const el = document.getElementById('report-top-clients'); if(!el) return;
    const cm = {};
    orders.forEach(o => {
      const cid = o.clientId || o.clientName;
      if (!cm[cid]) cm[cid] = { name:o.clientName, orders:0, revenue:0 };
      cm[cid].orders++;
      cm[cid].revenue += o.total || 0;
    });
    const sorted = Object.values(cm).sort((a,b)=>b.revenue-a.revenue).slice(0,6);
    const maxRev = sorted[0]?.revenue || 1;
    if (!sorted.length) { el.innerHTML='<div class="rpt-empty" style="position:relative;padding:1rem">Sin datos</div>'; return; }
    el.innerHTML = sorted.map((c,i)=>`
      <div class="rpt-rank-row">
        <span class="rpt-rank-num">${i+1}</span>
        <span class="rpt-rank-name" title="${c.name}">${c.name}</span>
        <span style="font-size:0.68rem;color:var(--c-text-muted);flex-shrink:0">${c.orders}p</span>
        <div class="rpt-rank-bar-wrap"><div class="rpt-rank-bar" style="width:${Math.round(c.revenue/maxRev*100)}%"></div></div>
        <span class="rpt-rank-val">${this.fmtShort(c.revenue)}</span>
      </div>`).join('');
  },

  _renderOrdersTable(orders) {
    const container = document.getElementById('report-orders-tbody');
    const emptyEl   = document.getElementById('report-table-empty');
    if (!container) return;
    if (!orders.length) {
      container.innerHTML = '';
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');
    container.innerHTML = orders.map(o => {
      const d    = this._d(o);
      const dDel = o.deliveredAt?.toDate ? o.deliveredAt.toDate() : null;
      return `<div class="rpt-order-row">
        <div class="rpt-order-left">
          <div class="rpt-order-store">🏪 ${o.clientName}</div>
          <div class="rpt-order-meta">
            📅 ${d.toLocaleDateString('es-CO',{day:'2-digit',month:'short',year:'numeric'})}
            ${dDel ? ` · ✅ Entregado ${dDel.toLocaleDateString('es-CO',{day:'2-digit',month:'short'})}` : ''}
            · ${(o.items||[]).length} prod.
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0">
          <span class="rpt-delivered-badge">Entregado</span>
          <span class="rpt-order-total">${this.fmt(o.total)}</span>
        </div>
      </div>`;
    }).join('');
  },

  /* ── EXPORT REPORT PDF ── */
  exportReportPDF() {
    if (typeof window.jspdf === 'undefined') {
      this.toast('Cargando PDF...','');
      setTimeout(() => this.exportReportPDF(), 800);
      return;
    }
    const { jsPDF } = window.jspdf;
    const orders = this._filteredOrders();
    const { from, to } = this._reportDateRange();
    const fmtDate = d => d.toLocaleDateString('es-CO',{day:'2-digit',month:'short',year:'numeric'});
    const periodNames = { daily:'Diario', weekly:'Semanal', monthly:'Mensual', custom:'Personalizado' };
    const totalRevenue = orders.reduce((s,o)=>s+(o.total||0),0);
    const totalUnits   = orders.reduce((s,o)=>s+(o.items||[]).reduce((su,i)=>su+i.qty,0),0);
    const avgTicket    = orders.length ? Math.round(totalRevenue/orders.length) : 0;
    const doc = new jsPDF({ unit:'mm', format:'a4' });
    doc.setFillColor(249,115,22); doc.rect(0,0,210,30,'F');
    doc.setFontSize(20); doc.setFont('helvetica','bold'); doc.setTextColor(255,255,255);
    doc.text('⚡ VendePro', 14, 13);
    doc.setFontSize(9); doc.setFont('helvetica','normal');
    doc.text(`Reporte ${periodNames[state.report.period]} · ${fmtDate(from)} — ${fmtDate(to)}`, 14, 22);
    doc.setTextColor(30,30,30);
    doc.setFontSize(11); doc.setFont('helvetica','bold');
    doc.text('Resumen del Período', 14, 42);
    const kpis = [
      { label:'Ingresos totales', value:this.fmt(totalRevenue) },
      { label:'Pedidos',          value:String(orders.length) },
      { label:'Ticket promedio',  value:this.fmt(avgTicket) },
      { label:'Unidades vendidas',value:String(totalUnits) },
    ];
    let kx = 14;
    kpis.forEach(k => {
      doc.setFillColor(245,245,245); doc.rect(kx,46,42,18,'F');
      doc.setFontSize(13); doc.setFont('helvetica','bold'); doc.setTextColor(249,115,22);
      doc.text(k.value, kx+4, 56);
      doc.setFontSize(7); doc.setFont('helvetica','normal'); doc.setTextColor(100,100,100);
      doc.text(k.label, kx+4, 62);
      kx += 44;
    });
    doc.setTextColor(30,30,30);
    doc.setFontSize(10); doc.setFont('helvetica','bold');
    doc.text('Top Productos', 14, 76);
    const cm = {};
    orders.forEach(o => (o.items||[]).forEach(i => {
      if (!cm[i.productId]) cm[i.productId] = { name:i.name, qty:0, revenue:0 };
      cm[i.productId].qty     += i.qty;
      cm[i.productId].revenue += i.price * i.qty;
    }));
    const topProds = Object.values(cm).sort((a,b)=>b.revenue-a.revenue).slice(0,5);
    doc.setFillColor(245,245,245); doc.rect(14,79,182,7,'F');
    doc.setFontSize(7); doc.setFont('helvetica','bold'); doc.setTextColor(80,80,80);
    doc.text('Producto',16,84); doc.text('Uds.',140,84); doc.text('Ingresos',165,84);
    let py = 88;
    topProds.forEach((p,i) => {
      if(i%2===0){doc.setFillColor(252,252,252);doc.rect(14,py-2,182,7,'F');}
      doc.setFont('helvetica','normal'); doc.setTextColor(30,30,30);
      doc.text(p.name.substring(0,50),16,py+3);
      doc.text(String(p.qty),142,py+3);
      doc.text(this.fmt(p.revenue),165,py+3);
      doc.setDrawColor(220,220,220); doc.line(14,py+5,196,py+5);
      py += 8;
    });
    py += 6;
    doc.setFontSize(10); doc.setFont('helvetica','bold'); doc.setTextColor(30,30,30);
    doc.text('Pedidos del Período', 14, py);
    py += 5;
    doc.setFillColor(245,245,245); doc.rect(14,py,182,7,'F');
    doc.setFontSize(7); doc.setFont('helvetica','bold'); doc.setTextColor(80,80,80);
    doc.text('Tienda',16,py+5); doc.text('Fecha',90,py+5); doc.text('Prods.',140,py+5); doc.text('Total',165,py+5);
    py += 9;
    orders.slice(0,30).forEach((o,idx) => {
      if(py>270){doc.addPage();py=20;}
      if(idx%2===0){doc.setFillColor(252,252,252);doc.rect(14,py-2,182,7,'F');}
      const d=this._d(o);
      doc.setFont('helvetica','normal'); doc.setTextColor(30,30,30);
      doc.text(o.clientName.substring(0,35),16,py+3);
      doc.text(d.toLocaleDateString('es-CO',{day:'2-digit',month:'short',year:'numeric'}),90,py+3);
      doc.text(`${(o.items||[]).length} prod.`,142,py+3);
      doc.text(this.fmt(o.total),165,py+3);
      doc.setDrawColor(220,220,220); doc.line(14,py+5,196,py+5);
      py += 8;
    });
    py += 4;
    doc.setFillColor(249,115,22); doc.rect(110,py,86,11,'F');
    doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(255,255,255);
    doc.text('TOTAL:',114,py+7.5); doc.text(this.fmt(totalRevenue),152,py+7.5);
    doc.setFontSize(7); doc.setTextColor(180,180,180);
    doc.text('Generado con VendePro',105,288,{align:'center'});
    doc.save(`reporte_${periodNames[state.report.period].toLowerCase()}_${new Date().toISOString().slice(0,10)}.pdf`);
    this.toast('✅ Reporte PDF generado','success');
  },

  /* ── PRODUCTOS ── */
  renderProducts(filter='') {
    const grid=document.getElementById('products-grid'); if(!grid) return;
    const f=(filter||'').toLowerCase();
    const list=state.products.filter(p=>p.name.toLowerCase().includes(f)||(p.sku||'').toLowerCase().includes(f));
    grid.innerHTML = list.length
      ? list.map(p=>`
          <div class="product-card">
            ${p.img
              ? `<img class="product-img" src="${p.img}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"/>
                 <div class="product-img-placeholder" style="display:none">📦</div>`
              : `<div class="product-img-placeholder">📦</div>`}
            <div class="product-info">
              <div class="product-name" title="${p.name}">${p.name}</div>
              <div class="product-sku">${p.sku||''}</div>
              <div class="product-price">${this.fmt(p.price)}</div>
              <div class="product-actions">
                <button class="btn-add" onclick="App.addToOrder('${p.id}')">+ Agregar</button>
                <button class="btn-edit-prod" onclick="App.openEditProduct('${p.id}')">✏️</button>
              </div>
            </div>
          </div>`).join('')
      : '<div class="empty-state">No se encontraron productos 🔍</div>';
  },
  filterProducts() { this.renderProducts(document.getElementById('product-search')?.value||''); },
  openAddProduct()  { this._openModal('➕ Nuevo Producto', this.productForm()); },
  openEditProduct(id) {
    const p=state.products.find(x=>x.id===id); if(!p) return;
    this._openModal('✏️ Editar Producto', this.productForm(p));
  },

  productForm(p={}) {
    return `
      <div class="form-group">
        <label>Nombre del producto</label>
        <input type="text" id="pf-name" value="${p.name||''}" placeholder="Ej: Coca-Cola 600ml"/>
      </div>
      <div class="form-group">
        <label>Precio en pesos colombianos</label>
        <input type="text" id="pf-price" value="${p.price||''}" placeholder="Ej: 29000"
          inputmode="numeric" oninput="this.value=this.value.replace(/[^0-9]/g,'');App.previewPrice()"
          style="font-size:1.05rem;font-weight:700"/>
        <small id="pf-price-preview" style="color:#f97316;font-weight:700;font-size:0.85rem;margin-top:4px;display:block">
          ${p.price ? this.fmt(p.price) : ''}
        </small>
      </div>
      <div class="form-group">
        <label>SKU / Código (opcional)</label>
        <input type="text" id="pf-sku" value="${p.sku||''}" placeholder="Ej: CC-600"/>
      </div>
      <div class="form-group">
        <label>URL de imagen (opcional)</label>
        <input type="text" id="pf-img" value="${p.img||''}" placeholder="https://..." oninput="App.previewImg()"/>
        <div id="pf-img-preview" style="margin-top:0.5rem">
          ${p.img?`<img src="${p.img}" style="width:80px;height:80px;object-fit:cover;border-radius:8px"/>`:''}
        </div>
      </div>
      <div style="display:flex;gap:0.7rem;margin-top:0.5rem">
        ${p.id?`<button class="btn-secondary" style="flex:1;background:rgba(239,68,68,0.12);color:#fca5a5;border-color:rgba(239,68,68,0.3)" onclick="App.deleteProduct('${p.id}')">🗑️</button>`:''}
        <button id="btn-save-prod" class="btn-primary" style="flex:2" onclick="App.saveProduct('${p.id||''}')">💾 Guardar</button>
      </div>`;
  },

  previewImg() {
    const url=document.getElementById('pf-img')?.value.trim();
    const prev=document.getElementById('pf-img-preview');
    if(prev) prev.innerHTML=url?`<img src="${url}" style="width:80px;height:80px;object-fit:cover;border-radius:8px" onerror="this.alt='❌ URL inválida'"/>`:'';
  },
  previewPrice() {
    const val=parseInt(document.getElementById('pf-price')?.value||'0',10);
    const prev=document.getElementById('pf-price-preview');
    if(prev) prev.textContent=val>0?this.fmt(val):'';
  },

  async saveProduct(id) {
    const name  = document.getElementById('pf-name')?.value.trim();
    const price = parseInt(document.getElementById('pf-price')?.value||'0',10);
    const sku   = document.getElementById('pf-sku')?.value.trim()||'';
    const img   = document.getElementById('pf-img')?.value.trim()||'';
    if(!name)  { this.toast('Escribe el nombre del producto','error'); return; }
    if(!price) { this.toast('Ingresa el precio (ej: 29000)','error');  return; }
    const btn=document.getElementById('btn-save-prod');
    if(btn){btn.textContent='⏳ Guardando...';btn.disabled=true;}
    try {
      if(id) { await userCol('products').doc(id).update({name,price,sku,img}); }
      else   { await userCol('products').add({name,price,sku,img}); }
      this.closeModal();
      this.toast(id?'✅ Producto actualizado':'✅ Producto creado','success');
    } catch(e) {
      console.error(e); this.toast('Error al guardar','error');
      if(btn){btn.textContent='💾 Guardar';btn.disabled=false;}
    }
  },

  async deleteProduct(id) {
    if(!confirm('¿Eliminar este producto?')) return;
    try { await userCol('products').doc(id).delete(); this.closeModal(); this.toast('Producto eliminado','success'); }
    catch(e) { this.toast('Error al eliminar','error'); }
  },

  async resetProducts() {
    if(!confirm('¿Restablecer los 16 productos de ejemplo? Se borrarán los actuales.')) return;
    this.toast('Restableciendo...','');
    try {
      const s=await userCol('products').get();
      const b=db.batch(); s.docs.forEach(d=>b.delete(d.ref)); await b.commit();
      await this.seedProducts(); this.toast('✅ Productos restablecidos','success');
    } catch(e) { this.toast('Error al restablecer','error'); }
  },

  /* ── CLIENTES ── */
  renderClients() {
    const list=document.getElementById('clients-list'); if(!list) return;
    list.innerHTML = state.clients.length
      ? state.clients.map(c=>`
          <div class="client-card">
            <div class="client-avatar">${c.name.charAt(0).toUpperCase()}</div>
            <div class="client-info">
              <div class="client-name">${c.name}</div>
              <div class="client-address">${c.address||'Sin dirección'}</div>
            </div>
            <div class="client-actions">
              <button class="btn-sm" onclick="App.openEditClient('${c.id}')">✏️</button>
              <button class="btn-sm" onclick="App.quickOrder('${c.id}')">📋</button>
            </div>
          </div>`).join('')
      : '<div class="empty-state">No hay tiendas registradas 🏪</div>';
  },
  openAddClient()   { this._openModal('🏪 Nueva Tienda', this.clientForm()); },
  openEditClient(id) {
    const c=state.clients.find(x=>x.id===id); if(!c) return;
    this._openModal('✏️ Editar Tienda', this.clientForm(c));
  },

  clientForm(c={}) {
    return `
      <div class="form-group">
        <label>Nombre de la tienda</label>
        <input type="text" id="cf-name" value="${c.name||''}" placeholder="Ej: Tienda Doña Rosa"/>
      </div>
      <div class="form-group">
        <label>Dirección</label>
        <input type="text" id="cf-address" value="${c.address||''}" placeholder="Ej: Calle 5 #23, Centro"/>
      </div>
      <div class="form-group">
        <label>Teléfono (opcional)</label>
        <input type="tel" id="cf-phone" value="${c.phone||''}" placeholder="300 123 4567" inputmode="tel"/>
      </div>
      <div style="display:flex;gap:0.7rem;margin-top:0.5rem">
        ${c.id?`<button class="btn-secondary" style="flex:1;background:rgba(239,68,68,0.12);color:#fca5a5;border-color:rgba(239,68,68,0.3)" onclick="App.deleteClient('${c.id}')">🗑️</button>`:''}
        <button id="btn-save-client" class="btn-primary" style="flex:2" onclick="App.saveClient('${c.id||''}')">💾 Guardar</button>
      </div>`;
  },

  async saveClient(id) {
    const name    = document.getElementById('cf-name')?.value.trim();
    const address = document.getElementById('cf-address')?.value.trim()||'';
    const phone   = document.getElementById('cf-phone')?.value.trim()||'';
    if(!name){ this.toast('Ingresa el nombre de la tienda','error'); return; }
    const btn=document.getElementById('btn-save-client');
    if(btn){btn.textContent='⏳ Guardando...';btn.disabled=true;}
    try {
      if(id) { await userCol('clients').doc(id).update({name,address,phone}); }
      else   { await userCol('clients').add({name,address,phone}); }
      this.closeModal();
      this.toast(id?'✅ Tienda actualizada':'✅ Tienda creada','success');
    } catch(e) {
      this.toast('Error al guardar','error');
      if(btn){btn.textContent='💾 Guardar';btn.disabled=false;}
    }
  },

  async deleteClient(id) {
    if(!confirm('¿Eliminar esta tienda?')) return;
    try { await userCol('clients').doc(id).delete(); this.closeModal(); this.toast('Tienda eliminada','success'); }
    catch(e) { this.toast('Error al eliminar','error'); }
  },

  populateClientSelects() {
    const opts='<option value="">— Selecciona una tienda —</option>'+
      state.clients.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
    const oc=document.getElementById('order-client');
    if(oc){oc.innerHTML=opts; if(state.currentOrder.clientId) oc.value=state.currentOrder.clientId;}
    const hf=document.getElementById('history-filter');
    if(hf) hf.innerHTML='<option value="">Todas las tiendas</option>'+
      state.clients.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  },

  quickOrder(clientId) {
    state.currentOrder.clientId=clientId;
    this.showView('new-order');
    const oc=document.getElementById('order-client');
    if(oc) oc.value=clientId;
    this.renderOrderItems();
  },

  /* ── PEDIDOS ── */
  addToOrder(productId) {
    const prod=state.products.find(p=>p.id===productId); if(!prod) return;
    const ex=state.currentOrder.items.find(i=>i.productId===productId);
    if(ex){ex.qty++;}
    else{state.currentOrder.items.push({productId,name:prod.name,price:prod.price,img:prod.img||'',qty:1});}
    this.renderOrderItems(); this.updateCartBadge(); this.updateCartPanel();
    this.toast(`${prod.name} agregado`,'success');
  },

  updateQty(productId,delta) {
    const items=state.currentOrder.items;
    const i=items.findIndex(x=>x.productId===productId); if(i===-1) return;
    items[i].qty=Math.max(0,items[i].qty+delta);
    if(items[i].qty===0) items.splice(i,1);
    this.renderOrderItems(); this.updateCartBadge(); this.updateCartPanel();
  },

  removeFromOrder(productId) {
    state.currentOrder.items=state.currentOrder.items.filter(i=>i.productId!==productId);
    this.renderOrderItems(); this.updateCartBadge(); this.updateCartPanel();
  },

  getOrderTotal() { return state.currentOrder.items.reduce((s,i)=>s+i.price*i.qty,0); },

  renderOrderItems() {
    const list=document.getElementById('order-items-list'); if(!list) return;
    state.currentOrder.clientId=document.getElementById('order-client')?.value||state.currentOrder.clientId;
    if(!state.currentOrder.items.length){
      list.innerHTML='<div class="empty-state">Agrega productos desde el buscador 📦</div>';
      this._set('order-total',this.fmt(0)); return;
    }
    list.innerHTML=state.currentOrder.items.map(item=>`
      <div class="order-item">
        ${item.img
          ?`<img class="order-item-img" src="${item.img}" loading="lazy" onerror="this.style.display='none'"/>`
          :`<div class="order-item-img" style="display:flex;align-items:center;justify-content:center;background:var(--c-surface2);font-size:1.4rem">📦</div>`}
        <div class="order-item-info">
          <div class="order-item-name">${item.name}</div>
          <div class="order-item-price">${this.fmt(item.price)} c/u</div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" onclick="App.updateQty('${item.productId}',-1)">−</button>
          <span class="qty-value">${item.qty}</span>
          <button class="qty-btn" onclick="App.updateQty('${item.productId}',1)">+</button>
        </div>
        <div class="order-item-total">${this.fmt(item.price*item.qty)}</div>
        <button class="btn-remove-item" onclick="App.removeFromOrder('${item.productId}')">✕</button>
      </div>`).join('');
    this._set('order-total',this.fmt(this.getOrderTotal()));
  },

  clearOrder() {
    if(state.currentOrder.items.length && !confirm('¿Limpiar el pedido actual?')) return;
    state.currentOrder={clientId:'',items:[],notes:''};
    const oc=document.getElementById('order-client'); if(oc) oc.value='';
    const on=document.getElementById('order-notes');  if(on) on.value='';
    this.renderOrderItems(); this.updateCartBadge(); this.updateCartPanel();
  },

  async saveOrder() {
    const clientId=document.getElementById('order-client')?.value||state.currentOrder.clientId;
    const notes   =document.getElementById('order-notes')?.value||'';
    if(!clientId)                        {this.toast('Selecciona una tienda primero','error');return;}
    if(!state.currentOrder.items.length) {this.toast('Agrega al menos un producto','error');return;}
    const client=state.clients.find(c=>c.id===clientId);
    const btn=document.querySelector('.order-actions .btn-primary');
    if(btn){btn.textContent='⏳ Guardando...';btn.disabled=true;}
    try {
      await userCol('orders').add({
        clientId, clientName:client?.name||'Sin nombre',
        items:[...state.currentOrder.items],
        total:this.getOrderTotal(), notes,
        date:firebase.firestore.FieldValue.serverTimestamp(),
        status:'guardado',
      });
      this.clearOrder(); this.closeCart();
      this.toast('✅ Pedido guardado en la nube','success');
      this.showView('history');
    } catch(e) {
      console.error(e); this.toast('Error al guardar pedido','error');
    } finally {
      if(btn){btn.textContent='💾 Guardar Pedido';btn.disabled=false;}
    }
  },

  filterOrderProducts() {
    const q=document.getElementById('order-product-search')?.value.trim().toLowerCase()||'';
    const dd=document.getElementById('order-product-dropdown'); if(!dd) return;
    if(!q){dd.classList.add('hidden');return;}
    const results=state.products.filter(p=>p.name.toLowerCase().includes(q)||(p.sku||'').toLowerCase().includes(q)).slice(0,8);
    if(!results.length){dd.classList.add('hidden');return;}
    dd.innerHTML=results.map(p=>`
      <div class="product-dropdown-item"
        onclick="App.addToOrder('${p.id}');document.getElementById('order-product-search').value='';document.getElementById('order-product-dropdown').classList.add('hidden')">
        ${p.img?`<img class="pdi-img" src="${p.img}" loading="lazy" onerror="this.style.display='none'"/>`
               :`<div class="pdi-img" style="display:flex;align-items:center;justify-content:center;background:var(--c-surface2)">📦</div>`}
        <span class="pdi-name">${p.name}</span>
        <span class="pdi-price">${this.fmt(p.price)}</span>
      </div>`).join('');
    dd.classList.remove('hidden');
  },

  /* ── HISTORIAL ── */
  renderHistory() {
    const list=document.getElementById('history-list'); if(!list) return;
    const filter=document.getElementById('history-filter')?.value||'';
    let orders=state.orders.filter(o=>o.status!=='entregado');
    if(filter) orders=orders.filter(o=>o.clientId===filter);
    list.innerHTML=orders.length?orders.map(o=>{
      const d=this._d(o);
      return `<div class="history-card">
        <div class="history-card-top" onclick="App.openOrderDetail('${o.id}')" style="cursor:pointer">
          <div class="history-store">🏪 ${o.clientName}</div>
          <div class="history-total">${this.fmt(o.total)}</div>
        </div>
        <div class="history-meta" onclick="App.openOrderDetail('${o.id}')" style="cursor:pointer">
          <span>📅 ${d.toLocaleDateString('es-CO',{day:'2-digit',month:'short',year:'numeric'})}</span>
          <span>🕐 ${d.toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'})}</span>
          <span class="badge badge-pending">${(o.items||[]).length} prod.</span>
        </div>
        <div class="history-items-preview" onclick="App.openOrderDetail('${o.id}')" style="cursor:pointer">${(o.items||[]).map(i=>`${i.qty}x ${i.name}`).join(', ')}</div>
        <button class="btn-deliver" onclick="App.markDelivered('${o.id}')">✅ Marcar como entregado</button>
      </div>`;
    }).join(''):'<div class="empty-state">Sin pedidos pendientes 🎉<br><span style="font-size:0.8rem;color:#8890a8">Todos los pedidos han sido entregados</span></div>';
  },

  async markDelivered(orderId) {
    const order=state.orders.find(o=>o.id===orderId); if(!order) return;
    if(!confirm(`¿Marcar pedido de "${order.clientName}" como entregado?`)) return;
    try {
      await userCol('orders').doc(orderId).update({
        status: 'entregado',
        deliveredAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      this.toast('✅ Pedido entregado y guardado en Reportes','success');
    } catch(e) { this.toast('Error al actualizar','error'); }
  },

  /* ── CARRITO ── */
  openCart() {
    this.updateCartPanel();
    const cp=document.getElementById('cart-panel');
    cp.classList.remove('hidden');
    setTimeout(()=>cp.classList.add('open'),10);
    document.getElementById('cart-overlay').classList.add('show');
  },
  closeCart() {
    document.getElementById('cart-panel').classList.remove('open');
    document.getElementById('cart-overlay').classList.remove('show');
    setTimeout(()=>document.getElementById('cart-panel').classList.add('hidden'),300);
  },
  updateCartBadge() {
    const el=document.getElementById('cart-count');
    if(el) el.textContent=state.currentOrder.items.reduce((s,i)=>s+i.qty,0);
  },
  updateCartPanel() {
    const clientId=state.currentOrder.clientId||document.getElementById('order-client')?.value||'';
    const client=state.clients.find(c=>c.id===clientId);
    const info=document.getElementById('cart-client-info');
    if(info) info.textContent=client?`🏪 ${client.name}`:'⚠️ Sin tienda seleccionada';
    const ci=document.getElementById('cart-items'); if(!ci) return;
    const items=state.currentOrder.items;
    if(!items.length){
      ci.innerHTML='<div class="empty-state">El pedido está vacío</div>';
      this._set('cart-total-amount',this.fmt(0)); return;
    }
    ci.innerHTML=items.map(item=>`
      <div class="order-item">
        ${item.img?`<img class="order-item-img" src="${item.img}" loading="lazy" onerror="this.style.display='none'"/>`
                  :`<div class="order-item-img" style="display:flex;align-items:center;justify-content:center;background:var(--c-surface2);font-size:1.4rem">📦</div>`}
        <div class="order-item-info">
          <div class="order-item-name">${item.name}</div>
          <div class="order-item-price">${this.fmt(item.price)} c/u</div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" onclick="App.updateQty('${item.productId}',-1)">−</button>
          <span class="qty-value">${item.qty}</span>
          <button class="qty-btn" onclick="App.updateQty('${item.productId}',1)">+</button>
        </div>
        <div class="order-item-total">${this.fmt(item.price*item.qty)}</div>
      </div>`).join('');
    this._set('cart-total-amount',this.fmt(this.getOrderTotal()));
  },

  /* ── DETALLE PEDIDO ── */
  openOrderDetail(orderId) {
    const order=state.orders.find(o=>o.id===orderId); if(!order) return;
    state.currentDetailOrder=order;
    const d=this._d(order);
    document.getElementById('order-detail-body').innerHTML=`
      <div class="order-detail-header">
        <div>
          <div class="order-detail-title">🏪 ${order.clientName}</div>
          <div class="order-detail-meta">ID: ${order.id}</div>
        </div>
        <div style="text-align:right">
          <div class="order-detail-meta">📅 ${d.toLocaleDateString('es-CO',{day:'2-digit',month:'long',year:'numeric'})}</div>
          <div class="order-detail-meta">🕐 ${d.toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'})}</div>
        </div>
      </div>
      <table class="order-detail-table">
        <thead><tr><th>Producto</th><th>P.Unit</th><th>Cant.</th><th>Subtotal</th></tr></thead>
        <tbody>
          ${(order.items||[]).map(i=>`
            <tr>
              <td style="display:flex;align-items:center;gap:8px">
                ${i.img?`<img src="${i.img}" style="width:28px;height:28px;border-radius:4px;object-fit:cover" onerror="this.style.display='none'"/>`:''}
                ${i.name}
              </td>
              <td>${this.fmt(i.price)}</td><td>${i.qty}</td><td>${this.fmt(i.price*i.qty)}</td>
            </tr>`).join('')}
        </tbody>
      </table>
      ${order.notes?`<p style="font-size:0.82rem;color:#6b7280;margin-bottom:0.8rem">📝 ${order.notes}</p>`:''}
      <div class="order-detail-total"><span>TOTAL</span><span>${this.fmt(order.total)}</span></div>
      <div style="margin-top:1rem">
        <button class="btn-secondary" style="width:100%;background:rgba(239,68,68,0.12);color:#fca5a5;border-color:rgba(239,68,68,0.3);font-size:0.8rem"
          onclick="App.deleteOrder('${order.id}')">🗑️ Eliminar pedido</button>
      </div>`;
    document.getElementById('order-detail-modal').classList.remove('hidden');
  },

  closeOrderDetail() {
    document.getElementById('order-detail-modal').classList.add('hidden');
    state.currentDetailOrder=null;
  },

  async deleteOrder(orderId) {
    if(!confirm('¿Eliminar este pedido?')) return;
    try {
      await userCol('orders').doc(orderId).delete();
      this.closeOrderDetail(); this.toast('Pedido eliminado','success');
    } catch(e) { this.toast('Error al eliminar','error'); }
  },

  printOrder() {
    const order=state.currentDetailOrder; if(!order) return;
    const d=this._d(order);
    const w=window.open('','_blank');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Pedido</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;color:#111}
      h1{font-size:18px}table{width:100%;border-collapse:collapse;margin-top:12px}
      th,td{border:1px solid #ddd;padding:6px;font-size:12px}th{background:#f5f5f5}
      .total{text-align:right;margin-top:12px;font-size:16px;font-weight:bold}
      .footer{margin-top:24px;font-size:10px;color:#aaa;text-align:center}</style></head><body>
      <h1>Pedido — ${order.clientName}</h1>
      <p style="font-size:12px;color:#555">Fecha: ${d.toLocaleDateString('es-CO')}</p>
      ${order.notes?`<p style="font-size:12px;color:#555">Notas: ${order.notes}</p>`:''}
      <table>
        <tr><th>Producto</th><th>P. Unit.</th><th>Cant.</th><th>Subtotal</th></tr>
        ${(order.items||[]).map(i=>`<tr><td>${i.name}</td><td>${this.fmt(i.price)}</td><td>${i.qty}</td><td>${this.fmt(i.price*i.qty)}</td></tr>`).join('')}
      </table>
      <div class="total">TOTAL: ${this.fmt(order.total)}</div>
      <div class="footer">Generado con VendePro</div></body></html>`);
    w.document.close(); setTimeout(()=>w.print(),300);
  },

  exportPDF() {
    const order=state.currentDetailOrder; if(!order) return;
    if(typeof window.jspdf==='undefined'){this.toast('Cargando PDF...','');setTimeout(()=>this.exportPDF(),800);return;}
    const {jsPDF}=window.jspdf;
    const doc=new jsPDF({unit:'mm',format:'a4'});
    const d=this._d(order);
    doc.setFillColor(249,115,22); doc.rect(0,0,210,28,'F');
    doc.setFontSize(18);doc.setFont('helvetica','bold');doc.setTextColor(255,255,255);
    doc.text('VendePro',14,12);
    doc.setFontSize(9);doc.setFont('helvetica','normal');doc.text('Sistema de Pedidos para Proveedores',14,20);
    doc.setTextColor(30,30,30);
    doc.setFontSize(14);doc.setFont('helvetica','bold');doc.text(`Pedido: ${order.clientName}`,14,40);
    doc.setFontSize(9);doc.setFont('helvetica','normal');doc.setTextColor(120,120,120);
    doc.text(`Fecha: ${d.toLocaleDateString('es-CO')} ${d.toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'})}`,14,48);
    if(order.notes) doc.text(`Notas: ${order.notes}`,14,54);
    let y=order.notes?62:56;
    doc.setFillColor(245,245,245);doc.rect(14,y,182,7,'F');
    doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(80,80,80);
    doc.text('Producto',16,y+5);doc.text('P.Unit.',110,y+5);doc.text('Cant.',140,y+5);doc.text('Subtotal',165,y+5);
    y+=9;doc.setFont('helvetica','normal');doc.setTextColor(30,30,30);
    (order.items||[]).forEach((item,idx)=>{
      if(idx%2===0){doc.setFillColor(250,250,250);doc.rect(14,y-2,182,7,'F');}
      doc.text(item.name.substring(0,38),16,y+3.5);
      doc.text(this.fmt(item.price),110,y+3.5);
      doc.text(String(item.qty),142,y+3.5);
      doc.text(this.fmt(item.price*item.qty),165,y+3.5);
      doc.setDrawColor(230,230,230);doc.line(14,y+5,196,y+5);
      y+=8;
    });
    y+=3;
    doc.setFillColor(249,115,22);doc.rect(110,y,86,11,'F');
    doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(255,255,255);
    doc.text('TOTAL:',114,y+7.5);doc.text(this.fmt(order.total),155,y+7.5);
    doc.setFontSize(7);doc.setTextColor(180,180,180);
    doc.text('Generado con VendePro',105,285,{align:'center'});
    doc.save(`pedido_${order.clientName.replace(/\s+/g,'_')}.pdf`);
    this.toast('✅ PDF generado','success');
  },

  /* ── MODAL ── */
  _openModal(title, body) {
    document.getElementById('modal-title').textContent=title;
    document.getElementById('modal-body').innerHTML=body;
    document.getElementById('modal').classList.remove('hidden');
  },
  closeModal() {
    document.getElementById('modal').classList.add('hidden');
    document.getElementById('modal-body').innerHTML='';
  },

  /* ── UTILS ── */
  _set(id, val) { const el=document.getElementById(id); if(el) el.textContent=val; },
  _d(o)  { return o.date?.toDate ? o.date.toDate() : new Date(o.date||Date.now()); },

  fmt(n) {
    return new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',minimumFractionDigits:0,maximumFractionDigits:0}).format(n||0);
  },
  fmtShort(n) {
    if(n>=1000000) return '$'+(n/1000000).toFixed(1)+'M';
    if(n>=1000)    return '$'+Math.round(n/1000)+'k';
    return '$'+Math.round(n);
  },
  toast(msg, type='') {
    const t=document.getElementById('toast'); if(!t) return;
    t.textContent=msg; t.className='toast'+(type?' '+type:'');
    t.classList.remove('hidden');
    clearTimeout(this._tt);
    this._tt=setTimeout(()=>t.classList.add('hidden'),3000);
  },
};

document.addEventListener('DOMContentLoaded', ()=>App.init());