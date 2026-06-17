import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/register': 'http://localhost:5000',
      '/login': 'http://localhost:5000',
      '/me': 'http://localhost:5000',
      '/chats': 'http://localhost:5000',
      '/chat': 'http://localhost:5000',
    }
  }
})
