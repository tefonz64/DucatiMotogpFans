import { defineConfig } from "vite";
import { cpSync, existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Konfigurasi Vite.
 * - `npm run dev` tidak membutuhkan konfigurasi ini.
 * - Foto, video, audio, dan model GLB di folder `assets/` dirujuk lewat string di JavaScript,
 *   sehingga Vite tidak mendeteksinya. Plugin kecil ini menyalinnya apa adanya ke dist/assets
 *   saat `npm run build`. File yang sudah diproses Vite lewat HTML/CSS dilewati agar tidak ganda.
 */
const HANDLED_BY_VITE = ["ducati-100victories.mp4", "Bologna-bg.png", "ducati-logo.svg"];

export default defineConfig({
  base: "./",
  build: {
    assetsDir: "static"
  },
  plugins: [
    {
      name: "copy-assets-folder",
      apply: "build",
      closeBundle() {
        const from = resolve("assets");
        if (!existsSync(from)) return;

        cpSync(from, resolve("dist/assets"), {
          recursive: true,
          filter: (source) => !HANDLED_BY_VITE.some((name) => source.endsWith(name))
        });
      }
    }
  ]
});
