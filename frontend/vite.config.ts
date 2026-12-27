import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // tot ce incepe cu /api merge la backend-ul Spring Boot
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  // la fel si pentru `npm run preview` (versiunea de productie, folosita la Lighthouse).
  // Preview-ul ruleaza pe portul 4173, pe care CORS-ul din backend nu il accepta; cererea trece
  // oricum prin proxy-ul nostru, asa ca scoatem header-ul Origin si backend-ul o trateaza ca pe una locala.
  preview: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        configure: (proxy) => {
          proxy.on('proxyReq', (req) => req.removeHeader('origin'))
        },
      },
    },
  },
})