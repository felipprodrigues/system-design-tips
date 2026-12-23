import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { reading } from "@/lib/concepts";
import { atRoute } from "@/test/appTestUtils";
import { headings, type ConceptSlug } from "@/concepts/headings";

const SLUGS = Object.keys(headings) as ConceptSlug[];

/* Not sections: the two titles of the side-by-side cards in the scaling comparison.
   They are h2 elements styled as card titles, so they carry no id and no entry. */
const CARD_TITLES = { "horizontal-vs-vertical-scaling": ["VerticalScale Up", "HorizontalScale Out"] };

const h2s = async (slug: ConceptSlug) => {
  atRoute(`/concepts/${slug}`);
  const { default: Body } = await import(`../../../concepts/${slug}.tsx`);
  const { container, unmount } = render(<Body />);
  const found = [...container.querySelectorAll("h2")];
  unmount();
  return found;
};

describe("concept headings", () => {
  test("every concept in the reading order has an entry, and no other", () => {
    expect([...SLUGS].sort()).toEqual(reading.map(({ concept }) => concept.slug).sort());
  });

  test.each(SLUGS)("%s: ids are kebab-case and unique", (slug) => {
    const ids = headings[slug].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  test.each(SLUGS)("%s: the body's section h2s carry the listed ids, in order", async (slug) => {
    const exempt = (CARD_TITLES as Record<string, string[]>)[slug] ?? [];
    const found = await h2s(slug);
    const sections = found.filter((el) => el.id);
    const unlabelled = found.filter((el) => !el.id).map((el) => el.textContent?.replace(/\s+/g, " ").trim());

    expect(sections.map((el) => el.id)).toEqual(headings[slug].map(({ id }) => id));
    expect(unlabelled).toEqual(exempt);
  });
});
