import js from '@eslint/js';
import tslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default tslint.config(
  { ignores: ['dist/', 'node_modules/', 'dist-tsc/'] },

  js.configs.recommended,
  ...tslint.configs.recommended,
  prettier,

  {
    languageOptions: {
      parserOptions: {
        project: true,
        tsconfigRootDir: __dirname,
      },
    },
    rules: {
      // Enforce voiding unhandled promises (already used in popup.ts)
      '@typescript-eslint/no-floating-promises': 'error',
      // Allow explicit some only with a warning (needed for chrome.scripting func args)
      '@typescript-eslint/no-explicit-any': 'warn',
      // Prefer const assertions and type imports
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
    },
  },
);
