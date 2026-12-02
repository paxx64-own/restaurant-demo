import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { groupApi } from './server/groupApi.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), groupApi()],
  // GitHub Pages serves this app under /restaurant-demo/, Vercel serves it at the domain root.
  base: process.env.VERCEL ? '/' : '/restaurant-demo/',
})
