import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base './' works on both localhost and any GitHub Pages repo name when paired with HashRouter
export default defineConfig({
  base: './',
  plugins: [react()],
});

