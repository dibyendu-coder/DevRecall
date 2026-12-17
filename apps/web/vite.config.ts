import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import tailwind from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, process.cwd(), 'DEVRECALL_API_URL').DEVRECALL_API_URL || 'http://127.0.0.1:3001';
  if (!/^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/?$/.test(target)) {
    throw new Error('Dashboard requires a local API');
  }
  const upstream = {
    target, changeOrigin: false,
    bypass(request: import('node:http').IncomingMessage) {
      if (!['127.0.0.1', '::1'].includes(request.socket.remoteAddress ?? '') ||
          request.headers['x-devrecall-client'] !== 'dashboard') return false;
    },
  };
  const proxy = { '/health': upstream, '/memory': upstream };
  return {
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [tailwind()],
  server: {
    host: '127.0.0.1', cors: false,
    proxy,
  },
  preview: { host: '127.0.0.1', cors: false, proxy },
  build: { outDir: '../../dist/web', emptyOutDir: true },
  };
});
