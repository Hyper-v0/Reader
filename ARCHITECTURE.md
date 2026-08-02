# 🏗️ System Architecture & Engineering Blueprint

This document outlines the software architecture, component hierarchy, data flow, and technical specifications for the **Reader (Lokal Manhwa Reader)** application.

---

## 1. Executive System Overview

The application is built as an **offline-first, client-side Single Page Application (SPA)** and **Capacitor Hybrid Mobile App**. It processes, parses, stores, and renders digital comic archives (ZIP, CBZ, and extracted image folders) 100% locally on the user's device without requiring any server backend or external cloud database.

```
+-----------------------------------------------------------------------+
|                           USER INTERFACE                              |
|   React 18 + TypeScript + Tailwind CSS + Framer Motion + Material 3   |
+-----------------------------------------------------------------------+
                                   |
                                   v
+-----------------------------------------------------------------------+
|                    STATE & FEATURE MODULE LAYER                       |
|   useLibrary (Library State)  |  useReader (Reader Engine & Viewport) |
|   useTags (Tag Taxonomy)      |  useReaderSettings (User Config)     |
+-----------------------------------------------------------------------+
                                   |
         +-------------------------+-------------------------+
         |                                                   |
         v                                                   v
+----------------------------------+   +----------------------------------+
| BUSINESS LOGIC & SERVICE LAYER   |   | DATA ACCESS & PERSISTENCE LAYER  |
| - zipService (Parsing & Export)  |   | - Dexie IndexedDB (ManhwaDB)     |
| - sampleComicService (Canvas)    |   | - safeLocalStorage (Preferences) |
| - chapterUtils (Parser)          |   |                                  |
| - colorUtils (Color & Gradients) |   |                                  |
+----------------------------------+   +----------------------------------+
```

---

## 2. Architectural Layers

### 2.1 Presentation Layer (`src/components/`, `src/features/`)
* **Technology**: React 18, Vite, Tailwind CSS, Framer Motion (`motion/react`), Lucide React & Google Material Icons (`src/components/Icon.tsx`).
* **Pattern**: Component Driven Architecture split into global reusable UI components (`src/components`) and feature-isolated modules (`src/features/library`, `src/features/reader`).
* **Gesture & Navigation Control**:
  * **Pinch-to-zoom & Panning**: Custom multi-touch gesture controller in `PinchZoom.tsx` (1x to 5x zoom with finger midpoint focus).
  * **Mobile Back Gesture & Hardware Back Button (`App.tsx`)**: Listens to browser `popstate` events to handle mobile swipe-back gestures gracefully—closing active modals first, exiting the reader screen back to the library second, or popping an **Exit Application Confirmation Modal** ("Konfirmasi Keluar Aplikasi") to prevent accidental app termination.
* **Modal & Overlay Motion Architecture**:
  * **Unified Transition Engine**: All application modals (`EditingPagesModal`, `RecycleBinModal`, `CustomZipModal`, `CoverSelectorModal`, `ChapterInfoModal`, `ManhwaDetailModal`, `LogViewerModal`, and `AlertOverlay`) are wrapped in `AnimatePresence` and hardware-accelerated motion containers (`will-change-transform`).
  * **Smooth Backdrop & Scale Transition**: Features a synchronized fade-in backdrop (`bg-black/85 backdrop-blur-md`) with custom cubic-bezier scale/slide transitions (`scale: 0.95` to `1`, `y: 10` to `0`, `ease: [0.16, 1, 0.3, 1]`) ensuring zero layout layout-shift or visual flickering on modal enter/exit.
* **UI Refinements**: Streamlined dialogs such as `ChapterInfoModal` displaying full date and time added (`manhwa.addedAt`) with clean distraction-free layouts, and `AlertOverlay` styled with top accent theme gradients (`from-orange-500 via-amber-500 to-rose-600`).

### 2.2 State & Feature Management Layer (`src/hooks/`, `src/features/*/hooks/`)
* **Core Hooks**:
  * `useLibrary.ts`: Manages library item listing, multi-tag filtering, number-chip filters, pagination, sorting, import workflows, soft delete (Recycle Bin), custom ZIP downloads, and storage metrics.
  * `useReader.ts`: Manages active comic reader session state, chapter navigation, reading mode (vertical/single/double), bookmarks, and auto-scroll.
  * `useTags.ts`: Handles tag creation, inline renaming, color mapping, custom color history, and tag-binding synchronization.
  * `useReaderSettings.ts`: Manages user display settings, font colors, UI gradient themes, and Screen Wake Lock integration.

### 2.3 Business Logic & Service Layer (`src/services/`, `src/utils/`)
* **`zipService.ts`**: High-performance asynchronous archive parsing and custom ZIP generation using JSZip.
  * **Crash-Free Large Chapter Streaming**: Configured with `compression: 'STORE'` (no redundant re-compression for WebP/JPG/PNG) and `streamFiles: true`. Eliminates CPU overhead and browser Out-Of-Memory (OOM) crashes when packaging 100+ high-resolution images in custom ZIP export operations.
* **`sampleComicService.ts`**: Standalone offline service generating multi-chapter sample comics rendered dynamically via HTML5 Canvas.
* **`chapterUtils.ts`**: Heuristic parser extracting chapter numbers and page indices from complex file paths and naming conventions.
* **`colorUtils.ts`**: Handles hex-to-RGBA conversions, tone brightness calculations, and gradient CSS generator logic.

### 2.4 Data Access & Storage Layer (`src/lib/`, `src/utils/`)
* **`db.ts` (IndexedDB via Dexie)**: Encapsulates all persistent storage operations using the Repository Pattern. Manages relational tables for `manhwas` and `pages` (Binary Blob Storage).
* **`storage.ts` (`safeLocalStorage`)**: Defensive wrapper around Web Storage API with `try-catch` isolation to prevent crashes in sandboxed WebViews or privacy-restricted browsers.

---

## 3. Directory & Module Structure

```
src/
├── App.tsx                      # Root Application Shell, Back-Gesture Routing & Exit Modal
├── main.tsx                     # Entry Point & DOM Mount
├── index.css                    # Tailwind Directives & Global Theme Styles
├── types.ts                     # Global TypeScript Interfaces & Enums
├── components/                  # Shared / Global UI Components
│   ├── Icon.tsx                 # Standardized SVG Icon System
│   ├── Library.tsx              # Main Library Container Screen
│   ├── Reader.tsx               # Main Reader Container Screen
│   ├── PinchZoom.tsx            # Multi-touch Gesture Zoom & Pan Controller
│   ├── MangaPageImage.tsx       # Lazy-loaded Page Displayer with Revocation
│   ├── LongPressTooltip.tsx     # Contextual Tooltip Helper
│   ├── StorageBreakdownModal.tsx# Storage Usage Diagnostics Modal
│   └── Library/                 # Library Sub-Components (Card, Item, Styler)
├── features/                    # Feature-Based Modules (Domain-Driven)
│   ├── library/
│   │   ├── components/          # CustomZipModal, ImportModal, SmartPanel, RecycleBinModal, ChapterInfoModal, etc.
│   │   ├── hooks/               # useLibrary.ts
│   │   └── services/            # sampleComicService.ts
│   └── reader/
│       ├── components/          # ReaderCanvas, ReaderHeader, ReaderSettingsDrawer, etc.
│       └── hooks/               # useReader.ts
├── hooks/                       # Shared Hooks (useReaderSettings, useTags)
├── lib/                         # Core Libraries (db.ts, translations.ts)
├── services/                    # Background Services (zipService.ts)
├── constants/                   # Static Immutable Constants (tagConstants.ts)
└── utils/                       # Pure Helper Functions (chapterUtils, colorUtils, storage)
```

---

## 4. Key Data Flows & Lifecycle Patterns

### 4.1 ZIP Archive Import & High-Performance Custom Export Flow
1. User drops or selects a `.zip`/`.cbz` file in `ImportModal.tsx`.
2. `useLibrary.ts` passes the file object to `processZipFile()` in `zipService.ts`.
3. JSZip parses the central directory without decompressing all images simultaneously into memory.
4. Images are extracted as `Blob` objects and written directly to IndexedDB (`pages` table) in batched transactions.
5. For Custom ZIP Export (e.g. 100+ WebP/PNG pages), JSZip streams data using `{ compression: 'STORE', streamFiles: true }` to guarantee high speed and zero memory crashes.

### 4.2 Page Image Lifecycle & Memory Protection
To prevent browser memory bloat when rendering hundreds of high-resolution comic pages:
1. `MangaPageImage.tsx` fetches the page image `Blob` from IndexedDB.
2. A temporary Object URL is generated via `URL.createObjectURL(blob)`.
3. Image renders inside the viewport using Intersection Observer lazy loading.
4. When the component unmounts or scrolls out of view, `URL.revokeObjectURL(url)` is invoked immediately to release memory.

### 4.3 Soft Delete & Recycle Bin Flow
1. User clicks "Delete" on a comic title.
2. The item's `isRecycled` property is set to `true` with a `recycledAt` timestamp in IndexedDB.
3. A 5-second floating undo toast allows instant cancellation.
4. Recycled items appear in `RecycleBinModal.tsx`, where they can be restored or permanently purged.

### 4.4 Mobile Back Gesture Navigation & Exit Confirmation
1. Upon application mount, a dummy state is pushed into `window.history` to capture browser back swipes or hardware back button actions via `popstate`.
2. If any modal (e.g. Exit Confirmation, Custom Zip, Chapter Info) is open, pressing back closes the modal.
3. If the user is currently reading a comic, pressing back redirects to the library screen and refreshes library state.
4. If the user is on the library screen, pressing back triggers the **Exit Application Confirmation Modal** with `LogOut` icon.

---

## 5. Security & Isolation

* **Sandboxed Environment**: Zero external network requests required for reading or database management.
* **No Remote Executability**: Files are treated as immutable binary blobs (`image/jpeg`, `image/png`, `image/webp`).
* **Origin-Isolated IndexedDB**: Database access is strictly confined to the origin domain and mobile application package (`com.reader.app`).

