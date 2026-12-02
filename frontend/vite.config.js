import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

// The Django API runs on :8000 in development. Proxying it keeps every API
// call same-origin, exactly like in the Docker setup where Nginx does the job.
const backend = process.env.VITE_BACKEND_URL || "http://127.0.0.1:8000"

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Long-lived vendor chunks cache better than one large bundle.
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          charts: ["chart.js", "react-chartjs-2"],
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/api": backend,
      "/admin": backend,
      "/django-static": backend,
    },
  },
})
