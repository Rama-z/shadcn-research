# Fase 1 — Baseline dan guardrail

Status: selesai pada 2026-09-14.

Dokumen ini mencatat baseline sebelum perubahan, hasil akhir Fase 1, serta guardrail yang melindungi migrasi berdasarkan [ADR-0001](../adr/0001-adopt-pragmatic-feature-first-layered-frontend-architecture.md).

## Toolchain

- Node.js: major version 24 LTS; verifikasi akhir menggunakan v24.18.1.
- Yarn: 1.22.22.
- Versi dikunci melalui `.nvmrc`, `package.json#engines`, dan `package.json#packageManager`.
- Jenkins memvalidasi Node major 24 dan Yarn 1.22.22 sebelum instalasi dependency.

## Baseline sebelum perubahan

| Command | Hasil | Catatan |
|---|---|---|
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Gagal | 274/317 test lulus; 43 failure pada 9 file karena global Web Storage eksperimental Node 26 menghalangi `localStorage` jsdom. |
| `yarn build` | Lulus | Main JavaScript 1.708,43 kB (gzip 493,47 kB); terdapat warning chunk di atas 500 kB. |

Diagnosis direproduksi pada Node 26.7.0. Menonaktifkan Web Storage eksperimental Node membuat jsdom kembali menjadi pemilik browser storage dan menghasilkan 317/317 test lulus sebelum penghapusan generic data provider.

## Baseline arsitektur

Manifest machine-readable berada di [`architecture/legacy-allowlist.json`](../../architecture/legacy-allowlist.json). Baseline berisi:

- 62 rule records yang mewakili 51 edge dependency unik;
- 41 deep import menuju internal feature;
- 13 dependency dari Presentation legacy ke module `*.api.ts`;
- 8 dependency dari platform/shared ke feature;
- 2 dependency cycle legacy;
- 11 legacy feature dan 0 migrated feature.

Setiap exception mencatat `ruleId`, importer (`from`), target dependency (`to`), alasan, dan fase penghapusan. Checker juga menolak allowlist yang stale, cycle baru atau meluas, feature baru yang tidak didaftarkan sebagai migrated, dan exception pada feature yang sudah dimigrasikan.

## Perubahan Fase 1

- Menambahkan custom architecture checker berbasis TypeScript compiler API dan core ESLint rules untuk layer baru.
- Membuat public `index.ts` tipis dengan explicit named exports pada seluruh 11 feature.
- Menghapus `DataProvider`, `useCrud`, dan shared `useForm` beserta test khususnya karena tidak memiliki consumer production.
- Memindahkan `CrudFilter` dan `CrudSort` ke `src/types/crud-query.ts` karena keduanya masih digunakan utility production.
- Membuat satu `QueryClient` di app composition root dan memberikan instance yang sama ke React provider serta router factory.
- Menambahkan lint, test, architecture check, dan build sebagai quality gate Jenkins.
- Menetapkan konvensi untuk kode baru dan feature yang dimigrasikan: kebab-case; `.constants.ts`; hook `useX`; query key `<feature>Keys`; factory `<feature>QueryOptions`; named public exports; colocated test; dan extensionless import.

## Baseline setelah perubahan

Quality gate dijalankan berurutan menggunakan Node 24.18.1 dan Yarn 1.22.22:

| Command | Hasil | Catatan |
|---|---|---|
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 71/71 test files dan 304/304 tests lulus. Tiga belas test yang hilang hanya menguji generic provider/hooks yang dihapus. |
| `yarn architecture:check` | Lulus | 62 legacy records, 2 legacy cycles, dan 0 migrated feature cocok dengan manifest. |
| `yarn build` | Lulus | 3.964 module; main JavaScript 1.706,77 kB (gzip 492,75 kB). Warning chunk di atas 500 kB tetap menjadi baseline. |

Fase 1 tidak mengubah flow auth/session selain memberikan `QueryClient` yang sama kepada provider dan router. Duplikasi session check tetap menjadi scope Fase 3. Optimasi bundle juga berada di luar scope fase ini; fase berikutnya tidak boleh memperburuk warning tanpa keputusan yang eksplisit.

Pemeriksaan Prettier tambahan terhadap seluruh `src` menemukan 42 file legacy yang belum mengikuti konfigurasi format saat ini. Seluruh artefak yang dibuat atau diubah pada Fase 1 lolos Prettier; file legacy tersebut tidak diformat massal agar perubahan arsitektur tetap mudah direview.
