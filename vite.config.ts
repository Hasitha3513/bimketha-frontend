import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: process.env.SITES_MANAGED_LINUX_CONTAINER === '1' ? '0.0.0.0' : 'localhost',
    allowedHosts: ['terminal.local'],
  },
  build: { rollupOptions: { input: { shop: 'index.html', admin: 'admin.html', offline: 'offline.html' } } },
})
