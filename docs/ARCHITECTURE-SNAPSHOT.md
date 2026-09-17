# 🏗️ Arsitektur Proyek — Admin Dashboard

> Dokumentasi arsitektur dari level tertinggi (deployment & tech stack) hingga level terendah (komponen & utility).

---

## 📋 Daftar Isi

1. [Overview Proyek](#1-overview-proyek)
2. [Tech Stack](#2-tech-stack)
3. [Deployment & Infrastruktur](#3-deployment--infrastruktur)
4. [Struktur Direktori Top-Level](#4-struktur-direktori-top-level)
5. [Arsitektur Aplikasi](#5-arsitektur-aplikasi)
   - [Entry Point & Bootstrap](#51-entry-point--bootstrap)
   - [Authentication Flow](#52-authentication-flow)
   - [Routing & Access Control](#53-routing--access-control)
6. [Lapisan Fitur (Feature Layer)](#6-lapisan-fitur-feature-layer)
7. [Lapisan Data (Data Layer)](#7-lapisan-data-data-layer)
   - [DataProvider Pattern](#71-dataprovider-pattern)
   - [HTTP Client (Axios)](#72-http-client-axios)
   - [Server State — TanStack Query](#73-server-state--tanstack-query)
8. [Lapisan State Global (Store Layer)](#8-lapisan-state-global-store-layer)
9. [Lapisan Komponen (Component Layer)](#9-lapisan-komponen-component-layer)
10. [Shared Layer](#10-shared-layer)
11. [Library Layer](#11-library-layer-lib)
12. [Alur Data End-to-End](#12-alur-data-end-to-end)
13. [Dependency Graph Antar Layer](#13-dependency-graph-antar-layer)
14. [Konvensi & Aturan Pemrograman](#14-konvensi--aturan-pemrograman)
15. [Tooling & DX](#15-tooling--dx)

---

## 1. Overview Proyek

**Admin Dashboard** adalah Single Page Application (SPA) berbasis React untuk pengelolaan internal, mencakup fitur Data Quality, Metadata, CDC Connector, Activity Log, Users, Roles, Permissions, dan Access Control.

| Atribut | Nilai |
|---|---|
| Nama Package | `unem-dashboard` |
| Framework | React 19 + Vite 8 |
| Bahasa | TypeScript 6 |
| Styling | Tailwind CSS v4 |

---

## 2. Tech Stack

| Kategori | Library | Versi |
|---|---|---|
| **UI Framework** | React | 19.x |
| **Build Tool** | Vite | 8.x |
| **Bahasa** | TypeScript | 6.x |
| **Styling** | Tailwind CSS | 4.x |
| **UI Primitives** | Radix UI / Shadcn | 1.x |
| **Routing** | TanStack Router | 1.x |
| **Server State** | TanStack Query | 5.x |
| **Client State** | Zustand | 5.x |
| **HTTP Client** | Axios | 1.x |
| **Form** | React Hook Form + TanStack Form | 7.x / 1.x |
| **Validasi** | Zod | 4.x |
| **Tabel** | TanStack Table | 9.x |
| **Grafik** | Recharts | 3.x |
| **Flow Diagram** | React Flow (@xyflow/react) | 12.x |
| **Toast** | Sonner | 2.x |
| **Icons** | Lucide React | 1.x |
| **Date** | date-fns | 4.x |
| **Testing** | Vitest + Testing Library | 4.x |

---

## 3. Deployment & Infrastruktur

```mermaid
flowchart TD
    DEV["👨‍💻 Developer\npush / merge to branch"]

    subgraph CI_CD["CI/CD — Jenkinsfile"]
        BUILD["yarn build\n(tsc + vite build)"]
        TEST["yarn test\n(vitest)"]
        SONAR["SonarQube\nCode Quality Scan"]
    end

    subgraph DOCKER["Docker Container"]
        ENTRYPOINT["docker-entrypoint.sh\nInject window._env_\n(API URLs, feature flags)"]

        subgraph NGINX["Nginx Server"]
            STATIC["dist/\n(Vite build output)"]
            FALLBACK["SPA Fallback\ntry_files → index.html"]
            GZIP["gzip compression"]
        end
    end

    BROWSER["🌐 Browser\nRead window._env_\nvia runtime-config.ts"]

    DEV --> CI_CD
    BUILD --> TEST
    TEST --> SONAR
    SONAR --> DOCKER
    ENTRYPOINT --> NGINX
    STATIC --> FALLBACK
    DOCKER --> BROWSER

    style CI_CD fill:#1e3a5f,color:#fff
    style DOCKER fill:#1a4731,color:#fff
    style NGINX fill:#2d4a2d,color:#fff
```

### Runtime Configuration

`docker-entrypoint.sh` menginject environment variable ke `window._env_` sebelum Nginx melayani request. Aplikasi membacanya via `src/lib/runtime-config.ts` agar config bisa berubah tanpa rebuild.

```
.env.development   →  development lokal (import.meta.env)
.env.production    →  production (window._env_ via Docker)
```

---

## 4. Struktur Direktori Top-Level

```
admin-dashboard/
├── src/
│   ├── main.tsx              Entry point React
│   ├── App.tsx               Root component + AuthGate
│   ├── index.css             Global styles (Tailwind + CSS vars)
│   │
│   ├── routes/               Routing (TanStack Router)
│   ├── features/             Domain features (business logic)
│   ├── components/           Reusable UI components
│   ├── shared/               Cross-feature hooks, types, constants
│   ├── store/                Global state (Zustand stores)
│   ├── lib/                  Core utilities (axios, auth, query client)
│   ├── provider/             React Context providers
│   ├── types/                Global TypeScript types
│   ├── assets/               Static assets
│   └── test/                 Test setup & utilities
│
├── docs/                     Dokumentasi proyek
├── public/                   Static public assets
├── Dockerfile
├── docker-compose.yml
├── Jenkinsfile
├── nginx.conf
├── vite.config.ts
└── package.json
```

---

## 5. Arsitektur Aplikasi

### 5.1 Entry Point & Bootstrap

```mermaid
flowchart TD
    HTML["index.html"]
    MAIN["main.tsx\nReactDOM.render"]
    APP["App.tsx"]

    subgraph PROVIDERS["Providers"]
        QCP["QueryClientProvider\nstaleTime: 5min, retry: 1"]
        AUTHGATE["AuthGate\nSession validation on mount"]
        TOASTER["Toaster\nSonner — bottom-right"]
    end

    subgraph AUTHGATE_STATES["AuthGate States"]
        LOADING["⏳ Loading Spinner\n(isLoading: true)"]
        LOGIN["🔐 LoginForm\n(isAuthenticated: false)"]
        ROUTER["🗺️ RouterProvider\n(isAuthenticated: true)"]
    end

    THEME["ThemeStore\nSync dark/light ke\ndocument.documentElement"]

    HTML --> MAIN --> APP
    APP --> QCP
    QCP --> AUTHGATE
    QCP --> TOASTER
    APP --> THEME
    AUTHGATE --> LOADING
    AUTHGATE --> LOGIN
    AUTHGATE --> ROUTER

    style PROVIDERS fill:#1e3a5f,color:#fff
    style AUTHGATE_STATES fill:#3a1e5f,color:#fff
```

### 5.2 Authentication Flow

```mermaid
flowchart TD
    MOUNT["App Mount\nAuthGate.useEffect"]

    CHECK_LS{{"localStorage\n'auth' ada?"}}

    NO_LS["setLoading(false)\n→ tampilkan LoginForm"]

    API_CHECK["checkSession()\nAPI call ke /check-session"]

    CHECK_VALID{{"Session\nvalid?"}}

    SUCCESS["setStoredAuth (update user)\nlogin(user)\n→ tampilkan RouterProvider"]

    FAIL["clearStoredAuth()\nlogout()\n→ tampilkan LoginForm"]

    subgraph TOKEN_REFRESH["Axios 401 Interceptor (background)"]
        T401["Response 401"]
        REFRESH["refreshAccessToken()"]
        RETRY["Retry original request"]
        FAIL_REFRESH["Reject error ke caller"]
    end

    MOUNT --> CHECK_LS
    CHECK_LS -- "Tidak ada" --> NO_LS
    CHECK_LS -- "Ada" --> API_CHECK
    API_CHECK --> CHECK_VALID
    CHECK_VALID -- "Ya" --> SUCCESS
    CHECK_VALID -- "Tidak" --> FAIL

    T401 --> REFRESH
    REFRESH -- "Berhasil" --> RETRY
    REFRESH -- "Gagal" --> FAIL_REFRESH

    style TOKEN_REFRESH fill:#3a2a1e,color:#fff
```

**localStorage Strategy:**
- `auth` → `{ token, refreshToken, user }` (object lengkap)
- `token` → token string saja (legacy compatibility)

### 5.3 Routing & Access Control

```mermaid
graph TD
    ROOT["rootRoute\n/"]

    LOGIN_R["loginRoute\n/login\n🔓 Public"]

    subgraph LAYOUT["layoutRoute — DashboardLayout\n🔒 beforeLoad: checkSession()"]
        DASH["/ → DashboardPage"]
        DQ["/data-quality → DataQualityPage"]
        META["/metadata → Metadata"]
        META_D["/metadata/:id → MetadataDetailPage"]
        REF["/reference → ReferencePage"]
        CDC_C["/cdc-connector → CDCConnectorPage"]
        CDC_SRC["/cdc-connector/source"]
        CDC_DST["/cdc-connector/destination"]
        CDC_G["/cdc-guideline → GuidelinePage"]
        ACT["/activity-log → ActivityLogPage"]
        FEAT["/feature-management → FeatureManagementPage"]
        USR["/users → UsersPage"]
        ROLES["/roles → RolesPage"]
        PERMS["/permissions → PermissionsPage"]
        SET["/settings → SettingsPage"]
        NOACC["/no-access → NoAccessPage"]
    end

    GUARD["guardRouteAccess(path)\ncanAccessPath() → user.featureKeys\n❌ redirect /no-access jika tidak ada akses"]

    ROOT --> LOGIN_R
    ROOT --> LAYOUT
    DASH & DQ & META & META_D & REF --> GUARD
    CDC_C & CDC_SRC & CDC_DST & CDC_G --> GUARD
    ACT & FEAT & USR & ROLES & PERMS & SET --> GUARD

    style LAYOUT fill:#1e3a5f,color:#fff
    style GUARD fill:#5f1e1e,color:#fff
```

---

## 6. Lapisan Fitur (Feature Layer)

### Anatomi Sebuah Fitur

```mermaid
flowchart LR
    subgraph FEATURE["features/&lt;nama-fitur&gt;/"]
        TYPES["&lt;feature&gt;.types.ts\nTypeScript types & interfaces"]
        API["&lt;feature&gt;.api.ts\nHTTP functions (Axios)"]
        QUERY["&lt;feature&gt;.query.ts\nqueryOptions (queryKey + queryFn)"]
        HOOKS["&lt;feature&gt;.hooks.ts\nuseQuery/useMutation + UI state"]
        CONST["&lt;feature&gt;.constants.ts\nKonstanta spesifik fitur"]
        COMPONENTS["components/\n&lt;feature&gt;-page.tsx\nUI Rendering"]
    end

    TYPES --> API
    TYPES --> QUERY
    TYPES --> HOOKS
    API --> QUERY
    QUERY --> HOOKS
    CONST --> HOOKS
    HOOKS --> COMPONENTS
```

### Daftar Fitur

| Fitur | Direktori | Deskripsi |
|---|---|---|
| **Auth** | `features/auth/` | Login, session check, logout |
| **Dashboard** | `features/dashboard/` | Grafik ringkasan, breach SLA, chart interaktif |
| **Data Quality** | `features/data-quality/` | Monitoring kualitas data |
| **Metadata** | `features/metadata/` | Manajemen metadata & detail view |
| **Reference** | `features/reference/` | Data referensi |
| **CDC** | `features/cdc/` | CDC Connector — source, destination, guideline |
| **Activity Log** | `features/activity-log/` | Log aktivitas pengguna |
| **Users** | `features/users/` | Manajemen pengguna |
| **Roles** | `features/roles/` | Manajemen role/grup |
| **Permissions** | `features/permissions/` | Manajemen permission |
| **Access Control** | `features/access-control/` | Konfigurasi hak akses + helper untuk `lib/auth.ts` |

> **Catatan**: `access-control` juga mengekspor `findLocalProjectFeature` dan `getLocalReadFeaturesByPath` yang dipakai oleh `lib/auth.ts` untuk validasi route access — bukan hanya fitur UI.

---

## 7. Lapisan Data (Data Layer)

### 7.1 DataProvider Pattern

Terinspirasi dari **Refine.js DataProvider**, memisahkan "cara ambil data" dari "siapa yang ambil data".

```mermaid
classDiagram
    class DataProvider {
        <<interface>>
        +getList(resource, pagination, filters, sorters) GetListResponse
        +getOne(resource, id) GetOneResponse
        +getMany(resource, ids) GetManyResponse
        +create(resource, variables) CreateResponse
        +update(resource, id, variables) UpdateResponse
        +deleteOne(resource, id) DeleteOneResponse
        +custom(url, method, payload, query) CustomResponse
        +getApiUrl() string
    }

    class DataProviderImpl {
        -apiUrl: string
        -httpClient: AxiosInstance
        +getList() normalizeResponseFormat()
        +create() httpClient.post()
        +update() httpClient.put()
        +deleteOne() httpClient.delete()
        +custom() httpClient request
    }

    class DataProviderContext {
        <<React.Context>>
        +Provider: DataProviders
        +useDataProvider() DataProvider
    }

    class useCrud {
        <<shared/hooks>>
        +useList()
        +useOne()
        +useCreate()
        +useUpdate()
        +useDelete()
        +useCustomMutation()
    }

    DataProvider <|.. DataProviderImpl : implements
    DataProviderImpl --> DataProviderContext : provides
    DataProviderContext --> useCrud : consumed by
```

**Response normalisasi** di `dataProvider.getList`:
```
data.data.content  →  paginated Spring Boot format
data.content       →  flat paginated format
data.data[]        →  array format
data               →  raw format
```

### 7.2 HTTP Client (Axios)

```mermaid
sequenceDiagram
    participant FEAT as Feature API
    participant AXIOS as createAxios(baseURL)
    participant CACHE as instanceCache (Map)
    participant REQ_I as Request Interceptor
    participant SERVER as API Server
    participant RES_I as Response Interceptor
    participant REFRESH as refreshAccessToken()

    FEAT->>AXIOS: createAxios(baseURL)
    AXIOS->>CACHE: get(baseURL)
    alt Instance sudah ada
        CACHE-->>AXIOS: return cached instance
    else Instance baru
        AXIOS->>AXIOS: axios.create({ baseURL })
        AXIOS->>CACHE: set(baseURL, instance)
    end

    FEAT->>REQ_I: http.get('/endpoint')
    REQ_I->>REQ_I: Cek /public/ → skip token
    REQ_I->>REQ_I: Inject Authorization: Bearer <token>
    REQ_I->>SERVER: GET /endpoint

    alt Response 200
        SERVER-->>RES_I: 200 OK
        RES_I-->>FEAT: return response.data
    else Response 401
        SERVER-->>RES_I: 401 Unauthorized
        RES_I->>REFRESH: refreshAccessToken()
        alt Refresh berhasil
            REFRESH-->>RES_I: { accessToken }
            RES_I->>SERVER: Retry request + token baru
            SERVER-->>FEAT: 200 OK
        else Refresh gagal
            REFRESH-->>RES_I: Error
            RES_I-->>FEAT: Reject error original
        end
    end
```

### 7.3 Server State — TanStack Query

```mermaid
flowchart TD
    subgraph QUERY_FILE["&lt;feature&gt;.query.ts"]
        QO["queryOptions({\n  queryKey: ['resource', params],\n  queryFn: () => api.getData()\n})"]
    end

    subgraph HOOKS_FILE["&lt;feature&gt;.hooks.ts"]
        UQ["useQuery(featureQueryOptions(params))"]
        UM["useMutation(...)"]
    end

    subgraph CACHE["TanStack Query Cache"]
        KEY1["['resource', 'list', page, filters]"]
        KEY2["['resource', 'detail', id]"]
    end

    subgraph INVALIDATION["Cache Invalidation setelah Mutasi"]
        CREATE_INV["create → invalidate ['resource']"]
        UPDATE_INV["update → invalidate ['resource','list']\n         + ['resource','detail', id]"]
        DELETE_INV["delete → invalidate ['resource','list']"]
    end

    QO --> UQ
    UQ --> CACHE
    UM --> INVALIDATION
    INVALIDATION --> CACHE

    style CACHE fill:#1e3a5f,color:#fff
    style INVALIDATION fill:#3a1e1e,color:#fff
```

---

## 8. Lapisan State Global (Store Layer)

```mermaid
erDiagram
    AuthStore {
        AuthUser-or-null user
        boolean isAuthenticated
        boolean isLoading
    }
    AuthStore ||--o{ AuthUser : contains

    AuthUser {
        string username
        string fullname
        string email
        string role
        AuthFeature[] features
        string[] featureKeys
        SidebarMenuGroup[] featureGroups
    }

    ThemeStore {
        string theme
    }

    SidebarStore {
        boolean isOpen
    }

    MetadataBreadcrumbStore {
        string[] breadcrumb
    }
```

| Store | File | Persistensi |
|---|---|---|
| `AuthStore` | `auth-store.ts` | In-memory + localStorage sync manual |
| `ThemeStore` | `theme-store.ts` | localStorage (persist middleware) |
| `SidebarStore` | `sidebar-store.ts` | In-memory |
| `MetadataBreadcrumbStore` | `metadata-breadcrumb-store.ts` | In-memory |

---

## 9. Lapisan Komponen (Component Layer)

### Hierarki Komponen

```mermaid
graph TD
    subgraph LEVEL1["Level 1 — ui/"]
        UI["Shadcn/Radix Primitives\nbutton · input · select · table\ndialog · sheet · badge · card\navatar · tooltip · skeleton\npopover · checkbox · tabs · ..."]
    end

    subgraph LEVEL2["Level 2 — atoms/"]
        ATM["Custom Primitives\nbutton · dialog\ncalendar · progress\nradio-group"]
    end

    subgraph LEVEL3["Level 3 — composite/"]
        COMP["Komponen Gabungan\nrange-picker\ndrop-checkbox\nselect-dropdown"]
    end

    subgraph LEVEL4["Level 4 — organisms/"]
        ORG["Komponen Kompleks\nEstablishedTable\n(search + filter + sort + pagination)"]
        SVG["svg-resource\n(static SVG assets)"]
    end

    subgraph LEVEL5["Level 5 — layout/"]
        LAY["Struktur Halaman\nDashboardLayout\nNavbar · Sidebar\nPageLayout"]
    end

    LEVEL1 --> LEVEL2
    LEVEL2 --> LEVEL3
    LEVEL3 --> LEVEL4
    LEVEL4 --> LEVEL5

    style LEVEL1 fill:#1a2a4a,color:#fff
    style LEVEL2 fill:#1e3a3a,color:#fff
    style LEVEL3 fill:#2a3a1a,color:#fff
    style LEVEL4 fill:#3a2a1a,color:#fff
    style LEVEL5 fill:#3a1a2a,color:#fff
```

### EstablishedTable — Internal Structure

```mermaid
graph LR
    ET["EstablishedTable"]

    ET --> SEARCH["Search Input\n(debounced)"]
    ET --> FILTER["Filter Sheet\n(side panel)"]
    ET --> COL_VIS["Column Visibility\nToggle"]
    ET --> TABLE["TanStack Table\n(rows + headers)"]
    ET --> PAGI["Pagination\n(prev/next/size)"]
    ET --> SKELETON["Skeleton Loading"]

    FILTER --> BADGES["Applied Filter Badges"]
    FILTER --> OPTIONS["Filter Options\n(checkbox / radio)"]
```

### DashboardLayout — Internal Structure

```mermaid
graph TD
    DL["DashboardLayout"]

    subgraph SIDEBAR["Sidebar"]
        LOGO["Logo"]
        MENU["Menu Groups\n(dari AuthUser.featureGroups)"]
        AVATAR["User Avatar"]
    end

    subgraph MAIN["main content"]
        NAVBAR["Navbar"]
        OUTLET["Outlet\n(halaman aktif)"]
    end

    subgraph NAVBAR_CONTENT["Navbar Content"]
        BREADCRUMB["Breadcrumb"]
        THEME_TOGGLE["Theme Toggle"]
        USER_DD["User Dropdown"]
    end

    DL --> SIDEBAR
    DL --> MAIN
    NAVBAR --> NAVBAR_CONTENT

    style SIDEBAR fill:#1e3a5f,color:#fff
    style MAIN fill:#1a4731,color:#fff
```

---

## 10. Shared Layer

### Shared Hooks

| Hook | Deskripsi |
|---|---|
| `useTable` | Search, sort, pagination, filter state management |
| `useCrud` | CRUD hooks di atas DataProvider |
| `useForm` | Form + validasi Zod + React Hook Form |
| `usePermission` | Check hak akses dari AuthStore |
| `useRouter` | Abstraksi navigasi TanStack Router |
| `useDebounce` | Debounce nilai input |
| `useMediaQuery` | Responsive breakpoint detection |

### `useTable` — Filter Draft State Machine

```mermaid
stateDiagram-v2
    [*] --> Idle : init dengan emptyFilter

    Idle --> FilterSheetOpen : user klik tombol Filter
    FilterSheetOpen --> FilterSheetOpen : user toggle value\n(tempDraft berubah)
    FilterSheetOpen --> Idle : user klik Close\n(tempDraft dibuang)
    FilterSheetOpen --> Applied : user klik Apply\n(draft = tempDraft)

    Applied --> Applied : refetch dengan\nqueryParams baru
    Applied --> FilterSheetOpen : user buka sheet lagi\n(tempDraft = draft)
    Applied --> Idle : user klik Reset
    Applied --> Applied : user remove badge\n(filter dihapus parsial)

    note right of FilterSheetOpen
        tempDraft: working state
        Tidak mempengaruhi API call
    end note

    note right of Applied
        draft: applied state
        Masuk ke queryParams
        → dikirim ke API
    end note
```

### Shared Types & Constants

```
shared/
├── types/
│   ├── global-types.ts      Tipe umum (pagination, dll.)
│   ├── filterTypes.ts       Tipe sistem filter tabel
│   └── columnsTypes.ts      Tipe konfigurasi kolom tabel
│
└── constant/
    ├── apiEndpoints.ts      Semua endpoint API terpusat
    ├── filterContent.ts     Opsi filter per fitur
    └── tableColumns.ts      Definisi kolom tabel reusable
```

---

## 11. Library Layer (`lib/`)

```mermaid
graph LR
    subgraph LIB["src/lib/"]
        AX["axios.ts\nFactory createAxios()\ninstanceCache + interceptors"]
        AUTH["auth.ts\nnormalizeAuthUser()\ncanAccessPath()\ngroupFeaturesForSidebar()"]
        AUTHTOKEN["auth-token.ts\nrefreshAccessToken()"]
        QC["query-client.ts\nQueryClient instance"]
        RC["runtime-config.ts\ngetApiUrl() ← window._env_"]
        DU["data-utils.ts\ngenerateFilter()\ngenerateSort()"]
        ADAPTER["adapter.ts\nGeneric transformer"]
        UTILS["utils.ts\ncn() class merge"]
    end

    AX --> AUTH
    AUTH --> AUTHTOKEN
    AX --> AUTHTOKEN
    AX --> RC
```

### `lib/auth.ts` — Fungsi Utama

| Fungsi | Deskripsi |
|---|---|
| `normalizeAuthUser(candidate)` | Parse raw API response → `AuthUser` |
| `groupFeaturesForSidebar(features)` | Bangun struktur menu sidebar dari fitur |
| `canAccessPath(path, user)` | Cek apakah user boleh akses route |
| `getStoredAuth()` | Baca & parse `localStorage['auth']` |
| `setStoredAuth(session)` | Simpan session ke localStorage |
| `clearStoredAuth()` | Hapus session dari localStorage |
| `normalizeAuthSession(payload)` | Parse berbagai format response login |

---

## 12. Alur Data End-to-End

Contoh: user membuka halaman `/activity-log` dengan tabel data.

```mermaid
sequenceDiagram
    participant USER as 👤 User
    participant ROUTER as TanStack Router
    participant GUARD as guardRouteAccess()
    participant PAGE as ActivityLogPage
    participant HOOK as useActivityLogHook
    participant USE_TABLE as useTable
    participant QUERY as TanStack Query
    participant API as activity-log.api.ts
    participant AXIOS as Axios Interceptor
    participant SERVER as API Server
    participant TABLE as EstablishedTable

    USER->>ROUTER: Navigasi ke /activity-log
    ROUTER->>GUARD: beforeLoad → guardRouteAccess('/activity-log')
    GUARD->>GUARD: canAccessPath() → cek user.featureKeys
    alt Punya akses
        GUARD-->>ROUTER: OK
        ROUTER->>PAGE: render ActivityLogPage
    else Tidak punya akses
        GUARD->>ROUTER: redirect('/no-access')
    end

    PAGE->>HOOK: useActivityLogHook()
    HOOK->>USE_TABLE: useTable({ filterOptions, emptyFilter, dateRange })
    USE_TABLE-->>HOOK: { queryParams, searchQuery, sort, ... }

    HOOK->>QUERY: useQuery(activityLogQueryOptions(queryParams))
    QUERY->>API: activityLog.api.ts → axiosInstance.get('/activities', { params })

    API->>AXIOS: Request interceptor
    AXIOS->>AXIOS: Inject Authorization: Bearer <token>
    AXIOS->>SERVER: GET /activities?page=0&size=10&...

    SERVER-->>AXIOS: Response 200 + data
    AXIOS-->>QUERY: return response.data
    QUERY-->>HOOK: { data, isLoading, isError }
    HOOK-->>PAGE: data terformat + state handlers

    PAGE->>TABLE: render EstablishedTable dengan data

    USER->>TABLE: Ganti halaman / ubah filter
    TABLE->>USE_TABLE: setCurrentPage() / handleApply()
    USE_TABLE->>QUERY: queryParams berubah → refetch otomatis
```

---

## 13. Dependency Graph Antar Layer

```mermaid
graph TD
    subgraph APP_LEVEL["App Level"]
        ROUTES["routes/\nRouter + Pages"]
    end

    subgraph FEATURE_LEVEL["Feature Level"]
        FEATURES["features/\nAPI · Query · Hooks · Components"]
    end

    subgraph SHARED_LEVEL["Shared Level"]
        SHARED["shared/\nHooks · Types · Constants"]
        COMPONENTS["components/\nUI · Atoms · Composite · Organisms · Layout"]
        STORE["store/\nZustand Stores"]
    end

    subgraph INFRA_LEVEL["Infrastructure Level"]
        LIB["lib/\nAxios · Auth · QueryClient · Utils"]
        PROVIDER["provider/\nDataProvider Context"]
        TYPES["types/\nGlobal TypeScript Types"]
    end

    ROUTES --> FEATURES
    ROUTES --> COMPONENTS
    ROUTES --> STORE

    FEATURES --> SHARED
    FEATURES --> COMPONENTS
    FEATURES --> STORE
    FEATURES --> LIB
    FEATURES --> PROVIDER

    SHARED --> LIB
    SHARED --> PROVIDER
    SHARED --> TYPES

    COMPONENTS --> LIB
    COMPONENTS --> STORE

    PROVIDER --> LIB

    style APP_LEVEL fill:#1e3a5f,color:#fff
    style FEATURE_LEVEL fill:#1a4731,color:#fff
    style SHARED_LEVEL fill:#3a2a1e,color:#fff
    style INFRA_LEVEL fill:#3a1e3a,color:#fff
```

**Aturan dependency (tidak boleh dibalik):**
- `infra` ← tidak boleh import dari `feature` atau `routes`
- `shared` ← tidak boleh import dari `feature`
- `feature` ← boleh import dari `shared`, `components`, `store`, `lib`, `provider`
- `routes` ← import dari semua layer

---

## 14. Konvensi & Aturan Pemrograman

### Pelarangan `any`

```typescript
// ❌ DILARANG
function foo(data: any) { ... }

// ✅ WAJIB
function foo(data: unknown) { ... }
function foo(data: Record<string, unknown>) { ... }
```

### Import Rule — Barrel File

```typescript
// ❌ DILARANG — import langsung ke internal fitur
import { MyType } from '@/features/dashboard/dashboard.types';

// ✅ WAJIB — lewat barrel index.ts
import { MyType } from '@/features/dashboard';
```

### Page Component — Default Export & Lazy Loading

```typescript
// router.tsx — import langsung (bukan dari barrel)
const DashboardPage = lazy(() =>
  import('@/features/dashboard/components/dashboard-page')
);

// dashboard-page.tsx — WAJIB default export
export default function DashboardPage() { ... }
```

### Inisialisasi DateRange Default

```typescript
// Wajib default 7 hari ke belakang
const [dateRange, setDateRange] = useState({
  from: addDays(new Date(), -7),
  to: new Date(),
});
```

### Toast Notification (Sonner)

```typescript
// Max 5 toast aktif, durasi 10 detik
toast.success('Berhasil!', { duration: 10000 });
```

---

## 15. Tooling & DX

```mermaid
graph LR
    subgraph CODE_QUALITY["Code Quality"]
        ESLINT["ESLint\nno-any, no-restricted-imports\nhooks rules"]
        PRETTIER["Prettier\nCode formatting"]
        TS["TypeScript 6\nStrict mode"]
    end

    subgraph GIT_HOOKS["Git Hooks"]
        HUSKY["Husky\npre-commit hooks"]
        COMMITLINT["Commitlint\nConventional Commits"]
        COMMITIZEN["Commitizen\nInteractive commit CLI"]
    end

    subgraph TESTING["Testing"]
        VITEST["Vitest\njsdom environment"]
        TL["Testing Library\nComponent tests"]
        COVERAGE["Coverage V8\nHTML + lcov reports"]
        SONAR_Q["SonarQube\nquality gate"]
    end

    subgraph DEAD_CODE["Dead Code Detection"]
        KNIP["knip\nUnused exports/files"]
    end

    HUSKY --> COMMITLINT
    HUSKY --> PRETTIER
    VITEST --> TL
    VITEST --> COVERAGE
    COVERAGE --> SONAR_Q

    style CODE_QUALITY fill:#1e3a5f,color:#fff
    style GIT_HOOKS fill:#1a4731,color:#fff
    style TESTING fill:#3a1e1e,color:#fff
    style DEAD_CODE fill:#3a3a1e,color:#fff
```

### Menjalankan Proyek

```bash
# Development
yarn dev

# Testing
yarn test             # run once
yarn test:watch       # watch mode
yarn test:coverage    # dengan coverage report

# Linting & Formatting
yarn lint
yarn format

# Build Production
yarn build
```

---

*Terakhir diperbarui: September 2026*
