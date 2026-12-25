import { packaging } from './scripts/packaging'
import { cpSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    packaging(),
    {
      name: 'bimketha-public-assets',
      apply: 'build',
      writeBundle(options) {
        // Earlier releases generated classic scripts under public/runtime.
        // Keep local files intact and ship only the assets this frontend uses.
        for (const path of ['media', 'app.webmanifest', 'qr-license.txt', 'bk-sw.js']) {
          cpSync(resolve('public', path), resolve(options.dir || 'dist', path), { recursive: true })
        }
      },
    },
  ],
  server: {
    host: process.env.SITES_MANAGED_LINUX_CONTAINER === '1' ? '0.0.0.0' : 'localhost',
    allowedHosts: ['terminal.local'],
  },
  build: {
    copyPublicDir: false,
    rollupOptions: { input: { shop: 'index.html', admin: 'admin.html', offline: 'offline.html' } },
  },
})
