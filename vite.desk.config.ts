import path from 'path'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

/* The desk app: the shell and screens from the PRVAIL design in src/, built as
   its own bundle and served at /workspace/. */
export default defineConfig(({ command }) => ({
  root: path.resolve(__dirname, 'desk-app'),
  base: command === 'build' ? '/workspace/' : '/',
  plugins: [tailwindcss()],
  build: {
    outDir: path.resolve(__dirname, 'dist/workspace'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 900,
  },
  // Local check only: scripts/dev-harness.mjs answers /api with a seeded
  // organisation and a session cookie from http://127.0.0.1:8788/__login.
  server: {
    port: 5201,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8788' },
    },
  },
}))
