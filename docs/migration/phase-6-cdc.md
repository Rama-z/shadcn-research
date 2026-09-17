# Fase 6 — CDC berdasarkan use-case slice

Status: selesai. Design tree diratifikasi pada 2026-09-16 dan seluruh Slice 6.0 sampai 6.8 diselesaikan pada hari yang sama.

Dokumen ini mencatat keputusan dan urutan migrasi CDC berdasarkan [ADR-0001](../adr/0001-adopt-pragmatic-feature-first-layered-frontend-architecture.md). CDC tetap tercatat sebagai legacy feature sampai seluruh slice selesai; setiap slice harus deployable, tidak boleh menambah architecture violation, dan diverifikasi secara independen.

## Keputusan lintas slice

- Migrasi dilakukan sebagai vertical use-case slice, bukan pemindahan seluruh file atau form sekaligus.
- Correctness defect yang terbukti boleh diperbaiki bila memiliki regression test dan dicatat eksplisit. Perubahan UX atau kontrak backend spekulatif tetap dipisahkan.
- Port Application dibuat kecil berdasarkan capability: read, runtime status, connector command, connection test, dan SSL upload. Satu gateway besar tidak dibuat di muka.
- TanStack Query, query key, cache invalidation, toast, dan state tampilan tetap menjadi Presentation concern.
- Raw DTO, response envelope, Axios/Zod error, dan `FormData` berhenti di Infrastructure. Kafka Connect config key yang menjadi bahasa konfigurasi CDC juga dipakai oleh pure security policy Domain; wire mapping dan backend envelope tetap milik Infrastructure.
- CDC tetap berada di `legacyFeatures` sampai seluruh Presentation-to-API dependency lama hilang dan consumer eksternal hanya memakai public API.
- Setiap slice wajib lulus targeted CDC tests, architecture check, lint, full test suite, dan production build.

## Kontrak target

### Read model dan identity

- Endpoint list dimodelkan sebagai immutable `ConnectorRelationship`, bukan table row. Source-only atau destination-only valid selama minimal satu nama connector tersedia; placeholder `-` dibuat di Presentation.
- Identity relationship diturunkan secara deterministik dari source, destination, dan topic yang dinormalisasi. Duplicate relationship dipertahankan dan diberi occurrence suffix; data tidak dideduplikasi tanpa aturan produk.
- Detail lineage menolak duplicate node identity dan dangling edge sebagai contract failure. Unknown node type tetap diterima sebagai `unknown`.
- `connectUrl` kosong atau whitespace dinormalisasi menjadi `undefined`; parameter dan query key memakai bentuk kanonis yang sama.

### Failure dan retry

- Failure taxonomy minimal adalah `forbidden`, `not-found`, `transient`, `contract`, dan `timeout` untuk workflow menunggu.
- Envelope dan seluruh entry divalidasi di Infrastructure. Satu entry malformed menggagalkan response, bukan dibuang diam-diam.
- Read query mencoba ulang satu kali hanya untuk `transient`. Error list/detail dibedakan dari empty/not-found dan menyediakan manual retry. Stale data dapat tetap terlihat ketika background refresh gagal.
- Route detail mempertahankan path source/destination, tetapi membutuhkan search parameter `connector`. Parameter yang hilang menampilkan invalid-navigation state dan tidak memakai nama connector contoh.

### Status dan connector actions

- Status menyimpan nilai mentah dan bentuk normal `running | paused | failed | unassigned | unknown`.
- Domain policy menentukan aksi yang tersedia: running dapat pause; paused dapat resume; failed/unassigned dapat restart; unknown tidak boleh menjalankan state transition. Edit/delete mengikuti policy yang disepakati.
- List dan detail memakai policy/controller yang sama. Optimistic status override dihapus; status baru hanya ditampilkan setelah dikonfirmasi backend melalui invalidation/refetch.
- Delete kembali ke list hanya setelah backend mengonfirmasi sukses.

### Connection test, SSL, dan secret

- Hasil connection test terikat pada fingerprint input. Perubahan host, port, credential, SSL, atau security field mereset hasil menjadi idle.
- Kafka test tanpa payload dipertahankan sebagai compatibility contract dan dinamai sesuai kemampuan aktual, misalnya `testConfiguredKafkaService`. Form-specific Kafka test menunggu kontrak backend.
- Batas ukuran, extension, dan target SSL menjadi pure policy; Presentation menangani interaksi file dan Infrastructure menangani multipart request.
- Secret edit memakai intent `unchanged | replace | remove`; secret existing tidak dihydrate ke form atau ditampilkan dalam log/error. `remove` hanya tersedia jika didukung backend.

### Polling dan lifecycle mutation

- Workflow create Kafka menunggu maksimal 60 detik dengan interval satu detik.
- Workflow menerima `AbortSignal`; modal close, unmount, atau pembatalan pengguna menghentikan polling. Forbidden/contract failure berhenti segera, transient failure dapat dicoba ulang sampai timeout.
- Create/update yang mungkin sudah diterima server tidak boleh diklaim batal. Modal menampilkan pending state dan meminta konfirmasi sebelum ditutup.
- Form tetap memakai teknologi existing. Controller/state machine dipisahkan per workflow dan UI dipecah per step; universal dynamic form engine tidak dibuat.

## Urutan slice

1. **6.0 — Characterization dan seam preparation**: kunci behavior list/detail, lepaskan routing CDC dari shared table, hapus implementasi form lama tanpa consumer, dan gunakan public feature API.
2. **6.1 — List dan detail connector**: Domain read model, read gateway, DTO validation/mapping, query adapter, typed failure, dan stable identity.
3. **6.2 — Runtime status dan connector actions**: status normalization, Domain action policy, command gateway, serta controller bersama list/detail.
4. **6.3 — Connection testing**: typed test command, input fingerprint, dan compatibility Kafka service test.
5. **6.4 — SSL upload**: pure validation policy, upload gateway, cancellation, dan reusable Presentation field.
6. **6.5 — Source create/edit**: availability, edit hydration, typed command, Infrastructure config mapping, dan step decomposition.
7. **6.6 — Destination database/ClickHouse create/edit**: source read dependency, JDBC mapping, typed command, dan step decomposition.
8. **6.7 — Kafka create/edit**: security normalization, secret intent, typed config mapping, serta bounded polling workflow.
9. **6.8 — Guideline decomposition**: typed static content modules, navigation/filter hook, dan Presentation components tanpa Domain/Application ceremony.

## Slice 6.0 — Characterization dan seam preparation

### Perubahan

- CDC Presentation sekarang membentuk link detail source/destination beserta search parameter `connector`. `EstablishedTable` tidak lagi mengetahui route CDC atau key kolom connector.
- Variant shared `connectorLink` dihapus; renderer khusus tetap menjadi milik feature CDC.
- Router mengonsumsi `CDCConnectorPage`, `CDCConnectorDetailPage`, dan `GuidelinePage` melalui public API `features/cdc`.
- Dua modal lama `add-connector-modal.tsx` dan `add-destination-connector-modal.tsx`, test UI-nya, hook controller, type, serta constant khususnya dihapus setelah static import audit membuktikan tidak ada consumer produksi.
- Komentar yang keliru bahwa modal database-aware belum aktif diperbaiki; modal tersebut memang dipakai oleh list dan detail.

### Characterization dan correctness

- Test screen list mengunci link detail, local search, urutan sort-sebelum-pagination, create modal, refresh, dan loading behavior saat modal terbuka.
- Request failure list sekarang berbeda dari empty table dan menyediakan manual retry.
- Detail tanpa search parameter `connector` sekarang menampilkan invalid-navigation state dan tidak melakukan detail request. Fallback connector hardcoded dihapus.
- Existing tests tetap mengunci loading/error/empty lineage, flow inspection, serta connector action success paths. Failure taxonomy dan retry policy lengkap tetap menjadi tanggung jawab Slice 6.1/6.2.

### Batas slice

- `cdc.api.ts`, `cdc.query.ts`, serta Presentation-to-API imports belum dimigrasikan; dua violation tersebut sengaja tersisa untuk slice berikutnya.
- Global CDC table model dan shared CDC column/filter ownership dipindahkan pada Slice 6.1 bersama read model agar tidak membuat boundary setengah jadi.
- Polling Kafka, optimistic detail status, form payload mapping, SSL policy, dan secret handling belum diubah pada Slice 6.0.

### Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `yarn test src/features/cdc src/components/organisms/established-table/established-table.test.tsx` | Lulus | 12/12 test files dan 96/96 tests. |
| `yarn architecture:check` | Lulus | 2 legacy violations, 2 legacy cycles, dan 7 migrated features. Tiga deep-import exception CDC dihapus. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 87/87 test files dan 323/323 tests. Penurunan 1 file/7 tests berasal dari penghapusan modal legacy tanpa consumer. |
| `yarn build` | Lulus | 4.009 modules; main JavaScript 1.727,21 kB (gzip 497,59 kB). Warning chunk di atas 500 kB tetap debt baseline. |

Slice 6.0 dinyatakan selesai dan menjadi seam untuk migrasi read flow pada Slice 6.1.

## Slice 6.1 — List dan detail connector

### Boundary dan interface

- Read flow sekarang memakai immutable Domain model `ConnectorRelationship` dan `ConnectorLineage`; model tersebut tidak membawa table row, Axios response, atau raw backend envelope.
- Application mengekspos port kecil `CdcReadGateway` dengan hanya dua capability: `listRelationships` dan `getLineage`. Tidak ada pass-through use case atau gateway CDC serbaguna.
- Infrastructure mengimplementasikan port tersebut melalui `cdcReadGateway`, lalu composition root menyuntikkan implementasinya ke query adapter Presentation.
- Test kontrak dijalankan melalui interface gateway sehingga detail parsing, alias field, dan HTTP client tidak bocor ke consumer.

### Validasi, mapping, dan identity

- Zod memvalidasi envelope serta setiap entry list/detail. Field backend yang tidak dikenal diabaikan, sedangkan response malformed menjadi `contract` failure dan tidak berubah diam-diam menjadi empty state.
- Relationship source-only atau destination-only tetap valid; entry tanpa keduanya ditolak. Placeholder tampilan tetap dibentuk di Presentation.
- Identity row berasal dari komposit source, destination, dan topic yang dinormalisasi. Relationship duplikat dipertahankan dengan occurrence suffix yang deterministik, bukan memakai array index atau deduplikasi implisit.
- Mapper lineage menolak duplicate node identity dan dangling edge. Node type yang belum dikenal tetap diterima sebagai `unknown` sambil mempertahankan raw type untuk tampilan dan diagnosis.
- `connectUrl` kosong atau whitespace dinormalisasi menjadi `undefined`; bentuk kanonis yang sama dipakai oleh request parameter dan query key. `connect_url` tidak dikirim ketika nilainya tidak tersedia.

### Failure, query, dan state UI

- Axios, Zod, dan response envelope diterjemahkan menjadi typed failure `forbidden`, `not-found`, `transient`, atau `contract` sebelum keluar dari Infrastructure.
- Read query mencoba ulang satu kali hanya untuk failure `transient`; failure lain berhenti segera. List dan detail menyediakan manual retry.
- Error list tetap berbeda dari empty state. Detail membedakan not-found dari kegagalan lain, sementara invalid navigation tanpa parameter connector tetap ditangani sebelum query dijalankan.
- Data lama tetap ditampilkan dengan warning ketika background refresh gagal, sehingga refresh error tidak menghapus lineage atau relationship yang masih berguna.

### Ownership dan cleanup

- CDC Presentation sekarang memiliki view model table, formatter, column configuration, filter definition, dan query key untuk read flow.
- Global CDC table model dan shared constant khusus CDC dihapus. Shared table tidak kembali mengetahui bentuk data atau route CDC.
- Method list/detail serta mapper lama di `cdc.api.ts` dihapus dan test read lama diganti oleh test di seam `CdcReadGateway`.
- Query dan API legacy untuk runtime status, command, config, polling, form payload, dan SSL tetap ada untuk slice berikutnya. Karena dua file legacy itu masih diimpor pada tingkat module, jumlah architecture violation tetap dua meskipun read operation-nya sudah bermigrasi.
- CDC tetap tercatat sebagai legacy feature sampai seluruh slice selesai dan public boundary-nya bebas dari dependency lama.

### Correctness yang diperbaiki

- Unsuccessful atau malformed response tidak lagi terlihat sebagai daftar kosong.
- Identity relationship tidak lagi bergantung pada posisi array.
- Relationship tanpa connector, duplicate lineage node, dan dangling lineage edge ditolak sebagai contract failure.
- Query key detail memakai input yang sudah dinormalisasi sehingga variasi whitespace tidak membuat cache entry berbeda.
- Background error tidak lagi mengganti stale data dengan layar error penuh.

### Dampak arsitektur

- Manifest tetap mencatat 2 legacy violations, 2 legacy cycles, dan 7 migrated features. Dua violation tersisa berasal dari status/config/command path yang dijadwalkan untuk slice berikutnya, bukan read operation yang baru.
- Penghapusan shared filter khusus CDC memperkecil salah satu legacy cycle dari enam anggota menjadi empat tanpa menambah cycle atau exception baru.

### Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `yarn test src/features/cdc` | Lulus | 13/13 test files dan 100/100 tests, termasuk gateway contract, query retry, serta stale/not-found UI state. |
| `yarn architecture:check` | Lulus | 2 legacy violations, 2 legacy cycles, dan 7 migrated features; tidak ada violation baru. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 89/89 test files dan 331/331 tests. |
| `yarn build` | Lulus | 4.017 modules; main JavaScript 1.732,03 kB (gzip 498,80 kB). Warning chunk di atas 500 kB tetap debt baseline. |

Slice 6.1 dinyatakan selesai. Pekerjaan berikutnya adalah Slice 6.2 runtime status dan connector actions; status policy, command gateway, dan controller bersama list/detail belum dicampurkan ke slice ini.

## Slice 6.2 — Runtime status dan connector actions

### Domain status dan action policy

- Runtime state memiliki bentuk normal `running | paused | failed | unassigned | unknown` sambil mempertahankan raw state dari backend untuk diagnosis dan tampilan.
- Satu Domain policy menentukan transition yang tersedia: `running` dapat pause, `paused` dapat resume, `failed` dan `unassigned` dapat restart, sedangkan `unknown` tidak menawarkan transition.
- Edit dan delete tetap tersedia pada semua state. Delete bukan optimistic transition dan tetap membutuhkan konfirmasi pengguna.
- Policy yang sama dipakai oleh action menu list dan detail; kedua layar tidak lagi menebak aksi dari perbandingan string masing-masing.

### Runtime dan command interface

- Application memiliki dua port kecil: `CdcRuntimeStatusGateway.getStatus` dan `CdcConnectorCommandGateway.execute`. Transport method, endpoint, response envelope, serta Axios failure tetap tersembunyi di Infrastructure.
- Application command controller memvalidasi action terhadap confirmed raw state sebelum meneruskannya ke gateway. Transition yang tidak valid menghasilkan `CdcConnectorCommandRejected` tanpa request backend.
- Infrastructure memvalidasi runtime status serta command envelope dengan Zod, menormalisasi connector/task state, mengubah task ID menjadi string stabil, dan menormalisasi target connector serta `connectUrl`.
- Failure runtime/command diterjemahkan menjadi `forbidden`, `not-found`, `transient`, atau `contract`; detail Axios/Zod dan pesan backend mentah tidak keluar dari Infrastructure.

### Presentation controller dan query

- Satu Presentation controller digunakan list dan detail untuk menjalankan command, menampilkan toast, serta menginvalidasi list, seluruh lineage, dan status connector terkait.
- Runtime query memakai canonical target pada query key dan wire request, selalu stale, mencoba ulang satu kali hanya untuk transient failure, serta menyediakan manual retry pada status popover.
- List dan detail hanya merender transition yang diizinkan policy. Pending label berasal dari command yang benar-benar sedang berjalan.
- Optimistic status override dihapus. Setelah pause/resume/restart berhasil, UI menunggu invalidation/refetch agar state berikutnya berasal dari backend.
- Detail melakukan navigasi kembali ke list hanya setelah delete dikonfirmasi berhasil oleh gateway. Kegagalan delete mempertahankan pengguna pada halaman detail.

### Ownership dan cleanup

- Runtime model, policy, status gateway, command gateway, controller, query adapter, dan hook sekarang berada pada layer CDC yang sesuai.
- Status serta action function lama di `cdc.api.ts`, empat mutation hook lama, legacy query status, dan DTO/type campuran terkait dihapus.
- Test API/hook lama untuk status/action diganti oleh test pada Domain policy, Application controller, HTTP gateway, runtime query, Presentation controller, serta layar list/detail.
- Config query, create/update form command, connection test, SSL, availability, dan polling masih memakai `cdc.api.ts`; dua module-level architecture violation tetap ada sampai slice terkait selesai.

### Correctness yang diperbaiki

- State backend yang tidak dikenal tidak lagi dianggap dapat dipause; state tersebut dinormalisasi menjadi `unknown` dan tidak memiliki transition.
- Restart tidak lagi tersedia tanpa syarat pada connector running atau paused.
- List dan detail tidak lagi menampilkan status hasil tebakan segera setelah command sukses.
- Command yang tidak sesuai state ditolak sebelum network request.
- `connect_url` kosong tidak lagi dikirim pada runtime status atau command request.
- Delete detail tidak lagi menavigasi sebelum backend mengonfirmasi keberhasilan.

### Dampak arsitektur

- Manifest tetap mencatat 2 legacy violations, 2 legacy cycles, dan 7 migrated features; tidak ada violation atau exception baru.
- Kedua violation CDC tersisa berada pada module legacy yang masih melayani config/form workflow. Runtime status dan connector command tidak lagi bergantung pada function API lama.

### Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `yarn test src/features/cdc` | Lulus | 18/18 test files dan 121/121 tests. |
| `yarn architecture:check` | Lulus | 2 legacy violations, 2 legacy cycles, dan 7 migrated features; tidak ada violation baru. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 94/94 test files dan 352/352 tests. |
| `yarn build` | Lulus | 4.026 modules; main JavaScript 1.733,89 kB (gzip 499,45 kB). Warning chunk di atas 500 kB tetap debt baseline. |

Slice 6.2 dinyatakan selesai. Pekerjaan berikutnya adalah Slice 6.3 connection testing; input fingerprint dan compatibility Kafka service test belum dicampurkan ke slice ini.

## Slice 6.3 — Connection testing

### Fingerprint dan lifecycle hasil test

- Domain menyediakan deterministic connection-test fingerprint berdasarkan field bernama yang diurutkan. Fingerprint berbentuk hash dan tidak membawa username, password, path sertifikat, atau nilai input mentah.
- Database fingerprint mencakup database type, host, raw port, database/service name, username, password, SSL toggle/mode, serta path certificate/key. Kafka fingerprint mencakup bootstrap servers, security protocol, SASL mechanism/credential, mTLS toggle, truststore, keystore, key password, dan endpoint identification.
- Hasil `connected` atau `failed` hanya berlaku untuk fingerprint yang diuji. Perubahan connection field secara otomatis menghasilkan state `idle` tanpa imperative reset yang tersebar di form hook.
- Fingerprint request disimpan ketika test dimulai. Bila input berubah ketika request masih berjalan, success atau failure lama diabaikan dan tidak menampilkan toast atau mengesahkan input baru.

### Application command dan gateway

- Application mengekspos typed database test input dengan raw port string, melakukan trim/normalization, dan memvalidasi integer port dalam rentang 1–65535 sebelum melewati gateway seam.
- Port `CdcConnectionTestGateway` memiliki dua capability eksplisit: `testDatabase` dan `testConfiguredKafkaService`.
- Nama Kafka capability sengaja mencerminkan kontrak backend aktual: endpoint `/cdc/api/kafka/test` tidak menerima payload form. Test form-specific tidak disimulasikan di frontend dan tetap menunggu kontrak backend.
- Infrastructure memvalidasi connection response envelope dengan Zod dan menerjemahkan hasil menjadi typed failure `validation`, `rejected`, `forbidden`, `transient`, atau `contract`.
- Backend error detail dan transport error tidak diteruskan mentah. Presentation hanya menerima pesan failure yang sudah disanitasi.

### Integrasi Presentation

- Source, database destination, dan ClickHouse memakai Presentation connection-test controller yang sama untuk state `idle | testing | connected | failed`.
- Kafka destination memakai controller yang sama, tetapi menjalankan compatibility test terhadap Kafka service yang dikonfigurasi dashboard.
- Step completion tetap membutuhkan hasil test yang sukses dan masih cocok dengan fingerprint input saat ini.
- Upload SSL atau perubahan credential/security otomatis mengubah fingerprint dan membatalkan validitas hasil sebelumnya.
- Copy Kafka di UI diperbaiki: UI tidak lagi mengklaim bahwa current form values dikirim ke endpoint compatibility tersebut.

### Ownership dan cleanup

- Connection-test input, command, failure, gateway, DTO schema, HTTP adapter, fingerprint, serta Presentation controller sekarang berada pada layer CDC yang sesuai.
- Function `testCdcDatabaseConnection` dan `testCdcKafkaConnection`, mutation hook pass-through, serta response/payload type campuran di module legacy dihapus.
- Test lama pada API/mutation seam diganti dengan test Domain fingerprint, Application command, HTTP gateway, Presentation lifecycle, dan form integration.
- SSL upload sendiri tetap legacy dan menjadi scope Slice 6.4; dua architecture violation masih berasal dari config/form/SSL/create-update workflow yang belum selesai.

### Correctness yang diperbaiki

- Port non-numeric, kosong, nol, atau di atas 65535 ditolak sebelum request backend.
- Perubahan password, host/port, SSL certificate, atau Kafka security input tidak lagi membiarkan status `connected` lama tetap valid.
- Respons request lama tidak lagi dapat mengubah input baru menjadi `connected`.
- Failure backend tidak lagi berpotensi menampilkan raw credential/transport detail.
- Kafka compatibility test tidak lagi direpresentasikan sebagai test terhadap konfigurasi form yang sedang diisi.

### Dampak arsitektur

- Manifest tetap mencatat 2 legacy violations, 2 legacy cycles, dan 7 migrated features; tidak ada violation atau exception baru.
- Connection testing tidak lagi bergantung pada `cdc.api.ts`. Dependency legacy yang tersisa akan diperkecil mulai Slice 6.4 SSL upload.

### Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `yarn test src/features/cdc` | Lulus | 22/22 test files dan 142/142 tests. |
| `yarn architecture:check` | Lulus | 2 legacy violations, 2 legacy cycles, dan 7 migrated features; tidak ada violation baru. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 98/98 test files dan 373/373 tests. |
| `yarn build` | Lulus | 4.031 modules; main JavaScript 1.736,12 kB (gzip 500,18 kB). Warning chunk di atas 500 kB tetap debt baseline. |

Slice 6.3 dinyatakan selesai. Pekerjaan berikutnya adalah Slice 6.4 SSL upload; validation policy, cancellation, multipart gateway, dan reusable Presentation field belum dicampurkan ke slice ini.

## Slice 6.4 — SSL upload

### Domain policy dan Application command

- Domain menjadi sumber tunggal batas 1 MiB, tujuh extension yang telah didukung (`jks`, `p12`, `pfx`, `pem`, `crt`, `cer`, `key`), delapan target upload, serta field SSL kanonis.
- Validasi extension bersifat case-insensitive dan ukuran tepat 1 MiB tetap diterima. File terlalu besar, extension yang tidak didukung, dan target yang tidak dikenal menghasilkan alasan validasi eksplisit.
- Application mengekspos port kecil `CdcSslUploadGateway` dan command upload. Command selalu menjalankan pure policy sebelum melewati gateway sehingga pemanggilan non-UI tidak dapat melewati aturan file.
- Failure upload memiliki taxonomy `validation`, `cancelled`, `rejected`, `forbidden`, `transient`, dan `contract`.

### Infrastructure multipart gateway

- Infrastructure sendiri yang membentuk `FormData`, memasang field `file` dan `target`, serta mengirim request ke `/cdc/api/ssl/upload` dengan `AbortSignal` yang sama.
- Response envelope divalidasi dengan Zod. Path hasil upload di-trim; response gagal, path kosong, dan envelope malformed dibedakan sebagai rejected atau contract failure.
- Pesan backend, Axios error, dan detail validasi schema tidak keluar dari adapter. Presentation hanya menerima failure yang telah disanitasi.

### Reusable Presentation field dan cancellation

- `SslFileUploadField` tetap menjadi field bersama untuk source PostgreSQL, destination PostgreSQL/ClickHouse, dan Kafka truststore/keystore, tetapi validasi inline-nya sekarang memakai Domain policy.
- Setiap field menerima target eksplisit dan meneruskan `AbortSignal` melalui form handler, Application command, gateway, hingga Axios.
- Field memiliki pending state lokal agar interaksi segera terkunci, termasuk ketika parent state belum sempat render ulang.
- Upload aktif dibatalkan ketika field di-unmount. Hasil request yang telah dibatalkan tidak lagi mengubah nama file/error lokal dan cancellation tidak menghasilkan toast error palsu ketika modal ditutup.

### Ownership dan cleanup

- Kontrak policy, upload port/command, DTO schema, HTTP adapter, composition root, dan Presentation mutation hook kini berada pada layer CDC yang sesuai.
- Implementasi `uploadCdcSslFile`, response type transport, dan test multipart lama di `cdc.api.ts` dihapus; kontraknya digantikan oleh test pada Domain, Application, Infrastructure, dan public field behavior.
- `cdc.hooks.ts` masih legacy karena availability serta create/update workflow belum dimigrasikan. Dua architecture violation karena itu tetap ada sampai slice form berikutnya.

### Correctness yang diperbaiki

- Programmatic upload sekarang tunduk pada validasi yang sama dengan file picker, bukan hanya mengandalkan validasi komponen.
- Envelope sukses tanpa path tidak lagi diperlakukan sebagai upload berhasil.
- Menutup modal tidak lagi membiarkan multipart request berjalan tanpa consumer.
- Rejection backend dan transport failure tidak lagi dapat membocorkan raw backend detail melalui toast.

### Dampak arsitektur

- Manifest tetap mencatat 2 legacy violations, 2 legacy cycles, dan 7 migrated features; tidak ada violation atau exception baru.
- SSL upload tidak lagi bergantung pada function API legacy. Dependency lama yang tersisa berada pada availability serta create/update form workflow.

### Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `yarn test src/features/cdc` | Lulus | 26/26 test files dan 159/159 tests, termasuk policy, command, multipart contract, cancellation, dan modal integration. |
| `yarn architecture:check` | Lulus | 2 legacy violations, 2 legacy cycles, dan 7 migrated features; tidak ada violation baru. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 102/102 test files dan 390/390 tests. |
| `yarn build` | Lulus | 4.036 modules; main JavaScript 1.738,23 kB (gzip 500,71 kB). Warning chunk di atas 500 kB tetap debt baseline. |

Slice 6.4 dinyatakan selesai. Pekerjaan berikutnya adalah Slice 6.5 source create/edit; availability, edit hydration, typed command, Infrastructure config mapping, dan decomposition per step belum dicampurkan ke slice ini.

## Slice 6.5 — Source create/edit

### Domain model dan Application command

- Domain memiliki jenis source database kanonis, pemetaan connector class dua arah, `CdcSourceDraft`, dan typed create/update command.
- Application menyediakan satu port `CdcSourceGateway` dengan tiga capability source yang kohesif: load edit draft, check PostgreSQL name availability, dan save source command.
- Command menormalisasi connector, publication, dan slot name sebelum melewati gateway serta menolak nama kosong sebagai validation failure.
- Failure source memiliki taxonomy `validation`, `rejected`, `forbidden`, `not-found`, `transient`, dan `contract`.

### Infrastructure config mapping

- Adapter HTTP menangani kontrak config backend berbentuk nested maupun flat, endpoint availability, serta wire contract create dan update.
- Mapper menjadi satu-satunya pemilik transformasi source settings: connector class, default `publication.autocreate.mode`, normalisasi SSL PostgreSQL, penghapusan `topic.prefix`, dan kompatibilitas password edit.
- Stored database password dipisahkan dari settings yang dirender. Field password edit selalu kosong; replacement hanya dikirim ketika pengguna mengisinya, sedangkan nilai lama dipertahankan secara terisolasi untuk kontrak update backend saat ini.
- Seluruh envelope divalidasi dengan Zod. Backend message, Axios detail, dan schema detail tidak diteruskan mentah ke Presentation.

### Presentation availability dan hydration

- Source edit memakai query key khusus `source-draft`, sehingga cache draft source tidak bertabrakan dengan generic connector config yang masih dipakai destination.
- Query hydration meneruskan cancellation dari TanStack Query dan selalu refetch ketika modal edit dibuka.
- Publication dan slot availability tetap memiliki debounce 500 ms, tetapi sekarang memakai typed command serta `AbortController`; perubahan nama atau unmount menghentikan request lama.
- Create dan update memakai satu save mutation. Invalidation list dan seluruh lineage tetap ditahan satu detik untuk mempertahankan behavior backend publication yang telah dikarakterisasi.

### Step decomposition

- Render orchestration modal tidak lagi memuat seluruh percabangan step inline. Identity, connection, scope, dan capture masing-masing memiliki Presentation module dengan interface kecil.
- Implementasi database-specific yang sudah ada tetap digunakan di balik empat interface step tersebut; tidak dibuat dynamic form engine baru.
- Alur preview, confirmation, connection-test requirement, availability conflict, reset, dan unsaved-change guard tidak berubah.

### Ownership dan cleanup

- Availability, source config hydration, source save command, connector-class mapping, serta config normalization kini berada pada layer CDC yang sesuai.
- Function legacy `checkCdcSlotAvailability`, `checkCdcPublicationAvailability`, `createCdcSourceConnector`, dan `updateCdcSourceConnector` beserta DTO campurannya telah dihapus dari `cdc.api.ts`.
- Generic config query tetap dipertahankan untuk destination Slice 6.6/6.7. `cdc.hooks.ts` masih menjadi orchestrator form gabungan sampai destination workflow dipindahkan.

### Correctness yang diperbaiki

- Stored database password tidak lagi dimasukkan ke value input password atau preview edit.
- Source draft dan destination config tidak lagi berbagi cache entry dengan bentuk data yang berbeda.
- Request availability lama dibatalkan ketika input berubah atau field di-unmount, sehingga hasil stale tidak dapat menimpa nama terbaru.
- Response malformed dan unsuccessful tidak lagi diterima sebagai config kosong atau save sukses.

### Dampak arsitektur

- Manifest tetap mencatat 2 legacy violations, 2 legacy cycles, dan 7 migrated features; tidak ada violation atau exception baru.
- Source create/edit tidak lagi bergantung pada function API legacy. Dependency lama yang tersisa berada pada destination database/ClickHouse dan Kafka create/edit workflow.

### Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `yarn test src/features/cdc` | Lulus | 30/30 test files dan 169/169 tests, termasuk mapper, command, HTTP gateway, source query, hook, dan modal integration. |
| `yarn architecture:check` | Lulus | 2 legacy violations, 2 legacy cycles, dan 7 migrated features; tidak ada violation baru. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 106/106 test files dan 400/400 tests. |
| `yarn build` | Lulus | 4.043 modules; main JavaScript 1.741,81 kB (gzip 501,62 kB). Warning chunk di atas 500 kB tetap debt baseline. |

Slice 6.5 dinyatakan selesai. Pekerjaan berikutnya adalah Slice 6.6 destination database/ClickHouse create/edit; source read dependency, JDBC mapping, typed command, dan decomposition per step belum dicampurkan ke slice ini.

## Slice 6.6 — Destination database/ClickHouse create/edit

### Domain model dan Application boundary

- Domain sekarang memiliki jenis destination database kanonis, draft edit database/Kafka yang terdiskriminasi, serta typed create/update command untuk JDBC dan ClickHouse.
- Application mengekspos port destination kecil dengan dua capability: `loadDraft` dan `save`. Command menormalisasi nama connector serta menolak nama kosong sebelum transport.
- Draft Kafka sengaja hanya dipertahankan sebagai compatibility branch untuk modal gabungan; security normalization, secret intent, save command, dan polling Kafka tetap menjadi scope Slice 6.7.

### Infrastructure config dan payload mapping

- HTTP gateway memvalidasi response config nested/flat dan save envelope dengan Zod, lalu memetakan create ke endpoint sink dan update ke endpoint config sink.
- Mapper Infrastructure menjadi pemilik transformasi JDBC PostgreSQL, MySQL, MariaDB, SQL Server, dan Oracle, termasuk query option, SSL PostgreSQL, schema/table target, serta default write policy.
- ClickHouse memakai mapper yang sama untuk `topic2TableMap`, connection settings, SSL file, dan default client version.
- Stored password database/ClickHouse dipisahkan sebagai `retainedPassword`; password tidak masuk state form atau preview, tetapi tetap tersedia untuk connection test dan update tanpa memaksa pengguna mengisi ulang.

### Source read dependency dan Presentation

- Pilihan source serta detail topic/table destination sekarang dibaca melalui CDC read model, bukan query transport khusus form. Source dipilih berdasarkan identity yang tepat sebelum fallback berdasarkan kind.
- Destination edit memakai query key `destination-draft`, mendukung cancellation, dan selalu refetch ketika modal dibuka.
- Create/update database dan ClickHouse memakai satu typed save mutation dengan invalidation list dan lineage yang mempertahankan delay kompatibilitas satu detik.
- Orkestrasi modal database tidak lagi memuat seluruh percabangan inline. Identity dan dispatcher per-step memiliki interface kecil, lalu mendelegasikan connection, write, dan inherited-source ke Presentation component yang sesuai.

### Ownership dan cleanup

- Generic connector-config API/query beserta transport type lamanya dihapus setelah source dan destination edit memiliki draft gateway masing-masing.
- `cdc.query.ts` tinggal sebagai compatibility re-export key; tidak lagi bergantung pada `cdc.api.ts`.
- Function API legacy di `cdc.api.ts` sekarang hanya mencakup create/update Kafka. Karena itu allowlist arsitektur turun dari dua menjadi satu violation.

### Correctness yang diperbaiki

- Parser SQL Server mempertahankan `databaseName`, `encrypt`, dan `trustServerCertificate`; parser Oracle menangani format thin URL; PostgreSQL memulihkan SSL mode/certificate; MySQL/MariaDB mempertahankan JDBC options.
- Draft ClickHouse memulihkan target table dari `topic2TableMap` dan tidak merender stored password.
- Perubahan source mengosongkan topic lama, source option dideduplikasi, dan lineage exact-match diprioritaskan agar destination tidak mewarisi topic/table connector lain.
- Malformed envelope, backend rejection, forbidden response, dan transport failure dipetakan ke failure terkontrol tanpa membocorkan detail mentah ke Presentation.

### Dampak arsitektur

- Manifest sekarang mencatat 1 legacy violation, 2 legacy cycles, dan 7 migrated features. Violation yang tersisa hanya `cdc.hooks.ts` ke `cdc.api.ts` untuk workflow Kafka Slice 6.7.
- Database/ClickHouse Presentation tidak lagi mengimpor mapper Infrastructure atau function API legacy secara langsung.

### Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `yarn test src/features/cdc` | Lulus | 34/34 test files dan 179/179 tests, termasuk draft/save command, JDBC/ClickHouse mapper, HTTP gateway, source context, hook, dan modal integration. |
| `yarn architecture:check` | Lulus | 1 legacy violation, 2 legacy cycles, dan 7 migrated features; allowlist destination yang basi telah dihapus. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 110/110 test files dan 410/410 tests. |
| `yarn build` | Lulus | 4.049 modules; main JavaScript 1.745,27 kB (gzip 502,41 kB). Warning chunk di atas 500 kB tetap debt baseline. |

Slice 6.6 dinyatakan selesai. Pekerjaan berikutnya adalah Slice 6.7 Kafka create/edit: security normalization, explicit secret intent, typed config mapping, dan bounded polling workflow.

## Slice 6.7 — Kafka create/edit

### Interface dan ownership

- Domain kini memiliki `CdcKafkaSaveCommand`, secret intent eksplisit `unchanged | replace`, daftar secret key, serta pure policy untuk security protocol, SASL, SSL, mTLS, dan pembersihan setting yang tidak aktif.
- `remove` tidak diekspos sebagai aksi secret terpisah karena belum ada kontrak backend yang menjamin operasi tersebut. Perubahan ke protocol non-SASL/non-SSL tetap menghapus key security yang tidak relevan dari payload.
- Application menyediakan satu command `save` yang menormalisasi nama, memanggil gateway, lalu mengonfirmasi create dengan paling banyak 60 pemeriksaan berjarak satu detik. Update tidak dipolling.
- Infrastructure memetakan draft Kafka dan payload create/update, memvalidasi save envelope, serta membaca lineage table dengan `AbortSignal` untuk konfirmasi exact destination name.
- Presentation memakai satu mutation create/update dan mempertahankan invalidation list/lineage; update tetap menunggu satu detik sebelum refresh sesuai karakterisasi sebelumnya.

### Secret dan security

- Stored SASL, truststore, keystore, dan key password dipisahkan dari settings draft yang dirender. Form edit dan preview tidak menerima stored secret.
- Password baru menjadi intent `replace`; field yang dibiarkan kosong menjadi `unchanged` dan mapper mempertahankan nilai lama hanya ketika security mode masih membutuhkannya.
- Mapper mempertahankan compatibility alias username/password Kafka lama, tetapi tidak meneruskan alias/field legacy ke payload baru.
- Perubahan security protocol di form menormalisasi field yang aktif dan menghapus SASL/SSL/mTLS yang sudah tidak berlaku.

### Polling, cancellation, dan UX

- Loop polling tanpa batas pada callback mutation lama diganti command dengan batas 60 pemeriksaan. Transient read failure boleh dicoba ulang; forbidden/contract failure berhenti segera; timeout menjadi failure bertipe.
- Request save, lineage check, dan jeda polling menerima cancellation. Setelah create dikirim, abort hanya berarti konfirmasi dihentikan; UI tidak mengklaim bahwa create dibatalkan.
- Menutup modal saat save/konfirmasi masih pending meminta konfirmasi dan menjelaskan bahwa request mungkin sudah diterima. Timeout memicu refresh list/lineage, menampilkan status belum terkonfirmasi, serta mencegah submit ulang langsung sampai form di-reset.

### Cleanup dan batas berikutnya

- `cdc.api.ts`, test API campuran, Kafka payload type lama, dan final Presentation-to-API allowlist entry dihapus setelah tidak ada consumer produksi.
- CDC tetap berada di `legacyFeatures` selama Slice 6.8 belum selesai; 2 legacy cycle shared barrel tetap menjadi debt Fase 7.
- Configured-service Kafka connection test tanpa payload tetap merupakan compatibility behavior dari Slice 6.3; belum diklaim sebagai test terhadap nilai form Kafka tertentu.

### Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `yarn test src/features/cdc --reporter=dot` | Lulus | 36/36 test files dan 186/186 tests, termasuk mapper secret, HTTP gateway, timeout/abort command, modal pending-close, dan edit hydration. |
| `yarn architecture:check` | Lulus | 0 legacy rule violations, 2 legacy cycles, dan 7 migrated features. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test --reporter=dot` | Lulus | 112/112 test files dan 417/417 tests. |
| `yarn build` | Lulus | 4.053 modules; main JavaScript 1.747,94 kB (gzip 503,10 kB). Warning chunk di atas 500 kB tetap debt baseline. |

Slice 6.7 dinyatakan selesai. Pekerjaan berikutnya adalah Slice 6.8 guideline decomposition.

## Slice 6.8 — Guideline decomposition

### Typed static content

- Katalog user guide, field reference, implementation query, serta troubleshooting database/connector dipindahkan dari page monolitik ke `presentation/guideline-content.ts`.
- Bentuk group, detail, reference row/section, navigation entry, dan tab dinyatakan eksplisit di `guideline.types.ts`. Konten tetap merupakan Presentation data; tidak dibuat Domain entity atau Application gateway untuk data statis.
- Test katalog mengunci identity group yang unik, group yang memiliki detail/query berguna, jumlah derived user-detail entry, dan konsistensi reference section terhadap field-reference catalog.

### Navigation dan filter hook

- `useGuidelineNavigation` menjadi satu interface untuk pemilihan catalog/tab, input dan submit pencarian, expansion, serta navigasi dialog user guide dan troubleshooting.
- Filter header, detail, query, section, dan row sekarang terkonsentrasi pada hook. Pencarian kosong tetap mengembalikan seluruh catalog dan pencarian aktif tetap membuka hasil secara otomatis.
- Hook diuji melalui interface publiknya untuk perpindahan catalog, filter typed content, serta open/close detail navigation.

### Presentation components dan public API

- Renderer reusable untuk highlighted text, reference table, query panel, dan dua detail dialog dipindahkan ke `guideline.components.tsx`; fallback clipboard berada di modul Presentation non-komponen agar fast refresh tetap bersih.
- Route-facing `GuidelinePage` dan test integrasinya dipindahkan ke folder Presentation. Public feature API dan route tetap mengekspor nama `GuidelinePage`, sehingga tidak ada perubahan bagi consumer.
- File page turun dari sekitar 3.500 baris menjadi sekitar 500 baris. Katalog besar tetap lokal dalam satu file data agar pencarian dan perubahan copy tidak tersebar ke banyak modul dangkal.

### Batas fase dan cleanup berikutnya

- Tidak ada Domain/Application ceremony baru karena guideline tidak memiliki I/O atau business policy.
- Audit promosi CDC ke `migratedFeatures` sengaja dilakukan. Guardrail masih menemukan 28 file legacy-shaped (facade root, modal/page lain, compatibility constants/types/tests), sehingga CDC tetap berada pada `legacyFeatures` meskipun rule violation sudah nol.
- Pemindahan/rename facade legacy, ratifikasi public Presentation exports, dan penghapusan compatibility files menjadi pekerjaan Fase 7. Dua shared barrel cycle juga tetap merupakan debt Fase 7.

### Verifikasi

| Command | Hasil | Catatan |
|---|---|---|
| `yarn test src/features/cdc --reporter=dot` | Lulus | 38/38 test files dan 190/190 tests, termasuk catalog integrity, hook navigation/filter, dan page integration. |
| `yarn architecture:check` | Lulus | 0 legacy rule violations, 2 legacy cycles, dan 7 migrated features. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test --reporter=dot` | Lulus | 114/114 test files dan 421/421 tests. Satu timeout RoleTable pada run pertama lulus saat rerun terisolasi dan full-suite rerun. |
| `yarn build` | Lulus | 4.057 modules; main JavaScript 1.749,22 kB (gzip 503,44 kB). Warning chunk di atas 500 kB tetap debt baseline. |

Slice 6.8 dan Fase 6 dinyatakan selesai. Pekerjaan berikutnya adalah Fase 7 cleanup dan ratifikasi dokumentasi.
