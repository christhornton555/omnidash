import { defineConfig } from "vite"

export default defineConfig({
  optimizeDeps: { exclude: ['maplibre-gl'] },
  preview: { host: "127.0.0.1", proxy: { "/api": "http://127.0.0.1:8000" } },
  server: {
    host: "127.0.0.1",
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:8000" }
  }
})
