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
      async gachaChests() { const r = await sb.from('gacha_chests').select('*').order('sort').order('id'); fail(r.error); return r.data; },
      async gachaItems() { const r = await sb.from('gacha_items').select('*').order('id'); fail(r.error); return r.data; },
      async gachaPull(chest, count) { const r = await sb.rpc('gacha_pull', { p_chest: chest, p_count: count }); fail(r.error); return r.data; },
      async myGacha() {
        const r = await sb.from('gacha_pulls').select('*').eq('user_id', await uid()).order('id', { ascending: false }).limit(20); fail(r.error); return r.data;
      },
      async gachaFeed() { const r = await sb.from('gacha_feed').select('*'); return r.error ? [] : r.data; },
      async adminGacha() { const r = await sb.from('gacha_pulls').select('*').order('id', { ascending: false }).limit(40); fail(r.error); return r.data; },
      async setGacha(id, status) { fail((await sb.rpc('admin_set_gacha', { p_id: id, p_status: status })).error); },
      async serverStatus() { const r = await sb.from('server_status').select('*').maybeSingle(); return r.error ? null : r.data; },
      async staff() { const r = await sb.from('staff').select('*').order('sort').order('id'); fail(r.error); return r.data; },
      async events() { const r = await sb.from('events').select('*').order('sort').order('id', { ascending: false }); fail(r.error); return r.data; },
      // role & profil publik
      async publicProfiles(ids) {
        ids = [...new Set(ids.filter(Boolean))]; if (!ids.length) return [];
        const r = await sb.from('public_profiles').select('*').in('id', ids); fail(r.error); return r.data;
      },
      async roles() { const r = await sb.from('roles').select('*').order('sort').order('id'); return r.error ? [] : r.data; },
      async setBadge(user, role) { fail((await sb.rpc('admin_set_badge', { p_user: user, p_role: role })).error); },
      async canModerate() { const r = await sb.rpc('can_moderate'); return !r.error && !!r.data; },
      // notifikasi
      async notifs() {
        const id = await uid(); if (!id) return [];
        const r = await sb.from('notifications').select('*').eq('user_id', id).order('id', { ascending: false }).limit(30); return r.error ? [] : r.data;
      },
      async notifReadAll() { await sb.rpc('notif_read_all'); },
      async onNotif(cb) {
        const id = await uid(); if (!id) return;
        if (this._nch) sb.removeChannel(this._nch);
        this._nch = sb.channel('notif-' + id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + id }, (p) => cb(p.new)).subscribe();
      },
      // market
      async market(o) {
        let q = sb.from('market_listings').select('*').eq('status', 'active').gt('stock', 0).order('id', { ascending: false }).limit(60);
        if (o && o.q) q = q.ilike('item_name', '%' + o.q.replace(/[%_]/g, '') + '%');
        if (o && o.cur) q = q.eq('currency_item_id', o.cur);
        const r = await q; fail(r.error); return r.data;
      },
      async listing(id) { const r = await sb.from('market_listings').select('*').eq('id', id).maybeSingle(); return r.error ? null : r.data; },
      async myListings() { const r = await sb.from('market_listings').select('*').eq('seller_id', await uid()).order('id', { ascending: false }).limit(40); fail(r.error); return r.data; },
      async myTrades() {
        const id = await uid();
        const r = await sb.from('market_trades').select('*').or('buyer_id.eq.' + id + ',seller_id.eq.' + id).order('id', { ascending: false }).limit(40); fail(r.error); return r.data;
      },
      async marketPhoto(file) { return this.upload(file, 'market/' + (await uid())); },
      async marketCreate(item, amount, price, cur, desc, image) { const r = await sb.rpc('market_create', { p_item: item, p_amount: amount, p_price: price, p_currency: cur, p_desc: desc || null, p_image: image || null }); fail(r.error); return r.data; },
      async marketCancel(id) { fail((await sb.rpc('market_cancel', { p_id: id })).error); },
      async marketBuy(id, qty) { const r = await sb.rpc('market_buy', { p_id: id, p_qty: qty }); fail(r.error); return r.data; },
      // chat
      async chat(room) { const r = await sb.from('chat_messages').select('*').eq('room', room).order('id', { ascending: false }).limit(60); fail(r.error); return r.data.reverse(); },
      async chatSend(room, body, listing) { const r = await sb.rpc('chat_send', { p_room: room, p_body: body, p_listing: listing || null }); fail(r.error); return r.data; },
      async chatDelete(id) { fail((await sb.rpc('chat_delete', { p_id: id })).error); },
      async chatMute(user, minutes, reason) { fail((await sb.rpc('chat_mute', { p_user: user, p_minutes: minutes, p_reason: reason || null })).error); },
      onChat(room, cb) {
        const ch = sb.channel('chat-' + room + '-' + Date.now()).on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages', filter: 'room=eq.' + room }, (p) => cb(p.new, p.eventType)).subscribe();
        return () => sb.removeChannel(ch);
      },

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
      async getWebhook() { const r = await sb.rpc('admin_get_webhook'); fail(r.error); return r.data; },
      async setWebhook(url, events) { fail((await sb.rpc('admin_set_webhook', { p_url: url, p_events: events })).error); },
      async testWebhook() { fail((await sb.rpc('admin_test_webhook')).error); },
      async members(q, offset) { const r = await sb.rpc('admin_members', { p_q: q || '', p_offset: offset || 0 }); fail(r.error); return r.data; },
      async memberUnlink(id) { fail((await sb.rpc('admin_unlink', { p_user: id })).error); },
      async memberPassword(id, pass) { fail((await sb.rpc('admin_set_password', { p_user: id, p_pass: pass })).error); },
      async memberDelete(id) { fail((await sb.rpc('admin_delete_user', { p_user: id })).error); },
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
        locks: [{ id: 8470, name: 'Pixel Gem Lock', count: 2 }, { id: 7188, name: 'Blue Gem Lock', count: 6 }, { id: 1796, name: 'Diamond Lock', count: 34 }, { id: 242, name: 'World Lock', count: 50 }],
        lock_value: 3450, inventory: [{ id: 1, name: 'Contoh Item', count: 1 }], online: true, updated_at: new Date().toISOString() },
      settings: { id: 1, coin_item_id: 0, wa_number: '085126547496', qris_url: null,
        packages: [{ coin: 10, price: 5000 }, { coin: 25, price: 12000 }, { coin: 50, price: 22000 }, { coin: 100, price: 40000 }, { coin: 250, price: 95000 }, { coin: 500, price: 180000 }], coin_price: 450, coin_min: 5, coin_max: 5000, bonus_every: 10, bonus_amount: 1,
        locks: [{ name: 'World Lock', id: 242, value: 1 }, { name: 'Diamond Lock', id: 1796, value: 100 }, { name: 'Blue Gem Lock', id: 7188, value: 10000 }],
        profile_items: [1], discord_invite: 'https://discord.gg/YxfdNkq35Z', discord_guild_id: '1574295486247075893',
        discord_desc: 'Gabung komunitas Discord GTRY! Ngobrol bareng pemain lain, pantau info server, ikut giveaway, dan buka ticket kalau butuh bantuan staff.',
        wa_group: 'https://chat.whatsapp.com/Bcy2quv9lCsFfz3tmWDrkh', wa_desc: 'Grup WhatsApp resmi GTRY buat info cepat: event baru, maintenance, giveaway, dan pengumuman penting langsung masuk ke HP kamu.',
        announcement: 'Selamat datang di web GTRY! Event Bansos lagi jalan, jangan lupa login.' },
      orders: [{ id: 1, code: 'GT-00001', user_id: 'demo', game_user_id: 77, growid: 'JAD', coins: 50, price: 22000, status: 'pending', created_at: new Date().toISOString() }],
      purchases: [],
      shop: [{ id: 1, name: 'Contoh Wings', description: 'Item contoh di mode demo.', price: 30, item_id: 1, image_url: null, stock: null, active: true, sort: 0 },
        { id: 2, name: 'Dragon Sword', description: 'Pedang naga edisi GTRY. Ada efek api pas dipukul.', price: 75, item_id: 2, image_url: null, stock: 12, active: true, sort: 1 },
        { id: 3, name: 'Golden Crown', description: 'Mahkota emas langka, cuma buat sultan.', price: 500, item_id: 3, image_url: null, stock: 3, active: true, sort: 2 }],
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
      rich: [{ growid: 'Contoh1', lock_value: 12400, online: true, updated_at: new Date().toISOString() }, { growid: 'Contoh2', lock_value: 8900, online: false, updated_at: new Date(Date.now() - 7200000).toISOString() }, { growid: 'Contoh3', lock_value: 5120, online: false, updated_at: new Date(Date.now() - 86400000 * 3).toISOString() }, { growid: 'JAD', lock_value: 3450, online: true, updated_at: new Date().toISOString() }, { growid: 'Contoh5', lock_value: 2980, online: false, updated_at: new Date(Date.now() - 1800000).toISOString() }],
      users: [
        { id: 'demo', username: 'JAD', email: 'jad@contoh.com', growid: 'JAD', role: 'owner', whatsapp: '085126547496', providers: 'email,discord', coins: 120, created_at: new Date(Date.now() - 864e6).toISOString(), last_sign_in_at: new Date().toISOString() },
        { id: 'u2', username: 'pemain', email: 'pemain@contoh.com', growid: 'PEMAIN', role: 'user', whatsapp: '081234567890', providers: 'email', coins: 45, created_at: new Date(Date.now() - 432e6).toISOString(), last_sign_in_at: new Date(Date.now() - 72e5).toISOString() },
        { id: 'u3', username: 'vanesa', email: 'vanesa@contoh.com', growid: 'VANESA', role: 'admin', whatsapp: null, providers: 'discord', coins: 300, created_at: new Date(Date.now() - 6e8).toISOString(), last_sign_in_at: new Date(Date.now() - 864e5).toISOString() },
        { id: 'u5', username: 'kaistream', email: 'kai@contoh.com', growid: 'KAI', role: 'streamer', whatsapp: null, providers: 'discord', coins: 10, created_at: new Date(Date.now() - 2e8).toISOString(), last_sign_in_at: new Date(Date.now() - 6e5).toISOString() },
        { id: 'u4', username: 'bocilgg', email: 'bocil@contoh.com', growid: null, role: 'user', whatsapp: null, providers: 'email', coins: null, created_at: new Date(Date.now() - 36e5).toISOString(), last_sign_in_at: null }],
      discord: null,
      gchest: [
        { id: 1, name: 'Peti Langka', description: 'Isi santai buat pemula', art: 'red', image_url: null, price_item_id: null, price: 5, active: true, sort: 1 },
        { id: 2, name: 'Peti Mitos', description: 'Koleksi pilihan para penjelajah', art: 'blue', image_url: null, price_item_id: null, price: 15, active: true, sort: 2 },
        { id: 3, name: 'Peti Rahasia', description: 'Isinya cuma buat yang beruntung', art: 'dark', image_url: null, price_item_id: 1796, price: 1, active: true, sort: 3 }
      ],
      gitem: [
        [1, 'Dirt', 2, 5, 'C', 50], [1, 'Rock', 10, 5, 'C', 40], [1, 'Sign', 20, 1, 'R', 20], [1, 'World Lock', 242, 1, 'E', 8], [1, 'Diamond Lock', 1796, 1, 'L', 2],
        [2, 'Lava', 4, 5, 'C', 50], [2, 'Glass Pane', 16, 3, 'R', 25], [2, 'World Lock', 242, 3, 'E', 10], [2, 'Diamond Lock', 1796, 1, 'L', 3], [2, 'Blue Gem Lock', 7188, 1, 'M', 0.5],
        [3, 'Diamond Lock', 1796, 1, 'R', 40], [3, 'Diamond Lock', 1796, 3, 'E', 15], [3, 'Blue Gem Lock', 7188, 1, 'L', 4], [3, 'Pixel Gem Lock', 8470, 1, 'M', 0.4]
      ].map((x, i) => ({ id: i + 1, chest_id: x[0], name: x[1], item_id: x[2], amount: x[3], rarity: x[4], weight: x[5], image_url: null })),
      gpull: [], gfeed: [{ growid: 'Contoh1', item_name: 'Blue Gem Lock', rarity: 'M', chest_name: 'Peti Mitos', created_at: new Date(Date.now() - 600000).toISOString() }]
    };
    const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
    D.roles = [{ id: 1, name: 'Super Dev', color: '#ff6b6b', game_role: 51, can_moderate: true, sort: 1 }, { id: 2, name: 'Moderator', color: '#4ade80', game_role: 40, can_moderate: true, sort: 2 },
      { id: 3, name: 'Designer', color: '#f472b6', game_role: null, can_moderate: false, sort: 3 }, { id: 4, name: 'VIP', color: '#f5c44e', game_role: null, can_moderate: false, sort: 4 }];
    D.users[0].game_role = 51; D.users[1].badge_role = 4; D.users[2].game_role = 40; D.users[3].badge_role = 3;
    D.fake = {};
    D.names = { 2: 'Dirt', 10: 'Rock', 1: 'Contoh Item', 9124: 'Shadow Wings', 5480: 'Rayman Fist', 1956: 'Dragon Hand', 7188: 'Blue Gem Lock' };
    D.lists = [
      { id: 501, seller_id: 'u2', seller_name: 'PEMAIN', item_id: 9124, item_name: 'Shadow Wings', amount: 1, stock: 1, price: 350, currency_item_id: 0, description: 'Wings sayap hitam, jarang ada.', status: 'active', created_at: ago(30) },
      { id: 502, seller_id: 'u3', seller_name: 'VANESA', item_id: 5480, item_name: 'Rayman Fist', amount: 3, stock: 3, price: 2, currency_item_id: 7188, description: null, status: 'active', created_at: ago(80) },
      { id: 503, seller_id: 'u5', seller_name: 'KAI', item_id: 1956, item_name: 'Dragon Hand', amount: 2, stock: 2, price: 1, currency_item_id: 8470, description: 'Nyembur api pas punch.', status: 'active', created_at: ago(140) },
      { id: 504, seller_id: 'u2', seller_name: 'PEMAIN', item_id: 2, item_name: 'Dirt', amount: 200, stock: 200, price: 1, currency_item_id: 0, description: 'Buat bangun world.', status: 'active', created_at: ago(300) }];
    D.trades = [];
    D.notifs = [{ id: 1, kind: 'ok', title: 'Selamat datang di GTRY!', body: 'Sambungkan akun game kamu biar bisa top up, gacha, dan jualan di Market.', link: '#/sambung', read: false, created_at: ago(60) }];
    D.chat = [
      { id: 1, room: 'global', user_id: null, body: 'VEN baru aja dapet Pixel Gem Lock dari Peti Rahasia!', created_at: ago(12) },
      { id: 2, room: 'global', user_id: 'u2', body: 'gg wp, ada yang mau tukeran wings?', created_at: ago(10) },
      { id: 3, room: 'global', user_id: 'u3', body: 'aku jual nih, cek ya', listing_id: 501, created_at: ago(9) },
      { id: 4, room: 'global', user_id: 'demo', body: 'jangan lupa event Bansos malam ini ya', created_at: ago(5) },
      { id: 5, room: 'trade', user_id: 'u5', body: 'jual Dragon Hand murah, cek market', listing_id: 503, created_at: ago(20) },
      { id: 6, room: 'event', user_id: 'demo', body: 'Event Bansos mulai jam 8 malam! Jangan lupa login ya.', created_at: ago(90) }];
    D.chatCb = {};
    D.settings.market_on = true; D.settings.market_tax = 0; D.settings.market_max_listings = 10; D.settings.chat_on = true; D.settings.chat_need_link = true;
    D.settings.chat_badwords = ['anjing', 'bangsat', 'goblok', 'tolol'];
    const notif = (kind, title, body, link) => { const n = { id: ++nextId, kind, title, body, link, read: false, created_at: new Date().toISOString() }; D.notifs.unshift(n); if (D.onN) D.onN(n); };
    const tables = { shop_items: D.shop, events: D.events, staff: D.staff, gacha_chests: D.gchest, gacha_items: D.gitem, roles: D.roles };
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
        const st = D.settings, pkg = st.packages.find(p => p.coin === coins && p.price > 0);
        let price;
        if (pkg) price = pkg.price;
        else if (st.coin_price > 0) {
          if (coins < Math.max(1, st.coin_min)) throw new Error('Minimal beli ' + st.coin_min + ' coin');
          if (st.coin_max > 0 && coins > st.coin_max) throw new Error('Maksimal beli ' + st.coin_max + ' coin sekali order');
          price = coins * st.coin_price;
        } else throw new Error('Paket tidak ditemukan');
        const bonus = st.bonus_every > 0 && st.bonus_amount > 0 ? Math.floor(coins / st.bonus_every) * st.bonus_amount : 0;
        const o = { id: ++nextId, code: 'GT-' + String(nextId).padStart(5, '0'), user_id: 'demo', game_user_id: 77, growid: D.profile.growid, coins, bonus, price, status: 'pending', created_at: new Date().toISOString() };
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
        D.purchases.unshift(b);
        setTimeout(() => { b.status = 'processing'; }, 2500);
        setTimeout(() => { if (D.stats.coins >= b.price) { D.stats.coins -= b.price; b.status = 'delivered'; } else { b.status = 'failed'; b.note = 'Coin kurang saat dikirim. Coin nggak dipotong.'; } }, 6500);
        return { ...b };
      },
      async topRich() { return D.rich; },
      async serverStatus() { return { online_players: 3, total_players: 5 }; },
      async gachaChests() { return D.gchest.slice().sort((x, y) => x.sort - y.sort); },
      async gachaItems() { return D.gitem.slice(); },
      async gachaPull(chest, count) {
        await wait(300);
        if (!D.profile.game_user_id) throw new Error('Sambungkan akun game dulu');
        const ch = D.gchest.find((c) => c.id === chest), items = D.gitem.filter((i) => i.chest_id === chest && i.weight > 0);
        if (!items.length) throw new Error('Peti ini belum ada isinya');
        const free = ['owner', 'streamer'].includes(D.profile.role), tot = items.reduce((s, i) => s + Number(i.weight), 0), out = [];
        for (let k = 0; k < count; k++) {
          let x = Math.random() * tot, it = items[items.length - 1];
          for (const i of items) { if ((x -= i.weight) <= 0) { it = i; break; } }
          const p = { id: ++nextId, user_id: 'demo', growid: D.profile.growid, chest_id: ch.id, chest_name: ch.name, item_id: it.item_id, item_name: it.name, amount: it.amount, rarity: it.rarity, image_url: it.image_url, price: free ? 0 : ch.price, free, status: D.profile.role === 'streamer' ? 'showcase' : 'pending', note: D.profile.role === 'streamer' ? 'Mode streamer, tidak dikirim ke game' : null, created_at: new Date().toISOString() };
          D.gpull.unshift(p); out.push(p);
          if ((it.rarity === 'L' || it.rarity === 'M') && p.status !== 'showcase') D.gfeed.unshift({ growid: p.growid, item_name: p.item_name, rarity: p.rarity, chest_name: p.chest_name, created_at: p.created_at });
        }
        return out;
      },
      async myGacha() { return D.gpull.slice(0, 20); },
      async gachaFeed() { return D.gfeed.slice(0, 20); },
      async adminGacha() { return D.gpull.slice(0, 40); },
      async setGacha(id, status) { await wait(); D.gpull.find((p) => p.id === id).status = status; },
      async staff() { return D.staff.slice().sort((a, b) => a.sort - b.sort); },
      async events() { return D.events; },
      async publicProfiles(ids) {
        return ids.map((id) => { const u = D.users.find((x) => x.id === id) || D.fake[id]; if (!u) return null;
          const br = D.roles.find((r) => r.id === u.badge_role), gr = D.roles.find((r) => r.game_role && r.game_role === u.game_role);
          return { id, username: u.username, avatar_url: u.avatar_url || null, growid: u.growid, web_role: u.role, badge_name: br?.name || null, badge_color: br?.color || null,
            game_role_name: gr?.name || u.game_role_name || null, game_role_color: gr?.color || '#9a9a9a', badge_sort: br?.sort, game_role_sort: gr?.sort, level: u.level || 1, online: true }; }).filter(Boolean);
      },
      async roles() { return D.roles.slice().sort((a, b) => a.sort - b.sort || a.id - b.id); },
      async setBadge(user, role) { await wait(); D.users.find((u) => u.id === user).badge_role = role; },
      async canModerate() { return ['owner', 'admin'].includes(D.profile.role); },
      async notifs() { return D.notifs.slice(0, 30); },
      async notifReadAll() { D.notifs.forEach((n) => (n.read = true)); },
      onNotif(cb) { D.onN = cb; },
      async market(o) {
        await wait(150);
        return D.lists.filter((l) => l.status === 'active' && l.stock > 0 && (!o?.q || l.item_name.toLowerCase().includes(o.q.toLowerCase())) && (!o?.cur || l.currency_item_id === o.cur)).sort((a, b) => b.id - a.id);
      },
      async listing(id) { return D.lists.find((l) => l.id === id) || null; },
      async myListings() { return D.lists.filter((l) => l.seller_id === 'demo').sort((a, b) => b.id - a.id); },
      async myTrades() { return D.trades.filter((t) => t.buyer_id === 'demo' || t.seller_id === 'demo').sort((a, b) => b.id - a.id); },
      async marketPhoto(file) { await wait(); return URL.createObjectURL(file); },
      async marketCreate(item, amount, price, cur, desc, image) {
        await wait();
        if (!D.profile.game_user_id) throw new Error('Sambungkan akun game kamu dulu (menu Akun)');
        if (![0, 7188, 8470].includes(cur)) throw new Error('Bayaran cuma bisa Coin, BGL, atau PGL');
        if (!(item > 0)) throw new Error('ID item nggak valid');
        if ([242, 1796, 7188, 8470].includes(item)) throw new Error('Lock nggak bisa dijual di market');
        if (!(amount >= 1 && amount <= 200)) throw new Error('Jumlah stok 1 sampai 200');
        if (!(price >= 1)) throw new Error('Harga nggak valid');
        const l = { id: ++nextId, seller_id: 'demo', seller_game_id: 77, seller_name: 'JAD', item_id: item, item_name: D.names[item] || 'Item #' + item, amount, stock: 0, price, currency_item_id: cur, description: desc || null, image_url: image || null, status: 'pending', created_at: new Date().toISOString() };
        D.lists.push(l);
        notif('wait', 'Item kamu sedang diproses', amount + ' ' + l.item_name + ' lagi nunggu dicek. Segera login ke game biar prosesnya lebih cepat ya!', '#/market?tab=saya');
        setTimeout(() => { l.status = 'processing'; }, 3000);
        setTimeout(() => { l.status = 'active'; l.stock = amount; notif('ok', 'Item berhasil masuk Market!', amount + ' ' + l.item_name + ' udah tampil di Market. Semoga cepat laku, terima kasih udah jualan di GTRY!', '#/market?tab=saya'); }, 7000);
        return l.id;
      },
      async marketCancel(id) {
        await wait(); const l = D.lists.find((x) => x.id === id);
        if (l.status === 'pending') { l.status = 'cancelled'; return; }
        if (l.status !== 'active') throw new Error('Jualan ini nggak bisa dibatalkan sekarang');
        l.status = 'cancel_pending'; notif('wait', 'Jualan dibatalkan', 'Sisa ' + l.stock + ' ' + l.item_name + ' bakal dibalikin ke inventory kamu saat kamu online.', '#/market?tab=saya');
        setTimeout(() => { l.status = 'cancelled'; l.stock = 0; notif('ok', 'Item dibalikin', l.item_name + ' udah balik ke inventory kamu.', '#/market?tab=saya'); }, 5000);
      },
      async marketBuy(id, qty) {
        await wait(); const l = D.lists.find((x) => x.id === id);
        if (!l || l.status !== 'active') throw new Error('Jualan ini udah nggak tersedia');
        if (l.seller_id === 'demo') throw new Error('Nggak bisa beli jualan sendiri');
        if (!(qty >= 1 && qty <= l.stock)) throw new Error('Stok sisa ' + l.stock);
        const tot = l.price * qty, bal = l.currency_item_id === 0 ? D.stats.coins : (D.stats.locks.find((x) => x.id === l.currency_item_id)?.count || 0);
        if (bal < tot) throw new Error('Saldo kamu kurang. Butuh ' + tot + ', kamu punya ' + bal);
        l.stock -= qty;
        const t = { id: ++nextId, listing_id: id, buyer_id: 'demo', buyer_name: 'JAD', seller_id: l.seller_id, seller_name: l.seller_name, item_id: l.item_id, item_name: l.item_name, qty, currency_item_id: l.currency_item_id, total: tot, tax: 0, payout: tot, status: 'pending', created_at: new Date().toISOString() };
        D.trades.push(t);
        notif('wait', 'Pembelian diproses', qty + ' ' + l.item_name + ' lagi diproses. Tetap online di game ya!', '#/market?tab=beli');
        setTimeout(() => { t.status = 'paid'; if (l.currency_item_id === 0) D.stats.coins -= tot; if (!l.stock) l.status = 'sold'; notif('ok', 'Item masuk!', qty + ' ' + l.item_name + ' udah masuk ke inventory kamu. Terima kasih!', '#/market?tab=beli'); }, 4000);
        return t.id;
      },
      async chat(room) { return D.chat.filter((m) => m.room === room).slice(-60); },
      async chatSend(room, body, listing) {
        await wait(120);
        if (room === 'event' && !['owner', 'admin'].includes(D.profile.role)) throw new Error('Room Event cuma buat staff');
        let txt = String(body || '').trim().replace(/\s+/g, ' ').slice(0, 300);
        if (!txt && !listing) throw new Error('Pesan kosong');
        D.settings.chat_badwords.forEach((w) => { txt = txt.replace(new RegExp(w, 'gi'), '*'.repeat(w.length)); });
        const m = { id: ++nextId, room, user_id: 'demo', body: txt || '🛒', listing_id: listing || null, deleted: false, created_at: new Date().toISOString() };
        D.chat.push(m); (D.chatCb[room] || []).forEach((cb) => cb(m, 'INSERT')); return m.id;
      },
      async chatDelete(id) { await wait(); const m = D.chat.find((x) => x.id === id); m.deleted = true; m.body = '-'; (D.chatCb[m.room] || []).forEach((cb) => cb(m, 'UPDATE')); },
      async chatMute() { await wait(); },
      onChat(room, cb) {
        (D.chatCb[room] = D.chatCb[room] || []).push(cb);
        const t = setInterval(() => {
          if (room !== 'global' || Math.random() > 0.35) return;
          const who = ['u2', 'u3', 'u5'][Math.floor(Math.random() * 3)], says = ['ada yang jual wings?', 'gg', 'bansos jam berapa beb', 'aku baru dapet PGL dari gacha', 'wkwk mantap'];
          const m = { id: ++nextId, room, user_id: who, body: says[Math.floor(Math.random() * says.length)], listing_id: null, deleted: false, created_at: new Date().toISOString() };
          D.chat.push(m); cb(m, 'INSERT');
        }, 6000);
        return () => { clearInterval(t); D.chatCb[room] = (D.chatCb[room] || []).filter((x) => x !== cb); };
      },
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
      async getWebhook() { await wait(); return { set: !!D.wh, hint: D.wh ? '…' + D.wh.slice(-6) : '', events: D.whEv || ['daftar', 'sambung', 'topup', 'beli', 'gacha'] }; },
      async setWebhook(url, events) {
        await wait();
        if (url && !/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(url)) throw new Error('Link webhook Discord nggak valid');
        if (url !== null) D.wh = url || null; D.whEv = events;
      },
      async testWebhook() { await wait(); if (!D.wh) throw new Error('Isi link webhook dulu'); },
      async members(q, offset) {
        await wait();
        const k = (q || '').toLowerCase();
        const all = D.users.filter(u => !k || [u.username, u.email, u.growid, u.whatsapp].join(' ').toLowerCase().includes(k));
        return all.slice(offset || 0, (offset || 0) + 20).map(u => ({ ...u, total: all.length }));
      },
      async memberUnlink(id) { await wait(); const u = D.users.find(x => x.id === id); u.growid = null; u.coins = null; },
      async memberPassword(id, pass) { await wait(); if (!pass || pass.length < 6) throw new Error('Password minimal 6 karakter'); },
      async memberDelete(id) { await wait(); D.users = D.users.filter(u => u.id !== id); },
      async saveSettings(p) { await wait(); Object.assign(D.settings, p); },
      async itemName(id) { return id == 1 ? 'Contoh Item' : null; }
    };
  }

  window.API = DEMO ? demoApi() : realApi();
})();
