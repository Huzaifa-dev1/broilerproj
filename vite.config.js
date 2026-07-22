import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    proxy: {
      // Keep your existing backend proxy
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
        secure: false,
      },

      // Roboflow development proxy
      "/roboflow": {
        target: "https://serverless.roboflow.com",
        changeOrigin: true,
        secure: true,

        rewrite: (path) =>
          path.replace(/^\/roboflow/, ""),
      },
    },
  },
});