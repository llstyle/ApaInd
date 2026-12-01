import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 5173,
    // /api → бэкенд: сайт и API на одном адресе, как в production.
    proxy: {
      "/api": "http://127.0.0.1:3001",
    },
  },
});
