/* =========================================================
   منطق المتجر — عادةً مش محتاج تعدّل هنا
   كل اللي بيتغير (الاسم، الألوان، المنتجات، الشحن) في config.js و products.js
   ========================================================= */
(function () {
  const CFG = STORE_CONFIG, P = STORE_PRODUCTS, CATS = STORE_CATEGORIES;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const money = n => Number(n).toLocaleString('en-US') + ' ' + CFG.currency;
  const CART_KEY = 'store_template_cart_v1';

  const state = {
    cat: 'all',
    q: '',
    sort: 'new',
    cart: load(),
    ship: 'normal',
    gov: null
  };

  /* ---------- الألوان والبيانات ---------- */
  function applyTheme() {
    const c = CFG.colors, r = document.documentElement.style;
    r.setProperty('--accent', c.accent);
    r.setProperty('--accent-dark', c.accentDark);
    r.setProperty('--ink', c.ink);
    r.setProperty('--bg', c.bg);
    r.setProperty('--card', c.card);
    $('#brandName').textContent = CFG.brand.name;
    $('#brandMark').textContent = CFG.brand.mark || CFG.brand.name.trim()[0];
    $('#brandTag').textContent = CFG.brand.tagline;
    $('#footBrand').textContent = CFG.brand.footerName || CFG.brand.name;
    $('#footContact').textContent = 'واتساب: ' + CFG.brand.phone;
    document.title = CFG.brand.name + ' — متجر';
    if (CFG.demo) {
      $('#demoBar').textContent = CFG.demoBarText;
    } else {
      $('#demoBar').classList.add('hidden');
    }
  }

  /* ---------- السلة ---------- */
  function load() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
  }
  function save() { localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); }
  const findP = id => P.find(p => p.id === id);
  const cartCount = () => state.cart.reduce((s, i) => s + i.qty, 0);
  const cartSubtotal = () => state.cart.reduce((s, i) => {
    const p = findP(i.id); return p ? s + p.price * i.qty : s;
  }, 0);

  function addToCart(id, qty) {
    const it = state.cart.find(i => i.id === id);
    if (it) it.qty += qty; else state.cart.push({ id, qty });
    save(); paintCount(); toast('تمت الإضافة للسلة ✓');
  }
  function setQty(id, qty) {
    const it = state.cart.find(i => i.id === id);
    if (!it) return;
    it.qty = Math.max(0, qty);
    if (it.qty === 0) state.cart = state.cart.filter(i => i.id !== id);
    save(); paintCount(); renderCart();
  }
  function paintCount() {
    const n = cartCount();
    const el = $('#cartCount');
    el.textContent = n;
    el.style.display = n ? 'grid' : 'none';
  }

  /* ---------- الأقسام ---------- */
  function renderCats() {
    const counts = {};
    P.forEach(p => counts[p.cat] = (counts[p.cat] || 0) + 1);
    $('#cats').innerHTML = CATS.map(c => {
      const n = c.id === 'all' ? P.length : (counts[c.id] || 0);
      return `<button class="chip ${state.cat === c.id ? 'on' : ''}" data-cat="${c.id}">${c.name}<b>${n}</b></button>`;
    }).join('');
  }

  /* ---------- الشبكة ---------- */
  function visible() {
    let list = P.slice();
    if (state.cat !== 'all') list = list.filter(p => p.cat === state.cat);
    if (state.q) {
      const q = state.q.trim().toLowerCase();
      list = list.filter(p => (p.name + ' ' + (p.desc || '') + ' ' + catName(p.cat)).toLowerCase().includes(q));
    }
    if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (state.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    else list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
    return list;
  }
  const catName = id => (CATS.find(c => c.id === id) || {}).name || '';

  function renderGrid() {
    const list = visible();
    $('#resultCount').textContent = list.length + ' منتج';
    $('#grid').innerHTML = list.map(p => {
      const off = p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
      return `<article class="card" data-id="${p.id}">
        <div class="card-img">
          <img src="${p.img}" alt="${p.name}" loading="lazy">
          ${off ? `<span class="badge">−${off}%</span>` : (p.isNew ? '<span class="badge new">جديد</span>' : '')}
        </div>
        <div class="card-body">
          <span class="card-cat">${catName(p.cat)}</span>
          <h3 class="card-name">${p.name}</h3>
          <div class="price"><b>${money(p.price)}</b>${p.old ? `<s>${money(p.old)}</s>` : ''}</div>
          <button class="add-btn" data-add="${p.id}">أضف للسلة</button>
        </div>
      </article>`;
    }).join('');
    $('#empty').classList.toggle('hidden', list.length > 0);
  }

  /* ---------- طبقات ---------- */
  function openSheet(sel) {
    $('#overlay').classList.add('on');
    $(sel).classList.add('on');
    $(sel).setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeSheets() {
    $('#overlay').classList.remove('on');
    $$('.sheet').forEach(s => { s.classList.remove('on'); s.setAttribute('aria-hidden', 'true'); });
    document.body.style.overflow = '';
  }

  /* ---------- صفحة المنتج ---------- */
  function openProduct(id) {
    const p = findP(id); if (!p) return;
    $('#prodBody').innerHTML = `
      <img class="pimg" src="${p.img}" alt="${p.name}">
      <p class="pcat">${catName(p.cat)}</p>
      <h3 class="pname">${p.name}</h3>
      <div class="price" style="margin-bottom:10px"><b>${money(p.price)}</b>${p.old ? `<s>${money(p.old)}</s>` : ''}</div>
      <p class="pdesc">${p.desc || ''}</p>
      <div class="pmeta"><span>الدفع عند الاستلام</span><span>شحن لكل المحافظات</span><span>استبدال خلال ١٤ يوم</span></div>
      <div class="qty" style="margin-bottom:12px">
        <button data-pq="-1">−</button><span id="pqVal">1</span><button data-pq="1">+</button>
      </div>
      <div class="pcta"><button class="btn primary big" id="pAdd">أضف للسلة — <span id="pAddTotal">${money(p.price)}</span></button></div>`;
    let qty = 1;
    const upd = () => {
      $('#pqVal').textContent = qty;
      $('#pAddTotal').textContent = money(p.price * qty);
    };
    $$('#prodBody [data-pq]').forEach(b => b.onclick = () => {
      qty = Math.max(1, qty + Number(b.dataset.pq)); upd();
    });
    $('#pAdd').onclick = () => { addToCart(p.id, qty); closeSheets(); };
    openSheet('#prodSheet');
  }

  /* ---------- السلة ---------- */
  function renderCart() {
    const body = $('#cartBody'), foot = $('#cartFoot');
    if (!state.cart.length) {
      body.innerHTML = `<div class="empty"><div class="empty-ico"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 6h15l-1.7 9H7.3L6 6Z"/><path d="M6 6 5 3H2"/><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg></div><p>السلة فاضية</p></div>`;
      foot.innerHTML = `<button class="btn ghost" data-close style="width:100%">كمّل تسوق</button>`;
      return;
    }
    body.innerHTML = state.cart.map(i => {
      const p = findP(i.id); if (!p) return '';
      return `<div class="citem">
        <img src="${p.img}" alt="">
        <div class="citem-info">
          <p class="citem-name">${p.name}</p>
          <span class="citem-price">${money(p.price)}</span>
          <div class="citem-actions">
            <div class="qty">
              <button data-q="${p.id}" data-d="-1">−</button>
              <span>${i.qty}</span>
              <button data-q="${p.id}" data-d="1">+</button>
            </div>
            <button class="rm" data-rm="${p.id}">احذف</button>
          </div>
        </div>
      </div>`;
    }).join('');
    const sub = cartSubtotal();
    const freeLeft = CFG.freeShippingOver - sub;
    foot.innerHTML = `
      <div class="sumline"><span>الإجمالي الفرعي</span><b>${money(sub)}</b></div>
      <div class="sumline"><span>الشحن</span><span>يُحدد في الخطوة الجاية</span></div>
      ${freeLeft > 0 ? `<div class="sumline" style="color:var(--accent-dark);font-size:11px"><span>باقي ${money(freeLeft)} وتاخد شحن مجاني</span><span></span></div>` : ''}
      <button class="btn primary big" id="toCheckout" style="margin-top:10px">إتمام الطلب</button>`;
    $('#toCheckout').onclick = openCheckout;
  }

  /* ---------- الشيك أوت ---------- */
  function openCheckout() {
    if (!state.cart.length) { toast('السلة فاضية'); return; }
    closeSheets();
    state.gov = null; state.ship = 'normal';
    const sel = $('#fGov');
    sel.innerHTML = `<option value="">اختر المحافظة</option>` +
      CFG.governorates.map(g => `<option value="${g.name}">${g.name}</option>`).join('');
    $('#shipOpts').innerHTML = `<div class="ship-opt on" style="pointer-events:none"><span class="radio on"></span><div><strong>اختار المحافظة الأول</strong><small>عشان نحسب الشحن</small></div></div>`;
    $('#checkout').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderSummary();
    window.scrollTo(0, 0);
    $('#checkout').scrollTop = 0;
  }
  function closeCheckout() {
    $('#checkout').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function zoneOf(govName) {
    const g = CFG.governorates.find(x => x.name === govName);
    return g ? CFG.zones[g.zone] : null;
  }
  function shippingCost() {
    const z = zoneOf(state.gov);
    if (!z) return 0;
    if (state.ship === 'normal' && CFG.freeShippingOver > 0 && cartSubtotal() >= CFG.freeShippingOver) return 0;
    return state.ship === 'fast' ? z.fast : z.normal;
  }
  function renderShip() {
    const z = zoneOf(state.gov);
    if (!z) return;
    const freeNormal = CFG.freeShippingOver > 0 && cartSubtotal() >= CFG.freeShippingOver;
    const opts = [
      { id: 'normal', name: 'توصيل عادي', cost: freeNormal ? 0 : z.normal, note: z.days + ' · ' + z.label, free: freeNormal },
      { id: 'fast', name: 'توصيل سريع', cost: z.fast, note: '١–٢ يوم عمل' }
    ];
    $('#shipOpts').innerHTML = opts.map(o => `
      <div class="ship-opt ${state.ship === o.id ? 'on' : ''}" data-ship="${o.id}">
        <span class="radio ${state.ship === o.id ? 'on' : ''}"></span>
        <div><strong>${o.name}</strong><small>${o.note}</small></div>
        <b>${o.free ? 'مجاني' : money(o.cost)}</b>
      </div>`).join('');
    $$('#shipOpts [data-ship]').forEach(el => el.onclick = () => {
      state.ship = el.dataset.ship; renderShip(); renderSummary();
    });
  }
  function renderSummary() {
    const sub = cartSubtotal(), sh = shippingCost(), cod = CFG.codFee || 0;
    const total = sub + sh + cod;
    $('#coSummary').innerHTML = `
      <div class="sumline"><span>عدد المنتجات</span><b>${cartCount()}</b></div>
      <div class="sumline"><span>الإجمالي الفرعي</span><b>${money(sub)}</b></div>
      <div class="sumline"><span>الشحن</span><b>${state.gov ? (sh === 0 ? 'مجاني' : money(sh)) : '—'}</b></div>
      ${cod ? `<div class="sumline"><span>رسوم الدفع عند الاستلام</span><b>${money(cod)}</b></div>` : ''}
      <div class="sumline total"><span>الإجمالي</span><b>${money(total)}</b></div>`;
  }

  /* ---------- التحقق والإرسال ---------- */
  function setErr(name, msg) {
    const box = document.querySelector(`[data-err="${name}"]`);
    if (box) box.textContent = msg || '';
    const field = box ? box.closest('.field') : null;
    if (field) field.classList.toggle('invalid', !!msg);
  }
  function validate(f) {
    let ok = true;
    const name = f.name.value.trim(), phone = f.phone.value.trim(),
          addr = f.addr.value.trim(), gov = f.gov.value;
    setErr('name', ''); setErr('phone', ''); setErr('addr', ''); setErr('gov', '');
    if (name.length < 3) { setErr('name', 'اكتب الاسم بالكامل'); ok = false; }
    if (!/^01[0125][0-9]{8}$/.test(phone)) { setErr('phone', 'رقم موبايل مصري صحيح من ١١ رقم'); ok = false; }
    if (!gov) { setErr('gov', 'اختار المحافظة'); ok = false; }
    if (addr.length < 8) { setErr('addr', 'اكتب العنوان بالتفصيل'); ok = false; }
    return ok;
  }

  function orderText(o) {
    const lines = state.cart.map(i => {
      const p = findP(i.id);
      return `• ${p.name} × ${i.qty} = ${money(p.price * i.qty)}`;
    });
    const sub = cartSubtotal(), sh = shippingCost(), total = sub + sh + (CFG.codFee || 0);
    return [
      CFG.whatsappIntro,
      'رقم الطلب: ' + o.no,
      '',
      'الاسم: ' + o.name,
      'الموبايل: ' + o.phone,
      'المحافظة: ' + o.gov,
      'العنوان: ' + o.addr,
      o.notes ? 'ملاحظات: ' + o.notes : '',
      '',
      ...lines,
      '',
      'الإجمالي الفرعي: ' + money(sub),
      'الشحن: ' + (sh === 0 ? 'مجاني' : money(sh)),
      'الإجمالي: ' + money(total),
      'الدفع: عند الاستلام'
    ].filter(Boolean).join('\n');
  }

  function submitOrder(e) {
    e.preventDefault();
    const f = $('#coForm');
    if (!validate(f)) {
      const bad = document.querySelector('.field.invalid');
      if (bad) bad.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('راجع البيانات الناقصة');
      return;
    }
    const o = {
      no: (CFG.demo ? 'DEMO-' : 'ORD-') + Math.floor(1000 + Math.random() * 9000),
      name: f.name.value.trim(), phone: f.phone.value.trim(),
      gov: f.gov.value, addr: f.addr.value.trim(), notes: f.notes.value.trim()
    };
    const text = orderText(o);

    if (!CFG.demo && CFG.brand.whatsapp) {
      window.open('https://wa.me/' + CFG.brand.whatsapp + '?text=' + encodeURIComponent(text), '_blank');
    }
    if (!CFG.demo && CFG.sheetsWebhook) {
      fetch(CFG.sheetsWebhook, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ order: o, items: state.cart, total: cartSubtotal() + shippingCost() }) }).catch(() => {});
    }

    $('#doneIco').innerHTML = '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="' + (CFG.demo ? 'var(--accent)' : '#1f9d55') + '" stroke-width="1.8"><circle cx="12" cy="12" r="9.2"/><path d="m8 12.4 2.6 2.6L16.4 9"/></svg>';
    $('#doneTitle').textContent = CFG.demo ? 'دي نسخة تجريبية' : 'تم استلام طلبك';
    $('#doneText').textContent = CFG.demo
      ? 'الطلب اتبنى بالكامل لكنه مش هيتبعت لأي مكان — ده نموذج عرض بس. في النسخة الحقيقية الطلب بيوصل للمتجر على واتساب وبيتسجل في شيت.'
      : 'هنتواصل معاك على الرقم اللي كتبته لتأكيد الطلب.';
    $('#doneOrder').innerHTML = '<div>رقم الطلب: ' + o.no + '</div><div style="margin-top:4px">الإجمالي: ' + money(cartSubtotal() + shippingCost() + (CFG.codFee || 0)) + '</div>';
    $('#doneModal').classList.remove('hidden');

    state.cart = []; save(); paintCount(); renderCart();
    f.reset(); $('#shipOpts').innerHTML = ''; $('#coSummary').innerHTML = '';
  }

  /* ---------- توست ---------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200);
  }

  /* ---------- الأحداث ---------- */
  function bind() {
    $('#cats').addEventListener('click', e => {
      const b = e.target.closest('[data-cat]'); if (!b) return;
      state.cat = b.dataset.cat; renderCats(); renderGrid();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    $('#grid').addEventListener('click', e => {
      const add = e.target.closest('[data-add]');
      if (add) { addToCart(add.dataset.add, 1); return; }
      const card = e.target.closest('.card');
      if (card) openProduct(card.dataset.id);
    });
    $('#cartBtn').onclick = () => { renderCart(); openSheet('#cartSheet'); };
    $('#overlay').onclick = closeSheets;
    $$('[data-close]').forEach(b => b.onclick = closeSheets);
    $('#cartBody').addEventListener('click', e => {
      const q = e.target.closest('[data-q]');
      if (q) {
        const it = state.cart.find(i => i.id === q.dataset.q);
        setQty(q.dataset.q, it.qty + Number(q.dataset.d));
        return;
      }
      const rm = e.target.closest('[data-rm]');
      if (rm) setQty(rm.dataset.rm, 0);
    });
    $('#searchInput').addEventListener('input', e => {
      state.q = e.target.value;
      $('#searchClear').classList.toggle('hidden', !state.q);
      renderGrid();
    });
    $('#searchClear').onclick = () => {
      state.q = ''; $('#searchInput').value = ''; $('#searchClear').classList.add('hidden'); renderGrid();
    };
    $('#sortSel').onchange = e => { state.sort = e.target.value; renderGrid(); };
    $('#emptyReset').onclick = () => {
      state.q = ''; state.cat = 'all'; $('#searchInput').value = '';
      $('#searchClear').classList.add('hidden'); renderCats(); renderGrid();
    };
    $('#fGov').onchange = e => {
      state.gov = e.target.value;
      setErr('gov', '');
      if (state.gov) renderShip();
      renderSummary();
    };
    $('#coForm').addEventListener('submit', submitOrder);
    $('#coBack').onclick = () => { closeCheckout(); renderCart(); openSheet('#cartSheet'); };
    $('#doneClose').onclick = () => {
      $('#doneModal').classList.add('hidden');
      closeCheckout();
      renderGrid();
    };
    ['name', 'phone', 'addr'].forEach(n => {
      const el = document.getElementById('f' + n[0].toUpperCase() + n.slice(1));
      if (el) el.addEventListener('input', () => setErr(n, ''));
    });
  }

  /* ---------- بدء ---------- */
  applyTheme();
  renderCats();
  renderGrid();
  paintCount();
  bind();
})();
