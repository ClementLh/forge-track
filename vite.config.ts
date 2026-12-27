import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const runtimeEnv = (globalThis as {
  process?: { env?: Record<string, string | undefined> };
}).process?.env ?? {};
const repositoryName = runtimeEnv.GITHUB_REPOSITORY?.split("/")[1];
const base = runtimeEnv.GITHUB_ACTIONS === "true" && repositoryName
  ? `/${repositoryName}/`
  : "/";

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "ForgeTrack",
        short_name: "ForgeTrack",
        description: "Suivi d'entraînement hybride",
        theme_color: "#101311",
        background_color: "#101311",
        display: "standalone",
        start_url: base,
        scope: base,
        icons: [
          {
            src: `${base}forge-icon.svg`,
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable"
          }
        ]
      }
    })
  ]
});
