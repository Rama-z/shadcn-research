# Arsitektur Frontend Admin Dashboard

> **Status:** Aktual dan diratifikasi setelah Fase 7 pada 2026-09-16  
> **Architecture decision:** [ADR-0001](./adr/0001-adopt-pragmatic-feature-first-layered-frontend-architecture.md)  
> **Kondisi sebelum migrasi:** [ARCHITECTURE-SNAPSHOT.md](./ARCHITECTURE-SNAPSHOT.md)  
> **Riwayat keputusan dan migrasi:** [FRONTEND-ARCHITECTURE-PLAN.md](./FRONTEND-ARCHITECTURE-PLAN.md)

Dokumen ini menjelaskan implementasi yang berlaku. Snapshot tidak diperbarui karena berfungsi sebagai rekaman kondisi awal, sedangkan rencana migrasi dipertahankan sebagai decision history.

## 1. Ringkasan

Admin Dashboard adalah SPA React dengan organisasi **feature-first**. Setiap bounded context memiliki empat layer internal saat tanggung jawabnya memang diperlukan:

```text
src/features/<feature>/
├── domain/          model, business rule, dan repository contract
├── application/     use case, workflow, dan orkestrasi TanStack Query
├── infrastructure/  HTTP/storage API, DTO, adapter, dan implementasi repository
├── presentation/    page, component, form state, dan view model
├── composition.ts   wiring Application ke Infrastructure
└── index.ts         public API Presentation untuk consumer eksternal
```

Delapan bounded context telah diratifikasi sebagai migrated feature: `access-control`, `activity-log`, `auth`, `cdc`, `dashboard`, `data-quality`, `metadata`, dan `reference`. Tidak ada feature legacy, exception dependency, atau dependency cycle yang tersisa di manifest arsitektur.

Struktur empat folder bukan target mekanis. Sebuah feature boleh tidak memiliki artefak di suatu layer bila tidak ada tanggung jawab yang layak ditempatkan di sana.

## 2. Stack dan runtime

| Area | Implementasi |
|---|---|
| UI | React 19, TypeScript strict, Tailwind CSS 4, Radix/Shadcn |
| Build | Vite 8 |
| Routing | TanStack Router |
| Server state | TanStack Query |
| HTTP | Axios |
| Client state lintas UI | Zustand, hanya untuk state tampilan yang benar-benar global |
| Validasi | Zod pada boundary yang memerlukan runtime validation |
| Test | Vitest dan Testing Library |

Runtime config dibaca melalui `src/lib/runtime-config.ts`. Pada deployment container, `docker-entrypoint.sh` menyediakan nilai `window._env_` tanpa rebuild image.

## 3. Bootstrap dan composition root

`src/main.tsx` hanya memasang React root. `src/App.tsx` memasang Query, Auth, Router, theme, dan toast provider. Wiring dependency aplikasi terpusat di `src/app/bootstrap/composition-root.ts`:

```mermaid
flowchart LR
  MAIN[main.tsx] --> APP[App.tsx]
  APP --> ROOT[composition-root.ts]
  ROOT --> QUERY[QueryClient]
  ROOT --> AUTH[Auth composition]
  ROOT --> AXIOS[Axios auth lifecycle]
  ROOT --> ROUTER[TanStack Router]
```

Composition root boleh mengetahui feature composition karena ia adalah tempat perakitan aplikasi. Feature composition sendiri hanya merakit Application dengan Infrastructure dan tidak diekspor sebagai public API UI.

## 4. Routing dan authorization

`src/routes/router.tsx` mengimpor page melalui `src/features/<feature>/index.ts`. Router menangani:

- pemisahan route anonymous dan authenticated;
- redirect session anonymous ke `/login`;
- policy check sebelum page dirender;
- redirect unauthorized ke `/no-access`.

Metadata route dan kebutuhan Feature Key bersumber dari `src/app/navigation/route-catalog.ts`. Catalog yang sama digunakan oleh authorization, sidebar, breadcrumb, dan link fallback sehingga path dan policy tidak didefinisikan ulang oleh masing-masing consumer.

Backend tetap menjadi security authority. Route guard dan visibility action di frontend hanya mencegah pengalaman pengguna yang tidak valid; keduanya bukan pengganti authorization server.

Route `/permissions` adalah compatibility redirect tersembunyi menuju `/roles` dengan policy `READ_ROLE`. Penghapusannya memerlukan bukti bahwa minimal satu rilis produksi telah melewati masa kompatibilitas.

## 5. Tanggung jawab layer

### Domain

Domain berisi istilah bisnis, value/model, invariant, dan fungsi keputusan murni. Domain:

- tidak mengimpor React, TanStack, Axios, Zustand, atau Sonner;
- tidak mengetahui DTO atau response transport;
- hanya bergantung pada modul Domain dalam feature yang sama.

### Application

Application mendefinisikan intent aplikasi sebagai command/use case dan orkestrasi data. Layer ini:

- mengorkestrasi Domain dan repository contract;
- boleh memakai React dan TanStack Query untuk query key, cache, retry, invalidation, dan lifecycle fetching;
- menentukan failure yang bermakna bagi caller;
- tidak bergantung pada Infrastructure atau Presentation;
- tidak menjalankan HTTP atau membaca DTO secara langsung.

### Infrastructure

Infrastructure mengimplementasikan repository dan boundary eksternal:

- fungsi/API client Axios;
- request/response DTO;
- runtime validation bila diperlukan;
- adapter DTO ke model Domain;
- browser storage repository pada Auth.

Infrastructure boleh bergantung pada Application error/type dan kontrak Domain, tetapi tidak pada Presentation.

### Presentation

Presentation memiliki React page/component, form state, toast, dan view model. Presentation memakai hook Application yang dirakit di `composition.ts`; Presentation tidak mengimpor HTTP API, DTO, adapter, atau repository implementation dari Infrastructure.

## 6. Public API dan aturan import

Consumer di luar feature harus menggunakan `@/features/<feature>`. Deep import lintas feature dilarang. Internal feature menggunakan import relatif ke layer yang diizinkan agar dependency tetap terlihat.

`index.ts` feature migrated hanya mengekspor Presentation API. `composition.ts` bukan barrel umum dan hanya menjadi seam perakitan dependency.

```typescript
// Benar: consumer eksternal memakai public API.
import { DashboardPage } from "@/features/dashboard";

// Salah: consumer eksternal mengetahui internal Presentation.
import { DashboardPage } from "@/features/dashboard/presentation/dashboard.page";
```

Barrel pada `components` dan `shared` boleh dipakai oleh consumer, tetapi modul yang berada di dalam barrel tersebut harus memakai direct import agar tidak membentuk siklus balik.

## 7. Alur data

```mermaid
flowchart LR
  USER[User] --> PAGE[Presentation page]
  PAGE --> HOOK[Application query/mutation]
  HOOK --> PORT[Domain repository contract]
  PORT --> REPOSITORY[Infrastructure repository]
  REPOSITORY --> API[HTTP API]
  API --> BACKEND[Backend API]
  BACKEND --> API
  API --> ADAPTER[DTO validation + adapter]
  ADAPTER --> REPOSITORY
  REPOSITORY --> HOOK
  HOOK --> CACHE[TanStack Query cache]
  CACHE --> PAGE
```

Aturan praktis:

- DTO berhenti di Infrastructure;
- mapper tidak melakukan toast atau cache invalidation;
- cache key dan lifecycle query berada di Application;
- business rule yang bisa diuji tanpa render ditempatkan di Domain/Application;
- optimistic update hanya digunakan bila semantik rollback aman.

## 8. Shared, components, store, dan lib

- `src/components/` berisi reusable UI tanpa pengetahuan business feature.
- `src/shared/` berisi primitive lintas feature seperti table state, generic type, dan presentation store bersama.
- `src/store/` berisi state UI global seperti theme dan sidebar.
- `src/lib/` berisi platform utility seperti Axios lifecycle, runtime config, dan utility umum.
- `src/app/` memiliki composition root serta policy/catalog aplikasi.

Layer platform tersebut tidak boleh mengimpor internal feature. Bila platform memerlukan kapabilitas feature, dependency dirakit dari arah app composition root atau dipublikasikan melalui interface yang tepat.

## 9. Guardrail otomatis

`npm run architecture:check` menjalankan dua pemeriksaan yang gagal dengan exit code non-zero:

1. negative cases untuk memastikan policy benar-benar menolak bentuk ilegal;
2. graph analysis atas seluruh source untuk layer direction, deep import, platform-to-feature edge, bentuk migrated feature, dan dependency cycle.

ESLint juga menerapkan `no-restricted-imports` sebagai **error** pada Domain, Application, Infrastructure, Presentation, dan shared kernel. Dengan demikian aturan arsitektur bukan warning informasional.

Manifest `architecture/legacy-allowlist.json` saat ini memiliki:

```json
{
  "legacyFeatures": [],
  "violations": [],
  "cycles": []
}
```

Feature baru wajib langsung didaftarkan sebagai migrated feature. Baseline tidak boleh diperbarui untuk menyembunyikan regresi; perubahan manifest harus disertai alasan arsitektural dan hasil pemeriksaan bersih.

## 10. Testing dan verifikasi perubahan

Gunakan tingkat verifikasi yang sebanding dengan risiko:

```bash
npm run architecture:check
npm run lint
npm test -- --reporter=dot
npm run build
```

Test diposisikan dekat dengan unit yang dilindungi. Domain/Application diuji tanpa React bila memungkinkan; Infrastructure diuji pada mapping dan contract boundary; Presentation diuji melalui perilaku pengguna dan public hook/page interface.

## 11. Prinsip pemeliharaan

- Pertahankan feature sebagai sumbu organisasi utama.
- Jangan membuat port, entity, atau use case tanpa consumer dan policy nyata.
- Perkenalkan seam ketika I/O, mapping, business rule, atau lifecycle mulai bercampur.
- Pertahankan public API feature kecil dan stabil.
- Hindari barrel internal yang menyamarkan dependency atau menciptakan cycle.
- Perbarui dokumen ini ketika implementasi arsitektur berubah.
- Jangan ubah `ARCHITECTURE-SNAPSHOT.md`; dokumen itu adalah bukti kondisi pra-migrasi.
