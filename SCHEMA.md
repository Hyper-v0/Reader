# 🗄️ Database Schema & Storage Specification

This document details the complete data models, IndexedDB object stores, memory fallbacks, and local storage configurations used in the **Reader (Lokal Manhwa Reader)** application.

---

## 1. IndexedDB Architecture (`ManhwaReaderDB`)

* **Database Name**: `ManhwaReaderDB`
* **Current Version**: `3`
* **Driver**: Native IndexedDB with asynchronous wrapper in `src/lib/db.ts` (`ManhwaDB`).
* **In-Memory Fallback**: Automatic memory storage fallback if `window.indexedDB` is disabled or blocked by sandboxed iframe security policies.

---

## 2. IndexedDB Object Stores

### 2.1 Object Store: `manhwas`
Stores lightweight metadata, reading progress, cover blobs, timestamps, and chapter indexes for comic titles.

* **Primary Key (`keyPath`)**: `id` (string)

| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique identifier (e.g., `manhwa_1721000000000`) |
| `title` | `string` | Display title of the comic |
| `coverUrl` | `string` | Transient Object URL generated at runtime from `coverBlob` |
| `coverBlob` | `Blob` | Persistent binary Blob of the cover image |
| `addedAt` | `number` | Unix timestamp (ms) when imported (used for sorting and Date/Time display) |
| `lastReadAt` | `number?` | Unix timestamp (ms) of the last reading session |
| `currentPage` | `number` | 1-based index of the user's last read page |
| `totalPages` | `number` | Total count of pages across all chapters |
| `isSample` | `boolean?` | Flag indicating if item was created by the Sample Comic Generator |
| `pagesMetadata` | `Array<PageMeta>`| Array of `{ pageNumber: number, name: string, mimeType: string }` |
| `chapterNames` | `Record<string, string>?` | Map of chapter header labels keyed by `start_<pageNum>` |
| `chapterIndexes`| `Record<string, number>?` | Map of chapter index offsets |
| `hiddenPages` | `number[]?` | Array of page numbers hidden by user in Page Editor Modal |
| `sizeBytes` | `number?` | Cached size calculation of all pages and cover in bytes |
| `deletedAt` | `number?` | Soft delete timestamp ms (presence indicates item is in Recycle Bin) |

### 2.2 Object Store: `pages`
Stores heavy binary page image Blobs separately to keep metadata scans fast.

* **Primary Key (`keyPath`)**: `key` (string, composite key format: `${manhwaId}_${pageNumber}`)

| Field Name | Type | Description |
| :--- | :--- | :--- |
| `key` | `string` | Composite primary key (e.g., `manhwa_123_1`) |
| `manhwaId` | `string` | Parent comic identifier |
| `pageNumber` | `number` | 1-based page sequence number within the comic |
| `name` | `string` | Original file name within the ZIP archive |
| `blob` | `Blob` | Raw binary image data (`image/jpeg`, `image/png`, `image/webp`) |
| `mimeType` | `string` | Image MIME format |

---

## 3. Entity Relationship Diagram (ERD)

```
+-----------------------------------+        +-----------------------------------+
|             manhwas               |        |               pages               |
+-----------------------------------+        +-----------------------------------+
| PK  id: string                    |<------1| PK  key: string (${id}_${pageNum})|
|     title: string                 |        | FK  manhwaId: string              |
|     coverBlob: Blob               |        |     pageNumber: number            |
|     addedAt: number               |        |     name: string                  |
|     lastReadAt?: number           |        |     blob: Blob                    |
|     currentPage: number           |        |     mimeType: string              |
|     totalPages: number            |        +-----------------------------------+
|     pagesMetadata: PageMeta[]     |
|     chapterNames: Map<string,str> |        +-----------------------------------+
|     deletedAt?: number            |        |       safeLocalStorage Keys       |
+-----------------------------------+        +-----------------------------------+
                  |                          | - ManhwaReader_Tags               |
                  |                          | - ManhwaReader_ManhwaTags         |
                  +------------------------->| - ManhwaReader_RecentCustomColors |
                                             | - ManhwaReader_ItemsPerPage       |
                                             | - reader_dock_side & top          |
                                             | - manhwa-reader-settings          |
                                             | - manhwa-reader-theme/bg/font/lang|
                                             +-----------------------------------+
```

---

## 4. Web Storage API (`safeLocalStorage` Key Registry)

All non-binary lightweight preferences and user taxonomy bindings are managed securely via defensive Web Storage wrappers in `src/utils/storage.ts`.

| Storage Key | Data Format | Description |
| :--- | :--- | :--- |
| `ManhwaReader_Tags` | `Array<Tag>` | System and custom tags `{ id, name, color, createdAt }` |
| `ManhwaReader_ManhwaTags` | `Record<manhwaId, tagId[]>` | Mappings between comic titles and assigned tag IDs |
| `ManhwaReader_RecentCustomColors` | `string[]` | Recent custom color palette history in tag manager |
| `ManhwaReader_ItemsPerPage` | `string` | Library grid pagination limit (`'10'`, `'20'`, `'50'`, `'all'`) |
| `reader_dock_side` | `'left'` \| `'right'` | Smart Panel dock screen side position |
| `reader_dock_top` | `string` | Smart Panel vertical offset position (px) |
| `manhwa-reader-settings` | `ReaderSettings` | Reader engine settings (reading mode, zoom, gap, autoscroll) |
| `manhwa-reader-theme` | `string` | Selected UI accent color preset name |
| `manhwa-reader-bg` | `string` | Global background color hex code |
| `manhwa-reader-font` | `string` | Interface font family selection |
| `manhwa-reader-lang` | `'id'` \| `'en'` | Interface language setting (Indonesian / English) |

---

## 5. Transient Runtime & Overlay State Specification

All interactive UI overlays and modals utilize synchronized reactive state parameters to govern lifecycle rendering, backdrop locks, and Framer Motion (`AnimatePresence`) mount/unmount triggers:

| State Variable / Controller | Data Type | Scope / Component | Description |
| :--- | :--- | :--- | :--- |
| `alertState` | `{ isOpen: boolean, message: string }` | `AlertOverlay.tsx` | Global alert notification overlay with Material 3 dark styling |
| `editingPagesChapter` | `ChapterPageItem \| null` | `EditingPagesModal.tsx` | Active chapter state for page reordering, hiding, and deletion |
| `showConfirmDelete` | `boolean` | `EditingPagesModal.tsx` | Confirmation sub-overlay trigger for deleting selected pages |
| `selectedManhwaDetail` | `{ manhwa: Manhwa, pages: PageMeta[] } \| null` | `ManhwaDetailModal.tsx` | Deep directory view state for chapters, pages, and metadata |
| `infoChapter` | `ChapterPageItem \| null` | `ChapterInfoModal.tsx` | Detailed chapter metadata dialog (add date, page counts, indexes) |
| `isCoverSelectorOpen` | `boolean` | `CoverSelectorModal.tsx` | Custom comic cover picker overlay state |
| `customZipChapter` | `ChapterPageItem \| null` | `CustomZipModal.tsx` | Custom chapter ZIP archive builder dialog state |
| `isRecycleBinOpen` | `boolean` | `RecycleBinModal.tsx` | Recycle bin restore and permanent purge modal state |


