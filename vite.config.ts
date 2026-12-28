import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: { host: true, port: 5173, allowedHosts: ['.e2b.app'] },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/pdfjs-dist/')) return 'pdfjs'
          if (id.includes('/node_modules/jspdf/') || id.includes('/node_modules/svg2pdf.js/')) return 'pdf-export'
        }
      }
    }
  }
})
