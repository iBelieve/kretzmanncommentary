/**
 * "A Tabellary Harmony of the Gospel-story" (043_JHN) arrives from the scans
 * as ~90 flat paragraphs of the form `<event title>. <refs>.`, where the refs
 * are parallel passages in Kretzmann's notation, e.g.
 * `Matt. 26, 17--36; Mark 14, 12--26; Luke 22, 7--30; John 13, 1--30.`
 *
 * This Sätteri mdast plugin rebuilds that article as a proper harmony: a
 * table with one row per event and one column per gospel, each reference
 * linked to its chapter page (`/matthew/26#v17`). The generated Markdown
 * stays untouched; everything happens at compile time.
 */

const TARGET_FILE = /\/a-tabellary-harmony-of-the-gospel-story\.md$/;

const GOSPELS = [
  { token: "Matt.", name: "Matthew", slug: "matthew" },
  { token: "Mark", name: "Mark", slug: "mark" },
  { token: "Luke", name: "Luke", slug: "luke" },
  { token: "John", name: "John", slug: "john" },
];

const BOOK_TOKEN = /(Matt\.|Mark|Luke|John)\s+(?=\d)/g;
// A candidate refs tail must contain nothing but book tokens, numbers with
// optional split-verse letters (56b), "to", and punctuation. Smart
// punctuation runs before this plugin, so `--` arrives as an en dash.
const REFS_ONLY = /^(?:Matt\.|Mark|Luke|John|to|\d+[ab]?|[,;.\s\-–—])+$/;
// An OCR quirk merges two entries into one paragraph ("Jesus at the Feast of
// Tabernacles. John 7, The woman taken in adultery. John 7, 53 to 8, 11.").
// This catches a refs-only chunk buried mid-title so the entry can be split.
const EMBEDDED_ENTRY =
  /^(.*?)\.\s+((?:Matt\.|Mark|Luke|John)[\s\d,;.ab\-–—]*?)[,.]?\s+(?=[A-Z])(.+)$/;

export default function satteriGospelHarmony() {
  return {
    name: "gospel-harmony",
    paragraph(node, ctx) {
      if (!ctx.fileURL || !TARGET_FILE.test(ctx.fileURL.pathname)) return;
      if (ctx.parent(node)?.type !== "root") return;

      const state = (ctx.data.gospelHarmony ??= {
        rows: [],
        paragraphs: [],
        footnoteRef: null,
      });
      const rows = parseEntry(ctx.textContent(node));
      if (!rows) {
        ctx.report({
          message: `gospel-harmony: could not parse entry "${ctx.textContent(node).slice(0, 60)}…"`,
          node,
          severity: "warning",
        });
        return;
      }

      const footnoteRef = node.children.find(
        (child) => child.type === "footnoteReference",
      );
      if (footnoteRef) {
        state.footnoteRef = {
          type: "footnoteReference",
          identifier: footnoteRef.identifier,
          label: footnoteRef.label,
        };
      }
      state.rows.push(...rows);
      state.paragraphs.push(node);
    },
    // The footnote definition is the article's last block, so by the time it
    // is visited every entry has been collected and the table can be emitted.
    footnoteDefinition(node, ctx) {
      const state = ctx.data.gospelHarmony;
      if (!state || state.rows.length === 0) return;
      ctx.insertBefore(node, [
        { raw: '<div class="gospel-harmony">', mdxExpressions: false },
        buildTable(state),
        { raw: "</div>", mdxExpressions: false },
      ]);
      for (const paragraph of state.paragraphs) ctx.removeNode(paragraph);
      state.rows = [];
      state.paragraphs = [];
    },
  };
}

/**
 * Splits `<title>. <refs>.` at the first position where the remainder of the
 * paragraph parses as references only, so titles that mention a gospel by
 * name ("John the Baptist's last message. Matt. 11, 2--19") stay intact.
 * Returns one row per entry, or null when no refs tail is found.
 */
function parseEntry(text) {
  const entry = text.replace(/\s+/g, " ").trim();
  for (const match of entry.matchAll(BOOK_TOKEN)) {
    const tail = entry.slice(match.index);
    if (!REFS_ONLY.test(tail)) continue;
    const title = entry
      .slice(0, match.index)
      .trim()
      .replace(/[.,;]+$/, "");
    const refs = parseRefs(tail);
    if (!refs) continue;

    const embedded = EMBEDDED_ENTRY.exec(title);
    if (embedded && REFS_ONLY.test(embedded[2])) {
      const firstRefs = parseRefs(embedded[2]);
      if (firstRefs) {
        return [
          { title: embedded[1], refs: firstRefs },
          { title: embedded[3], refs },
        ];
      }
    }
    return [{ title, refs }];
  }
  return null;
}

/**
 * Parses a refs tail into per-gospel reference lists, e.g.
 * `Matt. 4, 23--25; 8, 1--4; Mark 1, 35--45.` →
 * `{ matthew: ["4, 23--25", "8, 1--4"], mark: ["1, 35--45"] }`.
 * A book token claims everything up to the next token; repeated books
 * ("Matt. 19, 1. 2; Matt. 8, 19--22") accumulate.
 */
function parseRefs(refs) {
  const trimmed = refs.trim().replace(/[.,;\s]+$/, "");
  const matches = [...trimmed.matchAll(BOOK_TOKEN)];
  if (matches.length === 0) return null;
  const bySlug = {};
  for (const [i, match] of matches.entries()) {
    const { slug } = GOSPELS.find((gospel) => gospel.token === match[1]);
    const segment = trimmed.slice(
      match.index + match[0].length,
      matches[i + 1]?.index ?? trimmed.length,
    );
    for (const piece of segment.split(";")) {
      const ref = piece.trim().replace(/[.,;\s]+$/, "");
      if (ref) (bySlug[slug] ??= []).push(ref);
    }
  }
  return bySlug;
}

function buildTable(state) {
  const headerRow = tableRow([
    cell([text("Event")]),
    ...GOSPELS.map((gospel) => cell([text(gospel.name)])),
  ]);

  const bodyRows = state.rows.map((row, index) => {
    const isLast = index === state.rows.length - 1;
    return tableRow([
      cell([text(row.title)]),
      ...GOSPELS.map((gospel) => {
        const children = (row.refs[gospel.slug] ?? []).flatMap((ref, i) => [
          ...(i > 0 ? [text("; ")] : []),
          refLink(gospel.slug, ref),
        ]);
        if (isLast && gospel.slug === "john" && state.footnoteRef) {
          children.push(state.footnoteRef);
        }
        return cell(children);
      }),
    ]);
  });

  return {
    type: "table",
    align: [null, null, null, null, null],
    children: [headerRow, ...bodyRows],
  };
}

/**
 * Links a single reference to its chapter page. The link target is the first
 * chapter/verse of the range (`26, 57--27, 10` → `/matthew/26#v57`); split
 * verses (`56b`) drop the letter since chapter pages prefer the bare `#v56`.
 * The label keeps Kretzmann's notation, with `--` set as an en dash.
 */
function refLink(slug, ref) {
  const label = text(ref.replace(/\s*(?:--|–|—)\s*/g, "–"));
  const parsed = /^(\d+)(?:,\s*(\d+))?/.exec(ref);
  if (!parsed) return label;
  const [, chapter, verse] = parsed;
  return {
    type: "link",
    url: `/${slug}/${chapter}${verse ? `#v${verse}` : ""}`,
    children: [label],
  };
}

const text = (value) => ({ type: "text", value });
const cell = (children) => ({ type: "tableCell", children });
const tableRow = (children) => ({ type: "tableRow", children });
