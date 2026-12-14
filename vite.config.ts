import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { loadEnv, type Connect, type ViteDevServer } from 'vite'

// Make server-side variables from .env files available to the local API during development.
for (const [k, v] of Object.entries(loadEnv(process.env.NODE_ENV === 'production' ? 'production' : 'development', process.cwd(), ''))) process.env[k] ??= v

// Serves api/pilot.ts during `npm run dev` so the form works locally the same way it does on Vercel.
function devApi() {
  const handler = (server: ViteDevServer): Connect.NextHandleFunction => async (req, res, next) => {
    if (!req.url?.startsWith('/api/pilot')) return next()
    try {
      const mod = await server.ssrLoadModule('/api/pilot.ts')
      const chunks: Buffer[] = []
      for await (const c of req) chunks.push(c as Buffer)
      const request = new Request('http://localhost' + req.url, {
        method: req.method,
        headers: req.headers as Record<string, string>,
        body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
      })
      const fn = req.method === 'POST' ? mod.POST : mod.GET
      const out: Response = await fn(request)
      res.statusCode = out.status
      out.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(await out.text())
    } catch (e) {
      console.error(e)
      res.statusCode = 500
      res.end(JSON.stringify({ ok: false, error: 'Local API error.' }))
    }
  }
  return { name: 'dev-api', configureServer: (s: ViteDevServer) => { s.middlewares.use(handler(s)) } }
}

const SITE_URL = (process.env.SITE_URL || 'https://thermacache.ai').replace(/\/$/, '')

export default defineConfig({
  plugins: [
    react(),
    devApi(),
    {
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', SITE_URL),
    },
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'og-image.png', 'robots.txt'],
      manifest: {
        id: '/',
        name: 'ThermaCache AI',
        short_name: 'ThermaCache',
        description:
          'Layer-7 inference gateway that routes LLM requests by KV-cache affinity and GPU temperature, power, queue depth and VRAM pressure.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#191919',
        background_color: '#191919',
        categories: ['developer', 'productivity', 'business'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff2,svg,png,webmanifest}'],
        // Only the Latin font subsets are precached; other subsets load on demand.
        globIgnores: ['**/*-{vietnamese,cyrillic,cyrillic-ext,greek,greek-ext}-*.woff2', 'og-image.png'],
        // The 3D chunk is precached too, so the scene works offline after the first visit.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1000,
  },
})
