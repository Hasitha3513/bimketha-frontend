import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { allowedHosts: ['terminal.local'] },
  build: { rollupOptions: { input: { shop: 'index.html', admin: 'admin.html' } } }
})
