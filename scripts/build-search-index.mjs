import fs from "node:fs/promises";
import path from "node:path";
import { parse } from "node-html-parser";

/**
 * Builds the Pagefind search index over the static output in `distDir`.
 *
 * Unlike the Pagefind CLI (which indexes whole pages), this splits every
 * chapter page into its `<h3>` sections and indexes each section as its own
 * record with a `#anchor` URL, so sections rank globally against each other
 * and against intros/articles. Templates opt in to splitting with
 * `data-search-split` on the `data-pagefind-body` element; other content
 * pages are indexed whole.
 *
 * Section records carry two metadata fields the search modal renders:
 *   title   — the page label ("Matthew 5")
 *   section — the section heading ("The Beatitudes. Matt. 5, 1--12.")
 * Bible-text `data-pagefind-weight` attributes pass through untouched.
 */
export async function buildSearchIndex(distDir, log = console.log) {
  const pagefind = await import("pagefind");
  const { index } = await pagefind.createIndex();

  let pages = 0;
  let sections = 0;

  try {
    for (const filePath of await htmlFiles(distDir)) {
      const html = await fs.readFile(filePath, "utf8");
      if (!html.includes("data-pagefind-body")) continue;

      const url = urlFor(distDir, filePath);
      const root = parse(html);
      const body = root.querySelector("[data-pagefind-body]");
      if (!body) continue;

      if (body.hasAttribute("data-search-split")) {
        sections += await addSections(index, url, body);
      } else {
        await addRecord(index, url, html);
        pages++;
      }
    }

    const { errors } = await index.writeFiles({
      outputPath: path.join(distDir, "pagefind"),
    });
    if (errors.length > 0) {
      throw new Error(`pagefind writeFiles failed: ${errors.join("; ")}`);
    }
    log(`search index: ${sections} sections + ${pages} whole pages`);
  } finally {
    await pagefind.close();
  }
}

async function htmlFiles(dir) {
  const entries = await fs.readdir(dir, { recursive: true });
  return entries
    .filter((entry) => entry.endsWith(".html"))
    .map((entry) => path.join(dir, entry));
}

function urlFor(distDir, filePath) {
  const rel = path.relative(distDir, filePath).replace(/\\/g, "/");
  return "/" + rel.replace(/\/?index\.html$/, "").replace(/\.html$/, "");
}

async function addRecord(index, url, html) {
  const content = separateVerseNumbers(html);
  const { errors } = await index.addHTMLFile({ url, content });
  if (errors.length > 0) {
    throw new Error(`indexing ${url} failed: ${errors.join("; ")}`);
  }
}

/**
 * Verse numbers are `<sup>` elements set flush against the verse text
 * (`<sup>1</sup>In the beginning`). Pagefind does not break words at inline
 * tags, so its excerpts would read "1In the beginning". Padding the tags with
 * spaces gives "1 In the beginning" without changing the rendered pages.
 */
function separateVerseNumbers(html) {
  return html.replace(/<sup\b/gi, " <sup").replace(/<\/sup>/gi, "</sup> ");
}

/** Splits a chapter body at its h3 headings and indexes each piece. */
async function addSections(index, pageUrl, body) {
  const pageTitle = inlineMetaTitle(body) ?? pageUrl;

  // Group the body's direct children into segments, starting a new one at
  // each h3. Content before the first h3 becomes a section of its own,
  // labeled with just the page title.
  const segments = [];
  let current = { heading: null, nodes: [] };
  for (const node of body.childNodes) {
    if (node.rawTagName?.toLowerCase() === "h3") {
      segments.push(current);
      current = { heading: node, nodes: [] };
    } else {
      current.nodes.push(node);
    }
  }
  segments.push(current);

  let added = 0;
  for (const segment of segments) {
    const contentHtml = segment.nodes.map((n) => n.toString()).join("");
    if (!segment.heading && !contentHtml.trim()) continue;

    const anchor = segment.heading?.getAttribute("id");
    const url = anchor ? `${pageUrl}#${anchor}` : pageUrl;

    let headingHtml = "";
    if (segment.heading) {
      segment.heading.setAttribute("data-pagefind-meta", "section");
      headingHtml = segment.heading.toString();
    }

    await addRecord(
      index,
      url,
      `<!doctype html><html lang="en"><body data-pagefind-body>` +
        `<span data-pagefind-meta="title">${escapeHtml(pageTitle)}</span>` +
        headingHtml +
        contentHtml +
        `</body></html>`,
    );
    added++;
  }
  return added;
}

/** Reads the page title from a `data-pagefind-meta="title:..."` attribute. */
function inlineMetaTitle(el) {
  const meta = el.getAttribute("data-pagefind-meta");
  const match = meta?.match(/(?:^|,)\s*title:(.+)$/);
  return match?.[1].trim();
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
