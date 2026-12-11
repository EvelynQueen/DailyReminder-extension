import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Paths are relative to this folder (npm scripts run inside FrontEnd/).
// Builds three entry points into dist/ (Chrome loads dist/ unpacked):
// - index.html  : the toolbar popup
// - break.html  : the small break window (countdown + note)
// - background.js : the service worker (alarms, notifications, AI calls)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: "index.html",
        break: "break.html",
        mood: "mood.html", // BR-42: mood check-in window
        popupWindow: "popup-window.html", // F14 / BR-57: centred pop-up window
        background: "src/background/index.ts",
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === "background" ? "background.js" : "assets/[name]-[hash].js",
      },
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
