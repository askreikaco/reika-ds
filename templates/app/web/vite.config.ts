import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Dev: proxy /v1 to the local API (npm run dev in api/).
    proxy: { '/v1': 'http://127.0.0.1:3000' },
  },
});
