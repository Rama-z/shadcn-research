---
name: check-pr
description: Menganalisa perubahan file sebelum merge ke branch dev. Aktif saat user mengatakan "ini akan merge ke dev". Skill ini akan melakukan diff dengan branch dev, mencari potensi bug (issues.md), dan memberikan panduan pengetesan manual (how-to-test.md).
---

# Check PR Skill

Skill ini membantu memastikan kualitas kode sebelum di-merge ke branch `dev`.

## Workflow

1. **Identifikasi Perubahan**:
   Gunakan `git diff dev...HEAD --name-only` untuk mendapatkan daftar file yang berubah. Jika `dev` tidak ada di lokal, gunakan `origin/dev`.

2. **Analisis Kode**:
   Baca isi file yang berubah. Perhatikan hal-hal berikut:
   - **React Components**: Missing `key` props, dependency array di `useEffect` yang tidak lengkap, memory leaks, atau unhandled loading/error states.
   - **Hooks/Logic**: Edge cases pada input, unhandled promise rejections, atau state management yang tidak efisien.
   - **API/Axios**: Error handling pada request, tipe data yang tidak sesuai dengan schema, atau missing loading indicators.
   - **Routing (TanStack)**: Search params yang tidak ter-validate, atau loader yang lambat tanpa fallback.
   - **Types**: Penggunaan `any`, atau type casting yang berisiko.

3. **Buat File `issues.md`**:
   Format:

   ```markdown
   # Potensi Bug & Rekomendasi Fix

   ## [Nama File]

   - **Potensi Bug**: Deskripsi singkat bug.
   - **Rekomendasi Fix**: Kode atau langkah untuk memperbaiki.

   ...
   ```

4. **Buat File `how-to-test.md`**:
   Berikan instruksi langkah-demi-langkah untuk mengetes perubahan secara manual di browser atau via unit test jika tersedia.
   Format:

   ```markdown
   # Panduan Pengetesan Manual

   ## Perubahan: [Deskripsi Singkat]

   - **Langkah 1**: ...
   - **Langkah 2**: ...
   - **Hasil yang Diharapkan**: ...
   ```

## Contoh Pemicu

- "ini akan merge ke dev"
- "tolong cek sebelum merge ke dev"
