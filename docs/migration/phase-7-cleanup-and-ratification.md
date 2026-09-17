# Fase 7 — Cleanup dan Ratifikasi Dokumentasi

> **Status:** Selesai pada 2026-09-16  
> **Scope:** Cleanup compatibility, final architecture enforcement, dependency-cycle removal, dan dokumentasi aktual

## Tujuan

Fase ini menutup migrasi tanpa menambahkan behavior produk baru. Targetnya adalah menghapus bentuk legacy yang tidak lagi memiliki consumer, meratifikasi seluruh feature sebagai migrated, mengosongkan exception arsitektur, serta menjadikan dokumentasi aktual sebagai sumber rujukan operasional.

## Cleanup CDC dan promosi feature

- Facade root `cdc.hooks`, `cdc.constant`, `cdc.types`, `cdc-error`, dan `cdc.utils` dipindahkan serta dinamai berdasarkan tanggung jawab Presentation.
- Page, modal, dan helper dari folder `components` legacy dipindahkan ke `presentation` tanpa mengubah public export route.
- Compatibility barrel `cdc.query` beserta test duplikatnya dihapus setelah dipastikan tidak memiliki consumer produksi.
- Public `src/features/cdc/index.ts` sekarang hanya mengekspor page dari Presentation.
- Default konfigurasi Kafka yang dibutuhkan mapper dipindahkan ke Domain. Presentation mengekspos salinan untuk form, sehingga Infrastructure tidak lagi bergantung pada konstanta UI.
- CDC dipindahkan dari `legacyFeatures` ke `migratedFeatures` setelah typecheck dan architecture policy lulus.

## Penghapusan dependency cycle

Dua cycle terakhir berasal dari internal EstablishedTable yang mengimpor barrel tempat dirinya diekspor dan dari `useTable` yang mengimpor type kembali dari EstablishedTable.

Perbaikannya:

- EstablishedTable, FilterSheet, Pagination, dan TableOptions memakai direct import ke primitive UI yang dibutuhkan;
- type shared memakai direct type import, bukan root barrel;
- `TFilterKey` menjadi generic type lokal pada `useTable`, sehingga shared hook tidak bergantung pada komponen consumer;
- dua cycle allowlist dihapus setelah graph check menyatakan keduanya stale.

Hasil akhirnya adalah 0 dependency cycle tanpa membuat barrel atau abstraction pengganti.

## Enforcement final

- Seluruh delapan bounded context tercatat sebagai migrated feature.
- `legacyFeatures`, `violations`, dan `cycles` pada manifest semuanya kosong.
- `no-restricted-imports` untuk tiap layer telah berlevel error.
- Custom architecture check gagal pada illegal layer direction, cross-feature deep import, platform-to-feature dependency, public API yang salah bentuk, file legacy-shaped dalam migrated feature, atau cycle baru.

## Ratifikasi dokumentasi

- [`../ARCHITECTURE.md`](../ARCHITECTURE.md) ditulis ulang agar menjelaskan implementasi feature-first berlayer, composition root, routing/policy, alur data, public API, dan guardrail aktual.
- [`../ARCHITECTURE-SNAPSHOT.md`](../ARCHITECTURE-SNAPSHOT.md) tidak diubah dan tetap menjadi rekaman kondisi pra-migrasi.
- [`../FRONTEND-ARCHITECTURE-PLAN.md`](../FRONTEND-ARCHITECTURE-PLAN.md) dipertahankan sebagai decision history dan statusnya berubah menjadi adopted.

## Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `npm run architecture:check` | Lulus | 0 legacy rule violations, 0 legacy cycles, 8 migrated features. |
| `npm run lint` | Lulus | Tidak ada warning atau error. |
| `npm test -- --reporter=dot src/features/cdc src/components/organisms/established-table src/shared/hooks/use-table.test.ts` | Lulus | 43 test files dan 209 tests. |
| `npm test -- --reporter=dot` | Lulus | 113 test files dan 420 tests. |
| `npm run build` | Lulus | 4.057 modules; main JavaScript 1.749,23 kB (gzip 503,42 kB). Warning chunk di atas 500 kB tetap merupakan optimization concern, bukan kegagalan build. |

## Status akhir

Fase 7 dan rangkaian migrasi Fase 0–7 dinyatakan selesai. Perubahan arsitektur berikutnya harus diperlakukan sebagai evolusi arsitektur normal dan memperbarui ADR/dokumentasi bila keputusan dasarnya berubah.
