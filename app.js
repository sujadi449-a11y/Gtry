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
      if (src) img.src = src; else img.style.visibility = 'hidden';
    });
  }

  // ---------------------------------------------------------------- icons
  const P = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', back: '<path d="M15 6l-6 6 6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    gift: '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H8a2.5 2.5 0 010-5c3 0 4 5 4 5zM12 7h4a2.5 2.5 0 000-5c-3 0-4 5-4 5z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M17 5a3.5 3.5 0 010 7M22 20c0-3-2-5-5-5.7"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    discord: '<path d="M7 7c1.6-.8 3.2-1.1 5-1.1s3.4.3 5 1.1l2 8.5c-1.3 1.2-2.8 2-4.3 2.5l-.9-1.5c-1.2.3-2.4.3-3.6 0l-.9 1.5C7.8 17.5 6.3 16.7 5 15.5z"/>',
    wa: '<path d="M4 20l1.3-3.9A8 8 0 1112 20a8 8 0 01-3.9-1z"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', chev: '<path d="M9 6l6 6-6 6"/>',
    dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>'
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

  // ---------------------------------------------------------------- shell
  const ROUTES = {
    '': { t: 'Beranda', v: viewHome, auth: true, nav: 'home' },
    howto: { t: 'How to Play', v: viewHowTo, nav: '', back: true },
    topup: { t: 'Top Up Coin', v: viewTopUp, auth: true, nav: 'top' },
    shop: { t: 'Custom Item', v: viewShop, auth: true, nav: 'shop' },
    profil: { t: 'Profil', v: viewProfile, auth: true, nav: 'akun' },
    sambung: { t: 'Sambungkan ke Game', v: viewLink, auth: true, nav: 'akun', back: true },
    toprich: { t: 'Top Rich', v: viewTopRich, nav: 'rich' },
    staff: { t: 'Staff GTRY', v: viewStaff, nav: '' },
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
      <a href="#/profil" class="${a('akun')}">${ic('user', null, 24)}Akun</a>`;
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
      <nav style="padding:6px 10px 0;display:flex;flex-direction:column;gap:2px">
        <p class="dlab">Menu</p>
        ${m('#/', '', ic('home'), 'Beranda')}
        ${m('#/topup', 'topup', `<img src="${COIN}" alt="">`, 'Top Up Coin')}
        ${m('#/shop', 'shop', ic('gift'), 'Custom Item')}
        ${m('#/toprich', 'toprich', ic('trophy'), 'Top Rich')}
        ${m('#/howto', 'howto', ic('phone'), 'How to Play')}
        ${m('#/staff', 'staff', ic('team'), 'Staff GTRY')}
        <p class="dlab">Lainnya</p>
        ${m(esc(C.DISCORD_INVITE), '-', ic('discord', '#8f9bff'), 'Discord GTRY')}
        ${m(esc(C.WHATSAPP_GROUP), '-', ic('wa', '#3ccf7c'), 'Grup WhatsApp')}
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
    if (r.bare) { $('hdr').classList.add('hide'); $('nav').classList.add('hide'); }
    else { header(r); nav(r.nav); drawer(); }
    const v = $('view');
    v.onclick = null; v.style.paddingBottom = '';
    v.innerHTML = '<div class="loading"><span class="mini"></span></div>';
    window.scrollTo(0, 0);
    try { await r.v(v); hydrateWiki(v); }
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
    const [ev, set] = await Promise.all([API.events(), settings()]);
    const today = new Date().toISOString().slice(0, 10);
    const events = arr(ev).filter((e) => e.show_home && (!e.ends_on || e.ends_on >= today));
    const linked = !!S.profile?.game_user_id;
    v.innerHTML = `
      <div><p class="sub" style="margin:0">Selamat datang,</p><h1 class="h1">@${esc(S.profile?.username)}</h1></div>
      <div style="border-radius:22px;overflow:hidden;border:1px solid var(--ln);position:relative">
        <img src="kv.jpg" alt="GTRY Private Server" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">
      </div>
      <div class="grid2">
        <div class="stat"><p class="k">Coin GTRY</p><p class="v"><img src="${COIN}" alt="">${nf(coins())}</p><p class="s">di inventory game</p></div>
        <div class="stat"><p class="k">Total Lock</p><p class="v">${nf(S.stats?.lock_value)}</p><p class="s">nilai dalam WL</p></div>
      </div>
      ${linked
        ? `<a href="#/profil" class="bar" style="border-color:rgba(35,165,90,.35);background:rgba(35,165,90,.07)">${ic('link', '#3ccf7c')}<div style="flex:1"><b>Tersambung ke game</b><br><span style="color:var(--mute)">GrowID: ${esc(S.profile.growid)} · sinkron ${ago(S.stats?.updated_at)}</span></div></a>`
        : `<a href="#/sambung" class="bar" style="border-color:rgba(255,176,46,.35);background:rgba(255,176,46,.07)">${ic('link', '#ffb02e')}<div style="flex:1"><b>Sambungkan akun game</b><br><span style="color:#b8c1c6">Biar coin, lock, dan inventory kamu muncul di sini.</span></div>${ic('chev', '#ffb02e', 18)}</a>`}
      <h2 style="font:800 16px Sora,sans-serif;text-transform:uppercase;letter-spacing:.04em;margin-top:4px">Menu</h2>
      <div class="grid2">
        ${menuCard('#/topup', `<img src="${COIN}" alt="" style="width:26px;height:26px">`, 'Top Up Coin', 'QRIS semua bank', '255,176,46')}
        ${menuCard('#/shop', ic('gift', '#ff4040'), 'Custom Item', 'Beli pakai coin', '255,64,64')}
        ${menuCard('#/howto', ic('phone', '#4cc9ff'), 'How to Play', 'Android, iOS, PC', '76,201,255')}
        ${menuCard('#/toprich', ic('trophy', '#c79bff'), 'Top Rich', 'Lock terbanyak', '199,155,255')}
      </div>
      ${events.length ? `<h2 style="font:800 16px Sora,sans-serif;text-transform:uppercase;letter-spacing:.04em;margin-top:4px">Event Aktif</h2>
        ${events.map((e) => `<div class="card" style="overflow:hidden">
          ${e.image_url ? `<img src="${esc(e.image_url)}" alt="${esc(e.title)}" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">` : ''}
          <div class="cb"><b style="font:700 16px Sora,sans-serif">${esc(e.title)}</b>${e.description ? `<p style="margin:6px 0 0;color:#b8c1c6;font-size:14px;white-space:pre-line">${esc(e.description)}</p>` : ''}
          ${e.starts_on || e.ends_on ? `<p class="note" style="margin-top:8px">${esc(e.starts_on || '')}${e.ends_on ? ' sampai ' + esc(e.ends_on) : ''}</p>` : ''}</div></div>`).join('')}` : ''}`;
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

  async function viewTopUp(v) {
    const set = await settings();
    const pk = arr(set.packages).filter((p) => Number(p.coin) > 0);
    if (!S.profile?.game_user_id) { v.innerHTML = needLink('top up coin'); return; }
    let sel = Math.min(2, pk.length - 1), order = null;
    const draw = () => {
      const p = pk[sel];
      v.innerHTML = `
        <div><h1 class="h1">Top Up Coin GTRY</h1><p class="sub">Bayar pakai QRIS, coin dikirim ke inventory GrowID kamu.</p></div>
        <section class="card"><div class="ch"><span style="display:flex;align-items:center;color:var(--ink)"><i class="num">1</i><b>Pilih Paket</b></span></div>
          <div class="cb grid2">${pk.map((x, i) => `<button class="pk${i === sel ? ' on' : ''}" data-act="pickPack" data-i="${i}" ${order ? 'disabled' : ''}><img src="${COIN}" alt=""><span><b>${nf(x.coin)}</b><small>${rp(x.price)}</small></span></button>`).join('') || '<p class="empty">Admin belum mengisi paket.</p>'}</div></section>
        ${p ? `<section class="card"><div class="ch"><span style="display:flex;align-items:center;color:var(--ink)"><i class="num">2</i><b>Ringkasan</b></span></div>
          <dl class="dl cb" style="padding-top:4px;padding-bottom:6px">
            <div><dt>Kode order</dt><dd style="font-family:'Courier New',monospace">${order ? esc(order.code) : '-'}</dd></div>
            <div><dt>GrowID</dt><dd>${esc(S.profile.growid)}</dd></div>
            <div><dt>Jumlah</dt><dd style="display:flex;align-items:center;gap:6px;justify-content:flex-end"><img src="${COIN}" alt="" style="width:20px;height:20px">${nf(p.coin)} Coin</dd></div>
            <div><dt>Total bayar</dt><dd style="font:800 18px Sora,sans-serif">${rp(p.price)}</dd></div></dl></section>
        <section class="card"><div class="ch"><span style="display:flex;align-items:center;color:var(--ink)"><i class="num">3</i><b>Bayar</b></span></div>
          <div class="cb" id="payBox" style="display:flex;flex-direction:column;gap:14px;align-items:center">
            <p style="margin:0;color:#b8c1c6;font-size:14px;text-align:center">QRIS dibuat setelah kamu menekan Bayar.</p>
            <button class="btn big" data-act="pay">Bayar ${rp(p.price)}</button></div></section>` : ''}`;
    };
    draw();
    v.onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'pickPack') { sel = +b.dataset.i; draw(); }
      if (b.dataset.act === 'pay') {
        const box = $('payBox');
        box.innerHTML = `<div role="status" style="padding:26px 0 20px;display:flex;flex-direction:column;align-items:center;gap:16px"><div class="spin"><i></i><img src="${COIN}" alt=""></div><b style="font:700 16px Sora,sans-serif">Menyiapkan QRIS…</b><span class="note" style="margin-top:-10px">Tunggu sebentar ya</span></div>`;
        try {
          const [o] = await Promise.all([API.createOrder(Number(pk[sel].coin)), sleep(1800)]);
          order = o; draw();
          const text = `Halo admin GTRY, saya sudah bayar top up.\nKode: ${o.code}\nGrowID: ${o.growid}\nJumlah: ${o.coins} coin\nTotal: ${rp(o.price)}`;
          $('payBox').innerHTML = `<div class="rise" style="width:100%;display:flex;flex-direction:column;gap:14px;align-items:center">
            <img src="${esc(set.qris_url || 'qris.jpg')}" alt="QRIS GTRY" style="width:290px;max-width:100%;border-radius:14px;background:#fff">
            <p style="margin:0;color:#b8c1c6;font-size:14px;text-align:center">Bayar tepat <b style="color:var(--ink)">${rp(o.price)}</b>, lalu kirim bukti transfer ke admin lewat WhatsApp.</p>
            <a class="btn g big" href="${waLink(set.wa_number, text)}" target="_blank" rel="noopener">${ic('wa', '#fff', 20)} Konfirmasi via WhatsApp</a>
            <div class="bar w100" style="border-color:rgba(255,176,46,.3);background:rgba(255,176,46,.08);color:#ffcf7a">${ic('clock')}<span>Status: menunggu konfirmasi admin. Coin masuk otomatis saat kamu online.</span></div>
            <a href="#/profil" style="color:var(--mute);font-size:13px">Lihat riwayat di Akun</a></div>`;
        } catch (err) { toast(err.message, true); draw(); }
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
        return `<article class="shop">
          <div class="im">${i.image_url ? `<img src="${esc(i.image_url)}" alt="">` : 'Tanpa gambar'}</div>
          ${out ? '<span class="tag">Habis</span>' : i.stock !== null ? `<span class="tag">Sisa ${nf(i.stock)}</span>` : ''}
          <div class="bd"><b>${esc(i.name)}</b><p>${esc(i.description || '')}</p>
            <span class="price"><img src="${COIN}" alt="">${nf(i.price)}</span>
            ${out ? '<button class="btn s gr" disabled>Stok habis</button>' : `<button class="btn s" data-act="buy" data-id="${i.id}">Beli</button>`}
          </div></article>`;
      }).join('') || '<p class="empty" style="grid-column:1/-1">Belum ada item. Tunggu admin menambahkan ya.</p>'}</div>`;
    v.onclick = async (e) => {
      const b = e.target.closest('[data-act="buy"]'); if (!b) return;
      if (!S.profile?.game_user_id) { location.hash = '#/sambung'; return; }
      const it = items.find((x) => x.id == b.dataset.id);
      const ok = await confirmBox('Beli ' + it.name + '?', `Harga <b>${nf(it.price)} Coin</b>. Coin kamu sekarang ${nf(coins())}. Item dikirim ke GrowID <b>${esc(S.profile.growid)}</b> saat kamu online.`, 'Beli');
      if (!ok) return;
      await busy(b, async () => { await API.buyItem(it.id); toast('Pesanan dibuat! Masuk ke game, item dikirim otomatis.'); });
    };
  }

  async function viewProfile(v) {
    await loadMe(); header(ROUTES.profil);
    const p = S.profile, st = S.stats, linked = !!p.game_user_id;
    const [email, dc, orders, buys, rich, set] = await Promise.all([API.email(), API.discordIdentity(), API.myOrders(), API.myPurchases(), API.topRich(), settings()]);
    const rank = linked ? arr(rich).findIndex((r) => r.growid === p.growid) + 1 : 0;
    const roleName = { owner: 'Owner', admin: 'Admin', user: 'Player' }[p.role] || 'Player';
    const hrs = st ? Math.floor(Number(st.playtime || 0) / 3600) : 0;
    const dcName = dc ? (dc.identity_data?.full_name || dc.identity_data?.name || dc.identity_data?.user_name || 'Discord') : '';
    const status = (s) => ({ pending: ['Menunggu', '#ffb02e'], approved: ['Disetujui', '#7fd8ff'], processing: ['Dikirim…', '#7fd8ff'], delivered: ['Selesai', '#3ccf7c'], rejected: ['Ditolak', '#ff6b6b'], failed: ['Gagal', '#ff6b6b'] }[s] || [s, '#c9d1d5']);
    const hist = [...arr(orders).map((o) => ({ t: o.created_at, a: `Top up ${nf(o.coins)} coin`, b: o.code, s: o.status, n: o.note })),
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
          ${isAdmin() ? `<a class="btn s o" href="#/admin" style="align-self:flex-start;margin-top:4px">${ic('shield', null, 16)} Panel Admin</a>` : ''}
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
      <span style="border-radius:50%;border:3px solid ${col}">${avatar(r.avatar_url, r.growid, place === 1 ? 64 : 52)}</span>
      <b style="font:700 13px Sora,sans-serif;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.growid)}</b>
      <div style="width:100%;height:${h}px;border-radius:14px 14px 0 0;background:${bg};display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font:800 ${place === 1 ? 32 : 26}px Sora;color:${col}">${place}</span><span style="font-size:12px;color:#d7dde0">${nf(r.lock_value)} WL</span></div></div>` : '<div></div>';
    v.innerHTML = `
      <div style="text-align:center;background:radial-gradient(ellipse at 50% 0,rgba(255,176,46,.12),transparent 60%);padding-top:6px"><h1 class="h1" style="text-transform:uppercase">Top <span style="color:var(--am)">Rich</span></h1><p class="sub">Pemain dengan nilai lock terbanyak di GTRY</p></div>
      ${list.length ? `<div class="grid3" style="align-items:end;gap:8px">
        ${pod(top[0], 2, 96, '#c9d1d5', 'linear-gradient(#2a3038,#12161c)')}${pod(top[1], 1, 126, '#ffb02e', 'linear-gradient(#4a3510,#16110a)')}${pod(top[2], 3, 78, '#e3a06c', 'linear-gradient(#3a2618,#15100c)')}</div>
      <ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px">
        ${list.slice(3).map((r, i) => `<li class="row" style="padding:12px 14px;border-radius:16px;${r.growid === me ? 'background:rgba(255,64,64,.08);border:1px solid rgba(255,64,64,.4)' : 'background:var(--card);border:1px solid rgba(255,255,255,.08)'}">
          <span style="width:30px;font:800 15px Sora,sans-serif;color:${r.growid === me ? 'var(--em)' : 'var(--mute)'}">${i + 4}</span>${avatar(r.avatar_url, r.growid, 36)}
          <b style="flex:1;min-width:0;font:700 14px Sora,sans-serif;overflow:hidden;text-overflow:ellipsis">${esc(r.growid)}${r.growid === me ? ' <span style="color:#ff8080;font-size:12px">(kamu)</span>' : ''}</b><span style="font:700 14px Sora,sans-serif">${nf(r.lock_value)} WL</span></li>`).join('')}
      </ol>` : '<div class="card empty">Belum ada data. Top Rich terisi setelah pemain login ke game.</div>'}
      <p class="note" style="text-align:center">Nilai diperbarui saat pemain online.</p>`;
  }

  async function viewStaff(v) {
    const list = arr(await API.staff());
    v.innerHTML = `
      <div><h1 class="h1" style="text-transform:uppercase">Tim <b>GTRY</b></h1><p class="sub">Orang-orang di balik server. Kalau butuh bantuan, mereka siap.</p></div>
      <div class="grid2">${list.map((m) => `<article class="staff" style="border-color:${esc(m.color)}55">
        ${m.image_url ? `<img src="${esc(m.image_url)}" alt="${esc(m.name)}">` : `<div style="aspect-ratio:16/10;background:var(--card2)"></div>`}
        <div class="bd"><div class="row" style="gap:6px;flex-wrap:wrap"><span class="pill" style="background:${esc(m.color)}22;color:${esc(m.color)};font-size:10px;letter-spacing:.06em;text-transform:uppercase">${esc(m.role)}</span>${m.badge ? `<span class="pill gold" style="font-size:10px;letter-spacing:.06em;text-transform:uppercase">${esc(m.badge)}</span>` : ''}</div>
        <b>${esc(m.name)}</b><p>${esc(m.description || '')}</p></div></article>`).join('') || '<p class="empty" style="grid-column:1/-1">Belum ada staff.</p>'}</div>
      <a class="btn d big" href="${esc(C.DISCORD_INVITE)}" target="_blank" rel="noopener">Butuh bantuan? Buka ticket di Discord</a>`;
  }

  // ---------------------------------------------------------------- admin
  async function viewAdmin(v) {
    const tab = S.query.get('tab') || 'order';
    const tabs = [['order', 'Order'], ['item', 'Item'], ['event', 'Event'], ['staff', 'Staff'], ['admin', 'Admin'], ['setelan', 'Setelan']];
    v.innerHTML = `<div class="tabs">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-act="go" data-href="#/admin?tab=${k}">${l}</button>`).join('')}</div><div id="adm" style="display:flex;flex-direction:column;gap:12px"><div class="loading"><span class="mini"></span></div></div>`;
    const box = $('adm');
    v.onclick = null;
    await ({ order: admOrders, item: admItems, event: admEvents, staff: admStaff, admin: admAdmins, setelan: admSettings }[tab])(box);
    hydrateWiki(box);
  }

  async function admOrders(box) {
    const f = S.query.get('f') || 'pending';
    const F = { pending: ['pending'], proses: ['approved', 'processing'], selesai: ['delivered'], ditolak: ['rejected'] };
    const [orders, buys, set] = await Promise.all([API.adminOrders(F[f]), API.adminPurchases(), settings()]);
    const contacts = arr(await API.contacts([...new Set(arr(orders).map((o) => o.user_id).filter(Boolean))]));
    const wa = (uid) => contacts.find((c) => c.id === uid)?.whatsapp;
    const st = { pending: ['Menunggu', '#ffb02e'], approved: ['Disetujui, tunggu online', '#7fd8ff'], processing: ['Sedang dikirim', '#7fd8ff'], delivered: ['Selesai', '#3ccf7c'], rejected: ['Ditolak', '#ff6b6b'], failed: ['Gagal', '#ff6b6b'] };
    const pill = (s) => `<span class="pill" style="background:${st[s][1]}22;color:${st[s][1]}">${st[s][0]}</span>`;
    box.innerHTML = `
      ${!Number(set.coin_item_id) ? `<a href="#/admin?tab=setelan" class="bar" style="border-color:rgba(255,64,64,.4);background:rgba(255,64,64,.08)">${ic('info', '#ff6b6b')}<span>ID item coin belum diisi. Coin belum bisa dikirim. <b>Isi di Setelan</b></span></a>` : ''}
      <div class="row" style="gap:6px;flex-wrap:wrap">${[['pending', 'Menunggu'], ['proses', 'Diproses'], ['selesai', 'Selesai'], ['ditolak', 'Ditolak']].map(([k, l]) => `<button class="btn s ${k === f ? '' : 'gr'}" data-act="go" data-href="#/admin?tab=order&f=${k}">${l}</button>`).join('')}</div>
      ${arr(orders).map((o) => `<article class="card pad" style="display:flex;flex-direction:column;gap:8px">
        <div class="row" style="justify-content:space-between"><b style="font:700 14px 'Courier New',monospace">${esc(o.code)}</b>${pill(o.status)}</div>
        <p style="margin:0;font-size:14px"><b>${esc(o.growid)}</b> · ${nf(o.coins)} Coin · ${rp(o.price)}</p>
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

  async function admAdmins(box) {
    const draw = async (q) => {
      const [admins, found] = await Promise.all([API.searchUsers(''), q ? API.searchUsers(q) : Promise.resolve([])]);
      const row = (u, btn) => `<div class="li">${avatar(u.avatar_url, u.username, 38)}<span class="t"><b>@${esc(u.username)}</b><small>${esc(u.email || '')}${u.growid ? ' · GrowID: ' + esc(u.growid) : ''}</small></span>${btn}</div>`;
      box.innerHTML = `
        <section class="card pad" style="display:flex;flex-direction:column;gap:12px">
          <b style="font:700 16px Sora,sans-serif">Tambah Admin</b>
          <form id="usForm" class="row"><input class="inp" id="usQ" type="search" placeholder="Username, email, atau GrowID" value="${esc(q || '')}" style="flex:1;min-width:0"><button class="btn s gr" style="min-height:48px">Cari</button></form>
          <div>${arr(found).map((u) => row(u, u.role === 'user' ? (isOwner() ? `<button class="btn s" data-act="role" data-id="${u.id}" data-r="admin">Jadikan Admin</button>` : '') : `<span class="pill" style="background:rgba(255,176,46,.14);color:var(--am)">${u.role === 'owner' ? 'Owner' : 'Admin'}</span>`)).join('') || (q ? '<p class="empty">Tidak ketemu.</p>' : '')}</div>
        </section>
        <section class="card"><div class="ch"><b>Admin Sekarang</b></div><div class="cb" style="padding-top:2px;padding-bottom:2px">
          ${arr(admins).map((u) => row(u, u.role === 'owner' ? '<span class="pill" style="background:rgba(255,176,46,.14);color:var(--am)">Owner</span>' : (isOwner() ? `<button class="btn s r" data-act="role" data-id="${u.id}" data-r="user">Cabut</button>` : '<span class="pill" style="background:rgba(255,64,64,.14);color:#ff6b6b">Admin</span>'))).join('')}
        </div></section>
        <p class="note">Cuma Owner yang bisa nambah atau mencabut admin. Admin bisa kelola order, item, event, staff, dan setelan.</p>`;
      $('usForm').onsubmit = (e) => { e.preventDefault(); draw($('usQ').value.trim()); };
    };
    box.onclick = async (e) => {
      const b = e.target.closest('[data-act="role"]'); if (!b) return;
      const up = b.dataset.r === 'admin';
      if (!(await confirmBox(up ? 'Jadikan admin?' : 'Cabut admin?', up ? 'User ini bisa buka Panel Admin.' : 'User ini tidak bisa buka Panel Admin lagi.', up ? 'Jadikan' : 'Cabut'))) return;
      await busy(b, async () => { await API.setRole(b.dataset.id, b.dataset.r); toast('Role diperbarui'); draw($('usQ')?.value.trim()); });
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
        <section class="card pad" style="display:flex;flex-direction:column;gap:10px">
          <b style="font:700 16px Sora,sans-serif">Paket Top Up</b>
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
        <button class="btn big" data-act="saveSet">Simpan Setelan</button>
        <p class="note">Perubahan ID coin, lock, dan item profil dipakai script Lua paling lambat 10 detik kemudian.</p>`;
    };
    const readInputs = () => {
      box.querySelectorAll('[data-pk]').forEach((el) => (pk[+el.dataset.pk][el.dataset.k] = Number(el.value)));
      box.querySelectorAll('[data-lk]').forEach((el) => (locks[+el.dataset.lk][el.dataset.k] = el.dataset.k === 'name' ? el.value : Number(el.value)));
      set.coin_item_id = Number($('sCoin').value) || 0; set.wa_number = $('sWa').value.trim();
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
      if (a === 'saveSet') {
        readInputs();
        await busy(b, async () => {
          await API.saveSettings({ coin_item_id: set.coin_item_id, wa_number: set.wa_number, qris_url: state.url,
            packages: pk.filter((p) => p.coin > 0).sort((x, y) => x.coin - y.coin), locks: locks.filter((l) => l.name && l.id), profile_items: items });
          S.settings = null; toast('Setelan disimpan'); admSettings(box);
        });
      }
    };
  }

  // ---------------------------------------------------------------- actions
  const actions = {
    openDrawer: () => $('drawer').classList.add('show'),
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
