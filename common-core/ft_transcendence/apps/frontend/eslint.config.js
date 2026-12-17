import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import unicorn from 'eslint-plugin-unicorn'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      // Editors run ESLint from the monorepo root, so pin the tsconfig lookup to this app
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
    plugins: { unicorn },
    rules: {
      // macOS ignores case but Linux CI does not: enforce kebab-case file names
      'unicorn/filename-case': ['error', { case: 'kebabCase' }],
      // Shared styles live in index.css (@apply in @layer components), buttons in ui/button.tsx
      'no-restricted-syntax': [
        'error',
        {
          selector: 'VariableDeclarator[id.name=/_CLASS(ES)?$/]',
          message:
            'No className constants in TS: add a class in src/index.css (@layer components + @apply) or a variant in components/ui/button.tsx.',
        },
      ],
    },
  },
])
