import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3100,
    proxy: {
      '/api/v1/realtime': {
        target: 'ws://localhost:3000',
        ws: true,
      },
      '/api': 'http://localhost:3000',
    },
  },
  build: { outDir: 'dist-browser' },
});
