# Panduan Pasang Web GTRY

Isi folder:

| File | Buat apa |
|---|---|
| `index.html`, `app.js`, `api.js`, `config.js`, `vercel.json` + semua gambar (.jpg/.png) | Webnya. Semua ditaruh di satu tempat, tanpa folder |
| `supabase.sql` | Database. Dijalankan sekali di Supabase |
| `GTRY_Web.lua` | Script game. Dipasang di panel GTPS Hosting |

Kalau `config.js` masih kosong, web jalan di **mode demo** (ada tulisan kuning di atas). Semua tombol bisa dicoba tapi datanya nggak tersimpan.

---

## 1. Bikin project Supabase

1. Buka **supabase.com**, login, lalu **New project**.
2. Isi nama (misalnya `gtry`), buat password database (simpan baik-baik), pilih region **Southeast Asia (Singapore)**.
3. Tunggu sampai project siap (1–2 menit).

## 2. Pasang database

1. Di menu kiri buka **SQL Editor**, lalu **New query**.
2. Buka file `supabase.sql`, salin **semua** isinya, tempel, lalu tekan **Run**.
3. Harus muncul "Success". Ini sekaligus bikin tabel, keamanan (RLS), tempat foto (`gtry`), data staff, dan event Bansos.

File ini aman dijalankan ulang kalau nanti ada update.

## 3. Ambil kunci-kunci

**a. Buat web (`config.js`)**
Buka **Project Settings → API**. Salin:
- **Project URL** → taruh di `SUPABASE_URL`
- **anon public** key → taruh di `SUPABASE_ANON_KEY`

> ⚠️ Jangan pernah pakai key **service_role** di web atau Lua. Key itu bisa ngapain aja ke database kamu.

**b. Buat Lua (`GAME_SECRET`)**
Di SQL Editor jalankan:
```sql
select game_secret from private.config;
```
Salin hasilnya ke baris `GAME_SECRET` di `GTRY_Web.lua`. Kunci ini cuma buat script game, **jangan dibagi ke siapa pun**. Kalau bocor, ganti dengan:
```sql
update private.config set game_secret = encode(gen_random_bytes(24), 'hex');
```
lalu update lagi di Lua.

## 4. Hosting web (GitHub + Vercel)

**a. Taruh di GitHub**
1. Bikin repo baru di GitHub, misalnya `gtry-web`.
2. Upload isi folder web ke repo: semua file web (`index.html`, `app.js`, `api.js`, `config.js`, `vercel.json`, `.gitignore`, dan semua gambar). Pencet **Add file → Upload files**, pilih semuanya sekaligus, lalu Commit. Nggak perlu bikin folder.
3. **Jangan upload `GTRY_Web.lua` yang sudah diisi GAME_SECRET** kalau repo kamu publik. `.gitignore` udah aku siapin biar file itu nggak ikut ke-push kalau kamu pakai git dari komputer.

**b. Sambungkan ke Vercel**
1. Buka **vercel.com**, lalu **Add New → Project**, pilih repo `gtry-web`, terus **Import**.
2. **Framework Preset: Other**. Build Command dan Output Directory **dikosongkan** (web ini nggak perlu build).
3. Pencet **Deploy**. Kamu dapat alamat kayak `https://gtry-web.vercel.app`.
4. Tiap kali kamu ubah file di GitHub (misalnya isi `config.js`), Vercel otomatis update webnya dalam beberapa detik.

> `SUPABASE_ANON_KEY` memang boleh kelihatan publik, aman ditaruh di repo. Yang **nggak boleh** masuk repo: key `service_role` dan `GAME_SECRET`.

> Jangan buka `index.html` langsung dari file manager (`file://...`). Login Discord nggak jalan kalau begitu. Selalu buka lewat alamat Vercel.

## 5. Atur login di Supabase

Buka **Authentication → URL Configuration**:
- **Site URL**: alamat Vercel kamu, misalnya `https://gtry-web.vercel.app`
- **Redirect URLs**: tambahkan `https://gtry-web.vercel.app/**`
- Kalau pakai domain sendiri di Vercel, tambahkan juga domain itu.

Buka **Authentication → Sign In / Providers → Email**:
- **Confirm email** nyala = pemain harus klik link di email dulu sebelum bisa login (lebih aman).
- Buat tes awal boleh dimatikan dulu biar cepat.

## 6. Login dan sambung Discord (opsional tapi keren)

1. Buka **discord.com/developers/applications**, lalu **New Application**, kasih nama `GTRY`.
2. Buka **OAuth2**. Salin **Client ID**, terus **Reset Secret** buat dapat **Client Secret**.
3. Di **Redirects** tambahkan:
   `https://ISI-PROJECT-KAMU.supabase.co/auth/v1/callback`
   (alamat persisnya kelihatan di Supabase, langkah berikut)
4. Di Supabase buka **Authentication → Sign In / Providers → Discord**, nyalakan, lalu tempel Client ID dan Secret, terus Save.
5. Supaya tombol **Hubungkan Discord** di profil jalan, buka **Authentication → Sign In / Providers** (bagian pengaturan umum) dan nyalakan **Allow manual linking**.

Pemain nggak pernah ngetik password Discord di web kamu. Mereka cuma pencet Authorize di halaman resmi Discord.

## 7. Jadikan akunmu Owner (admin pertama)

1. Buka web kamu, terus **Daftar** pakai email kamu (atau Masuk dengan Discord).
2. Di Supabase **SQL Editor** jalankan (ganti emailnya):
```sql
update public.profiles set role = 'owner'
where id = (select id from auth.users where email = 'emailkamu@gmail.com');
```
3. Refresh web. Menu **Panel Admin** sekarang muncul di menu samping dan di profil.

Admin lain **nggak perlu SQL**. Owner tinggal buka **Panel Admin → tab Admin**, cari user, terus pencet **Jadikan Admin**.

Kalau daftarnya pakai Discord dan nggak ada email, pakai username:
```sql
update public.profiles set role = 'owner' where username = 'namakamu';
```

## 8. Pasang script Lua

1. Buka `GTRY_Web.lua`, isi 3 baris paling atas:
   - `SUPABASE_URL` = Project URL (sama kayak di config.js)
   - `SUPABASE_ANON` = anon public key
   - `GAME_SECRET` = hasil langkah 3b
2. Atur `STAFF_ROLE` sesuai angka role staff di server kamu (dipakai buat `/websync` dan `/webitems`).
3. Upload ke panel GTPS Hosting kayak script lain, lalu aktifkan.
4. Di log server harus muncul: `[GTRY_Web] aktif. Web: https://...`

## 9. Setelan awal di Panel Admin

Buka **Panel Admin → Setelan**:
1. **ID item coin GTRY**: isi ID item coin kamu. Tanpa ini coin nggak bisa dikirim.
2. **Nomor WhatsApp**: udah diisi `085126547496`, ganti kalau perlu.
3. **QRIS**: default pakai `qris.jpg` (QRIS GTRY ID kamu). Bisa diganti lewat tombol Ganti QRIS.
4. **Paket Top Up**: isi harga tiap paket (awalnya Rp 0).
5. **Lock untuk Top Rich**: cek ID WL/DL/BGL sesuai server, tambah lock custom kalau ada.
6. **Item yang tampil di profil**: masukkan ID item yang mau kelihatan di inventory pemain (misalnya ID coin).
7. Pencet **Simpan Setelan**.

Terus masuk ke game pakai akun staff dan ketik **`/webitems`** sekali. Ini ngirim semua nama item ke web, biar di tab Item tinggal ketik ID terus pencet Cek, dan nama plus gambar langsung muncul.

## 10. Tes dari awal sampai akhir

1. Daftar akun pemain baru di web (pakai email lain).
2. **Akun → Sambungkan ke Game → Buat Kode**, lalu di game ketik `/cont KODE`.
   → Di game muncul "Akun berhasil tersambung", dan web otomatis pindah ke profil.
3. Profil sekarang nunjukin coin, level, lock, dan inventory.
4. **Top Up**: pilih paket, Bayar, QRIS muncul, terus tombol WhatsApp.
5. Pakai akun Owner: **Panel Admin → Order → Setujui**.
   → Maksimal 10 detik kemudian coin masuk di game dan status order jadi Selesai.
6. **Admin → Item**: tambah item, terus beli dari akun pemain (pemain harus online dan punya coin cukup).
7. **Top Rich** terisi setelah pemain login ke game.

## Kalau ada masalah

| Gejala | Penyebab | Solusi |
|---|---|---|
| Log Lua: `bad_secret` | GAME_SECRET salah | Salin ulang dari langkah 3b |
| Log Lua: `404` / `Could not find the function` | SQL belum dijalankan | Ulangi langkah 2 |
| Log Lua: `401` | anon key salah | Salin ulang dari Project Settings → API |
| Web: "Email not confirmed" | Confirm email nyala | Klik link di email, atau matikan sementara (langkah 5) |
| Discord: "redirect_uri mismatch" | Redirect di Discord salah | Samakan dengan alamat callback Supabase (langkah 6) |
| "Manual linking is disabled" | Belum dinyalakan | Langkah 6 nomor 5 |
| Coin nggak masuk, status "Disetujui, tunggu online" | Pemain offline atau ID coin kosong | Pemain login; isi ID coin di Setelan |
| Status "Sedang dikirim" lama | Script mati di tengah proses | Cek di game; kalau sudah masuk pencet "Tandai selesai" |
| Gambar item nggak muncul | Item nggak ada di Growtopia Wiki | Upload manual lewat "Ganti gambar" |
| Nama GrowID di web beda | `getCleanName()` ngambil nama tampilan | Kabari aku, nanti diganti fungsi lain |

## Catatan keamanan

- Pemain nggak bisa ubah role, coin, atau GrowID sendiri. Semua dikunci di database.
- Script Lua cuma bisa jalan kalau bawa `GAME_SECRET`.
- Order coin dikunci sebelum dikirim, jadi nggak akan kekirim dobel walaupun internet putus.
- Harga paket diambil dari database, bukan dari browser, jadi nggak bisa diakali.
