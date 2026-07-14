/**
 * Canonical book list and Bible-reference parser for the search UI.
 *
 * This module is imported by client-side scripts, so it must stay free of
 * server-only imports (`astro:content` etc.). Slugs follow the same rule as
 * `bookSlug()` in commentary.ts; chapter counts mirror EXPECTED_CHAPTER_COUNTS
 * in scripts/build-content.ts.
 */

export type BibleBook = {
  name: string;
  slug: string;
  chapters: number;
  aliases: string[];
};

type BookSpec = [name: string, chapters: number, aliases: string[]];

const BOOK_SPECS: BookSpec[] = [
  ["Genesis", 50, ["gen", "ge", "gn"]],
  ["Exodus", 40, ["exod", "exo", "ex"]],
  ["Leviticus", 27, ["lev", "le", "lv"]],
  ["Numbers", 36, ["num", "nu", "nm", "nb"]],
  ["Deuteronomy", 34, ["deut", "deu", "dt", "de"]],
  ["Joshua", 24, ["josh", "jos", "jsh"]],
  ["Judges", 21, ["judg", "jdg", "jg", "jdgs"]],
  ["Ruth", 4, ["rut", "rth", "ru"]],
  ["1 Samuel", 31, ["1 sam", "1 sa", "1 sm", "1 s"]],
  ["2 Samuel", 24, ["2 sam", "2 sa", "2 sm", "2 s"]],
  ["1 Kings", 22, ["1 kings", "1 kgs", "1 ki", "1 k"]],
  ["2 Kings", 25, ["2 kings", "2 kgs", "2 ki", "2 k"]],
  ["1 Chronicles", 29, ["1 chron", "1 chr", "1 ch"]],
  ["2 Chronicles", 36, ["2 chron", "2 chr", "2 ch"]],
  ["Ezra", 10, ["ezr"]],
  ["Nehemiah", 13, ["neh", "ne"]],
  ["Esther", 10, ["esth", "est", "es"]],
  ["Job", 42, ["jb"]],
  ["Psalms", 150, ["psalm", "pss", "psa", "psm", "ps"]],
  ["Proverbs", 31, ["prov", "pro", "prv", "pr"]],
  ["Ecclesiastes", 12, ["eccles", "eccl", "ecc", "ec", "qoh"]],
  [
    "Song of Solomon",
    8,
    ["song of songs", "canticles", "song", "sos", "sng", "cant", "so"],
  ],
  ["Isaiah", 66, ["isa", "is"]],
  ["Jeremiah", 52, ["jer", "je", "jr"]],
  ["Lamentations", 5, ["lam", "la"]],
  ["Ezekiel", 48, ["ezek", "ezk", "eze"]],
  ["Daniel", 12, ["dan", "da", "dn"]],
  ["Hosea", 14, ["hos", "ho"]],
  ["Joel", 3, ["jol", "jl"]],
  ["Amos", 9, ["amo", "am"]],
  ["Obadiah", 1, ["obad", "oba", "ob"]],
  ["Jonah", 4, ["jon", "jnh"]],
  ["Micah", 7, ["mic", "mc"]],
  ["Nahum", 3, ["nah", "nam", "na"]],
  ["Habakkuk", 3, ["hab", "hb"]],
  ["Zephaniah", 3, ["zeph", "zep", "zp"]],
  ["Haggai", 2, ["hag", "hg"]],
  ["Zechariah", 14, ["zech", "zec", "zc"]],
  ["Malachi", 4, ["mal", "ml"]],
  ["Matthew", 28, ["matt", "mat", "mt"]],
  ["Mark", 16, ["mrk", "mk", "mr"]],
  ["Luke", 24, ["luk", "lk", "lu"]],
  ["John", 21, ["jhn", "joh", "jn"]],
  ["Acts", 28, ["acts of the apostles", "act", "ac"]],
  ["Romans", 16, ["rom", "ro", "rm"]],
  ["1 Corinthians", 16, ["1 cor", "1 co"]],
  ["2 Corinthians", 13, ["2 cor", "2 co"]],
  ["Galatians", 6, ["gal", "ga"]],
  ["Ephesians", 6, ["eph", "ep"]],
  ["Philippians", 4, ["phil", "php", "pp"]],
  ["Colossians", 4, ["col", "co"]],
  ["1 Thessalonians", 5, ["1 thess", "1 thes", "1 th"]],
  ["2 Thessalonians", 3, ["2 thess", "2 thes", "2 th"]],
  ["1 Timothy", 6, ["1 tim", "1 ti", "1 tm"]],
  ["2 Timothy", 4, ["2 tim", "2 ti", "2 tm"]],
  ["Titus", 3, ["tit", "ti"]],
  ["Philemon", 1, ["philem", "phlm", "phm"]],
  ["Hebrews", 13, ["heb", "he"]],
  ["James", 5, ["jas", "jm", "ja"]],
  ["1 Peter", 5, ["1 pet", "1 pe", "1 pt", "1 p"]],
  ["2 Peter", 3, ["2 pet", "2 pe", "2 pt", "2 p"]],
  ["1 John", 5, ["1 jn", "1 jhn", "1 jo", "1 j"]],
  ["2 John", 1, ["2 jn", "2 jhn", "2 jo", "2 j"]],
  ["3 John", 1, ["3 jn", "3 jhn", "3 jo", "3 j"]],
  ["Jude", 1, ["jud", "jd"]],
  ["Revelation", 22, ["revelations", "rev", "re", "apocalypse"]],
];

export const BIBLE_BOOKS: BibleBook[] = BOOK_SPECS.map(
  ([name, chapters, aliases]) => ({
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    chapters,
    aliases,
  }),
);

// Keys are lowercased with periods and spaces removed, so "1 Cor.", "1cor",
// and "1 cor" all resolve identically.
const BOOK_LOOKUP = new Map<string, BibleBook>();
for (const book of BIBLE_BOOKS) {
  for (const key of [book.name, ...book.aliases]) {
    BOOK_LOOKUP.set(key.toLowerCase().replace(/[.\s]/g, ""), book);
  }
}

export type ReferenceMatch =
  | { ok: true; book: BibleBook; href: string; label: string }
  | { ok: false; book: BibleBook; error: string };

const CHAPTER_ONLY = /^(\d{1,3})(?:\s*(?:--|[-–—])\s*\d{1,3})?$/;
const CHAPTER_VERSE =
  /^(\d{1,3})(?:\s*[:,]\s*|\s+)(\d{1,3})[a-c]?(?:\s*(?:--|[-–—])\s*\d{1,3}[a-c]?)?$/;

/**
 * Parses input like "Matthew", "Matt 5", "Matt 5:9", "Matt. 5, 9" (Kretzmann's
 * own notation), or "Matt 5:3-9" (ranges jump to the first verse). Returns
 * null when the input doesn't name a book.
 */
export function parseReference(input: string): ReferenceMatch | null {
  const words = input
    .toLowerCase()
    .replace(/\./g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return null;

  // Longest match first, so "song of solomon 2" resolves the full name
  // before "song" and "1 john 3" wins over a bare "1".
  for (let i = words.length; i >= 1; i--) {
    const book = BOOK_LOOKUP.get(words.slice(0, i).join(""));
    if (!book) continue;
    return parseChapterVerse(book, words.slice(i).join(" "));
  }
  return null;
}

function parseChapterVerse(book: BibleBook, rest: string): ReferenceMatch {
  if (!rest) {
    return {
      ok: true,
      book,
      href: `/${book.slug}/intro`,
      label: `${book.name} — Introduction`,
    };
  }

  let chapter: number;
  let verse: number | undefined;

  const chapterVerse = CHAPTER_VERSE.exec(rest);
  const chapterOnly = chapterVerse ? null : CHAPTER_ONLY.exec(rest);
  if (chapterVerse) {
    chapter = Number(chapterVerse[1]);
    verse = Number(chapterVerse[2]);
  } else if (chapterOnly) {
    chapter = Number(chapterOnly[1]);
  } else {
    return { ok: false, book, error: `Couldn't read that reference.` };
  }

  // "Jude 4" means chapter 1, verse 4 in a single-chapter book.
  if (book.chapters === 1 && verse === undefined && chapter > 1) {
    verse = chapter;
    chapter = 1;
  }

  if (chapter < 1 || chapter > book.chapters) {
    const noun = book.chapters === 1 ? "chapter" : "chapters";
    return {
      ok: false,
      book,
      error: `${book.name} has ${book.chapters} ${noun}.`,
    };
  }

  return {
    ok: true,
    book,
    href: `/${book.slug}/${chapter}${verse !== undefined ? `#v${verse}` : ""}`,
    label:
      verse !== undefined
        ? `${book.name} ${chapter}:${verse}`
        : `${book.name} ${chapter}`,
  };
}
