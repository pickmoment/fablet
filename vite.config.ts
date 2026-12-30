import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { offline } from './build/pwa'
import { manualChunks } from './build/chunks'
import { notices } from './build/notices'

export default defineConfig({
  base: './',
  plugins: [react(), notices(), offline()],
  build: { rollupOptions: { output: { manualChunks } } },
})
