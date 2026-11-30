import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import brand from './src/brand.json' with { type: 'json' }

/** origem do armazenamento: a foto é lida direto dele (URL assinada) */
const storage = process.env.STORAGE_ORIGIN ?? 'http://localhost:9000'
const api = process.env.API_ORIGIN ?? 'http://localhost:3000'

const permissions = { 'Permissions-Policy': 'camera=(self)' }

/** Só no `preview`: o servidor de desenvolvimento injeta script em linha. */
const contentSecurityPolicy = [
  "default-src 'self'",
  // o leitor de QR é WebAssembly
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${storage}`,
  `connect-src 'self' ${storage}`,
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ')

// web e API na mesma origem (D3)
const proxy = { '/v1': { target: api }, '/health': { target: api } }

export default defineConfig({
  plugins: [
    react(),
    // o título inicial das páginas vem da marca (src/brand.json)
    { name: 'marca', transformIndexHtml: (html) => html.replaceAll('%MARCA%', brand.name) },
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // tokens vêm de clozzy/marca (fonte única da identidade)
  server: { fs: { allow: ['../..'] }, headers: permissions, proxy },
  preview: { headers: { ...permissions, 'Content-Security-Policy': contentSecurityPolicy }, proxy },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // sem isto o Vitest carrega duas cópias do react-router ('react-router' e 'react-router/dom')
    server: { deps: { inline: [/react-router/] } },
  },
})
