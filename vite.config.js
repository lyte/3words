import { defineConfig } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [
        "favicon.ico",
        "icons/favicon.ico",
        "icons/favicon.svg",
        "icons/favicon-32x32.png",
        "icons/apple-touch-icon.png",
        "images/logo-white.svg",
        "images/logo-purple.svg",
      ],
      manifest: {
        name: "3WORDS",
        short_name: "3WORDS",
        description: "Guess the Bible character, place, event or thing from three words.",
        theme_color: "#965BA5",
        background_color: "#F8F9FA",
        display: "standalone",
        start_url: "/",
        scope: "/",
        lang: "en",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff,woff2}"],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/data\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith("/data/puzzles.json"),
            handler: "NetworkFirst",
            options: {
              cacheName: "puzzle-data",
              networkTimeoutSeconds: 3,
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
  },
});
