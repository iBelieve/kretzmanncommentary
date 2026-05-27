#!/usr/bin/env node
import { readdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const PAGES_DIR = resolve(REPO_ROOT, "scans/pages");
const VERBOSE = process.argv.includes("--verbose");

type PageMeta = {
  pdfPage: number | null;
  printedPage: number | null;
};

type Heading = {
  volume: string;
  fileName: string;
  lineNumber: number;
  level: number;
  text: string;
  pdfPage: number | null;
  printedPage: number | null;
};

async function listVolumes(): Promise<string[]> {
  const entries = await readdir(PAGES_DIR, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

async function listPageFiles(volume: string): Promise<string[]> {
  const entries = await readdir(resolve(PAGES_DIR, volume));
  return entries.filter((name) => name.endsWith(".md")).sort();
}

function parseMeta(raw: string): PageMeta {
  const frontmatter = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatter) return { pdfPage: null, printedPage: null };
  const pdf =
    frontmatter[1].match(/^source_pdf_page:\s*(\d+)/m) ??
    frontmatter[1].match(/^pdf_page:\s*(\d+)/m);
  const printed = frontmatter[1].match(/^printed_page:\s*(\d+)/m);
  return {
    pdfPage: pdf ? Number(pdf[1]) : null,
    printedPage: printed ? Number(printed[1]) : null,
  };
}

function extractHeadings(
  volume: string,
  fileName: string,
  raw: string,
): Heading[] {
  const meta = parseMeta(raw);
  const headings: Heading[] = [];
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  let inFrontmatter = lines[0] === "---";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (inFrontmatter) {
      if (i > 0 && line === "---") inFrontmatter = false;
      continue;
    }

    const heading = /^(#{1,6})\s+(.+?)\s*$/.exec(line);
    if (!heading) continue;
    headings.push({
      volume,
      fileName,
      lineNumber: i + 1,
      level: heading[1].length,
      text: heading[2],
      pdfPage: meta.pdfPage,
      printedPage: meta.printedPage,
    });
  }

  return headings;
}

function formatHeading(heading: Heading): string {
  if (!VERBOSE) return `${"#".repeat(heading.level)} ${heading.text}`;

  const page = [
    heading.pdfPage === null ? null : `pdf=${heading.pdfPage}`,
    heading.printedPage === null ? null : `printed=${heading.printedPage}`,
  ]
    .filter(Boolean)
    .join(" ");
  const pageSuffix = page ? ` ${page}` : "";
  return `${heading.volume}/${heading.fileName}:${heading.lineNumber}${pageSuffix} H${heading.level} ${"#".repeat(heading.level)} ${heading.text}`;
}

async function main(): Promise<void> {
  const volumes = await listVolumes();
  const allHeadings: Heading[] = [];
  for (const volume of volumes) {
    const files = await listPageFiles(volume);
    for (const fileName of files) {
      const raw = await readFile(resolve(PAGES_DIR, volume, fileName), "utf8");
      allHeadings.push(...extractHeadings(volume, fileName, raw));
    }
  }

  for (const heading of allHeadings) {
    console.log(formatHeading(heading));
  }

  if (VERBOSE) {
    console.error(`\n${allHeadings.length} heading(s) found in ${PAGES_DIR}`);
  }
}

await main();
