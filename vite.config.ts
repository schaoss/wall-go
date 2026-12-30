import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Serve the same build at the custom domain root and Docker's /wall-go/ path.
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    manifest: true,
    rollupOptions: { input: { index: 'index.html', guide: 'src/guide.tsx' } },
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})
