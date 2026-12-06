/* BookVerse — admin panel (UI গোপন নয়; আসল নিরাপত্তা Supabase RLS-এ) */
(function () {
  'use strict';
  const { sb, configured, CATS, el, money, dateStr, catLabel, toast, errMsg, coverEl, openSigned, getProfile, wireDialog, setLang } = window.BV;
  setLang('bn');
  const $ = (id) => document.getElementById(id);
  const S = { books: [], orders: [], editing: null };
  wireDialog($('bookForm'));

  const notice = (msg) => { const n = $('notice'); n.textContent = msg || ''; n.hidden = !msg; };
  const show = (box) => { ['loginBox', 'app'].forEach((id) => { $(id).hidden = id !== box; }); };

  /* ---------- auth ---------- */
  $('loginForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    $('aMsg').textContent = '';
    const { error } = await sb.auth.signInWithPassword({ email: $('aEmail').value.trim(), password: $('aPw').value });
    if (error) { $('aMsg').textContent = 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।'; return; }
    await enter();
  });
  $('logoutBtn').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });

  async function enter() {
    const { data } = await sb.auth.getSession();
    if (!data.session) { show('loginBox'); $('logoutBtn').hidden = true; return; }
    $('logoutBtn').hidden = false;
    const p = await getProfile(data.session.user);
    if (!p || p.role !== 'admin') { show(''); notice('এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।'); return; }
    notice('');
    show('app');
    await Promise.all([loadBooks(), loadOrders()]);
    renderAll();
  }

  /* ---------- tabs ---------- */
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    ['orders', 'books', 'stats'].forEach((n) => { $('tab-' + n).hidden = n !== b.dataset.tab; });
    if (b.dataset.tab === 'stats') renderStats();
  }));

  /* ---------- data ---------- */
  async function loadBooks() {
    const { data, error } = await sb.from('books').select('*').order('created_at', { ascending: false });
    if (error) toast(errMsg(error), 'error');
    S.books = data || [];
  }
  async function loadOrders() {
    const { data, error } = await sb.from('orders')
      .select('*, books(title_bn), profiles(email,full_name)')
      .order('created_at', { ascending: false }).limit(1000);
    if (error) toast(errMsg(error), 'error');
    S.orders = data || [];
  }
  function renderAll() { renderOrders(); renderBooks(); renderStats(); }

  /* ---------- orders ---------- */
  const ST = { pending: 'যাচাইয়ের অপেক্ষায়', approved: 'অনুমোদিত', rejected: 'বাতিল' };

  function renderOrders() {
    const f = $('orderFilter').value;
    const rows = S.orders.filter((o) => f === 'all' || o.status === f);
    const box = $('ordersList');
    if (!rows.length) { box.replaceChildren(el('p', { class: 'muted', text: 'কোনো অর্ডার নেই।' })); return; }
    box.replaceChildren(...rows.map((o) => {
      const kv = [
        ['ক্রেতা', `${(o.profiles && o.profiles.full_name) || '—'} (${(o.profiles && o.profiles.email) || '—'})`],
        ['ধরন', o.format === 'ebook' ? 'ই-বুক' : 'ছাপা বই'],
        ['পরিমাণ', money(o.amount)],
        ['মাধ্যম', o.pay_method === 'nagad' ? 'Nagad' : 'bKash'],
        ['প্রেরকের নম্বর', o.sender_number],
        ['TrxID', o.trx_id]
      ];
      if (o.format === 'print') kv.push(['প্রাপক', o.full_name || '—'], ['ফোন', o.phone || '—'], ['ঠিকানা', o.address || '—']);
      if (o.admin_note) kv.push(['নোট', o.admin_note]);
      const cls = o.status === 'approved' ? 'tag' : o.status === 'rejected' ? 'tag bad' : 'tag warn';
      return el('div', { class: 'row' },
        el('div', { class: 'grow' },
          el('b', { text: (o.books && o.books.title_bn) || '—' }),
          el('span', { class: cls, text: ' ' + ST[o.status] + ' ' }),
          el('span', { class: 'muted', text: ' ' + dateStr(o.created_at) }),
          el('div', { class: 'kv' }, kv.flatMap(([k, v]) => [el('span', { text: k }), el('span', { text: String(v) })]))),
        o.status === 'pending' ? el('div', {},
          el('button', { class: 'btn small', type: 'button', text: 'অনুমোদন', onclick: () => decide(o, true) }), ' ',
          el('button', { class: 'btn danger small', type: 'button', text: 'বাতিল', onclick: () => decide(o, false) })) : null);
    }));
  }

  async function decide(o, approve) {
    let note = null;
    if (approve) {
      if (!confirm(`TrxID ${o.trx_id} (${money(o.amount)}) আপনার bKash/Nagad অ্যাপে মিলিয়ে দেখেছেন? অনুমোদন করবেন?`)) return;
    } else {
      note = prompt('বাতিলের কারণ (ক্রেতা দেখতে পাবেন):', 'TrxID মেলেনি');
      if (note === null) return;
    }
    const { error } = await sb.rpc('decide_order', { p_order: o.id, p_approve: approve, p_note: note });
    if (error) { toast(errMsg(error), 'error'); return; }
    toast(approve ? 'অনুমোদিত' : 'বাতিল করা হয়েছে');
    await Promise.all([loadOrders(), loadBooks()]);
    renderAll();
  }
  $('orderFilter').addEventListener('change', renderOrders);

  const csvCell = (v) => {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // CSV injection রোধ
    return '"' + s.replace(/"/g, '""') + '"';
  };
  $('csvBtn').addEventListener('click', () => {
    const head = ['তারিখ', 'বই', 'ধরন', 'পরিমাণ', 'মাধ্যম', 'প্রেরক', 'TrxID', 'অবস্থা', 'ক্রেতার ইমেইল', 'প্রাপক', 'ফোন', 'ঠিকানা'];
    const lines = [head.map(csvCell).join(',')].concat(S.orders.map((o) => [
      o.created_at, o.books && o.books.title_bn, o.format, o.amount, o.pay_method, o.sender_number, o.trx_id, o.status,
      o.profiles && o.profiles.email, o.full_name, o.phone, o.address].map(csvCell).join(',')));
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'bookverse-orders.csv' });
    document.body.append(a); a.click(); a.remove();
  });

  /* ---------- books ---------- */
  function renderBooks() {
    const box = $('booksList');
    if (!S.books.length) { box.replaceChildren(el('p', { class: 'muted', text: 'এখনো কোনো বই নেই। “+ নতুন বই” চাপুন।' })); return; }
    box.replaceChildren(...S.books.map((b) => el('div', { class: 'row' },
      coverEl(b, 'mini'),
      el('div', { class: 'grow' },
        el('b', { text: b.title_bn }),
        el('div', { class: 'muted', text: `${b.author} · ${catLabel(b.category)}` }),
        el('div', { class: 'prices' },
          el('span', { class: b.published ? 'tag' : 'tag warn', text: b.published ? 'প্রকাশিত' : 'ড্রাফট' }),
          b.ebook_path ? el('span', { class: 'tag', text: `PDF ${b.ebook_price != null ? money(b.ebook_price) : '(দাম নেই)'}` }) : null,
          b.print_price != null ? el('span', { class: 'tag', text: `ছাপা ${money(b.print_price)} · স্টক ${b.print_stock}` }) : null)),
      el('div', {},
        b.ebook_path ? el('button', { class: 'btn ghost small', type: 'button', text: 'PDF দেখুন', onclick: () => openSigned('books-private', b.ebook_path, false) }) : null, ' ',
        el('button', { class: 'btn ghost small', type: 'button', text: 'এডিট', onclick: () => openForm(b) }), ' ',
        el('button', { class: 'btn danger small', type: 'button', text: 'মুছুন', onclick: () => removeBook(b) })))));
  }

  $('fCat').replaceChildren(...CATS.map((c) => el('option', { value: c, text: catLabel(c) })));
  $('newBookBtn').addEventListener('click', () => openForm(null));

  function openForm(b) {
    S.editing = b;
    $('bfTitle').textContent = b ? 'বই এডিট' : 'নতুন বই';
    $('bookFormEl').reset();
    $('fMsg').textContent = '';
    $('fTitleBn').value = b ? b.title_bn : '';
    $('fTitleEn').value = b && b.title_en ? b.title_en : '';
    $('fAuthor').value = b ? b.author : '';
    $('fCat').value = b ? b.category : 'other';
    $('fDesc').value = b && b.description ? b.description : '';
    $('fEprice').value = b && b.ebook_price != null ? b.ebook_price : '';
    $('fPprice').value = b && b.print_price != null ? b.print_price : '';
    $('fStock').value = b ? b.print_stock : 0;
    $('fPublished').checked = !!(b && b.published);
    $('fCoverNow').textContent = b && b.cover_path ? 'বর্তমান প্রচ্ছদ আছে (নতুন বাছলে বদলে যাবে)' : 'প্রচ্ছদ নেই';
    $('fPdfNow').textContent = b && b.ebook_path ? 'বর্তমান PDF আছে (নতুন বাছলে বদলে যাবে)' : 'PDF নেই';
    $('bookForm').showModal();
  }

  async function isPdf(file) {
    const head = await file.slice(0, 5).text();
    return head === '%PDF-';
  }
  const num = (v) => (v === '' || v == null ? null : Number(v));

  $('bookFormEl').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const msg = $('fMsg'); msg.textContent = '';
    const old = S.editing;
    const titleBn = $('fTitleBn').value.trim(), author = $('fAuthor').value.trim();
    const ePrice = num($('fEprice').value), pPrice = num($('fPprice').value);
    const stock = Math.max(0, parseInt($('fStock').value || '0', 10) || 0);
    const cover = $('fCover').files[0], pdf = $('fPdf').files[0];
    const wantPublish = $('fPublished').checked;

    if (!titleBn || !author) { msg.textContent = 'নাম ও লেখক দিতে হবে।'; return; }
    if ((ePrice != null && (isNaN(ePrice) || ePrice < 0)) || (pPrice != null && (isNaN(pPrice) || pPrice < 0))) { msg.textContent = 'দাম সঠিক নয়।'; return; }
    if (cover) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(cover.type)) { msg.textContent = 'প্রচ্ছদ JPG/PNG/WebP হতে হবে।'; return; }
      if (cover.size > 2 * 1024 * 1024) { msg.textContent = 'প্রচ্ছদ ২ MB-এর বেশি।'; return; }
    }
    if (pdf) {
      if (pdf.type !== 'application/pdf' || !(await isPdf(pdf))) { msg.textContent = 'এটি সঠিক PDF ফাইল নয়।'; return; }
      if (pdf.size > 50 * 1024 * 1024) { msg.textContent = 'PDF ৫০ MB-এর বেশি।'; return; }
    }
    const hasPdf = !!pdf || !!(old && old.ebook_path);
    if (ePrice != null && !hasPdf) { msg.textContent = 'ই-বুকের দাম দিলে PDF আপলোড করতে হবে।'; return; }
    if (wantPublish && ePrice == null && pPrice == null) { msg.textContent = 'প্রকাশ করতে ই-বুক বা ছাপা বইয়ের অন্তত একটির দাম দিন।'; return; }

    const btn = $('fSave'); btn.disabled = true;
    try {
      let id = old && old.id;
      if (!id) {
        msg.textContent = 'বই তৈরি হচ্ছে…';
        const { data, error } = await sb.from('books').insert({ title_bn: titleBn, author, published: false }).select('id').single();
        if (error) throw error;
        id = data.id;
      }
      const patch = {
        title_bn: titleBn, title_en: $('fTitleEn').value.trim() || null, author,
        category: $('fCat').value, description: $('fDesc').value.trim() || null,
        ebook_price: hasPdf ? ePrice : null, print_price: pPrice, print_stock: stock,
        published: wantPublish, updated_at: new Date().toISOString()
      };
      let oldCover = null;
      if (cover) {
        msg.textContent = 'প্রচ্ছদ আপলোড হচ্ছে…';
        const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[cover.type];
        const path = `${id}/cover-${Date.now()}.${ext}`;
        const up = await sb.storage.from('covers').upload(path, cover, { contentType: cover.type, cacheControl: '31536000' });
        if (up.error) throw up.error;
        oldCover = old && old.cover_path; patch.cover_path = path;
      }
      if (pdf) {
        msg.textContent = 'PDF আপলোড হচ্ছে… (ফাইল বড় হলে সময় লাগবে)';
        const path = `${id}/book.pdf`;
        const up = await sb.storage.from('books-private').upload(path, pdf, { contentType: 'application/pdf', upsert: true });
        if (up.error) throw up.error;
        patch.ebook_path = path;
      }
      msg.textContent = 'সংরক্ষণ হচ্ছে…';
      const { error } = await sb.from('books').update(patch).eq('id', id);
      if (error) throw error;
      if (oldCover) await sb.storage.from('covers').remove([oldCover]);
      $('bookForm').close();
      toast('সংরক্ষিত হয়েছে');
      await loadBooks(); renderAll();
    } catch (e) {
      msg.textContent = 'সমস্যা: ' + ((e && e.message) || 'আবার চেষ্টা করুন');
    } finally { btn.disabled = false; }
  });

  async function removeBook(b) {
    if (!confirm(`“${b.title_bn}” মুছে ফেলবেন? এটি ফেরানো যাবে না।`)) return;
    const { error } = await sb.from('books').delete().eq('id', b.id);
    if (error) {
      toast('এই বইয়ের অর্ডার আছে, তাই মুছা যাবে না। এডিট করে “প্রকাশিত” বন্ধ (ড্রাফট) করুন।', 'error');
      return;
    }
    for (const bucket of ['books-private', 'covers']) {
      const { data } = await sb.storage.from(bucket).list(b.id);
      if (data && data.length) await sb.storage.from(bucket).remove(data.map((f) => `${b.id}/${f.name}`));
    }
    toast('মুছে ফেলা হয়েছে');
    await loadBooks(); renderAll();
  }

  /* ---------- stats ---------- */
  function renderStats() {
    const ap = S.orders.filter((o) => o.status === 'approved');
    const rev = ap.reduce((s, o) => s + Number(o.amount), 0);
    const cards = [
      ['যাচাইয়ের অপেক্ষায় অর্ডার', S.orders.filter((o) => o.status === 'pending').length],
      ['অনুমোদিত অর্ডার', ap.length],
      ['মোট আয় (অনুমোদিত)', money(rev)],
      ['প্রকাশিত বই', S.books.filter((b) => b.published).length],
      ['ড্রাফট বই', S.books.filter((b) => !b.published).length]
    ];
    $('statsBox').replaceChildren(...cards.map(([k, v]) => el('div', { class: 'stat' }, el('b', { text: String(v) }), el('span', { class: 'muted', text: k }))));
  }

  /* ---------- init ---------- */
  (async function init() {
    if (!configured || !sb) { show(''); notice('config.js এ Supabase তথ্য বসান।'); return; }
    await enter();
  })();
})();
