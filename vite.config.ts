import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { VitePWA } from 'vite-plugin-pwa'
import { runnerImport } from 'vite'

/** Serve the /api/* Vercel Functions (nested paths too) during `npm run dev`. */
function devApi(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const m = /^\/api\/([a-z][a-z/-]*?)(\?.*)?$/.exec(req.url ?? '')
        if (!m) return next()
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        const mod = (await server.ssrLoadModule(`/api/${m[1]}.ts`)) as Record<string, (r: Request) => Promise<Response>>
        const handler = mod[req.method ?? 'GET']
        if (!handler) return next()
        const headers = new Headers()
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
        const response = await handler(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body: req.method === 'POST' || req.method === 'DELETE' ? Buffer.concat(chunks) : undefined, redirect: 'manual' }))
        res.statusCode = response.status
        response.headers.forEach((v, k) => k !== 'set-cookie' && res.setHeader(k, v))
        const cookies = response.headers.getSetCookie()
        if (cookies.length) res.setHeader('set-cookie', cookies)
        res.end(Buffer.from(await response.arrayBuffer()))
      })
    },
  }
}

/**
 * Preload the latin fonts the first screen uses (Geist + Instrument Serif), so the
 * headline doesn't reflow when the web font arrives (layout shift on slow phones).
 */
function preloadFonts(): Plugin {
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (ctx.path.includes('redirect')) return html
        const fonts = Object.keys(ctx.bundle ?? {}).filter((f) => /(geist-latin-wght-normal|instrument-serif-latin-400-(normal|italic))-[\w-]+\.woff2$/.test(f))
        return { html, tags: fonts.map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${f}`, crossorigin: '' }, injectTo: 'head' as const })) }
      },
    },
  }
}

const SITE_PAGES = ['guide', 'privacy', 'terms', '404']

/** Draws the pages outside the app with the app's own components, so they always share its design. */
function sitePages(): Plugin {
  return {
    name: 'site-pages',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        const page = SITE_PAGES.find((p) => ctx.path.endsWith(`/${p}.html`))
        if (!page) return html
        const { module } = await runnerImport<typeof import('./src/pages/render')>(resolve(import.meta.dirname, 'src/pages/render.tsx'), { configFile: false, root: import.meta.dirname })
        return module.renderSitePage(page, html)
      },
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    devApi(),
    sitePages(),
    preloadFonts(),
    VitePWA({
      registerType: 'autoUpdate',
      pwaAssets: { config: true },
      includeAssets: ['favicon.svg'],
      includeManifestIcons: false,
      manifest: {
        name: 'Inbox Bubble Map',
        short_name: 'Bubble Map',
        description: 'See who fills your inbox as a bubble map, then read, unsubscribe, archive or trash in a click. Gmail, Outlook and any IMAP account.',
        theme_color: '#4a3aa7',
        background_color: '#f4f2ee',
        display: 'standalone',
        start_url: '/',
        categories: ['productivity', 'utilities'],
      },
      workbox: {
        // the app shell works offline; mail, sign-in and relays always go to the network
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // redirect.html has its own headers, so it must never come from the cache; og.png is for link previews only
        // Every file here is one request per visitor and deployment: icons and rarely used alphabets load when they are needed.
        globIgnores: ['redirect.html', 'og.png', 'privacy.html', 'terms.html', 'guide.html', '404.html', 'lang.js', 'assets/page-*', 'pwa-*.png', 'maskable-*.png', 'apple-touch-icon-*.png', 'assets/redirect-*.js', 'assets/*-{cyrillic,cyrillic-ext,vietnamese,latin-ext}-*.woff2'],
        // The page itself comes from the network, so a new deployment shows on the next load.
        // The stored copy answers only when the network is down or takes longer than 3 seconds.
        navigateFallback: null,
        directoryIndex: null as unknown as string,
        // No navigation preload: the browser would also request the pages this worker leaves alone, so Google's
        // one-time sign-in code was used twice and the sign-in reported as failed.
        navigationPreload: false,
        runtimeCaching: [
          {
            urlPattern: ({ request, url, sameOrigin }) => sameOrigin && request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html'),
            handler: 'NetworkFirst',
            options: {
              networkTimeoutSeconds: 3,
              // no second copy: the precached page is the one whose scripts are stored with it
              plugins: [{ cacheWillUpdate: async () => null, cachedResponseWillBeUsed: async () => caches.match('/index.html', { ignoreSearch: true }) }],
            },
          },
        ],
        maximumFileSizeToCacheInBytes: 3_000_000,
      },
    }),
  ],
  worker: { format: 'es' },
  build: {
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html'), redirect: resolve(import.meta.dirname, 'redirect.html'), ...Object.fromEntries(SITE_PAGES.map((p) => [`page-${p}`, resolve(import.meta.dirname, `${p}.html`)])) },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    css: false,
  },
})
