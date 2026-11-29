import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import brand from './src/brand.json'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    react(),
    // o título inicial das páginas vem da marca (src/brand.json)
    { name: 'marca', transformIndexHtml: (html) => html.replaceAll('%MARCA%', brand.name) },
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // tokens e fontes vêm de ../marca (fonte única da identidade)
  server: {
    fs: { allow: ['..'] },
    headers: { 'Permissions-Policy': 'camera=(self)' },
    proxy: {
      '/v1': { target: 'http://localhost:3000' },
      '/health': { target: 'http://localhost:3000' },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
