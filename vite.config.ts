import { defineConfig, type Plugin } from "vite";

/** The address of the page, for the picture that shared links show: SITE=https://… npm run build */
const site = process.env.SITE?.replace(/\/*$/, "/");
const sharing: Plugin = {
  name: "sharing",
  transformIndexHtml: () =>
    Object.entries({
      "og:url": "",
      "og:image": "og.png",
      "og:image:width": "1200",
      "og:image:height": "630",
      "og:image:alt":
        "Just talk. It’s typed. A microphone reaches for two keys, printed in green dots",
    })
      .filter(() => site)
      .map(([property, value]) => ({
        tag: "meta",
        attrs: { property, content: /:(url|image)$/.test(property) ? `${site}${value}` : value },
      })),
};

// Relative paths, so the build works from any folder or host.
export default defineConfig({
  base: "./",
  build: { target: "es2022", assetsInlineLimit: 2048 },
  plugins: [sharing],
});
