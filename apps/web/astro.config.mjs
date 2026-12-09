import { defineConfig } from "astro/config";
import node from "@astrojs/node";

// Website publik remora.co.id: halaman dirender di server (SSR) dari API,
// supaya Google dan preview link (WhatsApp/Facebook) langsung dapat isi + meta-nya.
export default defineConfig({
  site: "https://www.remora.co.id",
  output: "server",
  adapter: node({ mode: "standalone" }),
  trailingSlash: "ignore",
  server: { host: "127.0.0.1", port: 4321 },
  security: { checkOrigin: true },
});
