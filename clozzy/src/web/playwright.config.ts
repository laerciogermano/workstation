import { defineConfig, devices } from '@playwright/test'

const web = process.env.WEB_ORIGIN ?? 'http://localhost:5173'
const api = process.env.API_ORIGIN ?? 'http://localhost:3000'
const reuseExistingServer = !process.env.CI
// os limites têm teste próprio na API: aqui cada cenário abre contas novas
const limits = { GLOBAL_RATE_LIMIT: '10000', SESSIONS_RATE_LIMIT: '10000', BADGE_RATE_LIMIT: '10000' }

/** Exige o compose de `../api` no ar e o `.env` da API (ou as variáveis equivalentes). */
export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: web, trace: 'retain-on-failure', locale: 'pt-BR' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
  webServer: [
    {
      command: 'npm run migration:run && npm start',
      cwd: '../api',
      url: `${api}/health/ready`,
      env: { ...limits, LOG_LEVEL: 'warn' },
      reuseExistingServer,
    },
    {
      command: `npm run build && npm run preview -- --port ${new URL(web).port} --strictPort`,
      url: web,
      reuseExistingServer,
    },
  ],
})
