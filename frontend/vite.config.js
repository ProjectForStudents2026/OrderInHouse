import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/* Запросы с фронта проксируются на FastAPI-бэкенд (localhost:8000),
   поэтому кука сессии ходит как same-origin и CORS не мешает. */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      '/uploads': {
        target: 'http://localhost:8000',
        changeOrigin: true
      }
    }
  }
})
