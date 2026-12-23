import { existsSync, readdirSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { groups } from "@/lib/concepts";
import { pages } from "@/lib/content";
import { PRACTICE } from "@/lib/interviewPrep";
import { renderWithStorage } from "@/test/appTestUtils";
import Overview, { INTRO, LEDE } from "./Overview";
import { metadata } from "@/app/(index)/page";

const concepts = groups.flatMap((group) => group.concepts);

function routeExists(href: string) {
  const path = href.split("#")[0].split("?")[0].replace(/^\//, "");
  if (path === "") return existsSync("src/app/(index)/page.tsx");
  const segments = path.split("/");
  const roots = ["src/app", ...readdirSync("src/app").filter((d) => d.startsWith("(")).map((d) => `src/app/${d}`)];
  return roots.some((root) => {
    let dir = root;
    return segments.every((segment) => {
      const next = [segment, ...readdirSync(dir).filter((d) => d.startsWith("["))].find((d) => existsSync(`${dir}/${d}`));
      if (!next) return false;
      dir = `${dir}/${next}`;
      return true;
    });
  });
}

describe("Overview", () => {
  test("eyebrow, h1 and lede", () => {
    render(<Overview />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Learn system design by building a solid foundation.");
    expect(screen.getByText("Your learning workspace")).toBeDefined();
    expect(screen.getByText(INTRO)).toBeDefined();
  });

  test("first visit starts at the first concept, with its category and chapter", () => {
    renderWithStorage(<Overview />);
    const first = groups[0].concepts[0];
    expect(screen.getByText("Start learning", { selector: "p" })).toBeDefined();
    expect(screen.getByRole("heading", { name: first.title })).toBeDefined();
    expect(screen.getByText(/· Chapter 01$/)).toBeDefined();
    for (const link of screen.getAllByRole("link", { name: /^Start learning/ })) {
      expect(link.getAttribute("href")).toBe(`/concepts/${first.slug}`);
    }
  });

  test("returning state continues at the next concept", () => {
    const [first, second] = concepts;
    renderWithStorage(<Overview />, { "sd-completed": [first.slug], "sd-visited": [first.slug] });
    expect(screen.getByText("Continue learning", { selector: "p" })).toBeDefined();
    expect(screen.getByRole("heading", { name: second.title })).toBeDefined();
    for (const link of screen.getAllByRole("link", { name: /^(Continue learning|Resume)/ })) {
      expect(link.getAttribute("href")).toBe(`/concepts/${second.slug}`);
    }
    expect(screen.getByText(`~${second.minutes} min left`)).toBeDefined();
  });

  test("stats are derived from the content", () => {
    render(<Overview />);
    const values = screen.getAllByRole("definition").map((d) => d.textContent);
    expect(values[0]).toBe(String(concepts.length));
    expect(values[1]).toBe(String(pages.length));
    expect(values[2]).toBe(String(Object.keys(PRACTICE).length));
    expect(values[3]).toMatch(/^(\d+h( \d+m)?|\d+m)$/);
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual(["Concepts", "Guides", "Exercises", "Reading time"]);
  });

  test("each stat lists its term before its definition", () => {
    render(<Overview />);
    for (const term of screen.getAllByRole("term")) {
      expect(term.nextElementSibling?.tagName).toBe("DD");
    }
  });

  test("one library card per group, linking to its first concept", () => {
    render(<Overview />);
    const cards = screen.getAllByRole("heading", { level: 3 });
    expect(cards).toHaveLength(groups.length);
    groups.forEach((group, i) => {
      expect(cards[i].querySelector("a")!.getAttribute("href")).toBe(`/concepts/${group.concepts[0].slug}`);
    });
  });

  test("Explore topics jumps to the topics section", () => {
    const { container } = render(<Overview />);
    expect(screen.getByRole("link", { name: "Explore topics" }).getAttribute("href")).toBe("#topics");
    expect(container.querySelector("#topics")).not.toBeNull();
  });

  test("learning path has one step per group, first visit", () => {
    renderWithStorage(<Overview />);
    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(groups.length);
    expect(steps.some((step) => step.textContent?.includes("Done"))).toBe(false);
    expect(steps[0].textContent).toContain("Next");
  });

  test("learning path marks finished groups Done and the next one Next", () => {
    renderWithStorage(<Overview />, { "sd-completed": groups[0].concepts.map((c) => c.slug) });
    const steps = screen.getAllByRole("listitem");
    expect(steps[0].textContent).toContain("Done");
    expect(steps[1].textContent).toContain("Next");
  });

  test("every internal link resolves to a route", () => {
    render(<Overview />);
    for (const link of screen.getAllByRole("link")) {
      const href = link.getAttribute("href")!;
      expect(routeExists(href), href).toBe(true);
    }
  });

  test("metadata matches the approved values", () => {
    expect(metadata.title).toEqual({ absolute: "System Design Bits: learn frontend system design by doing" });
    expect(metadata.description).toBe(LEDE);
    expect(metadata.alternates?.canonical).toBe("/");
  });
});
