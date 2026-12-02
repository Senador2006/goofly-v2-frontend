import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

// Render serves the same entry document for public and application routes.
// Keep the landing markup in one source and materialize it only on the home URL.
function publicHome() {
  return {
    name: 'public-home',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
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
        const headLiteral = JSON.stringify(head).replace(/</g, '\\u003c')
        return html.replace('<!-- public-home-head -->',
          () => '<script>if(location.pathname === "/") document.write(' + headLiteral + ')</script>')
          .replace('<!-- public-home-body -->', () =>
            '<template id="home-markup">' + body + '</template>' +
            '<script>const homeTemplate=document.getElementById("home-markup");' +
            'if(location.pathname === "/") homeTemplate.replaceWith(homeTemplate.content);' +
            'else homeTemplate.remove()</script>')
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
