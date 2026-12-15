# Panduan Deploy Gratis 100% ke `https://sace.cloud` (Cloudflare Workers + Durable Objects)

Panduan singkat ini menaikkan **Sacé — Safe Café Camera** ke domain **`https://sace.cloud`** dengan biaya **Rp0/bulan (tanpa kartu kredit)**, **SSL HTTPS resmi gratis**, **0ms cold start**, dan kapasitas gratis yang nyaman untuk **100 hingga ~3.000 pengguna harian**.

---

## Langkah 1 — Hubungkan Domain `sace.cloud` ke Cloudflare (Gratis)
1. Buat akun gratis di https://dash.cloudflare.com (hanya email & password, **tidak perlu kartu kredit**).
2. Klik **Add a domain** → ketik `sace.cloud` → pilih paket **Free ($0)**.
3. Cloudflare akan menampilkan **2 alamat Nameserver** (contoh: `ada.ns.cloudflare.com` & `bob.ns.cloudflare.com`).
4. Masuk ke dashboard **IDWebhost** → menu **Domain** → klik `sace.cloud` → **Nameservers** → ubah ke 2 Nameserver dari Cloudflare → **Simpan**.
5. Tunggu 5–30 menit hingga status `sace.cloud` di Cloudflare berubah menjadi **Active** (SSL HTTPS otomatis aktif).

---

## Langkah 2 — Deploy Aplikasi ke Cloudflare (1 Perintah)
Buka terminal di folder `d:\sace`, lalu login sekali ke akun Cloudflare Anda:
```powershell
npx wrangler login
```
*(Browser akan terbuka — klik **Allow** untuk mengizinkan Wrangler.)*

Lalu build dan deploy ke Cloudflare Edge:
```powershell
npm run cf:deploy
```
Dalam beberapa detik aplikasi Anda sudah live di `https://sace.<subdomain-anda>.workers.dev`!

---

## Langkah 3 — Pasang Custom Domain `https://sace.cloud`
1. Buka **Cloudflare Dashboard** → **Compute (Workers)** → **Workers & Pages** → klik worker **`sace`**.
2. Buka tab **Settings** → bagian **Domains & Routes** → klik **+ Add** → pilih **Custom domain**.
3. Masukkan **`sace.cloud`** → klik **Add domain**.
4. *(Opsional)* Ulangi untuk **`www.sace.cloud`**.
5. Cloudflare otomatis membuat DNS record dan menerbitkan **sertifikat SSL HTTPS resmi gratis** dalam 1–2 menit!

---

## Langkah 4 — Daftarkan ke Google Search Console (Agar Cepat Naik di Google)
1. Buka https://search.google.com/search-console → tambah properti **`sace.cloud`**.
2. Verifikasi DNS (Cloudflare mendukung verifikasi otomatis 1 klik).
3. Masuk ke menu **Sitemaps** → masukkan `https://sace.cloud/sitemap.xml` → klik **Submit**.

---

## Update Aplikasi di Masa Depan
Setiap kali Anda mengubah kode frontend atau worker di `d:\sace`, cukup jalankan satu perintah ini:
```powershell
npm run cf:deploy
```
