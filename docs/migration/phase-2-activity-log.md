# Fase 2 — Pilot Activity Log

Status: selesai pada 2026-09-14.

Dokumen ini mencatat hasil migrasi pilot Activity Log berdasarkan [ADR-0001](../adr/0001-adopt-pragmatic-feature-first-layered-frontend-architecture.md). Migrasi mempertahankan kontrak backend dan perilaku UI yang sudah ada.

## Boundary hasil migrasi

Activity Log sekarang menggunakan empat layer dengan arah dependency yang eksplisit:

- Domain menyimpan read model `ActivityLogEntry` dengan `occurredAt: Date | null`;
- Application mendefinisikan `ActivityLogGateway`, query tertutup, sort field, dan hasil page;
- Infrastructure memiliki endpoint, HTTP gateway, DTO backend, pemetaan parameter, runtime guard, mapper, dan `ActivityLogContractError`;
- Presentation memiliki TanStack Query adapter, table state, constants, screen, dan komponen tabel;
- `composition.ts` hanya merangkai HTTP client dengan gateway dan mengekspos fungsi Application-facing;
- public `index.ts` hanya mengekspor `ActivityLogPage`, dan router mengonsumsi public API tersebut.

Use case tambahan tidak dibuat karena operasi list saat ini tidak memiliki orkestrasi atau policy bisnis. Application port sudah menjadi seam yang cukup dalam tanpa pass-through abstraction.

## Kontrak dan perilaku

- Parameter UI diterjemahkan ke kontrak backend di Infrastructure: pagination, search, sort, dan timestamp.
- Field wajib yang malformed menghasilkan `ActivityLogContractError`.
- Nilai tanggal kosong atau invalid dipetakan menjadi `null` dan dirender sebagai `-`.
- Transport error diteruskan tanpa dibungkus ulang.
- Query key mengikuti `activity-log/list/query` dan pergantian query mempertahankan data sebelumnya melalui `keepPreviousData`.

Perilaku UI legacy yang sengaja dipertahankan:

- initial range adalah rolling tujuh kali 24 jam;
- pencarian tidak memakai debounce;
- perubahan range tidak mereset halaman;
- refetch memakai full table spinner;
- kegagalan request tampil sebagai empty state, bukan error state khusus;
- tombol Filter tetap tampil walaupun belum memiliki opsi;
- heading `Activity Log` tetap muncul pada page dan card.

Daftar ini adalah UI debt terdokumentasi, bukan pola yang harus disalin ke feature lain. Perubahannya memerlukan scope behavior terpisah.

## Pembersihan legacy

Artefak flat lama (`activity-log.api.ts`, `.hooks.ts`, `.query.ts`, `.types.ts`), tabel legacy, dan route wrapper telah dihapus. Konstanta kolom/filter dipindahkan dari shared ke Presentation Activity Log. Endpoint shared yang tidak lagi memiliki consumer juga dihapus.

Manifest [`architecture/legacy-allowlist.json`](../../architecture/legacy-allowlist.json) berubah dari:

- 62 menjadi 58 rule records;
- 11 menjadi 10 legacy feature;
- 0 menjadi 1 migrated feature;
- empat exception Activity Log menjadi nol;
- dua dependency cycle legacy tetap sama dan tidak menyentuh Activity Log.

Checker kini juga memiliki negative policy tests dan aturan untuk:

- feature tidak boleh sekaligus legacy dan migrated;
- migrated feature hanya boleh memiliki root `index.ts`, `composition.ts`, dan empat direktori layer;
- public API migrated hanya boleh mengekspos Presentation;
- composition hanya boleh merangkai Application dan Infrastructure;
- dependency matrix empat layer;
- migrated feature tidak boleh mempertahankan allowlist exception.

Baseline dapat diperbarui secara disengaja dengan `yarn architecture:baseline --migrate=<feature>`. Perubahan jumlah atau identitas violation tanpa pembaruan baseline tetap menggagalkan CI.

## Verifikasi

Verifikasi akhir memakai Node 24.18.1 dan Yarn 1.22.22.

| Command | Hasil | Catatan |
|---|---|---|
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 75/75 test files dan 315/315 tests lulus. Activity Log memiliki 11 tes baru pada mapper, gateway, query adapter, dan screen. |
| `yarn architecture:check` | Lulus | Negative cases lulus; 58 legacy records, 2 legacy cycles, dan 1 migrated feature cocok dengan manifest. |
| `yarn build` | Lulus | 3.969 module; main JavaScript 1.708,35 kB (gzip 493,48 kB). Warning chunk di atas 500 kB tetap sama kategorinya dengan baseline. |

Pada eksekusi full suite pertama, empat tes legacy mengalami timeout ketika proses test berjalan dalam kondisi contention. Diagnosis terarah berikut lulus 15/15:

```sh
yarn test src/components/organisms/established-table/components/filter-sheet.test.tsx src/components/organisms/established-table/established-table.test.tsx src/features/roles/components/role-table.test.tsx src/features/roles/components/role-form-dialog.test.tsx --reporter=verbose
```

Eksekusi ulang suite secara bersih kemudian lulus 315/315. Karena kegagalan tidak dapat direproduksi secara terarah maupun pada clean rerun, kejadian dicatat sebagai test timing flaky berbasis contention; perubahan Fase 2 tidak menambah kegagalan stabil.

## Hasil pilot

Empat layer memberi seam test yang jelas tanpa memerlukan framework tambahan. Boilerplate paling besar berada pada DTO guard dan mapping, tetapi nilainya langsung terlihat: Presentation tidak mengenal Axios atau bentuk response backend, sementara kontrak tanggal invalid menjadi eksplisit. Convention ini layak digunakan sebagai default untuk fase berikutnya, dengan use case hanya ketika ada orkestrasi atau policy nyata.
