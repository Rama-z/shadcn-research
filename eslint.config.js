import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier";

export default tseslint.config(
  { ignores: ["dist", "coverage"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    files: ["src/features/*/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(react(?:-dom)?|@tanstack/|axios(?:/|$)|zustand(?:/|$)|sonner(?:/|$))",
              message: "Domain must remain framework-independent.",
            },
            {
              regex: "(^|/)infrastructure(/|$)|(^|/)presentation(/|$)",
              message: "Domain cannot depend on outer feature layers.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/*/application/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(axios(?:/|$)|zustand(?:/|$)|sonner(?:/|$))",
              message:
                "Application orchestration cannot depend on infrastructure or UI side-effect libraries.",
            },
            {
              regex: "(^|/)infrastructure(/|$)|(^|/)presentation(/|$)",
              message: "Application cannot depend on outer feature layers.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/*/presentation/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^axios(?:/|$)|(^|/)infrastructure(/|$)",
              message: "Presentation must use an Application contract instead of Infrastructure.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/*/infrastructure/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex:
                "^(react(?:-dom)?|@tanstack/|zustand(?:/|$)|sonner(?:/|$))|(^|/)presentation(/|$)",
              message: "Infrastructure cannot depend on Presentation or UI frameworks.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/shared/kernel/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex:
                "^(react(?:-dom)?|@tanstack/|axios(?:/|$)|zustand(?:/|$)|sonner(?:/|$)|@/features/)",
              message: "Shared kernel must remain framework-independent and feature-agnostic.",
            },
          ],
        },
      ],
    },
  },
  eslintConfigPrettier
);
