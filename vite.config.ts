import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://ninamarina.github.io/portfolio/ on GitHub Pages.
export default defineConfig({
  base: '/portfolio/',
  plugins: [react(), tailwindcss()],
})
