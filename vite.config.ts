import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://ninamarina.github.io/ (GitHub Pages user site).
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
})
