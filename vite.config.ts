import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { aarohanLocalApiPlugin } from './vite-local-api';

export default defineConfig({
  plugins: [react(), tailwindcss(), aarohanLocalApiPlugin()],
  server: {
    port: 5174,
    strictPort: true,
  },
});
