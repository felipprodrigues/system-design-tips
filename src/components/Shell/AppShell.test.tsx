import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { navTree } from "@/lib/navigation";
import AppShell from "./AppShell";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const html = renderToStaticMarkup(
  <AppShell>
    <p>Body</p>
  </AppShell>,
);
const doc = new DOMParser().parseFromString(html, "text/html");

test("skip link is the first focusable element", () => {
  expect(doc.body.querySelector("a, button")?.getAttribute("href")).toBe("#main");
});

test("one banner and one main#main", () => {
  expect(doc.querySelectorAll("header").length).toBe(1);
  expect(doc.querySelectorAll("main").length).toBe(1);
  expect(doc.querySelectorAll("main#main").length).toBe(1);
});

test("learning path nav lists every navTree href and no Sections tabs remain", () => {
  expect(doc.querySelector('nav[aria-label="Learning path"]')).not.toBeNull();
  expect(doc.querySelector('nav[aria-label="Sections"]')).toBeNull();
  const hrefs = new Set([...doc.querySelectorAll("a")].map((a) => a.getAttribute("href")));
  const walk = (items: { href?: string; children?: unknown[] }[]): string[] =>
    items.flatMap((i) => [...(i.href ? [i.href] : []), ...walk((i.children ?? []) as never)]);
  for (const href of navTree.flatMap((g) => [...(g.href ? [g.href] : []), ...walk(g.items as never)])) expect(hrefs.has(href)).toBe(true);
});

test("drawer trigger is present", () => {
  expect(doc.querySelector('button[aria-label="Open navigation"]')).not.toBeNull();
});
