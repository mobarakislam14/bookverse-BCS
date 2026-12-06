/* BookVerse — storefront */
(function () {
  'use strict';
  const { C, sb, configured, CATS, t, applyI18n, setLang, getLang, el, money, dateStr, catLabel, bookTitle, errMsg, toast, coverEl, openSigned, getProfile, wireDialog } = window.BV;
  const $ = (id) => document.getElementById(id);

  const state = { books: [], cat: 'all', q: '', limit: 24, user: null, profile: null, owned: new Set(), ownedRows: [], orders: [], pending: null, authMode: 'login', checkout: null, loaded: false };

  ['bookDialog', 'authDialog', 'checkoutDialog', 'readerDialog'].forEach((id) => wireDialog($(id)));

  /* ---------- books ---------- */
  async function loadBooks() {
    if (!sb) { state.loaded = true; renderAll(); return; }
    const { data, error } = await sb.from('books').select('*').eq('published', true).order('created_at', { ascending: false });
    state.books = error ? [] : (data || []);
    state.loaded = true;
    if (error) toast(errMsg(error), 'error');
    renderAll();
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    return state.books.filter((b) => {
      if (state.cat !== 'all' && b.category !== state.cat) return false;
      if (!q) return true;
      return [b.title_bn, b.title_en, b.author, catLabel(b.category)].some((s) => (s || '').toLowerCase().includes(q));
    });
  }

  function renderChips() {
    const present = new Set(state.books.map((b) => b.category));
    const cats = ['all', ...CATS.filter((c) => present.has(c))];
    if (!cats.includes(state.cat)) state.cat = 'all';
    const box = $('chips');
    box.replaceChildren(...cats.map((c) => el('button', {
      class: 'chip', type: 'button', role: 'tab', 'aria-selected': String(state.cat === c),
      text: c === 'all' ? t('all') : catLabel(c),
      onclick: () => { state.cat = c; state.limit = 24; renderChips(); renderGrid(); }
    })));
  }

  function renderGrid() {
    const grid = $('grid');
    if (!state.loaded) { grid.replaceChildren(el('p', { class: 'muted', text: t('loading') })); return; }
    const all = filtered();
    $('resultCount').textContent = all.length ? t('showing', all.length) : '';
    if (!all.length) {
      grid.replaceChildren(el('p', { class: 'muted', text: state.books.length ? t('no_results') : t('no_books') }));
      $('moreBtn').hidden = true;
      return;
    }
    const shown = all.slice(0, state.limit);
    grid.replaceChildren(...shown.map(card));
    $('moreBtn').hidden = all.length <= state.limit;
  }

  function priceTags(b) {
    const tags = [];
    if (b.ebook_path && b.ebook_price != null) tags.push(el('span', { class: 'tag', text: `PDF ${money(b.ebook_price)}` }));
    if (b.print_price != null && b.print_stock > 0) tags.push(el('span', { class: 'tag', text: `${t('print')} ${money(b.print_price)}` }));
    return tags;
  }

  function card(b) {
    return el('button', { class: 'card', type: 'button', onclick: () => openBook(b) },
      coverEl(b, 'cv'),
      el('div', { class: 'meta' },
        el('h3', { text: bookTitle(b) }),
        el('span', { class: 'au', text: b.author }),
        el('div', { class: 'prices' }, priceTags(b), state.owned.has(b.id) ? el('span', { class: 'tag warn', text: t('owned') }) : null)));
  }

  /* ---------- book dialog ---------- */
  function openBook(b) {
    $('bdCover').replaceChildren(coverEl(b, 'cv'));
    $('bdTitle').textContent = bookTitle(b);
    $('bdAuthor').textContent = `${t('by')}: ${b.author}`;
    $('bdCat').textContent = catLabel(b.category);
    $('bdDesc').textContent = b.description || t('no_desc');
    const box = $('bdBuy');
    box.replaceChildren();
    if (state.owned.has(b.id) && b.ebook_path) {
      box.append(el('button', { class: 'btn', type: 'button', text: t('read'), onclick: () => openReader(b) }));
    } else {
      if (b.ebook_path && b.ebook_price != null) {
        box.append(el('button', { class: 'btn', type: 'button', text: `${t('buy_ebook')} — ${money(b.ebook_price)}`, onclick: () => startBuy(b, 'ebook') }));
      }
      if (b.print_price != null) {
        if (b.print_stock > 0) box.append(el('button', { class: 'btn ghost', type: 'button', text: `${t('buy_print')} — ${money(b.print_price)}`, onclick: () => startBuy(b, 'print') }));
        else box.append(el('span', { class: 'tag bad', text: `${t('print')}: ${t('out_of_stock')}` }));
      }
    }
    $('bookDialog').showModal();
  }

  /* ---------- buy / checkout ---------- */
  function startBuy(book, format) {
    if (!state.user) {
      state.pending = { book, format };
      $('bookDialog').close();
      toast(t('login_first'));
      openAuth('login');
      return;
    }
    openCheckout(book, format);
  }

  function payNumber() { return $('checkoutForm').elements.method.value === 'nagad' ? C.NAGAD_NUMBER : C.BKASH_NUMBER; }

  function paintPayBox() {
    const co = state.checkout;
    if (!co) return;
    const amt = co.format === 'ebook' ? co.book.ebook_price : co.book.print_price;
    $('coStep1').textContent = t('pay_step1', money(amt), payNumber());
    $('coStep2').textContent = t('pay_step2');
  }

  function openCheckout(book, format) {
    state.checkout = { book, format };
    const amt = format === 'ebook' ? book.ebook_price : book.print_price;
    $('coBook').textContent = bookTitle(book);
    $('coFormat').textContent = format === 'ebook' ? t('ebook') : t('print');
    $('coAmount').textContent = money(amt);
    $('coDelivery').hidden = format !== 'print';
    $('coDelNote').textContent = getLang() === 'en' ? (C.DELIVERY_NOTE_EN || '') : (C.DELIVERY_NOTE_BN || '');
    $('checkoutForm').reset();
    $('coMsg').textContent = '';
    paintPayBox();
    $('bookDialog').close();
    $('checkoutDialog').showModal();
  }

  $('checkoutForm').addEventListener('change', paintPayBox);
  $('coCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(payNumber()); toast(t('copied')); } catch (e) { /* ignore */ }
  });

  $('checkoutForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const co = state.checkout;
    if (!co || !sb) return;
    const f = $('checkoutForm').elements;
    const sender = $('coSender').value.trim();
    const trx = $('coTrx').value.trim();
    const msg = $('coMsg');
    msg.textContent = '';
    if (!/^01[3-9]\d{8}$/.test(sender)) { msg.textContent = t('err_ERR_BAD_SENDER'); return; }
    if (!/^[A-Za-z0-9]{6,20}$/.test(trx)) { msg.textContent = t('err_ERR_BAD_TRX'); return; }
    let name = null, phone = null, address = null;
    if (co.format === 'print') {
      name = $('coName').value.trim(); phone = $('coPhone').value.trim(); address = $('coAddress').value.trim();
      if (!name || !phone || !address) { msg.textContent = t('err_ERR_DELIVERY_REQUIRED'); return; }
      if (!/^01[3-9]\d{8}$/.test(phone)) { msg.textContent = t('err_ERR_BAD_PHONE'); return; }
    }
    const btn = $('coSubmit');
    btn.disabled = true;
    const { error } = await sb.rpc('create_order', {
      p_book: co.book.id, p_format: co.format, p_method: f.method.value,
      p_sender: sender, p_trx: trx, p_name: name, p_phone: phone, p_address: address
    });
    btn.disabled = false;
    if (error) { msg.textContent = errMsg(error); return; }
    $('checkoutDialog').close();
    toast(t('order_ok'));
    await loadMine();
    renderMine();
    $('orders').scrollIntoView({ behavior: 'smooth' });
  });

  /* ---------- auth ---------- */
  function openAuth(mode) {
    state.authMode = mode;
    paintAuth();
    $('authMsg').textContent = '';
    $('authMsg').className = 'form-msg';
    $('authDialog').showModal();
  }

  function paintAuth() {
    const m = state.authMode;
    $('authTitle').textContent = m === 'signup' ? t('create_account') : m === 'forgot' ? t('forgot') : t('login');
    $('nameRow').hidden = m !== 'signup';
    $('pwRow').hidden = m === 'forgot';
    $('authForgot').hidden = m !== 'login';
    $('authSubmit').textContent = m === 'signup' ? t('signup') : m === 'forgot' ? t('send_reset') : t('login');
    $('authSwitch').textContent = m === 'login' ? t('no_account') : t('have_account');
    $('authPw').setAttribute('autocomplete', m === 'signup' ? 'new-password' : 'current-password');
  }

  $('authSwitch').addEventListener('click', () => { state.authMode = state.authMode === 'login' ? 'signup' : 'login'; paintAuth(); });
  $('authForgot').addEventListener('click', () => { state.authMode = 'forgot'; paintAuth(); });

  $('authForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!sb) return;
    const msg = $('authMsg');
    msg.className = 'form-msg'; msg.textContent = '';
    const email = $('authEmail').value.trim();
    const pw = $('authPw').value;
    const m = state.authMode;
    if (!/^\S+@\S+\.\S+$/.test(email)) { msg.textContent = t('err_generic'); return; }
    const btn = $('authSubmit');
    btn.disabled = true;
    try {
      const back = location.origin + location.pathname;
      if (m === 'login') {
        const { error } = await sb.auth.signInWithPassword({ email, password: pw });
        if (error) { msg.textContent = t('err_auth'); return; }
        $('authDialog').close(); toast(t('welcome_back'));
      } else if (m === 'signup') {
        if (pw.length < 8) { msg.textContent = t('err_pw_short'); return; }
        const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { full_name: $('authName').value.trim().slice(0, 120) }, emailRedirectTo: back } });
        if (error) { msg.textContent = errMsg(error); return; }
        if (data.session) { $('authDialog').close(); toast(t('welcome_back')); }
        else { msg.className = 'form-msg ok'; msg.textContent = t('check_email'); }
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: back });
        if (error) { msg.textContent = errMsg(error); return; }
        msg.className = 'form-msg ok'; msg.textContent = t('reset_sent');
      }
    } finally { btn.disabled = false; }
  });

  $('recoveryForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const pw = $('recPw').value;
    if (pw.length < 8) { $('recMsg').textContent = t('err_pw_short'); return; }
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) { $('recMsg').textContent = errMsg(error); return; }
    $('recoveryDialog').close();
    toast(t('password_changed'));
  });

  $('loginBtn').addEventListener('click', () => openAuth('login'));
  $('signupBtn').addEventListener('click', () => openAuth('signup'));
  $('logoutBtn').addEventListener('click', async () => { await sb.auth.signOut(); toast('✓'); });

  /* ---------- my library & orders ---------- */
  async function loadMine() {
    if (!sb || !state.user) { state.owned = new Set(); state.ownedRows = []; state.orders = []; return; }
    const uid = state.user.id;
    const [ent, ord] = await Promise.all([
      sb.from('entitlements').select('book_id, created_at, books(id,title_bn,title_en,author,cover_path,ebook_path)').eq('user_id', uid).order('created_at', { ascending: false }),
      sb.from('orders').select('id,format,amount,status,admin_note,created_at,books(title_bn,title_en)').eq('user_id', uid).order('created_at', { ascending: false }).limit(100)
    ]);
    state.ownedRows = (ent.data || []).filter((r) => r.books);
    state.owned = new Set((ent.data || []).map((r) => r.book_id));
    state.orders = ord.data || [];
  }

  function renderMine() {
    const logged = !!state.user;
    ['library', 'orders'].forEach((id) => { $(id).hidden = !logged; });
    $('navLibrary').hidden = !logged; $('navOrders').hidden = !logged;
    $('loginBtn').hidden = logged; $('signupBtn').hidden = logged; $('logoutBtn').hidden = !logged;
    $('adminLink').hidden = !(state.profile && state.profile.role === 'admin');
    if (!logged) return;

    const lib = $('libraryList');
    lib.replaceChildren(...(state.ownedRows.length ? state.ownedRows.map((r) => {
      const b = r.books;
      return el('div', { class: 'row' },
        coverEl(b, 'mini'),
        el('div', { class: 'grow' }, el('b', { text: bookTitle(b) }), el('div', { class: 'muted', text: b.author })),
        el('button', { class: 'btn small', type: 'button', text: t('read'), onclick: () => openReader(b) }));
    }) : [el('p', { class: 'muted', text: t('library_empty') })]));

    const ol = $('ordersList');
    ol.replaceChildren(...(state.orders.length ? state.orders.map((o) => {
      const cls = o.status === 'approved' ? 'tag' : o.status === 'rejected' ? 'tag bad' : 'tag warn';
      return el('div', { class: 'row' },
        el('div', { class: 'grow' },
          el('b', { text: o.books ? bookTitle(o.books) : '—' }),
          el('div', { class: 'muted', text: `${o.format === 'ebook' ? t('ebook') : t('print')} · ${money(o.amount)} · ${dateStr(o.created_at)}` }),
          o.status === 'rejected' && o.admin_note ? el('div', { class: 'muted', text: `${t('note')}: ${o.admin_note}` }) : null),
        el('span', { class: cls, text: t('st_' + o.status) }));
    }) : [el('p', { class: 'muted', text: t('orders_empty') })]));
  }

  async function applySession(session) {
    state.user = session ? session.user : null;
    state.profile = state.user ? await getProfile(state.user) : null;
    await loadMine();
    renderMine();
    renderGrid();
    if (state.user && state.pending) {
      const p = state.pending; state.pending = null;
      if (state.owned.has(p.book.id)) openBook(p.book); else openCheckout(p.book, p.format);
    }
  }


  /* ---------- রিডার (শুধু পড়া; ডাউনলোড বাটন নেই) ---------- */
  const PDFJS_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/';
  let pdfjsReady = null, readerDoc = null, readerObs = null;

  function loadPdfjs() {
    if (pdfjsReady) return pdfjsReady;
    pdfjsReady = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PDFJS_BASE + 'build/pdf.min.js';
      s.onload = async () => {
        try {
          const r = await fetch(PDFJS_BASE + 'build/pdf.worker.min.js');
          const txt = await r.text();
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' }));
          resolve(window.pdfjsLib);
        } catch (e) { reject(e); }
      };
      s.onerror = () => reject(new Error('pdfjs load failed'));
      document.head.append(s);
    });
    pdfjsReady.catch(() => { pdfjsReady = null; });
    return pdfjsReady;
  }

  function watermark(ctx, w, h) {
    const txt = (state.user && state.user.email) || '';
    if (!txt) return;
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#000';
    const fs = Math.max(14, Math.round(w / 26));
    ctx.font = fs + 'px sans-serif';
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 6);
    const tw = ctx.measureText(txt).width + fs * 2;
    for (let y = -h; y < h; y += fs * 4.5) {
      for (let x = -w; x < w; x += tw) ctx.fillText(txt, x, y);
    }
    ctx.restore();
  }

  async function renderPage(n, holder, cssWidth) {
    if (!readerDoc || holder.dataset.done) return;
    holder.dataset.done = '1';
    const page = await readerDoc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const scale = cssWidth / base.width;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vp = page.getViewport({ scale: scale * dpr });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
    canvas.style.width = cssWidth + 'px';
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    watermark(canvas.getContext('2d'), canvas.width, canvas.height);
    holder.style.height = '';
    holder.replaceChildren(canvas);
  }

  function closeReader() {
    if (readerObs) { readerObs.disconnect(); readerObs = null; }
    if (readerDoc) { try { readerDoc.destroy(); } catch (e) { /* ignore */ } readerDoc = null; }
    $('rdPages').replaceChildren();
  }

  async function openReader(book) {
    if (!sb || !book || !book.ebook_path) return;
    const dlg = $('readerDialog');
    const box = $('rdPages');
    $('rdTitle').textContent = bookTitle(book);
    box.replaceChildren(el('p', { class: 'rd-msg', text: t('loading') }));
    if ($('bookDialog').open) $('bookDialog').close();
    dlg.showModal();
    try {
      const pdfjs = await loadPdfjs();
      const { data, error } = await sb.storage.from('books-private').download(book.ebook_path);
      if (error || !data) throw error || new Error('download failed');
      const buf = await data.arrayBuffer();
      if (!dlg.open) return;
      const doc = await pdfjs.getDocument({
        data: buf, isEvalSupported: false,
        cMapUrl: PDFJS_BASE + 'cmaps/', cMapPacked: true,
        standardFontDataUrl: PDFJS_BASE + 'standard_fonts/'
      }).promise;
      if (!dlg.open) { doc.destroy(); return; }
      readerDoc = doc;
      const cssWidth = Math.min(Math.floor(box.clientWidth || window.innerWidth) - 8, 900);
      const first = await doc.getPage(1);
      const v1 = first.getViewport({ scale: 1 });
      const estH = Math.round(cssWidth * v1.height / v1.width);
      const holders = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const h = el('div', { class: 'rd-page', 'data-n': n });
        h.style.height = estH + 'px';
        holders.push(h);
      }
      box.replaceChildren(...holders);
      readerObs = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) renderPage(Number(en.target.dataset.n), en.target, cssWidth).catch(() => { /* ignore */ });
        });
      }, { root: box, rootMargin: '800px 0px' });
      holders.forEach((h) => readerObs.observe(h));
    } catch (e) {
      box.replaceChildren(el('p', { class: 'rd-msg', text: t('err_open_file') }));
    }
  }

  (function protectReader() {
    const d = $('readerDialog');
    ['contextmenu', 'dragstart', 'selectstart', 'copy', 'cut'].forEach((ev) => d.addEventListener(ev, (e) => e.preventDefault()));
    d.addEventListener('close', closeReader);
    document.addEventListener('keydown', (e) => {
      if (d.open && (e.ctrlKey || e.metaKey) && ['s', 'p', 'c', 'u'].includes((e.key || '').toLowerCase())) e.preventDefault();
    });
  })();

  /* ---------- misc ---------- */
  function renderAll() { renderChips(); renderGrid(); renderMine(); paintStatic(); }

  function paintStatic() {
    $('langBtn').textContent = getLang() === 'bn' ? 'EN' : 'বাংলা';
    const bits = [C.SUPPORT_PHONE, C.SUPPORT_EMAIL].filter((x) => x && !/XXX|example\.com/.test(x));
    $('footContact').textContent = bits.join(' · ');
    if (state.authMode) paintAuth();
    if (state.checkout) paintPayBox();
  }

  $('langBtn').addEventListener('click', () => setLang(getLang() === 'bn' ? 'en' : 'bn'));
  document.addEventListener('bv:lang', () => { renderAll(); });
  $('moreBtn').addEventListener('click', () => { state.limit += 24; renderGrid(); });

  let timer;
  $('searchInput').addEventListener('input', (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => { state.q = e.target.value; state.limit = 24; renderGrid(); }, 150);
  });
  $('searchForm').addEventListener('submit', (e) => { e.preventDefault(); $('books').scrollIntoView({ behavior: 'smooth' }); });

  async function init() {
    applyI18n();
    paintStatic();
    if (!configured || !sb) {
      const b = $('setupBanner'); b.textContent = t('setup_needed'); b.hidden = false;
      state.loaded = true; renderAll();
      return;
    }
    renderGrid();
    const { data } = await sb.auth.getSession();
    sb.auth.onAuthStateChange((event, session) => {
      // callback-এর ভেতরে সরাসরি supabase কল না করে setTimeout ব্যবহার করা নিরাপদ
      setTimeout(() => {
        if (event === 'PASSWORD_RECOVERY') $('recoveryDialog').showModal();
        else if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') applySession(session);
      }, 0);
    });
    await Promise.all([loadBooks(), applySession(data.session)]);
  }
  init();
})();
