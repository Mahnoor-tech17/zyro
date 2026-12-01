import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Dev mein /api ki saari requests backend (port 4000) ko jati hain.
// Browser ko sab ek hi origin lagta hai, isliye cookie aur CORS ka masla nahi aata.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
    },
  },
});
