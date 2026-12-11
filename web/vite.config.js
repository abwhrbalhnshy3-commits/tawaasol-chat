import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const previewMode = process.env.BASE44_PREVIEW_MODE === '1';
const sandboxHostDomain = process.env.BASE44_SANDBOX_HOST_DOMAIN;

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // في بيئة المعاينة تُطلب الصفحة عبر نطاق يختلف عن localhost
    allowedHosts: previewMode && sandboxHostDomain ? ['.' + sandboxHostDomain] : [],
    proxy: {
      '/api': { target: 'http://api:4000', changeOrigin: true },
      '/uploads': { target: 'http://api:4000', changeOrigin: true },
      '/socket.io': { target: 'http://api:4000', ws: true, changeOrigin: true },
    },
  },
});
