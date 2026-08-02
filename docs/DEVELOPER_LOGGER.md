# Developer Log Viewer Architecture & Usage Documentation

Dokumentasi komprehensif mengenai **In-App Developer Log Viewer** untuk pemantauan, analisis bug, dan pengujian aplikasi secara langsung dari dalam perangkat.

---

## 1. Logger Architecture

Sistem logging menggunakan arsitektur **Singleton Logger Service** (`src/services/loggerService.ts`).

Semua aktivitas aplikasi dikirimkan ke satu titik terpusat dan secara otomatis didistribusikan ke:
1. **Console (Development)**: Menggunakan `console.trace`, `console.debug`, `console.log`, `console.warn`, `console.error`.
2. **Ring Buffer Storage**: Penyimpanan memori sementara berkapasitas maksimum 5.000 entri.
3. **In-App Log Viewer UI**: Tampilan visual real-time terintegrasi di dalam aplikasi.

### Struktur Entri Log (`LogEntry`)

```typescript
export interface LogEntry {
  id: string;                  // Unique identifier (timestamp + counter)
  timestampFormatted: string;  // Waktu lokal (e.g. "04:15:22.345")
  dateFormatted: string;       // Tanggal lokal (e.g. "2026-07-29")
  isoTimestamp: string;        // Standard ISO 8601
  timeRaw: number;             // Epoch time (ms) untuk sorting & filtering
  level: LogLevel;             // TRACE | DEBUG | INFO | WARN | ERROR | FATAL
  module: LogModule;           // App | Database | Library | Import | Reader | Cache | Image | Settings | Performance
  functionName: string;        // Nama fungsi / konteks
  message: string;             // Pesan log utama
  metadata?: Record<string, any>; // Metadata terstruktur
  stack?: string;              // Stack trace (jika ada error)
}
```

---

## 2. Ring Buffer Storage

Untuk mencegah kebocoran memori (*memory leak*) pada penggunaan aplikasi yang lama:
* Memori log menggunakan strategi **Ring Buffer** (*FIFO - First In, First Out*).
* Kapasitas maksimum: **5.000 log**.
* Jika batas maksimum tercapai, log yang paling lama akan dihapus secara otomatis dari memori.

---

## 3. Security & Sensitive Data Masking

Semua data sensitif secara otomatis disensor (*masked*) sebelum disimpan ke memori atau ditampilkan di UI:

* **Kunci sensitif yang disensor**:
  `password`, `pass`, `token`, `accessToken`, `refreshToken`, `oauthToken`, `secret`, `cookie`, `session`, `auth`, `authorization`, `key`, `apiKey`, `credential`.
* **Sensor nilai**:
  Setiap metadata yang mengandung kunci sensitif digantikan dengan nilai `"***MASKED_SENSITIVE_DATA***"` atau sensor berbasis pola.

---

## 4. Development vs Production Mode

### Mode Pengembang (Development Mode)
* Semua level log dicatat dan ditampilkan (`TRACE`, `DEBUG`, `INFO`, `WARN`, `ERROR`, `FATAL`).
* Dapat diaktifkan melalui gestur **7 kali tekan pada nomor build** (`BUILD NO: v 1.0.0`) di menu Settings -> Developer.

### Mode Produksi (Production Mode)
* `TRACE` secara otomatis diabaikan.
* `DEBUG` hanya aktif jika mode pengembang dibuka.
* `INFO`, `WARN`, `ERROR`, dan `FATAL` tetap disimpan secara aman di dalam ring buffer untuk kepentingan analisis masalah (*troubleshooting*).

---

## 5. Log Filter & Realtime Search

### Pencarian Realtime (*Realtime Search*)
Filter pencarian bekerja secara seketika (*realtime*) untuk mencari teks pada:
* `module`
* `functionName`
* `message`
* `level`
* `metadata` (JSON keyword)

### Multi-Filter
Dapat menggabungkan filter berdasarkan:
* **Level**: TRACE, DEBUG, INFO, WARN, ERROR, FATAL
* **Module**: App, Database, Library, Import, Reader, Cache, Image, Settings, Performance

---

## 6. Export & Copy

Pengguna dapat mengekspor atau menyalin log langsung dari perangkat:

### Format Ekspor
* **JSON**: File bernama `reader-log-YYYY-MM-DD-HH-mm.json`
* **TXT**: File bernama `reader-log-YYYY-MM-DD.txt`

### Fungsi Salin Papan Klip (*Clipboard*)
* **Copy Selected Log**: Menyalin entri log tunggal lengkap dengan metadata dan stack trace.
* **Copy All Logs**: Menyalin seluruh daftar log yang saat ini disaring.

---

## 7. Global Exception & Rejection Handling

Logger Service secara otomatis menangkap seluruh error runtime yang tidak tertangani melalui window listeners:
* `window.addEventListener('error')`: Menangkap Unhandled Script Errors.
* `window.addEventListener('unhandledrejection')`: Menangkap Unhandled Promise Rejections.

---

## 8. Memory Overload & Crash Persistence (ZIP Downloads)

Proses pembuatan file ZIP untuk bab besar (*custom ZIP / batch download*) dapat mengonsumsi memori (RAM) yang cukup besar.

Untuk memastikan error saat aplikasi mengalami *memory overload* atau *crash* tercatat:
1. **Persistent LocalStorage Buffer**: Setiap kali log dicatat (`logger.info`, `logger.error`, `logger.fatal`), 500 log terbaru secara instan disinkronkan ke `localStorage` (`manhwa-reader-logs-ringbuffer`).
2. **Instant Flushing**: Jika terjadi `RangeError`, `QuotaExceededError`, atau *ArrayBuffer allocation failure* saat mengompresi gambar, `logger.fatal` dipanggil dengan detail stack trace dan metadata ukuran file sebelum proses dihentikan.
3. **Survivor Logs**: Ketika peramban me-refresh atau memulihkan tab yang crash, log penyebab *overload* dari sesi sebelumnya tetap tersimpan di `localStorage` dan langsung dimuat kembali ke In-App Developer Log Viewer.
