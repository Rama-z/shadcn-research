---
name: squash-commit
description: Membuat pesan commit detail untuk squash commit berdasarkan semua commit history dari branch fitur ke branch target (dev).
---

# Squash Commit Skill

Skill ini membantu menghasilkan pesan commit gabungan (squash commit) yang deskriptif, terstruktur, dan detail sebelum menggabungkan (merge) branch fitur Anda ke branch target (seperti `dev`).

## Pemicu

Gunakan skill ini ketika user meminta:

- `squash commit ke <nama-branch>` (misal: `squash commit ke dev`)
- `buatkan squash commit`
- `squash commit message`
- `buat pesan commit merge ke dev`
- `/squash`

## ⚠️ BATASAN KRITIS — WAJIB DIPATUHI

> **Skill ini HANYA bertugas menghasilkan teks pesan commit.**
>
> **DILARANG KERAS** melakukan salah satu dari berikut:
>
> - `git merge` — **TIDAK BOLEH** menggabungkan branch apapun.
> - `git commit` — **TIDAK BOLEH** membuat commit baru.
> - `git push` — **TIDAK BOLEH** melakukan push ke remote.
> - `git checkout` / `git switch` — **TIDAK BOLEH** berpindah branch.
> - **Perintah git apapun yang memodifikasi repository.**
>
> Tugas agent **berhenti** setelah mencetak pesan commit dalam blok kode markdown.
> User yang akan copy-paste dan menjalankan perintah git-nya sendiri.

## Alur Kerja (Workflow)

Gunakan perintah **read-only** berikut untuk mengumpulkan data — tidak ada yang memodifikasi repository:

1. **Identifikasi Branch Target**:
   Gunakan branch `dev` atau `origin/dev` sebagai acuan perbandingan dasar.

2. **Ambil Riwayat Commit** (read-only):

   ```bash
   git log dev..HEAD --oneline
   ```

3. **Ambil Diff Kumulatif** (read-only):

   ```bash
   git diff dev...HEAD --minimal --ignore-all-space --ignore-blank-lines
   ```

4. **Konstruksi Pesan Squash Commit**:
   Susun pesan commit berdasarkan gabungan riwayat commit dan analisis diff dengan format Conventional Commits:

   ```text
   type(scope): deskripsi ringkas tujuan utama penggabungan branch

   Penjelasan komprehensif mengenai tujuan perubahan secara keseluruhan di branch ini.

   Daftar perubahan terperinci (dikelompokkan secara logis):
   - [Modul/Komponen]: deskripsi perubahan detail dan alasannya.
   - [Modul/Komponen]: deskripsi perubahan detail dan alasannya.

   Refs #nomor_isu (jika ada)
   ```

5. **Selesai — Cetak hasilnya**:
   Tampilkan pesan commit dalam blok kode markdown dan instruksikan user untuk copy-paste sendiri.
   **Jangan lanjutkan ke langkah apapun setelah ini.**

## Aturan Penulisan

- **Bahasa**: Tulis pesan commit dalam bahasa Inggris untuk menjaga standarisasi kode, namun interaksi penjelasan dengan user tetap menggunakan bahasa Indonesia.
- **Imperative Mood**: Header pesan commit harus menggunakan kalimat perintah (contoh: `add JWT support`, bukan `added` atau `adds`).
- **Penyelesaian Ambiguitas**: Jika rentang perubahan sangat luas atau memiliki beberapa tipe klasifikasi yang setara (misal antara `feat` dan `refactor`), tampilkan opsi-opsi alternatif kepada user dan mintalah konfirmasi pilihan jenis commit yang diinginkan.
- **OUTPUT AKHIR**: Cukup tampilkan pesan commit dalam blok kode. Tidak perlu menjalankan `git merge`, `git commit`, atau perintah lain yang memodifikasi repository. User akan menangani proses merge dan commit-nya sendiri.

## Contoh Output

```text
feat(dashboard): integrate SIM card overview statistics

Implement complete API integration and data visualization for SIM card status summary on the device dashboard.

Detailed changes:
- Create SimOverviewResponse and DTO type definitions in types
- Implement DashboardService to fetch overview from DMS API
- Create SimOverviewAdapter to map DTOs into chart props format
- Create useSimOverview custom hook utilizing useSWR for caching
- Implement MSW mock handlers for local testing and register them in mock index
- Wire data and update DeviceDashboardPageLayout components

Closes #204
```
