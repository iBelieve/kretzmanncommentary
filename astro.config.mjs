import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import tailwindcss from "@tailwindcss/vite";
import satteriBibleVerses from "./src/lib/satteri-bible-verses.mjs";
import satteriGospelHarmony from "./src/lib/satteri-gospel-harmony.mjs";
import satteriHeadingIds from "./src/lib/satteri-heading-ids.mjs";
import { buildSearchIndex } from "./scripts/build-search-index.mjs";

const PAGEFIND_CONTENT_TYPES = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".wasm": "application/wasm",
};

/**
 * Builds the Pagefind search index over the static output after each build,
 * and serves the most recently built index during `astro dev` so search is
 * testable locally (run a build once to create it).
 */
function pagefind() {
  return {
    name: "pagefind",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        await buildSearchIndex(fileURLToPath(dir), (msg) => logger.info(msg));
      },
      "astro:server:setup": ({ server }) => {
        const root = fileURLToPath(
          new URL("./dist/pagefind/", import.meta.url),
        );
        server.middlewares.use("/pagefind", (req, res, next) => {
          const urlPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
          const filePath = path.normalize(path.join(root, urlPath));
          if (!filePath.startsWith(root)) return next();
          fs.readFile(filePath, (err, data) => {
            if (err) return next();
            res.setHeader(
              "Content-Type",
              PAGEFIND_CONTENT_TYPES[path.extname(filePath)] ??
                "application/octet-stream",
            );
            res.end(data);
          });
        });
      },
    },
  };
}

export default defineConfig({
  site: "https://kretzmanncommentary.org",
  trailingSlash: "never",
  integrations: [pagefind(), sitemap()],
  markdown: {
    processor: satteri({
      mdastPlugins: [satteriBibleVerses(), satteriGospelHarmony()],
      hastPlugins: [satteriHeadingIds()],
    }),
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
