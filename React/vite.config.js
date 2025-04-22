import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',  // Spécifie l'adresse à utiliser pour le serveur
    port: 5173,          // Assure-toi que le port est bien le bon (5173 par défaut pour Vite)
  },
})
