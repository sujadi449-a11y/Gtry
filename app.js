// =====================================================================
//  GTRY Web - aplikasi (by JAD)
// =====================================================================
(function () {
  const C = window.GTRY_CONFIG || {};
  const API = window.API;
  const $ = (id) => document.getElementById(id);
  const COIN = 'coin.png';
  const S = { session: null, profile: null, stats: null, settings: null, route: '', timers: [], cache: {} };

  // ---------------------------------------------------------------- utils
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const nf = (n) => Number(n || 0).toLocaleString('id-ID');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const arr = (v) => (Array.isArray(v) ? v : []);
  const isAdmin = () => ['admin', 'owner'].includes(S.profile?.role);
  const isOwner = () => S.profile?.role === 'owner';
  const freeGacha = () => ['owner', 'streamer'].includes(S.profile?.role);
  const ROLE_NAME = { owner: 'Owner', admin: 'Admin', streamer: 'Streamer', user: 'Player' };
  const initials = (s) => (String(s || '?').replace(/[^a-z0-9]/gi, '').slice(0, 2) || '?').toUpperCase();
  const fmtDate = (d) => d ? new Date(d).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
  const ago = (d) => {
    if (!d) return '-';
    const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
    if (m < 1) return 'baru saja'; if (m < 60) return m + ' menit lalu';
    const h = Math.round(m / 60); if (h < 24) return h + ' jam lalu';
    return Math.round(h / 24) + ' hari lalu';
  };
  const waLink = (num, text) => {
    let n = String(num || '').replace(/\D/g, '');
    if (n.startsWith('0')) n = '62' + n.slice(1);
    return 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '');
  };
  function avatar(url, name, size) {
    return `<span class="av" style="width:${size}px;height:${size}px;font-size:${Math.round(size / 3)}px">${url ? `<img src="${esc(url)}" alt="">` : esc(initials(name))}</span>`;
  }
  function toast(msg, err) {
    const t = $('toast'); t.textContent = msg; t.className = 'toast show' + (err ? ' err' : '');
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = 'toast'), 3200);
  }
  function modal(html) { $('modalBox').innerHTML = html; $('modal').classList.add('show'); }
  function closeModal() { $('modal').classList.remove('show'); }
  function confirmBox(title, text, okLabel) {
    return new Promise((res) => {
      modal(`<h3 style="font-size:18px">${esc(title)}</h3><p style="margin:0;color:#b8c1c6;font-size:14px">${text}</p>
        <div class="row"><button class="btn o" style="flex:1" id="mNo">Batal</button><button class="btn" style="flex:1" id="mYes">${esc(okLabel || 'Ya')}</button></div>`);
      $('mNo').onclick = () => { closeModal(); res(false); };
      $('mYes').onclick = () => { closeModal(); res(true); };
    });
  }
  function pickFile() {
    return new Promise((res) => {
      const f = $('filePick'); f.value = '';
      f.onchange = () => res(f.files[0] || null);
      f.click();
    });
  }
  async function busy(btn, fn) {
    const old = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="mini"></span>';
    try { return await fn(); } catch (e) { toast(e.message || 'Terjadi kesalahan', true); } finally { btn.disabled = false; btn.innerHTML = old; }
  }

  // gambar item dari Growtopia Wiki (cache di browser)
  async function wikiImage(name) {
    if (!name) return null;
    const key = 'wiki:' + name.toLowerCase();
    try { const c = localStorage.getItem(key); if (c) return c === '-' ? null : c; } catch (e) {}
    let src = null;
    try {
      const u = 'https://growtopia.fandom.com/api.php?action=query&format=json&origin=*&prop=pageimages&piprop=thumbnail&pithumbsize=128&redirects=1&titles=' + encodeURIComponent(name);
      const j = await (await fetch(u)).json();
      const p = j.query && j.query.pages ? Object.values(j.query.pages)[0] : null;
      src = p && p.thumbnail ? p.thumbnail.source : null;
    } catch (e) {}
    try { localStorage.setItem(key, src || '-'); } catch (e) {}
    return src;
  }
  function hydrateWiki(root) {
    (root || document).querySelectorAll('img[data-wiki]').forEach(async (img) => {
      const src = await wikiImage(img.dataset.wiki);
      if (src) img.src = src; else if (img.dataset.fallback) img.outerHTML = `<span style="display:inline-block;width:${img.style.width || '100%'};height:${img.style.height || '100%'}">${starSvg(img.dataset.fallback)}</span>`; else img.style.visibility = 'hidden';
    });
  }

  // ---------------------------------------------------------------- icons
  const P = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', back: '<path d="M15 6l-6 6 6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    gift: '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H8a2.5 2.5 0 010-5c3 0 4 5 4 5zM12 7h4a2.5 2.5 0 000-5c-3 0-4 5-4 5z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M17 5a3.5 3.5 0 010 7M22 20c0-3-2-5-5-5.7"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    discord: '<path d="M7 7c1.6-.8 3.2-1.1 5-1.1s3.4.3 5 1.1l2 8.5c-1.3 1.2-2.8 2-4.3 2.5l-.9-1.5c-1.2.3-2.4.3-3.6 0l-.9 1.5C7.8 17.5 6.3 16.7 5 15.5z"/>',
    wa: '<path d="M4 20l1.3-3.9A8 8 0 1112 20a8 8 0 01-3.9-1z"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', chev: '<path d="M9 6l6 6-6 6"/>',
    dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="16" cy="16" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="16" cy="8" r="1.3" fill="currentColor"/><circle cx="8" cy="16" r="1.3" fill="currentColor"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 16.5c.8-1.6 2-2.4 3.5-2.4s2.7.8 3.5 2.4M14 10h4M14 13h3"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>'
  };
  const ic = (n, color, size) => `<svg viewBox="0 0 24 24" width="${size || 22}" height="${size || 22}" fill="none" stroke="${color || 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

  // ---------------------------------------------------------------- data
  async function loadMe() {
    S.session = await API.session();
    if (!S.session) { S.profile = S.stats = null; return; }
    S.profile = await API.me();
    S.stats = S.profile?.game_user_id ? await API.myStats(S.profile.game_user_id) : null;
  }
  async function settings() { if (!S.settings) S.settings = await API.settings(); return S.settings; }
  const coins = () => (S.stats ? Number(S.stats.coins || 0) : 0);
  const dcLink = () => (S.settings && S.settings.discord_invite) || C.DISCORD_INVITE;
  const waGroup = () => (S.settings && S.settings.wa_group) || C.WHATSAPP_GROUP;
  const isOn = (r) => !!r.online;
  const lastSeen = (r) => (isOn(r) ? 'Online' : 'aktif ' + ago(r.updated_at));

  // ---------------------------------------------------------------- shell
  const ROUTES = {
    '': { t: 'Beranda', v: viewHome, nav: 'home' },
    howto: { t: 'How to Play', v: viewHowTo, nav: '', back: true },
    topup: { t: 'Top Up Coin', v: viewTopUp, auth: true, nav: 'top' },
    shop: { t: 'Custom Item', v: viewShop, nav: 'shop' },
    gacha: { t: 'GTRY Gacha', v: viewGacha, nav: '' },
    profil: { t: 'Profil', v: viewProfile, auth: true, nav: 'akun' },
    sambung: { t: 'Sambungkan ke Game', v: viewLink, auth: true, nav: 'akun', back: true },
    toprich: { t: 'Top Rich', v: viewTopRich, nav: 'rich' },
    staff: { t: 'Staff GTRY', v: viewStaff, nav: '' },
    discord: { t: 'Discord GTRY', v: viewDiscord, nav: '', back: true },
    whatsapp: { t: 'WhatsApp GTRY', v: viewWhatsApp, nav: '', back: true },
    admin: { t: 'Panel Admin', v: viewAdmin, auth: true, admin: true, nav: '', back: true },
    login: { t: 'Masuk', v: viewLogin, bare: true },
    reset: { t: 'Password baru', v: viewReset, bare: true }
  };

  function header(r) {
    const h = $('hdr');
    const left = r.back
      ? `<button class="ib" data-act="back" aria-label="Kembali">${ic('back', '#fff')}</button>`
      : `<button class="ib" data-act="openDrawer" aria-label="Buka menu">${ic('menu', '#fff')}</button>`;
    const title = S.route === ''
      ? `<img src="logo.jpg" alt="" style="width:34px;height:34px;border-radius:10px"><span class="ttl brand"><b>G</b>TRY</span>`
      : `<span class="ttl">${esc(r.t)}</span>`;
    const right = S.session
      ? `<a class="chip" href="#/topup"><img src="${COIN}" alt="">${nf(coins())}</a><a href="#/profil" aria-label="Profil">${avatar(S.profile?.avatar_url, S.profile?.username, 38)}</a>`
      : `<a class="btn s" href="#/login">Masuk</a>`;
    h.innerHTML = left + title + right;
    h.classList.remove('hide');
  }
  function nav(active) {
    const a = (k) => (active === k ? ' on' : '');
    $('nav').innerHTML = `
      <a href="#/topup" class="${a('top')}">${ic('plus', null, 24)}Top Up</a>
      <a href="#/shop" class="${a('shop')}">${ic('gift', null, 24)}Item</a>
      <a href="#/" class="ctr${a('home')}"><span>${ic('home', '#fff', 26)}</span>Beranda</a>
      <a href="#/toprich" class="${a('rich')}">${ic('trophy', null, 24)}Top Rich</a>
      <a href="${S.session ? '#/profil' : '#/login'}" class="${a('akun')}">${ic('user', null, 24)}${S.session ? 'Akun' : 'Masuk'}</a>`;
    $('nav').classList.remove('hide');
  }
  function drawer() {
    const r = S.route;
    const m = (href, key, icon, label, extra) => `<a href="${href}" class="dm${r === key ? ' on' : ''}">${icon}<span style="flex:1">${label}</span>${extra || ''}</a>`;
    $('drawerBody').innerHTML = `
      <div class="row" style="height:64px;padding:0 10px 0 18px;border-bottom:1px solid var(--ln)">
        <img src="logo.jpg" alt="" style="width:36px;height:36px;border-radius:10px"><span class="brand" style="flex:1"><b>G</b>TRY</span>
        <button class="ib" data-act="closeDrawer" aria-label="Tutup menu">${ic('x', '#c9d1d5')}</button></div>
      ${S.session ? `<a href="#/profil" class="row" style="margin:14px 14px 4px;padding:12px;border-radius:16px;background:#11161d;border:1px solid rgba(255,255,255,.07)">
        ${avatar(S.profile?.avatar_url, S.profile?.username, 42)}
        <span style="flex:1;min-width:0"><b style="font:700 15px Sora,sans-serif">@${esc(S.profile?.username)}</b><br>
        <span style="font-size:12px;font-weight:600;color:${S.profile?.growid ? 'var(--ok)' : 'var(--am)'}">${S.profile?.growid ? 'GrowID: ' + esc(S.profile.growid) : 'Belum tersambung ke game'}</span></span>${ic('chev', '#6b757c', 18)}</a>` : ''}
      ${S.session ? '' : `<a href="#/login" class="row" style="margin:14px 14px 4px;padding:14px;border-radius:16px;background:linear-gradient(135deg,rgba(255,64,64,.18),#11161d);border:1px solid rgba(255,64,64,.3)">
        ${ic('user', '#ff6b6b', 26)}<span style="flex:1"><b style="font:700 15px Sora,sans-serif">Masuk / Daftar</b><br><span style="font-size:12px;color:var(--mute)">Buat top up, gacha, dan profil</span></span>${ic('chev', '#6b757c', 18)}</a>`}
      <nav style="padding:6px 10px 0;display:flex;flex-direction:column;gap:2px">
        <p class="dlab">Menu</p>
        ${m('#/', '', ic('home'), 'Beranda')}
        ${m('#/topup', 'topup', `<img src="${COIN}" alt="">`, 'Top Up Coin')}
        ${m('#/shop', 'shop', ic('gift'), 'Custom Item')}
        ${m('#/gacha', 'gacha', ic('dice', '#ffb02e'), 'GTRY Gacha', '<span class="pill" style="background:rgba(255,176,46,.16);color:var(--am)">Baru</span>')}
        ${m('#/toprich', 'toprich', ic('trophy'), 'Top Rich')}
        ${m('#/howto', 'howto', ic('phone'), 'How to Play')}
        ${m('#/staff', 'staff', ic('team'), 'Staff GTRY')}
        <p class="dlab">Lainnya</p>
        ${m('#/discord', 'discord', ic('discord', '#8f9bff'), 'Discord GTRY')}
        ${m('#/whatsapp', 'whatsapp', ic('wa', '#3ccf7c'), 'Grup WhatsApp')}
        ${isStandalone() ? '' : `<a href="#" class="dm" data-act="installApp">${ic('dl', '#ff6b6b')}<span style="flex:1">Install Aplikasi</span></a>`}
        ${isAdmin() ? m('#/admin', 'admin', ic('shield'), 'Panel Admin', '<span class="pill" style="background:rgba(255,64,64,.14);color:#ff6b6b">Admin</span>') : ''}
      </nav>
      ${S.session ? `<div style="margin:auto 14px 18px;padding:16px;border-radius:18px;background:linear-gradient(150deg,rgba(255,64,64,.16),#11161d 70%);border:1px solid rgba(255,64,64,.25);display:flex;flex-direction:column;gap:12px">
        <p class="stat k" style="padding:0;border:0;background:none;margin:0;color:var(--mute);font:700 11px Sora,sans-serif;letter-spacing:.14em;text-transform:uppercase">Coin GTRY</p>
        <p style="margin:-4px 0 0;display:flex;align-items:center;gap:10px;font:800 26px Sora,sans-serif"><img src="${COIN}" alt="" style="width:34px;height:34px">${nf(coins())}</p>
        <a href="#/topup" class="btn s" style="align-self:flex-start;min-height:44px">+ Top Up</a></div>` : ''}`;
  }

  async function render() {
    S.timers.forEach((t) => { clearInterval(t); clearTimeout(t); }); S.timers = [];
    closeModal(); $('drawer').classList.remove('show');
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, q] = raw.split('?');
    S.route = path.split('/')[0];
    S.query = new URLSearchParams(q || '');
    let r = ROUTES[S.route];
    if (!r) { location.hash = '#/'; return; }
    if (r.auth && !S.session) { location.hash = '#/login'; return; }
    if (r.admin && !isAdmin()) { location.hash = '#/'; return; }
    if (S.route === 'login' && S.session) { location.hash = '#/'; return; }
    document.body.classList.toggle('bare', !!r.bare);
    if (r.bare) { $('hdr').classList.add('hide'); $('nav').classList.add('hide'); }
    else { header(r); nav(r.nav); drawer(); }
    const v = $('view');
    v.onclick = null; v.style.paddingBottom = '';
    v.classList.remove('enter');
    v.innerHTML = r.bare ? '<div class="loading"><span class="mini"></span></div>' : skel(S.route);
    window.scrollTo(0, 0);
    const token = (S.renderToken = (S.renderToken || 0) + 1);
    try {
      await r.v(v);
      if (token !== S.renderToken) return;
      hydrateWiki(v);
      void v.offsetWidth; v.classList.add('enter'); setTimeout(() => v.classList.remove('enter'), 900);
      countUp(v); startCarousel(v);
    }
    catch (e) { console.error(e); v.innerHTML = `<div class="card pad empty">Gagal memuat: ${esc(e.message)}<br><br><button class="btn s" data-act="reload">Coba lagi</button></div>`; }
  }

  // ---------------------------------------------------------------- views
  async function viewLogin(v) {
    const mode = S.query.get('m') === 'daftar' ? 'daftar' : S.query.get('m') === 'lupa' ? 'lupa' : 'masuk';
    v.style.paddingBottom = '32px';
    v.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:12px;padding-top:30px;text-align:center">
        <img src="logo.jpg" alt="Logo GTRY" style="width:104px;height:104px;border-radius:26px;box-shadow:0 0 0 1px rgba(255,255,255,.12),0 0 50px rgba(255,64,64,.35)">
        <h1 style="font:800 40px Sora,sans-serif"><span style="color:var(--em)">G</span>TRY</h1>
        <p class="sub" style="margin:0">Masuk buat top up coin, beli custom item, dan lihat profil GrowID kamu.</p>
      </div>
      ${mode === 'lupa' ? `
        <div class="card pad" style="display:flex;flex-direction:column;gap:14px">
          <b style="font:700 16px Sora,sans-serif">Lupa password</b>
          <label class="lbl">Email<input class="inp" id="em" type="email" placeholder="kamu@email.com" autocomplete="email"></label>
          <button class="btn big" data-act="doReset">Kirim link reset</button>
          <a href="#/login" style="text-align:center;color:var(--em);font-weight:600;font-size:14px">Kembali ke Masuk</a>
        </div>` : `
        <div class="tabs"><button class="${mode === 'masuk' ? 'on' : ''}" data-act="go" data-href="#/login">Masuk</button><button class="${mode === 'daftar' ? 'on' : ''}" data-act="go" data-href="#/login?m=daftar">Daftar</button></div>
        <form id="authForm" style="display:flex;flex-direction:column;gap:14px">
          ${mode === 'daftar' ? '<label class="lbl">Username<input class="inp" id="un" required maxlength="24" placeholder="Nama tampilan"></label>' : ''}
          <label class="lbl">Email<input class="inp" id="em" type="email" required placeholder="kamu@email.com" autocomplete="email"></label>
          <label class="lbl">Password<input class="inp" id="pw" type="password" required minlength="8" placeholder="Minimal 8 karakter" autocomplete="${mode === 'daftar' ? 'new-password' : 'current-password'}"></label>
          ${mode === 'masuk' ? '<a href="#/login?m=lupa" style="align-self:flex-end;color:var(--em);font-weight:600;font-size:13px">Lupa password?</a>' : ''}
          <button class="btn big" type="submit">${mode === 'daftar' ? 'Buat Akun' : 'Masuk'} ${ic('arrow', '#fff', 18)}</button>
        </form>
        <div class="row" style="color:var(--mute2);font-size:13px"><span style="flex:1;height:1px;background:var(--ln)"></span>atau<span style="flex:1;height:1px;background:var(--ln)"></span></div>
        <button class="btn d big" data-act="discordLogin">${ic('discord', '#fff')} Masuk dengan Discord</button>`}
      <a href="#/howto" style="text-align:center;color:var(--mute);font-size:14px">Belum pernah main? <b style="color:var(--ink)">Lihat cara main</b></a>
      <p class="note" style="text-align:center;margin-top:8px">GTRY Private Server. Tidak berafiliasi dengan Ubisoft atau Growtopia resmi.</p>`;
    const f = $('authForm');
    if (f) f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]');
      await busy(btn, async () => {
        const em = $('em').value.trim(), pw = $('pw').value;
        if (mode === 'daftar') {
          const needConfirm = await API.signUp(em, pw, $('un').value.trim());
          if (needConfirm) {
            modal(`<h3 style="font-size:18px">Cek email kamu</h3><p style="margin:0;color:#b8c1c6;font-size:14px">Kami kirim link konfirmasi ke <b>${esc(em)}</b>. Buka link itu, lalu kembali ke sini buat masuk.</p><button class="btn" data-act="closeModal">Oke</button>`);
            return;
          }
        } else {
          await API.signIn(em, pw);
        }
        await afterLogin();
      });
    };
  }
  async function viewReset(v) {
    v.innerHTML = `<div class="card pad" style="display:flex;flex-direction:column;gap:14px;margin-top:40px">
      <b style="font:700 18px Sora,sans-serif">Buat password baru</b>
      <label class="lbl">Password baru<input class="inp" id="npw" type="password" minlength="8" placeholder="Minimal 8 karakter"></label>
      <button class="btn big" data-act="savePw">Simpan password</button></div>`;
  }
  async function afterLogin() {
    await loadMe(); S.settings = null;
    location.hash = '#/';
    if (S.route === '') render();
  }

  async function viewHome(v) {
    const [ev, set, srv] = await Promise.all([API.events(), settings(), API.serverStatus ? API.serverStatus() : null]);
    const today = new Date().toISOString().slice(0, 10);
    const events = arr(ev).filter((e) => e.show_home && (!e.ends_on || e.ends_on >= today));
    const linked = !!S.profile?.game_user_id;
    const guest = !S.session;
    v.innerHTML = `
      ${guest
        ? `<div><p class="sub" style="margin:0">Selamat datang di</p><h1 class="h1">GTRY <b>Private Server</b></h1></div>`
        : `<div><p class="sub" style="margin:0">Selamat datang,</p><h1 class="h1">@${esc(S.profile?.username)}</h1></div>`}
      ${set.announcement ? `<div class="bar" style="border-color:rgba(255,176,46,.35);background:rgba(255,176,46,.08);align-items:flex-start">${ic('info', '#ffb02e')}<div style="flex:1"><b>Pengumuman</b><br><span style="color:#e8dcc4;white-space:pre-line">${esc(set.announcement)}</span></div></div>` : ''}
      <div style="border-radius:22px;overflow:hidden;border:1px solid var(--ln);position:relative">
        <img src="kv.jpg" alt="GTRY Private Server" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">
        ${srv ? `<div class="row" style="position:absolute;left:0;right:0;bottom:0;padding:40px 16px 12px;background:linear-gradient(transparent,rgba(0,0,0,.85))">
          <span style="width:8px;height:8px;border-radius:50%;background:#23a55a;box-shadow:0 0 10px #23a55a"></span>
          <b style="font:700 13px Sora,sans-serif"><span data-count="${Number(srv.online_players) || 0}">${nf(srv.online_players)}</span> pemain online</b>
          <span style="margin-left:auto;color:#c9d1d5;font-size:12px">${nf(srv.total_players)} pemain tercatat</span></div>` : ''}
      </div>
      ${guest ? `<div class="card pad" style="display:flex;flex-direction:column;gap:12px;background:linear-gradient(150deg,rgba(255,64,64,.14),var(--card) 70%);border-color:rgba(255,64,64,.3)">
          <b style="font:800 18px Sora,sans-serif">Gabung sekarang, gratis!</b>
          <span style="color:#c9d1d5;font-size:14px">Bikin akun buat top up coin, buka gacha, beli custom item, dan pamerin ID Card GrowID kamu.</span>
          <div class="row"><a class="btn" style="flex:1" href="#/login?m=daftar">Daftar</a><a class="btn o" style="flex:1" href="#/login">Masuk</a></div></div>`
        : `<div class="grid2">
          <div class="stat"><p class="k">Coin GTRY</p><p class="v"><img src="${COIN}" alt=""><span data-count="${coins()}">${nf(coins())}</span></p><p class="s">di inventory game</p></div>
          <div class="stat"><p class="k">Total Lock</p><p class="v"><span data-count="${Number(S.stats?.lock_value) || 0}">${nf(S.stats?.lock_value)}</span></p><p class="s">nilai dalam WL</p></div>
        </div>
        ${linked
          ? `<a href="#/profil" class="bar" style="border-color:rgba(35,165,90,.35);background:rgba(35,165,90,.07)">${ic('link', '#3ccf7c')}<div style="flex:1"><b>Tersambung ke game</b><br><span style="color:var(--mute)">GrowID: ${esc(S.profile.growid)} · sinkron ${ago(S.stats?.updated_at)}</span></div></a>`
          : `<a href="#/sambung" class="bar" style="border-color:rgba(255,176,46,.35);background:rgba(255,176,46,.07)">${ic('link', '#ffb02e')}<div style="flex:1"><b>Sambungkan akun game</b><br><span style="color:#b8c1c6">Biar coin, lock, dan inventory kamu muncul di sini.</span></div>${ic('chev', '#ffb02e', 18)}</a>`}`}
      <a href="#/gacha" class="row" style="gap:14px;padding:14px 16px;border-radius:22px;border:1px solid rgba(255,176,46,.35);background:radial-gradient(ellipse at 15% 50%,rgba(255,176,46,.2),transparent 60%),linear-gradient(135deg,#2a0d10,#0d1117)">
        <span style="width:92px;flex:none;animation:fl 3.4s ease-in-out infinite;filter:drop-shadow(0 10px 14px rgba(0,0,0,.5))">${chestArt({ art: 'red' })}</span>
        <span style="flex:1"><span class="pill" style="background:rgba(255,176,46,.16);color:var(--am)">BARU</span><br><b style="font:800 20px Sora,sans-serif">GTRY Gacha</b><br><span style="color:#c9d1d5;font-size:13px">Buka peti, dapat item langka langsung ke inventory!</span></span>
        ${ic('chev', '#ffb02e', 22)}</a>
      <h2 style="font:800 16px Sora,sans-serif;text-transform:uppercase;letter-spacing:.04em;margin-top:4px">Menu</h2>
      <div class="grid2">
        ${menuCard('#/topup', `<img src="${COIN}" alt="" style="width:26px;height:26px">`, 'Top Up Coin', 'QRIS semua bank', '255,176,46')}
        ${menuCard('#/shop', ic('gift', '#ff4040'), 'Custom Item', 'Beli pakai coin', '255,64,64')}
        ${menuCard('#/toprich', ic('trophy', '#c79bff'), 'Top Rich', 'Lock terbanyak', '199,155,255')}
        ${menuCard('#/howto', ic('phone', '#4cc9ff'), 'How to Play', 'Android, iOS, PC', '76,201,255')}
        ${menuCard('#/staff', ic('team', '#4ade80'), 'Staff GTRY', 'Tim di balik server', '74,222,128')}
        ${menuCard('#/discord', ic('discord', '#8f9bff'), 'Komunitas', 'Discord & WhatsApp', '143,155,255')}
      </div>
      ${events.length ? `<h2 style="font:800 16px Sora,sans-serif;text-transform:uppercase;letter-spacing:.04em;margin-top:4px">Event Aktif</h2>
        <div><div class="car">${events.map((e) => `<div class="card" style="overflow:hidden">
          ${e.image_url ? `<img src="${esc(e.image_url)}" alt="${esc(e.title)}" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">` : ''}
          <div class="cb"><b style="font:700 16px Sora,sans-serif">${esc(e.title)}</b>${e.description ? `<p style="margin:6px 0 0;color:#b8c1c6;font-size:14px;white-space:pre-line">${esc(e.description)}</p>` : ''}
          ${e.starts_on || e.ends_on ? `<p class="note" style="margin-top:8px">${esc(e.starts_on || '')}${e.ends_on ? ' sampai ' + esc(e.ends_on) : ''}</p>` : ''}</div></div>`).join('')}</div>
        ${events.length > 1 ? `<div class="dots" style="margin-top:10px">${events.map((_, k) => `<button class="${k ? '' : 'on'}" data-i="${k}" aria-label="Event ${k + 1}"></button>`).join('')}</div>` : ''}</div>` : ''}`;
  }
  const menuCard = (href, icon, title, sub, rgb) => `<a href="${href}" class="mi" style="background:linear-gradient(160deg,rgba(${rgb},.14),var(--card) 70%);border-color:rgba(${rgb},.25)"><span class="ic" style="background:rgba(${rgb},.16)">${icon}</span><span><b>${title}</b><br><span>${sub}</span></span></a>`;

  async function viewHowTo(v) {
    const t = S.query.get('t') === 'o' ? 'o' : 'a';
    const step = (n, text, btn) => `<div class="row" style="align-items:flex-start;gap:14px"><span style="flex:none;width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:var(--in);border:1px solid var(--ln);font:800 16px Sora,sans-serif;color:var(--am)">${n}</span><div style="display:flex;flex-direction:column;gap:10px;align-items:flex-start"><p style="margin:7px 0 0;font-size:16px">${text}</p>${btn || ''}</div></div>`;
    v.innerHTML = `
      <div><h1 class="h1" style="text-transform:uppercase">Cara <b>Main</b></h1><p class="sub">Pilih perangkatmu, lalu ikuti langkahnya.</p></div>
      <div class="tabs"><button class="${t === 'a' ? 'on' : ''}" data-act="go" data-href="#/howto">Android</button><button class="${t === 'o' ? 'on' : ''}" data-act="go" data-href="#/howto?t=o">iOS / PC / Mac</button></div>
      <div class="card pad" style="display:flex;flex-direction:column;gap:20px">
        ${t === 'a'
          ? step(1, 'Download APK GTRY.', `<a class="btn s" style="background:rgba(255,176,46,.1);color:var(--am);box-shadow:inset 0 0 0 1px rgba(255,176,46,.5)" href="${esc(C.APK_LINK)}" target="_blank" rel="noopener">${ic('dl', null, 16)} Download APK</a>`) +
            step(2, 'Buka link All Host, lalu ikuti panduannya.', `<a class="btn s o" href="${esc(C.ALLHOST_LINK)}" target="_blank" rel="noopener">Buka All Host</a>`) +
            step(3, 'Buka aplikasinya dan selamat bermain!')
          : step(1, 'Buka link All Host.', `<a class="btn s o" href="${esc(C.ALLHOST_LINK)}" target="_blank" rel="noopener">Buka All Host</a>`) +
            step(2, 'Pilih panduan sesuai perangkatmu, lalu ikuti sampai selesai.') +
            step(3, 'Buka Growtopia, tekan Play, dan selamat bermain!')}
        <div class="row"><code style="flex:1;min-width:0;padding:12px;background:var(--in);border:1px solid var(--ln);border-radius:10px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:500 13px 'Courier New',monospace;color:var(--em)">${esc(C.ALLHOST_LINK)}</code><button class="btn s gr" data-act="copy" data-text="${esc(C.ALLHOST_LINK)}">Salin</button></div>
      </div>
      <div class="card pad" style="border-color:rgba(255,64,64,.3);background:rgba(255,64,64,.06);display:flex;flex-direction:column;gap:10px">
        <b style="font:700 15px Sora,sans-serif">Sudah bisa main? Sambungkan akunmu</b>
        <p style="margin:0;color:#b8c1c6;font-size:14px">Buka Akun, tekan "Sambungkan ke Game", lalu ketik kodenya di game:</p>
        <code style="align-self:flex-start;padding:8px 12px;border-radius:8px;background:var(--in);font:700 15px 'Courier New',monospace;color:var(--am)">/cont KODE</code>
        <a href="#/sambung" style="color:var(--em);font-weight:700;font-size:14px">Sambungkan sekarang →</a>
      </div>`;
  }

  // harga & bonus top up (sama persis dengan hitungan di database)
  function coinQuote(set, c) {
    c = Math.floor(Number(c) || 0);
    const pk = arr(set.packages).find((p) => Number(p.coin) === c && Number(p.price) > 0);
    const per = Number(set.coin_price) || 0, min = Math.max(1, Number(set.coin_min) || 1), max = Number(set.coin_max) || 0;
    const be = Number(set.bonus_every) || 0, ba = Number(set.bonus_amount) || 0;
    const bonus = be > 0 && ba > 0 ? Math.floor(c / be) * ba : 0;
    if (c < 1) return { c, bonus: 0, price: 0, err: 'Isi jumlah coin dulu' };
    if (pk) return { c, bonus, price: Number(pk.price), pkg: true };
    if (per <= 0) return { c, bonus, price: 0, err: 'Pilih salah satu paket' };
    if (c < min) return { c, bonus, price: 0, err: `Minimal beli ${nf(min)} coin` };
    if (max > 0 && c > max) return { c, bonus, price: 0, err: `Maksimal ${nf(max)} coin sekali order` };
    return { c, bonus, price: c * per };
  }

  async function viewTopUp(v) {
    const set = await settings();
    const pk = arr(set.packages).filter((p) => Number(p.coin) > 0 && Number(p.price) > 0);
    if (!S.profile?.game_user_id) { v.innerHTML = needLink('top up coin'); return; }
    const per = Number(set.coin_price) || 0, custom = per > 0;
    const be = Number(set.bonus_every) || 0, ba = Number(set.bonus_amount) || 0;
    let amt = pk.length ? Number(pk[Math.min(2, pk.length - 1)].coin) : Math.max(10, Number(set.coin_min) || 1), order = null;
    const sum = () => {
      const q = coinQuote(set, amt);
      $('tuBonus').innerHTML = q.bonus > 0 ? `<span class="bonus">🎁 +${nf(q.bonus)} bonus</span>` : '';
      $('tuSum').innerHTML = `
        <div><dt>Kode order</dt><dd style="font-family:'Courier New',monospace">${order ? esc(order.code) : '-'}</dd></div>
        <div><dt>GrowID</dt><dd>${esc(S.profile.growid)}</dd></div>
        <div><dt>Beli</dt><dd class="cn"><img src="${COIN}" alt="">${nf(q.c)} Coin</dd></div>
        ${q.bonus > 0 ? `<div><dt>Bonus</dt><dd style="color:#3ccf7c;font-weight:800">+${nf(q.bonus)} Coin</dd></div>
        <div><dt>Total diterima</dt><dd class="cn" style="font-weight:800"><img src="${COIN}" alt="">${nf(q.c + q.bonus)} Coin</dd></div>` : ''}
        <div><dt>Total bayar</dt><dd style="font:800 20px Sora,sans-serif">${q.err ? '-' : rp(q.price)}</dd></div>`;
      v.querySelectorAll('[data-act="pickPack"]').forEach((b) => b.classList.toggle('on', Number(b.dataset.c) === q.c));
      if (!order) {
        $('payBox').innerHTML = `<p style="margin:0;color:#b8c1c6;font-size:14px;text-align:center">QRIS dibuat setelah kamu menekan Bayar.</p>
          ${q.err ? `<button class="btn big gr" disabled>${esc(q.err)}</button>` : `<button class="btn big" data-act="pay">Bayar ${rp(q.price)}</button>`}`;
      }
    };
    v.innerHTML = `
      <div><h1 class="h1">Top Up Coin GTRY</h1><p class="sub">Bayar pakai QRIS, coin dikirim ke inventory GrowID kamu.</p></div>
      ${be > 0 && ba > 0 ? `<div class="promo"><i>🎁</i><span><b>Promo bonus!</b> Tiap beli ${nf(be)} coin dapat <b>${nf(ba)} coin gratis</b>.</span></div>` : ''}
      <section class="card"><div class="ch"><span style="display:flex;align-items:center;color:var(--ink)"><i class="num">1</i><b>${custom ? 'Jumlah Coin' : 'Pilih Paket'}</b></span>${custom ? `<span>${rp(per)} / coin</span>` : ''}</div>
        <div class="cb" style="display:flex;flex-direction:column;gap:14px">
          ${custom ? `<div class="amt">
              <button class="ib" data-act="step" data-d="-1" aria-label="Kurangi">−</button>
              <label class="amt-in"><img src="${COIN}" alt=""><input id="tuAmt" type="number" inputmode="numeric" min="1" value="${amt}" aria-label="Jumlah coin"><span>Coin</span></label>
              <button class="ib" data-act="step" data-d="1" aria-label="Tambah">+</button></div>
            <div id="tuBonus" style="text-align:center;min-height:24px"></div>` : '<div id="tuBonus" class="hide"></div>'}
          ${pk.length ? `${custom ? '<p class="note" style="margin:0">Atau pilih cepat:</p>' : ''}<div class="grid2">${pk.map((x) => `<button class="pk" data-act="pickPack" data-c="${x.coin}"><img src="${COIN}" alt=""><span><b>${nf(x.coin)}</b><small>${rp(x.price)}</small></span></button>`).join('')}</div>`
            : custom ? '' : '<p class="empty">Admin belum mengisi paket.</p>'}
        </div></section>
      <section class="card"><div class="ch"><span style="display:flex;align-items:center;color:var(--ink)"><i class="num">2</i><b>Ringkasan</b></span></div>
        <dl class="dl cb" id="tuSum" style="padding-top:4px;padding-bottom:6px"></dl></section>
      <section class="card"><div class="ch"><span style="display:flex;align-items:center;color:var(--ink)"><i class="num">3</i><b>Bayar</b></span></div>
        <div class="cb" id="payBox" style="display:flex;flex-direction:column;gap:14px;align-items:center"></div></section>`;
    sum();
    const inp = $('tuAmt');
    if (inp) inp.oninput = () => { amt = Math.max(0, Math.floor(Number(inp.value) || 0)); sum(); };
    v.onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b || order) return;
      if (b.dataset.act === 'pickPack') { amt = Number(b.dataset.c); if (inp) inp.value = amt; sum(); }
      if (b.dataset.act === 'step') { const st = be > 0 ? be : 1; amt = Math.max(0, amt + Number(b.dataset.d) * st); if (inp) inp.value = amt; sum(); }
      if (b.dataset.act === 'pay') {
        const q = coinQuote(set, amt); if (q.err) return toast(q.err, true);
        const box = $('payBox');
        box.innerHTML = `<div role="status" style="padding:26px 0 20px;display:flex;flex-direction:column;align-items:center;gap:16px"><div class="spin"><i></i><img src="${COIN}" alt=""></div><b style="font:700 16px Sora,sans-serif">Menyiapkan QRIS…</b><span class="note" style="margin-top:-10px">Tunggu sebentar ya</span></div>`;
        try {
          const [o] = await Promise.all([API.createOrder(q.c), sleep(1800)]);
          order = o; if (inp) inp.disabled = true;
          v.querySelectorAll('[data-act="pickPack"],[data-act="step"]').forEach((x) => (x.disabled = true));
          const bonus = Number(o.bonus) || 0;
          sum();
          const when = new Date(o.created_at || Date.now()).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
          const text = [
            '*🧾 KONFIRMASI TOP UP GTRY*',
            '━━━━━━━━━━━━━━━━━━',
            `▸ Kode Order : *${o.code}*`,
            `▸ GrowID : *${o.growid}*`,
            `▸ Jumlah : *${nf(o.coins)} Coin GTRY*`,
            ...(bonus > 0 ? [`▸ Bonus : *+${nf(bonus)} Coin*`, `▸ Total Diterima : *${nf(Number(o.coins) + bonus)} Coin*`] : []),
            `▸ Total Bayar : *${rp(o.price)}*`,
            '▸ Metode : QRIS',
            `▸ Waktu : ${when} WIB`,
            '━━━━━━━━━━━━━━━━━━',
            'Halo admin, saya sudah melakukan pembayaran. Bukti transfer saya lampirkan di chat ini.',
            '',
            'Mohon dicek ya, terima kasih 🙏',
            '',
            `_Dikirim dari ${location.host || 'web GTRY'}_`].join('\n');
          $('payBox').innerHTML = `<div class="rise" style="width:100%;display:flex;flex-direction:column;gap:14px;align-items:center">
            <img src="${esc(set.qris_url || 'qris.jpg')}" alt="QRIS GTRY" style="width:290px;max-width:100%;border-radius:14px;background:#fff">
            <p style="margin:0;color:#b8c1c6;font-size:14px;text-align:center">Bayar tepat <b style="color:var(--ink)">${rp(o.price)}</b>, lalu kirim bukti transfer ke admin lewat WhatsApp.</p>
            <a class="btn g big" href="${waLink(set.wa_number, text)}" target="_blank" rel="noopener">${ic('wa', '#fff', 20)} Konfirmasi via WhatsApp</a>
            <div class="bar w100" style="border-color:rgba(255,176,46,.3);background:rgba(255,176,46,.08);color:#ffcf7a">${ic('clock')}<span>Status: menunggu konfirmasi admin. Coin masuk otomatis saat kamu online.</span></div>
            <a href="#/profil" style="color:var(--mute);font-size:13px">Lihat riwayat di Akun</a></div>`;
        } catch (err) { toast(err.message, true); order = null; sum(); }
      }
    };
  }
  const needLink = (what) => `<div class="card pad" style="text-align:center;display:flex;flex-direction:column;gap:14px;align-items:center;margin-top:20px">
    ${ic('link', '#ffb02e', 40)}<b style="font:700 18px Sora,sans-serif">Sambungkan akun game dulu</b>
    <p style="margin:0;color:#b8c1c6;font-size:14px">Buat ${what}, akun web kamu harus tersambung ke GrowID.</p>
    <a class="btn" href="#/sambung">Sambungkan sekarang</a></div>`;

  async function viewShop(v) {
    const items = arr(await API.shopItems()).filter((i) => i.active);
    v.innerHTML = `
      <div><h1 class="h1">Toko <b>Item</b></h1><p class="sub">Item eksklusif GTRY, dibeli pakai coin.</p></div>
      <div class="bar" style="border-color:rgba(76,201,255,.25);background:rgba(76,201,255,.07);color:#a9e4ff">${ic('info')}<span>Pastikan kamu online di game. Coin dipotong dan item dikirim langsung ke inventory.</span></div>
      <div class="grid2">${items.map((i) => {
        const out = i.stock !== null && i.stock <= 0;
        return `<article class="shop" data-buy="${i.id}" style="cursor:pointer">
          <div class="im">${itemPic(i, 96)}</div>
          ${out ? '<span class="tag">Habis</span>' : i.stock !== null ? `<span class="tag">Sisa ${nf(i.stock)}</span>` : ''}
          <div class="bd"><b>${esc(i.name)}</b><p>${esc(i.description || '')}</p>
            <span class="price"><img src="${COIN}" alt="">${nf(i.price)}</span>
            ${out ? '<button class="btn s gr" disabled>Stok habis</button>' : `<button class="btn s" data-buy="${i.id}">Beli</button>`}
          </div></article>`;
      }).join('') || '<p class="empty" style="grid-column:1/-1">Belum ada item. Tunggu admin menambahkan ya.</p>'}</div>`;
    v.onclick = (e) => {
      const b = e.target.closest('[data-buy]'); if (!b) return;
      const it = items.find((x) => x.id == b.dataset.buy); if (it) buySheet(it);
    };
  }

  // ------------------------------------------------ beli custom item (sheet)
  const GIFT_SVG = `<svg viewBox="0 0 120 120" width="100%" height="100%"><defs><linearGradient id="gbx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a5a"/><stop offset="1" stop-color="#b3121b"/></linearGradient></defs>
    <rect x="18" y="52" width="84" height="56" rx="6" fill="url(#gbx)"/><rect x="18" y="52" width="84" height="10" fill="#000" opacity=".18"/>
    <rect x="53" y="52" width="14" height="56" fill="#ffd166"/>
    <g class="lid"><rect x="12" y="36" width="96" height="20" rx="5" fill="#ff4040"/><rect x="53" y="36" width="14" height="20" fill="#ffd166"/>
    <path d="M60 36c-8-14-26-16-26-6 0 7 14 7 26 6zM60 36c8-14 26-16 26-6 0 7-14 7-26 6z" fill="#ffd166" stroke="#e0a800" stroke-width="2"/></g></svg>`;
  function closeSheet() { const s = $('sheet'); if (!s) return; s.classList.remove('show'); clearInterval(S.buyPoll); setTimeout(() => s.remove(), 260); }
  function openSheet(html) {
    closeSheet(); const old = $('sheet'); if (old) old.remove();
    const s = document.createElement('div'); s.id = 'sheet'; s.className = 'sheet';
    s.innerHTML = `<div class="sbg" data-close></div><div class="sbox"><span class="grab"></span><div id="sheetIn">${html}</div></div>`;
    document.body.appendChild(s); void s.offsetWidth; s.classList.add('show');
    s.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
    return s;
  }
  const itemPic = (it, size) => it.image_url
    ? `<img src="${esc(it.image_url)}" alt="" style="width:${size}px;height:${size}px;object-fit:contain;image-rendering:pixelated">`
    : `<img data-wiki="${esc(it.name)}" data-fallback="#ff6b6b" alt="" style="width:${size}px;height:${size}px;object-fit:contain;image-rendering:pixelated">`;

  function buySheet(it) {
    const guest = !S.session, linked = !!S.profile?.game_user_id;
    const have = coins(), after = have - it.price, short = linked && after < 0;
    const online = !!S.stats && isOn(S.stats);
    const out = it.stock !== null && it.stock <= 0;
    let action;
    if (guest) action = `<a class="btn" href="#/login" data-close style="width:100%">${ic('user', '#fff', 18)} Masuk buat beli</a>`;
    else if (!linked) action = `<a class="btn" href="#/sambung" data-close style="width:100%">${ic('link', '#fff', 18)} Sambungkan akun game dulu</a>`;
    else if (out) action = `<button class="btn gr" disabled style="width:100%">Stok habis</button>`;
    else if (short) action = `<a class="btn am" href="#/topup" data-close style="width:100%"><img src="${COIN}" alt="" style="width:20px;height:20px"> Top up ${nf(-after)} coin lagi</a>`;
    else action = `<div class="swipe" id="swipe"><span class="st">Geser buat beli ›››</span><span class="fill"></span><span class="knob" id="knob"><img src="${COIN}" alt=""></span></div>`;
    const s = openSheet(`
      <div class="bhero">
        <span class="rays"></span><span class="glow"></span>
        <span class="bitem">${itemPic(it, 120)}</span>
        ${it.stock !== null ? `<span class="tag" style="top:12px;left:12px">${out ? 'Habis' : 'Sisa ' + nf(it.stock)}</span>` : ''}
        <button class="ib" data-close aria-label="Tutup" style="position:absolute;top:10px;right:10px;background:rgba(0,0,0,.45)">${ic('x', '#fff', 18)}</button>
      </div>
      <div style="padding:16px 18px 6px;display:flex;flex-direction:column;gap:12px">
        <div><span class="pill" style="background:rgba(255,64,64,.15);color:#ff8a8a">CUSTOM ITEM GTRY</span>
          <h2 style="font:800 22px Sora,sans-serif;margin:8px 0 4px">${esc(it.name)}</h2>
          ${it.description ? `<p style="margin:0;color:#b8c1c6;font-size:14px;line-height:1.55;white-space:pre-line">${esc(it.description)}</p>` : ''}</div>
        <div class="rcpt">
          <div><span>Harga</span><b class="cn"><img src="${COIN}" alt="">${nf(it.price)}</b></div>
          ${linked ? `<div><span>Coin kamu</span><b>${nf(have)}</b></div>
          <div class="sep"></div>
          <div><span>Sisa setelah beli</span><b style="color:${short ? '#ff6b6b' : '#3ccf7c'}">${short ? 'Kurang ' + nf(-after) : nf(after)}</b></div>
          <div><span>Dikirim ke</span><b class="row" style="gap:6px"><i class="dot ${online ? 'on' : ''}"></i>${esc(S.profile.growid)}</b></div>` : ''}
        </div>
        ${linked && !short && !out && !online ? `<div class="bar" style="border-color:rgba(255,176,46,.3);background:rgba(255,176,46,.07);font-size:13px">${ic('info', '#ffb02e')}<span>Kamu lagi offline. Pesanan tetap dibuat dan item dikirim begitu kamu masuk game.</span></div>` : ''}
        ${action}
        <p class="note" style="text-align:center;margin:0 0 6px">Coin dipotong di game saat item dikirim. Inventory penuh? Item masuk Extra Backpack. Dua-duanya penuh? Item nunggu sampai ada slot kosong.</p>
      </div>`);
    hydrateWiki(s);
    const sw = $('swipe'); if (sw) swipeToBuy(sw, () => doBuy(it));
  }

  function swipeToBuy(el, done) {
    const knob = el.querySelector('.knob'), fill = el.querySelector('.fill');
    let x0 = null, dx = 0, max = 0, fired = false;
    const set = (v) => { knob.style.transform = `translateX(${v}px)`; fill.style.width = (v + 52) + 'px'; el.querySelector('.st').style.opacity = 1 - v / max; };
    const down = (e) => { if (fired) return; x0 = (e.touches ? e.touches[0] : e).clientX - dx; max = el.clientWidth - knob.offsetWidth - 8; knob.style.transition = fill.style.transition = 'none'; beep(660, 0, 0.05, 'sine', 0.05); };
    const move = (e) => { if (x0 === null) return; dx = Math.max(0, Math.min(max, (e.touches ? e.touches[0] : e).clientX - x0)); set(dx); if (e.cancelable) e.preventDefault(); };
    const up = () => {
      if (x0 === null) return; x0 = null; knob.style.transition = fill.style.transition = '';
      if (dx >= max * 0.9) { fired = true; set(max); el.classList.add('ok'); beep(880, 0, 0.12, 'sine', 0.08); setTimeout(done, 220); }
      else { dx = 0; set(0); }
    };
    knob.addEventListener('pointerdown', down); window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up);
    knob.addEventListener('touchstart', down, { passive: true }); window.addEventListener('touchmove', move, { passive: false }); window.addEventListener('touchend', up);
  }

  async function doBuy(it) {
    const box = $('sheetIn'); if (!box) return;
    box.innerHTML = `<div class="bstage">
        <div class="gift" id="gift"><span class="fly">${itemPic(it, 64)}</span><span class="gbox">${GIFT_SVG}</span></div>
        <h3 id="bT" style="font:800 20px Sora,sans-serif;margin:0">Bikin pesanan...</h3>
        <p id="bS" class="sub" style="margin:0">Tunggu sebentar ya</p>
        <div class="steps"><span class="on" id="s1">${ic('check', null, 14)} Pesanan</span><i></i><span id="s2">${ic('check', null, 14)} Dikirim</span><i></i><span id="s3">${ic('check', null, 14)} Masuk tas</span></div>
        <div id="bR"></div>
      </div>`;
    hydrateWiki(box);
    let order;
    try { [order] = await Promise.all([API.buyItem(it.id), new Promise((r) => setTimeout(r, 1300))]); }
    catch (err) {
      $('gift').classList.add('bad'); $('bT').textContent = 'Gagal beli'; $('bS').textContent = err.message || 'Terjadi kesalahan';
      $('bR').innerHTML = `<button class="btn o" data-close style="width:100%">Tutup</button>`; beep(220, 0, 0.3, 'square', 0.06); return;
    }
    $('gift').classList.add('closed');
    const t = new Date(order.created_at || Date.now());
    $('bR').innerHTML = `<div class="rcpt tk">
        <div><span>No. pesanan</span><b>#${order.id}</b></div>
        <div><span>Item</span><b>${esc(it.name)}</b></div>
        <div><span>Harga</span><b class="cn"><img src="${COIN}" alt="">${nf(it.price)}</b></div>
        <div><span>GrowID</span><b>${esc(order.growid || S.profile.growid)}</b></div>
        <div><span>Waktu</span><b>${t.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</b></div>
      </div>
      <div class="row" style="margin-top:12px"><a class="btn o" style="flex:1" href="#/profil" data-close>Riwayat</a><button class="btn" style="flex:1" data-close>Belanja lagi</button></div>`;
    const stage = (st, note) => {
      if (!$('gift')) return true;
      if (st === 'delivered') {
        $('s2').className = $('s3').className = 'on'; $('gift').classList.add('open');
        $('bT').innerHTML = 'Item masuk inventory! 🎉'; $('bS').textContent = `${it.name} udah di tas GrowID kamu.`;
        confetti('L'); sfxWin('L'); loadMe().then(() => header(ROUTES[S.route] || ROUTES[''])).catch(() => {}); return true;
      }
      if (st === 'failed') {
        $('gift').classList.add('bad'); $('bT').textContent = 'Pengiriman gagal'; $('bS').textContent = note || 'Coin kamu nggak dipotong. Coba lagi nanti.'; return true;
      }
      $('s2').className = st === 'processing' ? 'on' : '';
      $('bT').textContent = st === 'processing' ? 'Lagi dikirim ke game...' : 'Pesanan dibuat!';
      $('bS').textContent = (S.stats && isOn(S.stats)) ? 'Item dikirim otomatis dalam beberapa detik.' : 'Masuk ke game, item dikirim otomatis begitu kamu online.';
      return false;
    };
    stage(order.status);
    clearInterval(S.buyPoll);
    S.buyPoll = setInterval(async () => {
      if (!$('gift')) return clearInterval(S.buyPoll);
      try { const p = arr(await API.myPurchases()).find((x) => x.id === order.id); if (p && stage(p.status, p.note)) clearInterval(S.buyPoll); } catch (e) {}
    }, 4000);
  }

  async function viewProfile(v) {
    await loadMe(); header(ROUTES.profil);
    const p = S.profile, st = S.stats, linked = !!p.game_user_id;
    const [email, dc, orders, buys, rich, set] = await Promise.all([API.email(), API.discordIdentity(), API.myOrders(), API.myPurchases(), API.topRich(), settings()]);
    const rank = linked ? arr(rich).findIndex((r) => r.growid === p.growid) + 1 : 0;
    S.cache.rank = rank;
    const roleName = ROLE_NAME[p.role] || 'Player';
    const hrs = st ? Math.floor(Number(st.playtime || 0) / 3600) : 0;
    const dcName = dc ? (dc.identity_data?.full_name || dc.identity_data?.name || dc.identity_data?.user_name || 'Discord') : '';
    const status = (s) => ({ pending: ['Menunggu', '#ffb02e'], approved: ['Disetujui', '#7fd8ff'], processing: ['Dikirim…', '#7fd8ff'], delivered: ['Selesai', '#3ccf7c'], rejected: ['Ditolak', '#ff6b6b'], failed: ['Gagal', '#ff6b6b'], showcase: ['Streamer', '#d4b5ff'] }[s] || [s, '#c9d1d5']);
    const hist = [...arr(orders).map((o) => ({ t: o.created_at, a: `Top up ${nf(o.coins)} coin${Number(o.bonus) > 0 ? ' + ' + nf(o.bonus) + ' bonus' : ''}`, b: o.code, s: o.status, n: o.note })),
                  ...arr(buys).map((o) => ({ t: o.created_at, a: `Beli ${o.item_name}`, b: nf(o.price) + ' coin', s: o.status, n: o.note }))]
      .sort((x, y) => new Date(y.t) - new Date(x.t)).slice(0, 10);
    v.innerHTML = `
      <section class="card" style="overflow:hidden">
        <div style="height:86px;background:linear-gradient(120deg,#5a0b10,#1a0d14 55%,var(--card))"></div>
        <div style="padding:0 18px 18px;margin-top:-44px;display:flex;flex-direction:column;gap:8px">
          <div style="position:relative;width:88px;height:88px">
            <span style="display:block;border:4px solid var(--card);border-radius:50%">${avatar(p.avatar_url, p.username, 80)}</span>
            <button data-act="avatar" aria-label="Ganti foto profil" style="position:absolute;right:-4px;bottom:-2px;width:36px;height:36px;border-radius:50%;border:3px solid var(--card);background:var(--em);display:grid;place-items:center;cursor:pointer;padding:0">${ic('cam', '#fff', 16)}</button>
          </div>
          <div class="row"><h1 style="font:800 24px Sora,sans-serif;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">@${esc(p.username)}</h1><button class="ib" data-act="rename" aria-label="Ganti username">${ic('edit', '#8d99a0', 18)}</button></div>
          <div class="row" style="flex-wrap:wrap;gap:8px">
            ${linked ? `<span class="pill" style="background:rgba(35,165,90,.12);color:var(--ok)">● GrowID: ${esc(p.growid)}</span>` : `<span class="pill" style="background:rgba(255,176,46,.12);color:var(--am)">Belum tersambung</span>`}
            <span class="pill" style="background:rgba(199,155,255,.12);color:#d4b5ff">${roleName}</span>
          </div>
          ${linked ? `<p class="note" style="font-size:13px;color:var(--mute)">Terakhir sinkron dari game: ${ago(st?.updated_at)}</p>` : ''}
          <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:4px">
            ${linked ? `<button class="btn s" data-act="idcard">${ic('card', '#fff', 16)} ID Card</button>` : ''}
            ${isAdmin() ? `<a class="btn s o" href="#/admin">${ic('shield', null, 16)} Panel Admin</a>` : ''}</div>
        </div></section>
      ${linked ? `
      <div class="grid3">
        <div class="stat" style="text-align:center"><p class="v" style="justify-content:center;font-size:20px;margin:0"><img src="${COIN}" alt="" style="width:22px;height:22px">${nf(coins())}</p><p class="k" style="margin-top:4px">Coin</p></div>
        <div class="stat" style="text-align:center"><p class="v" style="justify-content:center;font-size:20px;margin:0">${nf(st?.level)}</p><p class="k" style="margin-top:4px">Level</p></div>
        <div class="stat" style="text-align:center"><p class="v" style="justify-content:center;font-size:20px;margin:0">${nf(hrs)} jam</p><p class="k" style="margin-top:4px">Playtime</p></div>
      </div>
      <section class="card"><div class="ch"><b>Lock Saya</b><span>${rank ? 'Peringkat #' + rank : ''}</span></div>
        <div class="cb" style="padding-bottom:4px"><p class="stat k" style="padding:0;border:0;background:none;color:var(--mute);font:700 11px Sora,sans-serif;letter-spacing:.12em;text-transform:uppercase;margin:0">Total nilai</p><p style="margin:4px 0 0;font:800 30px Sora,sans-serif">${nf(st?.lock_value)} <span style="font-size:16px;color:var(--mute)">WL</span></p></div>
        <div class="cb" style="padding-top:4px">${arr(st?.locks).map((l) => `<div class="li"><img class="thumb" style="width:34px;height:34px;object-fit:contain" data-wiki="${esc(l.name)}" alt=""><span class="t">${esc(l.name)}</span><b style="font:700 16px Sora,sans-serif">${nf(l.count)}</b></div>`).join('') || '<p class="empty">Data lock muncul setelah kamu login ke game.</p>'}</div></section>
      ${arr(st?.inventory).length ? `<section class="card"><div class="ch"><b>Inventory</b><span>Item pilihan admin</span></div>
        <div class="cb" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px">${arr(st.inventory).map((i) => `<div style="aspect-ratio:1/1;border-radius:12px;background:var(--card2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px;text-align:center" title="${esc(i.name)}">
          ${Number(i.id) === Number(set.coin_item_id) ? `<img src="${COIN}" alt="" style="width:30px;height:30px">` : `<img data-wiki="${esc(i.name)}" alt="" style="width:30px;height:30px;object-fit:contain;image-rendering:pixelated">`}
          <b style="font:800 13px Sora,sans-serif">${nf(i.count)}</b><span style="color:var(--mute);font-size:9px;line-height:1.1;overflow:hidden;max-height:20px">${esc(i.name)}</span></div>`).join('')}</div></section>` : ''}
      ` : `<a href="#/sambung" class="bar" style="border-color:rgba(255,176,46,.35);background:rgba(255,176,46,.07)">${ic('link', '#ffb02e')}<div style="flex:1"><b>Sambungkan ke Game</b><br><span style="color:#b8c1c6">Lock, coin, dan inventory muncul setelah tersambung.</span></div>${ic('chev', '#ffb02e', 18)}</a>`}
      <section class="card"><div class="ch"><b>Riwayat</b><span>10 terakhir</span></div>
        <div class="cb" style="padding-top:2px;padding-bottom:2px">${hist.map((h) => { const [lab, col] = status(h.s); return `<div class="li"><span class="t"><b>${esc(h.a)}</b><small>${esc(h.b)} · ${fmtDate(h.t)}${h.n ? ' · ' + esc(h.n) : ''}</small></span><span class="pill" style="background:${col}22;color:${col}">${lab}</span></div>`; }).join('') || '<p class="empty">Belum ada transaksi.</p>'}</div></section>
      <section class="card"><div class="ch"><b>Info Akun</b></div>
        <dl class="dl cb" style="padding-top:4px;padding-bottom:4px">
          <div><dt>Email</dt><dd>${esc(email || '-')}</dd></div>
          ${linked ? `<div><dt>User ID game</dt><dd>#${esc(p.game_user_id)}</dd></div>` : ''}
          <div><dt>Bergabung</dt><dd>${new Date(p.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div></dl>
        <div class="cb" style="display:flex;flex-direction:column;gap:16px;padding-top:6px">
          <label class="lbl"><span class="row" style="gap:8px">${ic('wa', '#3ccf7c', 16)}Nomor WhatsApp</span>
            <span class="row"><input class="inp" id="waIn" type="tel" inputmode="tel" placeholder="08xxxxxxxxxx" value="${esc(p.whatsapp || '')}" style="flex:1;min-width:0"><button class="btn s gr" style="min-height:48px" data-act="saveWa">Simpan</button></span>
            <span class="note" style="font-weight:500">Dipakai admin buat hubungi kamu soal order.</span></label>
          <div class="lbl"><span class="row" style="gap:8px">${ic('discord', '#8f9bff', 16)}Discord</span>
            ${dc ? `<div class="row" style="padding:10px 12px;border-radius:12px;background:rgba(46,59,232,.12);border:1px solid rgba(143,155,255,.35)">
                ${avatar(dc.identity_data?.avatar_url, dcName, 34)}<span style="flex:1;min-width:0"><b style="font:700 14px Sora,sans-serif;color:var(--ink)">${esc(dcName)}</b><br><span style="color:#b8c1d9;font-size:12px">Terhubung</span></span>
                <button class="btn s o" style="text-transform:none" data-act="unlinkDiscord">Putuskan</button></div>`
              : `<button class="btn d w100" data-act="linkDiscord">Hubungkan Discord</button>`}
            <span class="note" style="font-weight:500">Login Discord sekali, akunnya langsung nyambung.</span></div>
        </div></section>
      <div class="row">
        ${linked ? `<button class="btn o" style="flex:1;text-transform:none;letter-spacing:0;font:700 13px Sora,sans-serif" data-act="unlinkGame">Putuskan akun game</button>` : ''}
        <button class="btn r" style="flex:1;text-transform:none;letter-spacing:0;font:700 13px Sora,sans-serif" data-act="logout">Keluar</button>
      </div>`;
  }

  async function viewLink(v) {
    if (S.profile?.game_user_id) {
      v.innerHTML = `<div class="card pad" style="text-align:center;display:flex;flex-direction:column;gap:12px;align-items:center;margin-top:20px">${ic('link', '#3ccf7c', 40)}<b style="font:700 18px Sora,sans-serif">Sudah tersambung</b><p style="margin:0;color:#b8c1c6">GrowID: <b>${esc(S.profile.growid)}</b></p><a class="btn" href="#/profil">Ke profil</a></div>`;
      return;
    }
    const step = (n, t) => `<div class="row" style="align-items:flex-start;gap:12px"><span style="flex:none;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--in);border:1px solid var(--ln);font:800 14px Sora,sans-serif;color:var(--am)">${n}</span><p style="margin:4px 0 0;font-size:15px">${t}</p></div>`;
    v.innerHTML = `
      <div class="bar" style="border-color:rgba(255,176,46,.35);background:rgba(255,176,46,.07)">${ic('link', '#ffb02e')}<div><b>Belum tersambung</b><br><span style="color:#b8c1c6">Lock, inventory, dan Top Rich muncul setelah akunmu tersambung.</span></div></div>
      <section class="card pad" style="display:flex;flex-direction:column;gap:16px">
        <b style="font:700 17px Sora,sans-serif">Caranya</b>
        ${step(1, 'Tekan <b>Buat Kode</b> di bawah.')}
        ${step(2, 'Masuk ke GTRY, lalu ketik <code style="padding:2px 6px;border-radius:6px;background:var(--in);color:var(--am);font:700 14px \'Courier New\',monospace">/cont KODE</code> di chat.')}
        ${step(3, 'Halaman ini otomatis berubah jadi profil GrowID kamu.')}
      </section>
      <div id="codeBox"><button class="btn big" data-act="genCode">Buat Kode</button></div>`;
    v.onclick = async (e) => {
      const b = e.target.closest('[data-act="genCode"]'); if (!b) return;
      await busy(b, async () => {
        const r = await API.createLinkCode();
        const exp = new Date(r.expires_at).getTime();
        $('codeBox').innerHTML = `<section class="card pad rise" style="border:2px solid var(--em);display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center">
          <p class="note" style="font:700 11px Sora,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)">Kode kamu</p>
          <p style="margin:0;font:800 40px 'Courier New',monospace;letter-spacing:.18em">${esc(r.code)}</p>
          <code style="padding:10px 14px;border-radius:10px;background:var(--in);border:1px solid var(--ln);font:700 16px 'Courier New',monospace;color:var(--am)">/cont ${esc(r.code)}</code>
          <p style="margin:0;font-size:14px;color:#b8c1c6" id="cdTxt"></p>
          <div class="row w100"><button class="btn o" style="flex:1" data-act="copy" data-text="/cont ${esc(r.code)}">Salin perintah</button><button class="btn gr" style="flex:1" data-act="genCode">Kode baru</button></div>
          <p class="note"><span class="mini" style="width:12px;height:12px;border-width:2px;vertical-align:-1px"></span> Menunggu kamu mengetik perintah di game…</p></section>`;
        const tick = () => {
          const left = Math.max(0, Math.round((exp - Date.now()) / 1000));
          const el = $('cdTxt'); if (!el) return;
          el.textContent = left ? `Berlaku ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} lagi` : 'Kode habis, buat kode baru';
          el.style.color = left ? '#b8c1c6' : '#ff6b6b';
        };
        tick(); S.timers.push(setInterval(tick, 1000));
        S.timers.push(setInterval(async () => {
          if (Date.now() > exp + 5000) return;
          const me = await API.me();
          if (me?.game_user_id) { toast('Akun berhasil tersambung ke ' + me.growid + '!'); await loadMe(); location.hash = '#/profil'; }
        }, 4000));
      });
    };
  }

  async function viewTopRich(v) {
    const list = arr(await API.topRich());
    const me = S.profile?.growid;
    const top = [list[1], list[0], list[2]];
    const pod = (r, place, h, col, bg) => r ? `<div style="display:flex;flex-direction:column;align-items:center;gap:8px">
      ${place === 1 ? `<svg width="28" height="20" viewBox="0 0 28 20" fill="#ffb02e" aria-hidden="true"><path d="M2 18L0 4l8 6 6-10 6 10 8-6-2 14z"/></svg>` : ''}
      <span class="ring${place}" style="position:relative;border-radius:50%">${avatar(r.avatar_url, r.growid, place === 1 ? 64 : 52)}${isOn(r) ? '<i style="position:absolute;right:0;bottom:0;width:14px;height:14px;border-radius:50%;background:#23a55a;border:3px solid var(--bg)" title="Online"></i>' : ''}</span>
      <b style="font:700 13px Sora,sans-serif;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.growid)}</b>
      <span style="margin-top:-6px;font-size:11px;color:${isOn(r) ? 'var(--ok)' : 'var(--mute)'}">${esc(lastSeen(r))}</span>
      <div class="podium" style="width:100%;height:${h}px;border-radius:14px 14px 0 0;background:${bg};display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font:800 ${place === 1 ? 32 : 26}px Sora;color:${col}">${place}</span><span style="font-size:12px;color:#d7dde0">${nf(r.lock_value)} WL</span></div></div>` : '<div></div>';
    v.innerHTML = `
      <div style="text-align:center;background:radial-gradient(ellipse at 50% 0,rgba(255,176,46,.12),transparent 60%);padding-top:6px"><h1 class="h1" style="text-transform:uppercase">Top <span style="color:var(--am)">Rich</span></h1><p class="sub">Pemain dengan nilai lock terbanyak di GTRY</p></div>
      ${list.length ? `<div class="grid3" style="align-items:end;gap:8px">
        ${pod(top[0], 2, 96, '#c9d1d5', 'linear-gradient(#2a3038,#12161c)')}${pod(top[1], 1, 126, '#ffb02e', 'linear-gradient(#4a3510,#16110a)')}${pod(top[2], 3, 78, '#e3a06c', 'linear-gradient(#3a2618,#15100c)')}</div>
      <ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px">
        ${list.slice(3).map((r, i) => `<li class="row" style="padding:12px 14px;border-radius:16px;${r.growid === me ? 'background:rgba(255,64,64,.08);border:1px solid rgba(255,64,64,.4)' : 'background:var(--card);border:1px solid rgba(255,255,255,.08)'}">
          <span style="width:30px;font:800 15px Sora,sans-serif;color:${r.growid === me ? 'var(--em)' : 'var(--mute)'}">${i + 4}</span>
          <span style="position:relative;flex:none">${avatar(r.avatar_url, r.growid, 36)}${isOn(r) ? '<i style="position:absolute;right:-1px;bottom:-1px;width:12px;height:12px;border-radius:50%;background:#23a55a;border:2px solid var(--card)"></i>' : ''}</span>
          <span style="flex:1;min-width:0"><b style="display:block;font:700 14px Sora,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.growid)}${r.growid === me ? ' <span style="color:#ff8080;font-size:12px">(kamu)</span>' : ''}</b>
          <small style="font-size:11px;color:${isOn(r) ? 'var(--ok)' : 'var(--mute)'}">${esc(lastSeen(r))}</small></span><span style="font:700 14px Sora,sans-serif">${nf(r.lock_value)} WL</span></li>`).join('')}
      </ol>` : '<div class="card empty">Belum ada data. Top Rich terisi setelah pemain login ke game.</div>'}
      <p class="note" style="text-align:center">● hijau = lagi online. Nilai pemain offline pakai data terakhir waktu mereka main.</p>`;
  }

  async function viewStaff(v) {
    const [list0] = await Promise.all([API.staff(), settings()]);
    const list = arr(list0);
    v.innerHTML = `
      <div><h1 class="h1" style="text-transform:uppercase">Tim <b>GTRY</b></h1><p class="sub">Orang-orang di balik server. Kalau butuh bantuan, mereka siap.</p></div>
      <div class="grid2">${list.map((m) => `<article class="staff" style="border-color:${esc(m.color)}55">
        ${m.image_url ? `<img src="${esc(m.image_url)}" alt="${esc(m.name)}">` : `<div style="aspect-ratio:16/10;background:var(--card2)"></div>`}
        <div class="bd"><div class="row" style="gap:6px;flex-wrap:wrap"><span class="pill" style="background:${esc(m.color)}22;color:${esc(m.color)};font-size:10px;letter-spacing:.06em;text-transform:uppercase">${esc(m.role)}</span>${m.badge ? `<span class="pill gold" style="font-size:10px;letter-spacing:.06em;text-transform:uppercase">${esc(m.badge)}</span>` : ''}</div>
        <b>${esc(m.name)}</b><p>${esc(m.description || '')}</p></div></article>`).join('') || '<p class="empty" style="grid-column:1/-1">Belum ada staff.</p>'}</div>
      <a class="btn d big" href="#/discord">Butuh bantuan? Buka ticket di Discord</a>`;
  }

  async function viewDiscord(v) {
    const set = await settings();
    const invite = dcLink(), gid = String(set.discord_guild_id || '').trim();
    v.innerHTML = `
      <section class="card" style="overflow:hidden">
        <div class="row" style="padding:22px 20px;background:linear-gradient(135deg,#2733e0,#1a22a8);gap:14px">
          ${ic('discord', '#fff', 40)}<div style="flex:1"><b style="font:800 24px Sora,sans-serif">Discord GTRY</b><br><span id="dcCount" style="font-size:14px;font-weight:600;color:#dfe3ff">Memuat…</span></div></div>
        <div class="cb"><p style="margin:0;color:#c9d1d5;font-size:15px;white-space:pre-line">${esc(set.discord_desc || 'Gabung komunitas Discord GTRY!')}</p></div>
        <div class="cb" style="padding-top:0"><p class="note" style="font:700 11px Sora,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mute);margin-bottom:10px">Member Online</p>
          <ul id="dcList" style="list-style:none;margin:0;padding:0;max-height:360px;overflow-y:auto"><li class="loading" style="padding:20px 0"><span class="mini"></span></li></ul></div>
      </section>
      <a class="btn d big" href="${esc(invite)}" target="_blank" rel="noopener">${ic('discord', '#fff')} Gabung Discord Sekarang</a>
      <p class="note" style="text-align:center">Kamu akan dibuka ke aplikasi atau web Discord.</p>`;
    const list = $('dcList'), cnt = $('dcCount');
    if (!gid) { cnt.textContent = 'Komunitas GTRY'; list.innerHTML = '<li class="empty">Daftar member belum diatur admin.</li>'; return; }
    try {
      const d = await (await fetch('https://discord.com/api/guilds/' + encodeURIComponent(gid) + '/widget.json')).json();
      if (!d || !Array.isArray(d.members)) throw new Error('widget');
      cnt.textContent = nf(d.presence_count || d.members.length) + ' member online';
      const dot = (st) => ({ idle: '#f0b232', dnd: '#f23f43' }[st] || '#23a55a');
      list.innerHTML = d.members.slice(0, 100).map((m) => `<li class="row" style="padding:7px 0">
        <span style="position:relative;flex:none"><img src="${esc(m.avatar_url || '')}" alt="" style="width:34px;height:34px;border-radius:50%;background:#222;display:block" onerror="this.style.visibility='hidden'">
        <i style="position:absolute;right:-2px;bottom:-2px;width:12px;height:12px;border-radius:50%;border:2px solid var(--card);background:${dot(m.status)}"></i></span>
        <span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.username || '')}</span>
        ${m.game && m.game.name ? `<span style="color:var(--mute);font-size:12px;max-width:40%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.game.name)}</span>` : ''}</li>`).join('') || '<li class="empty">Belum ada member online.</li>';
    } catch (e) {
      cnt.textContent = 'Komunitas GTRY';
      list.innerHTML = '<li class="empty">Daftar member belum bisa ditampilkan. Admin perlu nyalain <b>Server Widget</b> di pengaturan server Discord.</li>';
    }
  }

  async function viewWhatsApp(v) {
    const set = await settings();
    v.innerHTML = `
      <section class="card" style="overflow:hidden">
        <div class="row" style="padding:22px 20px;background:linear-gradient(135deg,#1aa34a,#0b6b2c);gap:14px">
          ${ic('wa', '#fff', 40)}<div style="flex:1"><b style="font:800 24px Sora,sans-serif">Komunitas GTRY</b><br><span style="font-size:14px;font-weight:600;color:#d7f5df">Grup WhatsApp resmi</span></div></div>
        <div class="cb"><p style="margin:0;color:#c9d1d5;font-size:15px;white-space:pre-line">${esc(set.wa_desc || 'Grup WhatsApp resmi GTRY.')}</p></div>
        <div class="cb" style="padding-top:0;display:flex;flex-direction:column;gap:10px">
          ${[['info', 'Info event dan update server paling cepat'], ['gift', 'Giveaway khusus anggota grup'], ['team', 'Ngobrol bareng pemain dan staff GTRY']].map(([i, t]) => `<div class="row" style="gap:12px">${ic(i, '#3ccf7c', 20)}<span style="font-size:14px">${t}</span></div>`).join('')}
        </div>
        <div class="cb" style="padding-top:4px"><p class="note">Hormati sesama anggota. Dilarang spam, SARA, dan promosi server lain.</p></div>
      </section>
      <a class="btn g big" href="${esc(waGroup())}" target="_blank" rel="noopener">${ic('wa', '#fff', 20)} Gabung Grup WhatsApp</a>
      <p class="note" style="text-align:center">Kamu akan dibuka ke aplikasi WhatsApp.</p>`;
  }

  // ---------------------------------------------------------------- tampilan ekstra
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function skel(route) {
    const b = (h, extra) => `<div class="sk" style="height:${h}px;${extra || ''}"></div>`;
    const title = `<div style="display:flex;flex-direction:column;gap:8px">${b(16, 'width:40%;border-radius:8px')}${b(30, 'width:65%;border-radius:10px')}</div>`;
    const grid = (n, h) => `<div class="grid2">${Array.from({ length: n }, () => b(h)).join('')}</div>`;
    const rows = (n) => Array.from({ length: n }, () => b(62)).join('');
    const map = {
      '': title + b(200) + grid(2, 96) + b(70) + grid(4, 120),
      topup: title + b(240) + b(180) + b(120),
      shop: title + b(60) + grid(4, 250),
      profil: b(220) + `<div class="grid3">${b(70)}${b(70)}${b(70)}</div>` + b(240) + b(200),
      toprich: `<div style="display:flex;justify-content:center">${b(30, 'width:50%;border-radius:10px')}</div>` + `<div class="grid3" style="align-items:end">${b(150)}${b(190)}${b(130)}</div>` + rows(5),
      staff: title + grid(6, 210),
      gacha: title + b(150) + b(150) + b(150),
      admin: b(56) + b(120) + rows(4)
    };
    return map[route] || title + b(200) + rows(3);
  }
  function countUp(root) {
    root.querySelectorAll('[data-count]').forEach((el) => {
      const to = Number(el.dataset.count) || 0;
      if (RM() || to <= 0) { el.textContent = nf(to); return; }
      const t0 = performance.now(), dur = 900;
      const step = (now) => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = nf(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); };
      el.textContent = '0'; requestAnimationFrame(step);
    });
  }
  function startCarousel(root) {
    const car = root.querySelector('.car'), dots = root.querySelector('.dots');
    if (!car || !dots) return;
    const n = car.children.length; if (n < 2) return;
    let i = 0, hold = false;
    const go = (k) => { i = (k + n) % n; car.scrollTo({ left: car.clientWidth * i, behavior: RM() ? 'auto' : 'smooth' }); };
    const mark = () => { i = Math.round(car.scrollLeft / car.clientWidth); dots.querySelectorAll('button').forEach((d, k) => d.classList.toggle('on', k === i)); };
    car.addEventListener('scroll', () => { clearTimeout(car._t); car._t = setTimeout(mark, 80); }, { passive: true });
    dots.addEventListener('click', (e) => { const d = e.target.closest('button'); if (d) go(+d.dataset.i); });
    ['pointerdown', 'touchstart'].forEach((ev) => car.addEventListener(ev, () => { hold = true; setTimeout(() => (hold = false), 6000); }, { passive: true }));
    if (!RM()) S.timers.push(setInterval(() => { if (!hold && !document.hidden) go(i + 1); }, 4500));
  }

  // splash + musik
  const bgm = $('bgm'), mu = $('mu');
  const musicOn = () => { try { return localStorage.getItem('gtry-music') !== '0'; } catch (e) { return true; } };
  const muIcon = () => { mu.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/>${bgm.paused ? '<path d="M16 9l5 6M21 9l-5 6"/>' : '<path d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/>'}</svg>`; mu.setAttribute('aria-label', bgm.paused ? 'Nyalakan musik' : 'Matikan musik'); };
  function playMusic() { if (!musicOn()) { muIcon(); return; } bgm.volume = 0.45; const p = bgm.play(); if (p && p.catch) p.catch(() => {}); }
  bgm.addEventListener('play', muIcon); bgm.addEventListener('pause', muIcon);
  mu.onclick = () => { if (bgm.paused) { try { localStorage.setItem('gtry-music', '1'); } catch (e) {} playMusic(); } else { try { localStorage.setItem('gtry-music', '0'); } catch (e) {} bgm.pause(); } };
  function splash() {
    let seen = false; try { seen = sessionStorage.getItem('gtry-splash') === '1'; } catch (e) {}
    if (seen) { mu.classList.remove('hide'); muIcon(); return; }
    const sp = document.createElement('div');
    sp.className = 'sp';
    sp.innerHTML = `<div class="glow" aria-hidden="true"></div><div class="in"><img class="lg" src="logo.jpg" alt="Logo GTRY"><span class="pill" style="border:1px solid rgba(255,64,64,.35);background:rgba(255,64,64,.06);color:var(--em);letter-spacing:.3em;text-transform:uppercase;padding:8px 16px">Growtopia Private Server</span><h1><b>G</b>TRY</h1><p>Siap masuk ke dunianya?</p><button class="go" id="spGo">Masuk Server ${ic('arrow', 'var(--em)', 22)}</button></div>`;
    document.body.appendChild(sp);
    $('spGo').onclick = () => {
      try { sessionStorage.setItem('gtry-splash', '1'); } catch (e) {}
      mu.classList.remove('hide'); playMusic();
      if (RM()) { sp.remove(); return; }
      const L = sp.cloneNode(true), R = sp.cloneNode(true), seam = document.createElement('div');
      [L, R].forEach((c) => { c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); c.classList.add('half'); document.body.appendChild(c); });
      L.classList.add('hl'); R.classList.add('hr'); seam.className = 'seam'; document.body.appendChild(seam);
      sp.remove();
      requestAnimationFrame(() => requestAnimationFrame(() => { L.classList.add('open'); R.classList.add('open'); }));
      setTimeout(() => { L.remove(); R.remove(); seam.remove(); }, 1150);
    };
  }

  // PWA: install ke HP
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (!$('drawer').classList.contains('show')) return; drawer(); });
  const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  async function installApp() {
    if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) {} installEvt = null; return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    modal(`<h3 style="font-size:18px">Install GTRY ke HP</h3>
      <p style="margin:0;color:#b8c1c6;font-size:14px">${ios ? 'Di Safari, pencet tombol <b>Bagikan</b> (kotak dengan panah ke atas), lalu pilih <b>Tambahkan ke Layar Utama</b>.' : 'Pencet menu browser <b>⋮</b>, lalu pilih <b>Install aplikasi</b> atau <b>Tambahkan ke layar utama</b>.'}</p>
      <button class="btn" data-act="closeModal">Oke</button>`);
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  // ID Card GTRY
  function loadImg(src) {
    return new Promise((res) => { if (!src) return res(null); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  }
  async function makeIdCard(rank) {
    const p = S.profile, st = S.stats || {};
    const W = 1000, H = 600, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#5a0b10'); bg.addColorStop(0.55, '#1a0d14'); bg.addColorStop(1, '#0b0e13');
    rr(0, 0, W, H, 40); g.fillStyle = bg; g.fill(); g.save(); g.clip();
    g.globalAlpha = 0.08; g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) g.fillRect(i * 80 - 200, 0, 30, H * 2); g.globalAlpha = 1;
    const glow = g.createRadialGradient(820, 90, 10, 820, 90, 360); glow.addColorStop(0, 'rgba(255,64,64,.45)'); glow.addColorStop(1, 'rgba(255,64,64,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    const [logo, av, coin] = await Promise.all([loadImg('logo.jpg'), loadImg(p.avatar_url), loadImg(COIN)]);
    if (logo) { g.save(); rr(60, 50, 90, 90, 22); g.clip(); g.drawImage(logo, 60, 50, 90, 90); g.restore(); }
    g.fillStyle = '#fff'; g.font = '800 54px Sora, sans-serif'; g.fillText('GTRY', 170, 112); g.fillStyle = '#ff4040'; g.fillText('G', 170, 112);
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '700 22px Inter, sans-serif'; g.fillText('PLAYER ID CARD', 172, 142);
    g.save(); g.beginPath(); g.arc(170, 330, 100, 0, 7); g.closePath(); g.fillStyle = '#ff4040'; g.fill(); g.clip();
    if (av) g.drawImage(av, 70, 230, 200, 200); else { g.fillStyle = '#7a0d12'; g.fillRect(70, 230, 200, 200); g.fillStyle = '#fff'; g.font = '800 80px Sora, sans-serif'; g.textAlign = 'center'; g.fillText(initials(p.username), 170, 358); g.textAlign = 'left'; }
    g.restore(); g.lineWidth = 8; g.strokeStyle = '#ffcf3f'; g.beginPath(); g.arc(170, 330, 104, 0, 7); g.stroke();
    g.fillStyle = '#fff'; g.font = '800 58px Sora, sans-serif'; g.fillText(String(p.growid || p.username || '').slice(0, 16), 320, 290);
    g.fillStyle = 'rgba(255,255,255,.65)'; g.font = '600 26px Inter, sans-serif'; g.fillText('@' + String(p.username || '').slice(0, 20) + (p.role !== 'user' ? '  ·  ' + (ROLE_NAME[p.role] || '') : ''), 322, 332);
    const stat = (x, label, val) => { g.fillStyle = 'rgba(255,255,255,.08)'; rr(x, 380, 200, 110, 22); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '700 18px Inter, sans-serif'; g.fillText(label, x + 22, 418); g.fillStyle = '#fff'; g.font = '800 38px Sora, sans-serif'; g.fillText(val, x + 22, 468); };
    stat(320, 'LEVEL', nf(st.level || 0)); stat(540, 'TOTAL LOCK', nf(st.lock_value || 0)); stat(760, 'TOP RICH', rank ? '#' + rank : '-');
    if (coin) g.drawImage(coin, 60, 470, 44, 44);
    g.fillStyle = '#fff'; g.font = '800 30px Sora, sans-serif'; g.fillText(nf(st.coins || 0) + ' Coin', 114, 503);
    g.fillStyle = 'rgba(255,255,255,.45)'; g.font = '600 20px Inter, sans-serif'; g.fillText('Bergabung ' + new Date(p.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) + '  ·  ' + location.host, 60, 560);
    g.restore();
    return cv;
  }
  async function showIdCard(rank) {
    modal('<div class="loading"><span class="mini"></span></div>');
    const cv = await makeIdCard(rank);
    let url = ''; try { url = cv.toDataURL('image/png'); } catch (e) {}
    modal(`<h3 style="font-size:18px">ID Card GTRY</h3>
      ${url ? `<img src="${url}" alt="ID Card GTRY" style="width:100%;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.5)">` : '<p class="note">Gagal membuat gambar.</p>'}
      <div class="row"><button class="btn o" style="flex:1" data-act="closeModal">Tutup</button><button class="btn" style="flex:1" id="idShare">Bagikan</button></div>`);
    $('idShare').onclick = async () => {
      try {
        const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
        const file = new File([blob], 'gtry-id-card.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'ID Card GTRY', text: 'Main bareng aku di GTRY! ' + location.origin }); return; }
        const a = document.createElement('a'); a.href = url; a.download = 'gtry-id-card.png'; document.body.appendChild(a); a.click(); a.remove();
        toast('Gambar disimpan, tinggal kirim ke grup!');
      } catch (e) { if (e && e.name !== 'AbortError') toast('Tekan lama gambarnya lalu simpan', true); }
    };
  }

  // ---------------------------------------------------------------- gacha
  const RAR = { C: ['Common', '#a9bccf'], R: ['Rare', '#3fa9ff'], E: ['Epic', '#b36bff'], L: ['Legendary', '#ffb020'], M: ['Mythic', '#ff4d6d'] };
  const RORD = ['M', 'L', 'E', 'R', 'C'];
  const CHEST_ART = {
    red: (u) => `<defs><linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c0263a"/><stop offset="1" stop-color="#5a0d1c"/></linearGradient><linearGradient id="${u}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0405a"/><stop offset="1" stop-color="#7a1426"/></linearGradient><linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#b8791e"/></linearGradient><radialGradient id="${u}in"><stop offset="0" stop-color="#ffb3c1"/><stop offset="1" stop-color="#ff2d55" stop-opacity="0"/></radialGradient></defs><ellipse cx="100" cy="160" rx="80" ry="8" fill="#000" opacity=".4"/><path d="M34 62 L48 14 Q100 2 152 14 L166 62Z" fill="url(#${u}l)"/><path d="M48 14 Q100 2 152 14 L148 26 Q100 15 52 26Z" fill="#ff8fa3" opacity=".35"/><path d="M34 62 L48 14 M166 62 L152 14" stroke="url(#${u}g)" stroke-width="7" stroke-linecap="round"/><path d="M44 40 Q100 30 156 40" stroke="url(#${u}g)" stroke-width="5" fill="none"/><circle cx="100" cy="30" r="9" fill="#ff2d55" stroke="url(#${u}g)" stroke-width="3"/><ellipse cx="100" cy="70" rx="64" ry="18" fill="url(#${u}in)"/><path d="M30 70h140l-6 78a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8z" fill="url(#${u}w)"/><path d="M30 70h140v14H30z" fill="#000" opacity=".25"/><path d="M30 70h140v8H30z" fill="url(#${u}g)"/><path d="M36 78l6 70M164 78l-6 70" stroke="url(#${u}g)" stroke-width="8" stroke-linecap="round"/><path d="M60 120 Q100 110 140 120" stroke="url(#${u}g)" stroke-width="4" fill="none"/><path d="M86 84h28v30l-14 10-14-10z" fill="url(#${u}g)"/><path d="M100 92l7 10-7 10-7-10z" fill="#ff2d55"/><circle cx="62" cy="104" r="6" fill="#ff2d55" stroke="url(#${u}g)" stroke-width="2.5"/><circle cx="138" cy="104" r="6" fill="#ff2d55" stroke="url(#${u}g)" stroke-width="2.5"/><g fill="#fff"><circle cx="40" cy="22" r="2"/><path d="M160 20l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" opacity=".9"/></g>`,
    blue: (u) => `<defs><linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d6fe0"/><stop offset="1" stop-color="#0e2a7a"/></linearGradient><linearGradient id="${u}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a8cff"/><stop offset="1" stop-color="#173d9e"/></linearGradient><linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7ecff"/><stop offset="1" stop-color="#5f8fd6"/></linearGradient><radialGradient id="${u}gl"><stop offset="0" stop-color="#bff4ff"/><stop offset=".5" stop-color="#5fd8ff" stop-opacity=".6"/><stop offset="1" stop-color="#5fd8ff" stop-opacity="0"/></radialGradient></defs><ellipse cx="100" cy="160" rx="80" ry="8" fill="#000" opacity=".4"/><ellipse cx="100" cy="66" rx="90" ry="46" fill="url(#${u}gl)"/><path d="M36 60 L42 12 Q100 -2 158 12 L164 60Z" fill="url(#${u}l)"/><path d="M42 12 Q100 -2 158 12" stroke="url(#${u}m)" stroke-width="6" fill="none"/><path d="M36 60 L42 12 M164 60 L158 12 M70 58 L72 6 M130 58 L128 6" stroke="url(#${u}m)" stroke-width="5"/><g stroke="#e8fbff" stroke-width="1.5"><path d="M60 70l10-22 10 22z" fill="#7fe6ff"/><path d="M118 70l12-28 12 28z" fill="#a8f0ff"/><path d="M90 70l10-16 10 16z" fill="#5fd8ff"/></g><circle cx="80" cy="62" r="9" fill="#c9f6ff"/><path d="M30 70h140l-6 78a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8z" fill="url(#${u}w)"/><path d="M30 70h140v9H30z" fill="url(#${u}m)"/><path d="M66 79v77M134 79v77" stroke="url(#${u}m)" stroke-width="9"/><path d="M36 112h128" stroke="url(#${u}m)" stroke-width="5"/><path d="M86 84h28v28a14 14 0 0 1-28 0z" fill="url(#${u}m)"/><circle cx="100" cy="98" r="6" fill="#0e2a7a"/><g fill="#e8fbff"><path d="M48 30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><circle cx="170" cy="36" r="2"/></g>`,
    dark: (u) => `<defs><linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4250"/><stop offset="1" stop-color="#0d1016"/></linearGradient><linearGradient id="${u}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5262"/><stop offset="1" stop-color="#1a1e27"/></linearGradient><radialGradient id="${u}e"><stop offset="0" stop-color="#fff2b0"/><stop offset=".4" stop-color="#ffa21a"/><stop offset="1" stop-color="#ff5a00" stop-opacity="0"/></radialGradient></defs><ellipse cx="100" cy="160" rx="82" ry="8" fill="#000" opacity=".45"/><path d="M44 46l-6-22 16 14zM72 34l-2-24 12 20zM100 30l0-26 10 24zM128 34l2-24-12 20zM156 46l6-22-16 14z" fill="#596273"/><path d="M26 82 Q30 36 100 30 Q170 36 174 82Z" fill="url(#${u}l)"/><path d="M60 44 l10 14 -6 10 M134 46 l-8 14 6 8 M98 36 l4 16 -6 12" stroke="#ff4040" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M22 80h156v10H22z" fill="#2a303b"/><path d="M28 90h144l-6 58a8 8 0 0 1-8 8H42a8 8 0 0 1-8-8z" fill="url(#${u}w)"/><path d="M20 92l12 6v48l-14-10zM180 92l-12 6v48l14-10z" fill="#4a5262"/><circle cx="74" cy="112" r="16" fill="url(#${u}e)"/><circle cx="126" cy="112" r="16" fill="url(#${u}e)"/><path d="M64 112 Q74 102 86 108 Q78 120 64 112z" fill="#ffcf4d"/><path d="M136 112 Q126 102 114 108 Q122 120 136 112z" fill="#ffcf4d"/><ellipse cx="76" cy="111" rx="2.5" ry="5" fill="#1a0d00"/><ellipse cx="124" cy="111" rx="2.5" ry="5" fill="#1a0d00"/><path d="M76 136 l8 8 8-8 8 8 8-8 8 8 8-8" stroke="#ff4040" stroke-width="3" fill="none" stroke-linejoin="round"/><g fill="#ff4040" opacity=".85"><circle cx="34" cy="60" r="2"/><circle cx="168" cy="58" r="2.5"/></g>`
  };
  let artN = 0;
  const chestArt = (c) => c.image_url ? `<img src="${esc(c.image_url)}" alt="">` : `<svg viewBox="0 0 200 170" aria-hidden="true">${(CHEST_ART[c.art] || CHEST_ART.red)('ga' + (artN++) + '_')}</svg>`;
  const starSvg = (col) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4l8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 24l20-2z" fill="${col}"/><path d="M32 4l8 18 20 2-15 13-13-9z" fill="#fff" opacity=".35"/></svg>`;
  const gIcon = (it) => it.image_url ? `<img src="${esc(it.image_url)}" alt="">` : `<img data-wiki="${esc(it.item_name || it.name)}" alt="" data-fallback="${RAR[it.rarity][1]}">`;
  const pctTxt = (p) => (p >= 10 ? p.toFixed(1) : p.toFixed(2)) + '%';
  function curOf(c) {
    const set = S.settings || {};
    const coinId = Number(set.coin_item_id) || 0;
    const id = c.price_item_id == null ? coinId : Number(c.price_item_id);
    if (!c.price_item_id || id === coinId) return { id, name: 'Coin', icon: `<img src="${COIN}" alt="" style="width:20px;height:20px">` };
    const lk = arr(set.locks).find((l) => Number(l.id) === id) || ({ 8470: { name: 'Pixel Gem Lock' } })[id] || { name: 'Item ' + id };
    return { id, name: lk.name, icon: `<img data-wiki="${esc(lk.name)}" alt="" style="width:20px;height:20px;object-fit:contain">` };
  }
  const priceTag = (c, n) => (freeGacha() ? '<b style="color:#3ccf7c">GRATIS</b>' : `${curOf(c).icon}<b>${nf(c.price * (n || 1))}</b>`);

  // suara & confetti
  let AC = null;
  const sfxOn = () => { try { return localStorage.getItem('gtry-sfx') !== '0'; } catch (e) { return true; } };
  function beep(f, t0, d, type, v) {
    if (!sfxOn()) return;
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return; }
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + t0;
    o.type = type || 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v || 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  }
  const sfxWin = (r) => ({ C: [523], R: [523, 659], E: [523, 659, 784], L: [523, 659, 784, 1047], M: [523, 659, 784, 1047, 1319] }[r] || [523]).forEach((f, k) => beep(f, k * 0.09, 0.35));
  function confetti(r) {
    const cv = $('fx'), g = cv.getContext && cv.getContext('2d');
    if (!g || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const D = Math.min(devicePixelRatio || 1, 1.5); cv.width = innerWidth * D; cv.height = innerHeight * D;
    const cols = r === 'M' ? ['#ff4d6d', '#ffb3c1', '#ffffff', '#ff2b3d'] : ['#ffb020', '#ffe08a', '#ffffff', '#ff2b3d'];
    const P = Array.from({ length: 140 }, () => ({ x: cv.width / 2, y: cv.height * 0.45, vx: (Math.random() - 0.5) * 16 * D, vy: (-Math.random() * 14 - 4) * D, s: (Math.random() * 6 + 4) * D, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[(Math.random() * 4) | 0] }));
    const t0 = performance.now();
    const step = (now) => {
      const k = (now - t0) / 2600; g.clearRect(0, 0, cv.width, cv.height); if (k >= 1) return;
      g.globalAlpha = 1 - k * k;
      for (const p of P) { p.vy += 0.35 * D; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ------------------------------------------------ reveal gacha (layar penuh)
  const RTIER = { C: 0, R: 1, E: 2, L: 3, M: 4 };
  function sweep(f0, f1, d, v) {
    if (!sfxOn()) return;
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return; }
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.05, t + d * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.05);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.1);
  }
  function boom(big) {
    if (!sfxOn()) return;
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const t = AC.currentTime, len = AC.sampleRate * (big ? 1.2 : 0.6), buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    n.buffer = buf; f.type = 'lowpass'; f.frequency.value = big ? 900 : 1600; g.gain.value = big ? 0.5 : 0.3;
    n.connect(f).connect(g).connect(AC.destination); n.start(t);
    beep(big ? 55 : 90, 0, big ? 0.9 : 0.4, 'sine', 0.35);
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function revealOpen() {
    const old = $('rv'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'rv'; el.className = 'rv';
    document.body.appendChild(el); void el.offsetWidth; el.classList.add('show');
    return el;
  }
  function revealClose() { const el = $('rv'); if (!el) return; el.classList.remove('show'); setTimeout(() => el.remove(), 300); }
  const starsHtml = (r) => Array.from({ length: RTIER[r] + 1 }, (_, k) => `<i style="animation-delay:${0.55 + k * 0.12}s">${starSvg('currentColor')}</i>`).join('');

  async function revealOne(i, ch, fast) {
    const tier = RTIER[i.rarity], col = RAR[i.rarity][1];
    const el = revealOpen();
    el.style.setProperty('--rc', RAR.C[1]);
    el.innerHTML = `<div class="rv-stage"><div class="rv-orb"><span class="rv-chest">${chestArt(ch)}</span></div><p class="rv-hint">Membuka peti...</p></div>`;
    if (!fast) {
      // naik tingkat warna satu per satu sampai rarity aslinya (bikin deg-degan)
      sweep(180, 380 + tier * 160, 0.7 + tier * 0.35, 0.04);
      await wait(650);
      for (let k = 1; k <= tier; k++) {
        const r = ['C', 'R', 'E', 'L', 'M'][k];
        el.style.setProperty('--rc', RAR[r][1]); el.querySelector('.rv-orb').classList.remove('up'); void el.offsetWidth; el.querySelector('.rv-orb').classList.add('up');
        el.querySelector('.rv-hint').textContent = k >= 3 ? 'Wah... ini langka!' : 'Bersinar...';
        beep(440 + k * 140, 0, 0.18, 'triangle', 0.07);
        await wait(k >= 3 ? 520 : 380);
      }
      el.classList.add('charge'); await wait(tier >= 3 ? 700 : 350);
    }
    el.style.setProperty('--rc', col);
    el.classList.remove('charge'); el.classList.add('burst', 'r' + i.rarity);
    boom(tier >= 3);
    el.innerHTML = `<div class="rv-flash"></div><div class="rv-ring"></div><div class="rv-ring b"></div>
      <div class="rv-rays"></div>${tier >= 4 ? '<div class="rv-rays two"></div>' : ''}
      <div class="rv-stage">
        <div class="rv-rar">${RAR[i.rarity][0].toUpperCase()}</div>
        <div class="rv-item"><span class="gi">${gIcon(i)}</span></div>
        <div class="rv-stars">${starsHtml(i.rarity)}</div>
        <h2 class="rv-name">${esc(i.item_name)}${i.amount > 1 ? ` <span>x${i.amount}</span>` : ''}</h2>
        <p class="rv-sub">${tier >= 3 ? 'Diumumin ke semua player di game! 🎉' : 'Dikirim ke inventory GrowID kamu.'}</p>
        <button class="btn rv-btn" data-rv="close">Ambil!</button>
      </div>`;
    hydrateWiki(el);
    setTimeout(() => sfxWin(i.rarity), 350);
    if (tier >= 3) { confetti(i.rarity); setTimeout(() => confetti(i.rarity), 900); }
    if (tier >= 4) el.classList.add('quake');
    return new Promise((res) => { el.onclick = (e) => { if (e.target.closest('[data-rv]') || e.target === el) { revealClose(); res(); } }; });
  }

  async function revealMany(res, ch, fast) {
    const order = res.slice();
    const best = order.slice().sort((a, b) => RORD.indexOf(a.rarity) - RORD.indexOf(b.rarity))[0];
    const el = revealOpen();
    el.style.setProperty('--rc', RAR[best.rarity][1]);
    el.innerHTML = `<div class="rv-stage wide">
        <h2 class="rv-title">Hasil 10x</h2>
        <div class="rv-grid">${order.map((i, k) => `<div class="rv-card" data-k="${k}" style="--rc:${RAR[i.rarity][1]}">
          <div class="rv-in"><div class="rv-back">${chestArt(ch)}</div>
          <div class="rv-front">${i.amount > 1 ? `<span class="q">x${i.amount}</span>` : ''}<span class="gi">${gIcon(i)}</span><b>${esc(i.item_name)}</b><small>${RAR[i.rarity][0]}</small></div></div></div>`).join('')}</div>
        <p class="rv-sub" id="rvBest">Membalik kartu...</p>
        <div class="row" style="width:100%;max-width:340px"><button class="btn o" style="flex:1" data-rv="all">Buka semua</button><button class="btn" style="flex:1" data-rv="close" disabled>Mantap!</button></div>
      </div>`;
    hydrateWiki(el);
    let quick = !!fast;
    const cards = [...el.querySelectorAll('.rv-card')];
    const done = new Promise((resolve) => {
      el.onclick = (e) => {
        const b = e.target.closest('[data-rv]'); if (!b) return;
        if (b.dataset.rv === 'all') { quick = true; b.disabled = true; }
        if (b.dataset.rv === 'close') { revealClose(); resolve(); }
      };
    });
    // urutan buka: biasa dulu, yang paling langka paling akhir
    const seq = cards.map((c, k) => k).sort((a, b) => RTIER[order[a].rarity] - RTIER[order[b].rarity]);
    for (const k of seq) {
      const i = order[k], t = RTIER[i.rarity];
      if (!quick && t >= 3) { el.classList.add('charge'); sweep(200, 700, 0.6, 0.04); await wait(650); el.classList.remove('charge'); }
      cards[k].classList.add('flip', 'r' + i.rarity);
      beep(500 + t * 160, 0, t >= 3 ? 0.35 : 0.1, 'triangle', 0.07);
      if (t >= 3) { boom(t >= 4); confetti(i.rarity); }
      await wait(quick ? 40 : t >= 2 ? 420 : 230);
    }
    cards[order.indexOf(best)].classList.add('best');
    $('rvBest').innerHTML = `Terbaik: <b style="color:${RAR[best.rarity][1]}">${esc(best.item_name)}</b> (${RAR[best.rarity][0]}). Semua dikirim ke inventory kamu.`;
    el.querySelector('[data-rv="close"]').disabled = false; el.querySelector('[data-rv="all"]').disabled = true;
    return done;
  }

  async function viewGacha(v) {
    const cid = S.query.get('c');
    const [chests, items] = await Promise.all([API.gachaChests(), API.gachaItems(), settings()]);
    const list = arr(chests).filter((c) => c.active);
    const all = arr(items);
    const itemsOf = (id) => {
      const its = all.filter((i) => i.chest_id === id && Number(i.weight) > 0);
      const tot = its.reduce((s, i) => s + Number(i.weight), 0);
      return its.map((i) => ({ ...i, p: tot ? (Number(i.weight) / tot) * 100 : 0 })).sort((x, y) => RORD.indexOf(x.rarity) - RORD.indexOf(y.rarity) || y.p - x.p);
    };
    if (!cid) {
      const feed = arr(await API.gachaFeed());
      v.innerHTML = `
        <div style="text-align:center;padding-top:4px"><h1 class="h1" style="text-transform:uppercase">GTRY <b>Gacha</b></h1><p class="sub">Buka peti, dapat item langsung masuk ke inventory game.</p></div>
        ${freeGacha() ? `<div class="bar" style="border-color:rgba(35,165,90,.35);background:rgba(35,165,90,.08)">${ic('info', '#3ccf7c')}<span>Kamu <b>${ROLE_NAME[S.profile.role]}</b>${S.profile.role === 'streamer' ? ' (hadiah nggak dikirim ke game)' : ''}: semua peti <b style="color:#3ccf7c">gratis</b> buat kamu.</span></div>` : ''}
        <div style="display:flex;flex-direction:column;gap:12px">${list.map((c) => {
          const its = itemsOf(c.id);
          return `<a class="chest" href="#/gacha?c=${c.id}"><span class="art">${chestArt(c)}</span>
            <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px"><b style="font:800 20px Sora,sans-serif">${esc(c.name)}</b>
            <span style="color:var(--mute);font-size:13px">${esc(c.description || '')}</span>
            <span style="color:#cfd6da;font-size:12px;font-weight:700">${its.length} item${its.some((i) => i.rarity === 'M') ? ' · ada <span style="color:#ff4d6d">Mythic</span>' : ''}</span>
            <span class="row" style="gap:6px;margin-top:4px;font:700 15px Sora,sans-serif">${priceTag(c)}<span style="color:var(--mute);font-size:12px;font-weight:600">/ buka</span></span></span>
            ${ic('chev', '#ff6b6b', 20)}</a>`;
        }).join('') || '<div class="card empty">Belum ada peti. Tunggu admin menambahkan ya.</div>'}</div>
        ${feed.length ? `<section class="card"><div class="ch"><b>Hasil Langka Terbaru</b><span>Legendary & Mythic</span></div>
          <div class="cb" style="padding-top:2px;padding-bottom:2px">${feed.slice(0, 8).map((f) => `<div class="li"><span class="pill" style="background:${RAR[f.rarity][1]}22;color:${RAR[f.rarity][1]}">${RAR[f.rarity][0]}</span>
            <span class="t"><b>${esc(f.item_name)}</b><small>${esc(f.growid)} · ${esc(f.chest_name || '')} · ${ago(f.created_at)}</small></span></div>`).join('')}</div></section>` : ''}
        <div class="card pad note" style="font-size:13px;color:var(--mute)"><b style="color:var(--ink)">Peluang terbuka dan adil.</b> Hasil diacak di server, bukan di HP kamu, dan peluang tiap item bisa kamu lihat di dalam peti. ${freeGacha() ? '' : 'Saldo dipotong di game saat hadiah dikirim, jadi pastikan kamu online.'}</div>`;
      return;
    }
    const ch = list.find((c) => String(c.id) === cid);
    if (!ch) { location.hash = '#/gacha'; return; }
    const its = itemsOf(ch.id);
    const tiers = {}; its.forEach((i) => (tiers[i.rarity] = (tiers[i.rarity] || 0) + i.p));
    const roll = () => { let x = Math.random() * 100; for (const i of its) { if ((x -= i.p) <= 0) return i; } return its[its.length - 1]; };
    const card = (i) => `<div class="gc" style="--rc:${RAR[i.rarity][1]}"><div class="gi">${gIcon(i)}</div><div class="gn">${esc(i.item_name || i.name)}</div></div>`;
    let busy = false;
    const skipKey = 'gtry-skip';
    const skipOn = () => { try { return localStorage.getItem(skipKey) === '1'; } catch (e) { return false; } };
    v.innerHTML = `
      <div class="row" style="gap:12px"><span class="mini" id="gMini" style="width:64px;flex:none">${chestArt(ch)}</span>
        <div style="flex:1;min-width:0"><h1 style="font:800 22px Sora,sans-serif">${esc(ch.name)}</h1><p class="sub" style="margin:0;font-size:13px">${esc(ch.description || '')}</p></div></div>
      <div class="reelbox" id="gBox"><div class="reel" id="gReel"><div class="track" id="gTrack">${its.length ? Array.from({ length: 30 }, roll).map(card).join('') : ''}</div></div><div class="marker"></div></div>
      ${its.length ? `<div class="grid2">
        <button class="btn big" data-g="1" style="flex-direction:column;gap:2px;min-height:62px"><span>Buka 1x</span><span class="row" style="gap:4px;font-size:13px;letter-spacing:0;text-transform:none">${priceTag(ch, 1)}</span></button>
        <button class="btn big o" data-g="10" style="flex-direction:column;gap:2px;min-height:62px"><span>Buka 10x</span><span class="row" style="gap:4px;font-size:13px;letter-spacing:0;text-transform:none">${priceTag(ch, 10)}</span></button></div>
      <label class="row" style="justify-content:space-between;padding:0 4px;font-size:14px;color:#c9d1d5"><span class="row" style="gap:8px"><input type="checkbox" id="gSkip" ${skipOn() ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--em)">Lewati animasi</span>
        <button class="btn s gr" id="gSfx" type="button" style="text-transform:none;letter-spacing:0">${sfxOn() ? 'Suara: nyala' : 'Suara: mati'}</button></label>
      <p class="note" id="gStat" style="text-align:center;font-size:13px">${S.session ? (S.profile?.game_user_id ? 'Hadiah dikirim ke inventory GrowID kamu.' : 'Sambungkan akun game dulu buat buka peti.') : 'Masuk dulu buat buka peti.'}</p>` : '<div class="card empty">Peti ini belum ada isinya.</div>'}
      <section class="card"><div class="ch"><b>Isi Peti</b><span>${its.length} item</span></div>
        <div class="cb" style="display:flex;flex-direction:column;gap:12px">
          <div class="row" style="flex-wrap:wrap;gap:6px">${RORD.filter((r) => tiers[r]).map((r) => `<span class="pill" style="border:1px solid ${RAR[r][1]};color:${RAR[r][1]};background:${RAR[r][1]}14">${RAR[r][0]} ${tiers[r].toFixed(1)}%</span>`).join('')}</div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${its.map((i) => `<div class="gt" style="--rc:${RAR[i.rarity][1]}">${i.amount > 1 ? `<span class="q">x${i.amount}</span>` : ''}<div class="gi">${gIcon(i)}</div><b>${esc(i.name)}</b><small>${RAR[i.rarity][0]}</small><i>${pctTxt(i.p)}</i></div>`).join('')}</div>
        </div></section>
      ${S.session ? '<section class="card" id="gHist"></section>' : ''}`;
    hydrateWiki(v);
    const loadHist = async () => {
      const box = $('gHist'); if (!box) return;
      const h = arr(await API.myGacha()).filter((x) => x.chest_id === ch.id).slice(0, 10);
      const st = { pending: ['Menunggu', '#ffb020'], processing: ['Dikirim…', '#7fd8ff'], delivered: ['Masuk', '#3ccf7c'], failed: ['Gagal', '#ff6b6b'], showcase: ['Streamer', '#d4b5ff'] };
      box.innerHTML = `<div class="ch"><b>Riwayat Kamu</b><span>peti ini</span></div><div class="cb" style="padding-top:2px;padding-bottom:2px">${h.map((x) => `<div class="li"><span class="pill" style="background:${RAR[x.rarity][1]}22;color:${RAR[x.rarity][1]}">${RAR[x.rarity][0]}</span><span class="t"><b>${esc(x.item_name)}${x.amount > 1 ? ' x' + x.amount : ''}</b><small>${fmtDate(x.created_at)}${x.note ? ' · ' + esc(x.note) : ''}</small></span><span class="pill" style="background:${st[x.status][1]}22;color:${st[x.status][1]}">${st[x.status][0]}</span></div>`).join('') || '<p class="empty">Belum pernah buka peti ini.</p>'}</div>`;
    };
    loadHist();
    S.timers.push(setInterval(loadHist, 8000));
    const sendNote = (many) => S.profile?.role === 'streamer'
      ? `<p class="sendnote" style="background:rgba(199,155,255,.1);border-color:rgba(199,155,255,.35);color:#d4b5ff">${ic('info', null, 15)} Mode streamer: hadiah cuma buat tontonan, nggak dikirim ke game.</p>`
      : `<p class="sendnote">${ic('clock', null, 15)} ${many ? 'Semua item' : 'Item'} akan dikirim ke inventory saat kamu online di game. Kalau penuh, masuk Extra Backpack.</p>`;
    const showPop = (i) => {
      const col = RAR[i.rarity][1];
      modal(`<div class="popbox" style="--rc:${col};margin:-22px;padding:26px 22px 22px;border-radius:22px;display:flex;flex-direction:column;gap:10px;align-items:center">
        <div style="position:relative;width:120px;height:120px;display:grid;place-items:center">${i.rarity === 'L' || i.rarity === 'M' ? '<div class="rays"></div>' : ''}<div style="position:relative;width:90px;height:90px;border-radius:24px;display:grid;place-items:center;background:radial-gradient(circle,${col}66,transparent 70%)" class="gi">${gIcon(i)}</div></div>
        <h3 style="font:800 26px Sora,sans-serif">${esc(i.item_name)}${i.amount > 1 ? ' x' + i.amount : ''}</h3>
        <b style="color:${col}">${RAR[i.rarity][0]}</b>
        ${sendNote(false)}
        <button class="btn w100" data-act="closeModal">Mantap!</button></div>`);
      hydrateWiki($('modalBox'));
      $('modalBox').querySelectorAll('.gi img').forEach((im) => { im.style.width = '80%'; im.style.height = '80%'; im.style.objectFit = 'contain'; im.style.imageRendering = 'pixelated'; });
      if (i.rarity === 'L' || i.rarity === 'M') confetti(i.rarity);
    };
    const showMany = (res) => {
      const best = res.slice().sort((a, b) => RORD.indexOf(a.rarity) - RORD.indexOf(b.rarity))[0];
      modal(`<h3 style="font:800 20px Sora,sans-serif;text-align:center">Hasil 10x</h3>
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px">${res.map((i) => `<div class="gt" style="--rc:${RAR[i.rarity][1]};padding:6px 2px">${i.amount > 1 ? `<span class="q">x${i.amount}</span>` : ''}<div class="gi" style="width:36px;height:36px">${gIcon(i)}</div><small>${RAR[i.rarity][0]}</small></div>`).join('')}</div>
        <p class="note" style="text-align:center;margin:0">Terbaik: <b style="color:${RAR[best.rarity][1]}">${esc(best.item_name)}</b></p>
        ${sendNote(true)}
        <button class="btn" data-act="closeModal">Mantap!</button>`);
      hydrateWiki($('modalBox'));
      if (best.rarity === 'L' || best.rarity === 'M') confetti(best.rarity);
    };
    const spinTo = (win) => new Promise((resolve) => {
      const track = $('gTrack'), reel = $('gReel');
      const N = 50, W = 44, arrI = Array.from({ length: N }, roll);
      arrI[W] = { ...win, name: win.item_name };
      track.style.transition = 'none'; track.style.transform = 'translateX(0)';
      track.innerHTML = arrI.map((i) => card({ ...i, item_name: i.item_name || i.name })).join('');
      hydrateWiki(track);
      const cw = track.firstElementChild.getBoundingClientRect().width, RW = reel.clientWidth;
      const x = W * cw + cw / 2 - RW / 2 + (Math.random() - 0.5) * cw * 0.6;
      // berhenti dulu nyaris di item sebelah, terus "merayap" ke hadiah
      const tease = RTIER[win.rarity] >= 2 ? cw * (0.42 + Math.random() * 0.08) : cw * 0.18;
      void track.offsetWidth;
      const skip = $('gSkip')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
      const fin = () => { $('gBox').classList.remove('spinning'); $('gMini').classList.remove('shake'); track.children[W]?.classList.add('win'); sfxWin(win.rarity); resolve(); };
      if (skip) { track.style.transform = `translateX(${-x}px)`; fin(); return; }
      const dur = 6300, creep = RTIER[win.rarity] >= 2 ? 1300 : 700;
      $('gBox').classList.add('spinning'); $('gMini').classList.add('shake');
      track.style.transition = `transform ${dur}ms cubic-bezier(.1,.7,.12,1)`; track.style.transform = `translateX(${-(x - tease)}px)`;
      setTimeout(() => { $('gBox')?.classList.add('tense'); track.style.transition = `transform ${creep}ms cubic-bezier(.45,0,.2,1)`; track.style.transform = `translateX(${-x}px)`; }, dur + 120);
      let last = -1, on = true;
      const tick = () => { if (!on) return; const m = new DOMMatrix(getComputedStyle(track).transform); const k = Math.floor((-m.m41 + RW / 2) / cw); if (k !== last) { last = k; beep(1500, 0, 0.04, 'square', 0.035); } requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      setTimeout(() => { on = false; $('gBox')?.classList.remove('tense'); fin(); }, dur + 120 + creep + 150);
    });
    v.onclick = async (e) => {
      if (e.target.id === 'gSfx') { try { localStorage.setItem('gtry-sfx', sfxOn() ? '0' : '1'); } catch (er) {} e.target.textContent = sfxOn() ? 'Suara: nyala' : 'Suara: mati'; return; }
      const b = e.target.closest('[data-g]'); if (!b || busy) return;
      if (!S.session) { location.hash = '#/login'; return; }
      if (!S.profile?.game_user_id) { location.hash = '#/sambung'; return; }
      busy = true; v.querySelectorAll('[data-g]').forEach((x) => (x.disabled = true));
      const n = Number(b.dataset.g);
      try {
        const res = arr(await API.gachaPull(ch.id, n));
        if (!res.length) throw new Error('Gagal buka peti');
        const best = res.slice().sort((a, c) => RORD.indexOf(a.rarity) - RORD.indexOf(c.rarity))[0];
        await spinTo(n === 1 ? res[0] : best);
        $('gStat').innerHTML = `Dapat <b style="color:${RAR[best.rarity][1]}">${esc(best.item_name)}</b>${n > 1 ? ' dan ' + (n - 1) + ' item lain' : ''}. ${S.profile?.role === 'streamer' ? 'Mode streamer, hadiah nggak dikirim.' : 'Hadiah dikirim saat kamu online.'}`;
        const fast = $('gSkip')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
        await wait(fast ? 0 : 250);
        if (n === 1) showPop(res[0]); else showMany(res);
        loadHist();
      } catch (err) { toast(err.message, true); }
      busy = false; v.querySelectorAll('[data-g]').forEach((x) => (x.disabled = false));
    };
    $('gSkip')?.addEventListener('change', (e) => { try { localStorage.setItem(skipKey, e.target.checked ? '1' : '0'); } catch (er) {} });
  }

  // ---------------------------------------------------------------- admin
  async function viewAdmin(v) {
    const tab = S.query.get('tab') || 'order';
    const tabs = [['order', 'Order'], ['item', 'Item'], ['gacha', 'Gacha'], ['event', 'Event'], ['member', 'Member'], ['staff', 'Staff'], ['admin', 'Role'], ['setelan', 'Setelan']];
    v.innerHTML = `<div class="tabs">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-act="go" data-href="#/admin?tab=${k}">${l}</button>`).join('')}</div><div id="adm" style="display:flex;flex-direction:column;gap:12px"><div class="loading"><span class="mini"></span></div></div>`;
    const box = $('adm');
    v.onclick = null;
    await ({ order: admOrders, item: admItems, gacha: admGacha, event: admEvents, staff: admStaff, member: admMembers, admin: admAdmins, setelan: admSettings }[tab])(box);
    hydrateWiki(box);
  }

  async function admOrders(box) {
    const f = S.query.get('f') || 'pending';
    const F = { pending: ['pending'], proses: ['approved', 'processing'], selesai: ['delivered'], ditolak: ['rejected'] };
    const [orders, buys, set] = await Promise.all([API.adminOrders(F[f]), API.adminPurchases(), settings()]);
    const contacts = arr(await API.contacts([...new Set(arr(orders).map((o) => o.user_id).filter(Boolean))]));
    const wa = (uid) => contacts.find((c) => c.id === uid)?.whatsapp;
    const st = { pending: ['Menunggu', '#ffb02e'], approved: ['Disetujui, tunggu online', '#7fd8ff'], processing: ['Sedang dikirim', '#7fd8ff'], delivered: ['Selesai', '#3ccf7c'], rejected: ['Ditolak', '#ff6b6b'], failed: ['Gagal', '#ff6b6b'], showcase: ['Streamer', '#d4b5ff'] };
    const pill = (s) => `<span class="pill" style="background:${st[s][1]}22;color:${st[s][1]}">${st[s][0]}</span>`;
    box.innerHTML = `
      ${!Number(set.coin_item_id) ? `<a href="#/admin?tab=setelan" class="bar" style="border-color:rgba(255,64,64,.4);background:rgba(255,64,64,.08)">${ic('info', '#ff6b6b')}<span>ID item coin belum diisi. Coin belum bisa dikirim. <b>Isi di Setelan</b></span></a>` : ''}
      <div class="row" style="gap:6px;flex-wrap:wrap">${[['pending', 'Menunggu'], ['proses', 'Diproses'], ['selesai', 'Selesai'], ['ditolak', 'Ditolak']].map(([k, l]) => `<button class="btn s ${k === f ? '' : 'gr'}" data-act="go" data-href="#/admin?tab=order&f=${k}">${l}</button>`).join('')}</div>
      ${arr(orders).map((o) => `<article class="card pad" style="display:flex;flex-direction:column;gap:8px">
        <div class="row" style="justify-content:space-between"><b style="font:700 14px 'Courier New',monospace">${esc(o.code)}</b>${pill(o.status)}</div>
        <p style="margin:0;font-size:14px"><b>${esc(o.growid)}</b> · ${nf(o.coins)} Coin${Number(o.bonus) > 0 ? ` <span style="color:#3ccf7c">+${nf(o.bonus)} bonus</span>` : ''} · ${rp(o.price)}</p>
        <p class="note">${fmtDate(o.created_at)}${o.note ? ' · ' + esc(o.note) : ''}</p>
        ${wa(o.user_id) ? `<a href="${waLink(wa(o.user_id), 'Halo ' + o.growid + ', soal top up ' + o.code + ' di GTRY')}" target="_blank" rel="noopener" style="color:var(--ok);font-size:13px;font-weight:600">${ic('wa', '#3ccf7c', 14)} Chat ${esc(wa(o.user_id))}</a>` : ''}
        ${o.status === 'pending' ? `<div class="row"><button class="btn g" style="flex:1" data-act="ord" data-id="${o.id}" data-s="approved">Setujui</button><button class="btn r" style="flex:1" data-act="ord" data-id="${o.id}" data-s="rejected">Tolak</button></div>` : ''}
        ${o.status === 'processing' ? `<button class="btn s gr" data-act="ord" data-id="${o.id}" data-s="delivered">Tandai selesai (sudah masuk)</button>` : ''}
        ${o.status === 'rejected' ? `<button class="btn s gr" data-act="ord" data-id="${o.id}" data-s="pending">Kembalikan ke Menunggu</button>` : ''}
      </article>`).join('') || '<div class="card empty">Tidak ada order di sini.</div>'}
      <section class="card"><div class="ch"><b>Pembelian Item</b><span>30 terakhir</span></div>
        <div class="cb" style="padding-top:2px;padding-bottom:2px">${arr(buys).map((b) => `<div class="li"><span class="t"><b>${esc(b.item_name)}</b><small>${esc(b.growid)} · ${nf(b.price)} coin · ${fmtDate(b.created_at)}${b.note ? ' · ' + esc(b.note) : ''}</small></span>${pill(b.status)}
          ${b.status === 'processing' ? `<button class="btn s gr" data-act="buyst" data-id="${b.id}" data-s="pending" title="Kirim ulang">Ulang</button>` : ''}</div>`).join('') || '<p class="empty">Belum ada pembelian.</p>'}</div></section>`;
    box.onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'ord') {
        if (b.dataset.s === 'rejected' && !(await confirmBox('Tolak order?', 'Order ini akan ditandai ditolak.', 'Tolak'))) return;
        await busy(b, async () => { await API.setOrder(+b.dataset.id, b.dataset.s); toast('Order diperbarui'); admOrders(box); });
      }
      if (b.dataset.act === 'buyst') await busy(b, async () => { await API.setPurchase(+b.dataset.id, b.dataset.s); toast('Dikirim ulang saat pemain online'); admOrders(box); });
    };
  }

  // form generik untuk item / event / staff
  function imageField(id, url, wide, label) {
    return `<div class="imgbox${wide ? ' wide' : ''}"><div class="pv" id="${id}Pv">${url ? `<img src="${esc(url)}" alt="">` : esc(label)}</div>
      <div style="display:flex;flex-direction:column;gap:8px;flex:1"><span id="${id}Src" class="note"></span>
      <div class="row" style="flex-wrap:wrap;gap:6px"><button type="button" class="btn s o" data-act="imgPick" data-f="${id}">Ganti gambar</button>${id === 'it' ? '<button type="button" class="btn s gr" data-act="imgWiki">Pakai wiki</button>' : ''}${url ? `<button type="button" class="btn s gr" data-act="imgClear" data-f="${id}">Hapus</button>` : ''}</div></div></div>`;
  }
  function bindImage(form, id, folder, state) {
    form.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'imgPick' && b.dataset.f === id) {
        const file = await pickFile(); if (!file) return;
        await busy(b, async () => {
          state.url = await API.upload(file, folder);
          $(id + 'Pv').innerHTML = `<img src="${esc(state.url)}" alt="">`;
          if ($(id + 'Src')) $(id + 'Src').textContent = 'Gambar upload sendiri';
        });
      }
      if (b.dataset.act === 'imgClear' && b.dataset.f === id) { state.url = null; $(id + 'Pv').textContent = 'Tanpa gambar'; }
    });
  }

  async function admItems(box) {
    const items = arr(await API.shopItems());
    const editId = S.query.get('edit');
    const cur = items.find((i) => String(i.id) === editId) || { name: '', description: '', price: '', item_id: '', image_url: null, stock: null, active: true, sort: items.length + 1 };
    const state = { url: cur.image_url };
    box.innerHTML = `
      <section class="card"><div class="ch"><b>Daftar Item</b><a class="btn s" href="#/admin?tab=item">+ Baru</a></div>
        <div class="cb" style="padding-top:2px;padding-bottom:2px">${items.map((i) => `<div class="li">${i.image_url ? `<img class="thumb" src="${esc(i.image_url)}" alt="" style="object-fit:contain">` : '<span class="thumb"></span>'}
          <span class="t"><b>${esc(i.name)}</b><small>ID ${esc(i.item_id)} · ${nf(i.price)} coin${i.stock !== null ? ' · stok ' + nf(i.stock) : ''}${i.active ? '' : ' · <span style="color:#ff6b6b">disembunyikan</span>'}</small></span>
          <a class="btn s o" href="#/admin?tab=item&edit=${i.id}">Edit</a></div>`).join('') || '<p class="empty">Belum ada item.</p>'}</div></section>
      <form class="card pad" id="itForm" style="display:flex;flex-direction:column;gap:12px">
        <b style="font:700 16px Sora,sans-serif">${cur.id ? 'Edit Item' : 'Tambah Custom Item'}</b>
        <label class="lbl">ID item game<span class="row"><input class="inp" id="itId" type="number" min="0" required value="${esc(cur.item_id)}" style="flex:1;min-width:0"><button type="button" class="btn s gr" style="min-height:48px" data-act="itCheck">Cek</button></span></label>
        ${imageField('it', cur.image_url, false, 'Gambar item')}
        <p class="note" style="margin-top:-4px">Gambar otomatis dari Growtopia Wiki. Item custom yang nggak ada di wiki: upload lewat "Ganti gambar". Nama item diambil dari game setelah kamu ketik <b>/webitems</b> sekali.</p>
        <label class="lbl">Nama di toko<input class="inp" id="itName" required value="${esc(cur.name)}" placeholder="Otomatis dari game, bisa diubah"></label>
        <label class="lbl">Deskripsi<textarea class="inp" id="itDesc" rows="3" placeholder="Efek, keunggulan, dll">${esc(cur.description || '')}</textarea></label>
        <div class="grid2">
          <label class="lbl">Harga (coin)<input class="inp" id="itPrice" type="number" min="0" required value="${esc(cur.price)}"></label>
          <label class="lbl">Stok<input class="inp" id="itStock" type="number" min="0" value="${cur.stock ?? ''}" placeholder="Kosong = ∞"></label>
        </div>
        <label class="row" style="padding:12px 14px;border-radius:12px;background:var(--in);border:1px solid var(--ln);cursor:pointer"><input type="checkbox" id="itActive" ${cur.active ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--em)"><span style="flex:1">Tampilkan di toko</span></label>
        <div class="row"><button class="btn" style="flex:1" type="submit">Simpan Item</button>${cur.id ? '<button type="button" class="btn r" data-act="itDel">Hapus</button>' : ''}</div>
      </form>`;
    const form = $('itForm');
    bindImage(form, 'it', 'items', state);
    if (state.url) $('itSrc').textContent = 'Gambar tersimpan';
    const check = async () => {
      const id = Number($('itId').value); if (!id && id !== 0) return;
      $('itSrc').textContent = 'Mencari…';
      const name = await API.itemName(id);
      if (name && !$('itName').value) $('itName').value = name;
      const nm = name || $('itName').value;
      const img = await wikiImage(nm);
      if (img) { state.url = img; $('itPv').innerHTML = `<img src="${esc(img)}" alt="">`; $('itSrc').innerHTML = `<b style="color:var(--ink)">${esc(nm)}</b> · Sumber: Growtopia Wiki`; }
      else $('itSrc').textContent = name ? `${name} · gambar tidak ada di wiki, upload manual` : 'Nama item belum ada. Ketik /webitems di game, atau isi nama manual.';
    };
    form.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'itCheck' || b.dataset.act === 'imgWiki') await busy(b, check);
      if (b.dataset.act === 'itDel' && await confirmBox('Hapus item?', esc(cur.name) + ' akan dihapus dari toko.', 'Hapus')) {
        await busy(b, async () => { await API.remove('shop_items', cur.id); toast('Item dihapus'); location.hash = '#/admin?tab=item'; });
      }
    });
    form.onsubmit = async (e) => {
      e.preventDefault();
      await busy(form.querySelector('[type=submit]'), async () => {
        const st = $('itStock').value;
        await API.save('shop_items', { ...(cur.id ? { id: cur.id } : {}), item_id: Number($('itId').value), name: $('itName').value.trim(), description: $('itDesc').value.trim(),
          price: Number($('itPrice').value), stock: st === '' ? null : Number(st), active: $('itActive').checked, image_url: state.url, sort: cur.sort || 0 });
        toast('Item disimpan'); location.hash = '#/admin?tab=item'; if (!cur.id) admItems(box);
      });
    };
  }

  async function admEvents(box) {
    const list = arr(await API.events());
    const editId = S.query.get('edit');
    const cur = list.find((i) => String(i.id) === editId) || { title: '', description: '', image_url: null, starts_on: '', ends_on: '', show_home: true, sort: 0 };
    const state = { url: cur.image_url };
    box.innerHTML = `
      <section class="card"><div class="ch"><b>Daftar Event</b><a class="btn s" href="#/admin?tab=event">+ Baru</a></div>
        <div class="cb" style="padding-top:2px;padding-bottom:2px">${list.map((i) => `<div class="li">${i.image_url ? `<img src="${esc(i.image_url)}" alt="" style="width:80px;height:45px;object-fit:cover;border-radius:8px;flex:none">` : '<span style="width:80px;height:45px;border-radius:8px;background:var(--card2);flex:none"></span>'}
          <span class="t"><b>${esc(i.title)}</b><small style="color:${i.show_home ? 'var(--ok)' : 'var(--mute)'}">${i.show_home ? 'Tampil di Beranda' : 'Disembunyikan'}</small></span>
          <a class="btn s o" href="#/admin?tab=event&edit=${i.id}">Edit</a></div>`).join('') || '<p class="empty">Belum ada event.</p>'}</div></section>
      <form class="card pad" id="evForm" style="display:flex;flex-direction:column;gap:12px">
        <b style="font:700 16px Sora,sans-serif">${cur.id ? 'Edit Event' : 'Tambah Event'}</b>
        ${imageField('ev', cur.image_url, true, 'Upload poster event')}
        <label class="lbl">Judul event<input class="inp" id="evTitle" required value="${esc(cur.title)}" placeholder="Contoh: Fishing Event"></label>
        <label class="lbl">Deskripsi<textarea class="inp" id="evDesc" rows="3" placeholder="Hadiah, cara ikut, dll">${esc(cur.description || '')}</textarea></label>
        <div class="grid2"><label class="lbl">Mulai<input class="inp" id="evStart" type="date" value="${esc(cur.starts_on || '')}"></label><label class="lbl">Selesai<input class="inp" id="evEnd" type="date" value="${esc(cur.ends_on || '')}"></label></div>
        <label class="lbl">Urutan<input class="inp" id="evSort" type="number" value="${esc(cur.sort || 0)}"></label>
        <label class="row" style="padding:12px 14px;border-radius:12px;background:var(--in);border:1px solid var(--ln);cursor:pointer"><input type="checkbox" id="evShow" ${cur.show_home ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--em)"><span style="flex:1">Tampilkan di Beranda</span></label>
        <div class="row"><button class="btn" style="flex:1" type="submit">Simpan Event</button>${cur.id ? '<button type="button" class="btn r" data-act="evDel">Hapus</button>' : ''}</div>
      </form>`;
    const form = $('evForm');
    bindImage(form, 'ev', 'events', state);
    form.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act="evDel"]');
      if (b && await confirmBox('Hapus event?', esc(cur.title) + ' akan dihapus.', 'Hapus')) await busy(b, async () => { await API.remove('events', cur.id); toast('Event dihapus'); location.hash = '#/admin?tab=event'; });
    });
    form.onsubmit = async (e) => {
      e.preventDefault();
      await busy(form.querySelector('[type=submit]'), async () => {
        await API.save('events', { ...(cur.id ? { id: cur.id } : {}), title: $('evTitle').value.trim(), description: $('evDesc').value.trim(), image_url: state.url,
          starts_on: $('evStart').value || null, ends_on: $('evEnd').value || null, show_home: $('evShow').checked, sort: Number($('evSort').value) || 0 });
        toast('Event disimpan'); location.hash = '#/admin?tab=event'; if (!cur.id) admEvents(box);
      });
    };
  }

  async function admStaff(box) {
    const list = arr(await API.staff());
    const editId = S.query.get('edit');
    const cur = list.find((i) => String(i.id) === editId) || { name: '', role: 'Junior Staff', color: '#ff4040', description: '', badge: '', image_url: null, sort: list.length + 1 };
    const state = { url: cur.image_url, color: cur.color };
    const colors = ['#ffcf3f', '#c79bff', '#ff6b9d', '#ff4d4d', '#4cc9ff', '#8f9bff', '#ff9f5a', '#4ade80'];
    const roles = ['Owner', 'Co-Owner', 'Coder', 'Community Manager', 'Senior Staff', 'Junior Staff', 'Helper'];
    box.innerHTML = `
      <section class="card"><div class="ch"><b>Daftar Staff</b><a class="btn s" href="#/admin?tab=staff">+ Baru</a></div>
        <div class="cb" style="padding-top:2px;padding-bottom:2px">${list.map((m, i) => `<div class="li">
          <span style="display:flex;flex-direction:column;gap:2px"><button class="btn s gr" style="min-height:22px;width:30px;padding:0" data-act="mv" data-i="${i}" data-d="-1" aria-label="Naikkan ${esc(m.name)}" ${i === 0 ? 'disabled' : ''}>▲</button><button class="btn s gr" style="min-height:22px;width:30px;padding:0" data-act="mv" data-i="${i}" data-d="1" aria-label="Turunkan ${esc(m.name)}" ${i === list.length - 1 ? 'disabled' : ''}>▼</button></span>
          ${m.image_url ? `<img src="${esc(m.image_url)}" alt="" style="width:56px;height:36px;object-fit:cover;border-radius:8px;image-rendering:pixelated;flex:none">` : '<span style="width:56px;height:36px;border-radius:8px;background:var(--card2);flex:none"></span>'}
          <span class="t"><b>${esc(m.name)}</b><small style="color:${esc(m.color)};font-weight:700">${esc(m.role)}</small></span>
          <a class="btn s o" href="#/admin?tab=staff&edit=${m.id}">Edit</a></div>`).join('') || '<p class="empty">Belum ada staff.</p>'}</div></section>
      <form class="card pad" id="sfForm" style="display:flex;flex-direction:column;gap:12px">
        <b style="font:700 16px Sora,sans-serif">${cur.id ? 'Edit Staff' : 'Tambah Staff'}</b>
        ${imageField('sf', cur.image_url, true, 'Upload foto staff')}
        <label class="lbl">Nama<input class="inp" id="sfName" required value="${esc(cur.name)}" placeholder="Nama staff"></label>
        <label class="lbl">Jabatan<input class="inp" id="sfRole" list="sfRoles" required value="${esc(cur.role)}"><datalist id="sfRoles">${roles.map((r) => `<option value="${r}">`).join('')}</datalist></label>
        <div class="lbl">Warna kartu<div class="row" style="flex-wrap:wrap;gap:8px" id="sfColors">${colors.map((c) => `<button type="button" class="sw${c === state.color ? ' on' : ''}" style="background:${c}" data-act="color" data-c="${c}" aria-label="Warna ${c}"></button>`).join('')}</div></div>
        <label class="lbl">Deskripsi<textarea class="inp" id="sfDesc" rows="2" placeholder="Tugas atau kata-kata singkat">${esc(cur.description || '')}</textarea></label>
        <label class="lbl">Badge tambahan (opsional)<input class="inp" id="sfBadge" value="${esc(cur.badge || '')}" placeholder="Contoh: Coolest"></label>
        <div class="row"><button class="btn" style="flex:1" type="submit">Simpan Staff</button>${cur.id ? '<button type="button" class="btn r" data-act="sfDel">Hapus</button>' : ''}</div>
      </form>`;
    const form = $('sfForm');
    bindImage(form, 'sf', 'staff', state);
    box.onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'color') { state.color = b.dataset.c; document.querySelectorAll('#sfColors .sw').forEach((s) => s.classList.toggle('on', s.dataset.c === state.color)); }
      if (b.dataset.act === 'mv') {
        const i = +b.dataset.i, j = i + +b.dataset.d, a = list[i], c = list[j];
        await busy(b, async () => {
          const sa = a.sort ?? i, sc = c.sort ?? j;
          await API.save('staff', { id: a.id, sort: sc === sa ? j : sc });
          await API.save('staff', { id: c.id, sort: sc === sa ? i : sa });
          admStaff(box);
        });
      }
      if (b.dataset.act === 'sfDel' && await confirmBox('Hapus staff?', esc(cur.name) + ' akan dihapus dari halaman Staff.', 'Hapus')) await busy(b, async () => { await API.remove('staff', cur.id); toast('Staff dihapus'); location.hash = '#/admin?tab=staff'; });
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      await busy(form.querySelector('[type=submit]'), async () => {
        await API.save('staff', { ...(cur.id ? { id: cur.id } : {}), name: $('sfName').value.trim(), role: $('sfRole').value.trim(), color: state.color,
          description: $('sfDesc').value.trim(), badge: $('sfBadge').value.trim() || null, image_url: state.url, sort: cur.sort || list.length + 1 });
        toast('Staff disimpan'); location.hash = '#/admin?tab=staff'; if (!cur.id) admStaff(box);
      });
    };
  }

  async function admGacha(box) {
    const [chests, items, pulls, set] = await Promise.all([API.gachaChests(), API.gachaItems(), API.adminGacha(), settings()]);
    const list = arr(chests), all = arr(items);
    const cid = S.query.get('peti'), iid = S.query.get('item');
    const cur = list.find((c) => String(c.id) === cid) || null;
    const curOpts = [{ id: '', name: 'Coin GTRY' }, ...arr(set.locks).map((l) => ({ id: String(l.id), name: l.name })), ...(arr(set.locks).some((l) => Number(l.id) === 8470) ? [] : [{ id: '8470', name: 'Pixel Gem Lock' }])];
    const st = { pending: ['Menunggu', '#ffb020'], processing: ['Dikirim…', '#7fd8ff'], delivered: ['Masuk', '#3ccf7c'], failed: ['Gagal', '#ff6b6b'], showcase: ['Streamer', '#d4b5ff'] };
    if (!cur) {
      box.innerHTML = `
        <section class="card"><div class="ch"><b>Peti Gacha</b><a class="btn s" href="#/admin?tab=gacha&peti=baru">+ Peti</a></div>
          <div class="cb" style="padding-top:2px;padding-bottom:2px">${list.map((c) => `<div class="li"><span style="width:56px;flex:none">${chestArt(c)}</span>
            <span class="t"><b>${esc(c.name)}</b><small>${all.filter((i) => i.chest_id === c.id).length} item · ${nf(c.price)} ${esc(curOf(c).name)}${c.active ? '' : ' · <span style="color:#ff6b6b">disembunyikan</span>'}</small></span>
            <a class="btn s o" href="#/admin?tab=gacha&peti=${c.id}">Atur</a></div>`).join('') || '<p class="empty">Belum ada peti.</p>'}</div></section>
        <section class="card"><div class="ch"><b>Gacha Terbaru</b><span>40 terakhir</span></div>
          <div class="cb" style="padding-top:2px;padding-bottom:2px">${arr(pulls).map((x) => `<div class="li"><span class="pill" style="background:${RAR[x.rarity][1]}22;color:${RAR[x.rarity][1]}">${RAR[x.rarity][0]}</span>
            <span class="t"><b>${esc(x.item_name)}${x.amount > 1 ? ' x' + x.amount : ''}</b><small>${esc(x.growid)} · ${esc(x.chest_name || '')} · ${x.free ? 'gratis' : nf(x.price)} · ${fmtDate(x.created_at)}${x.note ? ' · ' + esc(x.note) : ''}</small></span>
            <span class="pill" style="background:${st[x.status][1]}22;color:${st[x.status][1]}">${st[x.status][0]}</span>
            ${x.status === 'processing' ? `<button class="btn s gr" data-act2="gst" data-id="${x.id}" data-s="pending">Ulang</button>` : ''}</div>`).join('') || '<p class="empty">Belum ada yang buka peti.</p>'}</div></section>
        <p class="note">Owner selalu gratis. Hadiah dikirim ke inventory pemain oleh script Lua saat pemain online, saldo coin/lock dipotong saat itu juga.</p>`;
      box.onclick = async (e) => {
        const b = e.target.closest('[data-act2="gst"]'); if (!b) return;
        await busy(b, async () => { await API.setGacha(+b.dataset.id, b.dataset.s); toast('Dikirim ulang saat pemain online'); admGacha(box); });
      };
      if (cid !== 'baru') return;
    }
    const c = cur || { name: '', description: '', art: 'red', image_url: null, price_item_id: null, price: 5, active: true, sort: list.length + 1 };
    const its = cur ? all.filter((i) => i.chest_id === cur.id) : [];
    const tot = its.reduce((s, i) => s + Number(i.weight || 0), 0);
    const it = its.find((i) => String(i.id) === iid) || { name: '', item_id: '', amount: 1, rarity: 'C', weight: 10, image_url: null };
    const cstate = { url: c.image_url, art: c.art }, istate = { url: it.image_url };
    box.innerHTML = `
      <a href="#/admin?tab=gacha" style="color:var(--mute);font-size:14px">← Semua peti</a>
      <form class="card pad" id="gcForm" style="display:flex;flex-direction:column;gap:12px">
        <b style="font:700 16px Sora,sans-serif">${cur ? 'Atur Peti' : 'Peti Baru'}</b>
        <div class="lbl">Gambar peti<div class="row" id="gcArts" style="gap:8px">${['red', 'blue', 'dark'].map((a) => `<button type="button" data-art="${a}" style="width:76px;padding:6px;border-radius:12px;border:2px solid ${cstate.art === a && !cstate.url ? 'var(--em)' : 'var(--ln)'};background:var(--in);cursor:pointer">${chestArt({ art: a })}</button>`).join('')}</div></div>
        ${imageField('gc', c.image_url, false, 'Atau upload gambar peti')}
        <label class="lbl">Nama peti<input class="inp" id="gcName" required value="${esc(c.name)}" placeholder="Contoh: Peti Natal"></label>
        <label class="lbl">Keterangan<input class="inp" id="gcDesc" value="${esc(c.description || '')}" placeholder="Kalimat singkat"></label>
        <div class="grid2">
          <label class="lbl">Bayar pakai<select class="inp" id="gcCur">${curOpts.map((o) => `<option value="${o.id}" ${String(c.price_item_id ?? '') === o.id ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>
          <label class="lbl">Harga / buka<input class="inp" id="gcPrice" type="number" min="0" required value="${esc(c.price)}"></label>
        </div>
        <div class="grid2">
          <label class="lbl">Urutan<input class="inp" id="gcSort" type="number" value="${esc(c.sort || 0)}"></label>
          <label class="row" style="padding:12px 14px;border-radius:12px;background:var(--in);border:1px solid var(--ln);cursor:pointer;align-self:end"><input type="checkbox" id="gcActive" ${c.active ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--em)"><span>Tampilkan</span></label>
        </div>
        <div class="row"><button class="btn" style="flex:1" type="submit">Simpan Peti</button>${cur ? '<button type="button" class="btn r" data-act2="gcDel">Hapus</button>' : ''}</div>
      </form>
      ${cur ? `<section class="card"><div class="ch"><b>Isi Peti</b><a class="btn s" href="#/admin?tab=gacha&peti=${cur.id}">+ Item</a></div>
        <div class="cb" style="padding-top:2px;padding-bottom:2px">${its.slice().sort((x, y) => RORD.indexOf(x.rarity) - RORD.indexOf(y.rarity)).map((i) => `<div class="li" style="border-left:3px solid ${RAR[i.rarity][1]};padding-left:10px">
          ${i.image_url ? `<img class="thumb" src="${esc(i.image_url)}" alt="" style="object-fit:contain">` : `<img class="thumb" data-wiki="${esc(i.name)}" alt="" style="object-fit:contain">`}
          <span class="t"><b>${esc(i.name)}${i.amount > 1 ? ' x' + i.amount : ''}</b><small><span style="color:${RAR[i.rarity][1]};font-weight:700">${RAR[i.rarity][0]}</span> · ID ${esc(i.item_id)} · bobot ${esc(i.weight)} · ${tot ? pctTxt((Number(i.weight) / tot) * 100) : '0%'}</small></span>
          <a class="btn s o" href="#/admin?tab=gacha&peti=${cur.id}&item=${i.id}">Edit</a></div>`).join('') || '<p class="empty">Belum ada item. Tambah di bawah.</p>'}</div></section>
      <form class="card pad" id="giForm" style="display:flex;flex-direction:column;gap:12px">
        <b style="font:700 16px Sora,sans-serif">${it.id ? 'Edit Item' : 'Tambah Item ke ' + esc(cur.name)}</b>
        <label class="lbl">ID item game<span class="row"><input class="inp" id="giId" type="number" min="0" required value="${esc(it.item_id)}" style="flex:1;min-width:0"><button type="button" class="btn s gr" style="min-height:48px" data-act2="giCheck">Cek</button></span></label>
        ${imageField('gi', it.image_url, false, 'Gambar item')}
        <label class="lbl">Nama<input class="inp" id="giName" required value="${esc(it.name)}" placeholder="Otomatis dari game, bisa diubah"></label>
        <div class="grid2">
          <label class="lbl">Jumlah<input class="inp" id="giAmt" type="number" min="1" required value="${esc(it.amount)}"></label>
          <label class="lbl">Rarity<select class="inp" id="giRar">${['C', 'R', 'E', 'L', 'M'].map((r) => `<option value="${r}" ${it.rarity === r ? 'selected' : ''}>${RAR[r][0]}</option>`).join('')}</select></label>
        </div>
        <label class="lbl">Bobot peluang<input class="inp" id="giW" type="number" min="0" step="any" required value="${esc(it.weight)}"></label>
        <p class="note" style="margin-top:-6px">Makin besar bobot, makin sering keluar. Persennya dihitung otomatis dari total bobot semua item di peti ini. Contoh: Common 50, Rare 25, Epic 10, Legendary 3, Mythic 0.5.</p>
        <div class="row"><button class="btn" style="flex:1" type="submit">Simpan Item</button>${it.id ? '<button type="button" class="btn r" data-act2="giDel">Hapus</button>' : ''}</div>
      </form>` : ''}`;
    const cf = $('gcForm');
    bindImage(cf, 'gc', 'items', cstate);
    cf.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-art]');
      if (a) { cstate.art = a.dataset.art; cstate.url = null; $('gcPv').textContent = 'Pakai gambar bawaan'; document.querySelectorAll('#gcArts [data-art]').forEach((x) => (x.style.borderColor = x.dataset.art === cstate.art ? 'var(--em)' : 'var(--ln)')); }
      const d = e.target.closest('[data-act2="gcDel"]');
      if (d && await confirmBox('Hapus peti?', esc(c.name) + ' dan semua isinya akan dihapus.', 'Hapus')) await busy(d, async () => { await API.remove('gacha_chests', cur.id); toast('Peti dihapus'); location.hash = '#/admin?tab=gacha'; });
    });
    cf.onsubmit = async (e) => {
      e.preventDefault();
      await busy(cf.querySelector('[type=submit]'), async () => {
        const v = $('gcCur').value;
        await API.save('gacha_chests', { ...(cur ? { id: cur.id } : {}), name: $('gcName').value.trim(), description: $('gcDesc').value.trim(), art: cstate.art || 'red', image_url: cstate.url,
          price_item_id: v === '' ? null : Number(v), price: Number($('gcPrice').value) || 0, sort: Number($('gcSort').value) || 0, active: $('gcActive').checked });
        toast('Peti disimpan');
        if (cur) admGacha(box); else location.hash = '#/admin?tab=gacha';
      });
    };
    const gf = $('giForm'); if (!gf) return;
    bindImage(gf, 'gi', 'items', istate);
    gf.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act2]'); if (!b) return;
      if (b.dataset.act2 === 'giCheck') await busy(b, async () => {
        const name = await API.itemName(Number($('giId').value));
        if (name) $('giName').value = name;
        const img = await wikiImage(name || $('giName').value);
        if (img) { istate.url = img; $('giPv').innerHTML = `<img src="${esc(img)}" alt="">`; $('giSrc').textContent = 'Sumber: Growtopia Wiki'; }
        else $('giSrc').textContent = name ? 'Gambar tidak ada di wiki, upload manual' : 'Nama belum ada. Ketik /webitems di game atau isi manual';
      });
      if (b.dataset.act2 === 'giDel' && await confirmBox('Hapus item?', esc(it.name) + ' dihapus dari peti.', 'Hapus')) await busy(b, async () => { await API.remove('gacha_items', it.id); toast('Item dihapus'); location.hash = '#/admin?tab=gacha&peti=' + cur.id; });
    });
    gf.onsubmit = async (e) => {
      e.preventDefault();
      await busy(gf.querySelector('[type=submit]'), async () => {
        await API.save('gacha_items', { ...(it.id ? { id: it.id } : {}), chest_id: cur.id, item_id: Number($('giId').value), name: $('giName').value.trim(), amount: Number($('giAmt').value) || 1,
          rarity: $('giRar').value, weight: Number($('giW').value) || 0, image_url: istate.url });
        toast('Item disimpan');
        if (it.id) location.hash = '#/admin?tab=gacha&peti=' + cur.id; else admGacha(box);
      });
    };
  }

  async function admMembers(box) {
    let q = S.query.get('q') || '', list = [], total = 0;
    const roleTag = (r) => r === 'owner' ? '<span class="pill" style="background:rgba(255,176,46,.16);color:var(--am)">Owner</span>'
      : r === 'admin' ? '<span class="pill" style="background:rgba(255,64,64,.15);color:#ff8a8a">Admin</span>'
      : r === 'streamer' ? '<span class="pill" style="background:rgba(199,155,255,.16);color:#d4b5ff">Streamer</span>' : '';
    const prov = (p) => String(p || 'email').split(',').map((x) => x === 'discord' ? ic('discord', '#8f9bff', 15) : ic('mail', '#9aa4ab', 15)).join('');
    const canManage = (u) => u.id !== S.session?.user?.id && u.role !== 'owner' && (u.role !== 'admin' || isOwner());
    const row = (u) => `<button class="li mem" data-mem="${esc(u.id)}">${avatar(u.avatar_url, u.username, 42)}
      <span class="t"><b class="row" style="gap:6px">@${esc(u.username || '-')} ${roleTag(u.role)}</b>
      <small>${esc(u.email || '')}</small>
      <small class="row" style="gap:6px;margin-top:2px">${prov(u.providers)}${u.growid ? `<span style="color:#3ccf7c">● ${esc(u.growid)}</span>` : '<span style="color:#6b757c">belum sambung game</span>'}</small></span>
      ${ic('chev', '#6b757c', 18)}</button>`;
    const load = async (more) => {
      const r = arr(await API.members(q, more ? list.length : 0));
      list = more ? list.concat(r) : r; total = r.length ? Number(r[0].total) : (more ? total : 0);
    };
    const draw = () => {
      box.innerHTML = `
        <section class="card pad" style="display:flex;flex-direction:column;gap:12px">
          <div class="row"><b style="font:700 16px Sora,sans-serif;flex:1">Member Terdaftar</b><span class="pill" style="background:var(--card2)">${nf(total)} akun</span></div>
          <form id="mmForm" class="row"><input class="inp" id="mmQ" type="search" placeholder="Cari username, email, GrowID, WA" value="${esc(q)}" style="flex:1;min-width:0"><button class="btn s gr" style="min-height:48px">Cari</button></form>
        </section>
        <section class="card"><div class="cb" style="padding-top:4px;padding-bottom:4px">
          ${list.map(row).join('') || '<p class="empty">Tidak ada member.</p>'}
        </div>${list.length < total ? `<div style="padding:0 14px 14px"><button class="btn o" style="width:100%" data-act="more">Muat lagi (${nf(total - list.length)})</button></div>` : ''}</section>
        <p class="note">Admin bisa lepas akun game dan kirim link reset password. Ganti password dan hapus akun cuma Owner. Akun Owner nggak bisa diubah.</p>`;
      $('mmForm').onsubmit = async (e) => { e.preventDefault(); q = $('mmQ').value.trim(); await load(); draw(); };
    };
    const sheet = (u) => {
      const ok = canManage(u), own = isOwner() && ok;
      const d = (t) => t ? new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
      openSheet(`
        <div style="padding:30px 18px 18px;display:flex;flex-direction:column;gap:14px">
          <div class="row" style="gap:14px">${avatar(u.avatar_url, u.username, 64)}
            <div style="flex:1;min-width:0"><b style="font:800 20px Sora,sans-serif">@${esc(u.username || '-')}</b> ${roleTag(u.role)}<br>
            <span style="color:var(--mute);font-size:13px;word-break:break-all">${esc(u.email || '')}</span></div>
            <button class="ib" data-close aria-label="Tutup">${ic('x', '#fff', 18)}</button></div>
          <div class="rcpt">
            <div><span>GrowID</span><b style="color:${u.growid ? '#3ccf7c' : '#6b757c'}">${u.growid ? esc(u.growid) : 'Belum sambung'}</b></div>
            ${u.growid && u.coins !== null && u.coins !== undefined ? `<div><span>Coin</span><b class="cn"><img src="${COIN}" alt="">${nf(u.coins)}</b></div>` : ''}
            <div><span>WhatsApp</span><b>${u.whatsapp ? `<a href="https://wa.me/${esc(String(u.whatsapp).replace(/\D/g, '').replace(/^0/, '62'))}" target="_blank" rel="noopener" style="color:#3ccf7c">${esc(u.whatsapp)}</a>` : '-'}</b></div>
            <div><span>Login pakai</span><b class="row" style="gap:6px">${prov(u.providers)} ${esc(String(u.providers || 'email').replace(',', ' + '))}</b></div>
            <div class="sep"></div>
            <div><span>Daftar</span><b>${d(u.created_at)}</b></div>
            <div><span>Login terakhir</span><b>${d(u.last_sign_in_at)}</b></div>
          </div>
          ${!ok ? `<div class="bar" style="font-size:13px">${ic('shield', '#ffb02e')}<span>${u.id === S.session?.user?.id ? 'Ini akun kamu sendiri. Ubah lewat halaman Profil.' : u.role === 'owner' ? 'Akun Owner nggak bisa diubah dari sini.' : 'Cuma Owner yang bisa ubah akun admin.'}</span></div>` : `
          <b style="font:700 13px Sora,sans-serif;color:var(--mute);text-transform:uppercase;letter-spacing:.05em">Aksi</b>
          ${u.growid ? `<button class="act" data-m="unlink">${ic('link', '#ffb02e', 20)}<span><b>Lepas akun game</b><small>Putus sambungan dengan GrowID ${esc(u.growid)}</small></span></button>` : ''}
          ${u.email ? `<button class="act" data-m="reset">${ic('mail', '#4cc9ff', 20)}<span><b>Kirim link reset password</b><small>Member bikin password baru sendiri lewat email</small></span></button>` : ''}
          ${own ? `<div class="act" style="flex-direction:column;align-items:stretch;gap:10px;cursor:default">
              <span class="row" style="gap:12px">${ic('shield', '#c79bff', 20)}<span><b>Ganti password</b><small>Password lama nggak bisa dilihat, jadi bikin yang baru</small></span></span>
              <div class="row"><input class="inp" id="mPw" type="text" autocomplete="off" placeholder="Password baru (min. 6)" style="flex:1;min-width:0"><button class="btn s o" data-m="gen" style="min-height:48px">Acak</button></div>
              <button class="btn s" data-m="pw">Simpan password</button></div>
            <div class="act danger" style="flex-direction:column;align-items:stretch;gap:10px;cursor:default">
              <span class="row" style="gap:12px">${ic('x', '#ff6b6b', 20)}<span><b>Hapus akun</b><small>Akun web hilang permanen. Item & coin di game nggak kesentuh.</small></span></span>
              <input class="inp" id="mDel" placeholder="Ketik ${esc(u.username)} buat konfirmasi" autocomplete="off">
              <button class="btn s r" data-m="del" disabled>Hapus permanen</button></div>` : ''}`}
        </div>`);
      const inner = $('sheetIn');
      const del = $('mDel'); if (del) del.oninput = () => { inner.querySelector('[data-m="del"]').disabled = del.value.trim() !== u.username; };
      inner.onclick = async (e) => {
        const b = e.target.closest('[data-m]'); if (!b) return;
        const m = b.dataset.m;
        if (m === 'gen') {
          const c = 'abcdefghjkmnpqrstuvwxyz23456789'; const a = new Uint32Array(10); crypto.getRandomValues(a);
          $('mPw').value = 'gtry' + Array.from(a, (x) => c[x % c.length]).join('').slice(0, 6); return;
        }
        if (m === 'unlink') {
          if (!(await confirmBox('Lepas akun game?', `Web @${esc(u.username)} nggak tersambung lagi ke GrowID <b>${esc(u.growid)}</b>. Dia bisa sambung ulang pakai /cont.`, 'Lepas'))) return;
          await busy(b, async () => { await API.memberUnlink(u.id); u.growid = null; u.coins = null; toast('Akun game dilepas'); sheet(u); draw(); });
        }
        if (m === 'reset') await busy(b, async () => { await API.resetPassword(u.email); toast('Link reset dikirim ke ' + u.email); });
        if (m === 'pw') {
          const pw = $('mPw').value;
          if (pw.length < 6) return toast('Password minimal 6 karakter', true);
          await busy(b, async () => {
            await API.memberPassword(u.id, pw);
            try { await navigator.clipboard.writeText(pw); } catch (er) {}
            toast('Password diganti & disalin. Kasih ke member lewat chat pribadi.');
          });
        }
        if (m === 'del') {
          if (!(await confirmBox('Hapus akun ini?', `Akun <b>@${esc(u.username)}</b> dihapus permanen dan nggak bisa dibalikin.`, 'Hapus'))) return;
          await busy(b, async () => { await API.memberDelete(u.id); closeSheet(); toast('Akun dihapus'); await load(); draw(); });
        }
      };
    };
    box.onclick = async (e) => {
      const r = e.target.closest('[data-mem]'); if (r) { const u = list.find((x) => x.id === r.dataset.mem); if (u) sheet(u); return; }
      const mo = e.target.closest('[data-act="more"]'); if (mo) await busy(mo, async () => { await load(true); draw(); });
    };
    await load(); draw();
  }

  async function admAdmins(box) {
    const PILL = { owner: ['Owner', 'rgba(255,176,46,.14)', 'var(--am)'], admin: ['Admin', 'rgba(255,64,64,.14)', '#ff6b6b'], streamer: ['Streamer', 'rgba(199,155,255,.16)', '#d4b5ff'] };
    const pill = (r) => PILL[r] ? `<span class="pill" style="background:${PILL[r][1]};color:${PILL[r][2]}">${PILL[r][0]}</span>` : '';
    const draw = async (q) => {
      const [special, found] = await Promise.all([API.searchUsers(''), q ? API.searchUsers(q) : Promise.resolve([])]);
      const row = (u, btn) => `<div class="li">${avatar(u.avatar_url, u.username, 38)}<span class="t"><b>@${esc(u.username)}</b><small>${esc(u.email || '')}${u.growid ? ' · GrowID: ' + esc(u.growid) : ''}</small></span>${btn}</div>`;
      const pick = (u) => u.role === 'owner' ? pill('owner') : !isOwner() ? pill(u.role)
        : `<span class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">${u.role !== 'admin' ? `<button class="btn s" data-act="role" data-id="${u.id}" data-r="admin">Admin</button>` : ''}${u.role !== 'streamer' ? `<button class="btn s o" data-act="role" data-id="${u.id}" data-r="streamer">Streamer</button>` : ''}${u.role !== 'user' ? `<button class="btn s r" data-act="role" data-id="${u.id}" data-r="user">Cabut</button>` : ''}</span>`;
      const group = (r, title, desc) => {
        const l = arr(special).filter((u) => u.role === r);
        return `<section class="card"><div class="ch"><b>${title}</b><span>${l.length} orang</span></div><div class="cb" style="padding-top:2px;padding-bottom:2px">
          <p class="note" style="margin:6px 0 4px">${desc}</p>
          ${l.map((u) => row(u, u.role === 'owner' ? pill('owner') : isOwner() ? `<span class="row" style="gap:6px">${pill(u.role)}<button class="btn s r" data-act="role" data-id="${u.id}" data-r="user">Cabut</button></span>` : pill(u.role))).join('') || '<p class="empty">Belum ada.</p>'}</div></section>`;
      };
      box.innerHTML = `
        <section class="card pad" style="display:flex;flex-direction:column;gap:12px">
          <b style="font:700 16px Sora,sans-serif">Atur Role</b>
          <form id="usForm" class="row"><input class="inp" id="usQ" type="search" placeholder="Cari username, email, atau GrowID" value="${esc(q || '')}" style="flex:1;min-width:0"><button class="btn s gr" style="min-height:48px">Cari</button></form>
          <div>${arr(found).map((u) => row(u, pick(u))).join('') || (q ? '<p class="empty">Tidak ketemu.</p>' : '')}</div>
        </section>
        ${group('owner', 'Owner', 'Akses penuh, gacha gratis.')}
        ${group('admin', 'Admin', 'Bisa buka Panel Admin: order, item, gacha, event, member, staff, setelan.')}
        ${group('streamer', 'Streamer', 'Buka gacha gratis tanpa potong saldo. Nggak bisa buka Panel Admin.')}
        <p class="note">Cuma Owner yang bisa ngubah role.</p>`;
      $('usForm').onsubmit = (e) => { e.preventDefault(); draw($('usQ').value.trim()); };
    };
    box.onclick = async (e) => {
      const b = e.target.closest('[data-act="role"]'); if (!b) return;
      const r = b.dataset.r;
      const T = { admin: ['Jadikan admin?', 'User ini bisa buka Panel Admin.', 'Jadikan Admin'], streamer: ['Jadikan streamer?', 'User ini bisa buka semua peti gacha gratis, tapi nggak bisa buka Panel Admin.', 'Jadikan Streamer'], user: ['Cabut role?', 'User ini balik jadi player biasa.', 'Cabut'] }[r];
      if (!(await confirmBox(T[0], T[1], T[2]))) return;
      await busy(b, async () => { await API.setRole(b.dataset.id, r); toast('Role diperbarui'); draw($('usQ')?.value.trim()); });
    };
    await draw('');
  }

  async function admSettings(box) {
    S.settings = null;
    const set = await settings();
    const pk = arr(set.packages).map((p) => ({ ...p })), locks = arr(set.locks).map((l) => ({ ...l })), items = arr(set.profile_items).slice();
    const state = { url: set.qris_url };
    const draw = () => {
      box.innerHTML = `
        <section class="card pad" style="display:flex;flex-direction:column;gap:12px">
          <b style="font:700 16px Sora,sans-serif">Coin & Kontak</b>
          <label class="lbl">ID item coin GTRY<span class="row"><img src="${COIN}" alt="" style="width:40px;height:40px"><input class="inp" id="sCoin" type="number" min="0" value="${esc(set.coin_item_id || '')}" placeholder="Isi ID item coin" style="flex:1;min-width:0"></span></label>
          <label class="lbl">Nomor WhatsApp konfirmasi<input class="inp" id="sWa" type="tel" value="${esc(set.wa_number || '')}"></label>
        </section>
        <section class="card pad" style="display:flex;flex-direction:column;gap:12px">
          <b style="font:700 16px Sora,sans-serif">QRIS</b>
          <div class="imgbox"><div class="pv" id="qrPv" style="width:110px;height:150px;background:#fff">${state.url || 'qris.jpg' ? `<img src="${esc(state.url || 'qris.jpg')}" alt="" style="object-fit:contain;image-rendering:auto">` : ''}</div>
            <div style="display:flex;flex-direction:column;gap:8px"><span class="note">${state.url ? 'QRIS upload' : 'Pakai qris.jpg'}</span><button class="btn s o" data-act="qr">Ganti QRIS</button></div></div>
        </section>
        <section class="card pad" style="display:flex;flex-direction:column;gap:12px">
          <b style="font:700 16px Sora,sans-serif">Harga & Bonus Coin</b>
          <label class="lbl">Harga per coin (Rp)<input class="inp" id="sCp" type="number" min="0" value="${esc(set.coin_price || 0)}" placeholder="0 = cuma bisa pilih paket"></label>
          <p class="note" style="margin-top:-6px">Kalau diisi, pemain bisa ketik jumlah coin sendiri. Isi 0 kalau cuma mau pakai paket.</p>
          <div class="row"><label class="lbl" style="flex:1">Minimal beli<input class="inp" id="sCmin" type="number" min="1" value="${esc(set.coin_min || 1)}"></label><label class="lbl" style="flex:1">Maksimal beli<input class="inp" id="sCmax" type="number" min="0" value="${esc(set.coin_max || 10000)}"></label></div>
          <div class="row"><label class="lbl" style="flex:1">Bonus tiap beli (coin)<input class="inp" id="sBe" type="number" min="0" value="${esc(set.bonus_every || 0)}" placeholder="contoh 10"></label><label class="lbl" style="flex:1">Dapat bonus (coin)<input class="inp" id="sBa" type="number" min="0" value="${esc(set.bonus_amount || 0)}" placeholder="contoh 1"></label></div>
          <p class="note" id="sBonusEx" style="margin-top:-6px"></p>
        </section>
        <section class="card pad" style="display:flex;flex-direction:column;gap:10px">
          <b style="font:700 16px Sora,sans-serif">Paket Top Up (pilihan cepat)</b>
          <p class="note" style="margin:0">Kalau jumlahnya pas dengan paket, harga paket yang dipakai. Bonus tetap berlaku.</p>
          <div class="row note" style="font:700 11px Sora,sans-serif;letter-spacing:.08em;text-transform:uppercase"><span style="flex:1">Jumlah coin</span><span style="flex:1">Harga (Rp)</span><span style="width:38px"></span></div>
          ${pk.map((p, i) => `<div class="row"><input class="inp" type="number" min="1" data-pk="${i}" data-k="coin" value="${esc(p.coin)}" style="flex:1;min-width:0"><input class="inp" type="number" min="0" data-pk="${i}" data-k="price" value="${esc(p.price)}" style="flex:1;min-width:0"><button class="btn s r" style="width:38px;padding:0" data-act="pkDel" data-i="${i}" aria-label="Hapus paket">✕</button></div>`).join('')}
          <button class="btn s gr" style="align-self:flex-start" data-act="pkAdd">+ Tambah paket</button>
        </section>
        <section class="card pad" style="display:flex;flex-direction:column;gap:10px">
          <b style="font:700 16px Sora,sans-serif">Lock untuk Top Rich</b>
          <div class="row note" style="font:700 11px Sora,sans-serif;letter-spacing:.08em;text-transform:uppercase"><span style="flex:1.4">Nama</span><span style="flex:1">ID item</span><span style="flex:1">Nilai WL</span><span style="width:38px"></span></div>
          ${locks.map((l, i) => `<div class="row"><input class="inp" data-lk="${i}" data-k="name" value="${esc(l.name)}" style="flex:1.4;min-width:0"><input class="inp" type="number" data-lk="${i}" data-k="id" value="${esc(l.id)}" style="flex:1;min-width:0"><input class="inp" type="number" data-lk="${i}" data-k="value" value="${esc(l.value)}" style="flex:1;min-width:0"><button class="btn s r" style="width:38px;padding:0" data-act="lkDel" data-i="${i}" aria-label="Hapus lock">✕</button></div>`).join('')}
          <button class="btn s gr" style="align-self:flex-start" data-act="lkAdd">+ Tambah lock</button>
        </section>
        <section class="card pad" style="display:flex;flex-direction:column;gap:10px">
          <b style="font:700 16px Sora,sans-serif">Item yang tampil di profil</b>
          <div class="row" style="flex-wrap:wrap;gap:8px">${items.map((id, i) => `<button class="btn s gr" style="text-transform:none;letter-spacing:0" data-act="piDel" data-i="${i}">${Number(id) === Number(set.coin_item_id) ? 'Coin GTRY' : 'ID ' + esc(id)} ✕</button>`).join('') || '<span class="note">Belum ada.</span>'}</div>
          <div class="row"><input class="inp" id="piIn" type="number" min="0" placeholder="ID item" style="flex:1;min-width:0"><button class="btn s" style="min-height:48px" data-act="piAdd">Tambah</button></div>
        </section>
        <section class="card pad" style="display:flex;flex-direction:column;gap:12px">
          <b style="font:700 16px Sora,sans-serif">Pengumuman di Beranda</b>
          <textarea class="inp" id="sAnn" rows="3" placeholder="Kosongkan kalau tidak ada pengumuman">${esc(set.announcement || '')}</textarea>
        </section>
        <section class="card pad" style="display:flex;flex-direction:column;gap:12px">
          <b style="font:700 16px Sora,sans-serif">Komunitas</b>
          <label class="lbl">Link invite Discord<input class="inp" id="sDcInv" value="${esc(set.discord_invite || C.DISCORD_INVITE || '')}" placeholder="https://discord.gg/..."></label>
          <label class="lbl">ID server Discord (buat daftar member online)<input class="inp" id="sDcId" inputmode="numeric" value="${esc(set.discord_guild_id || '')}" placeholder="Contoh: 1574295486247075893"></label>
          <p class="note" style="margin-top:-6px">Nyalain <b>Server Settings → Widget → Enable Server Widget</b> di Discord biar daftar member muncul.</p>
          <label class="lbl">Penjelasan Discord<textarea class="inp" id="sDcDesc" rows="3">${esc(set.discord_desc || '')}</textarea></label>
          <label class="lbl">Link grup WhatsApp<input class="inp" id="sWaGrp" value="${esc(set.wa_group || C.WHATSAPP_GROUP || '')}" placeholder="https://chat.whatsapp.com/..."></label>
          <label class="lbl">Penjelasan WhatsApp<textarea class="inp" id="sWaDesc" rows="3">${esc(set.wa_desc || '')}</textarea></label>
        </section>
        <button class="btn big" data-act="saveSet">Simpan Setelan</button>
        <p class="note">Perubahan ID coin, lock, dan item profil dipakai script Lua paling lambat 10 detik kemudian.</p>
        ${isOwner() ? '<div id="whBox"></div>' : ''}`;
      drawWh();
      const ex = () => { const be = Number($('sBe').value) || 0, ba = Number($('sBa').value) || 0, cp = Number($('sCp').value) || 0;
        $('sBonusEx').textContent = be > 0 && ba > 0 ? `Contoh: beli ${be * 3} coin dapat ${be * 3 + ba * 3} coin${cp > 0 ? ', bayar ' + rp(be * 3 * cp) : ''}.` : 'Isi dua-duanya buat nyalain bonus. 0 = tanpa bonus.'; };
      ['sBe', 'sBa', 'sCp'].forEach((id) => { $(id).oninput = ex; }); ex();
    };
    const EV = [['daftar', '👤 Member baru daftar'], ['sambung', '🔗 Sambung / lepas akun game'], ['topup', '🪙 Top up (order, terkirim, ditolak)'], ['beli', '🛍️ Beli custom item'], ['gacha', '✨ Legendary & Mythic dari gacha']];
    let wh = null;
    const drawWh = () => {
      const el = $('whBox'); if (!el) return;
      if (!wh) { el.innerHTML = '<section class="card pad"><span class="mini"></span></section>'; return; }
      el.innerHTML = `<section class="card pad" style="display:flex;flex-direction:column;gap:12px;border-color:rgba(143,155,255,.3)">
          <div class="row">${ic('discord', '#8f9bff', 22)}<b style="font:700 16px Sora,sans-serif;flex:1">Log Discord (Webhook)</b>
            <span class="pill" style="background:${wh.set ? 'rgba(60,207,124,.14);color:#3ccf7c' : 'var(--card2);color:var(--mute)'}">${wh.set ? 'Aktif ' + esc(wh.hint) : 'Belum diisi'}</span></div>
          <p class="note" style="margin:0">Discord → Server Settings → Integrations → Webhooks → New Webhook → pilih channel → <b>Copy Webhook URL</b>. Link disimpan rahasia di database, nggak kelihatan di web.</p>
          <input class="inp" id="whUrl" type="url" autocomplete="off" placeholder="${wh.set ? 'Kosongin kalau nggak mau ganti link' : 'https://discord.com/api/webhooks/...'}">
          <div style="display:flex;flex-direction:column;gap:8px">${EV.map(([k, l]) => `<label class="row" style="gap:10px;font-size:14px;cursor:pointer"><input type="checkbox" data-ev="${k}" ${wh.events.includes(k) ? 'checked' : ''} style="width:18px;height:18px;accent-color:#ff4040">${l}</label>`).join('')}</div>
          <div class="row"><button class="btn s o" style="flex:1" data-act="whTest" ${wh.set ? '' : 'disabled'}>Kirim tes</button><button class="btn s" style="flex:1" data-act="whSave">Simpan log</button></div>
          ${wh.set ? '<button class="btn s gr" data-act="whOff" style="align-self:flex-start">Matikan log</button>' : ''}
        </section>`;
    };
    if (isOwner()) API.getWebhook().then((r) => { wh = r || { set: false, events: [] }; drawWh(); }).catch((er) => { const el = $('whBox'); if (el) el.innerHTML = `<p class="note">Log Discord: ${esc(er.message)}. Jalankan update_v5.sql dulu.</p>`; });
    const readInputs = () => {
      box.querySelectorAll('[data-pk]').forEach((el) => (pk[+el.dataset.pk][el.dataset.k] = Number(el.value)));
      box.querySelectorAll('[data-lk]').forEach((el) => (locks[+el.dataset.lk][el.dataset.k] = el.dataset.k === 'name' ? el.value : Number(el.value)));
      set.coin_item_id = Number($('sCoin').value) || 0; set.wa_number = $('sWa').value.trim();
      set.announcement = $('sAnn').value.trim(); set.discord_invite = $('sDcInv').value.trim(); set.discord_guild_id = $('sDcId').value.trim();
      set.discord_desc = $('sDcDesc').value.trim(); set.wa_group = $('sWaGrp').value.trim(); set.wa_desc = $('sWaDesc').value.trim();
      set.coin_price = Math.max(0, Number($('sCp').value) || 0); set.coin_min = Math.max(1, Number($('sCmin').value) || 1); set.coin_max = Math.max(0, Number($('sCmax').value) || 0);
      set.bonus_every = Math.max(0, Number($('sBe').value) || 0); set.bonus_amount = Math.max(0, Number($('sBa').value) || 0);
    };
    draw();
    box.onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act;
      if (['pkAdd', 'pkDel', 'lkAdd', 'lkDel', 'piAdd', 'piDel'].includes(a)) {
        readInputs();
        if (a === 'pkAdd') pk.push({ coin: 0, price: 0 });
        if (a === 'pkDel') pk.splice(+b.dataset.i, 1);
        if (a === 'lkAdd') locks.push({ name: '', id: 0, value: 0 });
        if (a === 'lkDel') locks.splice(+b.dataset.i, 1);
        if (a === 'piAdd') { const v = Number($('piIn').value); if ($('piIn').value !== '' && !items.includes(v)) items.push(v); }
        if (a === 'piDel') items.splice(+b.dataset.i, 1);
        draw();
      }
      if (a === 'qr') {
        const f = await pickFile(); if (!f) return;
        readInputs();
        await busy(b, async () => { state.url = await API.upload(f, 'qris'); draw(); });
      }
      if (a === 'whSave' || a === 'whOff') {
        const url = a === 'whOff' ? '' : $('whUrl').value.trim();
        const evs = [...box.querySelectorAll('[data-ev]')].filter((x) => x.checked).map((x) => x.dataset.ev);
        if (a === 'whOff' && !(await confirmBox('Matikan log Discord?', 'Link webhook dihapus dari database.', 'Matikan'))) return;
        await busy(b, async () => { await API.setWebhook(a === 'whOff' ? '' : (url || null), evs); wh = await API.getWebhook(); drawWh(); toast(a === 'whOff' ? 'Log Discord dimatikan' : 'Log Discord disimpan'); });
        return;
      }
      if (a === 'whTest') { await busy(b, async () => { await API.testWebhook(); toast('Pesan tes dikirim, cek channel Discord-nya'); }); return; }
      if (a === 'saveSet') {
        readInputs();
        await busy(b, async () => {
          await API.saveSettings({ coin_item_id: set.coin_item_id, wa_number: set.wa_number, qris_url: state.url,
            packages: pk.filter((p) => p.coin > 0).sort((x, y) => x.coin - y.coin), locks: locks.filter((l) => l.name && l.id), profile_items: items,
            announcement: set.announcement || null, discord_invite: set.discord_invite, discord_guild_id: set.discord_guild_id,
            discord_desc: set.discord_desc, wa_group: set.wa_group, wa_desc: set.wa_desc,
            coin_price: set.coin_price, coin_min: set.coin_min, coin_max: set.coin_max, bonus_every: set.bonus_every, bonus_amount: set.bonus_amount });
          S.settings = null; toast('Setelan disimpan'); admSettings(box);
        });
      }
    };
  }

  // ---------------------------------------------------------------- actions
  const actions = {
    openDrawer: () => { drawer(); $('drawer').classList.add('show'); },
    idcard: () => showIdCard(S.cache.rank),
    installApp: () => { $('drawer').classList.remove('show'); installApp(); },
    closeDrawer: () => $('drawer').classList.remove('show'),
    closeModal,
    back: () => (history.length > 1 ? history.back() : (location.hash = '#/')),
    go: (b) => (location.hash = b.dataset.href),
    reload: () => render(),
    copy: async (b) => { try { await navigator.clipboard.writeText(b.dataset.text); toast('Tersalin'); } catch (e) { toast('Gagal menyalin', true); } },
    discordLogin: (b) => busy(b, async () => { await API.signInDiscord(); if (API.demo) await afterLogin(); }),
    doReset: (b) => busy(b, async () => { await API.resetPassword($('em').value.trim()); toast('Link reset dikirim ke email kamu'); }),
    savePw: (b) => busy(b, async () => { await API.updatePassword($('npw').value); toast('Password diganti'); location.hash = '#/'; }),
    logout: async () => { if (await confirmBox('Keluar?', 'Kamu akan keluar dari akun ini.', 'Keluar')) { await API.signOut(); S.session = S.profile = S.stats = null; location.hash = '#/login'; } },
    avatar: async (b) => {
      const f = await pickFile(); if (!f) return;
      if (f.size > 3 * 1024 * 1024) return toast('Foto maksimal 3 MB', true);
      await busy(b, async () => { const url = await API.upload(f, 'avatars/' + S.profile.id); await API.saveProfile({ avatar_url: url }); toast('Foto profil diganti'); render(); });
    },
    rename: async () => {
      modal(`<h3 style="font-size:18px">Ganti username</h3><input class="inp" id="nUn" maxlength="24" value="${esc(S.profile.username)}"><div class="row"><button class="btn o" style="flex:1" data-act="closeModal">Batal</button><button class="btn" style="flex:1" id="nOk">Simpan</button></div>`);
      $('nOk').onclick = () => busy($('nOk'), async () => { const v = $('nUn').value.trim(); if (!v) return; await API.saveProfile({ username: v }); closeModal(); toast('Username diganti'); render(); });
    },
    saveWa: (b) => busy(b, async () => { const v = $('waIn').value.trim(); if (v && !/^[0-9+ -]{8,16}$/.test(v)) throw new Error('Nomor WhatsApp tidak valid'); await API.saveProfile({ whatsapp: v || null }); toast('Nomor WhatsApp disimpan'); }),
    linkDiscord: (b) => busy(b, async () => { await API.linkDiscord(); if (API.demo) render(); }),
    unlinkDiscord: async (b) => { if (await confirmBox('Putuskan Discord?', 'Akun Discord tidak tersambung lagi ke akun web ini.', 'Putuskan')) await busy(b, async () => { await API.unlinkDiscord(); toast('Discord diputus'); render(); }); },
    unlinkGame: async (b) => { if (await confirmBox('Putuskan akun game?', 'GrowID tidak tersambung lagi. Kamu bisa sambungkan ulang kapan saja.', 'Putuskan')) await busy(b, async () => { await API.unlinkGame(); await loadMe(); toast('Akun game diputus'); render(); }); }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && actions[b.dataset.act]) { e.preventDefault(); actions[b.dataset.act](b); }
    if (e.target.closest('#drawer a')) $('drawer').classList.remove('show');
  });
  $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  window.addEventListener('hashchange', render);

  // ---------------------------------------------------------------- start
  (async function start() {
    if (API.demo) $('demoBar').classList.remove('hide');
    splash();
    API.onAuth(async (s, ev) => {
      const had = !!S.session; S.session = s;
      if (ev === 'PASSWORD_RECOVERY') { await loadMe(); location.hash = '#/reset'; return; }
      if (s && !had) { await loadMe(); if (S.route === 'login') location.hash = '#/'; else render(); }
      if (!s && had) { S.profile = S.stats = null; location.hash = '#/login'; }
    });
    try { await loadMe(); } catch (e) { console.error(e); }
    if (API.demo && !S.session) { /* mode demo: langsung tampil halaman masuk */ }
    render();
  })();
})();
