// =====================================================================
//  GTRY Web - lapisan data (Supabase asli atau mode demo)
// =====================================================================
(function () {
  const C = window.GTRY_CONFIG || {};
  // rapikan URL/key yang sering salah tempel (spasi, tanpa https, ada /rest/v1 di belakang)
  C.SUPABASE_URL = String(C.SUPABASE_URL || '').trim().replace(/^["'\s]+|["'\s]+$/g, '')
    .replace(/\/(rest|auth)\/v1.*$/i, '').replace(/\/+$/, '');
  if (C.SUPABASE_URL && !/^https?:\/\//i.test(C.SUPABASE_URL)) C.SUPABASE_URL = 'https://' + C.SUPABASE_URL;
  C.SUPABASE_ANON_KEY = String(C.SUPABASE_ANON_KEY || '').trim().replace(/^["'\s]+|["'\s]+$/g, '');
  const DEMO = !C.SUPABASE_URL || !C.SUPABASE_ANON_KEY;

  function fail(error) {
    if (!error) return;
    const msg = (error.message || String(error)).replace(/^.*?exception:\s*/i, '');
    throw new Error(msg);
  }
  function ext(file) {
    const m = /\.([a-z0-9]+)$/i.exec(file.name || '');
    return m ? m[1].toLowerCase() : 'png';
  }

  // -------------------------------------------------------------------
  //  SUPABASE ASLI
  // -------------------------------------------------------------------
  function realApi() {
    const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const redirect = location.origin + location.pathname;
    const uid = async () => (await sb.auth.getSession()).data.session?.user?.id;

    return {
      demo: false,
      async session() { return (await sb.auth.getSession()).data.session; },
      onAuth(cb) { sb.auth.onAuthStateChange((e, s) => setTimeout(() => cb(s, e), 0)); },
      async signIn(email, password) { fail((await sb.auth.signInWithPassword({ email, password })).error); },
      async signUp(email, password, username) {
        const r = await sb.auth.signUp({ email, password, options: { data: { username }, emailRedirectTo: redirect } });
        fail(r.error);
        return !r.data.session; // true = perlu konfirmasi email
      },
      async signInDiscord() { fail((await sb.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: redirect } })).error); },
      async resetPassword(email) { fail((await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect })).error); },
      async updatePassword(password) { fail((await sb.auth.updateUser({ password })).error); },
      async signOut() { await sb.auth.signOut(); },
      async discordIdentity() {
        const u = (await sb.auth.getUser()).data.user;
        return (u?.identities || []).find(i => i.provider === 'discord') || null;
      },
      async linkDiscord() { fail((await sb.auth.linkIdentity({ provider: 'discord', options: { redirectTo: redirect + '#/profil' } })).error); },
      async unlinkDiscord() {
        const id = await this.discordIdentity();
        if (id) fail((await sb.auth.unlinkIdentity(id)).error);
      },
      async email() { return (await sb.auth.getUser()).data.user?.email || ''; },

      async me() {
        const r = await sb.from('profiles').select('*').eq('id', await uid()).maybeSingle(); fail(r.error); return r.data;
      },
      async myStats(gameUserId) {
        if (!gameUserId) return null;
        const r = await sb.from('player_stats').select('*').eq('game_user_id', gameUserId).maybeSingle(); fail(r.error); return r.data;
      },
      async settings() { const r = await sb.from('settings').select('*').eq('id', 1).single(); fail(r.error); return r.data; },
      async saveProfile(patch) { fail((await sb.from('profiles').update(patch).eq('id', await uid())).error); },
      async upload(file, folder) {
        const path = folder + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext(file);
        fail((await sb.storage.from('gtry').upload(path, file, { cacheControl: '3600', upsert: false })).error);
        return sb.storage.from('gtry').getPublicUrl(path).data.publicUrl;
      },
      async createLinkCode() { const r = await sb.rpc('create_link_code'); fail(r.error); return r.data; },
      async unlinkGame() { fail((await sb.rpc('unlink_game')).error); },
      async createOrder(coins) { const r = await sb.rpc('create_coin_order', { p_coins: coins }); fail(r.error); return r.data; },
      async myOrders() {
        const r = await sb.from('coin_orders').select('*').eq('user_id', await uid()).order('id', { ascending: false }).limit(10); fail(r.error); return r.data;
      },
      async myPurchases() {
        const r = await sb.from('purchases').select('*').eq('user_id', await uid()).order('id', { ascending: false }).limit(10); fail(r.error); return r.data;
      },
      async shopItems() { const r = await sb.from('shop_items').select('*').order('sort').order('id'); fail(r.error); return r.data; },
      async buyItem(id) { const r = await sb.rpc('buy_item', { p_item: id }); fail(r.error); return r.data; },
      async topRich() { const r = await sb.from('top_rich').select('*'); fail(r.error); return r.data; },
      async staff() { const r = await sb.from('staff').select('*').order('sort').order('id'); fail(r.error); return r.data; },
      async events() { const r = await sb.from('events').select('*').order('sort').order('id', { ascending: false }); fail(r.error); return r.data; },

      // admin
      async adminOrders(statuses) {
        const r = await sb.from('coin_orders').select('*').in('status', statuses).order('id', { ascending: false }).limit(50); fail(r.error); return r.data;
      },
      async adminPurchases() {
        const r = await sb.from('purchases').select('*').order('id', { ascending: false }).limit(30); fail(r.error); return r.data;
      },
      async setOrder(id, status) { fail((await sb.rpc('admin_set_order', { p_id: id, p_status: status })).error); },
      async setPurchase(id, status) { fail((await sb.rpc('admin_set_purchase', { p_id: id, p_status: status })).error); },
      async contacts(ids) {
        if (!ids.length) return [];
        const r = await sb.rpc('admin_user_contacts', { p_ids: ids }); fail(r.error); return r.data;
      },
      async save(table, row) {
        const r = row.id ? await sb.from(table).update(row).eq('id', row.id) : await sb.from(table).insert(row);
        fail(r.error);
      },
      async remove(table, id) { fail((await sb.from(table).delete().eq('id', id)).error); },
      async searchUsers(q) { const r = await sb.rpc('admin_search_users', { p_q: q || '' }); fail(r.error); return r.data; },
      async setRole(userId, role) { fail((await sb.rpc('admin_set_role', { p_user: userId, p_role: role })).error); },
      async saveSettings(patch) { fail((await sb.from('settings').update(patch).eq('id', 1)).error); },
      async itemName(id) {
        const r = await sb.from('item_names').select('name').eq('id', id).maybeSingle(); fail(r.error); return r.data?.name || null;
      }
    };
  }

  // -------------------------------------------------------------------
  //  MODE DEMO (tanpa Supabase, data contoh di memori)
  // -------------------------------------------------------------------
  function demoApi() {
    const wait = (ms = 250) => new Promise(r => setTimeout(r, ms));
    let session = null, nextId = 100;
    const D = {
      profile: { id: 'demo', username: 'JAD', avatar_url: null, whatsapp: '', role: 'owner', game_user_id: 77, growid: 'JAD', linked_at: new Date().toISOString(), created_at: new Date().toISOString() },
      stats: { game_user_id: 77, growid: 'JAD', role_level: 1, level: 52, gems: 125000, playtime: 309600, coins: 120,
        locks: [{ id: 7188, name: 'Blue Gem Lock', count: 0 }, { id: 1796, name: 'Diamond Lock', count: 34 }, { id: 242, name: 'World Lock', count: 50 }],
        lock_value: 3450, inventory: [{ id: 1, name: 'Contoh Item', count: 1 }], online: true, updated_at: new Date().toISOString() },
      settings: { id: 1, coin_item_id: 0, wa_number: '085126547496', qris_url: null,
        packages: [{ coin: 10, price: 5000 }, { coin: 25, price: 12000 }, { coin: 50, price: 22000 }, { coin: 100, price: 40000 }, { coin: 250, price: 95000 }, { coin: 500, price: 180000 }],
        locks: [{ name: 'World Lock', id: 242, value: 1 }, { name: 'Diamond Lock', id: 1796, value: 100 }, { name: 'Blue Gem Lock', id: 7188, value: 10000 }],
        profile_items: [1] },
      orders: [{ id: 1, code: 'GT-00001', user_id: 'demo', game_user_id: 77, growid: 'JAD', coins: 50, price: 22000, status: 'pending', created_at: new Date().toISOString() }],
      purchases: [],
      shop: [{ id: 1, name: 'Contoh Wings', description: 'Item contoh di mode demo.', price: 30, item_id: 1, image_url: null, stock: null, active: true, sort: 0 }],
      events: [{ id: 1, title: 'Bansos Time', description: 'Login dan klaim hadiah di game', image_url: 'bansos.jpg', show_home: true, sort: 1 }],
      staff: [
        ['Fiq', 'Owner', '#ffcf3f', 'Pendiri dan pemilik GTRY Private Server.', null, 'fiq'],
        ['Jad', 'Coder', '#c79bff', 'Ngoding di balik layar. Paling keren di antara semuanya.', 'Coolest', 'jad'],
        ['Vanesa', 'Community Manager', '#ff6b9d', 'Bikin komunitas tetap aktif, ramah, dan kompak.', null, 'vanesa'],
        ['Supz', 'Senior Staff', '#ff4d4d', 'Jaga server tetap tertib dan pemain tetap senang.', null, 'supz'],
        ['Venraa', 'Senior Staff', '#4cc9ff', 'Siap bantu pemain dan jaga ketertiban server.', null, 'venraa'],
        ['Vinz', 'Junior Staff', '#8f9bff', 'Bantu pemain baru dan staff senior.', null, 'vinz'],
        ['Queen', 'Junior Staff', '#ff9f5a', 'Selalu siap bantu pemain dan tim.', null, 'queen'],
        ['Pariboy', 'Junior Staff', '#4ade80', 'Sambut pemain dan bantu di mana pun dibutuhkan.', null, 'pariboy']
      ].map((s, i) => ({ id: i + 1, name: s[0], role: s[1], color: s[2], description: s[3], badge: s[4], image_url: 'staff-' + s[5] + '.jpg', sort: i + 1 })),
      rich: [{ growid: 'Contoh1', lock_value: 12400 }, { growid: 'Contoh2', lock_value: 8900 }, { growid: 'Contoh3', lock_value: 5120 }, { growid: 'JAD', lock_value: 3450 }, { growid: 'Contoh5', lock_value: 2980 }],
      users: [{ id: 'demo', username: 'JAD', email: 'jad@contoh.com', growid: 'JAD', role: 'owner' }, { id: 'u2', username: 'pemain', email: 'pemain@contoh.com', growid: 'PEMAIN', role: 'user' }],
      discord: null
    };
    const tables = { shop_items: D.shop, events: D.events, staff: D.staff };
    return {
      demo: true,
      async session() { return session; },
      onAuth() {},
      async signIn() { await wait(); session = { user: { id: 'demo' } }; },
      async signUp() { await wait(); session = { user: { id: 'demo' } }; return false; },
      async signInDiscord() { await wait(); session = { user: { id: 'demo' } }; },
      async resetPassword() { await wait(); },
      async updatePassword() { await wait(); },
      async signOut() { session = null; },
      async discordIdentity() { return D.discord; },
      async linkDiscord() { await wait(); D.discord = { provider: 'discord', identity_data: { full_name: 'jad.dev' } }; },
      async unlinkDiscord() { await wait(); D.discord = null; },
      async email() { return 'jad@contoh.com'; },
      async me() { await wait(80); return { ...D.profile }; },
      async myStats(id) { return id ? { ...D.stats } : null; },
      async settings() { return JSON.parse(JSON.stringify(D.settings)); },
      async saveProfile(p) { await wait(); Object.assign(D.profile, p); },
      async upload(file) { await wait(); return URL.createObjectURL(file); },
      async createLinkCode() { await wait(); return { code: 'K7X2Q9', expires_at: new Date(Date.now() + 300000).toISOString() }; },
      async unlinkGame() { await wait(); D.profile.game_user_id = null; D.profile.growid = null; },
      async createOrder(coins) {
        await wait();
        if (!D.profile.game_user_id) throw new Error('Sambungkan akun game dulu');
        const pkg = D.settings.packages.find(p => p.coin === coins);
        const o = { id: ++nextId, code: 'GT-' + String(nextId).padStart(5, '0'), user_id: 'demo', game_user_id: 77, growid: D.profile.growid, coins, price: pkg ? pkg.price : 0, status: 'pending', created_at: new Date().toISOString() };
        D.orders.unshift(o); return o;
      },
      async myOrders() { return D.orders.slice(0, 10); },
      async myPurchases() { return D.purchases.slice(0, 10); },
      async shopItems() { return D.shop.slice().sort((a, b) => a.sort - b.sort); },
      async buyItem(id) {
        await wait();
        if (!D.profile.game_user_id) throw new Error('Sambungkan akun game dulu');
        const it = D.shop.find(s => s.id === id);
        if (it.stock !== null && it.stock <= 0) throw new Error('Stok habis');
        if (it.stock !== null) it.stock--;
        const b = { id: ++nextId, user_id: 'demo', game_user_id: 77, growid: D.profile.growid, shop_item_id: id, item_id: it.item_id, item_name: it.name, price: it.price, status: 'pending', created_at: new Date().toISOString() };
        D.purchases.unshift(b); return b;
      },
      async topRich() { return D.rich; },
      async staff() { return D.staff.slice().sort((a, b) => a.sort - b.sort); },
      async events() { return D.events; },
      async adminOrders(st) { return D.orders.filter(o => st.includes(o.status)); },
      async adminPurchases() { return D.purchases; },
      async setOrder(id, status) { await wait(); D.orders.find(o => o.id === id).status = status; },
      async setPurchase(id, status) { await wait(); D.purchases.find(o => o.id === id).status = status; },
      async contacts() { return [{ id: 'demo', username: 'JAD', whatsapp: D.profile.whatsapp }]; },
      async save(t, row) {
        await wait();
        const list = tables[t];
        if (row.id) Object.assign(list.find(r => r.id === row.id), row);
        else list.push({ ...row, id: ++nextId });
      },
      async remove(t, id) { await wait(); const l = tables[t]; l.splice(l.findIndex(r => r.id === id), 1); },
      async searchUsers(q) { return D.users.filter(u => q ? (u.username + u.email + u.growid).toLowerCase().includes(q.toLowerCase()) : u.role !== 'user'); },
      async setRole(id, role) { await wait(); D.users.find(u => u.id === id).role = role; },
      async saveSettings(p) { await wait(); Object.assign(D.settings, p); },
      async itemName(id) { return id == 1 ? 'Contoh Item' : null; }
    };
  }

  window.API = DEMO ? demoApi() : realApi();
})();
