import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativo: funciona em qualquer subcaminho do GitHub Pages
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
