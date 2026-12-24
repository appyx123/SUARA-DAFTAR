# SUARA-DAFTAR

Sistem pendaftaran layanan kesehatan primer (Puskesmas) berbasis suara (*voice-first*) dengan leksikon bahasa daerah (**Bugis & Makassar**) serta skrining tanda bahaya (*red flags*) yang inklusif bagi lansia dan penyandang disabilitas di Kota Makassar.

## Fitur Utama
- **Kiosk Pasien (`/kiosk`):** Persetujuan data (UU PDP), 5 profil aksesibilitas adaptif, pemindai QR kamera & barcode USB, input suara (Web Speech API) + mode demo teks, konfirmasi suara ya/tidak (termasuk kosakata Bugis), dan tombol darurat *Panggil Petugas*.
- **Dasbor Perawat (`/perawat`):** Layout 2-kolom dengan bilah KPI, antrean terurut prioritas (`SEGERA` → `Perlu Perhatian` → `Reguler`), sorotan kata kunci/dialek pada transkripsi, keputusan poli & panggilan pasien, 6 pesan standar, serta pratinjau payload **HL7-FHIR R4**.
- **Antrean Publik (`/antrean`):** Layar ruang tunggu berprinsip *privacy-first* (hanya inisial & kode antrean).
- **Leksikon (`/leksikon`):** Manajemen padanan kata Indonesia, Bugis, dan Makassar lengkap dengan status verifikasi & ekspor JSON.
- **Uji Skenario (`/uji`):** Evaluasi otomatis 16 skenario Lampiran 1, metrik sesi pilot, dan ekspor log CSV.
- **Sinkronisasi Multi-Layar:** Real-time antar-tab browser via `BroadcastChannel` + `localStorage`.

## Tech Stack
- **Next.js 15 (App Router)** + **TypeScript**
- **Tailwind CSS v4**
- **Zustand** (`BroadcastChannel` + `localStorage`)
- **Vitest** (automated unit testing untuk mesin triase berbasis aturan)

## Menjalankan Secara Lokal
```bash
npm install
npm test
npm run dev
```
Buka `http://localhost:3000`.
