import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'eslint.config.mjs']),
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: { '@typescript-eslint/no-non-null-assertion': 'error' },
  },
  // supertest devolve `body: any`; os testes conferem o formato
  { files: ['test/**', '**/*.spec.ts'], rules: { '@typescript-eslint/no-unsafe-member-access': 'off' } },
])
