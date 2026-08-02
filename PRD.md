# Product Requirement Document (PRD)
## Lokal Manhwa Reader (Reader)

---

### 1. Ringkasan Eksekutif (Executive Summary)

**Lokal Manhwa Reader** adalah aplikasi *offline-first* berbasis web dan perangkat seluler (Android via Capacitor) yang dirancang khusus untuk membaca arsip komik digital lokal (Manhwa, Manga, Manhua) dalam format terkompresi seperti `.zip`, `.cbz`, ataupun direktori folder gambar terestrak.

Aplikasi ini mengutamakan **privasi penuh**, **kecepatan tinggi**, dan **performa efisien** tanpa bergantung pada server eksternal atau koneksi internet. Semua pemrosesan berkas, ekstraksi gambar, penyimpanan riwayat, manajemen tag, tempat sampah (*recycle bin*), dan pembuatan komik sampel dilakukan 100% secara lokal pada perangkat pengguna memanfaatkan IndexedDB (Dexie).

---

### 2. Visi & Tujuan Produk (Vision & Objectives)

#### 2.1 Visi
Menjadi aplikasi pembaca arsip komik lokal terdepan yang cepat, independen, serbaguna, dan bebas dari iklan serta ketergantungan server cloud.

#### 2.2 Tujuan Utama
* **100% Offline & Private:** Tidak mengunggah berkas komik atau data bacaan apa pun ke server luar.
* **Format Universal:** Mendukung pembacaan langsung dari `.zip`, `.cbz`, serta unggahan folder gambar.
* **Pengalaman Membaca Fleksibel:** Menyediakan mode pembacaan *Vertical Webtoon Scroll*, *Single Page*, dan *Double Page* dengan opsi arah baca (LTR/RTL), penanda buku (*bookmarks*), dan *pinch-to-zoom*.
* **Manajemen Arsip Lanjutan:** Pengguna dapat mengubah urutan halaman, memilih sampul (*cover*), menambah/mengedit tag kustom, mengelola tempat sampah (*soft delete & restore*), serta mengompilasi kembali halaman yang diedit menjadi berkas `.zip` baru.
* **Smart Panel & UI kustom:** Dok mengambang interaktif (*Infinix Smart Panel style*) untuk akses cepat ke kustomisasi tampilan dan tempat sampah.
* **Lintas Platform:** Berjalan mulus di peramban web desktop/seluler dan siap di-build sebagai aplikasi native Android menggunakan Capacitor.

---

### 3. Target Pengguna (Target Audience & Personas)

1. **Kolektor Komik Digital:** Pengguna yang memiliki koleksi Manhwa/Manga dalam format ZIP/CBZ di penyimpanan lokal PC atau smartphone.
2. **Pembaca Webtoon / Continuous Scroll:** Pengguna yang menyukai pengalaman membaca gaya Webtoon vertikal yang mulus dengan *pinch-to-zoom*.
3. **Pengguna Penghemat Kuota / Offline Traveler:** Pengguna yang membaca saat bepergian tanpa akses internet konstan.

---

### 4. Spesifikasi Fitur Utama (Core Functional Requirements)

#### 4.1 Manajemen Perpustakaan (Library Management)
* **Import / Upload & Generator Sampel:**
  * Impor arsip tunggal atau *batch* `.zip` / `.cbz`.
  * Impor folder lokal yang berisi gambar-gambar bab komik.
  * Generator Komik Sampel Offline (`sampleComicService.ts`): Pembuatan komik sampel multi-bab secara dinamis berbasis HTML5 Canvas secara offline dengan indikator progres real-time (`LoadingProgressOverlay.tsx`).
  * Dukungan ekstraksi cepat via `JSZip` dengan penanganan memori efisien.
* **Visualisasi Koleksi & Multi-Filtering:**
  * Tampilan *grid* kartu komik responsif dengan pilihan kerapatan tata letak (*Compact*, *Normal*, *Spacious*).
  * Indikator progres bacaan (Contoh: `PG 1/6`, persentase `17%`).
  * Badge jenis komik, jumlah halaman, dan tag kategori kustom dengan warna yang disesuaikan.
  * **Multi-Tag & Multi-Number Filter:** Dukungan penyaringan berdasarkan banyak tag kustom sekaligus dan ekstraksi nomor bab/judul komik.

#### 4.2 Dok Pintar (Smart Panel) & Tempat Sampah (Recycle Bin)
* **Smart Panel (Panel Pintar Floating Edge Dock):**
  * Dok mengambang di tepi layar yang dapat digeser (*pointer drag-and-drop*) dan ditempelkan di tepi kiri/kanan.
  * Fitur *idle auto-dim* (otomatis redup transparan saat tidak disentuh).
  * Pintasan cepat ke Pengaturan Tampilan Aplikasi (*App Styler Modal*) dan Tempat Sampah (*Recycle Bin*).
* **Tempat Sampah (Recycle Bin / Soft Delete):**
  * Penghapusan sementara dengan dialog hitungan mundur 5 detik (*undo countdown*).
  * Pemulihan (*restore*) instan komik beserta bab, halaman, dan metadatanya.
  * Hapus permanen individu atau satu klik "Kosongkan Tempat Sampah".

#### 4.3 Mesin Pembaca Komik (Reader Engine)
* **Mode Tampilan:**
  * **Webtoon / Vertical Scroll:** Mode gulir vertikal kontinu untuk pengalaman membaca Manhwa modern.
  * **Single Page:** Tampilan satu halaman per layar dengan animasi transisi yang halus.
  * **Double Page:** Tampilan dua halaman bersisian untuk komik format Manga/Buku.
* **Navigasi & Kontrol:**
  * Penyesuaian Arah Baca: Left-to-Right (LTR) & Right-to-Left (RTL).
  * *Pinch-to-Zoom* & *Double Tap Zoom* untuk memperbesar detail gambar (1x - 5x) dengan *pan boundary*.
  * Screen Wake Lock API untuk menjaga layar tetap menyala saat membaca.
  * Navigasi halaman cepat via slider, daftar bab *drawer*, penanda buku (*bookmarks*), dan auto-scroll otomatis.

#### 4.4 Pengeditan & Modifikasi Arsip (Editing Tools)
* **Pemilih Sampul (Cover Selector Modal):**
  * Memungkinkan pengguna memilih halaman mana saja di dalam bab untuk dijadikan gambar sampul komik.
* **Pengedit Halaman (Editing Pages Modal):**
  * Sembunyikan/tampilkan kembali halaman tertentu.
  * Hapus halaman tertentu yang tidak diinginkan dari bab.
  * Susun ulang urutan halaman (*re-order*).
* **Ekspor ZIP Kustom (Custom Zip Modal):**
  * Mengompresi kembali bab dan halaman komik yang telah diedit/disusun ulang menjadi berkas `.zip` baru untuk diunduh dengan pilihan tingkat kompresi.

#### 4.5 Penyimpanan & Manajemen Storage (Storage & Database)
* **IndexedDB Core Storage (Dexie):**
  * Penyimpanan biner (*Blob*) gambar komik, metadata, tag, riwayat baca, penanda buku, dan item tempat sampah secara lokal.
  * Penanganan pengelolaan *URL.createObjectURL* dan *URL.revokeObjectURL* yang rapi untuk mencegah *memory leak*.
* **Storage Breakdown Modal & Banner:**
  * Visualisasi penggunaan ruang penyimpanan IndexedDB (Ukuran DB, Jumlah Komik, Jumlah Halaman, dan Estimasi Sisa Kapasitas Perangkat).
  * Opsi pembersihan berkas sementara (*cache cleanup*) dan hapus massal.
* **Backup & Restore:**
  * Ekspor seluruh basis data perpustakaan (metadata, tag, riwayat) ke dalam satu berkas cadangan terenkripsi/JSON.
  * Impor basis data untuk memulihkan koleksi di perangkat lain.

---

### 5. Arsitektur Teknis (Technical Architecture)

| Komponen | Teknologi |
| :--- | :--- |
| **Framework UI** | React 18 + TypeScript + Vite |
| **Arsitektur Kode** | Feature-Based Clean Architecture (`src/features/library`, `src/features/reader`) |
| **Styling & Theme** | Tailwind CSS (Material 3 Dark Theme aesthetics) |
| **Animasi & Gestur** | Motion (`motion/react`), Lucide React & Google Icons |
| **Pengolahan Arsip** | JSZip (Kompresi & Dekompresi ZIP/CBZ) |
| **Database Lokal** | IndexedDB via Dexie (`src/lib/db.ts`) |
| **Mobile Runtime** | Capacitor (Android Native Wrapper) |

---

### 6. Kebutuhan Non-Fungsional (Non-Functional Requirements)

1. **Performa & Respon Tampilan:**
   * Waktu muat gambar halaman di bawah 100ms menggunakan URL Objek lokal yang di-cache.
   * Pembebasan memori (*revokeObjectURL*) secara otomatis saat komponen *unmount* atau halaman berpindah.
2. **Keamanan & Privasi:**
   * Tidak ada skrip analitik, *tracking*, atau telemetry eksternal.
   * Tanpa kebutuhan autentikasi server atau akun pengguna.
3. **Aksesibilitas & Kerapian UI:**
   * Skema warna kontras tinggi baik di mode terang maupun mode gelap.
   * Target sentuh (*touch target*) minimal 44px untuk kenyamanan perangkat seluler.

---

### 7. Peta Status Fitur & Rencana Pengembangan Future Enhancements

* [x] **Bookmark & Penanda Halaman:** Fitur menandai halaman favorit pada pembaca komik. *(Telah Diimplementasikan)*
* [x] **Tempat Sampah (Recycle Bin & Undo):** Fitur soft delete dengan hitungan mundur dan pemulihan instan. *(Telah Diimplementasikan)*
* [x] **Pemilih Sampul & Pengedit Halaman:** Kemampuan mengubah cover dan mengedit urutan/status halaman. *(Telah Diimplementasikan)*
* [x] **Ekspor ZIP Kustom:** Mengompilasi ulang bab yang disunting menjadi file ZIP baru. *(Telah Diimplementasikan)*
* [x] **Smart Panel Edge Dock:** Dok mengambang interaktif untuk navigasi cepat. *(Telah Diimplementasikan)*
* [x] **Generator Komik Sampel Offline:** Generator halaman komik dinamis berbasis canvas untuk uji coba offline. *(Telah Diimplementasikan)*
* [ ] **Dukungan Format RAR / CBR:** Integrasi parser unrar berbasis WebAssembly.
* [ ] **Cloud Sync Opsional (WebDAV / Google Drive):** Sinkronisasi progres baca secara privat tanpa server terpusat.
