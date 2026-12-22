import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// APP=cherry 이면 체리마스터 단독판, 아니면 오락실 전체
const app = process.env.APP || "arcade";
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  publicDir: app === "cherry" ? "public-cherry" : "public",
  build: {
    outDir: app === "cherry" ? "dist-cherry" : "dist",
    rollupOptions: { input: app === "cherry" ? "cherry.html" : "index.html" },
  },
});
