---

name: generate-tanstack-fetching-files
description: Membuat file-file fetching standar TanStack Query di direktori tertentu berdasarkan nama parent folder. Aktif saat user meminta membuat file .api.ts, .hooks.ts, .query.ts, dan .types.ts untuk feature/module tertentu.
-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

# Generate TanStack Fetching Files Skill

Skill ini membantu membuat struktur file fetching standar untuk project React dengan TanStack Query.

## Tujuan

Membuat file fetching di dalam direktori feature tertentu dengan format:

```txt
[feature-name]/
├── [feature-name].api.ts
├── [feature-name].hooks.ts
├── [feature-name].query.ts
└── [feature-name].types.ts
```

Nama file, nama function, nama type, dan query key harus mengikuti nama folder parent-nya.

Contoh jika folder parent adalah:

```txt
src/features/data-quality/
```

Maka file yang dibuat:

```txt
data-quality.api.ts
data-quality.hooks.ts
data-quality.query.ts
data-quality.types.ts
```

Dan naming di dalam code menggunakan format PascalCase / camelCase:

```ts
DataQuality
getDataQuality
useDataQuality
dataQualityQueryOptions
dataQualityKeys
```

## Workflow

1. **Identifikasi Direktori Target**

   Baca direktori yang diminta user.

   Contoh prompt:

   * "buatkan file fetching di features/data-quality"
   * "generate fetching files untuk folder reference-service"
   * "buatkan standar tanstack query untuk module users"

2. **Ambil Nama Parent Folder**

   Gunakan nama folder terakhir sebagai basis naming.

   Contoh:

   ```txt
   src/features/reference-service
   ```

   Maka:

   * kebab-case: `reference-service`
   * camelCase: `referenceService`
   * PascalCase: `ReferenceService`

3. **Buat 4 File Standar**

   Buat file berikut:

   ```txt
   [name].api.ts
   [name].query.ts
   [name].hooks.ts
   [name].types.ts
   ```

4. **Isi File `.types.ts`**

   Buat type dasar untuk params, item, dan response.

   Template:

   ```ts
   export type T[PascalName]Item = {
     id: string;
   };

   export type T[PascalName]Params = {
     page?: number;
     size?: number;
     search?: string;
     sortBy?: string;
     sortDir?: "asc" | "desc";
   };

   export type T[PascalName]Response = {
     data: T[PascalName]Item[];
     total: number;
     page: number;
     size: number;
   };
   ```

5. **Isi File `.api.ts`**

   Gunakan `axiosInstance` dari project.

   Template:

   ```ts
   import { axiosInstance } from "@/lib/axios";
   import type { T[PascalName]Params, T[PascalName]Response } from "./[kebab-name].types";

   export async function get[PascalName](params?: T[PascalName]Params) {
     const response = await axiosInstance.get<T[PascalName]Response>("/[kebab-name]", {
       params,
     });

     return response.data;
   }
   ```

6. **Isi File `.query.ts`**

   Buat query key dan query options.

   Template:

   ```ts
   import { queryOptions } from "@tanstack/react-query";
   import { get[PascalName] } from "./[kebab-name].api";
   import type { T[PascalName]Params } from "./[kebab-name].types";

   export const [camelName]Keys = {
     all: ["[kebab-name]"] as const,
     lists: () => [...[camelName]Keys.all, "list"] as const,
     list: (params?: T[PascalName]Params) =>
       [...[camelName]Keys.lists(), params] as const,
   };

   export function [camelName]QueryOptions(params?: T[PascalName]Params) {
     return queryOptions({
       queryKey: [camelName]Keys.list(params),
       queryFn: () => get[PascalName](params),
     });
   }
   ```

7. **Isi File `.hooks.ts`**

   Buat custom hook untuk konsumsi UI.

   Template:

   ```ts
   import { useQuery } from "@tanstack/react-query";
   import { [camelName]QueryOptions } from "./[kebab-name].query";
   import type { T[PascalName]Params } from "./[kebab-name].types";

   export function use[PascalName](params?: T[PascalName]Params) {
     return useQuery([camelName]QueryOptions(params));
   }
   ```

8. **Pastikan Import Konsisten**

   Gunakan relative import antar file dalam folder yang sama.

   Benar:

   ```ts
   import { getUser } from "./user.api";
   ```

   Hindari:

   ```ts
   import { getUser } from "@/features/user/user.api";
   ```

9. **Jangan Menebak Endpoint Terlalu Jauh**

   Jika endpoint tidak diberikan user, gunakan default:

   ```ts
   "/[kebab-name]"
   ```

   Jika user memberikan endpoint khusus, gunakan endpoint tersebut.

10. **Jangan Overengineering**

Jangan langsung menambahkan mutation, infinite query, adapter, schema zod, atau mapper kecuali user memintanya.

## Aturan Naming

| Bentuk        | Contoh                    |
| ------------- | ------------------------- |
| Folder        | `data-quality`            |
| File          | `data-quality.api.ts`     |
| PascalCase    | `DataQuality`             |
| camelCase     | `dataQuality`             |
| Function API  | `getDataQuality`          |
| Hook          | `useDataQuality`          |
| Query Options | `dataQualityQueryOptions` |
| Query Keys    | `dataQualityKeys`         |

## Output yang Diharapkan

Setelah skill dijalankan, AI harus:

1. Membuat file di direktori target.
2. Mengisi file sesuai template.
3. Menyesuaikan nama berdasarkan parent folder.
4. Memberikan ringkasan file yang dibuat.

Format response:

```markdown
Berhasil membuat fetching files untuk `[feature-name]`:

- `[feature-name].api.ts`
- `[feature-name].hooks.ts`
- `[feature-name].query.ts`
- `[feature-name].types.ts`

Naming yang digunakan:

- PascalCase: `[PascalName]`
- camelCase: `[camelName]`
- endpoint default: `/[feature-name]`
```

## Contoh Pemicu

* "buatkan file fetching untuk folder users"
* "generate tanstack query files di src/features/data-quality"
* "buatkan .api .hooks .query .types untuk reference-service"
* "buatkan fetching standar tanstack untuk module metadata"
* "buatkan files fetching di direktori ini berdasarkan nama parent folder"
