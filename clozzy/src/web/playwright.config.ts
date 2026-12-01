import { defineConfig, devices } from '@playwright/test'

const web = process.env.WEB_ORIGIN ?? 'http://localhost:5173'
const api = process.env.API_ORIGIN ?? 'http://localhost:3000'
const reuseExistingServer = !process.env.CI
// os limites têm teste próprio na API: aqui cada cenário abre contas novas
const limits = { GLOBAL_RATE_LIMIT: '10000', SESSIONS_RATE_LIMIT: '10000', BADGE_RATE_LIMIT: '10000' }
// os dois navegadores do cenário estão na mesma máquina: sem STUN nem TURN
const randomCall = {
  RANDOM_CALL_ENABLED: 'true',
  RANDOM_CALL_ICE_POLICY: 'all',
  TURN_HOST: '',
  TURN_SECRET: '',
  NEARBY_CALL_ENABLED: 'true',
  CALL_LIKE_ENABLED: 'true',
}
const RANDOM_CALL = /ep-0[2-5]-/

/** Chrome e Firefox com câmera e microfone falsos. */
const fakeCamera = {
  chromium: {
    ...devices['Desktop Chrome'],
    // sem `permissions`: com a permissão já dada a caixa da F01 não aparece. Quem precisa dela pede no cenário
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  },
  firefox: {
    ...devices['Desktop Firefox'],
    launchOptions: {
      firefoxUserPrefs: {
        'media.navigator.streams.fake': true,
        'media.navigator.permission.disabled': true,
        'media.peerconnection.ice.loopback': true,
        'media.peerconnection.ice.obfuscate_host_addresses': false,
      },
    },
  },
}

/** Exige o compose de `../api` no ar e o `.env` da API (ou as variáveis equivalentes). */
export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: web, trace: 'retain-on-failure', locale: 'pt-BR' },
  projects: [
    { name: 'chromium', testIgnore: RANDOM_CALL, use: devices['Desktop Chrome'] },
    { name: 'firefox', testIgnore: RANDOM_CALL, use: devices['Desktop Firefox'] },
    { name: 'webkit', testIgnore: RANDOM_CALL, use: devices['Desktop Safari'] },
    // a fila é uma só: um navegador de cada vez, senão os cenários se pareiam entre si
    { name: 'random-call-chromium', testMatch: RANDOM_CALL, workers: 1, use: fakeCamera.chromium },
    {
      name: 'random-call-firefox',
      testMatch: RANDOM_CALL,
      workers: 1,
      dependencies: ['random-call-chromium'],
      use: fakeCamera.firefox,
    },
  ],
  webServer: [
    {
      command: 'npm run migration:run && npm start',
      cwd: '../api',
      url: `${api}/health/ready`,
      env: { ...limits, ...randomCall, LOG_LEVEL: 'warn' },
      reuseExistingServer,
    },
    {
      command: `npm run build && npm run preview -- --port ${new URL(web).port} --strictPort`,
      url: web,
      // com certificado em `.certs/`, o preview subiria em https
      env: { LAB_HTTPS: 'false' },
      reuseExistingServer,
    },
  ],
})
