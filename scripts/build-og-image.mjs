/**
 * Renders scripts/og-image.html to public/og-image.png (1200x630) using
 * headless Chrome, so the card can be authored as plain HTML/CSS with the
 * site's real fonts. Run via `pnpm build:og`.
 *
 * Uses the locally installed Chrome (override with CHROME_BIN) instead of
 * adding a browser-automation dependency for a rarely regenerated asset.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(root, "og-image.html");
const outPath = path.join(root, "..", "public", "og-image.png");

const candidates = [
  process.env.CHROME_BIN,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

const chrome = candidates.find((p) => fs.existsSync(p));
if (!chrome) {
  console.error(
    "Chrome not found. Set CHROME_BIN to a Chrome/Chromium binary.",
  );
  process.exit(1);
}

execFileSync(chrome, [
  "--headless=new",
  `--screenshot=${outPath}`,
  "--window-size=1200,630",
  "--hide-scrollbars",
  // Let web fonts finish loading before the capture.
  "--virtual-time-budget=5000",
  // The page loads its font and the rose via file:// URLs.
  "--allow-file-access-from-files",
  "--disable-gpu",
  htmlPath,
]);

const { size } = fs.statSync(outPath);
console.log(`wrote ${path.relative(process.cwd(), outPath)} (${size} bytes)`);
