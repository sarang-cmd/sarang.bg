import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/sarang.bg/admin/',
  plugins: [react()],
});
