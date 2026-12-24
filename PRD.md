# Product Requirements Document (PRD) — SUARA-DAFTAR v2.0

> **Judul Proyek:** SUARA-DAFTAR — Sistem Pendaftaran Berbasis Suara dengan Leksikon Bahasa Daerah (Bugis & Makassar) serta Skrining Tanda Bahaya untuk Layanan Kesehatan Primer yang Inklusif
> **Basis Referensi:** [ESAI SUARA DAFTAR (1).docx](file:///home/muhammadrafli/Documents/PROJECT/CODING/SUARA-DAFTAR/ESAI%20SUARA%20DAFTAR%20(1).docx) & Prototipe v1 [suara-daftar-app (3).html](file:///home/muhammadrafli/Documents/PROJECT/CODING/SUARA-DAFTAR/suara-daftar-app%20(3).html)
> **Status:** Draft v2.0 (Siap Review & Konfirmasi Tech Stack)

---

## 1. Latar Belakang & Tujuan Redesign

Prototipe v1 (`suara-daftar-app (3).html`) berhasil membuktikan logika dasar pencocokan leksikon dan alur pendaftaran dalam satu file HTML. Namun, untuk kebutuhan **presentasi/kompetisi, uji keterpakaian (*usability testing*), maupun pilot di 1–2 puskesmas Kota Makassar**, bentuk *single-file HTML* memiliki beberapa keterbatasan:
1. **Tampilan terkungkung di frame ponsel (440px)**, belum mencerminkan kondisi nyata loket puskesmas (tablet kiosk pasien, layar desktop perawat 2-kolom seperti Gambar 2 esai, dan layar TV antrean ruang tunggu).
2. **Tidak ada sinkronisasi antar-layar** — semua tab berjalan di satu layar sehingga sulit didemokan secara *real-time* antara pasien dan perawat di dua perangkat berbeda.
3. **Kode monolitik & sulit dipelihara** — UI, leksikon, mesin triase, dan penyimpanan menyatu tanpa *type safety*, tanpa *automated unit test*, dan sulit diintegrasikan ke backend/HL7-FHIR di masa depan.

### Tujuan Redesign v2.0
Menyusun ulang SUARA-DAFTAR menjadi aplikasi web modern yang **modular, aksesibel (WCAG AA/AAA), *multi-view* (*real-time sync*), mudah diuji secara otomatis, dan siap dikembangkan ke tahap pilot puskesmas** tanpa melanggar prinsip inti esai (transparan berbasis aturan, *human-in-the-loop*, *fail-safe*, dan sadar privasi UU PDP).

---

## 2. Prinsip Rancangan & Batasan Klinis/Hukum

> [!IMPORTANT]
> **Bukan Alat Diagnosis:** SUARA-DAFTAR hanya berfungsi sebagai alat bantu pendaftaran dan penyaringan awal (*triage support*). Keputusan akhir poli dan prioritas **sepenuhnya berada di tangan perawat/tenaga kesehatan**.

1. **Tanpa Layar Rumit (*Voice-First*):** Pasien cukup memindai kartu berobat lalu bercerita.
2. **Ramah Bahasa Daerah:** Memahami tuturan sehari-hari, termasuk pelepasan partikel logat (`-ka`, `-ki`, `-mi`, `-ji`, `-mo`, `-ko`, `-pa`) serta leksikon bahasa Bugis dan Makassar.
3. **Manusia Tetap Memutuskan (*Human-in-the-Loop*):** Sistem menampilkan kutipan ucapan asli, kata kunci terdeteksi, dan tingkat keyakinan agar perawat dapat menyetujui, mengubah poli, atau menaikkan prioritas.
4. **Gagal dengan Aman (*Fail-Safe*):** Tidak pernah menolak pasien. Jika kartu gagal terbaca 2x atau keluhan gagal dipahami 2–3x, pasien otomatis dialihkan ke perawat/Poli Umum. Tombol **Panggil Petugas** selalu tersedia di setiap layar pasien.
5. **Kepatuhan Regulasi:**
   - **UU No. 8 Tahun 2016** tentang Penyandang Disabilitas (aksesibilitas informasi & layanan).
   - **UU No. 27 Tahun 2022** tentang Pelindungan Data Pribadi (persetujuan eksplisit, transparansi pemrosesan suara berbasis server browser, tanpa penyimpanan rekaman audio mentah, layar publik hanya menampilkan inisial & kode).

---

## 3. Arsitektur Multi-Layar & Alur Kerja

Aplikasi dibagi menjadi **5 modul/rute utama** yang dapat dibuka terpisah di perangkat berbeda (atau berpindah lewat bilah navigasi saat mode demo):

| Rute / Modul | Perangkat Target | Pengguna | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `/kiosk` | Tablet / Layar Sentuh Loket | Pasien (Lansia, Disabilitas, Umum) | Scan QR/Barcode → Input Suara → Konfirmasi → Tiket Antrean |
| `/perawat` | Desktop / Laptop Triase | Perawat / Petugas Loket | Dasbor 2-kolom (KPI, antrean prioritas, detail highlight leksikon, verifikasi, alarm IGD, pesan standar) |
| `/antrean` | TV / Monitor Ruang Tunggu | Publik | Daftar antrean menunggu & dipanggil (hanya inisial + kode + poli, tanpa keluhan) + panggilan suara |
| `/leksikon` | Desktop / Tablet | Tim Peneliti / Penutur Asli / Nakes | Kelola leksikon Indonesia, Bugis, Makassar + status verifikasi & sumber |
| `/uji` | Desktop | Tim Pengembang / Evaluator | Jalankan 16+ skenario uji otomatis, lihat metrik akurasi/recall, ekspor log CSV/JSON |

### Diagram Alur Pendaftaran (6 Langkah + Jalur Pengaman)

```mermaid
flowchart TD
    A["0. Persetujuan UU PDP & Pilih Profil Aksesibilitas"] --> B["1. Pindai Kartu QR / Barcode USB"]
    B -->|Gagal 2x| H["Tombol Panggil Petugas -> Tiket Prioritas Perlu Perhatian"]
    B -->|Kartu Terbaca| C["2. Sistem Menyapa & Meminta Keluhan (Suara/Teks)"]
    C --> D["3. Pasien Bercerita (Web Speech API / Mode Demo Teks)"]
    D --> E["4. Normalisasi Teks + Pelepasan Partikel + Pencocokan Leksikon (ID/Bugis/Makassar)"]
    E --> F{"5. Evaluasi Aturan Skrining"}
    F -->|"Tanda Bahaya (Red Flag)"| G["BYPASS Konfirmasi: Prioritas SEGERA (IGD) + Alarm Dasbor Perawat"]
    F -->|"Tidak Dikenali"| I{"Percobaan < 3?"}
    I -->|Ya| C
    I -->|Tidak| J["Fail-Safe: Poli Umum (Verifikasi Perawat)"]
    F -->|"Gejala Terdeteksi (Non-Darurat)"| K["Konfirmasi Ulang: 'Saya dengar..., apakah benar?' (Ya/Tidak)"]
    K -->|"Ya / Iye / Iyo"| L["6. Tiket Terbit (Inisial + Kode) -> Dasbor Perawat"]
    K -->|"Tidak / De' / Tania"| I
    G --> L
    J --> L
    H --> L
    L --> M["Perawat Verifikasi / Ubah Poli / Naikkan Prioritas / Panggil Pasien"]
```

---

## 4. Spesifikasi Fungsional Detail

### FR-01: Onboarding, Persetujuan Data (UU PDP), & Status Sistem
- **Splash & Consent Screen:** Dua persetujuan wajib sebelum memulai sesi pasien:
  1. Persetujuan pemrosesan suara keluhan menjadi teks (dengan transparansi bahwa Web Speech API peramban mengirim audio ke layanan pengenalan suara penyedia browser dan membutuhkan koneksi internet; aplikasi sendiri tidak menyimpan rekaman audio).
  2. Pemahaman bahwa sistem membantu pendaftaran dan peringatan dini, bukan alat diagnosis medis.
- **Top Status Bar (Mode Demo & Perawat):** Menampilkan status koneksi internet, status Web Speech API/mikrofon, nama perawat bertugas (opsional/simulasi), serta tombol cepat **Demo Switcher** untuk berpindah antar-layar.

### FR-02: Profil Aksesibilitas Adaptif (5 Profil)
Pilihan profil mengubah perilaku UI dan audio secara instan dan persisten:

| Profil | Ukuran Teks | Kecepatan TTS | Audio Balasan (TTS) | Auto-Start Mikrofon | Kontras & Tombol |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Lansia** | Besar (`1.15x–1.25x`) | Lambat (`0.75x`) | Aktif | Manual (tombol ekstra besar) | Kontras tinggi (Navy/Putih) |
| **Netra / Low Vision** | Sangat Besar | Sangat Lambat (`0.70x`) | Aktif (panduan verbal penuh) | **Otomatis** setelah sapaan | ARIA screen-reader friendly |
| **Tuli / Sulit Mendengar** | Besar | — | **Mati (Mute)**, semua pesan tampil sebagai teks besar & visual | Manual + opsi ketik/chip cepat | Indikator visual jelas (tanpa mengandalkan suara) |
| **Disabilitas Motorik** | Besar | Lambat (`0.75x`) | Aktif | **Otomatis** (minim klik presisi) | Area sentuh ≥ 64px |
| **Umum** | Standar | Normal (`0.85x–0.95x`) | Aktif | Manual | Kontras tinggi |

- Tersedia tombol persisten di layar pasien: **Ulangi Suara**, **Lebih Lambat / Lebih Cepat**, **Perbesar Teks (`Aa`)**, dan **Panggil Petugas** (merah, selalu terlihat).

### FR-03: Pembacaan Identitas Pasien (QR / Barcode / Simulasi)
- **Scan QR via Kamera:** Menggunakan `BarcodeDetector` native dengan *fallback* library `jsQR` + preview kamera dengan bingkai panduan (*viewfinder*).
- **Dukungan Barcode Scanner USB:** Menangkap input keyboard cepat (`keydown` buffer diakhiri `Enter`) tanpa perlu fokus ke kolom input.
- **Kartu Simulasi & Generator QR Cetak:** Menyediakan minimal 3–5 profil pasien fiktif (termasuk lansia ≥60 th dan non-lansia) lengkap dengan QR Code yang bisa diunduh/dicetak untuk uji coba langsung.
- **Privasi:** Hanya membaca nomor kartu (`KIS-DEMO-xxxx`). Pasien tidak perlu menyebutkan NIK/KIS secara lisan.

### FR-04: Input Suara (*Voice-First*) & Mode Demo Teks
- **ASR Adapter Pattern:** Membungkus `Web Speech API (id-ID)` dalam antarmuka `SpeechRecognitionProvider` sehingga mudah diganti ke *on-device ASR* (seperti Whisper lokal) di fase produksi.
- **Feedback Visual:** Menampilkan animasi gelombang suara (*audio visualizer/pulse*) saat mendengarkan serta transkrip *interim* secara *real-time*.
- **Mode Demo Tanpa Mikrofon:** Panel lipat berisi kolom ketik keluhan + *quick-pick chips* berisi contoh kalimat bahasa Indonesia, dialek Makassar, bahasa Bugis, dan kasus tanda bahaya.

### FR-05: Mesin Pencocokan Leksikon & Skrining Berbasis Aturan (*Triage Engine*)
Mesin harus dipisah sebagai modul TypeScript murni (`src/core/triage-engine.ts`) yang deterministik dan mudah diaudit:
1. **Tahap 1 — Normalisasi & Pelepasan Partikel:**
   - *Lowercase*, normalisasi Unicode (NFD), hapus tanda baca/apostrof (`peddi ulu ku'` → `peddi ulu ku`).
   - Lepas akhiran partikel logat (`-ka`, `-ki`, `-mi`, `-ji`, `-mo`, `-ko`, `-pa`) hanya jika kata dasarnya ada di kosakata leksikon (misal: `kepalaka` → `kepala`).
2. **Tahap 2 — Pencocokan Multi-Level:**
   - *Exact phrase match* (skor `1.0`).
   - *Prefix match* untuk variasi imbuhan/salah transkripsi ringan (skor `0.85`).
   - *Fuzzy match* menggunakan *Levenshtein similarity* ≥ `0.80` untuk kata ≥ 6 huruf (menangkap kesalahan eja ASR pada kata daerah).
   - **Output Posisi Token (Baru di v2.0):** Mengembalikan indeks/frasa kata yang cocok beserta bahasa sumbernya (`Indonesia`, `Bugis`, `Makassar`) agar dapat di-*highlight* di Dasbor Perawat seperti pada Gambar 2 esai.
3. **Tahap 3 — Aturan Skrining & Saran Poli:**
   - **20 Konsep Gejala** (14 gejala umum/gigi/mata/telinga/kulit/tensi/sendi + **6 Tanda Bahaya**: nyeri dada, sesak berat, penurunan kesadaran, perdarahan, kejang, tanda stroke).
   - **Aturan Red Flag:** Jika ada tanda bahaya → Prioritas `SEGERA`, Poli `IGD / Ruang Triase Darurat`, **lewati konfirmasi pasien**, langsung terbitkan tiket & picu alarm di Dasbor Perawat.
   - **Aturan Batuk Lama:** Batuk + kata durasi (`2/dua/3/tiga/4/empat`, `minggu`, `bulan`, `lama`, `berminggu`, `sebulan`) → Prioritas minimal `Perlu perhatian`, catatan: *"batuk lama: jalur tunggu terpisah"*.
   - **Aturan Lansia:** Usia pasien ≥ 60 tahun + keluhan sakit kepala (dan bukan red flag) → Poli `Poli Lansia`, Prioritas minimal `Perlu perhatian`, catatan: *"lansia dengan sakit kepala: skrining tensi"*. Usia ≥ 60 tahun dengan keluhan umum lainnya → diarahkan ke `Poli Lansia`.
   - **Aturan Konfirmasi Suara:** Mengenali jawaban `ya` (`ya`, `iya`, `benar`, `betul`, `iye`, `iyo`) dan `tidak` (`tidak`, `bukan`, `salah`, `enggak`, `nggak`, `de`, `dek`, `tania`).

### FR-06: Dasbor Perawat (Layout 2-Kolom Sesuai Gambar 2 Esai)
- **Ringkasan KPI (4 Kartu Atas):** Total Antrean Hari Ini (dengan rincian lansia/disabilitas), Tanda Bahaya (`SEGERA`), Perlu Perhatian, dan Reguler + rerata durasi pendaftaran.
- **Banner & Alarm Audio Tanda Bahaya:** Muncul otomatis + bunyi *beep*/alarm (dengan tombol *Acknowledge/Matikan Alarm*) setiap ada tiket `SEGERA` yang belum diverifikasi.
- **Kolom Kiri — Daftar Antrean Terurut Prioritas:**
  - Urutan: Belum dipanggil dulu → `SEGERA` → `Perlu perhatian` → `Reguler` → urutan waktu.
  - Filter cepat berdasarkan prioritas / status verifikasi.
- **Kolom Kanan — Panel Detail Pemeriksaan & Leksikon (Tiket Terpilih):**
  - Identitas pasien (inisial, usia, profil aksesibilitas, badge QR Terverifikasi).
  - Transkripsi suara asli dengan **highlight berwarna** pada kata kunci gejala, kata daerah, dan *red flag*.
  - Skor keyakinan sistem (*confidence bar*) + alasan aturan (*rule trace*, misal: "Lansia ≥60 th + sakit kepala").
  - **Tindakan Perawat:**
    - `Setujui & Cetak/Konfirmasi Tiket`
    - `Ubah Poli` (dropdown: Poli Umum, Poli Lansia, Poli Gigi, IGD, Poli Umum verifikasi perawat)
    - `Naikkan Prioritas ke SEGERA`
    - `Panggil Pasien` (memperbarui Layar Antrean Publik + memicu pengumuman suara)
    - `Kirim Pesan Standar` (6 template pesan cepat ke layar pasien)
  - **Audit Kesesuaian (Baru di v2.0):** Mencatat apakah perawat menyetujui saran poli sistem atau mengubahnya, agar metrik pilot (*kesesuaian saran poli ≥ 80%*) terhitung otomatis.

### FR-07: Layar Antrean Publik (`/antrean`)
- Tampilan bersih berformat layar TV/monitor ruang tunggu.
- **Privasi Ketat:** Hanya menampilkan **Inisial + Kode Antrean + Poli Tujuan**. Tidak pernah menampilkan teks keluhan, gejala, atau nama lengkap.
- Memisahkan area **Sedang Dipanggil** (ukuran font sangat besar + highlight + TTS pengumuman) dan **Daftar Menunggu** (berwarna merah khusus untuk kode prioritas `SEGERA` jika belum ditangani, atau dipisah sesuai kebijakan puskesmas).

### FR-08: Manajemen Leksikon Bahasa Daerah (`/leksikon`)
- Tabel terstruktur per konsep gejala dengan kolom terpisah: **Indonesia**, **Bugis**, dan **Makassar**.
- Form tambah/edit/hapus kata dengan metadata wajib: Bahasa, Konsep Gejala, Sumber (penutur asli / kamus), dan Status Verifikasi (`Terverifikasi` vs `Belum Diverifikasi`).
- Fitur **Filter & Pencarian** serta **Import/Export JSON** agar hasil validasi dari penutur asli/akademisi bahasa daerah dapat langsung dimasukkan tanpa mengedit kode.
- Menampilkan kosakata interaksi (konfirmasi Ya/Tidak dalam Indonesia, Bugis, Makassar) yang juga dapat dikelola.

### FR-09: Modul Uji Skenario & Evaluasi Pilot (`/uji`)
- Menjalankan **16 skenario uji resmi (Lampiran 1 esai)** + toggle mode uji **dengan profil usia Lansia (≥60 th)** agar aturan khusus lansia juga teruji (memperbaiki bug minor teks "12 kalimat" pada prototipe v1).
- Menampilkan ringkasan metrik otomatis:
  - Akurasi kesesuaian Poli & Prioritas (%)
  - *Recall* Tanda Bahaya (wajib 100% / 6 dari 6)
  - *False Alarm Rate* (alarm palsu)
  - Metrik Sesi Nyata/Pilot: rerata waktu pendaftaran, % pendaftaran mandiri, % kesesuaian saran sistem vs keputusan akhir perawat.
- Ekspor log sesi dalam format **CSV** dan **JSON** (serta struktur pratinjau payload **HL7-FHIR** untuk demonstrasi kesiapan integrasi SIMPUS/SATUSEHAT).

---

## 5. Spesifikasi Non-Fungsional (NFR)

1. **Aksesibilitas:** Kepatuhan minimal **WCAG 2.1 Level AA** (kontras ≥ 4.5:1, target AAA 7:1 untuk teks utama navy `#0A2A66` di atas `#FFFFFF`), navigasi keyboard penuh, `aria-live="polite"` / `"assertive"` untuk transkrip & peringatan.
2. **Kecepatan:** Proses normalisasi + pencocokan leksikon + aturan triase berjalan lokal di klien dalam **< 50 ms**.
3. **Reliabilitas & Offline-Resilience:** Aplikasi dikemas sebagai **PWA** sehingga aset UI, leksikon, dan aturan triase tetap tersedia saat jaringan tidak stabil. Jika koneksi terputus saat Web Speech API dibutuhkan, tampilkan peringatan jelas + fallback langsung ke mode teks / Panggil Petugas.
4. **Privasi & Keamanan:**
   - Tahap Prototipe/Demo: Sinkronisasi lokal antar-tab (`BroadcastChannel` + `IndexedDB`/`localStorage`) tanpa mengirim data pasien ke server pihak ketiga.
   - Tahap Pilot/Produksi: Penyimpanan terenkripsi (TLS + enkripsi at-rest), autentikasi berbasis peran (RBAC) khusus perawat/admin, dan *auto-purge* data sesi harian sesuai kebijakan puskesmas.

---

## 6. Model Data & Kesiapan HL7-FHIR

```typescript
type Priority = 'R' | 'P' | 'S'; // Reguler, Perlu Perhatian, SEGERA
type Language = 'Indonesia' | 'Bugis' | 'Makassar';
type AccessibilityProfile = 'lansia' | 'netra' | 'tuli' | 'motorik' | 'umum';

interface PatientCard {
  cardCode: string;        // e.g., "KIS-DEMO-0001"
  displayName: string;     // Hanya untuk simulasi/internal perawat
  initials: string;        // e.g., "S.A." (tampil di layar publik)
  age: number;
  defaultProfile?: AccessibilityProfile;
}

interface MatchedToken {
  phrase: string;
  conceptId: string;
  conceptLabel: string;
  language: Language;
  score: number;
  isRedFlag: boolean;
}

interface TriageTicket {
  id: string;
  code: string;            // e.g., "S-01", "P-02", "R-05"
  patientInitials: string;
  patientAge: number;
  profile: AccessibilityProfile;
  cardVerified: boolean;
  transcript: string;
  matchedTokens: MatchedToken[];
  detectedLanguages: Language[];
  suggestedPoli: string;
  finalPoli: string;
  suggestedPriority: Priority;
  finalPriority: Priority;
  confidence: number;      // 0..1
  ruleReasons: string[];   // Transparansi aturan (e.g., "lansia dengan sakit kepala: skrining tensi")
  status: 'menunggu_verifikasi' | 'diverifikasi' | 'dipanggil' | 'selesai';
  mode: 'ok' | 'red_flag' | 'fallback' | 'help_button';
  durationSec: number;
  retryCount: number;
  nurseOverride: boolean;  // Untuk metrik pilot (kesesuaian >= 80%)
  createdAt: string;
}
```

> [!TIP]
> **Pemetaan HL7-FHIR (Tahap Lanjutan):** `PatientCard` → FHIR `Patient`, `TriageTicket` → FHIR `Encounter` (class: `AMB` / `EMER`), `matchedTokens` & `transcript` → FHIR `Observation` / `Condition`, dan `Red Flag` → FHIR `Flag`.

---

## 7. Rekomendasi Tech Stack & Perbandingan Opsi

Mengganti single-file HTML ke stack modern akan membuat proyek ini jauh lebih rapi, profesional, mudah diuji, dan siap naik kelas ke pilot puskesmas.

### Perbandingan 3 Opsi Stack

| Aspek | Opsi A: **Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui** *(Rekomendasi Utama)* | Opsi B: **Vite + React + TypeScript + Tailwind CSS + shadcn/ui** *(Paling Ringan & Cepat)* | Opsi C: **Next.js + Supabase (PostgreSQL Realtime)** *(Siap Pilot Multi-Perangkat)* |
| :--- | :--- | :--- | :--- |
| **Kelebihan Utama** | Fullstack siap pakai: UI modern + API routes siap untuk DB/FHIR + SEO/PWA + struktur sangat profesional | Build super cepat, pure SPA/PWA, zero-backend setup, deploy instan ke Cloudflare Pages/Vercel | Semua kelebihan Opsi A + sinkronisasi *real-time* lintas perangkat nyata (Tablet Kiosk ↔ Laptop Perawat ↔ TV Antrean) + Auth Perawat |
| **Sinkronisasi Multi-Layar** | `BroadcastChannel` (mode demo lokal) + siap upgrade ke SSE/WebSocket/DB | `BroadcastChannel` + `localStorage` (satu browser/device saat demo) | **Realtime antar-device** (via Supabase Realtime) |
| **Kompleksitas Setup** | Sedang (sangat standar di industri) | Rendah (paling simpel) | Sedang–Tinggi (butuh akun/env Supabase) |
| **Cocok Untuk** | Proyek jangka menengah–panjang, lomba/skripsi yang butuh arsitektur *production-grade* | Prototipe cepat yang fokus ke UI/UX dan demo di 1 laptop (multi-window) | Uji coba lapangan / pilot nyata di 1–2 puskesmas |

### Arsitektur Folder yang Disarankan (Opsi A / Opsi B)

```text
suara-daftar/
├── src/
│   ├── app/ (atau pages/)
│   │   ├── kiosk/              # Layar Pasien (Tablet/Touchscreen)
│   │   ├── perawat/            # Dasbor Perawat 2-Kolom (Desktop)
│   │   ├── antrean/            # Layar Antrean Publik (TV)
│   │   ├── leksikon/           # Manajemen Leksikon ID/Bugis/Makassar
│   │   └── uji/                # Lab Uji 16+ Skenario & Ekspor CSV/FHIR
│   ├── core/                   # Pure TypeScript (Framework-Agnostic!)
│   │   ├── triage-engine.ts    # Normalisasi, partikel, fuzzy match, aturan klinis
│   │   ├── lexicon-data.ts     # 20 konsep gejala + seed Bugis + struktur Makassar
│   │   ├── test-scenarios.ts   # 16 skenario Lampiran 1 + kasus lansia
│   │   └── fhir-mapper.ts      # Pemetaan tiket ke pratinjau HL7-FHIR
│   ├── services/
│   │   ├── speech-adapter.ts   # Web Speech API wrapper (siap ganti ke Whisper)
│   │   ├── tts-service.ts      # SpeechSynthesis adaptif sesuai profil
│   │   ├── qr-scanner.ts       # BarcodeDetector + jsQR + USB scanner listener
│   │   └── sync-store.ts       # Zustand + BroadcastChannel (siap swap ke API/Supabase)
│   ├── components/
│   │   ├── ui/                 # shadcn/ui (aksesibel berbasis Radix UI)
│   │   ├── kiosk/              # MicButton, Waveform, ConsentModal, ProfileSelector
│   │   └── nurse/              # KpiCards, TicketList, TicketDetailPanel, HighlightedText
│   └── __tests__/
│       └── triage-engine.test.ts # Automated Vitest suite (16+ skenario)
└── public/
    └── manifest.json           # Konfigurasi PWA (Kiosk Mode)
```

---

## 8. Roadmap Implementasi

1. **Fase 1 — Fondasi & Core Engine:** Inisialisasi proyek, porting `triage-engine.ts` + `lexicon-data.ts`, dan pastikan **100% lulus unit test (Vitest)** pada seluruh 16 skenario Lampiran 1 + skenario lansia.
2. **Fase 2 — UI Multi-Layar & Sinkronisasi Real-Time:** Bangun 5 halaman (`/kiosk`, `/perawat` 2-kolom sesuai Gambar 2 esai, `/antrean`, `/leksikon`, `/uji`) dengan *design system* kontras tinggi dan sinkronisasi *real-time*.
3. **Fase 3 — Polish Aksesibilitas & Fitur Demo:** Integrasi kamera QR + generator kartu QR cetak, animasi mikrofon, alarm audio tanda bahaya, ekspor CSV & pratinjau JSON HL7-FHIR.
4. **Fase 4 — Validasi & Pilot (Pasca-Prototipe):** Validasi leksikon Bugis & Makassar bersama penutur asli/kamus, validasi klinis oleh dokter/perawat, aktivasi backend terenkripsi + autentikasi perawat, dan uji lapangan di 1–2 puskesmas Kota Makassar.
