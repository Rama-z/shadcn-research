# React + TypeScript + Vite

## Development toolchain

Project menggunakan Node.js 24 LTS dan Yarn Classic 1.22.22. Dengan NVM, aktifkan versi yang tercatat sebelum memasang dependency:

```bash
nvm use
yarn install --frozen-lockfile
```

Quality gate lokal sama dengan pipeline Jenkins:

```bash
yarn lint
yarn test
yarn architecture:check
yarn build
```

Jangan memperbarui baseline arsitektur untuk meloloskan dependency baru. `yarn architecture:baseline` hanya digunakan ketika exception legacy benar-benar berkurang atau metadata migrasi diperbarui secara sengaja; review perubahan [`architecture/legacy-allowlist.json`](architecture/legacy-allowlist.json) bersama perubahan kodenya.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## SonarQube

Konfigurasi project tersedia di [`sonar-project.properties`](sonar-project.properties). Project ini menggunakan Vitest untuk membuat laporan coverage LCOV di `coverage/lcov.info`, yang kemudian dibaca oleh SonarQube.

### Yang dibutuhkan

- SonarQube Server/Community Build yang dapat diakses dari mesin tempat scanner dijalankan.
- Project dengan key `unem-dashboard` dibuat di SonarQube, atau user/token yang memiliki izin membuat project.
- SonarScanner CLI terpasang di mesin analisis.
- Java 21 atau lebih baru untuk SonarScanner CLI versi saat ini.
- Node.js, Yarn, dan dependency project terpasang. Analyzer JavaScript/TypeScript juga merekomendasikan setidaknya 4 GB memory.
- Token SonarQube dengan izin menjalankan analisis pada project tersebut.

### Menjalankan analisis lokal

Jalankan dari root project setelah SonarQube tersedia:

```bash
yarn install --frozen-lockfile
yarn test:coverage

export SONAR_HOST_URL="http://localhost:9000"
export SONAR_TOKEN="<token-sonarqube>"
sonar-scanner \
  -Dsonar.host.url="$SONAR_HOST_URL" \
  -Dsonar.token="$SONAR_TOKEN"
```

`yarn test:coverage` harus dijalankan sebelum `sonar-scanner` agar `coverage/lcov.info` tersedia. Untuk Jenkins, sediakan URL SonarQube, token sebagai secret/credential, Java, dan SonarScanner pada agent; kemudian jalankan dua command tersebut setelah dependency terpasang.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type aware lint rules:

- Configure the top-level `parserOptions` property like this:

```js
export default tseslint.config({
  languageOptions: {
    // other options...
    parserOptions: {
      project: ['./tsconfig.node.json', './tsconfig.app.json'],
      tsconfigRootDir: import.meta.dirname,
    },
  },
})
```

- Replace `tseslint.configs.recommended` to `tseslint.configs.recommendedTypeChecked` or `tseslint.configs.strictTypeChecked`
- Optionally add `...tseslint.configs.stylisticTypeChecked`
- Install [eslint-plugin-react](https://github.com/jsx-eslint/eslint-plugin-react) and update the config:

```js
// eslint.config.js
import react from 'eslint-plugin-react'

export default tseslint.config({
  // Set the react version
  settings: { react: { version: '18.3' } },
  plugins: {
    // Add the react plugin
    react,
  },
  rules: {
    // other rules...
    // Enable its recommended rules
    ...react.configs.recommended.rules,
    ...react.configs['jsx-runtime'].rules,
  },
})
```
