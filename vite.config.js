import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // 5180 so it can run next to the Aurigin portal (5173) locally.
  server: { port: 5180, strictPort: true },
})
