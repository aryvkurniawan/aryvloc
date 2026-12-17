# aryv.loc.cc — Hello World! 3D

Halaman “Hello World!” 3D untuk domain **aryv.loc.cc**, dibuat dengan **SvelteKit + Threlte + Three.js**.

Teks 3D dibuat dari geometri `Text3DGeometry` (font typeface lokal di `static/fonts/`), dengan grid lantai, ring orbit, sparkles, animasi putar pelan, dan kontrol orbit (drag untuk memutar, scroll/pinch untuk zoom).

## Menjalankan

```bash
npm install
npm run dev
```

## Build

```bash
npm run check
npm run build
```

Hasil statis ada di folder `build/`. Folder itu yang perlu diarahkan sebagai web root untuk domain `aryv.loc.cc`.

## Preview production

```bash
npm run preview -- --host 127.0.0.1 --port 4173
```

Lalu buka `http://127.0.0.1:4173`.

## Catatan

- Tema gelap permanen dengan teks 3D lime.
- Komponen UI memakai pola shadcn-svelte di atas Bits UI (`src/lib/components/ui/`).
- Font 3D disimpan lokal di `static/fonts/helvetiker_regular.typeface.json` supaya tidak bergantung CDN saat memuat geometri teks.

## Dashboard `/app` (butuh D1 + Access)

Halaman depan tetap halaman statis biasa. `/app` adalah dashboard pribadi
(SvelteKit di Cloudflare Pages/Workers): Notes sebagai tool pertama —
paste link langsung diambil judul/deskripsinya lalu diringkas Workers AI,
teks biasa tersimpan sebagai catatan. Tool lain nanti ditambah sebagai
route baru di bawah `src/routes/app/`.

Sebelum branch ini digabung ke `main` dan deploy publik, siapkan di
dashboard Cloudflare akun sendiri:

1. **Buat D1**: Workers & Pages → D1 → buat database `aryvloc-db`, lalu
   salin *database_id*-nya ke `wrangler.toml` (ganti `GANTI_DENGAN_ID_D1_ANDA`).
2. **Jalankan migrasi**: `npx wrangler d1 migrations apply aryvloc-db --remote`
   (setelah `wrangler login`), atau tempel isi
   `migrations/0001_create_items.sql` di D1 Console.
3. **Deploy**: hubungkan project Pages yang sudah ada ke repo ini.
   Build command `npm run build`, output `.svelte-kit/cloudflare`
   (diatur adapter-cloudflare). Binding `DB` dan `AI` dibaca dari
   `wrangler.toml`.
4. **Kunci akses — wajib sebelum publik**: Zero Trust → Access →
   Applications, buat aplikasi untuk domain `aryv.loc.cc` path `/app*`
   dan satu lagi path `/api/notes*`, policy *Allow* hanya email pemilik.
   Tanpa ini siapa pun bisa membaca/menulis notes.
