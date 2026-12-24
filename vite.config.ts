import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { prepare } from './scripts/features.mjs'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'bimketha-features',
      config() {
        prepare()
      },
      handleHotUpdate(ctx) {
        if (
          ctx.file.includes('/src/features/') &&
          (ctx.file.endsWith('.js') || ctx.file.endsWith('.shared.ts'))
        ) {
          prepare()
          ctx.server.ws.send({ type: 'full-reload' })
          return []
        }
      },
    },
  ],
  server: {
    host: process.env.SITES_MANAGED_LINUX_CONTAINER === '1' ? '0.0.0.0' : 'localhost',
    allowedHosts: ['terminal.local'],
  },
  build: { rollupOptions: { input: { shop: 'index.html', admin: 'admin.html' } } },
})
