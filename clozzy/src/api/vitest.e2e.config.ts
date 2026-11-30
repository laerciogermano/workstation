import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['./test/global-setup.ts'],
    setupFiles: ['./test/env.setup.ts'],
    // um banco e um bucket só: os arquivos rodam um de cada vez
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
})
