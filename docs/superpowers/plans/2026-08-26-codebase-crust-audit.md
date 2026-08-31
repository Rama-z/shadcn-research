# Codebase Crust Audit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or **superpowers:executing-plans** to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Identify code, assets, routes, API clients, configuration, and dependencies that can be removed with minimal production risk, while preserving behavior that is only indirectly referenced or may still be part of an operational contract.

**Architecture:** Treat the application entrypoint, TanStack Router route tree, Vite/runtime configuration, public static URLs, and deployment hooks as the reachable roots. Classify a candidate only after tracing imports, barrels, dynamic URL construction, configuration, tests, and build/deployment scripts. This document records findings and a future implementation order; the audit itself removes nothing.

**Tech Stack:** React 19, TypeScript, Vite, TanStack Router/Query, Zustand, Radix UI, Axios, Vitest, ESLint, Yarn, Docker/Nginx, Jenkins, Husky.

**Spec:** The user-requested codebase crust audit in this conversation. No separate design or product specification was provided.

## Global Constraints

- Do not remove or modify production code, tests, configuration, dependencies, or assets while performing this audit.
- Preserve the pre-existing worktree changes in `README.md`, `vite.config.ts`, and `sonar-project.properties`.
- Do not treat a missing static reference as proof of safety when the item can be addressed by a URL, runtime configuration, package consumer, route, or deployment script.
- Keep active routes, API calls, shared mutations, authentication flows, and components that are only internally referenced.
- Every future removal must be isolated, tested, and reversible.

---

## Audit summary

Scope covered the tracked `src/` tree, `public/`, package scripts and dependencies, route configuration, Vite/Vitest configuration, environment files, Docker/Nginx startup, Jenkins, Husky hooks, and repository-wide string/import references. The scan found no lazy route imports; the only production dynamic asset URL is the theme-dependent auth background URL.

Baseline checks completed before this report:

- `yarn tsc -b --pretty false` — passed.
- `yarn lint` — passed.
- `yarn test --reporter=dot --maxWorkers=1` — 70 test files and 291 tests passed.
- `yarn knip --no-progress --include files,dependencies,devDependencies --reporter compact` reported `public/config.js`, `src/features/cdc/index.ts`, two dependencies, and `@commitlint/cli`; several are explained below as false positives or indirect usages.
- `yarn knip --no-progress --production ...` additionally reported test-configured files and the legacy CDC/atom files.

### Classification meaning

- **High-confidence removal candidate:** No current production consumer was found after checking the route tree, barrels, dynamic references, build scripts, and configuration. It still requires the listed verification before implementation.
- **Likely removable but requires verification:** Strong evidence of being unused, but the item may be a compatibility surface, backend contract, deployment convention, or future-facing API.
- **Suspicious/stale code that needs further investigation:** The item is reachable or may be intentionally retained. It should not be removed from the current evidence alone.

## High-confidence removal candidates

### H1 — Unused CDC feature barrel

- **Target:** `src/features/cdc/index.ts:1-4`.
- **Why it appears unused:** The file only re-exports `cdc.api`, `cdc.hooks`, `cdc.query`, and `cdc.types`. No source or test imports `@/features/cdc` or the feature directory barrel; CDC consumers import the underlying modules directly. `knip` reports the file as unused.
- **Indirect-use check:** `src/routes/router.tsx` imports CDC pages directly. No dynamic import, package export, build alias, or generated route references this barrel. Its removal does not remove any underlying CDC module.
- **Risk:** Low.
- **Verification before removal:** Run a repository-wide `rg` for `features/cdc` barrel imports, remove only this barrel, then run `yarn tsc -b --pretty false`, `yarn lint`, the full Vitest command, and `yarn build`.

### H2 — Empty shared type module

- **Target:** `src/shared/types/columnsTypes.ts` (0 bytes), plus its re-export at `src/shared/types/index.ts:1-3`.
- **Why it appears unused:** The file contains no declarations. It is only re-exported by the shared type barrel and has no direct imports or side effects.
- **Indirect-use check:** Current shared consumers use `global-types.ts` and `filterTypes.ts`; there is no dynamic type/module loading in the app. Removing the empty re-export preserves all actual shared types.
- **Risk:** Low.
- **Verification before removal:** Confirm `rg -n 'columnsTypes' .` has no consumer other than the barrel, remove the file and export, and run TypeScript, lint, tests, and build.

### H3 — Dead helper exports in the utility module

- **Target:** `src/lib/utils.ts:8-88,104-115`: `sleep`, `formatCurrency`, `formatNumber`, `generateSort`, `generateFilter`, and `fileToBase64`.
- **Why they appear unused:** None has a non-test caller. `cn` and `formatDate` in the same file are active and must remain. `generateSort`/`generateFilter` duplicate the implementations in `src/lib/data-utils.ts:3-35`, and `fileToBase64` also duplicates `src/lib/data-utils.ts:38-49`.
- **Indirect-use check:** `src/lib/index.ts` re-exports the module, but there are no dynamic named exports or external package entrypoints. The generic data-provider subsystem uses `src/lib/data-utils.ts`, not these duplicate functions.
- **Risk:** Low for current production behavior; Medium if the repository is consumed as an undocumented internal utility library.
- **Verification before removal:** Search all tracked files, including scripts and tests, for the exact names and string-based imports. Remove only these exports, keep `cn`/`formatDate`, remove the now-unused `CrudFilter`/`CrudSort` type import, then run TypeScript, lint, tests, and build.

### H4 — Unused date utility module and barrel export

- **Target:** `src/lib/globalFunction.ts:1-6` and `src/lib/index.ts:1-3` export of `globalFunction`.
- **Why it appears unused:** `dateUtilities` has no source, test, route, or configuration consumer. The module only exposes timestamp conversion helpers.
- **Indirect-use check:** `@/lib` is used for active `cn` and `formatDate`; removing the `globalFunction` export does not remove the utility module itself. No dynamic import references the filename.
- **Risk:** Low.
- **Verification before removal:** Run `rg -n 'dateUtilities|globalFunction' .` excluding generated directories, remove the file and barrel export, and run TypeScript, lint, tests, and build.

### H5 — Unused authentication compatibility accessors

- **Target:** `src/lib/auth.ts:313-315`: `getSidebarMenuGroups` and `getAuthToken`.
- **Why they appear unused:** They have no non-test callers. The live sidebar uses its local `menuSections` and `hasFeature`; Axios uses `getStoredAuth()` and the shared refresh flow rather than `getAuthToken()`.
- **Indirect-use check:** `normalizeAuthUser`, `getStoredUser`, `hasFeature`, `canAccessPath`, and `isAccessControlSuperuser` are active and must not be removed. No dynamic property lookup or exported package boundary was found.
- **Risk:** Low for the current private application; Medium if another repository imports `src/lib/auth` directly.
- **Verification before removal:** Search all tracked files and deployment scripts for the exact accessor names, run auth/session smoke tests for login, logout, route guards, and refresh, then run the full validation suite.

### H6 — Unused `hasPermission` method on the auth store

- **Target:** `src/store/auth-store.ts:4-12,25-30`, specifically the `hasPermission` state member and implementation.
- **Why it appears unused:** No production caller uses `.hasPermission` or selects the field. Current authorization uses `hasFeature`, `canAccessPath`, and the route/sidebar feature checks.
- **Indirect-use check:** The store itself is active for `user`, authentication status, loading state, `login`, `logout`, and `setLoading`; only this method is a candidate. No dynamic selector or persisted store schema was found.
- **Risk:** Low for production behavior; Medium if persisted state or an external internal consumer relies on the field.
- **Verification before removal:** Search exact property access across the repository, confirm no persisted serialized store contract includes it, then run auth, route-guard, sidebar, and settings tests plus the normal build checks.

### H7 — Unused data-quality export from the features barrel

- **Target:** `src/features/index.ts:2,4`, the `DataQualityTable` import and export only.
- **Why it appears unused:** `src/routes/data-quality-page.tsx:1` imports `DataQualityTable` directly. The only consumer of `@/features` is `src/routes/reference-page.tsx:1`, which uses `ReferenceTable`.
- **Indirect-use check:** The `ReferenceTable` barrel path must remain. Removing only the data-quality symbol does not affect the data-quality route or component.
- **Risk:** Low.
- **Verification before removal:** Confirm `rg -n 'DataQualityTable' src` still shows the direct route import, remove only the unused barrel symbol, and run TypeScript, tests, and build.

### H8 — Direct dependency declarations with no source imports

- **Target:** `package.json:25` (`@radix-ui/react-dialog`) and `package.json:33` (`@tanstack/react-table`).
- **Why they appear unused:** No source file imports either package. The application uses the `radix-ui` umbrella package for dialog primitives and does not import TanStack React Table at all. Knip reports both as unused dependencies.
- **Indirect-use check:** `yarn why @radix-ui/react-dialog` shows it is also supplied transitively by `radix-ui`, so removing the direct declaration does not remove the runtime dialog package. `@tanstack/react-table` exists only because it is explicitly declared. No Vite, test, ESLint, or build configuration references either package.
- **Risk:** Low.
- **Verification before removal:** Use `yarn remove` only in the future cleanup change, inspect the resulting lockfile, run `yarn tsc -b --pretty false`, `yarn lint`, the full test suite, and `yarn build`, then verify dialog rendering and table behavior in the preview build.

### H9 — Atom components reachable only from their own tests

- **Target:** `src/components/atoms/progress.tsx` and `src/components/atoms/radio-group.tsx`, with the corresponding assertions/imports in `src/components/atoms/basic-components.test.tsx:26-50`.
- **Why they appear unused:** Neither file is exported by `src/components/atoms/index.ts` or imported by a production component. The only references are the atom tests; production progress indicators are implemented inline in CDC/dashboard components, and dropdown radio support is a different UI primitive.
- **Indirect-use check:** No route, dynamic import, `components` barrel export, Tailwind configuration, or public asset references these files. Production Knip flags both files.
- **Risk:** Low for current production behavior; Medium if the atoms directory is treated as a future component library.
- **Verification before removal:** Search exact component names and paths in all tracked files, remove only the two files and their test cases while retaining the Button test, then run TypeScript, lint, tests, and build.

### H10 — Duplicate or unused type-only exports

- **Target:** `src/types/index.ts:1-9` (`AuthUser`) and `src/types/responseModelTypes.ts:115` (`TDashboardData`).
- **Why they appear unused:** The live auth store and session code use `AuthUser` from `src/lib/auth.ts`; the `src/types/index.ts` version has a different legacy shape and no production reference. `TDashboardData` is only declared and is not used by dashboard API, hooks, routes, or components.
- **Indirect-use check:** Keep the active response types re-exported by `src/types/index.ts` and all other response-model declarations. These two symbols have no runtime effect and no dynamic type loading.
- **Risk:** Low for the current application; Medium if external TypeScript consumers import the private source tree.
- **Verification before removal:** Run exact-name searches, compile with `tsc`, and verify dashboard, reference, CDC, and data-quality tests still type-check and pass.

### H11 — Unused feature category convenience constant

- **Target:** `src/features/access-control/access-control.constants.ts:232-234`, `FEATURE_CATEGORIES`.
- **Why it appears unused:** It is consumed only by `access-control.constants.test.ts`; feature management derives and groups data through other constants/functions and has no production reference to this array.
- **Indirect-use check:** `normalizeFeatureIdentifier` must not be removed: it is called internally by `normalizeFeatureSubject` and `findLocalProjectFeature`. The candidate is only `FEATURE_CATEGORIES`.
- **Risk:** Low.
- **Verification before removal:** Search the exact symbol outside tests, remove the constant and its isolated test assertion, then run feature-management tests, TypeScript, lint, and build.

### H12 — Empty pre-commit hook

- **Target:** `.husky/pre-commit` (tracked executable file, 0 bytes).
- **Why it appears unused:** It contains no command and has no behavior. The actual developer hooks are `.husky/commit-msg`, `.husky/prepare-commit-msg`, and `.husky/pre-push`.
- **Indirect-use check:** `package.json:20` installs Husky, while the non-empty hook files provide the commitlint, Commitizen, and build behavior. Removing this empty hook should not affect production artifacts.
- **Risk:** Low for production; Low-to-Medium for developer workflow if a local convention expects the file to exist.
- **Verification before removal:** In a temporary branch/repository, run the Husky prepare step and make a test commit/push-equivalent to confirm the remaining hooks still invoke commitlint/Commitizen/build as expected.

## Likely removable but requires verification

### L1 — Superseded CDC “standard modal” flow

- **Targets:** `src/features/cdc/components/add-connector-modal.tsx`, `src/features/cdc/components/add-destination-connector-modal.tsx`, the `useAddConnectorModal` and `useAddDestinationConnectorModal` blocks in `src/features/cdc/cdc.hooks.ts:284-698`, the old-form constants at `src/features/cdc/cdc.constant.ts:13-121`, and old-form types at `src/features/cdc/cdc.types.ts:3-106`.
- **Why they appear unused:** The active list page imports `DatabaseAwareSourceConnectorModal` and `DatabaseAwareDestinationConnectorModal` at `src/features/cdc/components/cdc-connector-page.tsx:45-46`; the active detail page imports the database-aware versions at `src/features/cdc/components/cdc-connector-detail-page.tsx:70-71`. No production file imports the two standard modal files. `knip --production` flags both files.
- **Indirect-use check:** The old components and hooks are still referenced by `standard-modals.test.tsx` and legacy sections of `cdc.hooks.test.tsx`. The shared low-level mutation hooks in `cdc.hooks.ts:75-210` remain used by the database-aware flow and must not be removed with this candidate. A stale comment in `add-connector-modal-database-aware.tsx:44-47` incorrectly says the old source modal remains active; the route imports prove the opposite, but the comment should be corrected in the future implementation change.
- **Risk:** Medium. The old UI is not in the current production import graph, but CDC creation/editing is high-value behavior and the shared hook file contains both generations of logic.
- **Verification before removal:** Capture source and destination create/edit flows in a deployed or staging environment; search all route, dynamic-import, Storybook, and documentation references; remove the old files and only their hook/constants/type blocks; update the standard-modal and legacy hook tests; run focused CDC tests, the full test suite, TypeScript, lint, and build; verify connector creation, update, status actions, SSL upload, source/destination detail routes, and API request payloads.

### L2 — Generic data-provider and legacy shared-hook subsystem

- **Targets:** `src/provider/dataProvider.ts`, `src/lib/data-utils.ts`, `src/types/data-provider.ts`, `src/shared/hooks/use-crud.ts`, `src/shared/hooks/use-form.ts`, `src/shared/hooks/use-router.ts`, `src/shared/hooks/use-debounce.ts`, `src/shared/hooks/use-media-query.ts`, and `src/shared/hooks/use-permission.ts`. Remove their re-exports/imports from `src/shared/hooks/index.ts:1-22`, but retain `useTable`.
- **Why they appear unused:** The only non-test references are the modules’ own dependency chain and the shared barrel. Current production code uses `@tanstack/react-form` in `login-form.tsx`, TanStack Router directly, `lib/auth.hasFeature`, and `useTable`; no route or component invokes the generic CRUD/provider hooks. `src/lib/data-utils.ts` is used only by the provider, and `src/types/data-provider.ts` is used only by this subsystem plus the dead utility helpers above.
- **Indirect-use check:** `src/shared/index.ts` re-exports the hooks barrel, so the barrel must be edited carefully. There are no lazy imports, package exports, or config references. The subsystem has extensive unit tests, which prove implementation behavior but not production reachability. If removed, `react-hook-form` and `@hookform/resolvers` become dependency candidates; `zod` must remain because the live login form uses it.
- **Risk:** Medium. This is a coherent legacy abstraction, but it could be an undocumented internal extension point.
- **Verification before removal:** Search all tracked files, scripts, and documentation for each module/symbol; remove the subsystem in one isolated change; update/delete only its tests; run `yarn tsc -b --pretty false`, `yarn lint`, the full tests, `yarn build`, and inspect the production bundle for unexpected loss of active shared components. If the app is consumed by another repository, check that consumer first.

### L3 — Legacy auth query and hook path

- **Targets:** `src/features/auth/auth.query.ts`, the `useAuth` block in `src/features/auth/auth.hooks.ts:56-133`, and `getMe`/`refreshSession` in `src/features/auth/auth.api.ts:26-66`.
- **Why they appear unused:** Production uses `useLoginMutation` and `useLogoutMutation`, Zustand `useAuthStore`, `checkSession`, and the Axios refresh interceptor. `useAuth`, `authKeys`, `meQueryOptions`, `getMe`, and `refreshSession` are referenced only by each other and their tests; no live component imports `useAuth`.
- **Indirect-use check:** `App.tsx`, `router.tsx`, `sidebar.tsx`, and `navbar.tsx` use the store/session flow directly. There are no dynamic auth-module imports. Auth API and hook tests mix active and legacy cases, so only the isolated legacy tests should be changed.
- **Risk:** Medium because authentication and session expiry are high-impact even when the target has no current caller.
- **Verification before removal:** Exercise login success/failure, logout from navbar/sidebar, initial session restoration, expired access-token refresh, refresh failure, route redirects, and no-access behavior in staging; update only the legacy tests; run all tests, TypeScript, lint, build, and inspect network requests to ensure `/check-session` and `/refresh` behavior is unchanged.

### L4 — Access-control API methods and role-detail hook without production consumers

- **Targets:** `getRole` (`src/features/access-control/access-control.api.ts:33-37`), `useRole` and `accessControlKeys.role` (`access-control.hooks.ts:25-30,64-70`), `getRoleUsers` (`access-control.api.ts:78-85`), `getUser` (`104-108`), and `searchLdapUsers` (`139-146`).
- **Why they appear unused:** No production component calls these methods. Current role/user pages use list, create, update, status, delete, feature, and profile calls. The methods are kept alive by API/hook tests only.
- **Indirect-use check:** The endpoint constants tied specifically to these methods are `ROLES.GET_USERS`, `USERS.GET_ONE`, and `USERS.SEARCH_USER` at `src/shared/constant/apiEndpoints.ts:17,24,27`. Search found no dynamic API method registry or route using them.
- **Risk:** Medium. The current UI does not expose these operations, but a backend/client contract could still expect them.
- **Verification before removal:** Confirm the user/role product requirements and backend gateway logs/OpenAPI contract, search CI and operational scripts for the endpoint paths, remove methods and only their tests/key entry, then run role/user CRUD and profile smoke tests plus the full validation suite.

### L5 — Unused reference convenience-filter path

- **Targets:** `useReference2GFilterFetcher`, `useReferenceFilterFetcher`, and `useReference2GSiteIdFilterFetcher` in `src/features/reference/reference.hooks.ts:107-127,181-192`; their query options in `src/features/reference/reference.query.ts:94-118,146-158`; and the API convenience wrappers `getReference2GFilter`, `getReference2GFilters`, and `getReference2GSiteIdFilter` at `src/features/reference/reference.api.ts:213-247`.
- **Why they appear unused:** The live reference pages use `useICamFetcher`, `useCmZteFetcher`, `useCmZteInfiniteFilterOptions`, and `useReferenceInfiniteFilterOptions`. The three legacy fetcher wrappers have no production caller; their API/query helpers are retained by tests and by their own query chain only.
- **Indirect-use check:** The active infinite filter path at `reference.hooks.ts:129-179` must remain. `referenceKeys.infiniteFilter` and the generic page API are active; only the finite/convenience branches and their `filterList`/2G-specific key branches are candidates. `referenceFilterConfig` at `reference.api.ts:67-70` is also test-only, but its underlying endpoint helper is active and must be retained.
- **Risk:** Medium because these functions call real reference-service endpoints and may be used by an untracked consumer.
- **Verification before removal:** Confirm all 2G/4G/5G and CM-ZTE filter interactions in staging, inspect endpoint access logs for the convenience paths, remove the wrappers and dead query-key branches, update API/query tests, and run the full reference and build checks.

### L6 — Public static assets with no repository consumer

- **Targets:** `public/assets/images/brand-full.svg`, `brand-icon.svg`, `brand-logo.png`, `brand-logo.svg`, `mesh-bg.svg`, `public/assets/videos/login-animation.mp4`, and `public/vite.svg`.
- **Why they appear unused:** Repository-wide references found only `public/assets/images/logo-telkomsel.png` in `index.html`, the login form, and the sidebar. The live auth animation uses `/background/glow-${theme}.html`, not the MP4. No source, HTML, config, Docker, or Nginx rule references the listed assets.
- **Indirect-use check:** Vite copies every `public/` file to `dist/`, so presence in `dist/` is not evidence of use. Static public files can still be consumed by direct URL, bookmarks, external documentation, monitoring, or another frontend.
- **Risk:** Medium.
- **Verification before removal:** Search sibling repositories and deployment documentation, inspect Nginx/CDN access logs for each URL, crawl the deployed app and known bookmarks, remove assets in a reversible change, run `yarn build`, verify the preview/deployed app has no broken image/video requests, and monitor 404s after release.

### L7 — Direct `react-is` packages without repository imports

- **Targets:** `package.json:34,46`, `@types/react-is` and `react-is`.
- **Why they appear unused:** No application or config file imports either package. `tsconfig.app.json` does not explicitly include their types. `yarn why react-is` shows the project’s React 19 copy exists because it is explicitly declared; the test toolchain separately brings a React 17 copy through `pretty-format`.
- **Indirect-use check:** Removing the direct entries should not remove the transitive test dependency. This was not treated as a high-confidence Knip finding because package/type resolution can be indirect, so it requires a clean-install check.
- **Risk:** Low-to-Medium.
- **Verification before removal:** Run `yarn remove react-is @types/react-is` in an isolated future change, perform a clean install, run TypeScript, lint, all tests, and build, and inspect the lockfile to ensure the test runner retains its transitive `react-is` dependency.

### L8 — Runtime configuration fields that are emitted but not consumed

- **Targets:** `src/lib/runtime-config.ts:3-4,17-20`, the corresponding `VITE_CDC_CONNECT_URL`/`VITE_APP_ENV` entries in `.env.development`, `.env.production`, `docker-entrypoint.sh:13-14`, and their declaration in `public/config.js` at runtime.
- **Why they appear unused:** No application caller uses `getCdcConnectUrl` or `getAppEnv`; CDC components currently pass an explicit empty `connectUrl` or form/API values. Only `getApiUrl` is consumed by Axios/auth/provider code.
- **Indirect-use check:** `public/config.js` itself is active through `index.html:21`, and `docker-entrypoint.sh`/`nginx.conf` deliberately generate and serve it. This candidate concerns only the unused fields/getters, not `config.js`, `VITE_API_URL`, or the runtime-config module.
- **Risk:** Medium-to-High because environment variables can be part of an operations contract even when the current frontend does not read them.
- **Verification before removal:** Confirm container manifests, Helm/deployment variables, backend expectations, and CDC request behavior; inspect production bundles and runtime logs; remove fields from code and startup configuration only after the deployment contract is updated; validate Docker startup, auth, CDC create/edit/test operations, and both development and production builds.

## Suspicious/stale code that needs further investigation

### S1 — Reachable Activity Log placeholder

- **Target:** `src/routes/activity-log-page.tsx:1-15` and the `/activity-log` route/sidebar entries in `src/routes/router.tsx:139-145`, `src/components/layout/sidebar.tsx:73-81`, and the local feature registry.
- **Why it is suspicious:** The page renders only “Activity Log content will be implemented here.” It has no API client or data view.
- **Indirect-use check:** It is statically registered in the route tree and feature-gated in the sidebar, so it is not orphaned. Direct URLs and users with `READ_ACTIVITY` can reach it.
- **Risk:** High.
- **Verification before removal:** Obtain product confirmation that Activity Log is intentionally unavailable, inspect analytics/access logs and feature assignments, decide whether to remove the route or implement it, and test navigation, breadcrumbs, no-access redirects, and bookmarked URLs.

### S2 — Reachable but empty Permissions page

- **Target:** `src/routes/permissions-page.tsx`, `src/features/permissions/components/permission-table.tsx`, and `src/features/permissions/components/permission-table.test.tsx`.
- **Why it is suspicious:** `PermissionTable` returns an empty fragment and its intended API/table imports are commented out. The test explicitly asserts the placeholder. The page is nevertheless statically registered at `/permissions` in `src/routes/router.tsx:171-205`.
- **Indirect-use check:** It is not listed in the sidebar, but `navbar.tsx` includes a `/permissions` breadcrumb and the route is directly reachable. Removing it could break a direct link or future access-control workflow.
- **Risk:** High.
- **Verification before removal:** Confirm whether permissions are managed through Feature Management/Roles instead, inspect direct traffic and access-control requirements, then either implement the page or remove the route, placeholder component, test, breadcrumb, and related feature metadata as one product-approved change.

### S3 — Large stale API endpoint registry sections

- **Target:** `src/shared/constant/apiEndpoints.ts:5,8-11,19,28-31,35-36,39-82`.
- **Why it is suspicious:** Static production references cover login/check/logout/refresh, active role/user CRUD/features/profile calls, and no product code references OTP/password-reset, filters, profile-picture, activation, or the entire `PRODUCTS`, `CUSTOMER`, `FEATURE`, `CONNECTOR`, `TIER`, `LICENSE`, and `ISSUANCE` groups. The file contains a comment saying to hide the connector form, suggesting scaffold history.
- **Indirect-use check:** `ROLES.GET_USERS`, `USERS.GET_ONE`, and `USERS.SEARCH_USER` are only used by the legacy methods in L4. Endpoint strings could still be referenced by another service, gateway, or planned feature, so absence of local callers is insufficient.
- **Risk:** Medium-to-High.
- **Verification before removal:** Compare against backend OpenAPI/routes, API gateway logs, deployment configuration, runbooks, and other repositories. Remove groups only after their owning feature is retired, then run API tests and a production bundle/build scan.

### S4 — Unused exports from generated UI primitive files

- **Targets:** externally unused exports reported by Knip in `src/components/atoms/dialog.tsx`, `src/components/ui/card.tsx`, `dropdown-menu.tsx`, `popover.tsx`, `select.tsx`, `sheet.tsx`, `table.tsx`, and `tabs.tsx`.
- **Current evidence:** Examples include `DialogClose`/`DialogTrigger`, `CardFooter`, dropdown group/portal/radio/sub/shortcut helpers, `PopoverAnchor`, select group/label/separator helpers, sheet trigger/close, table caption/footer, and `TabsContent`. Current production consumers use other exports. However, some flagged functions are used internally and must not be deleted: dialog portal/overlay, select scroll buttons, and `TabsListVariants` are internal implementation dependencies.
- **Indirect-use check:** The files are shared UI primitives and may be intentionally retained for future composition. Tests also exercise several exports. This is export-surface pruning, not permission to delete a whole UI file.
- **Risk:** Low-to-Medium.
- **Verification before removal:** For each named export, search source/tests/stories/docs and check whether the implementation is used inside its own file; remove only truly unneeded exports/implementations, update component tests, run the full UI test suite, and perform visual checks for dialogs, dropdowns, selects, sheets, tables, and tabs.

### S5 — Deprecated CSS custom properties

- **Target:** `src/index.css:222,256,369,403`: `--unofficial-mid-deprecated` and `--unofficial-contrast-deprecated` in light/dark theme blocks.
- **Why it is suspicious:** The names explicitly say “deprecated,” and repository-wide searches found no `var(...)`, utility class, or source reference using them.
- **Indirect-use check:** CSS custom properties can be consumed by external styles or browser automation even when source search finds no use; theme aliases and Tailwind-generated variables in the same file must not be mass-deleted from this evidence.
- **Risk:** Low-to-Medium.
- **Verification before removal:** Search deployed stylesheets and external branding/theme documentation, remove only these four definitions, run the production CSS build, and perform light/dark visual regression checks.

### S6 — Misleading commented-out or copied scaffolding

- **Targets:** commented code in `src/components/index.ts:33,37-42,67`, `src/components/atoms/dialog.tsx:7`, `src/components/composite/drop-checkbox.tsx:41,52`, `src/components/layout/navbar.tsx:86-97,119`, `src/features/permissions/components/permission-table.tsx:1-16`, and stale file-path comments in `src/features/data-quality/data-quality.types.ts:1-3` and `data-quality.query.ts:1`.
- **Why it is suspicious:** Several comments reference removed modules (`ResourceTable`, `DataTable`, permission hooks/columns), disabled UI, or the wrong feature path. They do not execute, but they obscure the actual dependency graph and can cause future developers to revive dead code.
- **Indirect-use check:** The live imports in `components/index.ts` and the established table are active; comments must not be interpreted as imports. The database-aware CDC comment is separately called out in L1 because it contradicts active route imports.
- **Risk:** Low for runtime, Medium for maintenance if comments are used as migration guidance.
- **Verification before removal:** Confirm each comment is not an intentional migration note, compare with issue/feature documentation, then clean comments independently from production behavior and run lint/format/tests.

### S7 — Legacy token-storage fallback

- **Target:** `src/lib/auth.ts:8-9,300-308`, `TOKEN_STORAGE_KEY` and the fallback read of the legacy `localStorage["token"]` key.
- **Why it is suspicious:** Current auth writes the structured `auth` record; the standalone `token` key is read only as a backwards-compatibility fallback and has no local writer.
- **Indirect-use check:** Existing users may still have sessions created by an older release. Removing the fallback could log those users out or change route-guard behavior despite no current code caller.
- **Risk:** High.
- **Verification before removal:** Measure legacy-key presence in production (without exposing token values), establish session migration/expiry policy, test upgrade behavior from older releases, and remove only after a staged migration or accepted logout impact.

### S8 — Commented environment/service contracts

- **Targets:** `.env.development:1-2` commented `VITE_USER_API_URL`/`VITE_LICENSE_API_URL` values and `src/lib/axios.ts:25-35` comments for legacy `VITE_API_URL_DATA_QUALITY` configuration.
- **Why it is suspicious:** These names have no active code consumers and appear to describe earlier service separation. They may still be useful to operators or indicate unimplemented service boundaries.
- **Indirect-use check:** The active app uses the single `VITE_API_URL` plus runtime `config.js`; removing comments will not change the bundle, but deleting them may remove operational context.
- **Risk:** Low for runtime, Medium for deployment documentation.
- **Verification before removal:** Check CI/Jenkins variables, deployment manifests, runbooks, and backend service ownership before deciding whether to delete or replace them with current documentation.

## Explicitly excluded from removal

These findings were checked specifically to avoid false positives:

- `public/config.js` is loaded by `index.html:21`, overwritten by `docker-entrypoint.sh:4-16`, and served by the exact Nginx `/config.js` location at `nginx.conf:12-16`.
- `public/background/glow-dark.html` and `glow-light.html` are reached through the dynamic URL in `src/features/auth/components/animated.tsx:8`.
- `public/assets/images/logo-telkomsel.png` is used by the HTML favicon, login form, and sidebar.
- `src/test/setup.ts` is configured as `vite.config.ts:13-16` `setupFiles`; the production Knip report is a false positive for it.
- `@commitlint/cli` is invoked by `.husky/commit-msg:1`, and `@commitlint/config-conventional` is referenced by `commitlint.config.js:2`; neither should be removed based on Knip alone.
- All current route files are statically imported into `src/routes/router.tsx`; no route was classified as orphaned merely because its page is simple or feature-gated.
- Active helpers that Knip reports as unused exports—such as dashboard helper functions, `normalizeFeatureIdentifier`, `createAxios`, CDC response aliases, query key factories, and UI primitives used internally—are not removal candidates without a narrower export-surface change.

## Recommended future implementation order

The following tasks are for a later, explicitly authorized cleanup pass. They do not authorize changes during this audit.

### Task 1 — Reconfirm the baseline and dependency roots

- [ ] Capture `git status --short` and preserve existing user changes.
- [ ] Run `rg` checks for all targets in H1-H12 and L1-L8.
- [ ] Run `yarn tsc -b --pretty false`, `yarn lint`, `yarn test --reporter=dot --maxWorkers=1`, and `yarn build` before the first cleanup commit.

### Task 2 — Apply isolated pure-dead-module cleanup

- [ ] Remove H1, H2, H4, H5, H6, H7, H10, H11, and H12 in small commits, preserving active exports and hooks.
- [ ] Remove H3 helper exports and their type import without touching `cn` or `formatDate`.
- [ ] Remove H9 atom files and only their dedicated test cases.
- [ ] Remove H8 direct dependency declarations after each clean install/build check.

### Task 3 — Retire the superseded CDC UI generation

- [ ] Confirm deployed CDC routes use both database-aware modal components and record create/edit/status/SSL smoke results.
- [ ] Delete the two old modal files, old hook blocks, old-form constants/types, and associated legacy tests while retaining shared low-level CDC mutations.
- [ ] Run focused CDC tests, the full test suite, TypeScript, lint, and production build; inspect the generated bundle for the old modal modules.

### Task 4 — Remove the generic provider/hook subsystem if no consumer exists

- [ ] Verify no sibling repository, package consumer, Storybook configuration, or internal script imports the generic provider/hooks.
- [ ] Remove the provider, data utilities, data-provider types, legacy hooks, and their barrel exports while retaining `useTable` and active shared types.
- [ ] Remove `react-hook-form` and `@hookform/resolvers` only after the subsystem is gone and a clean install passes.

### Task 5 — Remove legacy auth/access/reference paths in separate changes

- [ ] Validate auth session behavior, then remove L3’s legacy query/hook/API symbols and update only the isolated tests.
- [ ] Validate backend usage, then remove L4’s uncalled access-control methods and endpoint constants.
- [ ] Validate reference filter usage, then remove L5’s finite/convenience wrappers and dead query-key branches.

### Task 6 — Retire public assets and runtime fields with deployment evidence

- [ ] Check external asset traffic/bookmarks and remove L6 assets in a reversible release.
- [ ] Confirm the container/runtime contract before removing L8 fields from `.env*`, `docker-entrypoint.sh`, and `runtime-config.ts`.
- [ ] Re-run the production build and monitor asset/config 404s and CDC/auth errors after deployment.

### Task 7 — Resolve product and maintenance decisions

- [ ] Decide whether Activity Log and Permissions are intentionally placeholders, required features, or removable routes.
- [ ] Compare API endpoint registry groups with backend ownership and gateway traffic before deleting S3 entries.
- [ ] Prune only UI exports that are unused externally and internally, and clean misleading comments/CSS variables in separate low-risk changes.
- [ ] Treat the legacy token fallback as a migration decision, not ordinary dead-code cleanup.

