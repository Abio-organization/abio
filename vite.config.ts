import path from 'node:path'
import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import {
  linksForProfile,
  validProfileLink,
  type ProfileLink,
} from './src/features/business/api/profile-links.ts'
import { validAppearance, type StaffAppearance } from './src/features/business/api/profile-appearance.ts'
import { sample } from './src/features/business/api/business-preview.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Unique id for every build. The running app compares its own id with
// /version.json to notice when a newer version has been deployed.
// See src/shared/lib/version-check.ts.
const APP_VERSION = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

function emitVersionFile(): Plugin {
  return {
    name: 'abio-emit-version-json',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: APP_VERSION }),
      })
    },
  }
}

// One in-memory sample workspace for localhost testing. Excluded from production.
function staffPreview(): Plugin {
  let { company, subdomain } = sample
  let profileLinks: ProfileLink[] = []
  let appearance: StaffAppearance | undefined
  return {
    name: 'abio-local-staff',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__abio_demo', async (req, res) => {
        res.setHeader('Cache-Control', 'no-store')
        const end = (code: number) => {
          res.statusCode = code
          res.end()
        }
        const host = req.headers.host?.toLowerCase() ?? ''
        const hostname = host.replace(/:\d+$/, '')
        if (req.method === 'PUT' && req.url === '/workspace') {
          if (
            !['localhost', '127.0.0.1', '[::1]'].includes(hostname) ||
            !['http://' + host, 'https://' + host].includes(req.headers.origin ?? '') ||
            req.headers['content-type'] !== 'application/json'
          )
            return end(403)
          try {
            let body = ''
            req.setEncoding('utf8')
            for await (const chunk of req) {
              body += chunk
              if (body.length > 1024 * 1024) return end(413)
            }
            const next = JSON.parse(body)
            if (
              typeof next.company !== 'string' ||
              !next.company.trim() ||
              next.company.length > 64 ||
              typeof next.subdomain !== 'string' ||
              !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(next.subdomain)
            )
              return end(400)
            const links: unknown = next.profileLinks ?? []
            if (!Array.isArray(links) || !links.every(validProfileLink)) return end(400)
            if (next.appearance !== undefined && !validAppearance(next.appearance)) return end(400)
            appearance = next.appearance
            profileLinks = links.filter((link) => link.isVisible)
            company = next.company.trim()
            subdomain = next.subdomain
            return end(204)
          } catch {
            return end(400)
          }
        }
        if (req.method !== 'GET' || hostname !== subdomain + '.localhost') return end(404)
        const handle = req.url?.match(/^\/staff\/([a-z0-9-]+)$/)?.[1]
        const member = sample.staff.find(
          (person) => person.handle === handle && person.status === 'Active',
        )
        if (!member) return end(404)
        res.setHeader('Content-Type', 'application/json')
        res.end(
          JSON.stringify({
            company,
            appearance,
            name: member.name,
            department: member.department,
            links: linksForProfile(profileLinks, member.handle),
          }),
        )
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [
    emitVersionFile(),
    staffPreview(),
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['Abio-logo.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Abio',
        short_name: 'Abio',
        description: 'Abio — link-in-bio profile pages.',
        theme_color: '#171717',
        background_color: '#171717',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache only the built JS/CSS/HTML app shell. Deliberately NOT
        // '**/*.{svg,png,...}' — public/ carries a large icon + image
        // library (platform icons, theme wallpapers, marketing assets) that
        // most users will never touch in a session; recursively precaching
        // it would bloat the install payload for content that isn't wired
        // into any screen yet. Those load from cache on demand instead, the
        // moment a component actually references one.
        //
        // SPA deep links (/$username, /auth/$token, …): without this, the
        // service worker treats those navigations as missing cache entries
        // instead of falling back to the app shell.
        navigateFallback: '/index.html',
        // No runtimeCaching entries are defined for the API: it lives on a
        // separate origin (VITE_API_BASE_URL), so the service worker never
        // intercepts those requests — auth/dashboard/appearance data always
        // goes straight to the network and can't go stale from a cache.
        globPatterns: ['**/*.{js,css,html}'],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    // Proxies the API through the dev server so requests are same-origin —
    // no CORS preflight (OPTIONS) noise in the Network tab, and the actual
    // fetch/XHR shows up directly with real request/response values.
    proxy: {
      '/api': {
        target: 'http://localhost:9800',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    clearMocks: true,
  },
})