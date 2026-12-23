/* Run: pnpm test
   The navigation is derived, never authored twice. What can rot is the derivation:
   a source entry that never reaches the tree, a link to a route that is gone, or an
   id reused so two disclosures open together. */

import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { reading } from "./concepts";
import { PRACTICE, PRACTICE_TITLES } from "./interviewPrep";
import { navTree, type NavItem } from "./navigation";
import { releases } from "./releases";

const flatten = (items: NavItem[]): NavItem[] => items.flatMap((i) => [i, ...flatten(i.children ?? [])]);
const group = (id: string) => navTree.find((g) => g.id === id)!;
const inSection = (section: string) => navTree.filter((g) => g.section === section);
const all = navTree.flatMap((g) => flatten(g.items));

const ids = all.map((i) => i.id);
assert.equal(new Set(ids).size, ids.length, "every navigation item id is unique");
const groupIds = navTree.map((g) => g.id);
assert.equal(new Set(groupIds).size, groupIds.length, "every group id is unique");
assert.ok(
  groupIds.every((id) => !ids.includes(id)),
  "group ids never collide with item ids",
);

assert.deepEqual(
  inSection("general").map((g) => g.id),
  ["overview", "method", "case-studies", "about"],
);
assert.deepEqual(
  inSection("practice").map((g) => g.id),
  ["exercises", "code-reviews", "interview-qa"],
);
assert.deepEqual(
  inSection("footer").map((g) => g.id),
  ["whats-new"],
);
assert.equal(inSection("learn")[0].id, "frontend-system-design", "frontend system design leads learn");
assert.equal(group("overview").href, "/");
assert.equal(group("method").href, "/walkthrough");

{
  const placed = navTree
    .filter((g) => g.id !== "whats-new")
    .flatMap((g) => [...(g.href ? [g.href] : []), ...flatten(g.items).flatMap((i) => (i.href ? [i.href] : []))]);
  assert.equal(new Set(placed).size, placed.length, "no href is placed twice");
  assert.equal(group("case-studies").items.length, 0, "case studies has nothing nested");
  assert.equal(group("about").href, "/about");
  assert.ok(!placed.includes("/linkedin-skills"), "linkedin skills is not in the sidebar");
  assert.ok(group("whats-new").items.every((i) => i.announcement === true), "every what's new item is an announcement");
}

{
  const slugs = all.flatMap((i) => (i.slug ? [i.slug] : []));
  assert.deepEqual(
    [...slugs].sort(),
    reading.map((r) => r.concept.slug).sort(),
    "every concept appears once",
  );
  for (const { concept } of reading) {
    const item = all.find((i) => i.slug === concept.slug)!;
    assert.equal(item.href, `/concepts/${concept.slug}`);
  }
  const learn = inSection("learn").filter((g) => g.id.startsWith("group:"));
  assert.ok(learn.every((g) => g.href === undefined && g.items.length > 0), "concept categories are collapsible groups");
  const capstone = group("group:system-design-101");
  assert.deepEqual(
    capstone.items.map((c) => c.slug),
    ["scaling-a-photo-app", "backend-around-one-message"],
    "the capstone group stays identifiable",
  );
}

{
  const exercises = group("exercises");
  assert.equal(exercises.href, undefined, "exercises is a collapsible group");
  assert.equal(exercises.items.length, 15);
  assert.deepEqual(exercises.items.map((i) => i.href), Object.values(PRACTICE));
  assert.deepEqual(Object.keys(PRACTICE_TITLES), Object.keys(PRACTICE), "every exercise has a title");
  assert.equal(group("interview-qa").href, "/interview-qa");
  assert.equal(group("code-reviews").href, "/code-review-assessment/leave-desk");
}

{
  const news = group("whats-new").items;
  assert.deepEqual(
    news.map((i) => i.href),
    [...releases].reverse().map((r) => r.href),
    "every release once, newest first",
  );
}

{
  const routes = new Set<string>();
  const walk = (dir: string, segments: string[]) => {
    for (const entry of readdirSync(join(process.cwd(), "src/app", dir), { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const hidden = /^\(.*\)$/.test(entry.name);
        walk(join(dir, entry.name), hidden ? segments : [...segments, entry.name]);
      } else if (entry.name === "page.tsx") {
        routes.add(`/${segments.join("/")}`);
      }
    }
  };
  walk("", []);

  for (const item of [...all, ...navTree.filter((g) => g.href)] as { href?: string }[]) {
    if (!item.href) continue;
    const path = item.href.split("?")[0].replace(/^(\/concepts)\/[^/]+$/, "$1/[slug]");
    assert.ok(routes.has(path), `${item.href} has a page under src/app`);
  }
}
