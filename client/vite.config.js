import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In development the Express API runs separately on port 4000. Proxying /api
// and /mock keeps the browser on one origin, the same job nginx does in Docker.
const apiTarget = process.env.API_URL ?? 'http://localhost:4000'
const proxy = { '/api': apiTarget, '/mock': apiTarget }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    restoreMocks: true,
    unstubGlobals: true,
  },
})
