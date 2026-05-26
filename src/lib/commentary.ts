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
  bookSlug: string | null;
  articles: ArticleEntry[];
};

export function bookSlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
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

export async function getBookBySlug(slug: string): Promise<BookRecord | undefined> {
  const target = slug.toLowerCase();
  return (await getBooks()).find((b) => b.slug === target);
}

export async function getBookIntro(slug: string): Promise<IntroEntry | undefined> {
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
): Promise<{ entry: ChapterEntry; prev?: ChapterEntry; next?: ChapterEntry } | undefined> {
  const chapters = await getChapters(slug);
  const idx = chapters.findIndex((c) => c.data.chapter === chapter);
  if (idx === -1) return undefined;
  return {
    entry: chapters[idx],
    prev: chapters[idx - 1],
    next: chapters[idx + 1],
  };
}

export async function getArticles(): Promise<ArticleGroup[]> {
  const articles = await getCollection("articles");
  const books = await getBooks();

  const front = articles
    .filter((a) => !a.data.bookCode)
    .sort((a, b) => a.id.localeCompare(b.id));

  const byBook = new Map<string, ArticleEntry[]>();
  for (const a of articles) {
    if (!a.data.bookCode) continue;
    const list = byBook.get(a.data.bookCode) ?? [];
    list.push(a);
    byBook.set(a.data.bookCode, list);
  }

  const groups: ArticleGroup[] = [];
  if (front.length > 0) {
    groups.push({ key: "_front", label: "Front matter", bookSlug: null, articles: front });
  }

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

export async function getArticle(slug: string): Promise<ArticleEntry | undefined> {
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
