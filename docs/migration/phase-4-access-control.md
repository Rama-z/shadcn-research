# Fase 4 — Konsolidasi Access Control

Status: selesai pada 2026-09-15.

Dokumen ini mencatat keputusan, baseline, dan urutan migrasi bounded context Access Control berdasarkan [ADR-0001](../adr/0001-adopt-pragmatic-feature-first-layered-frontend-architecture.md). Migrasi dilakukan sebagai vertical slice yang tetap deployable; struktur legacy dan target boleh hidup berdampingan sampai seluruh consumer menggunakan public API.

## Keputusan boundary

- `access-control` dipertahankan sebagai nama bounded context.
- Role, User Account, Feature, Feature Grant, dan Own Profile berada dalam bounded context yang sama.
- Auth tetap bounded context terpisah dan memiliki session, Authenticated Principal, serta route enforcement.
- Presentation Access Control dibagi menjadi submodule `roles`, `users`, `feature-catalog`, dan `profile`.
- `permissions` bukan entity atau submodule. Route kosong `/permissions` dipertahankan sementara sebagai compatibility redirect menuju `/roles`, tempat Feature Grant dikonfigurasi.
- Istilah kanonis dicatat di [`CONTEXT.md`](../../CONTEXT.md).

## Kebijakan use case

ADR-0001 mengendalikan interpretasi aktivitas Fase 4: use case tidak wajib untuk setiap method CRUD.

- Operasi read/CRUD sederhana menggunakan typed Application gateway secara langsung.
- Use case dibuat bila terdapat invariant, authorization, policy, transformasi, beberapa dependency, atau orkestrasi yang perlu diuji terpisah.
- Wrapper yang hanya meneruskan parameter ke gateway tidak dibuat.
- TanStack Query, query key, toast, dan cache invalidation tetap menjadi Presentation Adapter.

Kandidat awal yang harus diuji sebelum ditetapkan sebagai use case adalah penyimpanan Role beserta Feature Grant, pembuatan/perubahan User Account berdasarkan metode login, rekonsiliasi Feature backend dengan registry aplikasi, dan update Own Profile beserta sinkronisasi Authenticated Principal.

## Kontrak Application dan Infrastructure

- Application mendefinisikan empat capability port yang cohesive: `RoleGateway`, `UserAccountGateway`, `FeatureCatalogGateway`, dan `OwnProfileGateway`.
- Satu HTTP implementation boleh mengimplementasikan beberapa port, tetapi setiap consumer hanya menerima capability yang dibutuhkannya.
- Seluruh response divalidasi dengan Zod di Infrastructure. Field identitas yang wajib harus valid, sementara unknown field diabaikan.
- Infrastructure memetakan DTO menjadi model dan `Page` milik bounded context. `ApiEnvelope` dan DTO mentah tidak boleh diterima Presentation.
- Feature Catalog backend adalah source of truth untuk ID yang boleh dikirim sebagai Feature Grant.
- Registry capability lokal hanya menyimpan metadata display yang masih diperlukan dan tidak boleh menyintesis ID Feature Grant. Path serta metadata navigasi dimiliki app route catalog.
- Jika Feature Catalog gagal dimuat atau kontraknya invalid, data Role yang tersedia masih boleh ditampilkan, tetapi penyimpanan Feature Grant diblokir agar ID lokal yang stale tidak terkirim.
- Mapper memvalidasi hanya output yang dikonsumsi. List/detail dengan entry atau field wajib malformed gagal seluruhnya sebagai `contract`; entry tidak boleh dilewati diam-diam.
- Field opsional yang `null` atau tidak ada dinormalisasi ke bentuk model yang konsisten.
- Response command tanpa output bisnis yang digunakan dipetakan menjadi `void` dan tidak dipaksa menyerupai entity.

## Failure, mutation, dan authority

- Application mengekspos `AccessControlFailure` dengan kind `validation`, `conflict`, `forbidden`, `not-found`, `transient`, atau `contract`.
- Infrastructure menerjemahkan kegagalan HTTP dan validasi Zod ke failure tersebut. Detail Axios dan payload error backend tidak boleh bocor keluar Infrastructure.
- Presentation menentukan pesan pengguna. Toast dan invalidation hanya berada di query/mutation adapter, bukan di component atau Application.
- Invalidation harus terarah sesuai dampak operasi dan tidak boleh memakai root key `['access-control']` sebagai jalan pintas.
- Operasi administratif tidak memakai optimistic update pada Fase 4; cache berubah setelah backend mengonfirmasi keberhasilan.
- Own Profile hanya dapat menyinkronkan field personal: nama lengkap, email, telepon, organisasi, departemen, posisi, dan gambar profil.
- Response Own Profile tidak boleh menimpa Role, Feature, username, login method, atau ID pada Authenticated Principal. Perubahan authority hanya diterima melalui login atau session revalidation milik Auth.
- Update Own Profile menggunakan port sinkronisasi principal yang eksplisit. Use case melakukan remote update dan sinkronisasi field personal; query adapter kemudian memperbarui cache Own Profile dan menampilkan feedback UI.

## Route catalog dan Feature identity

- Satu route catalog framework-independent di `src/app/navigation/` menjadi source of truth untuk path, label, section, breadcrumb, visibility, dan `requiredAnyOf`.
- Auth tetap memiliki pure access evaluator dan route enforcement, tetapi policy diberikan secara eksplisit dari route catalog.
- Router, Sidebar, Navbar breadcrumb, dan halaman no-access mengonsumsi catalog yang sama. Adapter UI memetakan identifier icon ke komponen icon agar catalog tidak bergantung pada React atau Lucide.
- Feature Key yang dinormalisasi adalah identitas authority. Feature name dan pencocokan fuzzy tidak boleh menentukan authorization atau Feature Grant.
- Pencocokan berdasarkan nama hanya boleh menjadi diagnostik pada Feature Catalog dan hasil ambigu harus ditampilkan sebagai tidak terpetakan.
- ID yang dikirim sebagai Feature Grant selalu berasal dari entry Feature Catalog backend, terlepas dari status pemetaan diagnostiknya ke capability lokal.
- `/permissions` memakai policy `READ_ROLE` dan melakukan compatibility redirect ke `/roles`.
- Redirect dipertahankan sekurang-kurangnya satu rilis produksi setelah Fase 4 selesai dan dihapus pada cleanup Fase 7 setelah syarat tersebut terpenuhi. Ini dicatat sebagai deprecation di dokumen migrasi, bukan dimasukkan ke architecture allowlist kecuali benar-benar menghasilkan policy violation.
- Pseudo-feature `roles`, `users`, dan `permissions` tidak memperoleh compatibility barrel. Setiap slice memindahkan consumer langsung ke public API `access-control`, lalu menghapus direktori lama saat kosong.

## Action authorization dan scope operasi

- Hak READ pada route tidak otomatis memberi hak mutation.
- Tombol create, update, delete, dan status toggle hanya tersedia ketika Authenticated Principal memiliki Feature Key terkait. Bypass `Key User` tetap mengikuti policy Auth yang sama.
- Backend tetap menjadi security authority. Penolakan akibat principal frontend yang stale dipetakan menjadi `forbidden` dan ditampilkan oleh mutation adapter.
- Pembatasan action adalah koreksi perilaku UI yang disengaja dan harus memiliki characterization pada public Presentation seam.
- Hanya operasi dengan consumer produksi yang dimigrasikan. Audit awal menunjukkan `getRole`, `getRoleUsers`, `getUser`, `searchLdapUsers`, dan `useRole` hanya digunakan oleh test atau legacy internal.
- Operasi tanpa consumer tersebut dihapus setelah verifikasi referensi; port dan use case baru hanya ditambahkan ketika terdapat use case produksi nyata.

## Audit kondisi awal

Kode saat ini terfragmentasi sebagai berikut:

- `features/access-control` memiliki API, transport-shaped types, query/mutation hooks, dan registry Feature lokal;
- `features/roles` dan `features/users` hanya memiliki Presentation tetapi mengimpor internal `access-control`;
- `features/permissions` hanya merender halaman kosong dan tidak memiliki endpoint atau model;
- feature-catalog dan profile screen masih berada langsung di `routes`;
- profile mutation menggabungkan remote update, penggantian principal, cache update, invalidation, dan toast dalam satu hook;
- 22 dari 39 legacy violation menyentuh area Fase 4;
- dua dependency cycle legacy tidak menyentuh Access Control.

Baseline arsitektur sebelum perubahan source Fase 4:

| Command | Hasil | Catatan |
|---|---|---|
| `yarn architecture:check` | Lulus | 39 legacy records, 2 legacy cycles, dan 2 migrated features cocok dengan manifest. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn build` | Lulus | 3.977 module; main JavaScript 1.711,36 kB (gzip 493,57 kB). Warning chunk di atas 500 kB tetap merupakan baseline. |
| `yarn test` | Lulus | Eksekusi tunggal: 77/77 test files dan 317/317 tests lulus. Eksekusi awal secara paralel dengan lint/build menghasilkan 9 timeout lintas feature yang tidak bereproduksi tanpa resource contention. |

## Target struktur

```text
src/features/access-control/
├── domain/
├── application/
├── infrastructure/
├── presentation/
│   ├── roles/
│   ├── users/
│   ├── feature-catalog/
│   └── profile/
├── composition.ts
└── index.ts
```

Folder dan abstraction hanya dibuat saat slice yang membutuhkannya dikerjakan.

## Urutan vertical slice

### Slice 4.0 — Boundary dan characterization baseline

- ratifikasi vocabulary dan ownership;
- rekam baseline guardrail, test, dan allowlist;
- konfirmasi public test seams, lalu tambahkan characterization untuk perilaku Role, User Account, feature catalog, Own Profile, serta route `/permissions` yang dipertahankan;
- tetapkan empat capability port, `AccessControlFailure`, serta kontrak mapper dan failure yang harus stabil sebelum file dipindahkan.

### Slice 4.1 — Role dan Feature Grant

- pisahkan model Role, Feature, dan Feature Grant dari DTO backend;
- buat `RoleGateway` dan `FeatureCatalogGateway`, validasi DTO dengan Zod, dan mapper;
- pindahkan role table/form ke `presentation/roles`;
- pertahankan create, update, delete, status toggle, pagination, dan sorting;
- gunakan catalog backend sebagai source of truth grant dan blokir penyimpanan bila catalog tidak valid;
- gate create, update, delete, dan status toggle dengan Feature Key yang sesuai;
- hapus operasi Role tanpa consumer produksi;
- hapus exception `roles -> access-control` yang telah tercakup slice.

### Slice 4.2 — User Account

- pisahkan model User Account dan command create/update dari DTO;
- buat `UserAccountGateway`, validasi DTO dengan Zod, dan mapper;
- pertahankan rule password LOCAL/LDAP dan pemilihan Role;
- gate create, update, delete, dan status toggle dengan Feature Key yang sesuai;
- pindahkan user table/form ke `presentation/users`;
- konsumsi Role melalui kontrak internal bounded context yang sama;
- hapus operasi User Account/LDAP tanpa consumer produksi;
- hapus pseudo-feature `users` setelah tidak memiliki consumer.

### Slice 4.3 — Own Profile dan integrasi Auth

- buat model Own Profile yang berbeda dari User Account dan Authenticated Principal;
- buat `OwnProfileGateway`, validasi DTO dengan Zod, dan mapper;
- pindahkan settings/profile screen ke `presentation/profile`;
- remote update dan sinkronisasi field personal principal menggunakan port eksplisit;
- buktikan bahwa response profile tidak dapat mengubah Role, Feature, username, login method, atau ID principal;
- storage tetap hanya dimiliki Infrastructure Auth;
- query adapter hanya mengelola cache lifecycle dan feedback UI yang menjadi tanggung jawab Presentation.

### Slice 4.4 — Feature catalog dan route metadata

- pindahkan feature-management screen ke `presentation/feature-catalog`;
- pertahankan pencocokan nama hanya sebagai diagnostik dan jangan gunakan hasilnya untuk authorization atau payload grant;
- buat app route catalog dan gunakan sebagai input eksplisit bagi Auth serta source metadata Presentation;
- ubah `/permissions` menjadi compatibility redirect ber-policy `READ_ROLE` ke `/roles` dan hapus pseudo-feature `permissions`;
- rekam deprecation redirect dengan gate penghapusan satu rilis produksi dan cleanup Fase 7.

### Slice 4.5 — Public API dan cleanup

- semua route dan consumer memakai `features/access-control/index.ts`;
- hapus API/hook/type flat legacy dan exception allowlist yang tidak lagi diperlukan;
- tandai `access-control` sebagai migrated feature;
- jalankan lint, seluruh test, architecture check, dan build;
- catat hasil akhir, perubahan allowlist, serta debt yang sengaja ditunda.

## Hasil akhir

- Slice Role dan Feature Grant memakai model Domain, capability gateway Application, validasi Zod, serta Presentation adapter ber-authorization.
- Slice User Account mempertahankan rule password LOCAL/LDAP, pemilihan Role, lifecycle command, pagination, sorting, dan action gating; pseudo-feature `users` telah dihapus.
- Own Profile dipisahkan dari User Account. Use case update hanya menyinkronkan field personal melalui `PrincipalProfileSyncPort`; ID, username, Role, Feature Key, dan login method principal tidak dapat ditimpa response profile.
- Feature Catalog backend tetap menjadi source of truth untuk ID Feature Grant. Registry lokal hanya menjadi metadata dan diagnostik; pencocokan nama tidak dipakai untuk authorization atau payload grant.
- Route catalog framework-independent di `src/app/navigation/` menjadi source of truth untuk policy, navigasi, dan breadcrumb. Pure evaluator Auth menerima policy tersebut secara eksplisit.
- `/permissions` menjadi compatibility redirect tersembunyi ber-policy `READ_ROLE` menuju `/roles`. Redirect harus dipertahankan minimal sampai satu rilis produksi setelah Fase 4 dan baru boleh dihapus pada cleanup Fase 7.
- Consumer route hanya mengimpor public API `features/access-control`; flat legacy API/hook/type dan pseudo-feature `roles`, `users`, serta `permissions` telah dihapus.
- Manifest arsitektur turun dari 39 menjadi 17 legacy violation, tetap memiliki 2 legacy cycle, dan kini mencatat 3 migrated feature (`activity-log`, `auth`, `access-control`).

Verifikasi akhir:

| Command | Hasil | Catatan |
|---|---|---|
| `yarn architecture:check` | Lulus | 17 legacy records, 2 legacy cycles, 3 migrated features. |
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 79/79 test files dan 315/315 tests lulus. |
| `yarn build` | Lulus | 3.987 module; main JavaScript 1.719,81 kB (gzip 496,23 kB). Warning chunk di atas 500 kB tetap merupakan debt baseline. |

## Syarat selesai

- consumer eksternal hanya menggunakan public API `access-control`;
- tidak ada pseudo-feature `roles`, `users`, atau `permissions`;
- raw DTO dan Axios tidak bocor ke Presentation;
- React/TanStack/Sonner tidak masuk Application atau Domain;
- profile update tidak mengorkestrasi storage, principal state, dan query cache sebagai detail yang saling bocor dalam satu hook;
- perubahan Fase 4 tidak menambah kegagalan test atau architecture violation baru.
