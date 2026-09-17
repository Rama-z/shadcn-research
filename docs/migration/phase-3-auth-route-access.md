# Fase 3 — Auth dan route access foundation

Status: selesai pada 2026-09-15.

Dokumen ini mencatat migrasi Auth dan route access berdasarkan [ADR-0001](../adr/0001-adopt-pragmatic-feature-first-layered-frontend-architecture.md). Implementasi dilakukan sebagai enam slice deployable: Domain policy, Application contracts/service, browser repository dan HTTP gateway, bootstrap tunggal, Presentation/router integration, lalu cleanup compatibility.

## Boundary hasil migrasi

- Domain memiliki `AuthPrincipal` tanpa credential serta pure `evaluateRouteAccess` dan `hasFeature` yang hanya menerima input eksplisit.
- Application memiliki `AuthGateway`, `SessionRepository`, typed failure, serta `AuthSessionService` untuk login, restore, revalidate, logout, principal replacement, dan terminal expiry.
- Infrastructure memiliki Zod DTO validation, mapper, HTTP gateway, browser session repository, dan single-flight token refresher.
- Presentation memiliki `AuthProvider`, `useAuth`, `LoginForm`, dan route-access adapter.
- `composition.ts` merangkai repository, gateway, refresher, dan service. App composition root membuat satu instance yang sama untuk Provider, router, QueryClient, dan Axios runtime.
- Public API Auth hanya mengekspor Presentation-facing surface: `AuthProvider`, `useAuth`, `LoginForm`, dan route-access adapter.

State runtime tidak lagi dapat membentuk kombinasi boolean yang bertentangan:

```ts
type AuthState =
  | { status: "restoring" }
  | { status: "anonymous" }
  | { status: "authenticated"; principal: AuthPrincipal };
```

Token tidak masuk Domain atau React context. Credential hanya dapat dibaca melalui repository Infrastructure dan bridge Axios yang dikonfigurasi di app composition root.

## Session lifecycle

### Login

Response login yang lolos Zod menjadi authoritative. Login tidak lagi menulis session sementara lalu memanggil check-session kedua. Response tanpa access token atau username valid menghasilkan `AuthContractError`, tidak mengubah runtime state/storage, dan tetap menggunakan error area form yang ada.

Sebelum identity baru dipasang, `QueryClient.clear()` membersihkan cache user sebelumnya. Navigasi sukses tetap menuju `/`.

### Initial restore dan focus revalidation

Provider adalah satu-satunya pemilik initial restore dan listener window focus. App, router, Sidebar, dan login flow tidak lagi memanggil check-session sendiri.

- initial restore tanpa session, dengan session malformed, atau gagal tervalidasi menghasilkan state anonymous;
- concurrent restore menggunakan promise yang sama;
- focus revalidation hanya berjalan saat authenticated dan tidak menampilkan full-page spinner;
- transient network/5xx failure saat focus mempertahankan principal terakhir;
- unauthorized, refresh terminal failure, atau contract-invalid response membersihkan session dan menjadi anonymous.

Tracer TDD menemukan dan mencegah satu regresi penting: bila check-session memicu refresh, principal harus digabung dengan credential terbaru dari repository. Service tidak boleh menulis access token lama kembali setelah refresh berhasil.

### Refresh dan Axios

Token refresher membagikan satu request untuk seluruh caller concurrent dan mereset single-flight lock setelah resolve maupun reject. Refresh mempertahankan kontrak backend saat ini: refresh token dikirim sebagai query parameter bila tersedia dan request tetap memakai `withCredentials`.

Authenticated Axios tidak membaca `localStorage` atau mengimpor Auth feature. App composition memasukkan tiga capability sempit: load credential, refresh credential, dan terminal-failure callback. Terminal refresh failure membersihkan session/cache dan seluruh caller menerima kegagalan request awal.

### Logout dan profile replacement

Remote logout selalu dicoba, tetapi local session, runtime state, dan user cache dibersihkan dalam `finally`. Kegagalan backend tidak dapat mempertahankan authenticated UI.

Profile mutation Access Control tidak lagi membaca atau menulis storage. Selama masa transisi menuju Fase 4, ia menggunakan `replacePrincipal` dari public Auth hook sehingga canonical storage dan Provider berubah atomically.

## Storage canonical

Browser repository hanya menulis satu key `auth`:

```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "principal": {
    "username": "...",
    "featureKeys": []
  }
}
```

Record lama `{ token, user }` dan key tunggal `token` dimigrasikan satu kali, lalu key legacy dihapus. JSON malformed, non-object, dan access token kosong dibersihkan dan diperlakukan sebagai anonymous. Semua operasi `getItem`, `setItem`, dan `removeItem` Auth berada di browser repository Infrastructure; app root hanya memasukkan object `Storage` sebagai dependency.

## Route access

Router selalu berada di bawah Auth Provider dan tidak melakukan network/storage operation.

- `/login` adalah public-only dan authenticated user diarahkan ke `/`;
- `/no-access` adalah authenticated-only tanpa feature requirement;
- anonymous pada protected route diarahkan eksplisit ke `/login`;
- authenticated principal tanpa feature diarahkan ke `/no-access`;
- protected route yang tidak terkonfigurasi default-deny;
- role `Key User` mempertahankan bypass feature requirement;
- access evaluator tidak pernah fallback ke stored principal yang stale.

Typed `protectedRoutePolicies` menjadi source of truth authorization router. Metadata sidebar, breadcrumb, dan no-access links belum disatukan agar Fase 3 tidak melebar menjadi redesign navigation.

## Debt yang sengaja ditunda

- `/permissions` tetap hanya dapat diakses `Key User` karena belum mempunyai READ policy.
- Parent permission CDC tetap dapat membuka child path sesuai perilaku prefix lama.
- Settings masih berbeda antara navbar dan sidebar.
- Sidebar, breadcrumb, no-access links, dan route metadata masih memiliki konfigurasi terpisah.
- Access/refresh token masih berada di browser storage. Migrasi ke HttpOnly cookie memerlukan kontrak dan cutover backend/frontend terkoordinasi.
- Intended-destination setelah login belum disimpan; login tetap menuju `/` untuk behavioral equivalence.

Debt route/navigation diselesaikan bersama konsolidasi Access Control pada Fase 4. Perubahan cookie menjadi workstream keamanan terpisah.

## Cleanup legacy dan allowlist

File flat `auth.api`, `auth.hooks`, `auth.query`, `auth.types`, generic auth normalizer, token helper, Zustand auth store, dan shared `usePermission` tanpa consumer production telah dihapus. Shared Auth endpoint constants juga dihapus; endpoint dimiliki Infrastructure yang menggunakannya.

Manifest [`architecture/legacy-allowlist.json`](../../architecture/legacy-allowlist.json) berubah dari hasil Fase 2:

- 58 menjadi 39 rule records;
- 10 menjadi 9 legacy feature;
- 1 menjadi 2 migrated feature (`activity-log` dan `auth`);
- 19 exception yang menyentuh Auth atau dependency `lib/auth -> access-control` menjadi nol;
- dua dependency cycle legacy tetap sama dan tidak menyentuh Auth.

Architecture checker mengizinkan `src/app/` mengakses `feature/composition.ts` sebagai composition entry resmi, tetapi consumer lain tetap wajib memakai public `index.ts`. Seluruh aturan migrated-feature dan negative policy tests tetap berlaku.

## Verifikasi

Verifikasi menggunakan Node 24.18.1 dan Yarn 1.22.22.

| Command | Hasil | Catatan |
|---|---|---|
| `yarn lint` | Lulus | Tidak ada warning atau error. |
| `yarn test` | Lulus | 77/77 test files dan 317/317 tests lulus. |
| `yarn architecture:check` | Lulus | 39 legacy records, 2 legacy cycles, dan 2 migrated features cocok dengan manifest. |
| `yarn build` | Lulus | 3.977 module; main JavaScript 1.711,36 kB (gzip 493,57 kB). Warning chunk di atas 500 kB tetap sama kategorinya dengan baseline. |

Auth tests membuktikan pure access policy, storage migration/corruption handling, strict DTO mapping, restore single-flight, refresh single-flight dan lock reset, login/cache behavior, transient/terminal classification, logout failure cleanup, profile replacement, focus revalidation, Axios retry/expiry, serta redirect anonymous/denied/allowed/authenticated-login.
