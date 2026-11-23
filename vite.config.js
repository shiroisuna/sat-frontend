import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Se publica en nginx bajo /sat/  (192.168.10.112:8090/sat)
export default defineConfig({
  base: '/sat/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // timeout amplio: el escaneo de equipos puede tardar hasta ~90 s
      '/api': { target: 'http://localhost:5200', changeOrigin: true, timeout: 150_000, proxyTimeout: 150_000 },
    },
  },
});
