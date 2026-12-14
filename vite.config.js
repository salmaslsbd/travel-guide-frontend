import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      // Semua request /api diteruskan ke Laravel. Browser hanya melihat satu origin,
      // sehingga cookie token pengunjung (HttpOnly) terkirim tanpa pengaturan CORS khusus.
      '/api': {
        target: 'http://127.0.0.1:8000',
      },
    },
  },
})
