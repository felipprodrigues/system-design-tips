import { readFileSync } from "node:fs";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { groups } from "@/lib/concepts";
import { navTree, type NavItem } from "@/lib/navigation";
import { atRoute, renderWithStorage, storedList } from "@/test/appTestUtils";
import SidebarNav from "./SidebarNav";

const concepts = groups.flatMap((group) => group.concepts);
const cls = (el: Element) => el.getAttribute("class") ?? "";
const flat = (items: NavItem[]): NavItem[] => items.flatMap((i) => [i, ...flat(i.children ?? [])]);
const hrefs = [...navTree.flatMap((g) => (g.href ? [g.href] : [])), ...flat(navTree.flatMap((g) => g.items)).flatMap((i) => (i.href ? [i.href] : []))];

describe("SidebarNav", () => {
  test.each(["/", "/frontend", "/case-studies", "/interview-qa", "/interview-qa/closures", "/concepts/cap-theorem", "/concepts/load-balancing", "/about"])(
    "exactly one current link at %s",
    (pathname) => {
      atRoute(pathname);
      const { container } = renderWithStorage(<SidebarNav />);
      expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    },
  );

  test("Overview is the current link on the home page", () => {
    atRoute("/");
    const { container } = renderWithStorage(<SidebarNav />);
    expect(container.querySelector('a[href="/"]')?.getAttribute("aria-current")).toBe("page");
  });

  test("announcement items are never current", () => {
    atRoute("/concepts/backend-around-one-message");
    const { container } = renderWithStorage(<SidebarNav />);
    const whatsNew = [...container.querySelectorAll("details")].find((d) =>
      d.querySelector("summary")?.textContent?.includes("What's new"),
    )!;
    expect(whatsNew.querySelector('[aria-current="page"]')).toBeNull();
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  test("summaries hold no interactive descendants", () => {
    atRoute("/");
    const { container } = renderWithStorage(<SidebarNav />);
    for (const summary of container.querySelectorAll("summary")) {
      expect(summary.querySelector("a, button, [role], [aria-expanded]")).toBeNull();
    }
  });

  test("status suffix and group count are readable", () => {
    atRoute("/");
    const { container } = renderWithStorage(<SidebarNav />, {
      "sd-completed": ["cap-theorem"],
      "sd-visited": ["cap-theorem", "load-balancing"],
    });
    const text = container.textContent;
    expect(text).toContain(", learned");
    expect(text).toContain(", in progress");
    expect(text).toContain(", not started");
    expect(text).toMatch(/, 1 of \d+ learned/);
  });

  test("the suffix follows the label and rows carry no status glyph", () => {
    atRoute("/");
    const { container } = renderWithStorage(<SidebarNav />);
    expect(container.querySelector("[data-status]")).toBeNull();
    const row = container.querySelector('a[data-progress]')!;
    const kids = [...row.children];
    const label = kids.findIndex((el) => cls(el).includes("label"));
    const suffix = kids.findIndex((el) => cls(el).includes("visuallyHidden"));
    expect(label).toBeLessThan(suffix);
  });

  const segments = (container: HTMLElement) =>
    new Map([...container.querySelectorAll("a[data-progress]")].map((a) => [a.getAttribute("href")!, a.getAttribute("data-progress")]));

  test("every concept row is a progress segment, neutral until learned", () => {
    atRoute("/");
    const { container } = renderWithStorage(<SidebarNav />);
    const all = segments(container);
    expect(all.size).toBe(concepts.length);
    expect([...all.values()].every((v) => v === "todo")).toBe(true);
  });

  test("completion is per article and survives out-of-order reading", () => {
    atRoute("/");
    const group = groups.find((g) => g.concepts.length >= 3)!;
    const other = groups.find((g) => g !== group)!;
    const picked = [group.concepts[2].slug, group.concepts[0].slug];
    const { container } = renderWithStorage(<SidebarNav />, { "sd-completed": picked });
    const all = segments(container);
    for (const concept of group.concepts) {
      expect(all.get(`/concepts/${concept.slug}`), concept.slug).toBe(picked.includes(concept.slug) ? "done" : "todo");
    }
    expect(all.get(`/concepts/${other.concepts[0].slug}`)).toBe("todo");
  });

  test("a finished category has every segment done, and visiting alone does not complete", () => {
    atRoute("/");
    const group = groups[0];
    const finished = renderWithStorage(<SidebarNav />, { "sd-completed": group.concepts.map((c) => c.slug) });
    const all = segments(finished.container);
    expect(group.concepts.every((c) => all.get(`/concepts/${c.slug}`) === "done")).toBe(true);
    finished.unmount();
    const visited = renderWithStorage(<SidebarNav />, { "sd-visited": group.concepts.map((c) => c.slug) });
    expect([...segments(visited.container).values()].every((v) => v === "todo")).toBe(true);
  });

  test("progress is not tied to the active route", () => {
    atRoute("/concepts/load-balancing");
    const { container } = renderWithStorage(<SidebarNav />);
    expect(container.querySelector('a[href="/concepts/load-balancing"]')!.getAttribute("data-progress")).toBe("todo");
  });

  test("only concept lists draw progress segments, exercises keep the plain line", () => {
    atRoute("/");
    const { container } = renderWithStorage(<SidebarNav />);
    const exercises = container.querySelector('[data-group="exercises"] a')!;
    expect(exercises.hasAttribute("data-progress")).toBe(false);
    expect(container.querySelector('[data-group="exercises"] ul')!.className).toContain("nested");
  });

  const order = (summary: Element, parts: string[]) => {
    const kids = [...summary.children];
    return parts.map((part) => kids.findIndex((el) => cls(el).includes(part)));
  };
  const sorted = (list: number[]) => list.every((n, i) => n >= 0 && (i === 0 || n > list[i - 1]));

  test("category summary shows no visible count: label then chevron, count only for screen readers", () => {
    atRoute("/");
    const { container } = renderWithStorage(<SidebarNav />);
    const summary = container.querySelector("details > summary:has([class*='visuallyHidden'])")!;
    expect(sorted(order(summary, ["summaryLabel", "chevron"]))).toBe(true);
    expect(summary.querySelector('[class*="tally"]')).toBeNull();
    expect(summary.querySelector('[class*="visuallyHidden"]')!.textContent).toMatch(/^, \d+ of \d+ learned$/);
    expect(summary.querySelector('[class*="chevron"]')!.getAttribute("aria-hidden")).toBe("true");
  });

  test.each([
    ["Frontend System Design", "/frontend"],
    ["About", "/about"],
  ])("%s is a plain link section", (label, href) => {
    atRoute("/concepts/cap-theorem");
    const { container } = renderWithStorage(<SidebarNav />);
    const link = [...container.querySelectorAll("a")].find((a) => a.textContent === label)!;
    expect(link.getAttribute("href")).toBe(href);
    expect(link.closest("details")).toBeNull();
  });

  test("Exercises is a group in Practice, Interview Q&A and Code reviews are links", () => {
    atRoute("/interview-qa/closures");
    const { container } = renderWithStorage(<SidebarNav />, { "sd-nav-collapsed": ["exercises"] });
    const link = container.querySelector('a[href="/interview-qa/closures"]')!;
    expect(link.closest("details")!.open).toBe(true);
    expect(link.closest("details")!.getAttribute("data-group")).toBe("exercises");
    for (const href of ["/interview-qa", "/code-review-assessment/leave-desk"]) {
      expect(container.querySelector(`a[href="${href}"]`)!.closest("details")).toBeNull();
    }
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  test("sections: unlabelled General, then Learn and Practice", () => {
    atRoute("/");
    const { container } = renderWithStorage(<SidebarNav />);
    expect([...container.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(["Learn", "Practice"]);
    const general = container.querySelector("ul")!;
    expect([...general.querySelectorAll(":scope > li > a")].map((a) => a.textContent)).toEqual(["Overview", "The Method", "Case studies", "About"]);
  });

  test("lists nest at most three levels", () => {
    atRoute("/concepts/load-balancing");
    const { container } = renderWithStorage(<SidebarNav />);
    for (const ul of container.querySelectorAll("ul")) {
      let depth = 0;
      for (let el: Element | null = ul; el; el = el.parentElement) if (el.tagName === "UL") depth++;
      expect(depth).toBeLessThanOrEqual(3);
    }
  });

  test.each(["SidebarNav", "Toc", "LinkRow", "../Concept/Concept"])("%s hover and current rules colour text with --sd-text", (name) => {
    const css = readFileSync(`${__dirname}/${name}.module.css`, "utf8");
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, sel]) => /:hover|\[aria-current/.test(sel));
    expect(rules.length).toBeGreaterThan(0);
    for (const [, sel, body] of rules) {
      const color = body.match(/(?:^|[;\s])color:\s*([^;]+);/);
      if (color) expect(color[1].trim(), sel.trim()).toBe("var(--sd-text)");
    }
  });

  test("footer shows overall progress and the support link", () => {
    atRoute("/");
    renderWithStorage(<SidebarNav />);
    expect(screen.getByRole("progressbar", { name: "Your progress" }).getAttribute("aria-valuenow")).toBe("0");
    expect(screen.getByRole("link", { name: /Support the project/ }).getAttribute("target")).toBe("_blank");
  });

  test("stored collapse applies without moving focus", () => {
    atRoute("/about");
    const { container } = render(<SidebarNav />);
    const first = container.querySelector("summary") as HTMLElement;
    first.focus();
    localStorage.setItem("sd-nav-collapsed", JSON.stringify(["exercises"]));
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    const open = (id: string) =>
      [...container.querySelectorAll("details")].find((d) => d.querySelector("summary")?.textContent?.includes(id));
    expect(open("Exercises")?.open).toBe(false);
    expect(document.activeElement).toBe(first);
  });

  test("the group holding the current page stays open despite stored collapse", () => {
    atRoute("/concepts/load-balancing");
    const holder = navTree.find((g) => g.items.some((i) => i.href === "/concepts/load-balancing"))!;
    const { container } = renderWithStorage(<SidebarNav />, { "sd-nav-collapsed": [holder.id, "exercises"] });
    const open = (id: string) =>
      [...container.querySelectorAll("details")].find((d) => d.querySelector("summary")?.textContent?.includes(id));
    expect(container.querySelector('a[href="/concepts/load-balancing"]')!.closest("details")!.open).toBe(true);
    expect(open("Exercises")?.open).toBe(false);
  });

  test("the group holding the current page can still be closed by hand", () => {
    atRoute("/concepts/load-balancing");
    const holder = navTree.find((g) => g.items.some((i) => i.href === "/concepts/load-balancing"))!;
    const { container } = renderWithStorage(<SidebarNav />);
    const details = container.querySelector(`[data-group="${holder.id}"]`) as HTMLDetailsElement;
    expect(details.open).toBe(true);
    act(() => {
      details.open = false;
      fireEvent(details, new Event("toggle"));
    });
    expect(storedList("sd-nav-collapsed")).toContain(holder.id);
    expect(details.open).toBe(false);
    expect(container.querySelector('a[aria-current="page"]')).not.toBeNull();
  });

  test("server HTML contains every nav link", () => {
    atRoute("/");
    const html = renderToString(<SidebarNav />);
    for (const href of hrefs) expect(html).toContain(`href="${href.replace(/&/g, "&amp;")}"`);
    expect(html).not.toMatch(/<details(?![^>]*\bopen)/);
  });
});
