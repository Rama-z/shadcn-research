---
status: accepted
date: 2026-09-14
---

# Adopt pragmatic feature-first layered frontend architecture

Frontend Admin Dashboard mempertahankan feature sebagai batas ownership dan memakai Domain, Application, Infrastructure, serta Presentation sebagai batas dependency di dalam feature. Keputusan ini dipilih agar migrasi dapat dilakukan bertahap, detail framework dan backend tetap terisolasi, dan abstraction hanya dibuat ketika memiliki tanggung jawab nyata. ADR ini menjadi sumber keputusan utama; [`FRONTEND-ARCHITECTURE-PLAN.md`](../FRONTEND-ARCHITECTURE-PLAN.md) menjelaskan strategi migrasinya dan [`ARCHITECTURE-SNAPSHOT.md`](../ARCHITECTURE-SNAPSHOT.md) merekam kondisi sebelum migrasi.

## Decision

- TanStack Query adalah Presentation Adapter. Query key, cache lifecycle, invalidation, loading state, dan refetch untuk kebutuhan tampilan tetap berada di Presentation.
- Application memiliki typed port/gateway yang dibutuhkan feature. Typed feature gateway menjadi jalur data default; generic `DataProvider/useCrud` hanya boleh menjadi utility Infrastructure bila memiliki consumer nyata.
- Domain dibuat ketika terdapat invariant, policy, state transition, perhitungan bisnis, atau model stabil yang berbeda dari DTO.
- Use case dibuat ketika terdapat orkestrasi, authorization, beberapa dependency, workflow seperti polling/retry, atau logic yang perlu diuji terpisah.
- Read/CRUD sederhana boleh memiliki Application port dan Infrastructure gateway tanpa pass-through use case.
- Folder kosong dan wrapper yang hanya meneruskan parameter tanpa memberi boundary, orkestrasi, policy, transformasi, atau test seam dilarang.
- DTO, transport mapping, browser storage, dan HTTP implementation berada di Infrastructure. Raw backend response tidak boleh bocor ke Presentation untuk kontrak yang berbeda dari model aplikasi.

## Dependency rules

| Dari | Dependency yang diperbolehkan |
|---|---|
| Domain | Domain dalam bounded context yang sama dan `shared/kernel` |
| Application | Domain, Application contract dalam bounded context yang sama, dan `shared/kernel` |
| Infrastructure | Application, Domain, dan platform Infrastructure |
| Presentation | Application, Domain, shared UI, dan shared Presentation utility |
| `app/` | Public API/composition entry dari seluruh layer untuk melakukan wiring |

`shared/kernel` harus framework-independent dan tidak boleh mengimpor feature. Import lintas feature hanya boleh melalui public `index.ts` feature.

Satu `composition.ts` per feature merupakan mekanisme resmi dan satu-satunya exception yang boleh mengimpor Application dan Infrastructure sekaligus. File tersebut hanya merangkai dependency; business logic, UI state, query key, toast, dan cache invalidation tidak boleh berada di sana. Provider atau React Context digunakan untuk dependency lintas aplikasi seperti auth atau dependency yang berubah saat runtime.

## Migration policy

Aturan dependency berlaku langsung sebagai error untuk file baru dan seluruh feature yang sudah dimigrasikan. Pelanggaran legacy dicatat dalam allowlist, tidak boleh bertambah, dan dibersihkan bertahap. Enforcement teknis dan baseline allowlist dibuat pada Fase 1.

## Consequences

- Struktur lama dan baru akan hidup berdampingan selama migrasi.
- Bentuk folder antar-feature dapat berbeda karena layer dibuat secara selektif.
- `DataProvider/useCrud` menjadi kandidat deprecation karena audit Fase 0 tidak menemukan consumer production; penghapusan tetap dilakukan setelah verifikasi Fase 1.
- Activity Log menjadi pilot pertama. Auth dan CDC dimigrasikan setelah convention dan guardrail terbukti.
- Provider bukan kewajiban untuk feature sederhana; `composition.ts` yang memenuhi batas di atas memiliki kedudukan arsitektural yang resmi.

## Considered options

- Empat layer global ditolak karena perubahan satu feature akan tersebar dan ownership menjadi kabur.
- Use case wajib untuk setiap operasi ditolak karena menghasilkan forwarding wrapper pada alur sederhana.
- Provider wajib untuk seluruh dependency ditolak karena menambah wiring yang tidak selalu memberi nilai.
- Generic `DataProvider` sebagai jalur utama ditolak karena resource string dan normalisasi generik melemahkan kontrak domain feature.
