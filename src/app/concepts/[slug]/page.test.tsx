import { readFileSync } from "node:fs";
import { join } from "node:path";
import { headings } from "@/concepts/headings";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { reading } from "@/lib/concepts";
import { SITE_NAME } from "@/lib/seo";
import { atRoute } from "@/test/appTestUtils";
import ConceptPage, { dynamicParams, generateMetadata, generateStaticParams } from "./page";

const props = (slug: string) => ({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) });
const first = reading[0].concept;
const last = reading.at(-1)!.concept;

async function renderConcept(slug: string) {
  atRoute(`/concepts/${slug}`);
  render(await ConceptPage(props(slug)));
}

describe("static generation", () => {
  test("every concept in the reading order gets a page, once", () => {
    const slugs = generateStaticParams().map(({ slug }) => slug);
    expect(slugs).toEqual(expect.arrayContaining(reading.map(({ concept }) => concept.slug)));
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toHaveLength(reading.length);
  });

  test("an unlisted slug 404s instead of reaching the import", () => {
    expect(dynamicParams).toBe(false);
  });
});

describe("metadata", () => {
  test("each concept is titled and canonical to its own path", async () => {
    const meta = await generateMetadata(props(last.slug));
    expect(meta.title).toBe(last.title);
    expect(meta.description).toBe(last.description);
    expect(meta.alternates?.canonical).toBe(`/concepts/${last.slug}`);
    expect(meta.openGraph).toMatchObject({ type: "article", title: `${last.title} · ${SITE_NAME}` });
  });

  test("an unknown slug is an error, not empty metadata", async () => {
    await expect(generateMetadata(props("not-a-concept"))).rejects.toThrow("Unknown concept slug: not-a-concept");
  });
});

describe("page", () => {
  test("the chrome wraps the body: breadcrumb, heading, rail and footer nav", async () => {
    const middle = reading[Math.floor(reading.length / 2)];
    await renderConcept(middle.concept.slug);
    expect(screen.getByRole("link", { name: middle.group.title })).toBeDefined();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(middle.concept.title);
    expect(screen.getByRole("complementary", { name: "Related reading" })).toBeDefined();
    expect(screen.getByRole("link", { name: /Previous/ })).toBeDefined();
    expect(screen.getByRole("link", { name: /Next/ })).toBeDefined();
  });

  test("the first concept has no previous page and carries its label in the footer", async () => {
    await renderConcept(first.slug);
    expect((screen.getByRole("button", { name: /Previous/ }) as HTMLButtonElement).disabled).toBe(true);
    if (first.label) expect(screen.getAllByText(first.label).length).toBeGreaterThan(0);
  });

  test("the last concept has no next page", async () => {
    await renderConcept(last.slug);
    expect(screen.queryByRole("link", { name: /Next/ })).toBeNull();
  });

  test("prev and next follow the reading order across group boundaries", async () => {
    const boundary = reading.findIndex((entry, i) => i > 0 && entry.group !== reading[i - 1].group);
    await renderConcept(reading[boundary].concept.slug);
    expect(screen.getByRole("link", { name: /Previous/ }).getAttribute("href")).toBe(
      `/concepts/${reading[boundary - 1].concept.slug}`,
    );
  });

  test("an unknown slug rejects rather than rendering an empty page", async () => {
    await expect(ConceptPage(props("not-a-concept"))).rejects.toThrow();
  });
});

describe("documentation layout", () => {
  const css = readFileSync(join(process.cwd(), "src/components/Concept/Concept.module.css"), "utf8");

  test.each(Object.keys(headings))("%s renders Toc links equal to its headings", async (slug) => {
    await renderConcept(slug);
    const expected = headings[slug as keyof typeof headings].filter((h) => (h as { toc?: false }).toc !== false).map((h) => `#${h.id}`);
    const wide = screen.getByRole("navigation", { name: "On this page" });
    expect(within(wide).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(expected);
    const narrow = screen.getByRole("navigation", { name: "On this page, collapsed" });
    expect(within(narrow).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(expected);
  });

  test("narrow Toc precedes the article and Related follows it, exactly one Related reading", async () => {
    await renderConcept(first.slug);
    const narrow = screen.getByRole("navigation", { name: "On this page, collapsed" });
    const h1 = screen.getByRole("heading", { level: 1 });
    const related = screen.getByRole("complementary", { name: "Related reading" });
    expect(narrow.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(h1.compareDocumentPosition(related) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelectorAll('[aria-label="Related reading"]')).toHaveLength(1);
  });

  test("the stylesheet never reorders the DOM", () => {
    expect(css).not.toMatch(/\border\s*:/);
    expect(css).not.toMatch(/display:\s*contents/);
  });
});
