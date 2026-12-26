import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Tayyor HTML faylni Chrome orqali oflayn ochish ham mumkin.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  server: { port: 5175, strictPort: true },
})
