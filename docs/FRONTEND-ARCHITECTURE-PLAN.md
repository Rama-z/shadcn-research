# Rencana Arsitektur Frontend Ideal — Admin Dashboard

> **Status:** Adopted — seluruh Fase 0–7 selesai pada 2026-09-16
>
> **Scope:** Arsitektur frontend dan strategi migrasi
>
> **Perubahan source code:** Tidak ada
>
> **Architecture decision:** [`ADR-0001`](./adr/0001-adopt-pragmatic-feature-first-layered-frontend-architecture.md)
>
> **Snapshot kondisi sebelum migrasi:** [`ARCHITECTURE-SNAPSHOT.md`](./ARCHITECTURE-SNAPSHOT.md)

Jika terdapat perbedaan antara contoh dalam dokumen ini dan ADR, ADR menjadi sumber keputusan utama.

---

## 1. Ringkasan Eksekutif

Project saat ini sudah memiliki struktur **feature-first** yang cukup baik untuk menemukan kode berdasarkan fitur. Namun, di dalam setiap feature masih terdapat pencampuran beberapa tanggung jawab:

- React component dan UI state;
- orkestrasi use case;
- TanStack Query dan cache invalidation;
- HTTP request dan mapping response API;
- model domain, DTO, form state, dan view model di file type yang sama.

Rekomendasi utama adalah mempertahankan **feature sebagai sumbu organisasi utama**, lalu menerapkan empat layer secara logis di dalam setiap feature atau bounded context:

1. **Presentation Layer** — React, route, component, hook, form, toast, dan state tampilan.
2. **Application Layer** — use case dan orkestrasi alur aplikasi.
3. **Domain Layer** — model serta business rule murni yang tidak bergantung pada framework.
4. **Infrastructure Layer** — Axios, DTO API, mapper, browser storage, dan implementasi gateway/repository.

Pendekatan ini disebut dalam dokumen ini sebagai **Pragmatic Feature-First Layered Architecture**.

Targetnya bukan memaksakan Clean Architecture secara seremonial ke setiap file. Feature CRUD sederhana tidak perlu dibuatkan entity atau use case kosong. Boundary diperkenalkan ketika ada salah satu kondisi berikut:

- terdapat business rule yang perlu diuji tanpa React;
- kontrak backend berbeda dari model yang dibutuhkan UI;
- sebuah alur mengakses API, storage, atau service eksternal;
- logic digunakan oleh lebih dari satu screen;
- hook/component mulai memuat terlalu banyak orkestrasi;
- perubahan library seharusnya tidak memengaruhi business rule.

Migrasi harus dilakukan secara incremental menggunakan pola **strangler migration**: feature lama dan target structure dapat hidup berdampingan sementara, dengan public API yang stabil dan tanpa big-bang rewrite.

---

## 2. Tujuan dan Non-Tujuan

### 2.1 Tujuan

- Membuat ownership dan lokasi business logic lebih jelas.
- Mengurangi coupling antara React, TanStack Query, Axios, Zustand, dan business rule.
- Mencegah dependency terbalik seperti `lib/` mengimpor internal sebuah feature.
- Memisahkan domain model, API DTO, form model, dan view model.
- Memudahkan unit testing tanpa harus selalu me-render React component.
- Memungkinkan migrasi feature per feature tanpa menghentikan delivery produk.
- Membuat aturan import dapat diverifikasi oleh ESLint atau architecture test.
- Mengurangi ukuran hook dan component yang saat ini menampung terlalu banyak tanggung jawab.

### 2.2 Non-Tujuan

- Tidak melakukan rewrite seluruh aplikasi.
- Tidak mengganti React, Vite, TanStack Router, TanStack Query, Zustand, Axios, atau Shadcn.
- Tidak mengubah kontrak backend.
- Tidak memindahkan file hanya untuk mengejar bentuk folder yang simetris.
- Tidak mewajibkan semua feature memiliki empat folder jika layer tersebut memang belum dibutuhkan.
- Tidak memperkenalkan dependency injection container.
- Tidak menjadikan semua helper sebagai abstraction atau service.
- Tidak mengubah source code pada tahap planning ini.

---

## 3. Temuan dari Struktur Project Saat Ini

### 3.1 Hal yang sudah baik

- Feature utama sudah dikelompokkan di `src/features/`.
- Komponen reusable sudah dibedakan menjadi `ui`, `atoms`, `composite`, `organisms`, dan `layout`.
- Test umumnya colocated dengan implementasi.
- TanStack Query sudah digunakan sebagai pemilik server state.
- TypeScript menggunakan strict mode.
- API feature umumnya sudah dipisahkan dari React component melalui file `*.api.ts`.
- Query key sudah mulai dikelompokkan per feature.
- Runtime configuration dan HTTP client sudah tersentralisasi.

Fondasi tersebut dapat dipertahankan. Rekomendasi ini bukan penggantian total, tetapi penajaman boundary.

### 3.2 Pencampuran layer di dalam feature

Pola feature saat ini kurang lebih berbentuk:

```text
features/<feature>/
├── <feature>.api.ts
├── <feature>.query.ts
├── <feature>.hooks.ts
├── <feature>.types.ts
└── components/
```

Pola tersebut bagus untuk navigasi, tetapi nama file belum menunjukkan boundary arsitektur:

| File saat ini | Tanggung jawab yang umum ditemukan | Layer target |
|---|---|---|
| `*.api.ts` | HTTP request, DTO, response mapping, error mapping | Infrastructure |
| `*.query.ts` | Query key dan TanStack Query options | Presentation adapter |
| `*.hooks.ts` | React state, query, mutation, toast, invalidation, polling | Presentation; sebagian logic perlu diekstrak ke Application |
| `*.types.ts` | API DTO, domain type, props, form state | Perlu dipisahkan menurut perannya |
| `components/` | Screen dan UI rendering | Presentation |

Contoh yang paling jelas adalah feature CDC. `cdc.hooks.ts` menangani query, mutation, cache invalidation, polling, form state, availability check, dan notifikasi. Beberapa component CDC juga berukuran sangat besar. Ini adalah kandidat utama untuk dekomposisi, tetapi bukan kandidat pilot karena risiko regresinya tinggi.

### 3.3 Boundary auth dan access-control bocor

`src/lib/auth.ts` saat ini mengandung beberapa jenis concern sekaligus:

- normalisasi response auth;
- model `AuthUser` dan `AuthSession`;
- policy seperti `hasFeature()` dan `canAccessPath()`;
- pembuatan model menu sidebar;
- operasi `localStorage`.

File tersebut juga mengimpor `features/access-control/access-control.constants`. Hal ini berlawanan dengan aturan saat ini bahwa infrastructure/shared tidak boleh bergantung pada internal feature.

Target pemisahannya:

| Concern | Lokasi target |
|---|---|
| `AuthUser`, permission, access policy murni | Domain |
| login, logout, restore session, check session | Application |
| HTTP auth dan local storage session | Infrastructure |
| sidebar menu mapping dan `AuthGate` | Presentation |

Policy akses idealnya menerima semua input secara eksplisit. Sebagai contoh, `canAccessPath(path, user, routePolicies)` tidak seharusnya diam-diam membaca `localStorage` ketika data user tidak tersedia.

### 3.4 Bounded context access-control belum konsisten

`roles`, `users`, `permissions`, `feature-management`, dan profile/settings saat ini banyak menggunakan API, hook, dan type milik `features/access-control`.

Fase 4 menetapkan bahwa concern tersebut merupakan satu bounded context **Access Control**, bukan lima feature independen. Istilah kanonisnya dicatat dalam [`CONTEXT.md`](../CONTEXT.md). Auth tetap bounded context terpisah dan memiliki session, Authenticated Principal, serta route enforcement.

Rekomendasi awal:

```text
features/access-control/
├── domain/
├── application/
├── infrastructure/
├── composition.ts
└── presentation/
    ├── roles/
    ├── users/
    ├── feature-catalog/
    └── profile/
```

`Permission` tetap dapat digunakan sebagai bahasa umum di UI, tetapi bukan entity atau submodule. Model konkret adalah Feature dan Feature Grant. User Account yang dikelola administrator juga dibedakan dari Own Profile milik pengguna aktif walaupun sebagian field-nya serupa.

### 3.5 `shared/` masih berpotensi menjadi dependency bucket

Saat ini terdapat contoh shared code yang mengimpor type milik feature, seperti definisi kolom tabel yang bergantung pada activity-log. Ini membuat arah dependency menjadi terbalik:

```text
shared -> feature
```

Aturan targetnya:

- shared tidak mengetahui feature tertentu;
- konfigurasi tabel activity-log tetap berada di feature activity-log;
- hanya primitive yang benar-benar generik dan stabil yang masuk shared;
- code tidak dipindahkan ke shared hanya karena digunakan dua kali tanpa melihat makna domainnya.

### 3.6 Composition root belum tunggal

Saat ini terdapat instance `QueryClient` di `App.tsx`, sementara `src/lib/query-client.ts` juga mengekspor instance lain yang diberikan ke router context. Ini berisiko membuat router dan React provider menggunakan cache yang berbeda.

Targetnya adalah satu composition root yang membuat satu instance untuk setiap application-wide dependency, kemudian memberikan instance yang sama kepada semua provider dan router.

### 3.7 Dua strategi data berjalan berdampingan

Project memiliki:

1. feature-specific `*.api.ts` dan TanStack Query hooks;
2. generic `DataProvider` + `useCrud`.

Dari pemakaian production saat ini, feature-specific API terlihat sebagai jalur utama, sedangkan `useCrud` belum terlihat digunakan oleh feature production.

Sebelum migrasi, tim perlu memilih salah satu keputusan berikut:

- pertahankan `DataProvider` bila memang ada roadmap resource CRUD generik;
- atau deprecate secara bertahap jika tidak memiliki consumer nyata.

Rekomendasi dokumen ini adalah menggunakan **typed feature gateway/repository** sebagai default. Generic `DataProvider` boleh dipertahankan sebagai infrastructure utility, tetapi string seperti `resource` tidak boleh bocor ke Application atau Domain Layer.

---

## 4. Prinsip Arsitektur Target

### 4.1 Feature-first adalah sumbu utama

Kode yang berubah bersama sebaiknya tinggal berdekatan. Karena itu, struktur berikut tidak direkomendasikan:

```text
src/
├── domain/          # seluruh domain semua fitur
├── application/     # seluruh use case semua fitur
├── infrastructure/  # seluruh API semua fitur
└── presentation/    # seluruh screen semua fitur
```

Pada project dengan banyak fitur, empat folder global tersebut membuat satu perubahan feature tersebar terlalu jauh.

Struktur yang direkomendasikan:

```text
src/features/<bounded-context>/<layer>/...
```

Dengan demikian, **feature/bounded context adalah batas ownership**, sedangkan empat layer menentukan arah dependency di dalamnya.

### 4.2 Layer adalah boundary dependency, bukan sekadar folder

Membuat folder `domain/` tidak otomatis menghasilkan Domain Layer. Layer baru dianggap ada bila aturan import dan tanggung jawabnya dipatuhi.

```mermaid
flowchart LR
    P[Presentation] --> A[Application]
    A --> D[Domain]
    I[Infrastructure] --> A
    I --> D
    C[Composition Root] --> P
    C --> A
    C --> I

    style D fill:#1a4731,color:#fff
    style A fill:#1e3a5f,color:#fff
    style P fill:#3a1e3a,color:#fff
    style I fill:#3a2a1e,color:#fff
    style C fill:#4a4a1a,color:#fff
```

Catatan penting:

- Application mendefinisikan port yang dibutuhkan dari dunia luar.
- Infrastructure mengimplementasikan port tersebut.
- Composition root menghubungkan implementation ke use case atau typed Application dependency.
- Presentation hanya menggunakan dependency yang sudah dirangkai melalui Application contract.
- Domain tidak mengetahui cara data disimpan atau ditampilkan.

### 4.3 Terapkan layer secara proporsional

Tidak semua feature membutuhkan tingkat abstraction yang sama.

| Karakter feature | Rekomendasi |
|---|---|
| Static/simple screen tanpa business rule | Presentation saja |
| Read-only API dan mapping tipis | Application port + Infrastructure gateway + Presentation; use case hanya bila ada orkestrasi |
| CRUD dengan rule, permission, atau transformasi | Empat layer |
| Workflow kompleks, polling, state transition | Empat layer dan explicit use case |
| Reusable visual primitive | Shared UI, bukan Domain |

Folder kosong tidak perlu dibuat. Domain dibuat ketika terdapat invariant, policy, state transition, perhitungan bisnis, atau model stabil yang berbeda dari DTO. Use case dibuat ketika terdapat orkestrasi, authorization, beberapa dependency, workflow seperti polling/retry, atau logic yang perlu diuji terpisah. Wrapper yang hanya meneruskan parameter tanpa nilai tambahan tidak dibuat.

### 4.4 Pisahkan type berdasarkan makna

Hindari satu file `*.types.ts` yang menampung seluruh type. Gunakan nama yang menunjukkan boundary:

- `*.entity.ts` atau `*.model.ts` — Domain Model;
- `*.port.ts` — interface external dependency;
- `*.command.ts` / `*.query.ts` — input use case;
- `*.dto.ts` — kontrak API;
- `*.mapper.ts` — konversi DTO ke Domain/Application Model;
- `*.view-model.ts` — data khusus rendering;
- `*.form-schema.ts` — schema dan form model;
- `*.props.ts` hanya jika props cukup kompleks untuk dipisahkan.

Type sebaiknya tetap dekat dengan pengguna utamanya. Jangan membuat folder global `types/` untuk type yang hanya digunakan satu feature.

---

## 5. Definisi Empat Layer

### 5.1 Presentation Layer

**Berisi:**

- React component dan page;
- TanStack Router route definition dan loader adapter;
- TanStack Query hooks/options serta query key;
- React Hook Form/TanStack Form schema adapter;
- toast dan UI error message;
- mapping Domain/Application Model menjadi View Model;
- local UI state, filter draft, pagination state;
- Zustand store yang khusus state tampilan.

**Boleh bergantung pada:**

- Application;
- Domain untuk stable domain type/policy yang memang diperlukan UI;
- shared UI dan shared presentation utilities.

**Tidak boleh:**

- memanggil Axios langsung;
- membaca/menulis `localStorage` langsung;
- mengetahui bentuk raw response backend;
- menyimpan server state kedua kalinya di Zustand;
- berisi business rule penting yang hanya teruji melalui render component.

TanStack Query ditempatkan sebagai **Presentation Adapter**, karena hook dan cache lifecycle-nya terikat pada kebutuhan UI React. `QueryClient` dan konfigurasi global dibuat oleh composition root.

### 5.2 Application Layer

**Berisi:**

- use case seperti `listActivityLogs`, `login`, `createRole`, dan `pauseConnector`;
- orkestrasi beberapa domain rule atau port;
- authorization pada level use case bila diperlukan;
- application command/query dan result;
- port/gateway interface untuk API, storage, clock, atau service eksternal;
- application error yang stabil.

**Boleh bergantung pada:**

- Domain;
- shared kernel yang framework-independent.

**Tidak boleh bergantung pada:**

- React;
- TanStack Query/Router/Table/Form;
- Axios;
- Zustand;
- Sonner;
- DOM, `window`, atau `localStorage`.

Use case idealnya berupa function/factory biasa agar mudah diuji:

```ts
type ListActivityLogs = (
  query: ActivityLogQuery,
) => Promise<Page<ActivityLogEntry>>;
```

### 5.3 Domain Layer

**Berisi:**

- entity, value object, dan domain model;
- pure validation dan invariant;
- permission/access policy;
- domain state transition;
- domain error;
- pure calculation dan classification.

**Karakteristik:**

- tidak memiliki side effect;
- tidak mengetahui HTTP status atau endpoint;
- tidak mengetahui React dan browser API;
- dapat diuji dengan unit test biasa;
- menggunakan istilah bisnis, bukan istilah library.

Contoh kandidat dari project saat ini:

- normalisasi dan evaluasi permission;
- rule akses route terhadap feature key;
- validasi Kafka bootstrap server;
- validasi transition connector seperti pause/resume/restart;
- rule pembentukan konfigurasi connector jika memang ditentukan oleh bisnis.

Tidak semua formatter atau helper otomatis menjadi domain logic. `cn()` tetap utility Presentation, sedangkan mapping ke sidebar adalah Presentation mapping.

### 5.4 Infrastructure Layer

**Berisi:**

- Axios client dan interceptor;
- HTTP implementation dari application port;
- endpoint dan API DTO;
- mapper raw API response;
- local/session storage adapter;
- runtime config;
- logging/telemetry adapter;
- file upload adapter;
- generic DataProvider jika tetap digunakan.

**Boleh bergantung pada:**

- Application port;
- Domain model;
- platform infrastructure seperti shared HTTP client.

**Tidak boleh bergantung pada:**

- React component atau React hook;
- Presentation View Model;
- feature presentation;
- toast atau router navigation.

Infrastructure menangani variasi kontrak backend. Domain dan Presentation tidak seharusnya menangani field alternatif seperti `source_type`, `sourceType`, dan variasi envelope response.

---

## 6. Struktur Direktori Target

```text
src/
├── app/
│   ├── app.tsx
│   ├── bootstrap/
│   │   └── composition-root.ts
│   ├── providers/
│   │   ├── app-providers.tsx
│   │   └── feature-dependencies.tsx
│   └── router/
│       ├── router.tsx
│       ├── route-guards.ts
│       └── routes/
│
├── features/
│   ├── activity-log/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   ├── presentation/
│   │   └── index.ts
│   ├── auth/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   ├── presentation/
│   │   └── index.ts
│   ├── access-control/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   ├── presentation/
│   │   │   ├── roles/
│   │   │   ├── users/
│   │   │   ├── permissions/
│   │   │   ├── feature-management/
│   │   │   └── profile/
│   │   └── index.ts
│   └── cdc/
│       ├── domain/
│       ├── application/
│       ├── infrastructure/
│       ├── presentation/
│       │   ├── connectors/
│       │   ├── source/
│       │   ├── destination/
│       │   └── guideline/
│       └── index.ts
│
├── shared/
│   ├── kernel/
│   │   ├── page.ts
│   │   ├── result.ts
│   │   └── identifier.ts
│   ├── ui/
│   │   ├── primitives/
│   │   ├── composites/
│   │   ├── organisms/
│   │   └── layout/
│   └── presentation/
│       ├── hooks/
│       └── table/
│
└── infrastructure/
    ├── http/
    │   ├── http-client.ts
    │   └── auth-interceptor.ts
    ├── persistence/
    │   └── browser-storage.ts
    └── config/
        └── runtime-config.ts
```

Struktur di atas adalah target arah, bukan daftar folder yang harus langsung dibuat. Nama `components/` yang sekarang juga boleh dipertahankan sementara dan dipetakan sebagai `shared/ui/` pada fase migrasi terpisah.

### 6.1 Peran `app/`

`app/` adalah outermost layer dan composition area, bukan Application Layer.

Tanggung jawabnya:

- membuat `QueryClient` tunggal;
- membuat HTTP client dan adapter;
- merangkai port dengan implementation;
- memasang React providers;
- mendefinisikan router tree;
- memasang global error boundary dan toaster;
- menjalankan bootstrap session.

Nama `app/` perlu dibedakan dari **Application Layer** agar tidak terjadi salah pengertian.

### 6.2 Peran `shared/`

Sebuah module hanya boleh masuk `shared/` jika memenuhi seluruh kondisi berikut:

1. Tidak membawa istilah milik satu feature.
2. Tidak mengimpor dari `features/`.
3. Memiliki kontrak yang cukup stabil.
4. Benar-benar digunakan lintas feature atau merupakan platform primitive.
5. Ownership dan layer-nya tetap jelas.

`shared` bukan layer kelima. Isinya tetap dibagi berdasarkan sifatnya, misalnya `shared/kernel` atau `shared/ui`.

---

## 7. Contoh Implementasi Konseptual: Activity Log

Activity Log direkomendasikan sebagai pilot karena alurnya read-only, ukuran feature relatif kecil, dan risiko business regression lebih rendah daripada auth atau CDC.

### 7.1 Struktur pilot

```text
features/activity-log/
├── domain/
│   └── activity-log-entry.ts
├── application/
│   └── activity-log.gateway.ts
├── infrastructure/
│   ├── activity-log.dto.ts
│   ├── activity-log.mapper.ts
│   └── activity-log.http-gateway.ts
├── presentation/
│   ├── activity-log.keys.ts
│   ├── activity-log.queries.ts
│   ├── use-activity-log-table.ts
│   └── components/
│       └── activity-log-table.tsx
└── index.ts
```

### 7.2 Domain model

Domain model menggunakan bahasa aplikasi, bukan bentuk envelope backend:

```ts
export interface ActivityLogEntry {
  id: string;
  actor: string;
  action: string;
  occurredAt: Date;
}
```

Jika Activity Log hanya merupakan read model tanpa invariant, bentuknya cukup interface immutable. Tidak perlu membuat class entity.

### 7.3 Application port

```ts
export interface ActivityLogGateway {
  list(query: ActivityLogQuery): Promise<Page<ActivityLogEntry>>;
}
```

Untuk alur read-only ini, port sudah menjadi boundary yang bernilai dan tidak perlu dibungkus oleh use case penerus. Use case ditambahkan bila alurnya kelak memiliki orkestrasi, authorization, beberapa dependency, atau workflow. Application tidak mengetahui Axios maupun TanStack Query.

### 7.4 Infrastructure adapter

```ts
export const createActivityLogHttpGateway = (
  httpClient: HttpClient,
): ActivityLogGateway => ({
  async list(query) {
    const response = await httpClient.get<ActivityLogPageDto>(
      "/user/api/activities",
      { params: toActivityLogApiParams(query) },
    );

    return toActivityLogPage(response.data);
  },
});
```

Mapping `page` menjadi `pageNumber`, timestamp menjadi backend parameter, dan envelope response berhenti di layer ini.

### 7.5 Presentation query adapter

```ts
export const createActivityLogQueries = (
  listActivityLogs: ActivityLogGateway["list"],
) => ({
  list: (query: ActivityLogQuery) =>
    queryOptions({
      queryKey: activityLogKeys.list(query),
      queryFn: () => listActivityLogs(query),
    }),
});
```

`composition.ts` membuat HTTP gateway dan memberikan method `list` yang sudah dirangkai ke Presentation. Provider atau React Context digunakan untuk dependency lintas aplikasi atau dependency yang berubah saat runtime. DI container tidak diperlukan.

### 7.6 Alur dependency target

```mermaid
sequenceDiagram
    participant UI as ActivityLogTable
    participant Q as TanStack Query Adapter
    participant P as ActivityLogGateway Port
    participant HTTP as HTTP Gateway
    participant API as Backend API

    UI->>Q: filter/pagination berubah
    Q->>P: list(query)
    P->>HTTP: implementation yang diinjeksi
    HTTP->>API: GET /activities
    API-->>HTTP: ActivityLogPageDto
    HTTP-->>Q: Page<ActivityLogEntry>
    Q-->>UI: loading/error/data
```

---

## 8. Rekomendasi Khusus per Area

### 8.1 Auth

Pisahkan menjadi:

```text
auth/domain/
├── auth-user.ts
├── auth-session.ts
└── access-policy.ts

auth/application/
├── auth.gateway.ts
├── auth-session.repository.ts
├── login.ts
├── logout.ts
└── restore-session.ts

auth/infrastructure/
├── auth.http-gateway.ts
└── local-storage-auth-session.repository.ts

auth/presentation/
├── auth-gate.tsx
├── use-auth.ts
└── login-form.tsx
```

Rekomendasi perilaku:

- satu use case bertanggung jawab atas restore/validation session;
- route guard tidak mengulangi detail `checkSession` dan storage;
- access policy bersifat pure;
- sidebar menu dibuat dari route/menu configuration pada Presentation;
- refresh token tetap berada di Infrastructure HTTP adapter;
- Zustand menjadi adapter state untuk UI, bukan sumber persistensi utama.

Auth berisiko tinggi karena memengaruhi seluruh route. Migrasikan setelah pilot membuktikan convention dan test strategy.

### 8.2 Access Control

Pertahankan sebagai satu bounded context terlebih dahulu karena roles, users, permissions, dan features saling terkait.

Pisahkan use case berdasarkan aksi:

- `listRoles`;
- `createRole`;
- `updateRole`;
- `deleteRole`;
- `changeRoleStatus`;
- `listUsers`;
- `createUser`;
- `updateUser`;
- `deleteUser`;
- `changeUserStatus`;
- `updateProfile`.

Toast dan query invalidation tetap berada di Presentation. Updating profile yang perlu menyinkronkan session dijalankan melalui Application use case, bukan langsung menggabungkan response API, Zustand, localStorage, query cache, dan toast di satu mutation hook.

### 8.3 CDC

CDC adalah area dengan payoff besar tetapi risiko migrasi tertinggi.

Rekomendasi pemecahan:

- pisahkan source connector, sink/destination connector, dan Kafka destination;
- pisahkan connection testing dan SSL upload sebagai use case tersendiri;
- pindahkan polling/wait-until-visible menjadi application orchestration dengan cancellation dan timeout yang eksplisit;
- letakkan connector action policy pada Domain;
- letakkan raw config/DTO mapping pada Infrastructure;
- pecah form berdasarkan step/section;
- jangan migrasikan seluruh CDC dalam satu pull request.

Polling tanpa batas harus memiliki timeout, cancellation, dan application error yang jelas. TanStack Query tetap bertanggung jawab memicu invalidation setelah use case selesai.

### 8.4 Routes

Route definition adalah Presentation/Application shell.

Targetnya:

- route hanya menentukan path, screen, loader, dan guard adapter;
- detail check session berada di use case auth;
- detail access evaluation berada di pure access policy;
- page di `routes/` tidak memuat business transformation besar;
- lazy loading dilakukan konsisten melalui public feature entry point;
- daftar menu dan route permission menggunakan satu source of truth bila memungkinkan.

### 8.5 State management

Gunakan ownership berikut:

| Jenis state | Owner yang direkomendasikan |
|---|---|
| Data dari server | TanStack Query |
| Form input dan validation | React Hook Form/TanStack Form + Zod |
| State lokal component | `useState`/`useReducer` |
| Filter/pagination yang hanya dipakai screen | Presentation hook atau URL search params |
| Theme/sidebar/breadcrumb | Zustand atau React context |
| Authenticated user untuk kebutuhan rendering | Auth presentation store yang disinkronkan oleh use case |
| Persisted session/token | Infrastructure storage adapter |
| Domain workflow state | Domain model/Application use case |

Hindari menyimpan copy server data di Zustand kecuali terdapat alasan offline/editing workflow yang eksplisit.

### 8.6 Error handling

Pisahkan error berdasarkan boundary:

```text
AxiosError / HTTP response
        ↓ Infrastructure mapper
ApplicationError / DomainError
        ↓ Presentation mapper
Toast, inline message, redirect, atau error boundary
```

Component tidak perlu memahami Axios error shape. Infrastructure juga tidak boleh memanggil `toast`.

---

## 9. Aturan Dependency dan Import

### 9.1 Matriks dependency

| Dari | Domain | Application | Infrastructure | Presentation | Shared UI | App |
|---|---:|---:|---:|---:|---:|---:|
| Domain | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Application | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Infrastructure | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Presentation | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| App/composition root | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

`Presentation -> Infrastructure` hanya boleh terjadi secara tidak langsung melalui dependency yang telah dirangkai oleh composition root. Satu file `composition.ts` per feature adalah mekanisme resmi dan satu-satunya exception yang boleh mengimpor Application dan Infrastructure sekaligus. File ini hanya melakukan wiring; business logic, UI state, query key, toast, dan cache invalidation dilarang berada di dalamnya. Provider/Context digunakan untuk dependency lintas aplikasi atau dependency yang berubah saat runtime.

### 9.2 Public API feature

Setiap feature memiliki `index.ts` sebagai public API. Code di luar feature tidak boleh deep import internal file.

```ts
// Diperbolehkan
import { ActivityLogPage } from "@/features/activity-log";

// Tidak diperbolehkan dari luar feature
import { ActivityLogPage } from "@/features/activity-log/presentation/components/activity-log-page";
```

Internal file dalam feature boleh menggunakan relative import. Barrel internal dibuat hanya jika membantu readability dan tidak menimbulkan circular dependency.

### 9.3 Cross-feature dependency

Cross-feature import hanya diperbolehkan terhadap public API dan harus memiliki alasan domain yang jelas.

Jika dua area sangat sering saling mengimpor:

1. evaluasi apakah sebenarnya satu bounded context;
2. evaluasi apakah kontraknya layak dipindahkan ke shared kernel;
3. jangan langsung memindahkan implementation ke `shared/`.

### 9.4 Enforcement

Tahap awal dapat menggunakan `no-restricted-imports` karena ESLint sudah tersedia. Setelah convention stabil, pertimbangkan salah satu:

- `eslint-plugin-boundaries` untuk aturan layer;
- `dependency-cruiser` untuk dependency graph dan forbidden edges;
- architecture test sederhana yang memeriksa import path.

Aturan berlaku sebagai error untuk seluruh feature. Setelah Fase 7, manifest tidak lagi memiliki feature legacy, violation, atau dependency cycle. ESLint menjaga restricted import per layer, sedangkan architecture test memeriksa graph, public API, bentuk migrated feature, dan cycle dengan exit code non-zero.

---

## 10. Strategi Testing Target

| Layer | Fokus test | Tool/pendekatan |
|---|---|---|
| Domain | Rule, invariant, normalization, state transition | Vitest tanpa jsdom |
| Application | Use case dan interaksi port | Vitest + fake/mock port |
| Infrastructure | Request mapping, DTO mapping, storage behavior | Vitest + mock HTTP/storage atau MSW |
| Presentation | Rendering dan user interaction | Testing Library |
| Architecture | Arah import dan public API | ESLint/dependency-cruiser/custom test |
| End-to-end kritis | Login, permission, CRUD utama, connector workflow | Tool E2E bila ditambahkan kemudian |

Prinsip migrasi test:

- pertahankan test existing sebagai regression safety net;
- tambahkan characterization test sebelum memindahkan logic yang belum terdokumentasi;
- pindahkan test bersama responsibility, bukan semata bersama nama file;
- jangan menghapus integration/component test hanya karena unit test baru sudah ada;
- test mapping DTO secara eksplisit karena boundary backend adalah area perubahan tinggi.

---

## 11. Strategi Migrasi Bertahap

### Fase 0 — Persetujuan architecture decision

**Tujuan:** Menyamakan vocabulary dan tingkat strictness.

**Status:** Selesai pada 2026-09-14.

Keputusan yang telah disepakati:

- feature-first layered architecture sebagai target;
- TanStack Query sebagai Presentation Adapter;
- port ditempatkan di Application;
- typed feature gateway sebagai jalur data utama;
- aturan kapan Domain/Application file perlu dibuat;
- kebijakan exception melalui feature composition module.

**Output:** [`ADR-0001`](./adr/0001-adopt-pragmatic-feature-first-layered-frontend-architecture.md) berstatus accepted dan dependency matrix telah disetujui.

### Fase 1 — Baseline dan guardrail

**Status:** Selesai pada 2026-09-14. Hasil dan command verifikasi tercatat di [`phase-1-baseline.md`](./migration/phase-1-baseline.md).

**Aktivitas:**

- catat hasil test, lint, dan build sebelum migrasi;
- inventaris dependency violation existing;
- tetapkan naming convention;
- siapkan public API feature;
- tandai legacy exception, jangan langsung memblokir semuanya;
- satukan pembuatan `QueryClient` pada satu composition root;
- verifikasi ulang bahwa `DataProvider/useCrud` tidak memiliki consumer production, lalu tetapkan deprecation atau penghapusannya.

**Syarat selesai:** Perubahan guardrail tidak mengubah perilaku UI dan baseline test tetap hijau.

### Fase 2 — Pilot Activity Log

**Status:** Selesai pada 2026-09-14. Hasil migrasi, UI debt, perubahan allowlist, dan command verifikasi tercatat di [`phase-2-activity-log.md`](./migration/phase-2-activity-log.md).

**Aktivitas:**

- pisahkan API DTO dari application/domain model;
- buat typed `ActivityLogGateway`;
- ekstrak query parameter mapping ke Infrastructure;
- gunakan typed `ActivityLogGateway`; tambahkan use case hanya bila ditemukan orkestrasi atau policy nyata;
- pertahankan TanStack Query dan table state di Presentation;
- ekspor screen hanya melalui public API;
- tambahkan architecture tests untuk pilot.

**Syarat selesai:** Tidak ada Axios/DTO backend di Presentation dan tidak ada React/TanStack dependency di Application/Domain.

### Fase 3 — Auth dan route access foundation

**Status:** Selesai pada 2026-09-15. Boundary akhir, session lifecycle, policy debt, perubahan allowlist, dan command verifikasi tercatat di [`phase-3-auth-route-access.md`](./migration/phase-3-auth-route-access.md).

**Aktivitas:**

- pisahkan auth domain model, access policy, session use case, HTTP gateway, dan storage repository;
- hilangkan dependency `lib/auth -> features/access-control`;
- buat restore-session flow tunggal;
- sederhanakan `AuthGate` dan route guards;
- pastikan router dan provider memakai dependency instance yang sama;
- pertahankan behavioral tests untuk login, refresh, logout, dan unauthorized redirect.

**Syarat selesai:** Domain access policy pure dan operasi storage hanya terjadi melalui Infrastructure.

### Fase 4 — Konsolidasi Access Control

**Status:** Selesai pada 2026-09-15. Boundary akhir, hasil setiap vertical slice, perubahan allowlist, deprecation `/permissions`, dan command verifikasi tercatat di [`phase-4-access-control.md`](./migration/phase-4-access-control.md).

**Aktivitas:**

- konsolidasikan Role, User Account, Feature, Feature Grant, dan Own Profile dalam bounded context `access-control`;
- pindahkan screen yang sekarang tersebar ke presentation submodule yang sesuai;
- gunakan typed Application gateway untuk operasi sederhana dan ekstrak use case hanya untuk operasi yang memiliki invariant, policy, transformasi, atau orkestrasi;
- pindahkan toast dan invalidation ke query/mutation adapter;
- bagi capability eksternal menjadi `RoleGateway`, `UserAccountGateway`, `FeatureCatalogGateway`, dan `OwnProfileGateway`; satu HTTP implementation boleh mengimplementasikan beberapa port;
- validasi response dengan Zod di Infrastructure dan gunakan mapper agar `ApiEnvelope` serta DTO mentah tidak bocor ke Presentation;
- jadikan Feature Catalog backend sebagai source of truth ID Feature Grant; registry capability lokal tidak menyintesis ID grant dan route metadata dimiliki app route catalog;
- terjemahkan kegagalan transport/kontrak menjadi `AccessControlFailure` yang stabil dan biarkan Presentation memiliki pesan serta toast;
- validasi seluruh entry yang dikonsumsi tanpa silent skipping; map response command yang tidak memiliki output bermakna menjadi `void`;
- batasi sinkronisasi Own Profile ke field personal; perubahan Role, Feature, username, login method, dan ID hanya berasal dari lifecycle Auth;
- gunakan invalidation terarah dalam query/mutation adapter dan jangan gunakan optimistic update untuk operasi administratif pada fase ini;
- bedakan READ route dari hak mutation: action administratif hanya tersedia bila principal memiliki Feature Key terkait, sementara backend tetap menjadi security authority;
- buat route catalog framework-independent di `app/navigation` sebagai sumber metadata untuk Auth policy, sidebar, breadcrumb, dan no-access links;
- gunakan Feature Key, bukan nama/fuzzy match, untuk authority dan Feature Grant;
- jadikan `/permissions` compatibility redirect ber-policy `READ_ROLE` menuju `/roles`, lalu hapus setelah minimal satu rilis produksi dan pada cleanup Fase 7;
- hapus operasi access-control tanpa consumer produksi dan jangan membuat port/use case spekulatif;
- hapus deep import antar pseudo-feature secara incremental.

**Syarat selesai:** Consumer hanya menggunakan public API bounded context dan profile update tidak mengorkestrasi storage/store/cache di satu hook.

**Hasil:** Seluruh consumer eksternal sekarang menggunakan public API `features/access-control`. Pseudo-feature `roles`, `users`, dan `permissions` serta flat legacy API/hook/type telah dihapus. Route catalog di `app/navigation` menjadi sumber tunggal policy, navigasi, breadcrumb, dan fallback no-access; `/permissions` dipertahankan sebagai compatibility redirect ber-policy `READ_ROLE` menuju `/roles`. Manifest arsitektur turun dari 39 menjadi 17 legacy violation dan `access-control` telah tercatat sebagai migrated feature ketiga. Verifikasi akhir lulus untuk architecture check, lint, 79 test files/315 tests, dan production build.

### Fase 5 — Feature berisiko sedang

**Status:** Selesai pada 2026-09-16. Keputusan lintas feature, hasil Slice 5.1 Data Quality, Slice 5.2 Dashboard, Slice 5.3 Metadata, Slice 5.4 Reference, perubahan allowlist, dan command verifikasi dicatat di [`phase-5-medium-risk-features.md`](./migration/phase-5-medium-risk-features.md).

Urutan yang disarankan:

1. Data Quality;
2. Dashboard;
3. Metadata;
4. Reference.

Urutan dapat berubah berdasarkan roadmap produk. Migrasikan hanya feature yang sedang aktif disentuh bila kapasitas terbatas.

**Hasil:** Keempat feature berisiko sedang sekarang menggunakan Domain/Application/Infrastructure/Presentation boundary dan public feature API. Manifest arsitektur turun dari 17 menjadi 5 legacy violation, tanpa exception Fase 5; violation tersisa seluruhnya milik CDC/Fase 6. Verifikasi akhir lulus untuk architecture check, lint, 88 test files/330 tests, dan production build.

### Fase 6 — CDC secara use-case slice

**Status:** Selesai pada 2026-09-16. Keputusan lintas slice dan hasil implementasi dicatat di [`phase-6-cdc.md`](./migration/phase-6-cdc.md).

**Hasil:** Seluruh Slice 6.0 sampai 6.8 selesai. Routing detail, read flow list/detail, runtime status/actions, connection testing, SSL upload, source create/edit, destination database/ClickHouse, dan Kafka create/edit telah dipindahkan bertahap ke Domain/Application/Infrastructure/Presentation. Guideline kini terdiri dari typed static catalog, satu navigation/filter hook, dan Presentation renderer tanpa Domain/Application ceremony. Generic connector-config dan Kafka API legacy telah dihapus. Manifest mencatat 0 legacy rule violation dan 2 legacy cycle. CDC tetap tercatat sebagai legacy feature karena audit promosi masih menemukan 28 file legacy-shaped; rename/facade cleanup dan ratifikasi status menjadi scope Fase 7.

Migrasikan berdasarkan vertical slice, bukan berdasarkan jenis file:

1. characterization dan seam preparation;
2. list dan detail connector;
3. status dan connector actions;
4. connection testing;
5. SSL upload;
6. source creation/editing;
7. destination creation/editing;
8. Kafka creation/editing;
9. guideline presentation decomposition.

Setiap slice harus tetap deployable. Hindari memindahkan seluruh `cdc.hooks.ts` atau seluruh form dalam satu perubahan besar.

### Fase 7 — Cleanup dan ratifikasi dokumentasi

**Status:** Selesai pada 2026-09-16. Hasil cleanup, ratifikasi, dan verifikasi dicatat di [`phase-7-cleanup-and-ratification.md`](./migration/phase-7-cleanup-and-ratification.md).

**Aktivitas:**

- hapus adapter legacy setelah tidak ada consumer;
- hapus compatibility barrel yang sudah tidak diperlukan;
- naikkan architecture lint rule dari warning menjadi error;
- perbarui `ARCHITECTURE.md` agar menggambarkan implementasi aktual dan pertahankan `ARCHITECTURE-SNAPSHOT.md` sebagai rekaman kondisi awal;
- simpan dokumen ini sebagai decision history atau ubah status menjadi adopted.

**Hasil:** Seluruh compatibility facade CDC yang tersisa telah dipindahkan ke Presentation atau dihapus, CDC menjadi migrated feature kedelapan, dan konstanta default Kafka yang dipakai mapper menjadi milik Domain. Dua dependency cycle terakhir pada barrel `components`/`shared` diputus melalui direct internal imports. Architecture enforcement kini menghasilkan 0 legacy feature, 0 violation, dan 0 cycle; rule layer ESLint serta architecture check bersifat error. `ARCHITECTURE.md` telah ditulis ulang sebagai dokumentasi implementasi aktual, `ARCHITECTURE-SNAPSHOT.md` dipertahankan, dan dokumen rencana ini berstatus adopted sebagai decision history.

---

## 12. Prioritas Migrasi

| Area | Kompleksitas | Risiko regresi | Nilai sebagai pilot | Urutan rekomendasi |
|---|---:|---:|---:|---:|
| Activity Log | Rendah | Rendah | Tinggi | 1 |
| Auth/router access | Sedang–tinggi | Sangat tinggi | Rendah | 2, setelah convention terbukti |
| Access Control | Tinggi | Tinggi | Sedang | 3 |
| Data Quality | Sedang | Sedang | Sedang | 4 |
| Dashboard | Sedang | Sedang | Sedang | 5 |
| Metadata | Sedang–tinggi | Sedang–tinggi | Rendah | 6 |
| Reference | Sedang | Sedang | Rendah | 7 |
| CDC | Sangat tinggi | Sangat tinggi | Rendah | Terakhir, per slice |

Urutan implementasi harus tetap mempertimbangkan roadmap. Feature yang sedang mengalami perubahan bisnis besar dapat dimigrasikan ketika disentuh, selama foundation dan guardrail sudah tersedia.

---

## 13. Trade-off dan Konsekuensi

### 13.1 Feature-first dengan layer internal vs empat layer global

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Feature-first + layer internal | Ownership jelas, migrasi incremental, file yang berubah bersama tetap dekat | Ada pengulangan nama folder dan convention harus dijaga |
| Empat layer global | Bentuk layer sangat terlihat | Perubahan satu feature tersebar, folder cepat membesar, ownership lebih sulit |

**Rekomendasi:** Feature-first + layer internal.

### 13.2 Use case dan gateway abstraction

**Kelebihan:**

- business flow mudah diuji;
- Axios dan backend contract tidak bocor;
- mock lebih sederhana;
- perubahan transport lebih terisolasi.

**Kekurangan:**

- jumlah file bertambah;
- CRUD yang sangat sederhana dapat terasa verbose;
- butuh disiplin penamaan.

**Mitigasi:** Jangan membuat wrapper yang hanya meneruskan parameter tanpa memberi boundary atau nilai testing. Untuk read-only sederhana, Application port dan typed gateway sudah cukup; use case ditambahkan ketika terdapat orkestrasi, policy, beberapa dependency, workflow, atau test seam yang nyata.

### 13.3 DTO mapper

**Kelebihan:** UI dan domain stabil ketika backend berubah; variasi field berhenti di Infrastructure.

**Kekurangan:** Mapping menambah kode dan perlu test.

**Rekomendasi:** Wajib pada endpoint dengan envelope kompleks, alternate field naming, atau model yang berbeda dari UI. Opsional untuk primitive response yang benar-benar identik.

### 13.4 Dependency injection

| Opsi | Kelebihan | Kekurangan |
|---|---|---|
| Factory + React Context kecil | Explicit, mudah diuji, tanpa library tambahan | Sedikit provider boilerplate |
| Feature `composition.ts` | Sangat sederhana dan cocok untuk migrasi | Boundary sedikit lebih pragmatis; perlu exception rule |
| DI container | Fleksibel pada system besar | Terlalu kompleks untuk ukuran project saat ini |

**Rekomendasi:** Factory + Context untuk auth/cross-cutting atau dependency yang berubah saat runtime. `composition.ts` adalah mekanisme resmi untuk feature sederhana dengan batas wiring yang ketat. Jangan gunakan DI container.

### 13.5 TanStack Query sebagai Presentation Adapter

**Kelebihan:** Query lifecycle dekat dengan kebutuhan screen; Application tetap framework-independent.

**Kekurangan:** Query hook perlu menerima Application dependency yang sudah dirangkai; ada sedikit wiring tambahan.

**Rekomendasi:** Tetap gunakan TanStack Query. Jangan membuat abstraction cache generik yang meniru seluruh API TanStack Query.

### 13.6 Domain layer yang selektif

**Kelebihan:** Menghindari empty entity/service dan ceremony pada static screen.

**Kekurangan:** Struktur antar-feature tidak selalu simetris dan membutuhkan judgment saat code review.

**Rekomendasi:** Consistency diprioritaskan pada aturan dependency dan naming, bukan pada jumlah folder yang sama.

### 13.7 Generic DataProvider vs typed feature gateway

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| Generic DataProvider | Cepat untuk CRUD seragam; reuse tinggi | Resource string dan response normalization mudah bocor; domain semantics lemah |
| Typed feature gateway | Type-safe, menggunakan bahasa domain, mapping eksplisit | Lebih banyak interface/adapter |

**Rekomendasi:** Typed feature gateway sebagai default. Generic DataProvider hanya untuk backend resource yang benar-benar uniform.

### 13.8 Public barrel

**Kelebihan:** Internal feature dapat berubah tanpa mengubah consumer dan cross-feature coupling terlihat.

**Kekurangan:** Barrel yang terlalu besar dapat menyembunyikan ownership dan memicu circular import.

**Rekomendasi:** Satu public `index.ts` tipis per feature. Hindari barrel untuk setiap folder kecil.

### 13.9 Migrasi incremental

**Kelebihan:** Risiko rendah, mudah direview, aplikasi selalu deployable.

**Kekurangan:** Struktur lama dan baru hidup berdampingan; temporary adapter menambah kompleksitas.

**Rekomendasi:** Terima dual structure untuk sementara, tetapi setiap exception harus memiliki owner atau fase penghapusan.

---

## 14. Risiko Migrasi dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Circular dependency dari barrel | Build/test tidak stabil | Public barrel tipis; internal import relatif; architecture check |
| Perubahan cache behavior | Data stale atau request ganda | Characterization test query key/invalidation; satu QueryClient |
| Auth regression | User gagal login atau mendapat akses salah | Migrasikan setelah pilot; test login/refresh/logout/guard sebelum refactor |
| Type duplication | Model membingungkan | Suffix berdasarkan peran: DTO, Model, ViewModel, FormValues |
| Over-abstraction | Delivery melambat | Layer selektif; tidak membuat wrapper tanpa nilai |
| Big-bang pada CDC | Review sulit dan defect tinggi | Migrasi per use-case slice |
| Shared kembali menjadi dumping ground | Coupling tersembunyi | Shared acceptance criteria dan owner |
| Legacy exception permanen | Boundary target tidak pernah tercapai | Catat exception dan selesaikan per fase |
| Mapping mengubah behavior | Data tampil berbeda | Golden/fixture test untuk DTO mapper |

---

## 15. Definition of Done per Feature

Sebuah feature dianggap telah mengikuti arsitektur target bila:

- [x] Presentation tidak mengimpor Axios, raw API DTO, atau browser storage.
- [x] Application dan Domain tidak mengimpor React atau library UI.
- [x] HTTP/storage/file upload hanya berada di Infrastructure.
- [x] Raw backend response dipetakan sebelum masuk Application/Presentation bila bentuknya berbeda.
- [x] Business rule penting dapat diuji tanpa React renderer.
- [x] TanStack Query key dan invalidation tetap berada di Presentation adapter.
- [x] State ownership tidak terduplikasi antara TanStack Query dan Zustand.
- [x] Consumer eksternal hanya mengimpor public API feature.
- [x] Shared module tidak mengimpor feature.
- [x] Tidak ada dependency cycle baru.
- [x] Existing behavior memiliki regression test yang memadai.
- [x] Test, lint, type-check, dan build berhasil.
- [x] Dokumentasi architecture diperbarui bila keputusan target berubah.

---

## 16. Metrik Keberhasilan

Metrik berikut lebih berguna daripada sekadar menghitung jumlah folder:

- zero import dari Domain/Application ke React, Axios, Zustand, atau TanStack;
- zero import dari shared/infrastructure platform ke internal feature;
- zero raw API DTO yang digunakan langsung oleh component untuk endpoint kompleks;
- satu `QueryClient` application-wide;
- penurunan jumlah component/hook berukuran sangat besar;
- business rule utama memiliki pure unit test;
- feature lint boundary dapat dijalankan di CI;
- waktu perubahan backend contract terutama terbatas pada DTO/mapper Infrastructure;
- jumlah deep import lint violation turun pada setiap fase;
- tidak ada peningkatan regression rate selama migrasi.

Target angka spesifik sebaiknya ditetapkan setelah baseline otomatis tersedia.

---

## 17. Keputusan yang Diratifikasi

- Nama bounded context tetap `access-control`; pseudo-feature `users`, `roles`, dan `permissions` telah dilebur ke dalamnya.
- `DataProvider/useCrud` tanpa consumer produksi dihapus, bukan dipertahankan sebagai abstraction spekulatif.
- Route catalog di `app/navigation` menjadi sumber metadata bagi access policy, sidebar, breadcrumb, dan fallback link.
- Zod digunakan selektif pada boundary runtime yang kritis atau tidak stabil; DTO stabil tetap diamankan oleh mapper dan test kontrak.
- Provider digunakan untuk Auth/cross-cutting state, sedangkan feature memakai `composition.ts` sebagai seam dependency resmi.
- Filter/pagination tetap lokal per screen sampai ada kebutuhan produk nyata untuk URL-shareable state.
- Enforcement menggunakan ESLint ditambah custom architecture graph test; dependency-cruiser tidak diperlukan selama cakupan guardrail ini memadai.

---

## 18. Langkah Pertama Setelah Planning Disetujui

Urutan perubahan pertama yang disarankan:

1. ✅ Buat ADR singkat tentang feature-first four-layer architecture.
2. ✅ Ambil baseline `test`, `lint`, dan `build`.
3. ✅ Buat daftar dependency violation existing sebagai allowlist sementara.
4. ✅ Pastikan hanya ada satu application-wide `QueryClient`.
5. ✅ Buat public API tipis untuk seluruh feature yang memiliki consumer eksternal, termasuk Activity Log.
6. ✅ Migrasikan Activity Log sebagai pilot tanpa perubahan behavior.
7. ✅ Review hasil pilot: jumlah boilerplate, kemudahan test, dan ergonomi import.
8. ✅ Ratifikasi convention sebelum menyentuh auth atau CDC.

Prinsip delivery untuk setiap pull request:

- satu bounded context atau satu use-case slice;
- hindari mencampur pemindahan arsitektur dengan perubahan desain UI;
- hindari mengubah kontrak backend dan struktur frontend pada saat yang sama;
- pertahankan compatibility export selama consumer belum seluruhnya dimigrasikan;
- hapus compatibility layer segera setelah consumer terakhir berpindah.

---

## 19. Rekomendasi Akhir

Arsitektur ideal untuk project ini bukan Clean Architecture yang sepenuhnya abstrak dan juga bukan mempertahankan seluruh logic di `hooks.ts`. Titik tengah yang direkomendasikan adalah:

> **Feature-first untuk ownership, empat layer untuk dependency direction, dan abstraction hanya pada boundary yang memiliki nilai nyata.**

Prioritas terpenting bukan membuat ulang seluruh folder, melainkan:

1. memisahkan model bisnis dari DTO dan View Model;
2. menghentikan dependency dari shared/infrastructure ke internal feature;
3. mengekstrak use case dari React hook yang terlalu kompleks;
4. menjadikan HTTP dan storage sebagai adapter;
5. menetapkan satu composition root;
6. memberlakukan aturan import secara bertahap;
7. membuktikan pendekatan melalui Activity Log sebelum migrasi area berisiko tinggi.

Dengan pendekatan tersebut, project dapat bergerak menuju arsitektur empat layer tanpa big-bang rewrite dan tanpa menghentikan pengembangan fitur bisnis.
