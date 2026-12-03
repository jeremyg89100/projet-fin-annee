import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Backend joint par le proxy : localhost en dev "classique", http://backend:3000 dans Docker
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5174,
    strictPort: true,
    watch: {
      usePolling: process.env.WATCH_POLLING === 'true',
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/api': apiTarget, // l'API REST (le front appelle des URLs relatives /api/v1/...)
      '/socket.io': { target: apiTarget, ws: true }, // WebSocket du chat
    },
  },
})
