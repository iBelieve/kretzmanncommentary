/**
 * Bible text arrives in the generated Markdown as raw HTML blocks:
 * `<p class="bible"><sup>1</sup>…</p>`, with occasional split verses
 * (`<sup>10a</sup>` … `<sup>10b</sup>`).
 *
 * This Sätteri mdast plugin makes each verse number linkable (`id="v9"`) and
 * down-weights Bible text relative to commentary in the Pagefind search
 * index. Inline `<sup>` fragments in commentary paragraphs arrive as separate
 * html nodes without `class="bible"`, so they are left untouched.
 */
export default function satteriBibleVerses() {
  return {
    name: "bible-verses",
    html(node, ctx) {
      if (!node.value.includes('class="bible"')) return;
      // ctx.data is per-document, so verse ids stay unique per page.
      ctx.data.bibleVerseIds ??= new Set();
      ctx.setProperty(
        node,
        "value",
        transform(node.value, ctx.data.bibleVerseIds),
      );
    },
  };
}

function transform(html, usedIds) {
  return html
    .replaceAll(
      '<p class="bible">',
      '<p class="bible" data-pagefind-weight="0.5">',
    )
    .replace(/<sup>(\d+)([a-z]?)<\/sup>/g, (match, num, letter) => {
      // Prefer the bare verse id so `#v10` resolves even when the verse is
      // split across sections as 10a/10b; later fragments keep their suffix.
      const id = usedIds.has(`v${num}`) ? `v${num}${letter}` : `v${num}`;
      if (usedIds.has(id)) return match;
      usedIds.add(id);
      return `<sup id="${id}">${num}${letter}</sup>`;
    });
}
