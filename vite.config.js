import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    port: 3000,
  },
  build: {
    target: "esnext",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/three.core.js")) return "three-core";
        },
      },
    },
  },
});
