#!/usr/bin/env node
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stringify as stringifyYaml } from "yaml";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const PAGES_DIR = resolve(REPO_ROOT, "scans/pages");
const OUT_DIR = resolve(REPO_ROOT, "src/content/commentary");
// Front matter articles (FOREWORD, PUBLISHERS' NOTE) are written as standalone
// top-level Astro pages rather than as collection content. The script only
// overwrites the files it generates here — it does not clear PAGES_OUT_DIR.
const PAGES_OUT_DIR = resolve(REPO_ROOT, "src/pages");
const FRONT_PAGE_LAYOUT = "../layouts/ArticleLayout.astro";

// USX book registry. `ord` is the canonical USX numeric identifier;
// `code` is the 3-letter USX code (e.g. GEN, 1CO, REV).
// `patterns` is an ordered list of regexes tested (case-insensitive) against the
// heading text; the first book whose pattern matches wins.
type Book = {
  ord: number;
  code: string;
  name: string;
  patterns: RegExp[];
};

const EXPECTED_CHAPTER_COUNTS: Record<string, number> = {
  GEN: 50,
  EXO: 40,
  LEV: 27,
  NUM: 36,
  DEU: 34,
  JOS: 24,
  JDG: 21,
  RUT: 4,
  "1SA": 31,
  "2SA": 24,
  "1KI": 22,
  "2KI": 25,
  "1CH": 29,
  "2CH": 36,
  EZR: 10,
  NEH: 13,
  EST: 10,
  JOB: 42,
  PSA: 150,
  PRO: 31,
  ECC: 12,
  SNG: 8,
  ISA: 66,
  JER: 52,
  LAM: 5,
  EZK: 48,
  DAN: 12,
  HOS: 14,
  JOL: 3,
  AMO: 9,
  OBA: 1,
  JON: 4,
  MIC: 7,
  NAM: 3,
  HAB: 3,
  ZEP: 3,
  HAG: 2,
  ZEC: 14,
  MAL: 4,
  MAT: 28,
  MRK: 16,
  LUK: 24,
  JHN: 21,
  ACT: 28,
  ROM: 16,
  "1CO": 16,
  "2CO": 13,
  GAL: 6,
  EPH: 6,
  PHP: 4,
  COL: 4,
  "1TH": 5,
  "2TH": 3,
  "1TI": 6,
  "2TI": 4,
  TIT: 3,
  PHM: 1,
  HEB: 13,
  JAS: 5,
  "1PE": 5,
  "2PE": 3,
  "1JN": 5,
  "2JN": 1,
  "3JN": 1,
  JUD: 1,
  REV: 22,
};

const BOOKS: Book[] = [
  { ord: 1, code: "GEN", name: "Genesis", patterns: [/\bGENESIS\b/] },
  { ord: 2, code: "EXO", name: "Exodus", patterns: [/\bEXODUS\b/] },
  { ord: 3, code: "LEV", name: "Leviticus", patterns: [/\bLEVITICUS\b/] },
  { ord: 4, code: "NUM", name: "Numbers", patterns: [/\bBOOK OF NUMBERS\b/] },
  { ord: 5, code: "DEU", name: "Deuteronomy", patterns: [/\bDEUTERONOMY\b/] },
  { ord: 6, code: "JOS", name: "Joshua", patterns: [/\bJOSHUA\b/] },
  { ord: 7, code: "JDG", name: "Judges", patterns: [/\bJUDGES\b/] },
  { ord: 8, code: "RUT", name: "Ruth", patterns: [/\bRUTH\b/] },
  {
    ord: 9,
    code: "1SA",
    name: "1 Samuel",
    patterns: [/\b(?:FIRST|1ST|1)\b.*?\bSAMUEL\b/],
  },
  {
    ord: 10,
    code: "2SA",
    name: "2 Samuel",
    patterns: [/\b(?:SECOND|2ND|2)\b.*?\bSAMUEL\b/],
  },
  {
    ord: 11,
    code: "1KI",
    name: "1 Kings",
    patterns: [/\b(?:FIRST|1ST|1)\b.*?\bKINGS\b/],
  },
  {
    ord: 12,
    code: "2KI",
    name: "2 Kings",
    patterns: [/\b(?:SECOND|2ND|2)\b.*?\bKINGS\b/],
  },
  {
    ord: 13,
    code: "1CH",
    name: "1 Chronicles",
    patterns: [/\b(?:FIRST|1ST|1)\b.*?\bCHRONICLES\b/],
  },
  {
    ord: 14,
    code: "2CH",
    name: "2 Chronicles",
    patterns: [/\b(?:SECOND|2ND|2)\b.*?\bCHRONICLES\b/],
  },
  { ord: 15, code: "EZR", name: "Ezra", patterns: [/\bEZRA\b/] },
  { ord: 16, code: "NEH", name: "Nehemiah", patterns: [/\bNEHEMIAH\b/] },
  { ord: 17, code: "EST", name: "Esther", patterns: [/\bESTHER\b/] },
  { ord: 18, code: "JOB", name: "Job", patterns: [/\bBOOK OF JOB\b/] },
  {
    ord: 19,
    code: "PSA",
    name: "Psalms",
    patterns: [/\bBOOK OF PSALMS\b/, /\bTHE PSALMS\b/],
  },
  { ord: 20, code: "PRO", name: "Proverbs", patterns: [/\bPROVERBS\b/] },
  {
    ord: 21,
    code: "ECC",
    name: "Ecclesiastes",
    patterns: [/\bECCLESIASTES\b/],
  },
  {
    ord: 22,
    code: "SNG",
    name: "Song of Solomon",
    patterns: [/\bSONG OF (?:SOLOMON|SONGS)\b/, /\bCANTICLES\b/],
  },
  { ord: 23, code: "ISA", name: "Isaiah", patterns: [/\bISAIAH\b/] },
  {
    ord: 24,
    code: "JER",
    name: "Jeremiah",
    patterns: [/\bBOOK\b.*?\bJEREMIAH\b/, /\bPROPHET\b.*?\bJEREMIAH\b/],
  },
  {
    ord: 25,
    code: "LAM",
    name: "Lamentations",
    patterns: [/\bLAMENTATIONS\b/],
  },
  { ord: 26, code: "EZK", name: "Ezekiel", patterns: [/\bEZEKIEL\b/] },
  { ord: 27, code: "DAN", name: "Daniel", patterns: [/\bDANIEL\b/] },
  { ord: 28, code: "HOS", name: "Hosea", patterns: [/\bHOSEA\b/] },
  { ord: 29, code: "JOL", name: "Joel", patterns: [/\bJOEL\b/] },
  { ord: 30, code: "AMO", name: "Amos", patterns: [/\bAMOS\b/] },
  { ord: 31, code: "OBA", name: "Obadiah", patterns: [/\bOBADIAH\b/] },
  { ord: 32, code: "JON", name: "Jonah", patterns: [/\bJONAH\b/] },
  { ord: 33, code: "MIC", name: "Micah", patterns: [/\bMICAH\b/] },
  { ord: 34, code: "NAM", name: "Nahum", patterns: [/\bNAHUM\b/] },
  { ord: 35, code: "HAB", name: "Habakkuk", patterns: [/\bHABAKKUK\b/] },
  { ord: 36, code: "ZEP", name: "Zephaniah", patterns: [/\bZEPHANIAH\b/] },
  { ord: 37, code: "HAG", name: "Haggai", patterns: [/\bHAGGAI\b/] },
  { ord: 38, code: "ZEC", name: "Zechariah", patterns: [/\bZECHARIAH\b/] },
  { ord: 39, code: "MAL", name: "Malachi", patterns: [/\bMALACHI\b/] },
  { ord: 40, code: "MAT", name: "Matthew", patterns: [/\bMATTHEW\b/] },
  { ord: 41, code: "MRK", name: "Mark", patterns: [/\bMARK\b/] },
  { ord: 42, code: "LUK", name: "Luke", patterns: [/\bGOSPEL\b.*?\bLUKE\b/] },
  // Revelation must be detected before Gospel of John so "REVELATION OF SAINT JOHN" wins.
  {
    ord: 66,
    code: "REV",
    name: "Revelation",
    patterns: [
      /\bREVELATION\b.*?\b(?:JOHN|DIVINE)\b/,
      /\bBOOK\b.*?\bREVELATION\b/,
      /\bAPOCALYPSE\b/,
    ],
  },
  // Numbered Johannine epistles must be detected before the unqualified Gospel.
  {
    ord: 62,
    code: "1JN",
    name: "1 John",
    patterns: [/\b(?:FIRST|1ST|1)\b.*?\bEPISTLE\b.*?\bJOHN\b/],
  },
  {
    ord: 63,
    code: "2JN",
    name: "2 John",
    patterns: [/\b(?:SECOND|2ND|2)\b.*?\bEPISTLE\b.*?\bJOHN\b/],
  },
  {
    ord: 64,
    code: "3JN",
    name: "3 John",
    patterns: [/\b(?:THIRD|3RD|3)\b.*?\bEPISTLE\b.*?\bJOHN\b/],
  },
  { ord: 43, code: "JHN", name: "John", patterns: [/\bGOSPEL\b.*?\bJOHN\b/] },
  {
    ord: 44,
    code: "ACT",
    name: "Acts",
    patterns: [/\bACTS OF THE APOSTLES\b/, /\bBOOK OF ACTS\b/],
  },
  { ord: 45, code: "ROM", name: "Romans", patterns: [/\bROMANS\b/] },
  {
    ord: 46,
    code: "1CO",
    name: "1 Corinthians",
    patterns: [/\b(?:FIRST|1ST|1)\b.*?\bCORINTHIANS\b/],
  },
  {
    ord: 47,
    code: "2CO",
    name: "2 Corinthians",
    patterns: [/\b(?:SECOND|2ND|2)\b.*?\bCORINTHIANS\b/],
  },
  { ord: 48, code: "GAL", name: "Galatians", patterns: [/\bGALATIANS\b/] },
  { ord: 49, code: "EPH", name: "Ephesians", patterns: [/\bEPHESIANS\b/] },
  { ord: 50, code: "PHP", name: "Philippians", patterns: [/\bPHILIPPIANS\b/] },
  { ord: 51, code: "COL", name: "Colossians", patterns: [/\bCOLOSSIANS\b/] },
  {
    ord: 52,
    code: "1TH",
    name: "1 Thessalonians",
    patterns: [/\b(?:FIRST|1ST|1)\b.*?\bTHESSALONIANS\b/],
  },
  {
    ord: 53,
    code: "2TH",
    name: "2 Thessalonians",
    patterns: [/\b(?:SECOND|2ND|2)\b.*?\bTHESSALONIANS\b/],
  },
  {
    ord: 54,
    code: "1TI",
    name: "1 Timothy",
    patterns: [/\b(?:FIRST|1ST|1)\b.*?\bTIMOTHY\b/],
  },
  {
    ord: 55,
    code: "2TI",
    name: "2 Timothy",
    patterns: [/\b(?:SECOND|2ND|2)\b.*?\bTIMOTHY\b/],
  },
  { ord: 56, code: "TIT", name: "Titus", patterns: [/\bTITUS\b/] },
  { ord: 57, code: "PHM", name: "Philemon", patterns: [/\bPHILEMON\b/] },
  { ord: 58, code: "HEB", name: "Hebrews", patterns: [/\bHEBREWS\b/] },
  {
    ord: 59,
    code: "JAS",
    name: "James",
    patterns: [/\bEPISTLE\b.*?\bJAMES\b/, /\bBOOK OF JAMES\b/],
  },
  {
    ord: 60,
    code: "1PE",
    name: "1 Peter",
    patterns: [/\b(?:FIRST|1ST|1)\b.*?\bPETER\b/],
  },
  {
    ord: 61,
    code: "2PE",
    name: "2 Peter",
    patterns: [/\b(?:SECOND|2ND|2)\b.*?\bPETER\b/],
  },
  {
    ord: 65,
    code: "JUD",
    name: "Jude",
    patterns: [/\bEPISTLE\b.*?\bJUDE\b/, /\bBOOK OF JUDE\b/],
  },
];

function pad3(n: number): string {
  return String(n).padStart(3, "0");
}

function bookFolder(book: Book): string {
  return `${pad3(book.ord)}_${book.code}`;
}

function isNewTestament(ord: number): boolean {
  return ord >= 40;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/['']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function titleCase(upper: string): string {
  const small = new Set([
    "a",
    "an",
    "and",
    "as",
    "at",
    "but",
    "by",
    "for",
    "in",
    "of",
    "on",
    "or",
    "the",
    "to",
    "from",
    "with",
  ]);
  return upper
    .toLowerCase()
    .split(/(\s+)/)
    .map((part, idx) => {
      if (/^\s+$/.test(part)) return part;
      if (idx > 0 && small.has(part)) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join("");
}

function cleanHeading(raw: string): string {
  return raw
    .replace(/\.\s*$/, "")
    .replace(/ -- /g, " — ")
    .trim();
}

type Footnote = {
  /** Lookup key — e.g. `9` for source `9)` / output `[^9]`. */
  key: string;
  /** Definition body text, without the leading marker. */
  text: string;
  /** `volume/file` where the def was parsed, used for diagnostics. */
  source: string;
};

type PageFile = {
  volume: string;
  fileName: string;
  pdfPage: number | null;
  sourcePdf: string | null;
  sourcePdfPage: number | null;
  printedPage: number | null;
  /** Page body with footnote definitions stripped out. */
  body: string;
  /** Footnote definitions removed from the body. */
  footnotes: Footnote[];
  /**
   * Manual override for the page-join heuristic.  When set, the script trusts
   * it over every pattern check below: `true` forces a paragraph break before
   * this page's first content, `false` forces a continuation merge.
   */
  startsNewParagraph?: boolean;
};

/**
 * Page scans mirror the source PDF: footnote definitions use `N) text` form,
 * inline references use `text.N)` form. The build script converts both to the
 * standard markdown `[^N]:` / `[^N]` form when emitting chapter/intro/article
 * files.
 */
const FOOTNOTE_DEF = /^(\d+)\)\s+(.*)$/;
const MARKDOWN_DEF_GUARD = /^\[\^[^\]]+\]:\s/;
const SUPERSCRIPT_GUARD = /[⁰¹²³⁴⁵⁶⁷⁸⁹]/;

function extractFootnotes(
  source: string,
  body: string,
  warnings: Warning[],
): { body: string; footnotes: Footnote[] } {
  if (SUPERSCRIPT_GUARD.test(body)) {
    warnings.push({
      source: `page: ${source}`,
      message: "unicode superscript digits found; normalize to ASCII",
    });
  }
  const lines = body.split("\n");
  const kept: string[] = [];
  const footnotes: Footnote[] = [];
  const seenKeys = new Set<string>();
  for (const line of lines) {
    if (MARKDOWN_DEF_GUARD.test(line)) {
      warnings.push({
        source: `page: ${source}`,
        message: `markdown-style footnote def in page scan (use \`N) text\`): ${line.slice(0, 80)}`,
      });
      kept.push(line);
      continue;
    }
    const def = line.match(FOOTNOTE_DEF);
    if (def) {
      const key = def[1];
      if (seenKeys.has(key)) {
        warnings.push({
          source: `page: ${source}`,
          message: `duplicate footnote definition ${key})`,
        });
      }
      seenKeys.add(key);
      footnotes.push({ key, text: def[2].trim(), source });
      continue;
    }
    kept.push(line);
  }
  // Collapse any blank-line runs left behind by stripped footnotes so the join
  // step doesn't see spurious paragraph breaks at page ends.
  const cleaned = kept
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { body: cleaned, footnotes };
}

function parsePage(
  volume: string,
  fileName: string,
  raw: string,
  warnings: Warning[],
): PageFile {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  let pdfPage: number | null = null;
  let sourcePdf: string | null = null;
  let sourcePdfPage: number | null = null;
  let printedPage: number | null = null;
  let startsNewParagraph: boolean | undefined;
  let body = raw;
  if (m) {
    const fm = m[1];
    body = m[2];
    const pdf = fm.match(/^pdf_page:\s*(\d+)/m);
    const source = fm.match(/^source_pdf:\s*(.+)$/m);
    const sourcePage = fm.match(/^source_pdf_page:\s*(\d+)/m);
    const printed = fm.match(/^printed_page:\s*(\d+)/m);
    pdfPage = pdf ? Number(pdf[1]) : null;
    sourcePdf = source ? source[1].trim() : null;
    sourcePdfPage = sourcePage ? Number(sourcePage[1]) : null;
    if (sourcePdfPage === null && pdfPage !== null) sourcePdfPage = pdfPage;
    printedPage = printed ? Number(printed[1]) : null;
    const snp = fm.match(/starts_new_paragraph:\s*(true|false)/);
    if (snp) startsNewParagraph = snp[1] === "true";
  }
  const normalized = body.replace(/\r\n/g, "\n").trim();
  const { body: stripped, footnotes } = extractFootnotes(
    `${volume}/${fileName}`,
    normalized,
    warnings,
  );
  return {
    volume,
    fileName,
    pdfPage,
    sourcePdf,
    sourcePdfPage,
    printedPage,
    body: stripped,
    footnotes,
    startsNewParagraph,
  };
}

type Warning = { source: string; message: string };

type SectionOutline = {
  title?: string;
  reference?: string;
  children?: string[];
};

type PageRange = { page: PageFile; start: number; end: number };

type JoinResult = { corpus: string; ranges: PageRange[] };

type HyphenJoinMode = "remove" | "keep";

// Page-boundary hyphenation is usually just a split word, but some breaks are
// real compounds or adjacent words. Keep these source-specific exceptions small
// and PDF-checked.
const HYPHEN_JOIN_OVERRIDES: Record<string, HyphenJoinMode> = {
  "1-ot-vol1-genesis-esther-1923/087.md": "keep", // daughter-in-law
  "1-ot-vol1-genesis-esther-1923/405.md": "keep", // city-states
  "1-ot-vol1-genesis-esther-1923/439.md": "keep", // Bethlehem-judah
  "1-ot-vol1-genesis-esther-1923/646.md": "keep", // Beer-sheba
  "2-ot-vol2-job-malachi-1924/142.md": "keep", // sycomore-trees
  "2-ot-vol2-job-malachi-1924/299.md": "keep", // teil-tree
  "2-ot-vol2-job-malachi-1924/598.md": "keep", // peace-offerings
  "3-nt-vol1-matthew-acts-1921/658.md": "remove", // unscrupulous
  "3-nt-vol1-matthew-acts-1921/661.md": "remove", // specially
  "3-nt-vol1-matthew-acts-1921/662.md": "remove", // Herewith
  "3-nt-vol1-matthew-acts-1921/665.md": "remove", // sentences
  "3-nt-vol1-matthew-acts-1921/676.md": "remove", // Psalter
  "4-nt-vol2-romans-revelation-1922/062.md": "keep", // self-complacency
  "4-nt-vol2-romans-revelation-1922/096.md": "keep", // Gospel-truth
  "4-nt-vol2-romans-revelation-1922/167.md": "keep", // God-man
  "4-nt-vol2-romans-revelation-1922/330.md": "keep", // self-evident
  "4-nt-vol2-romans-revelation-1922/404.md": "keep", // proof-passages
};

function hyphenJoinSeparator(mode: HyphenJoinMode): string {
  switch (mode) {
    case "keep":
      return "-";
    case "remove":
      return "";
  }
}

function hasPrintedPageGap(previous: PageFile | null, page: PageFile): boolean {
  return (
    previous?.printedPage != null &&
    page.printedPage != null &&
    page.printedPage > previous.printedPage + 1
  );
}

function joinPages(pages: PageFile[], warnings: Warning[]): JoinResult {
  let combined = "";
  const ranges: PageRange[] = [];
  let previousContentPage: PageFile | null = null;
  for (const page of pages) {
    const piece = page.body;
    if (!piece) {
      // Even an empty page gets a range so footnote attribution still works.
      ranges.push({ page, start: combined.length, end: combined.length });
      continue;
    }
    const src = `${page.volume}/${page.fileName}`;
    if (combined === "") {
      combined = piece;
      ranges.push({ page, start: 0, end: combined.length });
      previousContentPage = page;
      continue;
    }

    const nextStartsHeading = /^#{1,6}\s/.test(piece);
    const printedPageGap = hasPrintedPageGap(previousContentPage, page);
    const boldHyphen =
      !printedPageGap && /\w-\*\*\s*$/.test(combined) && /^\*\*\w/.test(piece);
    const boldEndHyphen =
      !printedPageGap &&
      !boldHyphen &&
      /\w-\*\*\s*$/.test(combined) &&
      /^\w/.test(piece);
    const plainHyphen =
      !printedPageGap &&
      !boldHyphen &&
      !boldEndHyphen &&
      /\w-\s*$/.test(combined);
    const boldSpanContinuation =
      !boldHyphen && /\*\*\s*$/.test(combined) && /^\*\*\w/.test(piece);

    // Word-level joins fire first: hyphenation and bold-span splits across
    // page boundaries are stylistic, not paragraph-structural, so they apply
    // regardless of the paragraph-level signal.
    if ((boldHyphen || boldEndHyphen || plainHyphen) && !nextStartsHeading) {
      const { firstParagraph, rest } = splitFirstParagraph(piece);
      const mode = HYPHEN_JOIN_OVERRIDES[src] ?? "remove";
      const separator = hyphenJoinSeparator(mode);
      const base =
        boldHyphen || boldEndHyphen
          ? combined.replace(/-\*\*\s*$/, separator)
          : combined.replace(/-\s*$/, separator);
      const first =
        boldHyphen || /^\*\*\w/.test(firstParagraph)
          ? firstParagraph.replace(/^\*\*/, "")
          : firstParagraph;
      const prefix = base + first;
      const start = base.length;
      combined = prefix + rest;
      ranges.push({ page, start, end: combined.length });
      if (!HYPHEN_JOIN_OVERRIDES[src]) {
        warnings.push({
          source: src,
          message: `joined hyphenated word across page boundary; review manually`,
        });
      }
      previousContentPage = page;
      continue;
    }

    // Decide paragraph continuation.  Manual override wins outright; otherwise
    // fall back to heuristics that pattern-match against well-known shapes in
    // this commentary (verse number splits, section labels, Summary blocks).
    let continuation: boolean;
    if (printedPageGap) {
      continuation = false;
    } else if (page.startsNewParagraph === true) {
      continuation = false;
    } else if (page.startsNewParagraph === false) {
      continuation = true;
    } else if (nextStartsHeading) {
      continuation = false;
    } else if (boldSpanContinuation) {
      continuation = true;
    } else {
      const trailing = combined.match(/(\S)\s*$/)?.[1] ?? "";
      // `:` is intentionally not sentence-ending — colons usually introduce a
      // quote or a list that continues the same paragraph onto the next page.
      const sentenceEnding = /[.!?")\]}*_]$/.test(trailing);
      // prev ends with a verse reference like "V. 10." → the verse text just
      // spilled to the next page (bold) and the paragraph continues.
      const prevEndsVerse = /[Vv]\.\s*\d+[a-z]?\.?\s*$/.test(combined);
      const nextStartsBold = /^\*\*\w/.test(piece);
      // Section labels that introduce a new paragraph inside chapter prose:
      //   "Label. -- V. N. ..."   /   "Label. -- **V. N. ..."   /
      //   "Label: **V. N. ..."   /   "**Selah.** V. N. ..."
      // The optional `**` before the verse marker accommodates the
      // PDF-faithful style where leading `V. N.` is inside the bold span.
      const nextIsSectionLabel =
        /^[A-Z][^.\n]{2,80}\.\s+--\s+\*{0,2}[Vv]\./.test(piece) ||
        /^[A-Z][^:\n]{2,80}:\s+\*\*[Vv]\./.test(piece) ||
        /^\*\*Selah\.\*\*\s+\*{0,2}[Vv]\./.test(piece);
      const nextIsSummary = /^\*?\*?\s*Summary[.:]/i.test(piece);

      if (prevEndsVerse && nextStartsBold) continuation = true;
      else if (nextIsSummary) continuation = false;
      else if (nextIsSectionLabel) continuation = false;
      else if (!sentenceEnding && trailing !== "") continuation = true;
      else {
        // Genuinely ambiguous: prev ends with a sentence terminator and none
        // of the auto-handlers fired.  Default to a paragraph break, but flag
        // it so a human reviewer can annotate `starts_new_paragraph` on the
        // page.
        continuation = false;
        warnings.push({
          source: src,
          message: `paragraph boundary is ambiguous (defaulting to new paragraph); add starts_new_paragraph to ${page.fileName} after PDF review`,
        });
      }
    }

    if (boldSpanContinuation && continuation) {
      const { firstParagraph, rest } = splitFirstParagraph(piece);
      const first = firstParagraph.replace(/^\*\*/, "");
      const separator = continuedParagraphSeparator(first);
      const prefix = combined.replace(/\*\*\s*$/, "") + separator + first;
      const start = prefix.length - firstParagraph.length;
      combined = prefix + rest;
      ranges.push({ page, start, end: combined.length });
      previousContentPage = page;
      continue;
    }
    if (continuation) {
      const { firstParagraph, rest } = splitFirstParagraph(piece);
      const normalizedFirstParagraph = normalizeContinuedFirstParagraph(
        combined,
        firstParagraph,
      );
      const separator = continuedParagraphSeparator(normalizedFirstParagraph);
      const prefix =
        combined.replace(/\s+$/, "") + separator + normalizedFirstParagraph;
      const start = prefix.length - normalizedFirstParagraph.length;
      combined = prefix + rest;
      ranges.push({ page, start, end: combined.length });
      previousContentPage = page;
      continue;
    }
    const start = combined.length + 2;
    combined += "\n\n" + piece;
    ranges.push({ page, start, end: combined.length });
    previousContentPage = page;
  }
  return { corpus: combined, ranges };
}

function splitFirstParagraph(piece: string): {
  firstParagraph: string;
  rest: string;
} {
  const idx = piece.search(/\n\n/);
  if (idx === -1) return { firstParagraph: piece, rest: "" };
  return { firstParagraph: piece.slice(0, idx), rest: piece.slice(idx) };
}

function hasOpenBoldSpan(text: string): boolean {
  const lastParagraph = text.split(/\n\n/).at(-1) ?? text;
  return (lastParagraph.match(/\*\*/g) ?? []).length % 2 === 1;
}

function normalizeContinuedFirstParagraph(
  previous: string,
  firstParagraph: string,
): string {
  if (hasOpenBoldSpan(previous) && /^\*\*\w/.test(firstParagraph)) {
    return firstParagraph.replace(/^\*\*/, "");
  }
  return firstParagraph;
}

function continuedParagraphSeparator(firstParagraph: string): string {
  return /^[,.;:!?)]/.test(firstParagraph) ? "" : " ";
}

function formatNumberRange(start: number, end: number): string {
  return start === end ? String(start) : `${start}-${end}`;
}

function formatNumberRanges(numbers: number[]): string {
  if (numbers.length === 0) return "";
  const ranges: string[] = [];
  let start = numbers[0];
  let end = numbers[0];
  for (const n of numbers.slice(1)) {
    if (n === end + 1) {
      end = n;
      continue;
    }
    ranges.push(formatNumberRange(start, end));
    start = n;
    end = n;
  }
  ranges.push(formatNumberRange(start, end));
  return ranges.join(", ");
}

function warnPrintedPageGaps(pages: PageFile[], warnings: Warning[]): void {
  let previous: PageFile | null = null;
  for (const page of pages) {
    if (page.printedPage === null) continue;
    if (
      previous?.printedPage !== null &&
      previous?.printedPage !== undefined &&
      page.printedPage > previous.printedPage + 1
    ) {
      warnings.push({
        source: `${page.volume}/${page.fileName}`,
        message: `printed page number gap after ${previous.fileName}: missing printed page(s) ${formatNumberRange(
          previous.printedPage + 1,
          page.printedPage - 1,
        )}`,
      });
    }
    previous = page;
  }
}

function classifyBookHeading(heading: string): Book | null {
  const cleaned = cleanHeading(heading);
  const upper = cleaned.toUpperCase();
  for (const book of [...BOOKS].sort((a, b) => a.ord - b.ord)) {
    if (book.patterns.some((re) => re.test(upper))) {
      return book;
    }
  }
  return null;
}

function classifyBookChildHeading(
  heading: string,
):
  | { kind: "intro" }
  | { kind: "chapter"; number: number }
  | { kind: "psalm"; number: number }
  | { kind: "article" } {
  const cleaned = cleanHeading(heading);
  if (/^INTRODUCTION$/i.test(cleaned)) return { kind: "intro" };
  const chMatch = cleaned.match(/^CHAPTER\s+(\d+)\s*$/i);
  if (chMatch) return { kind: "chapter", number: Number(chMatch[1]) };
  const psMatch = cleaned.match(/^PSALM\s+(\d+)\s*$/i);
  if (psMatch) return { kind: "psalm", number: Number(psMatch[1]) };
  return { kind: "article" };
}

type ChapterSegment = {
  kind: "chapter";
  book: Book;
  number: number;
  heading: string;
  body: string;
  pages: PageFile[];
  footnotes: Footnote[];
};

type BookIntroSegment = {
  kind: "book-intro";
  book: Book;
  heading: string;
  body: string;
  pages: PageFile[];
  footnotes: Footnote[];
};

type ArticleSegment = {
  kind: "article";
  book: Book | null;
  heading: string;
  body: string;
  /** 1-based sequence among articles in the same book (null for front-matter). */
  order: number | null;
  /** Number of the chapter this article follows (null if before any chapter). */
  afterChapter: number | null;
  pages: PageFile[];
  footnotes: Footnote[];
};

type Segment = ChapterSegment | BookIntroSegment | ArticleSegment;

function warnChapterCountMismatches(
  segments: Segment[],
  warnings: Warning[],
): void {
  const chaptersByBook = new Map<string, Set<number>>();
  for (const seg of segments) {
    if (seg.kind !== "chapter") continue;
    const chapters = chaptersByBook.get(seg.book.code) ?? new Set<number>();
    chapters.add(seg.number);
    chaptersByBook.set(seg.book.code, chapters);
  }

  for (const book of BOOKS) {
    const expected = EXPECTED_CHAPTER_COUNTS[book.code];
    if (expected === undefined) {
      warnings.push({
        source: book.name,
        message: `no expected chapter count configured`,
      });
      continue;
    }

    const chapters = chaptersByBook.get(book.code) ?? new Set<number>();
    const missing: number[] = [];
    for (let n = 1; n <= expected; n++) {
      if (!chapters.has(n)) missing.push(n);
    }
    if (missing.length > 0) {
      warnings.push({
        source: book.name,
        message: `missing chapter(s) ${formatNumberRanges(missing)} (found ${
          expected - missing.length
        }/${expected})`,
      });
    }

    const unexpected = [...chapters]
      .filter((n) => n < 1 || n > expected)
      .sort((a, b) => a - b);
    if (unexpected.length > 0) {
      warnings.push({
        source: book.name,
        message: `unexpected chapter(s) ${formatNumberRanges(unexpected)} (expected 1-${expected})`,
      });
    }
  }
}

type HeadingBlock = {
  level: 1 | 2;
  heading: string;
  body: string;
  start: number;
  end: number;
  /**
   * Key of a source-style footnote ref attached to the heading line itself,
   * e.g. `THE SECOND BOOK OF THE KINGS. 1)`. The trailing `N)` is stripped
   * from `heading`. Only populated for level-1 (book title) headings; chapter
   * and section headings don't carry footnote refs in this corpus.
   */
  headingFootnoteKey?: string;
};

/**
 * Detects a trailing source-style footnote ref on a heading, e.g.
 *   "THE SECOND BOOK OF THE KINGS. 1)"  -> { cleaned: "THE …KINGS.", key: "1" }
 *   "THE SECOND BOOK OF THE CHRONICLES.1)" -> ditto (no space before N)
 * Returns the original heading and a null key when there's no trailing ref.
 */
function extractHeadingFootnoteRef(heading: string): {
  cleaned: string;
  key: string | null;
} {
  const m = heading.match(/^(.+?\.)\s*(\d+)\)\s*$/);
  if (!m) return { cleaned: heading, key: null };
  return { cleaned: m[1], key: m[2] };
}

function splitHeadingBlocks(joined: string): HeadingBlock[] {
  // Walk character-by-character via line scanning while tracking byte offsets
  // so each heading block knows its character range in the joined corpus.
  const blocks: HeadingBlock[] = [];
  let pos = 0;
  let current: {
    level: 1 | 2;
    heading: string;
    headingFootnoteKey?: string;
    bodyStart: number;
    lines: string[];
  } | null = null;
  const lines = joined.split("\n");
  const finalize = (block: typeof current, end: number): HeadingBlock => ({
    level: block!.level,
    heading: block!.heading,
    body: block!.lines.join("\n").trim(),
    start: block!.bodyStart,
    end,
    ...(block!.headingFootnoteKey
      ? { headingFootnoteKey: block!.headingFootnoteKey }
      : {}),
  });
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineStart = pos;
    const lineLen = line.length + 1; // +1 for the newline split removed
    pos += lineLen;
    const m = /^(#{1,2}) (.+?)\s*$/.exec(line);
    if (m) {
      if (current) blocks.push(finalize(current, lineStart));
      const level = m[1].length as 1 | 2;
      const rawHeading = m[2].trim();
      const ref =
        level === 1
          ? extractHeadingFootnoteRef(rawHeading)
          : { cleaned: rawHeading, key: null };
      current = {
        level,
        heading: ref.cleaned,
        ...(ref.key ? { headingFootnoteKey: ref.key } : {}),
        bodyStart: pos,
        lines: [],
      };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) blocks.push(finalize(current, pos));
  return blocks;
}

function pagesOverlapping(
  ranges: PageRange[],
  start: number,
  end: number,
): PageFile[] {
  // A page contributes if any portion of its corpus range overlaps the segment.
  const pages: PageFile[] = [];
  for (const r of ranges) {
    if (r.end <= start) continue;
    if (r.start >= end) continue;
    pages.push(r.page);
  }
  return pages;
}

// Source-style refs sit directly after sentence-ending punctuation, a closing
// emphasis marker, or a letter, with no intervening whitespace — e.g.
// `text.16)` or `**bold.**56)`. The lookbehind excludes whitespace, digits,
// and hyphens, since hyphens would otherwise let chapter/verse spans like
// `(... 3--16)` match as refs.
const SOURCE_REF_STRICT = /(?<=[.,;:!?"'*_)\]a-zA-Z])(\d+)\)/g;
// Looser pattern for refs preceded by a space after closing quote/punctuation,
// e.g. `text." 25)`. Used only with a key-set guard to avoid false positives.
const SOURCE_REF_LOOSE = /(["'.,;:!?\])])(\s+)(\d+)\)/g;

type FootnoteCollection = {
  used: Footnote[];
  /** Reference keys present in body that no def matched. */
  undefinedRefs: string[];
};

function collectReferencedFootnotes(
  body: string,
  candidates: Footnote[],
): FootnoteCollection {
  const knownKeys = new Set(candidates.map((c) => c.key));
  // For determining which defs survive: trust the key set. Any `N)` that
  // matches a known def keys is a ref; everything else is left as-is.
  const usedKeys = new Set<string>();
  for (const m of body.matchAll(SOURCE_REF_STRICT)) {
    if (knownKeys.has(m[1])) usedKeys.add(m[1]);
  }
  // The loose pattern (post-punct + space + N)) is only checked against known
  // keys, so cross-references like `Is. 9, 6 (5)` can't slip in.
  for (const m of body.matchAll(SOURCE_REF_LOOSE)) {
    if (knownKeys.has(m[3])) usedKeys.add(m[3]);
  }

  // For undefined-ref warnings, scan again and pick up `N)` patterns with no
  // matching def. Filter out numeric continuations like `$19.20)` (decimal)
  // and `22,273)` (thousands separator) where the lookbehind char is acting
  // as a number separator rather than sentence-ending punctuation.
  const undefinedRefs = new Set<string>();
  for (const m of body.matchAll(SOURCE_REF_STRICT)) {
    if (knownKeys.has(m[1])) continue;
    const at = m.index!;
    const prev = at >= 1 ? body[at - 1] : "";
    const prev2 = at >= 2 ? body[at - 2] : "";
    if ((prev === "." || prev === ",") && /\d/.test(prev2)) continue;
    undefinedRefs.add(m[1]);
  }

  // Preserve the order definitions were found on the contributing pages.
  const used: Footnote[] = [];
  const seen = new Set<string>();
  for (const fn of candidates) {
    if (seen.has(fn.key)) continue;
    seen.add(fn.key);
    if (!usedKeys.has(fn.key)) continue;
    used.push(fn);
  }
  return { used, undefinedRefs: [...undefinedRefs] };
}

/**
 * Rewrites the source-style `N)` refs in `body` to markdown `[^N]` form, for
 * footnotes that survive segment assembly. Refs whose key isn't in `keys` are
 * left alone — those `N)` patterns weren't footnote refs to begin with.
 */
function rewriteFootnoteRefs(body: string, keys: Set<string>): string {
  const out = body.replace(SOURCE_REF_STRICT, (whole, key) =>
    keys.has(key) ? `[^${key}]` : whole,
  );
  return out.replace(SOURCE_REF_LOOSE, (whole, punct, _ws, key) =>
    keys.has(key) ? `${punct}[^${key}]` : whole,
  );
}

type BuildResult = {
  segments: Segment[];
  /**
   * `${source}#${key}` tuples for footnote defs that were consumed by
   * heading-attached synthesis. These should be exempt from orphan-def
   * warnings since their text is rendered as intro prose rather than as a
   * formal markdown footnote.
   */
  consumedHeadingDefs: Set<string>;
};

function buildSegments(join: JoinResult, warnings: Warning[]): BuildResult {
  const raw = splitHeadingBlocks(join.corpus);
  const segments: Segment[] = [];
  const consumedHeadingDefs = new Set<string>();
  let currentBook: Book | null = null;
  let lastChapterByBook = new Map<number, number>();
  let articleCountByBook = new Map<number, number>();

  const attachPages = (block: HeadingBlock): PageFile[] => {
    return pagesOverlapping(join.ranges, block.start, block.end);
  };

  const attachFootnotes = (
    segmentDescription: string,
    block: HeadingBlock,
    pages = attachPages(block),
  ): Footnote[] => {
    const candidates: Footnote[] = [];
    for (const page of pages) candidates.push(...page.footnotes);
    const { used, undefinedRefs } = collectReferencedFootnotes(
      block.body,
      candidates,
    );
    for (const key of undefinedRefs) {
      warnings.push({
        source: segmentDescription,
        message: `footnote reference ${key}) has no matching definition on contributing pages`,
      });
    }
    return used;
  };

  /**
   * Searches contributing pages for a footnote def with `key`. Used when a
   * book-title heading carries an attached footnote ref but the book has no
   * intro body — we promote the def text to a synthesized intro paragraph.
   */
  const findHeadingDef = (
    block: HeadingBlock,
    key: string,
  ): Footnote | null => {
    for (const page of attachPages(block)) {
      for (const fn of page.footnotes) if (fn.key === key) return fn;
    }
    return null;
  };

  const emitIntro = (
    book: Book,
    block: HeadingBlock,
    body = block.body,
  ): void => {
    const trimmed = body.trim();
    if (trimmed !== "") {
      const pages = attachPages(block);
      segments.push({
        kind: "book-intro",
        book,
        heading: block.heading,
        body,
        pages,
        footnotes: attachFootnotes(`${book.name} intro`, block, pages),
      });
      return;
    }
    // Body is empty. If the book-title heading has an attached footnote ref
    // (e.g. `THE SECOND BOOK OF THE KINGS. 1)`), promote the def text to an
    // intro paragraph. The def is then exempt from orphan-def warnings.
    if (!block.headingFootnoteKey) return;
    const def = findHeadingDef(block, block.headingFootnoteKey);
    if (!def) {
      warnings.push({
        source: `${book.name} intro`,
        message: `book-title footnote ref ${block.headingFootnoteKey}) has no matching def`,
      });
      return;
    }
    consumedHeadingDefs.add(`${def.source}#${def.key}`);
    segments.push({
      kind: "book-intro",
      book,
      heading: block.heading,
      body: def.text,
      pages: attachPages(block),
      footnotes: [],
    });
  };

  const emitChapter = (
    book: Book,
    number: number,
    block: HeadingBlock,
  ): void => {
    const prev = lastChapterByBook.get(book.ord);
    if (prev != null && number !== prev + 1) {
      warnings.push({
        source: `${book.name} chapter ${number}`,
        message: `non-sequential chapter (previous was ${prev})`,
      });
    }
    lastChapterByBook.set(book.ord, number);
    const pages = attachPages(block);
    segments.push({
      kind: "chapter",
      book,
      number,
      heading: block.heading,
      body: block.body,
      pages,
      footnotes: attachFootnotes(
        `${book.name} chapter ${number}`,
        block,
        pages,
      ),
    });
  };

  const emitArticle = (block: HeadingBlock): void => {
    let order: number | null = null;
    let afterChapter: number | null = null;
    if (currentBook) {
      order = (articleCountByBook.get(currentBook.ord) ?? 0) + 1;
      articleCountByBook.set(currentBook.ord, order);
      afterChapter = lastChapterByBook.get(currentBook.ord) ?? null;
    }
    const pages = attachPages(block);
    const articleDescription = currentBook
      ? `${currentBook.name} article "${cleanHeading(block.heading)}"`
      : `article "${cleanHeading(block.heading)}"`;
    segments.push({
      kind: "article",
      book: currentBook,
      heading: block.heading,
      body: block.body,
      order,
      afterChapter,
      pages,
      footnotes: attachFootnotes(articleDescription, block, pages),
    });
  };

  for (let i = 0; i < raw.length; i++) {
    const block = raw[i];
    if (block.level === 1) {
      const book = classifyBookHeading(block.heading);
      if (book) {
        currentBook = book;
        if (isSingleChapterBook(book)) {
          const split = splitSingleChapterBookBody(block);
          if (split) {
            emitIntro(book, split.intro);
            emitChapter(book, 1, split.chapter);
            for (const article of split.trailingArticles) emitArticle(article);
            continue;
          }
        }
        emitIntro(book, block);
        continue;
      }
    }

    const classification = classifyBookChildHeading(block.heading);
    switch (classification.kind) {
      case "intro": {
        if (currentBook) {
          if (isSingleChapterBook(currentBook)) {
            const split = splitSingleChapterBookBody(block);
            if (split) {
              emitIntro(currentBook, split.intro);
              emitChapter(currentBook, 1, split.chapter);
              for (const article of split.trailingArticles)
                emitArticle(article);
              break;
            }
          }
          emitIntro(currentBook, block);
        } else {
          emitArticle(block);
        }
        break;
      }
      case "chapter": {
        if (!currentBook) {
          warnings.push({
            source: `heading: ${block.heading}`,
            message: `chapter heading with no active book; skipping`,
          });
          continue;
        }
        emitChapter(currentBook, classification.number, block);
        break;
      }
      case "psalm": {
        if (!currentBook || currentBook.code !== "PSA") {
          warnings.push({
            source: `heading: ${block.heading}`,
            message: `psalm heading outside Psalms (current book: ${currentBook?.name ?? "none"})`,
          });
          continue;
        }
        emitChapter(currentBook, classification.number, block);
        break;
      }
      case "article": {
        emitArticle(block);
        break;
      }
    }
  }

  return { segments, consumedHeadingDefs };
}

function isSingleChapterBook(book: Book): boolean {
  return (
    book.code === "OBA" ||
    book.code === "PHM" ||
    book.code === "2JN" ||
    book.code === "3JN" ||
    book.code === "JUD"
  );
}

type SingleChapterSplit = {
  intro: HeadingBlock;
  chapter: HeadingBlock;
  trailingArticles: HeadingBlock[];
};

function splitSingleChapterBookBody(
  block: HeadingBlock,
): SingleChapterSplit | null {
  const marker = findSingleChapterStart(block.body);
  if (marker === -1) return null;
  const introBody = block.body.slice(0, marker).trim();
  const chapterAndAfter = splitTrailingSingleChapterArticles(
    block.body.slice(marker),
    block.start + marker,
    block.end,
  );
  const chapterBody = chapterAndAfter.chapterBody.trim();
  if (chapterBody === "") return null;
  return {
    intro: {
      level: block.level,
      heading: block.heading,
      body: introBody,
      start: block.start,
      end: block.start + marker,
      ...(block.headingFootnoteKey
        ? { headingFootnoteKey: block.headingFootnoteKey }
        : {}),
    },
    chapter: {
      level: block.level,
      heading: "CHAPTER 1.",
      body: chapterBody,
      start: block.start + marker,
      end: chapterAndAfter.chapterEnd,
    },
    trailingArticles: chapterAndAfter.articles,
  };
}

function findSingleChapterStart(body: string): number {
  const patterns = [
    /^## (?!INTRODUCTION\b).+$/gim,
    /^### .+$/gim,
    /^[A-Z][^.\n]{2,100}\.\s+--\s+\*{0,2}[Vv]\.\s*\d+/gm,
    /^[A-Z][^:\n]{2,100}:\s+\*\*[Vv]\./gm,
  ];
  let first = -1;
  for (const re of patterns) {
    const m = re.exec(body);
    if (!m) continue;
    if (first === -1 || m.index < first) first = m.index;
  }
  return first;
}

function splitTrailingSingleChapterArticles(
  body: string,
  bodyStart: number,
  bodyEnd: number,
): { chapterBody: string; chapterEnd: number; articles: HeadingBlock[] } {
  const articleStarts: { index: number; heading: string; bodyStart: number }[] =
    [];
  const headingRe = /^### (.+?)\s*$/gm;
  for (const m of body.matchAll(headingRe)) {
    const heading = m[1].trim();
    if (isSingleChapterSectionHeading(heading)) continue;
    articleStarts.push({
      index: m.index,
      heading,
      bodyStart: m.index + m[0].length + 1,
    });
  }
  if (articleStarts.length === 0) {
    return { chapterBody: body, chapterEnd: bodyEnd, articles: [] };
  }

  const firstArticle = articleStarts[0];
  const articles: HeadingBlock[] = [];
  for (let i = 0; i < articleStarts.length; i++) {
    const current = articleStarts[i];
    const next = articleStarts[i + 1];
    const end = next ? bodyStart + next.index : bodyEnd;
    articles.push({
      level: 2,
      heading: current.heading,
      body: body.slice(current.bodyStart, next?.index).trim(),
      start: bodyStart + current.bodyStart,
      end,
    });
  }

  return {
    chapterBody: body.slice(0, firstArticle.index),
    chapterEnd: bodyStart + firstArticle.index,
    articles,
  };
}

function isSingleChapterSectionHeading(heading: string): boolean {
  return (
    /\bVv?\.\s*\d/.test(heading) ||
    isBibleReferenceHeading(cleanHeading(heading))
  );
}

function formatFootnotes(footnotes: Footnote[]): string {
  if (footnotes.length === 0) return "";
  return footnotes.map((fn) => `[^${fn.key}]: ${fn.text}`).join("\n");
}

function bodyWithFootnotes(body: string, footnotes: Footnote[]): string {
  const withInlinedQuotes = inlineCitedQuotes(body, footnotes);
  const keys = new Set(withInlinedQuotes.footnotes.map((fn) => fn.key));
  const rewritten = rewriteFootnoteRefs(withInlinedQuotes.body, keys).trim();
  const fn = formatFootnotes(withInlinedQuotes.footnotes);
  if (!fn) return rewritten + "\n";
  return `${rewritten}\n\n${fn}\n`;
}

const VERSE_MARKER_RE = /\b[Vv]\.\s*(\d+)(?:\s*([a-z]))?\.\s*/g;
const HAS_VERSE_MARKER_RE = /\b[Vv]\.\s*\d+(?:\s*[a-z])?\./;

function superscriptVerseMarkers(text: string): string {
  return text.replace(
    VERSE_MARKER_RE,
    (_match, verse: string, suffix: string | undefined) => {
      return `<sup>${verse}${suffix ?? ""}</sup>`;
    },
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function inlineMarkdownToHtml(text: string): string {
  return escapeHtml(text).replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
}

function bibleParagraph(text: string): string {
  return `<p class="bible">${superscriptVerseMarkers(escapeHtml(text.trim()))}</p>`;
}

const CITED_QUOTE_RE = /"([^"\n]{40,})"\s*(?:(\d+)\)|\(([^()\n]{2,200})\))/g;

type InlinedQuoteFootnotes = {
  body: string;
  footnotes: Footnote[];
};

function citedQuoteBlock(quote: string, citation: string): string {
  return `<blockquote>
<p>${inlineMarkdownToHtml(quote.trim())}</p>
<cite>${inlineMarkdownToHtml(citation.trim())}</cite>
</blockquote>`;
}

function canStartCitedQuoteBlock(
  leading: string,
  quote: string,
  footnoteByKey: Map<string, Footnote>,
): boolean {
  if (leading === "" || /[.!?":](?:\*\*)?$/.test(leading)) return true;
  if (/\)$/.test(leading) && /^[A-Z]/.test(quote.trim())) return true;

  const sourceFootnote = leading.match(/(\d+)\)$/);
  if (sourceFootnote && footnoteByKey.has(sourceFootnote[1])) return true;

  const markdownFootnote = leading.match(/\[\^(\d+)\]$/);
  return !!markdownFootnote && footnoteByKey.has(markdownFootnote[1]);
}

function inlineCitedQuotes(
  body: string,
  footnotes: Footnote[],
): InlinedQuoteFootnotes {
  const footnoteByKey = new Map<string, Footnote>();
  for (const fn of footnotes) {
    if (!footnoteByKey.has(fn.key)) footnoteByKey.set(fn.key, fn);
  }

  const consumedKeys = new Set<string>();
  const blocks = body.split(/(\n{2,})/);
  const transformed = blocks
    .map((block) => {
      if (/^\n{2,}$/.test(block) || block.includes('<p class="bible"')) {
        return block;
      }

      const parts: string[] = [];
      let lastIndex = 0;
      let changed = false;
      let match: RegExpExecArray | null;
      CITED_QUOTE_RE.lastIndex = 0;

      while ((match = CITED_QUOTE_RE.exec(block)) !== null) {
        const leading = block.slice(lastIndex, match.index).trim();
        if (!canStartCitedQuoteBlock(leading, match[1], footnoteByKey))
          continue;

        const key = match[2];
        const inlineCitation = match[3];
        const citation = key ? footnoteByKey.get(key)?.text : inlineCitation;
        if (!citation) continue;

        if (leading) parts.push(leading);
        parts.push(citedQuoteBlock(match[1], citation));
        if (key) consumedKeys.add(key);
        changed = true;
        lastIndex = match.index + match[0].length;
      }

      if (!changed) return block;

      const after = block.slice(lastIndex).trim();
      if (after) parts.push(after);
      return parts.join("\n\n");
    })
    .join("");

  if (consumedKeys.size === 0) return { body: transformed, footnotes };

  const remainingReferenced = new Set(
    collectReferencedFootnotes(transformed, footnotes).used.map((fn) => fn.key),
  );
  return {
    body: transformed,
    footnotes: footnotes.filter(
      (fn) => !consumedKeys.has(fn.key) || remainingReferenced.has(fn.key),
    ),
  };
}

function normalizeOldTestamentBiblePassages(body: string): string {
  return body
    .replace(/\*\*([\s\S]*?)\*\*/g, (match, passage: string) => {
      if (!HAS_VERSE_MARKER_RE.test(passage)) return match;
      return `**${superscriptVerseMarkers(passage)}**`;
    })
    .replace(
      /(\*\*[^*]*?\*\*)\s+\b[Vv]\.\s*(\d+)(?:\s*([a-z]))?\.\s+(\*\*)/g,
      (
        _match,
        before: string,
        verse: string,
        suffix: string | undefined,
        after: string,
      ) => {
        return `${before} <sup>${verse}${suffix ?? ""}</sup>${after}`;
      },
    )
    .replace(
      /\b[Vv]\.\s*(\d+)(?:\s*([a-z]))?\.\s+(\*\*)/g,
      (_match, verse: string, suffix: string | undefined, bold: string) => {
        return `<sup>${verse}${suffix ?? ""}</sup>${bold}`;
      },
    );
}

function splitNewTestamentBiblePassages(block: string): string[] {
  const parts: string[] = [];
  const passageRe =
    /\b([Vv]\.\s*\d+(?:\s*[a-z])?\.)\s+\*\*([\s\S]*?)\*\*|\*\*([Vv]\.\s*\d+(?:\s*[a-z])?\.[\s\S]*?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = passageRe.exec(block)) !== null) {
    const before = block.slice(lastIndex, match.index).trim();
    if (before) parts.push(before);
    parts.push(bibleParagraph(match[1] ? `${match[1]} ${match[2]}` : match[3]));
    lastIndex = match.index + match[0].length;
  }

  const after = block.slice(lastIndex).trim();
  if (after) parts.push(after);

  return parts.length > 0 ? parts : [block];
}

function normalizeNewTestamentBiblePassages(body: string): string {
  return body
    .trim()
    .split(/\n{2,}/)
    .flatMap(splitNewTestamentBiblePassages)
    .join("\n\n");
}

function normalizeBiblePassages(body: string, book: Book): string {
  if (isNewTestament(book.ord)) {
    return normalizeNewTestamentBiblePassages(body);
  }
  return normalizeOldTestamentBiblePassages(body);
}

function warnOrphanFootnoteDefs(
  pages: PageFile[],
  segments: Segment[],
  consumedHeadingDefs: Set<string>,
  warnings: Warning[],
): void {
  // A def is orphan only if no segment ended up emitting it. A def can be
  // attached to overlapping segments (e.g. a page that spans a book intro and
  // chapter 1); it counts as referenced if any of them used it. Heading-
  // attached defs that were promoted to intro prose also count as consumed.
  const used = new Set<string>(consumedHeadingDefs);
  for (const seg of segments) {
    for (const fn of seg.footnotes) used.add(`${fn.source}#${fn.key}`);
  }
  for (const page of pages) {
    for (const fn of page.footnotes) {
      if (!used.has(`${fn.source}#${fn.key}`)) {
        warnings.push({
          source: `page: ${fn.source}`,
          message: `footnote definition ${fn.key}) is defined but never referenced`,
        });
      }
    }
  }
}

/**
 * Verse where a `###` section starts, for chapters where the print stacks
 * several section titles directly under the chapter heading and leaves the
 * reader to see which sub-sections belong to which. Keyed by
 * `<Book> <chapter>`, then by the cleaned heading text. Each listed heading
 * is moved down to just above the first sub-section that starts at or after
 * that verse, so the body and the outline both group the sub-sections
 * under the right section.
 */
const SECTION_START_VERSES: Record<string, Record<string, number>> = {
  // Print: "A Special Precept of Inheritances." (vv. 1-11) and "Joshua
  // Moses' Successor." (vv. 12-23) stacked above the first sub-section.
  "Numbers 27": { "Joshua Moses' Successor": 12 },
};

function sectionHeadingText(line: string): string | null {
  const h3 = /^### (.+?)\s*$/.exec(line);
  if (!h3) return null;
  const heading = cleanHeading(h3[1]);
  return isBibleReferenceHeading(heading) ? null : heading;
}

function inlineHeadingStartVerse(line: string): number | null {
  const match =
    INLINE_DOT_HEADING_RE.exec(line) ?? INLINE_COLON_HEADING_RE.exec(line);
  if (!match) return null;
  // Most sub-sections open with their first verse; some (e.g. Job 3) open
  // with a short introduction and quote the first verse after it.
  const verse =
    /^\*{0,2}[Vv]v?\.\s*(\d+)/.exec(match[2]) ??
    /\*\*[Vv]v?\.\s*(\d+)/.exec(match[2]);
  return verse ? Number(verse[1]) : null;
}

function placeStackedSectionHeadings(
  seg: ChapterSegment,
  warnings: Warning[],
): string {
  const source = `${seg.book.name} ${seg.number}`;
  const lines = seg.body.split("\n");
  const starts = SECTION_START_VERSES[source] ?? {};
  for (const [heading, verse] of Object.entries(starts)) {
    const from = lines.findIndex(
      (line) => sectionHeadingText(line) === heading,
    );
    if (from === -1) {
      warnings.push({
        source,
        message: `SECTION_START_VERSES heading not found: "${heading}"`,
      });
      continue;
    }
    const [headingLine] = lines.splice(from, 1);
    if (lines[from] === "") lines.splice(from, 1);
    // Stop at the next section heading this table does not move, so a
    // wrong verse cannot carry the heading into a later section.
    let to = -1;
    for (let index = from; index < lines.length; index++) {
      const section = sectionHeadingText(lines[index]);
      if (section !== null && !Object.hasOwn(starts, section)) break;
      if ((inlineHeadingStartVerse(lines[index]) ?? -1) >= verse) {
        to = index;
        break;
      }
    }
    if (to === -1) {
      warnings.push({
        source,
        message: `no sub-section at or after v. ${verse} before the next section for "${heading}"`,
      });
      lines.splice(from, 0, headingLine, "");
      continue;
    }
    lines.splice(to, 0, headingLine, "");
  }

  // Flag any other stacked section headings so they get an entry above.
  let previousWasSection = false;
  for (const line of lines) {
    if (line.trim() === "") continue;
    const heading = sectionHeadingText(line);
    if (heading && previousWasSection) {
      warnings.push({
        source,
        message: `section heading "${heading}" directly follows another; add it to SECTION_START_VERSES`,
      });
    }
    previousWasSection = heading !== null;
  }
  return lines.join("\n");
}

function extractSectionOutline(
  seg: ChapterSegment,
  warnings: Warning[],
): SectionOutline[] {
  const sections: SectionOutline[] = [];
  let current: SectionOutline | null = null;
  for (const line of seg.body.split("\n")) {
    const h3 = /^### (.+?)\s*$/.exec(line);
    if (h3) {
      const heading = cleanHeading(h3[1]);
      if (isBibleReferenceHeading(heading)) continue;
      current = splitSectionHeadingReference(heading);
      sections.push(current);
      continue;
    }

    const inlineHeading = extractInlineHeading(line);
    if (!inlineHeading) continue;
    if (!current) {
      warnings.push({
        source: `${seg.book.name} ${seg.number}`,
        message: `sub-section without preceding section heading: "${inlineHeading}"`,
      });
      current = { children: [] };
      sections.push(current);
    }
    current.children = current.children ?? [];
    current.children.push(inlineHeading);
  }
  return sections;
}

function splitSectionHeadingReference(heading: string): SectionOutline {
  // Footnote markers are still in source `text.N)` form here; `[^N]` covers
  // headings that were already converted.
  const footnoteMarker = String.raw`(?:\.?\[\^\d+\]|\.\d+\))?`;
  const bibleReference = new RegExp(
    `\\b(${BIBLE_REFERENCE_PATTERN.source}[\\dabcd]*(?:\\s*(?:[,.;]|--?|-)\\s*[\\dabcd]+)*)${footnoteMarker}$`,
  ).exec(heading);
  const verseReference = new RegExp(
    String.raw`\b(Vv?\.\s*\d[\dabcd]*(?:\s*(?:[,.;]|--?|-)\s*[\dabcd]+)*)${footnoteMarker}$`,
  ).exec(heading);
  const reference = bibleReference?.[1] ?? verseReference?.[1];
  if (!reference) return { title: heading };

  const matchedSuffix = bibleReference?.[0] ?? verseReference?.[0] ?? reference;
  const title = heading.slice(0, -matchedSuffix.length).trim();
  return {
    title,
    reference,
  };
}

function extractInlineHeading(line: string): string | null {
  const dotLabel = INLINE_DOT_HEADING_RE.exec(line);
  if (dotLabel) return cleanHeading(dotLabel[1]);
  const colonLabel = INLINE_COLON_HEADING_RE.exec(line);
  if (colonLabel) return cleanHeading(colonLabel[1]);
  return null;
}

const INLINE_DOT_HEADING_RE =
  /^([A-Z][^\n]{2,150}?\.)\s+--\s+((?:\*{0,2}[Vv]\.\s*\d+|Chap\.\s*\d+|\*{0,2}[A-Z])[\s\S]*)$/;

const INLINE_COLON_HEADING_RE = /^([A-Z][^:\n]{2,100}):\s+(\*\*[Vv]\.[\s\S]*)$/;

function splitInlineHeadings(body: string): string {
  return body
    .split("\n")
    .map((line) => {
      const dotLabel = INLINE_DOT_HEADING_RE.exec(line);
      if (dotLabel) {
        return `#### ${cleanHeading(dotLabel[1])}\n\n${dotLabel[2]}`;
      }

      const colonLabel = INLINE_COLON_HEADING_RE.exec(line);
      if (colonLabel) {
        return `#### ${cleanHeading(colonLabel[1])}:\n\n${colonLabel[2]}`;
      }

      return line;
    })
    .join("\n");
}

function warnMissingNtSectionReferences(
  seg: ChapterSegment,
  warnings: Warning[],
): void {
  if (!isNewTestament(seg.book.ord)) return;
  for (const line of seg.body.split("\n")) {
    if (/^\*?\*?\s*Summary[.:]/i.test(line)) break;
    const h3 = /^### (.+?)\s*$/.exec(line);
    if (!h3) continue;
    const heading = cleanHeading(h3[1]);
    if (containsSectionReference(heading)) continue;
    warnings.push({
      source: `${seg.book.name} ${seg.number}`,
      message: `section heading missing Bible reference: "${heading}"`,
    });
  }
}

function isBibleReferenceHeading(heading: string): boolean {
  return new RegExp(`^${BIBLE_REFERENCE_PATTERN.source}`).test(heading);
}

const BIBLE_REFERENCE_PATTERN =
  /(?:[1-3]\s*)?(?:Gen|Ex|Lev|Num|Deut|Josh|Judg|Ruth|[12]\s*Sam|[12]\s*Kings|[12]\s*Chron|Ezra|Neh|Esth|Job|Ps|Prov|Eccl|Song|Is|Isa|Jer|Lam|Ezek|Dan|Hos|Joel|Amos|Obad|Jonah|Mic|Nah|Hab|Zeph|Hag|Zech|Mal|Matt|Mark|Luke|John|Acts|Rom|[12]\s*Cor|Gal|Eph|Phil|Col|[12]\s*Thess|[12]\s*Tim|Titus|Philem|Heb|Jas|James|[12]\s*Pet|[123]\s*John|Jude|Rev)\.?\s+\d/;

function containsBibleReference(heading: string): boolean {
  return BIBLE_REFERENCE_PATTERN.test(heading);
}

function containsSectionReference(heading: string): boolean {
  return containsBibleReference(heading) || /\bVv?\.\s*\d/.test(heading);
}

function extractSummary(body: string): string | null {
  // Summary paragraphs appear in three flavors across the source:
  //   1. **Summary.** *Italicized prose...*       (Romans, early Matthew)
  //   2. *Summary. Italicized prose...*           (mid Matthew)
  //   3. Summary: *Italicized prose...*           (Mark, late Matthew)
  // In every case the paragraph stands on its own line.  We anchor the match
  // to a paragraph boundary and stop at the first closing `*`.
  const patterns: RegExp[] = [
    /(?:^|\n\n)\*\*\s*Summary[.:]?\s*\*\*\s*\*([\s\S]+?)\*/i,
    /(?:^|\n\n)Summary[.:]\s*\*([\s\S]+?)\*/i,
    /(?:^|\n\n)\*Summary[.:]\s+([\s\S]+?)\*/i,
  ];
  for (const re of patterns) {
    const m = body.match(re);
    if (m) return m[1].replace(/\s+/g, " ").trim();
  }
  return null;
}

function removeSummary(body: string): string {
  const patterns: RegExp[] = [
    /(?:^|\n\n)\*\*\s*Summary[.:]?\s*\*\*\s*\*[\s\S]+?\*/i,
    /(?:^|\n\n)Summary[.:]\s*\*[\s\S]+?\*/i,
    /(?:^|\n\n)\*Summary[.:]\s+[\s\S]+?\*/i,
  ];
  let cleaned = body;
  for (const re of patterns) {
    cleaned = cleaned.replace(re, "");
  }
  return cleaned.trim();
}

function serializeFrontmatter(data: Record<string, unknown>): string {
  const filtered: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value === null) continue;
    filtered[key] = value;
  }
  const yaml = stringifyYaml(filtered, {
    lineWidth: 0,
    blockQuote: "literal",
    defaultStringType: "PLAIN",
    defaultKeyType: "PLAIN",
  });
  return `---\n${yaml}---\n`;
}

function uniquePageNumbers(
  pages: PageFile[],
  key: "pdfPage" | "printedPage",
): number[] {
  const numbers: number[] = [];
  const seen = new Set<number>();
  for (const page of pages) {
    const number = page[key];
    if (number === null || seen.has(number)) continue;
    seen.add(number);
    numbers.push(number);
  }
  return numbers;
}

type PdfSource = {
  filename: string;
  page: number | null;
};

function pdfSources(pages: PageFile[]): PdfSource[] {
  const sources: PdfSource[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    const filename = page.sourcePdf ?? `${page.volume}.pdf`;
    const pdfPage = page.sourcePdfPage ?? page.pdfPage;
    const key = `${filename}:${pdfPage ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    sources.push({ filename, page: pdfPage });
  }
  return sources;
}

function pageFrontmatter(seg: Segment): {
  printed_pages: number[];
  pdf_sources: PdfSource[];
} {
  return {
    printed_pages: uniquePageNumbers(seg.pages, "printedPage"),
    pdf_sources: pdfSources(seg.pages),
  };
}

async function listVolumes(): Promise<string[]> {
  const entries = await readdir(PAGES_DIR, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

async function loadVolumePages(
  volume: string,
  warnings: Warning[],
): Promise<PageFile[]> {
  const dir = join(PAGES_DIR, volume);
  const files = (await readdir(dir)).filter((name) => name.endsWith(".md"));
  const pages: PageFile[] = [];
  for (const file of files) {
    const raw = await readFile(join(dir, file), "utf8");
    pages.push(parsePage(volume, file, raw, warnings));
  }
  pages.sort((a, b) => {
    if (
      a.printedPage != null &&
      b.printedPage != null &&
      a.printedPage !== b.printedPage
    ) {
      return a.printedPage - b.printedPage;
    }
    const aSourcePage = a.sourcePdfPage ?? a.pdfPage;
    const bSourcePage = b.sourcePdfPage ?? b.pdfPage;
    if (aSourcePage != null && bSourcePage != null) {
      return aSourcePage - bSourcePage;
    }
    return a.fileName.localeCompare(b.fileName);
  });
  return pages;
}

async function clearOutput(): Promise<void> {
  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });
}

async function writeSegment(seg: Segment, warnings: Warning[]): Promise<void> {
  if (seg.kind === "book-intro") {
    const folder = join(OUT_DIR, bookFolder(seg.book));
    await mkdir(folder, { recursive: true });
    const title = titleCase(cleanHeading(seg.heading));
    const fm = serializeFrontmatter({
      type: "book-intro",
      title,
      book: seg.book.name,
      bookId: seg.book.ord,
      bookCode: seg.book.code,
      ...pageFrontmatter(seg),
    });
    await writeFile(
      join(folder, "intro.md"),
      fm + bodyWithFootnotes(seg.body, seg.footnotes),
    );
    return;
  }
  if (seg.kind === "chapter") {
    const folder = join(OUT_DIR, bookFolder(seg.book), "chapters");
    await mkdir(folder, { recursive: true });
    seg = { ...seg, body: placeStackedSectionHeadings(seg, warnings) };
    const sections = extractSectionOutline(seg, warnings);
    warnMissingNtSectionReferences(seg, warnings);
    const shouldExtractSummary =
      isNewTestament(seg.book.ord) && !isSingleChapterBook(seg.book);
    const summary = shouldExtractSummary ? extractSummary(seg.body) : null;
    const body = summary ? removeSummary(seg.body) : seg.body;
    if (shouldExtractSummary && summary === null) {
      warnings.push({
        source: `${seg.book.name} ${seg.number}`,
        message: `no summary found at end of New Testament chapter`,
      });
    }
    if (
      isNewTestament(seg.book.ord) &&
      !isSingleChapterBook(seg.book) &&
      sections.length === 0
    ) {
      warnings.push({
        source: `${seg.book.name} ${seg.number}`,
        message: `no section headings found in chapter`,
      });
    }
    const isPsalm = seg.book.code === "PSA";
    const title = `${isPsalm ? "Psalm" : "Chapter"} ${seg.number}`;
    const fm = serializeFrontmatter({
      type: "chapter",
      title,
      book: seg.book.name,
      bookId: seg.book.ord,
      bookCode: seg.book.code,
      chapter: seg.number,
      ...pageFrontmatter(seg),
      sections,
      ...(summary ? { summary } : {}),
    });
    const fileName = `${pad3(seg.number)}.md`;
    await writeFile(
      join(folder, fileName),
      fm +
        bodyWithFootnotes(
          normalizeBiblePassages(splitInlineHeadings(body), seg.book),
          seg.footnotes,
        ),
    );
    return;
  }
  // article
  const title = titleCase(cleanHeading(seg.heading));
  const slug = slugify(title) || "untitled";
  if (!seg.book) {
    await mkdir(PAGES_OUT_DIR, { recursive: true });
    const fm = serializeFrontmatter({
      layout: FRONT_PAGE_LAYOUT,
      title,
      ...pageFrontmatter(seg),
    });
    await writeFile(
      join(PAGES_OUT_DIR, `${slug}.md`),
      fm + bodyWithFootnotes(seg.body, seg.footnotes),
    );
    return;
  }
  const folder = join(OUT_DIR, bookFolder(seg.book), "articles");
  await mkdir(folder, { recursive: true });
  const fm = serializeFrontmatter({
    type: "article",
    title,
    book: seg.book.name,
    bookId: seg.book.ord,
    bookCode: seg.book.code,
    order: seg.order,
    ...(seg.afterChapter !== null ? { afterChapter: seg.afterChapter } : {}),
    ...pageFrontmatter(seg),
  });
  await writeFile(
    join(folder, `${slug}.md`),
    fm + bodyWithFootnotes(seg.body, seg.footnotes),
  );
}

async function main(): Promise<void> {
  const warnings: Warning[] = [];
  await clearOutput();
  const volumes = await listVolumes();
  if (volumes.length === 0) {
    console.error(`No volume directories found under ${PAGES_DIR}`);
    process.exit(1);
  }

  // Volumes are processed independently so the "current book" tracker resets
  // at each volume boundary.  Otherwise front matter at the start of a later
  // volume (FOREWORD, PUBLISHERS' NOTE, etc.) inherits the last book of the
  // previous volume.
  const segments: Segment[] = [];
  const allPages: PageFile[] = [];
  const consumedHeadingDefs = new Set<string>();
  for (const vol of volumes) {
    const pages = await loadVolumePages(vol, warnings);
    allPages.push(...pages);
    warnPrintedPageGaps(pages, warnings);
    const join = joinPages(pages, warnings);
    const result = buildSegments(join, warnings);
    segments.push(...result.segments);
    for (const tag of result.consumedHeadingDefs) consumedHeadingDefs.add(tag);
  }
  warnChapterCountMismatches(segments, warnings);
  warnOrphanFootnoteDefs(allPages, segments, consumedHeadingDefs, warnings);

  // Detect duplicate output paths (e.g. two articles slugifying to the same
  // name) before we write so we can warn rather than silently overwrite.
  const seen = new Map<string, string>();
  for (const seg of segments) {
    let path: string;
    if (seg.kind === "book-intro") {
      path = join(bookFolder(seg.book), "intro.md");
    } else if (seg.kind === "chapter") {
      path = join(bookFolder(seg.book), "chapters", `${pad3(seg.number)}.md`);
    } else {
      const title = titleCase(cleanHeading(seg.heading));
      const slug = slugify(title) || "untitled";
      const folder = seg.book
        ? join(bookFolder(seg.book), "articles")
        : "../pages";
      path = join(folder, `${slug}.md`);
    }
    if (seen.has(path)) {
      warnings.push({
        source: path,
        message: `duplicate output path; second occurrence will overwrite (other: "${seen.get(path)}")`,
      });
    }
    seen.set(path, seg.heading);
  }

  for (const seg of segments) {
    await writeSegment(seg, warnings);
  }

  // Summary report.
  const counts = { intro: 0, chapter: 0, article: 0 };
  for (const seg of segments) {
    if (seg.kind === "book-intro") counts.intro++;
    else if (seg.kind === "chapter") counts.chapter++;
    else counts.article++;
  }
  console.log(`Wrote ${segments.length} segments to ${OUT_DIR}`);
  console.log(`  book intros: ${counts.intro}`);
  console.log(`  chapters:    ${counts.chapter}`);
  console.log(`  articles:    ${counts.article}`);

  if (warnings.length > 0) {
    console.log(`\n${warnings.length} warning(s):`);
    for (const w of warnings) {
      console.warn(`  [${w.source}] ${w.message}`);
    }
  }
}

await main();
