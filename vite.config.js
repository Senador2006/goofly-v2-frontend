import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import process from 'node:process'
import { seoPages } from './scripts/seo-pages.mjs'

// Render serves the same entry document for public and application routes.
// Keep the landing markup in one source and materialize it only on the home URL.
function publicHome() {
  let appHtml
  return {
    name: 'public-home',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        appHtml = html.replace('<!-- public-home-head -->', '').replace('<!-- public-home-body -->', '')
          .replace('content="index, follow"', 'content="noindex, follow"')
          .replace(/<link rel="canonical"[^>]*>/, '')
          .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
        const landing = readFileSync(new URL('./public/pagina-inicial/index.html', import.meta.url), 'utf8')
        const assets = landing.match(/<(?:link|script)\b[^>]*(?:href|src)="(?:assets\/|[^"/]+\.(?:js|css))[^"]*"[^>]*>(?:<\/script>)?/g)
        const head = assets.map(tag => {
          const stylesheet = tag.match(/rel="stylesheet" href="([^"?]+)/)
          if (stylesheet) {
            const file = new URL('./public/pagina-inicial/' + stylesheet[1], import.meta.url)
            const css = readFileSync(file, 'utf8').replaceAll('url("assets/', 'url("/pagina-inicial/assets/')
            return '<style>' + css + '</style>'
          }
          return tag.replace(/(href|src)="/g, '$1="/pagina-inicial/')
        }).join('\n')
        const body = landing.split('<body>')[1].split('</body>')[0]
          .replace(/assets\//g, '/pagina-inicial/assets/')
          .replace('href="creditos.html"', 'href="/pagina-inicial/creditos.html"')
        // Parser-inserted styles and deferred scripts retain their normal load order.
        return html.replace('<!-- public-home-head -->',
          () => head)
          .replace('<!-- public-home-body -->', () =>
            '<div id="home-markup">' + body + '</div>' +
            '<script>if(location.pathname !== "/")document.getElementById("home-markup").remove()</script>')
      },
    },
    generateBundle: {
      order: 'post',
      handler() {
        this.emitFile({ type: 'asset', fileName: 'funnel-entry.js', source: readFileSync(new URL('./src/utils/funnelAttribution.js', import.meta.url), 'utf8') })
        if (appHtml) this.emitFile({ type: 'asset', fileName: 'app.html', source: appHtml })
        for (const page of seoPages) this.emitFile({ type: 'asset', fileName: page.path + '/index.html', source: page.html })
      },
    },
  }
}

const FRONTEND_ALLOWED_HOSTS = [
  'goofly-v2-frontend.onrender.com',
  'www.goofly.com.br',
  'goofly.com.br',
  '.onrender.com',
]

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiProxyTarget = env.VITE_DEV_API_PROXY || 'http://localhost:3000'

  const devProxy = {
    '/api': {
      target: apiProxyTarget,
      changeOrigin: true,
      secure: true,
    },
  }

  return {
    plugins: [react(), publicHome()],
    server: {
      port: 5173,
      host: true,
      allowedHosts: FRONTEND_ALLOWED_HOSTS,
      proxy: devProxy,
    },
    preview: {
      port: Number(process.env.PORT) || 4173,
      host: '0.0.0.0',
      strictPort: true,
      allowedHosts: FRONTEND_ALLOWED_HOSTS,
      // Sem proxy em preview/produção — API usa URL absoluta do gateway.
    },
    build: {
      rollupOptions: {
        output: {
          // Vite 8 / Rolldown: manualChunks deve ser Function (objeto não é suportado).
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/') || id.endsWith('/react')) {
              return 'vendor'
            }
            if (id.includes('axios')) {
              return 'axios'
            }
            if (id.includes('@sentry')) {
              return 'sentry'
            }
          },
        },
      },
    },
  }
})
