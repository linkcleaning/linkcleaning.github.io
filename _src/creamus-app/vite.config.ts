import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages 주소: linkcleaning.github.io/creamus/
export default defineConfig({
  base: '/creamus/',
  plugins: [react()],
  build: { outDir: '../../creamus', emptyOutDir: true }
});
