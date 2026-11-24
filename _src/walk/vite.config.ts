import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: GitHub Pages 하위 경로에 올릴 때는 VITE_BASE=/walk/ 처럼 지정
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1500,
  },
});
