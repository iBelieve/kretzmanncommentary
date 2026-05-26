import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import z from "astro/zod";

const pdfSource = z.object({
  filename: z.string(),
  page: z.number().nullable(),
});

const bookFields = {
  title: z.string(),
  book: z.string(),
  bookId: z.number(),
  bookCode: z.string(),
  printed_pages: z.array(z.number()).optional(),
  pdf_sources: z.array(pdfSource).optional(),
};

const intros = defineCollection({
  loader: glob({ pattern: "*/intro.md", base: "./src/content/commentary" }),
  schema: z.object(bookFields),
});

const chapters = defineCollection({
  loader: glob({
    pattern: "*/chapters/*.md",
    base: "./src/content/commentary",
  }),
  schema: z.object({
    ...bookFields,
    chapter: z.number(),
    sections: z.any().optional(),
  }),
});

const articles = defineCollection({
  loader: glob({
    pattern: ["*/articles/*.md", "_front/*.md"],
    base: "./src/content/commentary",
  }),
  schema: z.object({
    title: z.string(),
    book: z.string().optional(),
    bookId: z.number().optional(),
    bookCode: z.string().optional(),
    order: z.number().optional(),
    afterChapter: z.number().optional(),
    printed_pages: z.array(z.number()).optional(),
    pdf_sources: z.array(pdfSource).optional(),
  }),
});

export const collections = { intros, chapters, articles };
