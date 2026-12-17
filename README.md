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
