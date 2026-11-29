import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  // Local dev stays at http://localhost:5173/. Production builds are published
  // at https://absober.github.io/MolecularLab-Calculator/.
  base: mode === 'production' ? '/MolecularLab-Calculator/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
  build: {
    outDir: 'dist',
  },
}))
