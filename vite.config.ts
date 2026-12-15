import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  root: path.resolve("client"),
  server: { allowedHosts: true },
  build: { outDir: path.resolve("dist/public"), emptyOutDir: true },
});
