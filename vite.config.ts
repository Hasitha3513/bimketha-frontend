import { apiBoundary } from './scripts/api-boundary.ts'
import { packaging } from './scripts/packaging.ts'
import { cpSync, existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    apiBoundary(),
    {
      name: 'api-entry',
      apply: (_, env) => env.mode === 'api',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          if (!html.includes('/src/main.tsx')) return html
          return html.replace('/src/main.tsx', '/src/api-entry.ts')
            .replace(/<link rel="stylesheet" href="\/src\/features\/[^"]+">/g, '')
        },
      },
    },
    packaging(),
    {
      name: 'catalog-preview-status',
      configurePreviewServer(server) {
        if(server.config.build.outDir.endsWith('dist-api'))return
        const dir = resolve(server.config.build.outDir)
        server.middlewares.use((req,res,next) => {
          const path = req.url?.split('?')[0] || '/'
          if (!req.headers.accept?.includes('text/html') || ['/admin','/admin/','/layouts.html'].includes(path) ||
            existsSync(resolve(dir,'.'+path)) || existsSync(resolve(dir,'.'+path+'.html'))) return next()
          res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'})
          res.end(readFileSync(resolve(dir,'404.html')))
        })
      },
    },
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
    rollupOptions: { input: { shop: 'index.html', controls: 'controls.html', catalog: 'catalog.html', pos: 'pos.html', partners: 'partners.html', operations: 'operations.html', engagement: 'engagement.html', admin: 'admin.html', offline: 'offline.html' } },
  },
})
