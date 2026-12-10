import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Forward API calls to the backend so the app works from any address
    // it's opened on (localhost, LAN IP, dev tunnel) with only the Vite port exposed
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
