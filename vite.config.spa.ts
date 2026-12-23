// SPA-only build for Capacitor (Android/iOS packaging)
// Run: vite build --config vite.config.spa.ts
// Output: dist-spa/  <-- this folder goes into the Android APK/AAB
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss(), tsconfigPaths()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  root: ".",
  // Use a separate HTML entry so it doesn't conflict with TanStack Start's index.html
  build: {
    outDir: "dist-spa",
    emptyOutDir: true,
    rollupOptions: {
      input: "capacitor.html",
    },
  },
  // No SSR — pure client-side SPA
  ssr: undefined,
});
