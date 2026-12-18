import { getCollection, type CollectionEntry } from "astro:content";

export type IntroEntry = CollectionEntry<"intros">;
export type ChapterEntry = CollectionEntry<"chapters">;
export type ArticleEntry = CollectionEntry<"articles">;

export type BookRecord = {
  bookId: number;
  bookCode: string;
  book: string;
  slug: string;
};

export type ArticleGroup = {
  key: string;
  label: string;
  bookSlug: string;
  articles: ArticleEntry[];
};

export type FrontPage = {
  href: string;
  title: string;
};

export const FRONT_PAGES: FrontPage[] = [
  { href: "/foreword", title: "Foreword" },
  { href: "/publishers-note", title: "Publishers' Note" },
];

export function bookSlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

/**
 * Turns the source's `--` / `---` into en / em dashes, as the Markdown
 * renderer's smart punctuation does for chapter text. Frontmatter strings
 * (such as the outline's section titles and references) skip that renderer.
 */
export function smartDashes(value: string): string {
  return value.replace(/---/g, "\u2014").replace(/--/g, "\u2013");
}

let booksCache: BookRecord[] | null = null;
export async function getBooks(): Promise<BookRecord[]> {
  if (booksCache) return booksCache;
  const intros = await getCollection("intros");
  booksCache = intros
    .map((entry) => ({
      bookId: entry.data.bookId,
      bookCode: entry.data.bookCode,
      book: entry.data.book,
      slug: bookSlug(entry.data.book),
    }))
    .sort((a, b) => a.bookId - b.bookId);
  return booksCache;
}

export async function getBookBySlug(
  slug: string,
): Promise<BookRecord | undefined> {
  const target = slug.toLowerCase();
  return (await getBooks()).find((b) => b.slug === target);
}

export async function getBookIntro(
  slug: string,
): Promise<IntroEntry | undefined> {
  const book = await getBookBySlug(slug);
  if (!book) return undefined;
  const intros = await getCollection("intros");
  return intros.find((e) => e.data.bookCode === book.bookCode);
}

export async function getChapters(slug: string): Promise<ChapterEntry[]> {
  const book = await getBookBySlug(slug);
  if (!book) return [];
  const chapters = await getCollection("chapters");
  return chapters
    .filter((e) => e.data.bookCode === book.bookCode)
    .sort((a, b) => a.data.chapter - b.data.chapter);
}

export async function getChapter(
  slug: string,
  chapter: number,
): Promise<
  { entry: ChapterEntry; prev?: ChapterEntry; next?: ChapterEntry } | undefined
> {
  const chapters = await getChapters(slug);
  const idx = chapters.findIndex((c) => c.data.chapter === chapter);
  if (idx === -1) return undefined;
  return {
    entry: chapters[idx],
    prev: chapters[idx - 1],
    next: chapters[idx + 1],
  };
}

export type AdjacentBookChapter = {
  book: BookRecord;
  chapter: number;
};

/**
 * The chapter a reader lands on when crossing a book boundary: the first
 * chapter of the following book, or the last chapter of the preceding one.
 */
export async function getAdjacentBookChapter(
  slug: string,
  direction: -1 | 1,
): Promise<AdjacentBookChapter | undefined> {
  const books = await getBooks();
  const idx = books.findIndex((b) => b.slug === slug.toLowerCase());
  if (idx === -1) return undefined;
  const neighbor = books[idx + direction];
  if (!neighbor) return undefined;
  const chapters = await getChapters(neighbor.slug);
  const entry = direction === 1 ? chapters[0] : chapters[chapters.length - 1];
  if (!entry) return undefined;
  return { book: neighbor, chapter: entry.data.chapter };
}

export async function getArticles(): Promise<ArticleGroup[]> {
  const articles = await getCollection("articles");
  const books = await getBooks();

  const byBook = new Map<string, ArticleEntry[]>();
  for (const a of articles) {
    const list = byBook.get(a.data.bookCode) ?? [];
    list.push(a);
    byBook.set(a.data.bookCode, list);
  }

  const groups: ArticleGroup[] = [];
  for (const book of books) {
    const list = byBook.get(book.bookCode);
    if (!list) continue;
    list.sort((a, b) => {
      const ao = a.data.order ?? Number.POSITIVE_INFINITY;
      const bo = b.data.order ?? Number.POSITIVE_INFINITY;
      if (ao !== bo) return ao - bo;
      return a.id.localeCompare(b.id);
    });
    groups.push({
      key: book.bookCode,
      label: book.book,
      bookSlug: book.slug,
      articles: list,
    });
  }

  return groups;
}

export function articleSlug(entry: ArticleEntry): string {
  const parts = entry.id.split("/");
  return parts[parts.length - 1];
}

export async function getAllArticleEntries(): Promise<ArticleEntry[]> {
  return await getCollection("articles");
}

export async function getArticle(
  slug: string,
): Promise<ArticleEntry | undefined> {
  const all = await getAllArticleEntries();
  return all.find((e) => articleSlug(e) === slug);
}

export function bookHref(slug: string): string {
  return `/${slug}/intro`;
}

export function chapterHref(slug: string, chapter: number): string {
  return `/${slug}/${chapter}`;
}

export function articleHref(slug: string): string {
  return `/articles/${slug}`;
}
