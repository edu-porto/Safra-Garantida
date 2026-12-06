import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Relative base + hash routing: the build works on GitHub Pages under any repo name.
  base: './',
  // The app reads backtest results from ../data/results at build time.
  server: { fs: { allow: ['..'] } },
});
