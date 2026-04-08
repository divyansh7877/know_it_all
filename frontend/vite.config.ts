import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/segment': 'http://localhost:8000',
      '/identify': 'http://localhost:8000',
      '/astro-identify-current': 'http://localhost:8000',
      '/astro-identify': 'http://localhost:8000',
      '/astro-segment': 'http://localhost:8000',
      '/astro-segment-store': 'http://localhost:8000',
      '/dating-match': 'http://localhost:8000',
      '/group-segment': 'http://localhost:8000',
    },
  },
})
