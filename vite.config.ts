import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type ProxyOptions } from 'vite'

// 개발 서버가 /api/* 요청을 각 백엔드로 넘긴다. 배포에서는 nginx가 같은 일을 한다.
// 브라우저 입장에서는 주소가 하나라 CORS 설정이 필요 없다.
function backend(target: string, prefix: string): ProxyOptions {
  return {
    target,
    rewrite: (path) => path.replace(prefix, ''),
    // 백엔드가 꺼져 있으면 화면이 "서버에 닿지 못함"으로 알아보게 503과 표시를 돌려준다
    configure: (proxy) => {
      proxy.on('error', (_error, _req, res) => {
        if (!('writeHead' in res) || res.headersSent) return
        res.writeHead(503, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: { code: 'PROXY_UNREACHABLE' } }))
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api/session': backend('http://localhost:8001', '/api/session'),
      '/api/action': backend('http://localhost:8002', '/api/action'),
      '/api/kb': backend('http://localhost:8000', '/api/kb'),
    },
  },
})
