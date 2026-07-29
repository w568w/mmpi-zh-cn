import { svelte } from "@sveltejs/vite-plugin-svelte";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    svelte(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["icons/icon-192.png", "icons/icon-512.png"],
      manifest: {
        name: "明尼苏达多相个性测查",
        short_name: "MMPI 测查",
        description: "离线可用的 MMPI 问卷与计分工具",
        theme_color: "#087e9d",
        background_color: "#ffffff",
        display: "standalone",
        start_url: "./#/",
        scope: "./",
        lang: "zh-CN",
        icons: [
          {
            src: "icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,json,webmanifest}"],
        navigateFallback: "index.html",
      },
    }),
  ],
});
