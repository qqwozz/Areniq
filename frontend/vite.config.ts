import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        basketball: "test/basketball/index.html",
        football: "test/football/index.html",
        tennis: "test/tennis/index.html",
        hockey: "test/hockey/index.html",
        volleyball: "test/volleyball/index.html",
        courtTemplate: "test/court-template/index.html",
      },
    },
  },
  server: {
    proxy: {
      "/api": "http://localhost:8080",
    },
  },
});
