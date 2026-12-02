import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // écoute sur 0.0.0.0 (obligatoire dans Docker)
    watch: {
      usePolling: process.env.WATCH_POLLING === 'true',
    },
  },
})
