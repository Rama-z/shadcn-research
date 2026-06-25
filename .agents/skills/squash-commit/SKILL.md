---
name: squash-commit
description: 'Melakukan merge dengan squash dari branch saat ini ke branch dev, serta membuat commit message yang rapi dan mematuhi standar Conventional Commits.'
---

# Squash Commit to Dev Skill

Skill ini membantu melakukan merge dengan squash dari branch fitur saat ini ke branch `dev`, serta membuat commit message yang rapi dan mematuhi standar Conventional Commits.

## Pemicu (Triggers)

Gunakan skill ini ketika user meminta:
- `squash commit ke dev`
- `squash ke dev`
- `merge squash ke dev`
- `squash-commit ke dev`
- `squash dev`

## Langkah-langkah / Alur Kerja (Workflow)

1. **Identifikasi Nama Branch**:
   Dapatkan nama branch saat ini dengan menjalankan:
   ```bash
   git branch --show-current
   ```
   Misal branch saat ini adalah `<feature-branch>`.

2. **Kumpulkan Log Commit & Perubahan**:
   Dapatkan daftar commit message unik yang ada di branch saat ini tetapi belum ada di `dev`:
   ```bash
   git log dev..HEAD --oneline
   ```
   Dapatkan juga ringkasan file yang berubah menggunakan:
   ```bash
   git diff dev...HEAD --stat
   ```

3. **Buat Squashed Commit Message**:
   Rancang sebuah Conventional Commit message yang mewakili seluruh perubahan tersebut:
   - **Type**: Pilih tipe utama (misal `feat` jika ada fitur baru, `fix` jika perbaikan bug, `ci` jika perubahan konfigurasi CI/CD/husky).
   - **Scope**: Tentukan scope berdasarkan bagian kode yang paling banyak berubah (misal `husky`, `ui`, `api`, `dashboard`).
   - **Description**: Ringkasan singkat perubahan dalam bahasa Inggris (imperative mood).
   - **Body**: Detail perubahan yang mencakup poin-poin penting, serta daftar commit asli yang di-squash untuk traceability.

   *Format pesan commit yang diusulkan:*
   ```text
   type(scope): concise description of the squashed changes

   Detailed description of changes:
   - Point 1
   - Point 2

   Squashed commits:
   - commit-hash-1 commit message 1
   - commit-hash-2 commit message 2
   ```

4. **Tampilkan Panduan/Langkah Git**:
   Berikan pilihan kepada user untuk menjalankan proses merge squash secara otomatis atau manual. Tampilkan perintah berikut dengan jelas:
   ```bash
   # 1. Pindah ke branch dev dan pastikan up-to-date
   git checkout dev && git pull origin dev
   
   # 2. Lakukan merge squash
   git merge --squash <feature-branch>
   
   # 3. Lakukan commit dengan pesan yang telah digenerate
   git commit -m "<header>" -m "<body>"
   ```

5. **Penanganan Konflik**:
   Beri tahu user bahwa jika terjadi konflik saat `git merge --squash`, mereka perlu menyelesaikannya terlebih dahulu sebelum melanjutkan dengan `git commit`.
