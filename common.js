/* BookVerse — shared helpers (i18n, supabase client, DOM helpers) */
(function () {
  'use strict';
  const C = window.BV_CONFIG || {};
  const looksSet = (v) => typeof v === 'string' && v.length > 10 && !/PASTE_/i.test(v);
  const configured = looksSet(C.SUPABASE_URL) && /^https:\/\//.test(C.SUPABASE_URL) && looksSet(C.SUPABASE_ANON_KEY);
  const sb = (configured && window.supabase && window.supabase.createClient)
    ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      })
    : null;

  const CATS = ['academic', 'bcs', 'literature', 'selfdev', 'psychology', 'english', 'religion', 'other'];

  const STR = {
    bn: {
      brand_tag: 'জ্ঞান থাকুক হাতের মুঠোয়',
      nav_books: 'বই', nav_how: 'কীভাবে কিনবেন', nav_library: 'আমার লাইব্রেরি', nav_orders: 'আমার অর্ডার',
      login: 'লগইন', signup: 'সাইন আপ', logout: 'লগআউট', admin: 'অ্যাডমিন',
      hero_title: 'পছন্দের বই খুঁজুন, ঘরে বসেই পড়ুন',
      hero_sub: 'বাংলা ও ইংরেজি বই — একাডেমিক, BCS প্রস্তুতি, সাহিত্য, মনোবিজ্ঞান ও আরও অনেক কিছু।',
      search_ph: 'বইয়ের নাম বা লেখক লিখে খুঁজুন…',
      books_title: 'সব বই', all: 'সব',
      cat_academic: 'একাডেমিক', cat_bcs: 'BCS ও চাকরি', cat_literature: 'সাহিত্য', cat_selfdev: 'আত্মউন্নয়ন',
      cat_psychology: 'মনোবিজ্ঞান', cat_english: 'ইংরেজি', cat_religion: 'ধর্মীয় ও সাধারণ জ্ঞান', cat_other: 'অন্যান্য',
      loading: 'লোড হচ্ছে…', no_books: 'এখনো কোনো বই যুক্ত হয়নি। শীঘ্রই আসছে!', no_results: 'কোনো বই পাওয়া যায়নি।',
      showing: (n) => `${n}টি বই`, load_more: 'আরও দেখুন',
      by: 'লেখক', ebook: 'ই-বুক (PDF)', print: 'ছাপা বই', buy_ebook: 'ই-বুক কিনুন', buy_print: 'ছাপা বই অর্ডার করুন',
      read: 'পড়ুন', download: 'ডাউনলোড', owned: 'আপনার লাইব্রেরিতে আছে', out_of_stock: 'স্টক নেই', details: 'বিস্তারিত', close: 'বন্ধ করুন',
      no_desc: 'বিবরণ শীঘ্রই যুক্ত করা হবে।',
      how_title: 'কীভাবে কিনবেন',
      s1t: '১. বই বেছে নিন', s1d: 'পছন্দের বই খুলে “কিনুন” চাপুন। কিনতে লগইন লাগবে।',
      s2t: '২. পেমেন্ট করুন', s2d: 'bKash বা Nagad-এ নির্দিষ্ট নম্বরে Send Money করুন।',
      s3t: '৩. TrxID জমা দিন', s3d: 'আপনার নম্বর ও TrxID লিখে জমা দিন। যাচাইয়ের পর ই-বুক আপনার লাইব্রেরিতে আসবে।',
      library_title: 'আমার লাইব্রেরি', library_empty: 'এখনো কোনো ই-বুক অনুমোদিত হয়নি।',
      orders_title: 'আমার অর্ডার', orders_empty: 'কোনো অর্ডার নেই।',
      st_pending: 'যাচাই চলছে', st_approved: 'অনুমোদিত', st_rejected: 'বাতিল', note: 'নোট',
      email: 'ইমেইল', password: 'পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)', full_name: 'পূর্ণ নাম', new_password: 'নতুন পাসওয়ার্ড',
      forgot: 'পাসওয়ার্ড ভুলে গেছেন?', send_reset: 'রিসেট লিংক পাঠান', reset_sent: 'ইমেইলে পাসওয়ার্ড রিসেটের লিংক পাঠানো হয়েছে।',
      save_password: 'পাসওয়ার্ড সংরক্ষণ', password_changed: 'পাসওয়ার্ড বদলানো হয়েছে।',
      create_account: 'অ্যাকাউন্ট খুলুন', have_account: 'আগে থেকেই অ্যাকাউন্ট আছে? লগইন', no_account: 'অ্যাকাউন্ট নেই? সাইন আপ',
      check_email: 'আপনার ইমেইলে একটি নিশ্চিতকরণ লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে তারপর লগইন করুন।',
      welcome_back: 'স্বাগতম!',
      checkout_title: 'অর্ডার সম্পন্ন করুন', pay_method: 'পেমেন্ট মাধ্যম', bkash: 'bKash', nagad: 'Nagad',
      pay_step1: (amt, num) => `নিচের নম্বরে ঠিক ${amt} Send Money করুন: ${num}`,
      pay_step2: 'পেমেন্ট শেষে যে TrxID পাবেন, সেটি নিচে লিখুন।',
      copy: 'নম্বর কপি', copied: 'কপি হয়েছে', sender_number: 'যে নম্বর থেকে টাকা পাঠিয়েছেন', trx_id: 'TrxID',
      delivery_name: 'প্রাপকের নাম', phone: 'ফোন নম্বর', address: 'পূর্ণ ঠিকানা', submit_order: 'অর্ডার জমা দিন',
      amount: 'পরিমাণ', order_ok: 'অর্ডার জমা হয়েছে। যাচাই শেষে অনুমোদন করা হবে।',
      login_first: 'কিনতে আগে লগইন করুন।',
      setup_needed: 'সাইটের সেটআপ এখনো সম্পূর্ণ হয়নি (config.js এ Supabase তথ্য বসাতে হবে)।',
      footer_contact: 'যোগাযোগ', footer_policy: 'শর্তাবলি, গোপনীয়তা ও রিফান্ড নীতি',
      err_generic: 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।',
      err_ERR_LOGIN: 'আগে লগইন করুন।', err_ERR_BAD_INPUT: 'তথ্য সঠিক নয়।',
      err_ERR_BAD_SENDER: 'প্রেরকের নম্বর সঠিক নয় (১১ ডিজিটের বাংলাদেশি নম্বর দিন)।',
      err_ERR_BAD_TRX: 'TrxID সঠিক নয় (৬–২০ অক্ষর, শুধু ইংরেজি অক্ষর ও সংখ্যা)।',
      err_ERR_BAD_PHONE: 'ফোন নম্বর সঠিক নয়।', err_ERR_NOT_AVAILABLE: 'বইটি এখন পাওয়া যাচ্ছে না।',
      err_ERR_ALREADY_OWNED: 'এই বইটি আপনার লাইব্রেরিতে আগে থেকেই আছে।', err_ERR_OUT_OF_STOCK: 'ছাপা বইয়ের স্টক নেই।',
      err_ERR_DELIVERY_REQUIRED: 'ডেলিভারির নাম, ফোন ও ঠিকানা দিন।',
      err_ERR_TOO_MANY_PENDING: 'আপনার অনেকগুলো অর্ডার যাচাইয়ের অপেক্ষায় আছে। আগে সেগুলো অনুমোদন হওয়া পর্যন্ত অপেক্ষা করুন।',
      err_ERR_TRX_USED: 'এই TrxID আগেই ব্যবহার করা হয়েছে।',
      err_ERR_FORBIDDEN: 'আপনার অনুমতি নেই।', err_ERR_NOT_FOUND: 'পাওয়া যায়নি।', err_ERR_ALREADY_DECIDED: 'এই অর্ডার আগেই সিদ্ধান্ত হয়ে গেছে।',
      err_auth: 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।', err_pw_short: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।',
      err_open_file: 'ফাইল খোলা যায়নি। আবার চেষ্টা করুন।'
    },
    en: {
      brand_tag: 'Knowledge in your hands',
      nav_books: 'Books', nav_how: 'How to buy', nav_library: 'My Library', nav_orders: 'My Orders',
      login: 'Log in', signup: 'Sign up', logout: 'Log out', admin: 'Admin',
      hero_title: 'Find your next book and read it from home',
      hero_sub: 'Bangla & English books — academic, BCS preparation, literature, psychology and more.',
      search_ph: 'Search by title or author…',
      books_title: 'All books', all: 'All',
      cat_academic: 'Academic', cat_bcs: 'BCS & Jobs', cat_literature: 'Literature', cat_selfdev: 'Self-development',
      cat_psychology: 'Psychology', cat_english: 'English', cat_religion: 'Religion & General knowledge', cat_other: 'Other',
      loading: 'Loading…', no_books: 'No books yet. Coming soon!', no_results: 'No books found.',
      showing: (n) => `${n} book${n === 1 ? '' : 's'}`, load_more: 'Show more',
      by: 'by', ebook: 'E-book (PDF)', print: 'Printed book', buy_ebook: 'Buy e-book', buy_print: 'Order printed copy',
      read: 'Read', download: 'Download', owned: 'In your library', out_of_stock: 'Out of stock', details: 'Details', close: 'Close',
      no_desc: 'Description coming soon.',
      how_title: 'How to buy',
      s1t: '1. Pick a book', s1d: 'Open a book and press “Buy”. You need to log in to buy.',
      s2t: '2. Pay', s2d: 'Send Money via bKash or Nagad to the number shown.',
      s3t: '3. Submit TrxID', s3d: 'Enter your number and TrxID. After verification the e-book appears in your library.',
      library_title: 'My Library', library_empty: 'No e-books approved yet.',
      orders_title: 'My Orders', orders_empty: 'No orders yet.',
      st_pending: 'Under review', st_approved: 'Approved', st_rejected: 'Rejected', note: 'Note',
      email: 'Email', password: 'Password (min 8 characters)', full_name: 'Full name', new_password: 'New password',
      forgot: 'Forgot password?', send_reset: 'Send reset link', reset_sent: 'A password reset link has been emailed to you.',
      save_password: 'Save password', password_changed: 'Password updated.',
      create_account: 'Create account', have_account: 'Already have an account? Log in', no_account: 'No account? Sign up',
      check_email: 'We sent a confirmation link to your email. Click it, then log in.',
      welcome_back: 'Welcome!',
      checkout_title: 'Complete your order', pay_method: 'Payment method', bkash: 'bKash', nagad: 'Nagad',
      pay_step1: (amt, num) => `Send exactly ${amt} via Send Money to: ${num}`,
      pay_step2: 'After paying, enter the TrxID you received below.',
      copy: 'Copy number', copied: 'Copied', sender_number: 'Number you paid from', trx_id: 'TrxID',
      delivery_name: 'Recipient name', phone: 'Phone number', address: 'Full address', submit_order: 'Submit order',
      amount: 'Amount', order_ok: 'Order submitted. It will be approved after verification.',
      login_first: 'Please log in to buy.',
      setup_needed: 'Site setup is incomplete (add your Supabase details in config.js).',
      footer_contact: 'Contact', footer_policy: 'Terms, privacy & refund policy',
      err_generic: 'Something went wrong. Please try again.',
      err_ERR_LOGIN: 'Please log in first.', err_ERR_BAD_INPUT: 'Invalid input.',
      err_ERR_BAD_SENDER: 'Sender number is invalid (use an 11-digit Bangladeshi number).',
      err_ERR_BAD_TRX: 'TrxID is invalid (6–20 letters/digits).',
      err_ERR_BAD_PHONE: 'Phone number is invalid.', err_ERR_NOT_AVAILABLE: 'This book is not available right now.',
      err_ERR_ALREADY_OWNED: 'This book is already in your library.', err_ERR_OUT_OF_STOCK: 'Printed copy is out of stock.',
      err_ERR_DELIVERY_REQUIRED: 'Please provide delivery name, phone and address.',
      err_ERR_TOO_MANY_PENDING: 'You have several orders awaiting verification. Please wait until they are approved.',
      err_ERR_TRX_USED: 'This TrxID has already been used.',
      err_ERR_FORBIDDEN: 'You are not allowed to do this.', err_ERR_NOT_FOUND: 'Not found.', err_ERR_ALREADY_DECIDED: 'This order was already decided.',
      err_auth: 'Email or password is incorrect.', err_pw_short: 'Password must be at least 8 characters.',
      err_open_file: 'Could not open the file. Please try again.'
    }
  };

  let lang = 'bn';
  try { const s = localStorage.getItem('bv_lang'); if (s === 'bn' || s === 'en') lang = s; } catch (e) { /* ignore */ }
  document.documentElement.lang = lang;

  const t = (k, ...a) => {
    const v = (STR[lang] && STR[lang][k] !== undefined) ? STR[lang][k] : (STR.bn[k] !== undefined ? STR.bn[k] : k);
    return typeof v === 'function' ? v(...a) : v;
  };

  function applyI18n(root) {
    (root || document).querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    (root || document).querySelectorAll('[data-i18n-ph]').forEach((n) => { n.setAttribute('placeholder', t(n.dataset.i18nPh)); });
    (root || document).querySelectorAll('[data-i18n-aria]').forEach((n) => { n.setAttribute('aria-label', t(n.dataset.i18nAria)); });
  }
  function setLang(l) {
    lang = l === 'en' ? 'en' : 'bn';
    try { localStorage.setItem('bv_lang', lang); } catch (e) { /* ignore */ }
    document.documentElement.lang = lang;
    applyI18n();
    document.dispatchEvent(new CustomEvent('bv:lang'));
  }

  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? '' : String(v));
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return n;
  }

  const money = (n) => '৳ ' + Number(n || 0).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', { maximumFractionDigits: 2 });
  const dateStr = (iso) => new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
  const catLabel = (c) => t('cat_' + (CATS.includes(c) ? c : 'other'));
  const bookTitle = (b) => (lang === 'en' && b.title_en) ? b.title_en : b.title_bn;

  function errMsg(e) {
    const m = String((e && e.message) || e || '');
    const code = m.match(/ERR_[A-Z_]+/);
    if (code && STR.bn['err_' + code[0]]) return t('err_' + code[0]);
    return t('err_generic');
  }

  let toastTimer;
  function toast(msg, kind) {
    let n = document.getElementById('toast');
    if (!n) { n = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(n); }
    n.textContent = msg;
    n.className = 'toast show' + (kind === 'error' ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { n.className = 'toast'; }, 4500);
  }

  function coverUrl(path) {
    if (!sb || !path) return null;
    return sb.storage.from('covers').getPublicUrl(path).data.publicUrl;
  }

  function coverEl(book, cls) {
    const url = coverUrl(book.cover_path);
    if (url) return el('img', { class: cls, src: url, alt: bookTitle(book), loading: 'lazy', decoding: 'async' });
    return el('div', { class: cls + ' cover-fallback', role: 'img', 'aria-label': bookTitle(book) },
      el('span', { text: bookTitle(book) }));
  }

  async function openSigned(bucket, path, download) {
    const w = window.open('', '_blank');
    try {
      const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 120, download ? { download: true } : undefined);
      if (error || !data || !data.signedUrl) throw error || new Error('no url');
      if (w) { w.opener = null; w.location.href = data.signedUrl; } else { window.location.href = data.signedUrl; }
    } catch (e) {
      if (w) w.close();
      toast(t('err_open_file'), 'error');
    }
  }

  async function getProfile(user) {
    if (!sb || !user) return null;
    const { data } = await sb.from('profiles').select('id,email,full_name,role').eq('id', user.id).maybeSingle();
    return data || null;
  }

  function wireDialog(d) {
    d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
    d.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => d.close()));
  }

  window.BV = { C, sb, configured, CATS, t, applyI18n, setLang, getLang: () => lang, el, money, dateStr, catLabel, bookTitle, errMsg, toast, coverEl, coverUrl, openSigned, getProfile, wireDialog };
})();
