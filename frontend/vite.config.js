import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Import absolut: '@/store' -> src/store
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  server: { port: 5173, open: false },
  build: {
    rollupOptions: {
      output: {
        // Pisahkan library pihak ketiga agar cache browser lebih awet.
        manualChunks: { react: ['react', 'react-dom'], icons: ['lucide-react'] }
      }
    }
  }
});
