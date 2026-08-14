# LOKAL MANHWA READER (LMR) - "Reader"

[🇬🇧 **English**](#english) | [🇮🇩 **Bahasa Indonesia**](#bahasa-indonesia)

---

<a name="english"></a>

# 🇬🇧 ENGLISH

The **Reader** application (Lokal Manhwa Reader) is a highly polished, high-performance, responsive offline web and mobile client designed specifically for reading local comic archives (Manhwa, Manga, Manhua) in standard compressed file formats (ZIP, CBZ) or extracted folders. Employs a robust clean architecture with React 18, Vite, TypeScript, IndexedDB (Dexie), and Capacitor for seamless native Android deployments.

## 📸 Application Preview / Tangkapan Layar UI

<p align="center">
  <img src="./public/preview_dark.svg" alt="Lokal Manhwa Reader - Mode Gelap" width="80%" style="border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.3);" />
</p>

> *Catatan: Tangkapan layar antarmuka aplikasi telah ditambahkan di folder `/public/preview_dark.svg`. Jika Anda ingin menggantinya dengan berkas `.png` asli, Anda dapat menaruh foto di folder `public/`.*

> [!WARNING]  
> **Legal Disclaimer & Usage Notice:**  
> This application (**Reader**) is a purely functional offline reader utility. It **does NOT** host, distribute, scrape, or stream any comic content. It is highly recommended and advised that users only import and read **legal, authorized, or self-owned** comic files (Manga, Manhwa, Manhua) in compliance with international copyright laws and intellectual property regulations.

---

## 🎯 App Utility & Benefits (Reader)

### Core Utilities:
1. **Offline Comic Reader**: Tailored to import and read local comic archives directly in **ZIP** or **CBZ** formats without requiring manual pre-extraction.
2. **Local Library Management**: Organizes, categorizes, and manages local comic titles using a custom color-coded tag database and multi-number extraction filters.
3. **Smart Floating Edge Dock (Smart Panel)**: A draggable, collapsible edge panel providing instant access to custom appearance settings and the Recycle Bin.
4. **Recycle Bin (Soft Delete)**: Provides safe deletion with a 5-second countdown, instant restoration, and permanent cleanup options.
5. **Self-Contained Persistent Storage**: Provides a localized IndexedDB database (via Dexie) to store reading progress, last-read chapters, custom tags, bookmarks, and recycled items securely on your device.
6. **Rich Reader Dashboard**: Delivers extensive personalization controls including reading layouts (Vertical/Webtoon, Single Page, Double Page), customizable auto-scroller, brightness adjustments, and screen wake lock integration.
7. **Custom ZIP Exporter**: Compiles selected chapters and edited pages back into downloadable `.zip` comic archives.

### Major Benefits for Users:
* **Zero Data Consumption**: Once imported, comics can be read fully offline (during travel, flight mode, or in low-coverage zones) without spending mobile data.
* **Peak Performance & Zero Lag**: Employs an Intersection Observer *Lazy Loading* system and automated browser object cache revocation (`URL.revokeObjectURL`), preventing memory crashes (OOM) and lag even with archives containing hundreds of high-definition images.
* **Ergonomic & Fluid Interactions**: Features responsive *Pinch to Zoom* and *Double-Tap Gestures* for magnifying dialogue bubbles or intricate drawings seamlessly.
* **Instant Cataloging & Filtering**: Search, filter, and sort vast local libraries instantly using multiple active tags, title number filters, and dynamic metadata sorting.
* **Portable Library Backups**: Easily export your entire library registry, category tags, and reading history into a single backup file to sync across other devices effortlessly.

---

## 📱 Minimum Device Specifications (Android)

To guarantee a smooth, stutter-free reading experience, ensure your mobile device meets these criteria:

| Hardware Component | Minimum Specification | Recommended Specification |
| :--- | :--- | :--- |
| **Operating System** | Android 7.0 (Nougat) - API 24 | Android 10.0 or higher |
| **System Memory (RAM)**| 2 GB | 4 GB or higher (highly recommended for processing large ZIP/CBZ archive files) |
| **Internal Storage** | Min 500 MB free space | Fast internal storage (UFS) with ample room to house your imported comic archives |
| **Processor (CPU)** | Quad-core 1.5 GHz | Octa-core 2.0 GHz or higher |
| **WebView Version** | Android System WebView v80+ | Latest Android System WebView (for optimized JavaScript engines & IndexedDB speeds) |

---

## 🚀 Key Features

*   **Offline-First Architecture**: Built using a robust IndexedDB storage provider (`src/lib/db.ts`) ensuring persistent speed, local book states, and continuous reading without internet dependencies.
*   **Feature-Based Modular Architecture**: Organized into clean decoupled domains (`src/features/library` and `src/features/reader`) for scalable maintenance and SOLID code quality.
*   **Infinix-Style Smart Panel**:
    *   Floating edge handle/dock with smooth pointer drag-and-drop repositioning.
    *   Automatic edge snapping and idle semi-transparency auto-dimming.
    *   Quick triggers for Custom App Styler (Appearance) and Recycle Bin.
*   **Recycle Bin & Safe Soft Delete**:
    *   Moving comics to Recycle Bin includes a 5-second undo countdown.
    *   Full restoration of manhwa titles, chapters, pages, and metadata.
    *   Permanent delete and one-click "Empty Bin" capabilities.
*   **Dynamic Sample Comic Generator**:
    *   Standalone service (`sampleComicService.ts`) generating multi-chapter sample comics rendered dynamically via HTML5 Canvas.
    *   Progress overlay (`LoadingProgressOverlay.tsx`) displaying real-time generation metrics.
*   **Custom Tag & Multi-Filter Management**:
    *   Flexible categorization via system and custom-colored tags with inline renaming.
    *   Multi-tag filter support (select multiple tags simultaneously).
    *   Title number filter chip extraction (e.g., filter by numbers in chapter titles).
*   **Page Editor & High-Performance Custom ZIP & Stream Exporter**:
    *   Hide, unhide, reorder, and delete individual chapter pages.
    *   Set custom cover images from any page across all chapters.
    *   **Ultra-Fast Crash-Free ZIP & Folder Exporter**: Optimized JSZip compression with `compression: 'STORE'` and streaming. Features single-page sequential stream writes (`getManhwaPageRecord`), cursor-based metadata queries (`getManhwaPagesMetadata`), and GC pauses to process massive high-res (4K/8K) images without RAM spikes or browser freezes.
*   **Mobile Gesture Navigation & Exit Confirmation**:
    *   Listens to mobile browser back gestures and hardware back buttons via `popstate`.
    *   Displays a sleek, dark-themed confirmation modal ("Exit Application Confirmation") to prevent accidental app closure.
*   **Fluid Motion Modal System & Seamless Overlay Transitions**:
    *   Full Framer Motion (`AnimatePresence`) integration across all modal layers (`EditingPagesModal`, `RecycleBinModal`, `CustomZipModal`, `CoverSelectorModal`, `ChapterInfoModal`, `ManhwaDetailModal`, `LogViewerModal`, and `AlertOverlay`).
    *   Optimized scale, fade, and cubic-bezier transition curves (`[0.16, 1, 0.3, 1]`) with hardware-accelerated transform layers (`will-change-transform`) and `backdrop-blur-md` overlays for zero-flicker modal mounting/unmounting.
*   **Refined Alert & Notification System (`AlertOverlay`)**:
    *   Sleek Material 3 dark slate/zinc aesthetic with top accent gradient (`orange-500` via `amber-500` to `rose-600`), high-contrast typography, and smooth backdrop blur.
*   **Fully Equipped Reading Dashboard**:
    *   Flexible reading modes (Vertical Strip, Single Page, Double Page).
    *   **Pinch to Zoom & Gestures**: Custom high-fidelity multi-touch zoom (1x to 5x) centered around fingers midpoint, and seamless panning.
    *   Subtle Screen Wake Lock API integrations to prevent device sleep.
    *   Integrated scroll tracker, precise bookmarks manager, brightness sliders, and auto-scroller.

---

## 📂 Architecture & Folder Structure

We adhere strictly to clean code guidelines, SOLID principles, and Separation of Concerns:

```text
src/
├── assets/             # Brand logos, icons, and illustrations
├── components/         # Reusable UI presentation layers (Styler, Tooltip, etc.)
│   ├── Library/        # Subcomponents for main storage / explorer
│   │   ├── AppStylerModal.tsx   # Custom theme/styler settings
│   │   ├── ChapterPageItem.tsx  # Lazy page item renderer
│   │   └── ManhwaCard.tsx       # Standard library grid item
│   ├── Library.tsx     # Library main screen container
│   ├── Reader.tsx      # Reader main screen container
│   ├── Icon.tsx             # SVG Icon component collection
│   ├── LongPressTooltip.tsx
│   ├── MangaPageImage.tsx   # Core lazy page-image displayer
│   ├── PinchZoom.tsx        # Multi-touch gesture zoom & pan engine
│   └── StorageBreakdownModal.tsx
├── constants/          # Static, type-safe constants and system presets
│   └── tagConstants.ts # Default tag settings and theme color palettes
├── features/           # Feature-based modular architecture
│   ├── library/        # Library feature module
│   │   ├── components/ # Fully decoupled sub-components
│   │   │   ├── CoverSelectorModal.tsx     # Cover picker modal
│   │   │   ├── CustomZipModal.tsx         # Custom chapter ZIP compilation dialog
│   │   │   ├── DeleteConfirmDialog.tsx    # Interactive delete prompt & tag cleanup
│   │   │   ├── EditingPagesModal.tsx      # Chapter pages manager (hide/reorder/delete)
│   │   │   ├── ImportModal.tsx            # Drag-and-drop / file selector
│   │   │   ├── LoadingProgressOverlay.tsx # Global floating progress alert
│   │   │   ├── ManhwaDetailModal.tsx      # Deep comic reader directory modal
│   │   │   ├── ManhwaGrid.tsx             # Library catalog grid with filter chips
│   │   │   ├── RecycleBinModal.tsx        # Recycle bin restore / permanent delete modal
│   │   │   ├── SmartPanel.tsx             # Draggable floating edge panel dock
│   │   │   ├── StorageBanner.tsx          # High-contrast space usage card
│   │   │   └── TagManagementModal.tsx     # Color-coded custom tag creator
│   │   ├── hooks/      # Extracted state controllers
│   │   │   └── useLibrary.ts              # Core library state & storage metrics
│   │   └── services/   # Feature business logic
│   │       └── sampleComicService.ts      # Offline canvas-rendered sample generator
│   └── reader/         # Reader feature module
│       ├── components/ # Reader sub-components
│       │   ├── ReaderCanvas.tsx
│       │   ├── ReaderConfirmDeleteDialog.tsx
│       │   ├── ReaderHeader.tsx
│       │   └── ReaderSettingsDrawer.tsx
│       └── hooks/
│           └── useReader.ts
├── hooks/              # Isolated global custom state managers
│   ├── useReaderSettings.ts # Configuration presets & Screen Wake Lock
│   └── useTags.ts      # Multi-tag grouping hook (synchronized with backup/restore)
├── lib/                # Static helpers & translations
│   ├── db.ts           # Highly optimized IndexedDB manager (Dexie Repository Pattern)
│   └── translations.ts # i18n Indonesian and English
├── services/           # Heavy business & background logic
│   └── zipService.ts   # Comprehensive ZIP, Backup, and Export engine
├── utils/              # Pure stateless functions
│   ├── chapterUtils.ts # Automated chapter parsing heuristics
│   ├── colorUtils.ts   # CSS standard color parser & tone analyzer
│   └── storage.ts      # Defensive localStorage wrapper
├── types.ts            # Global TypeScript interfaces and models
├── App.tsx             # Main router
├── index.css           # Tailwind CSS directives & global typography
└── main.tsx            # Main app bootstrap
```

---

## 🛠️ Technical Stack

*   **Core Library**: React 18 with TypeScript 5
*   **Build Tooling**: Vite, ESBuild, TSX
*   **Styles**: Tailwind CSS (Material 3 Dark Theme aesthetics)
*   **Animation**: Framer Motion (`motion/react`)
*   **Icons**: Lucide React & Google Material Symbols
*   **Archive Parsing & Export**: JSZip
*   **Database**: IndexedDB via Dexie (`src/lib/db.ts`)
*   **Native Deployment**: Capacitor Core / Android

---

## 📱 Build & Deployment Guides

### Web Development & Production
```bash
# 1. Install dependencies
npm install

# 2. Run local development server
npm run dev

# 3. Compile and build optimized static files (dist/)
npm run build
```

### Capacitor Android Build
```bash
# 1. Sync Capacitor with current web build
npx cap sync android

# 2. Open project in Android Studio
npx cap open android

# 3. Assemble release APK / Bundle from Android Studio (Gradle 8+)
```

---

## 🔒 Security, Integrity & Performance Features

1.  **Zipped Archive Sanitization**: Robust try/catch blocks within the `ZipService` ensure malformed or recursive ZIP folder structures fail gracefully rather than crashing the rendering thread.
2.  **Strict Cache Revocation**: Active page images invoke `URL.revokeObjectURL(url)` during cleanups inside components to keep memory footprint close to zero.
3.  **Debounced Search Queries & Staggered Renders**: Avoids layout thrashing when filtering large manhwa libraries.
4.  **Tag-Integrity Garbage Collection**: Automatically cleans up orphaned metadata, such as deleted manhwa tag mappings, when a title is removed from storage.
5.  **Strict Component Interfaces**: Avoids `any` typing by adopting structured interfaces like `SelectedManhwaDetail` to enforce complete static type safety across modals.
6.  **Immutable System Presets**: Isolates default tag configurations and palette options inside immutable modules (`src/constants/tagConstants.ts`) following the open-closed principle.
7.  **Stream-Based Sequential Exporter & Cursor Queries**: Prevents RAM spikes and Out-of-Memory (OOM) crashes by querying metadata via IndexedDB cursors (`getManhwaPagesMetadata`) and streaming images page-by-page (`getManhwaPageRecord`) with garbage collection pauses during large batch/backup operations.
8.  **File System Stream Safety & Safe FileReaders**: Uses strict `try...finally` blocks for File System Access API writable streams and explicit `onerror`/`onabort` handlers on native FileReaders.

---

<a name="bahasa-indonesia"></a>

# 🇮🇩 BAHASA INDONESIA

Aplikasi **Reader** (Lokal Manhwa Reader) adalah klien web dan mobile offline berkinerja tinggi, responsif, dan elegan yang dirancang khusus untuk membaca arsip komik lokal (Manhwa, Manga, Manhua) dalam format kompresi standar (ZIP, CBZ) atau folder hasil ekstraksi. Menggunakan arsitektur bersih berbasis fitur (*feature-based clean architecture*) yang kuat dengan React 18, Vite, TypeScript, IndexedDB (Dexie), dan Capacitor untuk penerapan native Android yang mulus.

> [!WARNING]  
> **Pemberitahuan & Sanggahan Hukum:**  
> Aplikasi (**Reader**) ini adalah utilitas pembaca luring (offline) fungsional murni. Aplikasi ini **TIDAK** menyediakan, mendistribusikan, mengambil (*scrape*), atau menyalurkan (*stream*) konten komik apa pun. Pengguna sangat disarankan dan direkomendasikan untuk hanya mengimpor dan membaca berkas komik (Manga, Manhwa, Manhua) yang **legal, resmi, atau milik sendiri** sesuai dengan undang-undang hak kekayaan intelektual serta peraturan hak cipta internasional yang berlaku.

---

## 🎯 Kegunaan & Manfaat Aplikasi (Reader)

### Kegunaan Utama:
1. **Membaca Komik Offline**: Dirancang khusus untuk mengimpor dan membaca file arsip komik secara langsung dalam format **ZIP** atau **CBZ** tanpa perlu mengekstraknya terlebih dahulu di pengelola file eksternal.
2. **Manajemen Koleksi Lokal (Library)**: Memudahkan pengguna dalam menyusun, mengelompokkan, mendata, dan mengelola koleksi komik lokal menggunakan sistem tag kustom dengan palet warna estetik dan filter multi-nomor bab.
3. **Smart Panel (Panel Pintar Floating)**: Dok samping melayang yang dapat digeser (*draggable*) untuk akses cepat ke Pengaturan Tampilan Aplikasi dan Tempat Sampah (*Recycle Bin*).
4. **Tempat Sampah (Recycle Bin & Soft Delete)**: Menyediakan perlindungan penghapusan sementara dengan hitungan mundur 5 detik, fitur pemulihan instan, serta opsi pembersihan permanen.
5. **Penyimpanan Mandiri & Aman**: Menyediakan wadah membaca lokal dengan sistem IndexedDB (Dexie) yang efisien, menyimpan riwayat halaman terakhir dibaca, penanda buku (bookmarks), dan metadata komik secara persisten di perangkat pengguna.
6. **Alat Navigasi & Personalisasi Membaca**: Menyediakan kontrol membaca yang kaya, termasuk mode baca (Vertikal/Webtoon, Halaman Tunggal, Halaman Ganda), auto-scroll otomatis, pengunci layar agar tidak mati (Screen Wake Lock), hingga penyesuaian kecerahan.
7. **Ekspor ZIP & Folder Kustom**: Mengompilasi bab dan halaman komik yang telah diedit kembali menjadi berkas `.zip` atau folder terstruktur baru untuk diunduh.

### Manfaat Utama bagi Pengguna:
* **Hemat Kuota & Bebas Internet**: Setelah file komik diimpor, Anda dapat membaca kapan saja dan di mana saja (di pesawat, area terpencil, atau saat menghemat baterai) tanpa memerlukan koneksi internet sekali pun.
* **Performa Tinggi & Tanpa Lemot (No Lag)**: Dilengkapi dengan sistem pemuatan malas (*Lazy Loading*) halaman berbasis Intersection Observer dan manajemen memori otomatis (*Object URL revocation*), mencegah perangkat kehabisan RAM atau aplikasi keluar sendiri (*crash*), bahkan saat membuka berkas komik yang berisi ratusan gambar beresolusi tinggi (4K/8K).
* **Pengalaman Membaca yang Ergonomis**: Fitur *Pinch to Zoom* yang responsif dan *Double-Tap Gesture* memudahkan Anda memperbesar detail gambar kecil atau teks komik dengan gerakan yang sangat mulus.
* **Pencarian & Penyaringan Multi-Filter Instan**: Menemukan komik favorit dalam hitungan detik melalui filter banyak tag sekaligus, filter nomor judul/bab, fitur pencarian real-time, dan pengurutan dinamis.
* **Cadangan Data Mandiri (Backup/Restore)**: Semua data pustaka, tag, dan riwayat membaca Anda dapat diekspor menjadi satu file cadangan terenkripsi ringan untuk dipulihkan kembali di perangkat lain kapan saja.

---

## 📱 Spesifikasi Perangkat Minimal (Android)

Untuk mendapatkan pengalaman membaca komik lokal yang mulus dan bebas hambatan, berikut adalah rekomendasi spesifikasi perangkat:

| Komponen | Spesifikasi Minimal | Spesifikasi Rekomendasi |
| :--- | :--- | :--- |
| **Sistem Operasi** | Android 7.0 (Nougat) - API 24 | Android 10.0 atau lebih tinggi |
| **Memori (RAM)** | 2 GB | 4 GB atau lebih tinggi (sangat disarankan untuk arsip komik ZIP/CBZ ukuran besar) |
| **Penyimpanan Internal** | Sisa ruang kosong minimal 500 MB | Penyimpanan internal cepat (UFS) dengan sisa ruang longgar untuk file komik Anda |
| **Prosesor (CPU)** | Quad-core 1.5 GHz | Octa-core 2.0 GHz atau lebih tinggi |
| **Versi WebView** | Android System WebView v80+ | Android System WebView versi terbaru (untuk rendering JavaScript & IndexedDB yang optimal) |

---

## 🛠️ Catatan Pembaruan Terkini (Recent Updates)

1. **Optimasi Ekspor Massal Berbasis Stream & Anti-OOM (Gambar Resolusi Sangat Tinggi / 4K-8K)**:
   - Mengganti pemuatan blob gambar massal ke RAM dengan kueri metadata berbasis kursor IndexedDB (`getManhwaPagesMetadata`) saat persiapan antrean ekspor.
   - Penulisan bab dan pencadangan folder kini memproses data gambar per halaman tunggal (`getManhwaPageRecord`) disertai jeda mikro alokasi memori (*Garbage Collection pause*), mencegah lonjakan RAM, tab *freeze*, atau *crash* pada komik beresolusi tinggi.
   - Peningkatan keamanan *stream* File System Access API dengan blok `try...finally` pada penulisan berkas dan penanganan error eksplisit (`onerror`/`onabort`) pada native `FileReader`.
2. **Kueri Selektif Modal Info Bab (`ChapterInfoModal`)**:
   - Mempercepat pembukaan info bab dengan kueri rentang selektif (`getManhwaPagesRange`), hanya memuat halaman pada bab yang sedang dilihat alih-alih seluruh komik.
3. **Konfirmasi Keluar via Gestur Navigasi HP**:
   - Menambahkan deteksi gestur tombol *back* / usap navigasi pada perangkat seluler (Android `popstate`), yang menampilkan modal dialog konfirmasi keluar aplikasi (*Exit Application Confirmation*) bertema *dark-mode* presisi agar aplikasi tidak terkeluar secara tidak sengaja.
4. **Optimasi Arsitektur ZIP Exporter & Bebas Crash (100++ Gambar WebP)**:
   - Pembaruan arsitektur pengompresan ZIP menggunakan metode `compression: 'STORE'` dan pengaliran memori `streamFiles: true` pada JSZip.
   - Mencegah browser crash / *Out of Memory* (OOM) saat mengunduh ZIP kustom untuk bab berukuran besar (100+ gambar WebP/JPG/PNG), serta mempercepat proses pembuatan berkas secara signifikan tanpa re-kompresi berlebih.
5. **Penyempurnaan Modal Info Bab & Pembersihan UI**:
   - Menghapus tombol "Tutup" yang berlebih pada footer `ChapterInfoModal` untuk tampilan yang lebih bersih, ringkas, dan fokus pada informasi penting.
   - Melakukan refactoring props yang tidak digunakan pada `ManhwaDetailModal` dan `ChapterInfoModal` serta menambahkan ikon `LogOut` dan dukungan i18n (Bahasa Indonesia & Inggris).
6. **Arsitektur Modular Berbasis Fitur**:
   - Memisahkan kode komponen dan logika ke dalam direktori domain khusus (`src/features/library` dan `src/features/reader`), meningkatkan keterbacaan, kemudahan pemeliharaan (*maintainability*), dan kepatuhan pada prinsip SOLID.
7. **Fitur Smart Panel (Panel Pintar Melayang)**:
   - Panel pintar interaktif di tepi layar yang dapat digeser (*drag-and-drop*) dengan animasi penempelan otomatis ke tepi kiri atau kanan.
   - Punya mode redup transparan otomatis (*idle auto-dim*) untuk kenyamanan visual.
   - Menyediakan pintasan instan ke Pengaturan Tampilan Aplikasi (*Custom Styler*) dan Tempat Sampah (*Recycle Bin*).
8. **Sistem Tempat Sampah (Recycle Bin & Soft Delete)**:
   - Menghapus komik dari pustaka akan memindahkannya ke Tempat Sampah dengan dialog hitungan mundur 5 detik untuk membatalkan (*undo*).
   - Memungkinkan pemulihan (*restore*) komik beserta seluruh bab, halaman, dan metadatanya secara utuh.
   - Menyediakan fitur hapus permanen dan opsi "Kosongkan Tempat Sampah".
9. **Generator Komik Sampel Offline (`sampleComicService.ts`)**:
   - Layanan independen untuk merender komik sampel multi-bab secara dinamis via HTML5 Canvas tanpa memerlukan unduhan jaringan eksternal.
   - Dilengkapi *overlay* progres mengambang (`LoadingProgressOverlay.tsx`) dengan persentase real-time.
10. **Dukungan Multi-Filter Tag & Filter Nomor**:
    - Memungkinkan penyaringan pustaka menggunakan banyak tag kustom sekaligus (*multi-tag active filtering*).
    - Menambahkan ekstraksi otomatis nomor judul/bab menjadi tombol filter chip yang dapat dipilih secara fleksibel.
11. **Ekspor ZIP Kustom & Pengedit Halaman**:
    - Memungkinkan pengubahan urutan halaman, menyembunyikan/menampilkan kembali halaman, dan menghapus halaman spesifik.
    - Memungkinkan pemilihan sampul (*cover*) komik dari halaman mana saja di semua bab.
12. **Penyempurnaan Transisi Modal & Overlay Animasi (Framer Motion)**:
    - Integrasi penuh `AnimatePresence` pada seluruh lapisan modal (`EditingPagesModal`, `RecycleBinModal`, `CustomZipModal`, `CoverSelectorModal`, `ChapterInfoModal`, `ManhwaDetailModal`, `LogViewerModal`, dan `AlertOverlay`).
    - Kurva transisi cubic-bezier yang halus (`[0.16, 1, 0.3, 1]`) dengan lapisan hardware-accelerated (`will-change-transform`) dan efek *backdrop blur* presisi tanpa *flicker* saat modal dibuka atau ditutup.
13. **Penyempurnaan Sistem Dialog & Notifikasi (`AlertOverlay`)**:
    - Tampilan *dark mode* modern (Slate/Zinc) dengan aksen gradien tema (`orange-500` - `amber-500` - `rose-600`), tipografi berkonstras tinggi, dan tombol aksi yang responsif.
14. **Penyempurnaan Tampilan UI/UX (Material 3)**:
    - Desain gelap "Slate/Zinc" dengan aksen oranye yang elegan, indikator kapasitas penyimpanan, dan tata letak yang konsisten.
