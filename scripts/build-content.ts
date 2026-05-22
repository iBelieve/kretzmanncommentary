#!/usr/bin/env node
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stringify as stringifyYaml } from "yaml";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const PAGES_DIR = resolve(REPO_ROOT, "scans/pages");
const OUT_DIR = resolve(REPO_ROOT, "src/content/commentary");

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

const BOOKS: Book[] = [
  { ord: 1, code: "GEN", name: "Genesis", patterns: [/\bGENESIS\b/] },
  { ord: 2, code: "EXO", name: "Exodus", patterns: [/\bEXODUS\b/] },
  { ord: 3, code: "LEV", name: "Leviticus", patterns: [/\bLEVITICUS\b/] },
  { ord: 4, code: "NUM", name: "Numbers", patterns: [/\bBOOK OF NUMBERS\b/] },
  { ord: 5, code: "DEU", name: "Deuteronomy", patterns: [/\bDEUTERONOMY\b/] },
  { ord: 6, code: "JOS", name: "Joshua", patterns: [/\bJOSHUA\b/] },
  { ord: 7, code: "JDG", name: "Judges", patterns: [/\bJUDGES\b/] },
  { ord: 8, code: "RUT", name: "Ruth", patterns: [/\bRUTH\b/] },
  { ord: 9, code: "1SA", name: "1 Samuel", patterns: [/\b(?:FIRST|1ST|1)\b.*?\bSAMUEL\b/] },
  { ord: 10, code: "2SA", name: "2 Samuel", patterns: [/\b(?:SECOND|2ND|2)\b.*?\bSAMUEL\b/] },
  { ord: 11, code: "1KI", name: "1 Kings", patterns: [/\b(?:FIRST|1ST|1)\b.*?\bKINGS\b/] },
  { ord: 12, code: "2KI", name: "2 Kings", patterns: [/\b(?:SECOND|2ND|2)\b.*?\bKINGS\b/] },
  { ord: 13, code: "1CH", name: "1 Chronicles", patterns: [/\b(?:FIRST|1ST|1)\b.*?\bCHRONICLES\b/] },
  { ord: 14, code: "2CH", name: "2 Chronicles", patterns: [/\b(?:SECOND|2ND|2)\b.*?\bCHRONICLES\b/] },
  { ord: 15, code: "EZR", name: "Ezra", patterns: [/\bEZRA\b/] },
  { ord: 16, code: "NEH", name: "Nehemiah", patterns: [/\bNEHEMIAH\b/] },
  { ord: 17, code: "EST", name: "Esther", patterns: [/\bESTHER\b/] },
  { ord: 18, code: "JOB", name: "Job", patterns: [/\bBOOK OF JOB\b/] },
  { ord: 19, code: "PSA", name: "Psalms", patterns: [/\bPSALMS?\b/] },
  { ord: 20, code: "PRO", name: "Proverbs", patterns: [/\bPROVERBS\b/] },
  { ord: 21, code: "ECC", name: "Ecclesiastes", patterns: [/\bECCLESIASTES\b/] },
  { ord: 22, code: "SNG", name: "Song of Solomon", patterns: [/\bSONG OF (?:SOLOMON|SONGS)\b/, /\bCANTICLES\b/] },
  { ord: 23, code: "ISA", name: "Isaiah", patterns: [/\bISAIAH\b/] },
  { ord: 24, code: "JER", name: "Jeremiah", patterns: [/\bJEREMIAH\b/] },
  { ord: 25, code: "LAM", name: "Lamentations", patterns: [/\bLAMENTATIONS\b/] },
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
  { ord: 42, code: "LUK", name: "Luke", patterns: [/\bLUKE\b/] },
  // Revelation must be detected before Gospel of John so "REVELATION OF SAINT JOHN" wins.
  { ord: 66, code: "REV", name: "Revelation", patterns: [/\bREVELATION\b/, /\bAPOCALYPSE\b/] },
  // Numbered Johannine epistles must be detected before the unqualified Gospel.
  { ord: 62, code: "1JN", name: "1 John", patterns: [/\b(?:FIRST|1ST|1)\b.*?\bEPISTLE\b.*?\bJOHN\b/] },
  { ord: 63, code: "2JN", name: "2 John", patterns: [/\b(?:SECOND|2ND|2)\b.*?\bEPISTLE\b.*?\bJOHN\b/] },
  { ord: 64, code: "3JN", name: "3 John", patterns: [/\b(?:THIRD|3RD|3)\b.*?\bEPISTLE\b.*?\bJOHN\b/] },
  { ord: 43, code: "JHN", name: "John", patterns: [/\bGOSPEL\b.*?\bJOHN\b/] },
  { ord: 44, code: "ACT", name: "Acts", patterns: [/\bACTS OF THE APOSTLES\b/, /\bBOOK OF ACTS\b/] },
  { ord: 45, code: "ROM", name: "Romans", patterns: [/\bROMANS\b/] },
  { ord: 46, code: "1CO", name: "1 Corinthians", patterns: [/\b(?:FIRST|1ST|1)\b.*?\bCORINTHIANS\b/] },
  { ord: 47, code: "2CO", name: "2 Corinthians", patterns: [/\b(?:SECOND|2ND|2)\b.*?\bCORINTHIANS\b/] },
  { ord: 48, code: "GAL", name: "Galatians", patterns: [/\bGALATIANS\b/] },
  { ord: 49, code: "EPH", name: "Ephesians", patterns: [/\bEPHESIANS\b/] },
  { ord: 50, code: "PHP", name: "Philippians", patterns: [/\bPHILIPPIANS\b/] },
  { ord: 51, code: "COL", name: "Colossians", patterns: [/\bCOLOSSIANS\b/] },
  { ord: 52, code: "1TH", name: "1 Thessalonians", patterns: [/\b(?:FIRST|1ST|1)\b.*?\bTHESSALONIANS\b/] },
  { ord: 53, code: "2TH", name: "2 Thessalonians", patterns: [/\b(?:SECOND|2ND|2)\b.*?\bTHESSALONIANS\b/] },
  { ord: 54, code: "1TI", name: "1 Timothy", patterns: [/\b(?:FIRST|1ST|1)\b.*?\bTIMOTHY\b/] },
  { ord: 55, code: "2TI", name: "2 Timothy", patterns: [/\b(?:SECOND|2ND|2)\b.*?\bTIMOTHY\b/] },
  { ord: 56, code: "TIT", name: "Titus", patterns: [/\bTITUS\b/] },
  { ord: 57, code: "PHM", name: "Philemon", patterns: [/\bPHILEMON\b/] },
  { ord: 58, code: "HEB", name: "Hebrews", patterns: [/\bHEBREWS\b/] },
  { ord: 59, code: "JAS", name: "James", patterns: [/\bEPISTLE\b.*?\bJAMES\b/, /\bBOOK OF JAMES\b/] },
  { ord: 60, code: "1PE", name: "1 Peter", patterns: [/\b(?:FIRST|1ST|1)\b.*?\bPETER\b/] },
  { ord: 61, code: "2PE", name: "2 Peter", patterns: [/\b(?:SECOND|2ND|2)\b.*?\bPETER\b/] },
  { ord: 65, code: "JUD", name: "Jude", patterns: [/\bEPISTLE\b.*?\bJUDE\b/, /\bBOOK OF JUDE\b/] },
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
    "a", "an", "and", "as", "at", "but", "by", "for", "in", "of", "on", "or",
    "the", "to", "from", "with",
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
  return raw.replace(/\.\s*$/, "").trim();
}

type PageFile = {
  volume: string;
  fileName: string;
  pdfPage: number | null;
  printedPage: number | null;
  body: string;
};

function parsePage(volume: string, fileName: string, raw: string): PageFile {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  let pdfPage: number | null = null;
  let printedPage: number | null = null;
  let body = raw;
  if (m) {
    const fm = m[1];
    body = m[2];
    const pdf = fm.match(/pdf_page:\s*(\d+)/);
    const printed = fm.match(/printed_page:\s*(\d+)/);
    pdfPage = pdf ? Number(pdf[1]) : null;
    printedPage = printed ? Number(printed[1]) : null;
  }
  return {
    volume,
    fileName,
    pdfPage,
    printedPage,
    body: body.replace(/\r\n/g, "\n").trim(),
  };
}

type Warning = { source: string; message: string };

function joinPages(pages: PageFile[], warnings: Warning[]): string {
  let combined = "";
  for (const page of pages) {
    const piece = page.body;
    if (!piece) continue;
    const src = `${page.volume}/${page.fileName}`;
    if (combined === "") {
      combined = piece;
      continue;
    }
    const trailing = combined.match(/(\S)\s*$/)?.[1] ?? "";
    const hyphenated = /\w-\s*$/.test(combined);
    const nextStartsHeading = /^#{1,6}\s/.test(piece);
    if (hyphenated && !nextStartsHeading) {
      // Mid-word break across the page boundary.  Splice the next paragraph
      // onto the end of the current one and drop the hyphen.
      const idx = piece.search(/\n\n/);
      const firstParagraph = idx === -1 ? piece : piece.slice(0, idx);
      const rest = idx === -1 ? "" : piece.slice(idx);
      combined = combined.replace(/-\s*$/, "") + firstParagraph + rest;
      warnings.push({
        source: src,
        message: `joined hyphenated word across page boundary (likely missing text); review manually`,
      });
      continue;
    }
    const sentenceEnding = /[.!?":)\]}*_]$/.test(trailing);
    if (!sentenceEnding && !nextStartsHeading && trailing !== "") {
      // Paragraph wraps from one page to the next without a hyphen marker.
      // Merge the trailing paragraph with the leading paragraph of the next
      // page so the prose stays continuous.  This is the normal case for
      // prose books and not noteworthy.
      const idx = piece.search(/\n\n/);
      const firstParagraph = idx === -1 ? piece : piece.slice(0, idx);
      const rest = idx === -1 ? "" : piece.slice(idx);
      combined = combined.replace(/\s+$/, "") + " " + firstParagraph + rest;
      continue;
    }
    combined += "\n\n" + piece;
  }
  return combined;
}

function classifyHeading(
  heading: string,
): { kind: "chapter"; number: number }
  | { kind: "psalm"; number: number }
  | { kind: "book"; book: Book }
  | { kind: "article" } {
  const cleaned = cleanHeading(heading);
  const chMatch = cleaned.match(/^CHAPTER\s+(\d+)\s*$/i);
  if (chMatch) return { kind: "chapter", number: Number(chMatch[1]) };
  const psMatch = cleaned.match(/^PSALM\s+(\d+)\s*$/i);
  if (psMatch) return { kind: "psalm", number: Number(psMatch[1]) };
  const upper = cleaned.toUpperCase();
  for (const book of BOOKS) {
    if (book.patterns.some((re) => re.test(upper))) {
      return { kind: "book", book };
    }
  }
  return { kind: "article" };
}

type ChapterSegment = {
  kind: "chapter";
  book: Book;
  number: number;
  heading: string;
  body: string;
};

type BookIntroSegment = {
  kind: "book-intro";
  book: Book;
  heading: string;
  body: string;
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
};

type Segment = ChapterSegment | BookIntroSegment | ArticleSegment;

function splitH1Sections(joined: string): { heading: string; body: string }[] {
  const lines = joined.split("\n");
  const sections: { heading: string; body: string }[] = [];
  let current: { heading: string; lines: string[] } | null = null;
  for (const line of lines) {
    const m = /^# (.+?)\s*$/.exec(line);
    if (m) {
      if (current) {
        sections.push({ heading: current.heading, body: current.lines.join("\n").trim() });
      }
      current = { heading: m[1].trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) {
    sections.push({ heading: current.heading, body: current.lines.join("\n").trim() });
  }
  return sections;
}

function buildSegments(joined: string, warnings: Warning[]): Segment[] {
  const raw = splitH1Sections(joined);
  const segments: Segment[] = [];
  let currentBook: Book | null = null;
  let lastChapterByBook = new Map<number, number>();
  let articleCountByBook = new Map<number, number>();

  for (const section of raw) {
    const classification = classifyHeading(section.heading);
    switch (classification.kind) {
      case "book": {
        currentBook = classification.book;
        segments.push({
          kind: "book-intro",
          book: classification.book,
          heading: section.heading,
          body: section.body,
        });
        break;
      }
      case "chapter": {
        if (!currentBook) {
          warnings.push({
            source: `heading: ${section.heading}`,
            message: `chapter heading with no active book; skipping`,
          });
          continue;
        }
        const prev = lastChapterByBook.get(currentBook.ord);
        if (prev != null && classification.number !== prev + 1) {
          warnings.push({
            source: `${currentBook.name} chapter ${classification.number}`,
            message: `non-sequential chapter (previous was ${prev})`,
          });
        }
        lastChapterByBook.set(currentBook.ord, classification.number);
        segments.push({
          kind: "chapter",
          book: currentBook,
          number: classification.number,
          heading: section.heading,
          body: section.body,
        });
        break;
      }
      case "psalm": {
        if (!currentBook || currentBook.code !== "PSA") {
          warnings.push({
            source: `heading: ${section.heading}`,
            message: `psalm heading outside Psalms (current book: ${currentBook?.name ?? "none"})`,
          });
          continue;
        }
        lastChapterByBook.set(currentBook.ord, classification.number);
        segments.push({
          kind: "chapter",
          book: currentBook,
          number: classification.number,
          heading: section.heading,
          body: section.body,
        });
        break;
      }
      case "article": {
        let order: number | null = null;
        let afterChapter: number | null = null;
        if (currentBook) {
          order = (articleCountByBook.get(currentBook.ord) ?? 0) + 1;
          articleCountByBook.set(currentBook.ord, order);
          afterChapter = lastChapterByBook.get(currentBook.ord) ?? null;
        }
        segments.push({
          kind: "article",
          book: currentBook,
          heading: section.heading,
          body: section.body,
          order,
          afterChapter,
        });
        break;
      }
    }
  }

  return segments;
}

function extractSectionHeadings(body: string): string[] {
  const headings: string[] = [];
  for (const line of body.split("\n")) {
    const m = /^## (.+?)\s*$/.exec(line);
    if (m) headings.push(cleanHeading(m[1]));
  }
  return headings;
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

async function listVolumes(): Promise<string[]> {
  const entries = await readdir(PAGES_DIR, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

async function loadVolumePages(volume: string): Promise<PageFile[]> {
  const dir = join(PAGES_DIR, volume);
  const files = (await readdir(dir))
    .filter((name) => name.endsWith(".md"))
    .sort();
  const pages: PageFile[] = [];
  for (const file of files) {
    const raw = await readFile(join(dir, file), "utf8");
    pages.push(parsePage(volume, file, raw));
  }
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
    });
    await writeFile(join(folder, "intro.md"), fm + seg.body.trim() + "\n");
    return;
  }
  if (seg.kind === "chapter") {
    const folder = join(OUT_DIR, bookFolder(seg.book), "chapters");
    await mkdir(folder, { recursive: true });
    const sections = extractSectionHeadings(seg.body);
    const summary = isNewTestament(seg.book.ord) ? extractSummary(seg.body) : null;
    if (isNewTestament(seg.book.ord) && summary === null) {
      warnings.push({
        source: `${seg.book.name} ${seg.number}`,
        message: `no summary found at end of New Testament chapter`,
      });
    }
    if (sections.length === 0) {
      warnings.push({
        source: `${seg.book.name} ${seg.number}`,
        message: `no section headings (H2) found in chapter`,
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
      sections,
      ...(summary ? { summary } : {}),
    });
    const fileName = `${pad3(seg.number)}.md`;
    await writeFile(join(folder, fileName), fm + seg.body.trim() + "\n");
    return;
  }
  // article
  const title = titleCase(cleanHeading(seg.heading));
  const slug = slugify(title) || "untitled";
  if (!seg.book) {
    const folder = join(OUT_DIR, "_front");
    await mkdir(folder, { recursive: true });
    const fm = serializeFrontmatter({ type: "article", title });
    await writeFile(join(folder, `${slug}.md`), fm + seg.body.trim() + "\n");
    warnings.push({
      source: `article "${title}"`,
      message: `article appears before any book; placed in _front/`,
    });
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
  });
  await writeFile(join(folder, `${slug}.md`), fm + seg.body.trim() + "\n");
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
  for (const vol of volumes) {
    const pages = await loadVolumePages(vol);
    const joined = joinPages(pages, warnings);
    segments.push(...buildSegments(joined, warnings));
  }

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
      const folder = seg.book ? join(bookFolder(seg.book), "articles") : "_front";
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
