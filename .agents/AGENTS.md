# Agen Guidelines & Aturan Pemrograman Proyek (AGENTS.md)

Dokumen ini memuat aturan-aturan pemrograman dan pedoman perilaku agen coding yang wajib dipatuhi selama bekerja di workspace proyek **sentri-web**.

## 🛑 Aturan Pemrograman & Linter

### 1. Pembatasan Tipe Data `any`

- **Aturan**: Dilarang keras menggunakan tipe data `any` dalam bentuk apa pun. Penggunaan `any` akan memicu error pada linter `@typescript-eslint/no-explicit-any`.
- **Solusi**: Gunakan tipe `unknown` atau objek/record terstruktur (misal `Record<string, unknown>`) untuk tipe data yang nilainya dinamis atau tidak diketahui secara pasti.

### 2. Aturan Impor Fitur (no-restricted-imports)

- **Aturan**: Modul di luar suatu direktori fitur (seperti folder mocks handler global) **tidak diizinkan** melakukan impor langsung dari path file internal fitur (contoh: `features/dashboard/types`).
- **Solusi**: Selalu gunakan barrel file `index.ts` di dalam direktori fitur untuk mengekspor jenis/tipe data yang dibutuhkan pihak luar, dan lakukan impor menggunakan path barrel (contoh: `@/features/dashboard`).

### 3. Pengecualian Impor Komponen Halaman (Lazy Loading Router)

- **Aturan**: Komponen Halaman (Pages) **tidak boleh** diekspor melalui barrel file `index.ts` dari direktori fitur untuk kemudian diimpor oleh Router dari barrel tersebut.
- **Solusi**:
  - Router harus mengimpor komponen Page secara langsung dari path file halamannya (contoh: `const DeviceDashboardPage = lazy(() => import('@/features/dashboard/pages/device-dashboard-page'))`) agar mekanisme lazy loading React (`lazy()`) dapat memisahkan bundle halaman secara optimal tanpa memicu pemuatan seluruh modul fitur lain yang tidak dibutuhkan.
  - Setiap file Komponen Halaman (Pages) **wajib menggunakan default export** (`export default function PageName`) agar sintaks import lazy loading di router tetap bersih, konsisten, dan seragam tanpa memerlukan pembungkusan properti tambahan (seperti `.then(m => ({ default: m.PageName }))`).

---

## 📂 Struktur Integrasi Fitur

Setiap fitur baru atau integrasi API harus mematuhi alur standardisasi file berikut:

1. **Types**: Didefinisikan di `src/generated/sentri-api/types/<fitur>.types.ts` dan diekspor melalui index file `src/generated/sentri-api/types/index.ts`.
2. **Services**: Handler request HTTP Axios didefinisikan di `src/generated/sentri-api/services/<fitur>.services.ts` dan diekspor melalui index file `src/generated/sentri-api/services/index.ts`.
3. **Adapters**: Kelas mapping format DTO ke Domain Model didefinisikan di `features/<fitur>/adapters/<fitur>.adapter.ts`.
4. **Hooks**: State & lifecycle data dibungkus dalam custom hook di `features/<fitur>/hooks/*.ts`.
5. **Mock Handlers**: Mocking server-side lokal (MSW) didefinisikan di `src/mocks/handlers/*.handler.ts` dan diregistrasikan di file index handlers.
   - _Aturan Import_: Impor tipe data response/request di mock handler harus merujuk ke path barrel `@/generated/sentri-api/types`.

---

## 📅 Ketentuan Inisialisasi State & Komponen UI

### 1. Default Tanggal 1 Minggu (7 Hari)

- Ketika mengintegrasikan `DateRangePicker` pada halaman/fitur, state filter tanggal (seperti `startDate`/`endDate` atau `dateRange` di `useDatatable`) **harus diinisialisasi secara default menggunakan jangka waktu 1 minggu (7 hari)**.
- Gunakan formula `addDays(new Date(), -7)` untuk mendapatkan hari pertama (dari) dan `new Date()` untuk hari terakhir (sampai).
- Jangan membiarkan default filter bernilai `undefined` atau kosong (Select Date) kecuali ada alasan khusus yang logis.

### 2. Notifikasi Toast (Sonner)

- Batas maksimal toast aktif adalah **5** toast.
- Durasi otomatis tertutup (auto-close duration) adalah **10 detik** (`10000ms`).
