import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages では /cash-gap-lens/ の下に置く。公開のしくみが VITE_BASE_PATH で渡す（docs/architecture.md 5.16 の 7）
  base: process.env['VITE_BASE_PATH'] ?? '/',
  plugins: [react(), tailwindcss()],
});
