import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { ensureLocalHttpsCerts } from './server/certs.js';

export default defineConfig(({ command }) => {
  const isDevServer = command === 'serve';
  const certs = isDevServer ? ensureLocalHttpsCerts() : null;

  return {
    plugins: [react()],
    server: isDevServer
      ? {
          host: '0.0.0.0',
          port: 3000,
          strictPort: true,
          https: {
            key: certs.key,
            cert: certs.cert,
          },
          proxy: {
            '/api': {
              target: 'https://127.0.0.1:3001',
              secure: false,
              changeOrigin: false,
            },
            '/ws': {
              target: 'wss://127.0.0.1:3001',
              ws: true,
              secure: false,
              changeOrigin: false,
            },
          },
        }
      : undefined,
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});
