import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import ts from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    '.agents/**',
    '.codex/**',
    '.svelte-kit/**',
    'build/**',
    'coverage/**',
  ]),
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  {
    files: ['**/*.svelte'],
    languageOptions: {
      parserOptions: { parser: ts.parser },
      globals: {
        URL: 'readonly',
        SubmitEvent: 'readonly',
        document: 'readonly',
        window: 'readonly',
        localStorage: 'readonly',
        crypto: 'readonly',
        HTMLElement: 'readonly',
        HTMLDialogElement: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        matchMedia: 'readonly',
      },
    },
  },
  prettier,
  svelte.configs.prettier,
);
