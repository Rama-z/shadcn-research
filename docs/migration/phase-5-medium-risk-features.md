# Fase 5 — Feature Berisiko Sedang

Status: selesai pada 2026-09-16. Slice 5.1 Data Quality, Slice 5.2 Dashboard, dan Slice 5.3 Metadata selesai pada 2026-09-15; Slice 5.4 Reference selesai pada 2026-09-16.

Dokumen ini mencatat keputusan, audit awal, urutan slice, serta hasil migrasi feature berisiko sedang berdasarkan [ADR-0001](../adr/0001-adopt-pragmatic-feature-first-layered-frontend-architecture.md). Setiap feature dimigrasikan sebagai slice deployable dan diverifikasi secara independen; Fase 5 tidak dikerjakan sebagai satu perubahan besar.

## Keputusan lintas slice

- Urutan kerja tetap Data Quality, Dashboard, Metadata, lalu Reference.
- Setiap feature menjadi slice atau pull request independen. Architecture allowlist diperbarui setelah slice tersebut selesai, bukan sekaligus pada akhir Fase 5.
- Dashboard tetap menjadi feature tersendiri. Pemakaian endpoint dan metrik Data Quality tidak otomatis menjadikannya bagian dari bounded context Data Quality.
- Migrasi mempertahankan product behavior, tetapi correctness defect yang terbukti boleh diperbaiki bila perubahan tersebut kecil, memiliki regression test, dan dicatat eksplisit.
- Perubahan UX atau semantik produk yang tidak diperlukan untuk menegakkan boundary dipisahkan dari migrasi.
- Typed Application gateway menjadi jalur akses data. Pass-through use case tidak dibuat untuk operasi read-only tanpa orkestrasi atau policy.
- Domain cukup berupa immutable model ketika istilah bisnis stabil tetapi tidak memiliki invariant kompleks. Class entity dan folder kosong tidak dibuat.
- Raw DTO, response envelope, Axios error, dan detail validasi tidak boleh diterima Presentation.
- Consumer eksternal hanya mengimpor public API feature. Global compatibility barrel tanpa consumer dihapus.

## Audit awal

### Data Quality

- Feature read-only dan hanya memiliki consumer eksternal pada route.
- DTO, Domain/Application model, response envelope, serta Presentation type bercampur di flat `*.types.ts`.
- Query adapter mengimpor API secara langsung dan raw envelope dibaca oleh hook/component.
- Type record, kolom, dan filter feature tersebar di global `src/types` serta `src/shared` walaupun tidak memiliki consumer lintas feature.
- `keepPreviousData` dapat menampilkan row tab lama menggunakan kolom tab baru.
- Empty filter Timeliness dan Validity salah menggunakan bentuk Completeness sehingga membawa key `rule` yang tidak berlaku.
- Kegagalan list dan region tidak dibedakan dari hasil kosong.

### Dashboard

- Feature read-only dengan dua endpoint summary Data Quality dan consumer eksternal hanya pada router.
- DTO mentah mencapai Presentation dan query adapter mengimpor API secara langsung.
- Transformasi dataset chart tetap merupakan Presentation mapping; tidak ditemukan kebutuhan pass-through use case atau Domain entity tambahan.
- Kontrak malformed dataset, timestamp invalid, duplicate metric, dan panjang series yang berbeda harus diputuskan sebelum Slice 5.2.

### Metadata

- Detail memakai aggregate ID yang tidak stabil dan hanya mencari data pada page pertama berukuran 10.
- Pagination server diabaikan lalu content page pertama dipaginate kembali di client.
- Add, edit, dan delete hanya mengubah local React state walaupun UI menyerupai operasi persisten.
- Vocabulary `type` dan `source` berbeda antara payload, filter, dan form.
- Navbar bergantung langsung pada internal Metadata untuk fallback breadcrumb.
- Scope CRUD, canonical identity, pagination, dan vocabulary harus diputuskan sebelum Slice 5.3.

### Reference

- Feature read-only tetapi memiliki beberapa varian network, endpoint search, bulk filter, dan infinite filter.
- DTO, endpoint mapping, query lifecycle, debounce, dan option aggregation masih bercampur dalam struktur flat.
- Slice 5.4 harus mempertahankan pemisahan Integrated CAM dan Configuration Management sebagai Presentation subarea serta menghindari pass-through use case.

## Slice 5.1 — Data Quality

### Boundary dan model

- `CompletenessRecord`, `TimelinessRecord`, dan `ValidityRecord` menjadi immutable Domain model dengan discriminator `DataQualityKind`.
- `DataQualityGateway` mendefinisikan capability `list` dan `listRegions` beserta query, sort, filter, dan page result yang typed.
- Tidak dibuat use case penerus karena flow hanya membaca satu gateway tanpa authorization atau orkestrasi Application.
- Infrastructure memvalidasi envelope dan setiap entry menggunakan Zod. Unknown field diabaikan, sedangkan malformed envelope atau satu malformed entry menggagalkan seluruh page.
- Response list dipetakan menjadi discriminated `DataQualityPage`; response region dipetakan menjadi plain string list.

### Failure dan retry

- `DataQualityFailure` memiliki kind `forbidden`, `transient`, dan `contract`.
- HTTP 403 diterjemahkan menjadi `forbidden`; contract validation menjadi `contract`; kegagalan transport lain menjadi `transient`.
- Detail Axios dan Zod berhenti di Infrastructure.
- Presentation melakukan satu automatic retry hanya untuk `transient`. `forbidden` dan `contract` tidak dicoba ulang otomatis.
- List error ditampilkan inline dengan manual retry. Region error bersifat nonfatal: tabel tetap tersedia, filter region tidak memiliki opsi, dan retry ditampilkan terpisah.

### Query dan state Presentation

- TanStack Query tetap menjadi Presentation Adapter dan query key memuat typed application query.
- Page result membawa `kind`. Placeholder hanya dipertahankan bila previous dan next query memiliki kind yang sama.
- Pergantian tab mengosongkan incompatible rows, mereset page, search, sort, dan filter, tetapi mempertahankan date range serta rows-per-page.
- Default date range tetap dari awal hari lokal sampai waktu saat ini untuk mempertahankan behavior production.
- Wire contract lama dipertahankan: `smartSearch`, `sortBy`, dan `sortDir` tetap dikirim sebagai string kosong ketika tidak aktif; filter terpilih tetap dikirim sebagai comma-separated value.
- Konfigurasi tab, tooltip, kolom, dan filter sekarang dimiliki Presentation Data Quality. Timeliness dan Validity tidak lagi memiliki filter `rule` milik Completeness.

### Public API dan ownership

- `DataQualityPage` diekspor melalui `features/data-quality/index.ts` dan router hanya mengonsumsi public API tersebut.
- Wrapper `routes/data-quality-page.tsx` serta export Data Quality dari global `features/index.ts` dihapus.
- Flat legacy API, query, hook, types, dan component dihapus setelah consumer berpindah.
- Type record di `src/types` serta kolom/filter Data Quality di `src/shared` dipindahkan kembali ke feature. Primitive `EstablishedTable`, `useTable`, dan shared table types tetap shared.

### Correctness defect yang diperbaiki

- Row dari tab sebelumnya tidak dapat dirender menggunakan kolom tab berikutnya.
- Empty filter Timeliness dan Validity tidak lagi membawa `rule`.
- Malformed response tidak lagi diterima secara diam-diam berdasarkan TypeScript assertion.
- Transport/contract failure tidak lagi disamarkan sebagai hasil kosong.

### Perubahan architecture manifest

- `data-quality` dipindahkan dari `legacyFeatures` ke `migratedFeatures`.
- Tiga exception Fase 5 dihapus:
  - `src/features/index.ts -> src/features/data-quality/components/data-quality-table.tsx`;
  - `src/routes/data-quality-page.tsx -> src/features/data-quality/components/data-quality-table.tsx`;
  - `src/features/data-quality/data-quality.query.ts -> src/features/data-quality/data-quality.api.ts`.
- Manifest turun dari 17 menjadi 14 legacy rule violation, tetap memiliki 2 legacy dependency cycle, dan sekarang mencatat 4 migrated feature.

### Verifikasi akhir Slice 5.1

| Command | Hasil | Catatan |
|---|---|---|
| `yarn architecture:check` | Lulus | 14 legacy violations, 2 legacy cycles, 4 migrated features. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test src/features/data-quality` | Lulus | 5/5 test files dan 16/16 tests. |
| `yarn test` | Lulus | 82/82 test files dan 324/324 tests. |
| `yarn build` | Lulus | 3.992 modules; main JavaScript 1.723,06 kB (gzip 497,57 kB). Warning chunk di atas 500 kB tetap debt baseline. |

## Slice 5.2 — Dashboard

### Boundary dan interface

- Dashboard tetap menjadi feature tersendiri walaupun endpoint dan metrik backend berada di area Data Quality.
- `DashboardDailySummary` dan `DashboardPeriodicSummary` menjadi immutable Domain read model.
- Application mengekspos interface kecil `DashboardGateway` dengan `getDailySummary()` dan `getPeriodicSummary(query)`.
- Query periodic hanya menerima `category`, `fromTimestamp`, dan `toTimestamp`; bentuk backend `category: string[]`, `minTimestamp`, dan `maxTimestamp` disembunyikan oleh Infrastructure adapter.
- Tidak dibuat pass-through use case karena dua operasi hanya membaca satu remote dependency tanpa policy atau orkestrasi Application.
- Module mempertahankan locality: caller dan test tidak lagi mengetahui response envelope maupun field DTO `labels` dan `value`.

### Contract dan failure

- Infrastructure memvalidasi daily dan periodic response menggunakan Zod lalu menghapus transport envelope.
- Seluruh metric summary, timestamp, dan chart value wajib berupa finite number. Timestamp juga wajib dapat direpresentasikan sebagai JavaScript `Date`.
- Unknown response fields diabaikan.
- Missing atau unknown metric dataset, duplicate normalized label, dan panjang series yang berbeda tetap ditoleransi untuk mempertahankan perilaku chart existing. Presentation masih memilih dataset terakhir untuk duplicate label dan menghasilkan `undefined` ketika series lebih pendek daripada timestamp list.
- `DashboardFailure` memiliki kind `forbidden`, `transient`, dan `contract`. HTTP 403 dipetakan menjadi `forbidden`, validation failure menjadi `contract`, dan transport failure lain menjadi `transient`.
- TanStack Query melakukan satu automatic retry hanya untuk `transient`.

### Presentation behavior

- Seluruh chart mapping, metric label normalization, tick thinning, zoom, pan, series visibility, date-range state, theme, dan display-time formatting tetap berada di Presentation.
- Manual refresh tetap menjalankan daily dan periodic refetch secara bersamaan.
- `isFetching` tetap mengendalikan skeleton pada initial load maupun background/manual refetch. Perilaku ini dipertahankan sebagai characterization, bukan diubah dalam migration slice.
- Daily `dataUpdatedAt` tetap menjadi sumber label last-updated dan diformat menggunakan locale/timezone browser.
- Flat hooks, constants, types, dan components dipindahkan ke `presentation/`; API dan query module lama dihapus setelah interface baru digunakan.

### Public API dan architecture manifest

- Router sekarang mengimpor `DashboardPage` melalui `features/dashboard/index.ts`.
- `dashboard` dipindahkan dari `legacyFeatures` ke `migratedFeatures`.
- Dua exception Fase 5 dihapus:
  - `src/routes/router.tsx -> src/features/dashboard/components/dashboard-page.tsx`;
  - `src/features/dashboard/dashboard.query.ts -> src/features/dashboard/dashboard.api.ts`.
- Type placeholder `TDashboardData` yang tidak memiliki consumer dihapus dari global `src/types`.
- Manifest turun dari 14 menjadi 12 legacy rule violation, tetap memiliki 2 legacy dependency cycle, dan sekarang mencatat 5 migrated feature.

### Testing dan verifikasi Slice 5.2

- Test API/query shallow diganti dengan test melalui interface HTTP gateway, mapper, dan injected query adapter.
- Mapper test mencakup envelope removal, DTO field translation, malformed metric/value/timestamp, serta contract tolerance untuk unknown dataset dan unequal series length.
- Existing Presentation tests tetap mencakup summary cards, trend state, loading, empty response, manual refresh, filter, chart rendering, responsive ticks, zoom, pan, pointer capture, dan series visibility.

| Command | Hasil | Catatan |
|---|---|---|
| `yarn architecture:check` | Lulus | 12 legacy violations, 2 legacy cycles, 5 migrated features. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test src/features/dashboard` | Lulus | 10/10 test files dan 36/36 tests. |
| `yarn test` | Lulus | 83/83 test files dan 322/322 tests. |
| `yarn build` | Lulus | 3.997 modules; main JavaScript 1.723,59 kB (gzip 498,68 kB). Warning chunk di atas 500 kB tetap debt baseline. |

## Slice berikutnya

### Slice 5.3 — Metadata

#### Boundary dan interface

- `MetadataGroup`, `MetadataCategory`, `MetadataRow`, dan `MetadataReference` menjadi immutable Domain read model.
- Application mengekspos satu interface `MetadataGateway.listCatalog({ search })` karena caller membutuhkan katalog lengkap, bukan detail transport pagination.
- HTTP adapter memuat page pertama dengan size 10, membaca `totalPages`, lalu memuat seluruh page tersisa secara paralel dan menggabungkannya sebelum mengembalikan katalog.
- Mekanisme page, size, endpoint, response envelope, alias field, grouping, serta deduplication menjadi implementation detail Infrastructure.
- Pass-through use case tidak dibuat karena orkestrasi pagination dapat disembunyikan sepenuhnya oleh adapter pada interface remote yang sama.

#### Contract, mapping, dan identity

- Envelope pagination divalidasi menggunakan Zod. `content` harus berupa array record; page, size, total, dan last harus memiliki tipe yang valid.
- Unknown envelope dan entry fields tetap diabaikan.
- Mapper mempertahankan compatibility terhadap dua bentuk entry yang telah memiliki characterization: flat metadata references dan already-grouped entry dengan nested categories/rows.
- Alias payload yang telah digunakan production tetap dinormalisasi di Infrastructure; Presentation tidak lagi memiliki pengetahuan raw response.
- Aggregate row ID tidak lagi memakai ID reference pertama. ID dibuat deterministik dari normalized group dan row identifier, misalnya `pm-ran--huawei-4g`, sehingga tidak berubah akibat urutan page atau sort.
- Reference tetap dideduplikasi berdasarkan reference ID backend. Category ID dibuat dari group dan normalized category name, bukan posisi array.
- Direct detail sekarang mencari pada katalog lengkap, bukan hanya sepuluh record page pertama.

#### Failure, search, dan Presentation

- `MetadataFailure` memiliki kind `forbidden`, `transient`, dan `contract`; detail Axios dan Zod berhenti di Infrastructure.
- TanStack Query mencoba ulang satu kali hanya untuk failure `transient`.
- Overview dan detail membedakan request failure dari empty/not-found state dan menyediakan manual retry.
- Backend search diberi debounce 400 ms. Client filtering tetap segera merespons input menggunakan placeholder katalog sebelumnya.
- Overview, detail, filter sheet, fixtures, dan local draft state berada di Presentation.
- Add, edit, dan delete belum memiliki endpoint backend dalam repo. Perilaku tersebut dipertahankan sebagai local draft, tetapi halaman dan confirmation dialog sekarang menyatakan secara eksplisit bahwa perubahan tidak dikirim ke backend dan hilang saat reload.
- Vocabulary draft `source` dan `type` yang belum konsisten dengan read contract dicatat sebagai product debt; tidak dinormalisasi secara spekulatif tanpa kontrak mutation.

#### Breadcrumb dan public API

- Metadata tidak lagi diekspor ke Navbar untuk fallback lookup.
- Store `metadata-breadcrumb-store` diganti dengan dynamic breadcrumb store feature-neutral di `shared/presentation` yang hanya mengenal `path` dan `label`.
- Metadata Presentation mempublikasikan label untuk path detail; Navbar hanya mengonsumsi generic path/label seam dan memakai `Metadata Detail` sebagai fallback saat direct load belum selesai.
- Router mengimpor `MetadataPage` dan `MetadataDetailPage` melalui `features/metadata/index.ts`.
- Endpoint dan filter constants Metadata yang tidak memiliki consumer lintas feature dipindahkan dari shared ke ownership feature atau dihapus.
- Flat API, query, hooks, types, dan components dihapus setelah seluruh consumer berpindah.

#### Correctness defect yang diperbaiki

- Katalog tidak lagi berhenti pada page backend pertama.
- Aggregate route ID stabil terhadap perubahan urutan record.
- Direct detail dapat menemukan row dari page backend lanjutan.
- Error request tidak lagi terlihat sebagai katalog kosong atau item not-found.
- Search tidak lagi mengirim request baru pada setiap keystroke.
- Local-only CRUD tidak lagi mengklaim menyimpan atau menghapus data backend secara permanen.
- Navbar tidak lagi memiliki dependency ke internal Metadata atau fixture fallback.

#### Architecture manifest dan verifikasi Slice 5.3

- `metadata` dipindahkan dari `legacyFeatures` ke `migratedFeatures`.
- Lima exception Fase 5 dihapus: dua edge Navbar ke mapper Metadata, dua deep import router ke screen, dan satu edge query Presentation ke flat API.
- Manifest turun dari 12 menjadi 7 legacy rule violation, tetap memiliki 2 legacy dependency cycle, dan sekarang mencatat 6 migrated feature.

| Command | Hasil | Catatan |
|---|---|---|
| `yarn architecture:check` | Lulus | 7 legacy violations, 2 legacy cycles, 6 migrated features. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test src/features/metadata src/components/layout/navbar.test.tsx` | Lulus | 7/7 test files dan 24/24 tests. |
| `yarn test` | Lulus | 85/85 test files dan 328/328 tests. |
| `yarn build` | Lulus | 4.004 modules; main JavaScript 1.723,90 kB (gzip 498,64 kB). Warning chunk di atas 500 kB tetap debt baseline. |

#### Debt yang sengaja ditunda

- Mutation Metadata membutuhkan kontrak endpoint, authorization, persistence semantics, dan vocabulary kanonis sebelum dapat dipindahkan dari local draft ke Application use cases.
- Server-side sort/filter selain keyword belum memiliki consumer nyata pada screen Metadata.
- Jika ukuran katalog tumbuh besar, strategi load-all perlu diganti dengan server pagination atau dedicated detail endpoint berdasarkan observability data production.

## Slice 5.4 — Reference

### Boundary dan interface

- `Reference2GRecord`, `Reference4GRecord`, `Reference5GRecord`, dan `CmZteRecord` menjadi immutable Domain read model. Discriminator lowercase `ReferenceNetwork` menyelaraskan vocabulary Application dengan endpoint backend tanpa mengekspos URL.
- Application mengekspos `ReferenceGateway` dengan empat capability yang digunakan UI: `listNetwork`, `listCmZte`, `listNetworkFilter`, dan `listCmZteFilter`.
- Variasi filter per network dikunci melalui `ReferenceFilterKeyByNetwork`; caller tidak dapat meminta `gnodebId` untuk network 2G atau filter lain yang tidak berlaku.
- Helper bulk-filter dan convenience helper khusus 2G dihapus karena tidak memiliki consumer produksi. Pass-through use case tidak dibuat karena semua operasi hanya membaca satu gateway tanpa policy atau orkestrasi lintas dependency.
- Query tabel shared diterjemahkan oleh Presentation adapter menjadi `ReferenceListQuery`; Application tidak mengetahui `TTableQueryParams` maupun bentuk state `useTable`.

### Contract, mapping, dan failure

- Infrastructure menyembunyikan empat endpoint search/filter, pemetaan suffix `site-id`, `enodeb-id`, `gnodeb-id`, `ne-id`, serta anomali wire-contract `ggsmCell -> ggsn-cell`.
- Wire contract list lama dipertahankan: `keyword`, `date`, `page`, `size`, gabungan `sort`, `minTimestamp`, `maxTimestamp`, serta filter comma-separated tetap dikirim dengan bentuk yang sama.
- Envelope page, setiap record network/CM-ZTE, dan filter page divalidasi menggunakan Zod. Unknown field diabaikan; malformed envelope atau entry menggagalkan request sebagai contract failure.
- DTO dan transport envelope dipetakan menjadi `ReferenceNetworkPage`, `CmZtePage`, dan `ReferenceFilterPage`; Presentation tidak lagi membaca `response.data.data`.
- `ReferenceFailure` membedakan `forbidden`, `transient`, dan `contract`. HTTP 403 menjadi `forbidden`, validation failure menjadi `contract`, dan transport failure lain menjadi `transient`.
- TanStack Query mencoba ulang satu kali hanya untuk failure `transient`. List error ditampilkan inline dengan manual retry.

### Presentation behavior dan ownership

- Integrated CAM dan Configuration Management tetap menjadi dua Presentation subarea terpisah.
- Debounce pencarian filter 400 ms, infinite-query pagination, deduplication opsi, dan load-more lifecycle tetap berada di Presentation.
- Placeholder row network hanya dipertahankan ketika discriminator network sama. Pergantian 2G/4G/5G mereset state tabel dan tidak dapat merender row network sebelumnya dengan kolom network baru.
- Tipe record Reference dipindahkan dari global `src/types`. Kolom, empty filter, dan filter option dipindahkan dari `src/shared` ke Presentation Reference; primitive tabel dan `useTable` tetap shared.
- Label filter placeholder 2G yang sebelumnya tidak sesuai (`NE Name`, `NE Type`, `Rules`, `Category`) dinormalisasi menjadi `Site ID`, `LAC`, `CI`, dan `NE ID` sesuai key serta endpoint aktual.

### Public API dan architecture manifest

- Router mengimpor `ReferencePage` melalui `features/reference/index.ts`; wrapper `routes/reference-page.tsx` dan global compatibility barrel `features/index.ts` dihapus.
- Flat API, query, hook, types, component, serta test lama dihapus setelah consumer berpindah ke struktur berlayer.
- `reference` dipindahkan dari `legacyFeatures` ke `migratedFeatures`.
- Dua exception Fase 5 dihapus:
  - `src/features/index.ts -> src/features/reference/components/reference-table.tsx`;
  - `src/features/reference/reference.query.ts -> src/features/reference/reference.api.ts`.
- Manifest turun dari 7 menjadi 5 legacy rule violation. Kelima violation tersisa seluruhnya milik CDC/Fase 6; dua legacy dependency cycle tetap dijadwalkan untuk Fase 7.

### Testing dan verifikasi Slice 5.4

- Mapper test mencakup penghapusan envelope, discriminator network, CM-ZTE/filter page mapping, malformed envelope, dan malformed entry.
- HTTP gateway test mengunci endpoint/suffix dan wire parameters list/filter.
- Query dan component test mengunci retry policy, next-page calculation, same-network placeholder, public subarea switching, refresh, serta reset row yang tidak kompatibel.

| Command | Hasil | Catatan |
|---|---|---|
| `yarn architecture:check` | Lulus | 5 legacy violations, 2 legacy cycles, 7 migrated features; tidak ada exception Fase 5. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test src/features/reference` | Lulus | 7/7 test files dan 14/14 tests. |
| `yarn test` | Lulus | 88/88 test files dan 330/330 tests. |
| `yarn build` | Lulus | 4.008 modules; main JavaScript 1.726,51 kB (gzip 499,22 kB). Warning chunk di atas 500 kB tetap debt baseline. |

### Debt yang sengaja ditunda

- Vendor filter masih memakai tiga opsi statis karena backend filter endpoint vendor tidak ditemukan dalam kontrak repo.
- `date` tetap dikirim sebagai alias `maxTimestamp` untuk compatibility dengan wire contract existing; semantik endpoint perlu dikonfirmasi sebelum dinormalisasi.
- Disabled range picker yang tidak terlihat dipertahankan agar slice tidak mengubah layout/behavior produk; penghapusannya merupakan cleanup Presentation terpisah.

## Syarat selesai Fase 5

- Data Quality, Dashboard, Metadata, dan Reference tercatat sebagai migrated feature.
- Tidak ada exception dengan `removalPhase: "Fase 5"`.
- Consumer eksternal hanya menggunakan public API masing-masing feature.
- Presentation tidak mengimpor Infrastructure atau flat API module.
- Application dan Domain bebas dari React, TanStack, Axios, browser API, dan toast.
- Seluruh correctness change memiliki regression test.
- Architecture check, lint, full test suite, dan production build lulus setelah slice terakhir.

Seluruh syarat di atas terpenuhi pada 2026-09-16. Fase 5 dinyatakan selesai; pekerjaan migrasi berikutnya adalah Fase 6 CDC berdasarkan use-case slice.
