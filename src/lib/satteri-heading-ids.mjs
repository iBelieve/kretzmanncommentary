import Slugger from "github-slugger";

/**
 * Gives headings the same `id` Astro's built-in heading-ids plugin would,
 * except that footnote references are left out of the slug. Otherwise a
 * heading like "… Mark 16, 9–20.[^57]" gets the rendered footnote number
 * glued onto its anchor (`…-mark-16-9201`).
 *
 * Astro's plugin keeps an `id` that is already set, so this one only needs to
 * run first. It slugs every heading (with its own per-document slugger) so
 * duplicate-slug suffixes stay the same as before.
 */
export default function satteriHeadingIds() {
  return () => {
    const slugger = new Slugger();
    return {
      name: "heading-ids-without-footnotes",
      element: {
        filter: ["h1", "h2", "h3", "h4", "h5", "h6"],
        visit(node, ctx) {
          if (typeof node.properties?.id === "string") {
            slugger.slug(node.properties.id);
            return;
          }
          ctx.setProperty(node, "id", slugger.slug(textWithoutFootnotes(node)));
        },
      },
    };
  };
}

function isFootnoteReference(node) {
  return (
    node.type === "element" &&
    node.tagName === "sup" &&
    node.children?.some(
      (child) =>
        child.type === "element" &&
        child.properties?.dataFootnoteRef !== undefined,
    )
  );
}

function textWithoutFootnotes(node) {
  if (isFootnoteReference(node)) return "";
  if (node.type === "text") return node.value;
  return (node.children ?? []).map(textWithoutFootnotes).join("");
}
