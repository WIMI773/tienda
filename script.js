/* ═══════════════════════════════════════
   VENDEPRO — script.js
═══════════════════════════════════════ */
'use strict';

/* ─── STORAGE ── */
const Store = {
  get:    (k, d = null) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set:    (k, v)        => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  remove: (k)           => { localStorage.removeItem(k); }
};

/* ─── PRODUCTOS CON IMÁGENES REALES (Unsplash) ── */
const DEFAULT_PRODUCTS = [
  { id:'p1',  name:'Coca-Cola 600ml',         price:3500,  sku:'CC-600',  img:'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=300&q=80' },
  { id:'p2',  name:'Agua Natural 1L',          price:1500,  sku:'AG-1L',   img:'https://images.unsplash.com/photo-1564419320461-6870880221ad?w=300&q=80' },
  { id:'p3',  name:'Papas Fritas',             price:4500,  sku:'PAP-OR',  img:'https://images.unsplash.com/photo-1621447504864-d8686e12698c?w=300&q=80' },
  { id:'p4',  name:'Chocolate de Leche',       price:5000,  sku:'CHO-LE',  img:'https://images.unsplash.com/photo-1511381939415-e44015466834?w=300&q=80' },
  { id:'p5',  name:'Galletas de Vainilla',     price:3800,  sku:'GAL-VA',  img:'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=300&q=80' },
  { id:'p6',  name:'Leche Entera 1L',          price:4200,  sku:'LEC-1L',  img:'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=300&q=80' },
  { id:'p7',  name:'Jabón de Tocador',         price:3200,  sku:'JAB-TO',  img:'https://images.unsplash.com/photo-1584305574647-0cc949a2bb9f?w=300&q=80' },
  { id:'p8',  name:'Pan de Caja Blanco',       price:7500,  sku:'PAN-BL',  img:'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300&q=80' },
  { id:'p9',  name:'Huevo (12 piezas)',         price:12000, sku:'HUE-12',  img:'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=300&q=80' },
  { id:'p10', name:'Frijoles Negros 500g',      price:5500,  sku:'FRJ-NG',  img:'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300&q=80' },
  { id:'p11', name:'Arroz Blanco 1kg',          price:4800,  sku:'ARR-BL',  img:'https://images.unsplash.com/photo-1536304993881-ff86e0c9c2c6?w=300&q=80' },
  { id:'p12', name:'Café Molido 250g',          price:14000, sku:'CAF-MO',  img:'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=300&q=80' },
  { id:'p13', name:'Aceite Vegetal 900ml',      price:18000, sku:'ACE-VG',  img:'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=300&q=80' },
  { id:'p14', name:'Azúcar Refinada 1kg',       price:4500,  sku:'AZU-1K',  img:'https://images.unsplash.com/photo-1568347877321-f8935c7dc5e4?w=300&q=80' },
  { id:'p15', name:'Detergente Líquido 500ml',  price:8500,  sku:'DET-LQ',  img:'https://images.unsplash.com/photo-1563453392212-326f5e854473?w=300&q=80' },
  { id:'p16', name:'Papel Higiénico x4',        price:9000,  sku:'PAP-HG',  img:'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=300&q=80' },
];

const DEFAULT_CLIENTS = [
  { id:'c1', name:'Tienda Doña Rosa',   address:'Calle 5 de Mayo #23, Col. Centro' },
  { id:'c2', name:'Abarrotes El Chavo', address:'Av. Hidalgo #102, Col. Obrera'    },
  { id:'c3', name:'Minisuper Lupita',   address:'Calle Morelos #67, Col. Jardines' },
];

/* ─── STATE ── */
let state = {
  currentOrder: { clientId:'', items:[], notes:'' },
  currentDetailOrder: null,
};

/* ════════════════════════════════════════
   APP
════════════════════════════════════════ */
const App = {

  /* ── INIT ── */
  init() {
    if (!Store.get('vp_products')) Store.set('vp_products', DEFAULT_PRODUCTS);
    if (!Store.get('vp_clients'))  Store.set('vp_clients',  DEFAULT_CLIENTS);
    if (!Store.get('vp_orders'))   Store.set('vp_orders',   []);
    if (!Store.get('vp_users'))    Store.set('vp_users',    [{ user:'admin', pass:'1234' }]);

    // index.html es solo dashboard — inicializar directamente
    this.renderProducts();
    this.renderClients();
    this.renderHistory();
    this.populateClientSelects();
    this.updateCartBadge();
    this.showView('home');
    this.renderHome();

    document.addEventListener('click', e => {
      if (!e.target.closest('.product-search-wrap')) {
        document.getElementById('order-product-dropdown').classList.add('hidden');
      }
    });
  },

  logout() {
    Store.remove('vp_session');
    window.location.href = 'index.html';
  },

  /* ── VIEWS ── */
  showView(name) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.getElementById('view-' + name)?.classList.add('active');
    document.querySelector(`.tab[data-view="${name}"]`)?.classList.add('active');
    // Re-render home when navigating to it
    if (name === 'home') this.renderHome();
  },

  /* ── SIDEBAR ── */
  toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebar-overlay').classList.toggle('show');
  },
  closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('show');
  },

  /* ════════════════════════════════
     HOME
  ════════════════════════════════ */
  renderHome() {
    // Greeting
    const hour = new Date().getHours();
    const greetings = ['Buenas noches,', 'Buenos días,', 'Buenos días,', 'Buenas tardes,', 'Buenas tardes,'];
    const idx = hour < 5 ? 0 : hour < 12 ? 1 : hour < 14 ? 2 : hour < 20 ? 3 : 4;
    // Simplified: morning 6-11, afternoon 12-19, night 20+
    const g = hour >= 6 && hour < 12 ? 'Buenos días,' : hour >= 12 && hour < 20 ? 'Buenas tardes,' : 'Buenas noches,';
    document.getElementById('home-greeting').textContent = g;

    const session = Store.get('vp_session');
    document.getElementById('home-username').textContent = session?.user || 'Proveedor';

    const now = new Date();
    document.getElementById('home-date').textContent = now.toLocaleDateString('es-MX', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });

    // Stats
    const orders   = Store.get('vp_orders', []);
    const clients  = this.getClients();
    const products = this.getProducts();

    const today = now.toDateString();
    const todayOrders  = orders.filter(o => new Date(o.date).toDateString() === today);
    const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);

    document.getElementById('stat-orders').textContent   = todayOrders.length;
    document.getElementById('stat-revenue').textContent  = this.fmtShort(todayRevenue);
    document.getElementById('stat-clients').textContent  = clients.length;
    document.getElementById('stat-products').textContent = products.length;

    // Recent orders (last 5)
    const recentEl = document.getElementById('home-recent-orders');
    const recent   = orders.slice(0, 5);
    if (!recent.length) {
      recentEl.innerHTML = '<div class="empty-state">Aún no hay pedidos. ¡Crea el primero! 📋</div>';
    } else {
      recentEl.innerHTML = recent.map(o => {
        const d = new Date(o.date);
        const dateStr = d.toLocaleDateString('es-MX', { day:'2-digit', month:'short' });
        const timeStr = d.toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit' });
        return `
          <div class="home-recent-card" onclick="App.openOrderDetail('${o.id}')">
            <div class="home-recent-left">
              <div class="store-name">🏪 ${o.clientName}</div>
              <div class="order-date">${dateStr} · ${timeStr} · ${o.items.length} producto${o.items.length !== 1 ? 's':''}</div>
            </div>
            <div class="home-recent-right">${this.fmt(o.total)}</div>
          </div>
        `;
      }).join('');
    }

    // Top products
    const topEl    = document.getElementById('home-top-products');
    const countMap = {};
    orders.forEach(o => o.items.forEach(i => {
      countMap[i.productId] = (countMap[i.productId] || 0) + i.qty;
    }));
    const sorted = Object.entries(countMap).sort((a,b) => b[1] - a[1]).slice(0, 5);
    const maxCount = sorted[0]?.[1] || 1;

    if (!sorted.length) {
      topEl.innerHTML = '<div class="empty-state">Aún no hay datos de ventas 📊</div>';
    } else {
      topEl.innerHTML = sorted.map(([pid, count]) => {
        const prod = products.find(p => p.id === pid);
        if (!prod) return '';
        const pct = Math.round((count / maxCount) * 100);
        return `
          <div class="top-product-row">
            <img class="top-product-img" src="${prod.img}" alt="${prod.name}"
                 onerror="this.style.display='none'" loading="lazy" />
            <span class="top-product-name">${prod.name}</span>
            <span class="top-product-count">${count} uds</span>
            <div class="top-product-bar-wrap">
              <div class="top-product-bar" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }
  },

  /* ════════════════════════════════
     PRODUCTS
  ════════════════════════════════ */
  getProducts() { return Store.get('vp_products', []); },
  saveProducts(p) { Store.set('vp_products', p); },

  renderProducts(filter = '') {
    const grid  = document.getElementById('products-grid');
    const prods = this.getProducts().filter(p =>
      p.name.toLowerCase().includes(filter.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(filter.toLowerCase())
    );
    if (!prods.length) {
      grid.innerHTML = '<div class="empty-state">No se encontraron productos 🔍</div>';
      return;
    }
    grid.innerHTML = prods.map(p => `
      <div class="product-card">
        ${p.img
          ? `<img class="product-img" src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.parentElement.querySelector('.product-img-placeholder').style.display='flex';this.style.display='none'" /><div class="product-img-placeholder" style="display:none">📦</div>`
          : `<div class="product-img-placeholder">📦</div>`
        }
        <div class="product-info">
          <div class="product-name" title="${p.name}">${p.name}</div>
          <div class="product-sku">${p.sku || ''}</div>
          <div class="product-price">${this.fmt(p.price)}</div>
          <div class="product-actions">
            <button class="btn-add" onclick="App.addToOrder('${p.id}')">+ Agregar</button>
            <button class="btn-edit-prod" onclick="App.openEditProduct('${p.id}')" title="Editar">✏️</button>
          </div>
        </div>
      </div>
    `).join('');
  },

  filterProducts() {
    this.renderProducts(document.getElementById('product-search').value);
  },

  openAddProduct() {
    document.getElementById('modal-title').textContent = '➕ Nuevo Producto';
    document.getElementById('modal-body').innerHTML = this.productForm();
    document.getElementById('modal').classList.remove('hidden');
  },

  openEditProduct(id) {
    const p = this.getProducts().find(x => x.id === id);
    if (!p) return;
    document.getElementById('modal-title').textContent = '✏️ Editar Producto';
    document.getElementById('modal-body').innerHTML = this.productForm(p);
    document.getElementById('modal').classList.remove('hidden');
  },

  productForm(p = {}) {
    const priceVal = p.price ? String(p.price) : '';
    return `
      <div class="form-group">
        <label>Nombre del producto</label>
        <input type="text" id="pf-name" value="${p.name || ''}" placeholder="Ej: Coca-Cola 600ml" />
      </div>
      <div class="form-group">
        <label>Precio en pesos colombianos</label>
        <input type="text" id="pf-price"
          value="${priceVal}"
          placeholder="Ej: 29000"
          inputmode="numeric"
          oninput="this.value=this.value.replace(/[^0-9]/g,''); App.previewPrice()"
          style="font-size:1.05rem;font-weight:700"
        />
        <small id="pf-price-preview" style="color:#f97316;font-weight:700;font-size:0.85rem;margin-top:4px;display:block">
          ${p.price ? new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',minimumFractionDigits:0}).format(p.price) : ''}
        </small>
      </div>
      <div class="form-group">
        <label>SKU / Código</label>
        <input type="text" id="pf-sku" value="${p.sku || ''}" placeholder="Ej: CC-600" />
      </div>
      <div class="form-group">
        <label>URL de imagen</label>
        <input type="text" id="pf-img" value="${p.img || ''}" placeholder="https://..." oninput="App.previewImg()" />
        <div id="pf-img-preview" style="margin-top:0.5rem">
          ${p.img ? `<img src="${p.img}" style="width:80px;height:80px;object-fit:cover;border-radius:8px" />` : ''}
        </div>
        <p style="font-size:0.72rem;color:var(--c-text-muted);margin-top:0.3rem">Puedes usar links de Unsplash, Google o cualquier imagen directa</p>
      </div>
      <div style="display:flex;gap:0.7rem;margin-top:0.5rem">
        ${p.id ? `<button class="btn-secondary" style="flex:1;background:#fef2f2;color:#dc2626;border-color:#fecaca" onclick="App.deleteProduct('${p.id}')">🗑️ Eliminar</button>` : ''}
        <button class="btn-primary" style="flex:2" onclick="App.saveProduct('${p.id || ''}')">💾 Guardar</button>
      </div>
    `;
  },

  previewImg() {
    const url = document.getElementById('pf-img').value.trim();
    const prev = document.getElementById('pf-img-preview');
    if (url) {
      prev.innerHTML = `<img src="${url}" style="width:80px;height:80px;object-fit:cover;border-radius:8px" onerror="this.alt='Imagen no válida'" />`;
    } else {
      prev.innerHTML = '';
    }
  },

  previewPrice() {
    const val = parseInt(document.getElementById('pf-price').value.replace(/[^0-9]/g,''), 10);
    const prev = document.getElementById('pf-price-preview');
    if (prev) {
      prev.textContent = val > 0 ? new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',minimumFractionDigits:0}).format(val) : '';
    }
  },

  saveProduct(id) {
    const name  = document.getElementById('pf-name').value.trim();
    const price = parseInt(document.getElementById('pf-price').value.replace(/[^0-9]/g,''), 10);
    const sku   = document.getElementById('pf-sku').value.trim();
    const img   = document.getElementById('pf-img').value.trim();
    if (!name || isNaN(price) || price <= 0) { this.toast('Ingresa un precio válido (ej: 29000)', 'error'); return; }

    const prods = this.getProducts();
    if (id) {
      const i = prods.findIndex(p => p.id === id);
      if (i !== -1) prods[i] = { ...prods[i], name, price, sku, img };
    } else {
      prods.push({ id: 'p' + Date.now(), name, price, sku, img });
    }
    this.saveProducts(prods);
    // Cerrar modal primero, luego re-renderizar TODO
    document.getElementById('modal').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
    // Forzar re-render inmediato
    this.renderProducts();
    this.renderHome();
    this.toast(id ? 'Producto actualizado ✅' : 'Producto creado ✅', 'success');
  },

  resetProducts() {
    if (!confirm('¿Restablecer los productos de ejemplo? Esto reemplazará todos los productos actuales.')) return;
    Store.set('vp_products', DEFAULT_PRODUCTS);
    this.renderProducts();
    this.renderHome();
    this.toast('Productos restablecidos ✅', 'success');
  },

  deleteProduct(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    this.saveProducts(this.getProducts().filter(p => p.id !== id));
    document.getElementById('modal').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
    this.renderProducts();
    this.renderHome();
    this.toast('Producto eliminado', 'success');
  },

  /* ════════════════════════════════
     CLIENTS
  ════════════════════════════════ */
  getClients() { return Store.get('vp_clients', []); },
  saveClients(c) { Store.set('vp_clients', c); },

  renderClients() {
    const list    = document.getElementById('clients-list');
    const clients = this.getClients();
    if (!clients.length) { list.innerHTML = '<div class="empty-state">No hay tiendas registradas 🏪</div>'; return; }
    list.innerHTML = clients.map(c => `
      <div class="client-card">
        <div class="client-avatar">${c.name.charAt(0).toUpperCase()}</div>
        <div class="client-info">
          <div class="client-name">${c.name}</div>
          <div class="client-address">${c.address || 'Sin dirección'}</div>
        </div>
        <div class="client-actions">
          <button class="btn-sm" onclick="App.openEditClient('${c.id}')">✏️</button>
          <button class="btn-sm" onclick="App.quickOrder('${c.id}')">📋</button>
        </div>
      </div>
    `).join('');
  },

  openAddClient() {
    document.getElementById('modal-title').textContent = '🏪 Nueva Tienda';
    document.getElementById('modal-body').innerHTML = this.clientForm();
    document.getElementById('modal').classList.remove('hidden');
  },

  openEditClient(id) {
    const c = this.getClients().find(x => x.id === id);
    if (!c) return;
    document.getElementById('modal-title').textContent = '✏️ Editar Tienda';
    document.getElementById('modal-body').innerHTML = this.clientForm(c);
    document.getElementById('modal').classList.remove('hidden');
  },

  clientForm(c = {}) {
    return `
      <div class="form-group">
        <label>Nombre de la tienda</label>
        <input type="text" id="cf-name" value="${c.name || ''}" placeholder="Ej: Abarrotes El Chavo" />
      </div>
      <div class="form-group">
        <label>Dirección</label>
        <input type="text" id="cf-address" value="${c.address || ''}" placeholder="Ej: Calle 5 de Mayo #23" />
      </div>
      <div class="form-group">
        <label>Teléfono (opcional)</label>
        <input type="tel" id="cf-phone" value="${c.phone || ''}" placeholder="55 1234 5678" />
      </div>
      <div style="display:flex;gap:0.7rem;margin-top:0.5rem">
        ${c.id ? `<button class="btn-secondary" style="flex:1;background:rgba(239,68,68,0.12);color:#fca5a5;border-color:rgba(239,68,68,0.3)" onclick="App.deleteClient('${c.id}')">🗑️</button>` : ''}
        <button class="btn-primary" style="flex:2" onclick="App.saveClient('${c.id || ''}')">💾 Guardar</button>
      </div>
    `;
  },

  saveClient(id) {
    const name    = document.getElementById('cf-name').value.trim();
    const address = document.getElementById('cf-address').value.trim();
    const phone   = document.getElementById('cf-phone').value.trim();
    if (!name) { this.toast('Ingresa el nombre de la tienda', 'error'); return; }
    const clients = this.getClients();
    if (id) {
      const i = clients.findIndex(c => c.id === id);
      if (i !== -1) clients[i] = { ...clients[i], name, address, phone };
    } else {
      clients.push({ id: 'c' + Date.now(), name, address, phone });
    }
    this.saveClients(clients);
    this.closeModal();
    this.renderClients();
    this.populateClientSelects();
    this.toast('Tienda guardada ✅', 'success');
  },

  deleteClient(id) {
    if (!confirm('¿Eliminar esta tienda?')) return;
    this.saveClients(this.getClients().filter(c => c.id !== id));
    this.closeModal();
    this.renderClients();
    this.populateClientSelects();
    this.toast('Tienda eliminada', 'success');
  },

  populateClientSelects() {
    const clients = this.getClients();
    const opts = '<option value="">— Selecciona una tienda —</option>' +
      clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    document.getElementById('order-client').innerHTML = opts;
    if (state.currentOrder.clientId) document.getElementById('order-client').value = state.currentOrder.clientId;
    const hf = document.getElementById('history-filter');
    hf.innerHTML = '<option value="">Todas las tiendas</option>' +
      clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  },

  quickOrder(clientId) {
    state.currentOrder.clientId = clientId;
    this.showView('new-order');
    document.getElementById('order-client').value = clientId;
    this.renderOrderItems();
  },

  /* ════════════════════════════════
     ORDERS
  ════════════════════════════════ */
  addToOrder(productId) {
    const prod = this.getProducts().find(p => p.id === productId);
    if (!prod) return;
    const items    = state.currentOrder.items;
    const existing = items.find(i => i.productId === productId);
    if (existing) {
      existing.qty++;
    } else {
      items.push({ productId, name: prod.name, price: prod.price, img: prod.img || '', qty: 1 });
    }
    this.renderOrderItems();
    this.updateCartBadge();
    this.updateCartPanel();
    this.toast(`${prod.name} agregado`, 'success');
  },

  updateQty(productId, delta) {
    const items = state.currentOrder.items;
    const i     = items.findIndex(x => x.productId === productId);
    if (i === -1) return;
    items[i].qty = Math.max(0, items[i].qty + delta);
    if (items[i].qty === 0) items.splice(i, 1);
    this.renderOrderItems();
    this.updateCartBadge();
    this.updateCartPanel();
  },

  removeFromOrder(productId) {
    state.currentOrder.items = state.currentOrder.items.filter(i => i.productId !== productId);
    this.renderOrderItems();
    this.updateCartBadge();
    this.updateCartPanel();
  },

  getOrderTotal() {
    return state.currentOrder.items.reduce((s, i) => s + i.price * i.qty, 0);
  },

  renderOrderItems() {
    const list     = document.getElementById('order-items-list');
    const clientId = document.getElementById('order-client').value;
    state.currentOrder.clientId = clientId;
    if (!state.currentOrder.items.length) {
      list.innerHTML = '<div class="empty-state">Agrega productos desde el buscador o desde el catálogo 📦</div>';
      document.getElementById('order-total').textContent = '$0.00';
      return;
    }
    list.innerHTML = state.currentOrder.items.map(item => `
      <div class="order-item">
        ${item.img
          ? `<img class="order-item-img" src="${item.img}" alt="${item.name}" loading="lazy" onerror="this.style.display='none'" />`
          : `<div class="order-item-img" style="display:flex;align-items:center;justify-content:center;font-size:1.4rem">📦</div>`}
        <div class="order-item-info">
          <div class="order-item-name">${item.name}</div>
          <div class="order-item-price">${this.fmt(item.price)} c/u</div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" onclick="App.updateQty('${item.productId}', -1)">−</button>
          <span class="qty-value">${item.qty}</span>
          <button class="qty-btn" onclick="App.updateQty('${item.productId}', 1)">+</button>
        </div>
        <div class="order-item-total">${this.fmt(item.price * item.qty)}</div>
        <button class="btn-remove-item" onclick="App.removeFromOrder('${item.productId}')">✕</button>
      </div>
    `).join('');
    document.getElementById('order-total').textContent = this.fmt(this.getOrderTotal());
  },

  clearOrder() {
    if (state.currentOrder.items.length && !confirm('¿Limpiar el pedido actual?')) return;
    state.currentOrder = { clientId:'', items:[], notes:'' };
    document.getElementById('order-client').value = '';
    document.getElementById('order-notes').value  = '';
    this.renderOrderItems();
    this.updateCartBadge();
    this.updateCartPanel();
  },

  saveOrder() {
    const clientId = document.getElementById('order-client')?.value || state.currentOrder.clientId;
    const notes    = document.getElementById('order-notes')?.value  || '';
    if (!clientId) { this.toast('Selecciona una tienda primero', 'error'); return; }
    if (!state.currentOrder.items.length) { this.toast('Agrega al menos un producto', 'error'); return; }

    const client = this.getClients().find(c => c.id === clientId);
    const orders = Store.get('vp_orders', []);
    const order  = {
      id: 'ord_' + Date.now(),
      clientId,
      clientName: client?.name || 'Sin nombre',
      items: [...state.currentOrder.items],
      total: this.getOrderTotal(),
      notes,
      date: new Date().toISOString(),
      status: 'guardado',
    };
    orders.unshift(order);
    Store.set('vp_orders', orders);
    this.clearOrder();
    this.closeCart();
    this.renderHistory();
    this.toast('✅ Pedido guardado correctamente', 'success');
    this.showView('history');
  },

  filterOrderProducts() {
    const q        = document.getElementById('order-product-search').value.trim().toLowerCase();
    const dropdown = document.getElementById('order-product-dropdown');
    if (!q) { dropdown.classList.add('hidden'); return; }
    const results = this.getProducts().filter(p =>
      p.name.toLowerCase().includes(q) || (p.sku||'').toLowerCase().includes(q)
    ).slice(0, 8);
    if (!results.length) { dropdown.classList.add('hidden'); return; }
    dropdown.innerHTML = results.map(p => `
      <div class="product-dropdown-item"
           onclick="App.addToOrder('${p.id}');document.getElementById('order-product-search').value='';document.getElementById('order-product-dropdown').classList.add('hidden')">
        ${p.img
          ? `<img class="pdi-img" src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.style.display='none'" />`
          : `<div class="pdi-img" style="display:flex;align-items:center;justify-content:center;font-size:1.2rem;background:var(--c-surface2)">📦</div>`}
        <span class="pdi-name">${p.name}</span>
        <span class="pdi-price">${this.fmt(p.price)}</span>
      </div>
    `).join('');
    dropdown.classList.remove('hidden');
  },

  /* ════════════════════════════════
     HISTORY
  ════════════════════════════════ */
  getOrders() { return Store.get('vp_orders', []); },

  renderHistory() {
    const list   = document.getElementById('history-list');
    const filter = document.getElementById('history-filter')?.value || '';
    let orders   = this.getOrders();
    if (filter) orders = orders.filter(o => o.clientId === filter);
    if (!orders.length) { list.innerHTML = '<div class="empty-state">No hay pedidos aún. ¡Crea el primero! 📋</div>'; return; }
    list.innerHTML = orders.map(o => {
      const d       = new Date(o.date);
      const dateStr = d.toLocaleDateString('es-MX', { day:'2-digit', month:'short', year:'numeric' });
      const timeStr = d.toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit' });
      const preview = o.items.map(i => `${i.qty}x ${i.name}`).join(', ');
      return `
        <div class="history-card" onclick="App.openOrderDetail('${o.id}')">
          <div class="history-card-top">
            <div class="history-store">🏪 ${o.clientName}</div>
            <div class="history-total">${this.fmt(o.total)}</div>
          </div>
          <div class="history-meta">
            <span>📅 ${dateStr}</span><span>🕐 ${timeStr}</span>
            <span class="badge badge-success">${o.items.length} prod.</span>
          </div>
          <div class="history-items-preview">${preview}</div>
        </div>
      `;
    }).join('');
  },

  /* ════════════════════════════════
     CART
  ════════════════════════════════ */
  openCart() {
    this.updateCartPanel();
    document.getElementById('cart-panel').classList.remove('hidden');
    document.getElementById('cart-panel').classList.add('open');
    document.getElementById('cart-overlay').classList.add('show');
  },
  closeCart() {
    document.getElementById('cart-panel').classList.remove('open');
    document.getElementById('cart-overlay').classList.remove('show');
    setTimeout(() => document.getElementById('cart-panel').classList.add('hidden'), 300);
  },
  updateCartBadge() {
    document.getElementById('cart-count').textContent =
      state.currentOrder.items.reduce((s, i) => s + i.qty, 0);
  },
  updateCartPanel() {
    const clientId = state.currentOrder.clientId || document.getElementById('order-client')?.value || '';
    const client   = this.getClients().find(c => c.id === clientId);
    document.getElementById('cart-client-info').textContent =
      client ? `🏪 ${client.name}` : '⚠️ Sin tienda seleccionada';

    const items    = state.currentOrder.items;
    const cartItems = document.getElementById('cart-items');
    if (!items.length) {
      cartItems.innerHTML = '<div class="empty-state">El pedido está vacío</div>';
      document.getElementById('cart-total-amount').textContent = '$0.00';
      return;
    }
    cartItems.innerHTML = items.map(item => `
      <div class="order-item">
        ${item.img
          ? `<img class="order-item-img" src="${item.img}" alt="${item.name}" loading="lazy" onerror="this.style.display='none'" />`
          : `<div class="order-item-img" style="display:flex;align-items:center;justify-content:center;font-size:1.4rem">📦</div>`}
        <div class="order-item-info">
          <div class="order-item-name">${item.name}</div>
          <div class="order-item-price">${this.fmt(item.price)} c/u</div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" onclick="App.updateQty('${item.productId}', -1)">−</button>
          <span class="qty-value">${item.qty}</span>
          <button class="qty-btn" onclick="App.updateQty('${item.productId}', 1)">+</button>
        </div>
        <div class="order-item-total">${this.fmt(item.price * item.qty)}</div>
      </div>
    `).join('');
    document.getElementById('cart-total-amount').textContent = this.fmt(this.getOrderTotal());
  },

  /* ════════════════════════════════
     ORDER DETAIL & PDF
  ════════════════════════════════ */
  openOrderDetail(orderId) {
    const order = this.getOrders().find(o => o.id === orderId);
    if (!order) return;
    state.currentDetailOrder = order;
    const d       = new Date(order.date);
    const dateStr = d.toLocaleDateString('es-MX', { day:'2-digit', month:'long', year:'numeric' });
    const timeStr = d.toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit' });
    document.getElementById('order-detail-body').innerHTML = `
      <div class="order-detail-header">
        <div>
          <div class="order-detail-title">🏪 ${order.clientName}</div>
          <div class="order-detail-meta">ID: ${order.id}</div>
        </div>
        <div style="text-align:right">
          <div class="order-detail-meta">📅 ${dateStr}</div>
          <div class="order-detail-meta">🕐 ${timeStr}</div>
        </div>
      </div>
      <table class="order-detail-table">
        <thead><tr><th>Producto</th><th>P.Unit</th><th>Cant.</th><th>Subtotal</th></tr></thead>
        <tbody>
          ${order.items.map(i => `
            <tr>
              <td style="display:flex;align-items:center;gap:8px">
                ${i.img ? `<img src="${i.img}" style="width:32px;height:32px;border-radius:6px;object-fit:cover" onerror="this.style.display='none'" />` : ''}
                ${i.name}
              </td>
              <td>${this.fmt(i.price)}</td>
              <td>${i.qty}</td>
              <td>${this.fmt(i.price * i.qty)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${order.notes ? `<p style="font-size:0.82rem;color:var(--c-text-muted);margin-bottom:0.8rem">📝 ${order.notes}</p>` : ''}
      <div class="order-detail-total"><span>TOTAL</span><span>${this.fmt(order.total)}</span></div>
      <div style="margin-top:1rem">
        <button class="btn-secondary" style="font-size:0.8rem;width:100%;background:rgba(239,68,68,0.12);color:#fca5a5;border-color:rgba(239,68,68,0.3)" onclick="App.deleteOrder('${order.id}')">🗑️ Eliminar pedido</button>
      </div>
    `;
    document.getElementById('order-detail-modal').classList.remove('hidden');
  },

  closeOrderDetail() {
    document.getElementById('order-detail-modal').classList.add('hidden');
    state.currentDetailOrder = null;
  },

  deleteOrder(orderId) {
    if (!confirm('¿Eliminar este pedido?')) return;
    Store.set('vp_orders', this.getOrders().filter(o => o.id !== orderId));
    this.closeOrderDetail();
    this.renderHistory();
    this.toast('Pedido eliminado', 'success');
  },

  printOrder() {
    const order = state.currentDetailOrder;
    if (!order) return;
    const d       = new Date(order.date);
    const printWin = window.open('', '_blank');
    printWin.document.write(`
      <!DOCTYPE html><html><head>
      <meta charset="UTF-8"><title>Pedido ${order.clientName}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
        h1 { font-size: 20px; margin-bottom: 4px; }
        p  { font-size: 13px; color: #555; margin: 2px 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 13px; }
        th { background: #f5f5f5; }
        .total { text-align: right; margin-top: 16px; font-size: 18px; font-weight: bold; }
        .footer { margin-top: 32px; font-size: 11px; color: #aaa; text-align: center; }
      </style></head><body>
      <h1>Pedido — ${order.clientName}</h1>
      <p>Fecha: ${d.toLocaleDateString('es-MX')}</p>
      <p>ID: ${order.id}</p>
      ${order.notes ? `<p>Notas: ${order.notes}</p>` : ''}
      <table>
        <tr><th>Producto</th><th>P. Unit.</th><th>Cant.</th><th>Subtotal</th></tr>
        ${order.items.map(i => `<tr><td>${i.name}</td><td>${this.fmt(i.price)}</td><td>${i.qty}</td><td>${this.fmt(i.price*i.qty)}</td></tr>`).join('')}
      </table>
      <div class="total">TOTAL: ${this.fmt(order.total)}</div>
      <div class="footer">Generado con VendePro</div>
      </body></html>
    `);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => printWin.print(), 300);
  },

  exportPDF() {
    const order = state.currentDetailOrder;
    if (!order) return;
    if (typeof window.jspdf === 'undefined' && typeof jsPDF === 'undefined') {
      this.toast('Cargando PDF...', '');
      setTimeout(() => this.exportPDF(), 800);
      return;
    }
    const { jsPDF } = window.jspdf || window;
    const doc = new jsPDF({ unit:'mm', format:'a4' });
    const d   = new Date(order.date);

    doc.setFillColor(249,115,22);
    doc.rect(0,0,210,30,'F');
    doc.setFontSize(20); doc.setFont('helvetica','bold'); doc.setTextColor(255,255,255);
    doc.text('VendePro', 15, 13);
    doc.setFontSize(10); doc.setFont('helvetica','normal');
    doc.text('Sistema de Pedidos para Proveedores', 15, 22);

    doc.setTextColor(30,30,30);
    doc.setFontSize(16); doc.setFont('helvetica','bold');
    doc.text(`Pedido: ${order.clientName}`, 15, 42);
    doc.setFontSize(9); doc.setFont('helvetica','normal'); doc.setTextColor(100,100,100);
    doc.text(`ID: ${order.id}`, 15, 50);
    doc.text(`Fecha: ${d.toLocaleDateString('es-MX')} ${d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}`, 15, 56);
    if (order.notes) doc.text(`Notas: ${order.notes}`, 15, 62);

    let y = order.notes ? 72 : 66;
    doc.setFillColor(245,245,245);
    doc.rect(15,y,180,8,'F');
    doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor(80,80,80);
    doc.text('Producto',17,y+5.5); doc.text('P.Unit.',110,y+5.5); doc.text('Cant.',140,y+5.5); doc.text('Subtotal',165,y+5.5);
    y += 10;
    doc.setFont('helvetica','normal'); doc.setTextColor(30,30,30);
    order.items.forEach((item,idx) => {
      if (idx%2===0) { doc.setFillColor(252,252,252); doc.rect(15,y-2,180,8,'F'); }
      doc.text(item.name.substring(0,40),17,y+4);
      doc.text(this.fmt(item.price),110,y+4);
      doc.text(String(item.qty),140,y+4);
      doc.text(this.fmt(item.price*item.qty),165,y+4);
      doc.setDrawColor(220,220,220); doc.line(15,y+6,195,y+6);
      y += 9;
    });
    y += 4;
    doc.setFillColor(249,115,22); doc.rect(110,y,85,12,'F');
    doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(255,255,255);
    doc.text('TOTAL:',115,y+8.5); doc.text(this.fmt(order.total),165,y+8.5);
    doc.setFontSize(8); doc.setTextColor(180,180,180);
    doc.text('Generado con VendePro',105,285,{align:'center'});
    doc.save(`pedido_${order.clientName.replace(/\s+/g,'_')}_${d.toLocaleDateString('es-MX').replace(/\//g,'-')}.pdf`);
    this.toast('PDF generado ✅', 'success');
  },

  /* ── MODAL ── */
  closeModal() {
    document.getElementById('modal').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  },

  /* ── UTILS ── */
  fmt(n) {
    return new Intl.NumberFormat('es-CO', { style:'currency', currency:'COP', minimumFractionDigits:0, maximumFractionDigits:0 }).format(n || 0);
  },
  fmtShort(n) {
    if (n >= 1000000) return '$' + (n/1000000).toFixed(1) + 'M';
    if (n >= 1000)    return '$' + (n/1000).toFixed(0) + 'k';
    return '$' + Math.round(n);
  },
  toast(msg, type = '') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className   = 'toast' + (type ? ' ' + type : '');
    t.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.add('hidden'), 2800);
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());