import { defineConfig } from "vite";

// Relative paths, so the build works from any folder or host.
export default defineConfig({ base: "./", build: { target: "es2022", assetsInlineLimit: 2048 } });
