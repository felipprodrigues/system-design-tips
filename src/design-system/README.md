# Design system

One source of truth for how System Design Bits looks, extracted from what the pages
already do. Nothing was moved or deleted to build it: every page still renders exactly
as before, and moving pages onto these components is the next iteration.

```tsx
import { Section, Prose, Callout, Figure, Diagram, QuizSection, QuizCarousel } from "@/design-system";
```

## Layers

| Layer | Lives in | What it is |
| --- | --- | --- |
| Tokens | `src/styles/tokens.css` | Every colour, font, measure and radius, with the light-mode override. The only place a value is defined. |
| Shared classes | `src/styles/concept.css`, `base.css` | The `sd-*` classes concept bodies use. Still live, and the components below render them. |
| Primitives | `primitives/` | `Eyebrow` `Heading` `Text` `Strong` `Highlight` `Prose` `Card` `Callout` `PanelNote` `Figure` `Badge` `Chip` `ChipGroup` `Button` `buttonStyles` `IconButton` `NumberBadge` `DataTable` `ProgressBar` |
| Patterns | `patterns/` | `Section` `QuizSection` `PullQuote` `DefinitionList` `NumberedItem` `DotList` `ComparisonCard` `Versus` `Banner` |
| Diagram | `diagram/` | `Diagram` `ArrowMarker` `DiagramNode` `DiagramEdge` `Lifelines` `Message` |
| Re-exports | `index.ts` | `Hero` `Breadcrumb` `PageNav` `PageLayout` `ConceptLayout` `QuizCarousel` `SidePanel` `PanelSection` `MarkerList` `Term` `DeepDiveButton` `ThemeToggle`, still in `src/components` |

Feature components that read app data (`Dashboard`, `PrepBrowser`, `CaseStudyBrowser`,
`ConceptRail`, `AppShell`…) are not part of the design system; they are in Storybook
under **Features** so they can be migrated onto it.

## Rules the components follow

- **A wrapper renders the legacy class, not a copy of it.** `<Callout tone="accent">` is
  `<div class="sd-callout sd-callout-accent">`, byte for byte (the unit tests assert the
  markup). Migrating a call site cannot change a pixel, and `concept.css` stays the
  single definition for both old and new code.
- **Colour is a typed `tone`, never a string.** `tone="teal"` sets `--ds-tone` and
  `--ds-tone-wash` from the token. Tones with a wash token use it; the rest mix one at
  12%, which is the dark-mode value of the `rgba()` literals it replaces. Unlike those
  literals, it follows light mode.
- **Framework-free.** Nothing imports Next. Links take `linkAs={Link}` (`Banner`) or
  spread `buttonStyles()` onto `<Link>`.
- **Server-safe.** No hooks, no `window`. `server.test.tsx` renders every component
  with no DOM, so they can be used from Server Components without `"use client"`.
- **CSS Modules for new CSS, tokens for every value.** New rules that sit on a legacy
  class use a compound selector (`:global(.sd-callout).toned`) so they win on
  specificity, not on stylesheet order.

## Where types live

A type lives with the highest module that owns its meaning, and no higher. If only one
file uses it, it stays in that file.

| Kind of type | Home | Examples |
| --- | --- | --- |
| Domain data | its `src/lib` module | `ConceptEntry`, `ConceptGroup<C>`, `PrepSection`, `PrepLink`, `Tally`, `ReadingMinutes`, `Status` |
| Design-system vocabulary | `src/design-system/types.ts`, `tone.ts`, `diagram/types.ts` | `Tone`, `Toned`, `TextTag`, `DiagramColor`, `Point`, `Rect` |
| A component's data contract | exported by that component | `QuizCard`, `Definition`, `Lane`, `DiagramNodeProps`, `ColorScheme` |
| Authored content shared across scopes | `src/types/content.ts` | `Hue`, `TitledText`, `FlowStep`, `CompareColumn`, `ExampledColumn` |
| Shared by concept bodies only | `src/concepts/types.ts` | `BoxProps`, `StagedNode`, `CapstoneStage`, `NamedStep`, `FurtherReading` |
| One route or folder | that folder | `Phase`, `Stage` (frontend), `Finding`, `FindingLinks` (LinkedIn), `ConceptSlugProps` |

- **Derive, don't restate.** `PrepLink` is `Pick<PrepSection, ...>`, `PageNavProps` extends
  `ConceptNav`, and a capstone `dive` is `Pick<ConceptEntry, "slug" | "title">`, so a change
  to the source type reaches every use.
- **Check authored arrays with `satisfies`, not an annotation.** `const terms = [...]
  satisfies Definition[]` rejects a misspelled key but keeps the literal types that
  `key={t.title}` needs.
- **Type-only imports are `import type { ... }` statements.** `pnpm test` runs
  `src/lib/*` and `src/app/frontend/data.ts` directly in Node, which erases those
  statements entirely but cannot resolve `@/` or a type imported as a value.
- `src/concepts/types.ts` is safe there because only `.tsx` files are concepts. Anything
  else in that folder must not be `.tsx`.

## Practice exercises

An Interview Q&A card that needs a board to fill in and a step-through to watch gets a
page of its own instead of the dialog. The player is `ClosurePractice`
(`src/app/interview-qa/closures`). It is a feature component, not part of the design
system: it holds state and runs only on the client. Storybook: **Features/ClosurePractice**.

**One card, one route, one exercise.** Each page answers exactly one section of
`src/content/interview-qa.html` and runs one puzzle about that section only. Related
cards (Set, Map, WeakMap, WeakSet) are separate pages that cross-reference each other,
never one combined page.

To add one:

1. `src/app/interview-qa/<slug>/exercise.ts` exports `EXERCISE: Exercise`.
2. `src/app/interview-qa/<slug>/page.tsx` renders the one section by id, then
   `<ClosurePractice exercise={EXERCISE} />`. Copy an existing page.
3. Map the section id to the route in `PRACTICE` (`src/lib/interviewPrep.ts`). Every link
   to the card reads it: the list row, "Practise it", other answers' `§N` references,
   and `prepHref()` on other pages.
4. Add the route to `src/app/sitemap.ts` and the exercise to `src/lib/practice.test.ts`.
5. A shipped route is never deleted silently. Retire it with a permanent redirect in
   `next.config.ts`.

**The `Exercise` contract** (`closures/exercise.ts`):

| Field | Rule |
| --- | --- |
| `code` | The snippet, one line per entry. Each `console.log` ends in `// A`, `// B`… which becomes its slot on the board. |
| `answer` | What the snippet really prints, in order. `practice.test.ts` runs the code and compares. |
| `tiles` | Every answer plus decoys: more tiles than slots, repeats included, so the pool never gives the answer away. |
| `memory` | The heading of the memory panel, saying what an arrow means. |
| `steps` | Starts on `Start` with nothing in memory, ends on `Done` with the full answer. Each step's `out` is the answer so far. |

**Memory boxes** (`Scope`): an object is named `"#N kind"` (`"#1 object"`, `"#2 array"`),
a collection `"name, Kind"` (`"visits, Map"`). A var's third field points at another box:
`"#1"` draws a solid arrow, `"~#1"` a dashed, weak one. `fresh` animates a box in,
`changed` lights the vars that changed this step, `kept` tags a box with why it is
still (or no longer) alive. Box names must be unique within a step.

**Step notes** are short sentences in plain language, one idea per sentence:

- Wrap every bit of code in backticks: `` `alias.name = "b"` ``, `` `size` ``, printed
  values like `` `undefined` ``. It renders as a code chip, so code never reads as an
  English word.
- Write `#N` for an object in memory. When a box with that id is on screen, the ref
  becomes a button: hovering or focusing it highlights that box's border.
- State the rule before the result: "A method call sets `this` to the object before the
  dot, so inside `greet`, `this` is `ada`", not "`this` is the object before the dot: `ada`."

## Storybook

```bash
pnpm run storybook        # http://localhost:6006
pnpm run build-storybook  # static build in storybook-static/
```

Sidebar: **Design System** (Introduction, Foundations, Primitives, Patterns, Diagram),
**Components** (existing shared components), **Features** (data-bound components),
**Pages** (every route, composed inside the real `AppShell`, and a picker for any concept).

- **Theme** toolbar sets `<html data-theme>`, the same attribute `ThemeToggle` writes.
- `next/link`, `next/image` and `next/navigation` are aliased to stand-ins in
  `.storybook/mocks` (in `vite.config.ts`, so Vitest gets them too).
- Story parameters:
  - `nextjs: { navigation: { pathname: "/concepts/cap-theorem" } }` — what `usePathname()` returns.
    Same shape as `@storybook/nextjs-vite`, so stories survive a framework switch.
  - `localStorage: { "sd-completed": ["cap-theorem"] }` — seeded before render; progress
    stores re-read it. Parameters deep-merge, so a story unsets a meta key with `null`.
- Fonts: `next/font` does not exist outside Next, so `.storybook/preview-head.html`
  loads the same three families from Google Fonts and defines the same variables.

## Quality gates

`pnpm run check` runs all three, and CI runs each before the build.

| Script | What it enforces |
| --- | --- |
| `pnpm run lint` | ESLint with `--max-warnings=0`, so nothing is a soft warning. |
| `pnpm run typecheck` | Route types (`next typegen`), exact CSS-module types, then `tsc -p tsconfig.typecheck.json` over every `.ts`/`.tsx` in `src/app` and `src/design-system`, tests and stories included. |
| `pnpm test` | The data checks, the read-time check and every Vitest file. |

Lint rules that carry a decision, not a style:

- **`src/design-system` stays framework-free**: no `next/*`, `@/app`, `@/concepts`,
  `@/stories` or `@/lib` imports outside stories and tests.
- **`src/app` builds from the design system**: shared UI from `@/design-system` (not
  `@/components`), no `sd-*` class that has a component, no hand-written `<marker>`.
- **`import type` statements** wherever only types are imported: Node runs some of
  these files directly and would otherwise resolve the import at runtime.
- Unused code, hook dependencies, `===`, and the accessibility rules are errors.

`typecheck` adds `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`,
`noImplicitOverride`, `noFallthroughCasesInSwitch` and no unreachable code or unused
labels. CSS modules get exact types from `scripts/css-module-types.mjs` (written to the
gitignored `.typegen/` and overlaid with `rootDirs`), so `styles.bannr`, or a variant with
no class of its own, is a type error. `noUncheckedIndexedAccess` is not on: it needs 95
code changes first.

## Tests

`pnpm test` runs everything CI runs. Added to it:

| File | What it guarantees |
| --- | --- |
| `src/stories.test.tsx` | Every story in `src/` renders in jsdom and its `play` function passes. Fails on a thrown render, a failed assertion, or any React `console.error` (missing key, bad prop). |
| `*/Component.test.tsx` | Markup parity with the legacy classes, tones, a11y contracts (accessible names, `aria-pressed`, `type="button"`, progressbar values). |
| `server.test.tsx` | Every component renders with no DOM. |
| `foundations/*.test.tsx` | Every token in `tokens.css` and every `sd-*` class is documented in Storybook, and nothing stale is. |
| `src/stories/concepts.test.tsx` | All 16 concept bodies render inside the route chrome with their index title and quiz. The safety net for migrating them. |

Write interactions as `play` functions in the story; the story runner asserts them in
CI, and Storybook shows them step by step in the Interactions panel. Keep a story's
name true to the state its `play` leaves it in.

Page tests live next to the page (`src/app/**/X.test.tsx`) and use `src/test/appTestUtils`:
`atRoute()` sets the mocked pathname and the URL, and `renderWithStorage()` seeds
localStorage and then fires the `storage` event the progress stores need to drop
their module-level cache. Mock `node:fs` or `./data` to reach edge cases; never change
a component to suit a test. A known bug is recorded as `test.fails` asserting the
intended behaviour, so fixing it turns the test red until it is made a normal test.

## Migration map

Every page under `src/app` is migrated: the walkthrough, Frontend 101, LinkedIn Skills
and the `(index)` pages build from `@/design-system`, and only the feature components
(`Dashboard`, `PrepBrowser`, `CaseStudyBrowser`, `LearnedToggle`, `AppShell`,
`ConceptRail`) still come from `@/components`. What remains is the 16 concept bodies
in `src/concepts` and the feature components themselves.

Counts are from the audit of `src/concepts`, `src/app` and `src/components`.

| Today | Replace with | Where |
| --- | --- | --- |
| `<div className="sd-section"><p className="sd-eyebrow">…<h2 className="sd-h2">` | `<Section eyebrow title>` | 192 headings, 19 files |
| `sd-quiz` + `sd-eyebrow-accent` + `sd-quiz-title` | `<QuizSection>` | 18 files |
| `<div className="sd-prose" style={{ fontSize: 16 }}>` | `<Prose size="lg">` | 13 files (every Big Idea) |
| `<p style={{ marginTop: 12 }}>` between paragraphs | nothing: `Prose` spaces paragraphs | 28 |
| Inline callout `borderRadius: 0, padding: "14px 18px"` | `<Callout tone>` | 21, 7 files |
| Table wrapper + inline `th`/`td` styles | `<DataTable columns rows density>` | 26 wrappers, 18 files |
| Inline uppercase tag `padding: "2px 8px"` | `<Badge tone>` | 13, 7 files |
| Round number / sign circle | `<NumberBadge size tone>` | 12, 9 files |
| `<blockquote style={{ borderLeft: … }}>` | `<PullQuote>` | 9, 9 files |
| `sd-card` + teal title + `sd-text-sm-tight` | `<DefinitionList items>` | 12, 10 files |
| Local `PItem` | `<NumberedItem>` | horizontal-vs-vertical-scaling |
| `ModeCard`, `BucketCard`, strategy cards | `<ComparisonCard>` | 11 |
| `gridTemplateColumns: "1fr auto 1fr"` + VS | `<Versus>` | 5 files |
| `<marker>` arrowhead | `<ArrowMarker id color>` | 18, 12 files, all identical |
| `<svg style={{ width: "100%", minWidth, display: "block" }}>` | `<Diagram>` in `<Figure scroll>` | 32, 13 files |
| Local `Node` / `Edge` | `<DiagramNode>` / `<DiagramEdge>` | CDN, rate limiting, LinkedIn |
| Local `Lifelines` / `Msg` | `<Lifelines>` / `<Message>` | caching, photo app, backend capstone |
| Dashboard `.banner` | `<Banner tone linkAs={Link}>` | Dashboard |
| `.chip` in CaseStudyBrowser and PrepBrowser | `<Chip>` / `<ChipGroup>` | 2 copies |
| `.close` / `.toastClose` / ThemeToggle `.btn` | `<IconButton variant>` | 3 implementations |
| PageNav / QuizCarousel `.btn`, Dashboard `.button`, Prep `.stepper`, toast primary | `<Button variant>` / `buttonStyles()` | 5 |
| Dashboard `.bar` | `<ProgressBar>` | Dashboard |
| `rgba(76, 110, 245, 0.15)` and 119 other literals | a `tone` prop | 120, 18 files |

Suggested order: `Section` and `QuizSection` first (mechanical, largest), then callouts,
tables and badges, then diagrams one concept at a time. `src/stories/concepts.test.tsx`
and the **Pages** stories are the before/after check for each.

## Drift found during the audit

Left as it is (nothing was changed in the pages), but each decision below is made in
the component, so migrating resolves it:

- **Dark-only tints.** The `rgba()` literals are the dark-mode values of `--sd-accent`,
  `--sd-teal`, `--sd-green`, `--sd-amber` and `--sd-red`. Light mode redefines those
  tokens, so today the tints stay dark-palette in light mode. `tone` fixes this.
- **A retired palette.** The walkthrough's step washes `rgba(56,178,172)`,
  `rgba(72,187,120)` and `rgba(214,158,46)` match no token. They are an older teal,
  green and amber.
- **Two chips that disagree.** Pressed background is a 0.10 literal in
  `CaseStudyBrowser` and `--sd-accent-wash` (0.12 in dark) in `PrepBrowser`; the count
  is accent in one and 75% opacity in the other. `Chip` uses the token and the opacity.
- **27 eyebrow clones.** Module CSS has 27 mono, uppercase label rules with small
  differences in size (9.5–12px) and tracking (0.04–0.16em). `Eyebrow` has three.
- **Ghost button padding** is `9px 16px` (PageNav), `8px 18px` (QuizCarousel) and
  `6px 13px` (DeepDiveButton). `Button variant="ghost"` is `8px 16px`. `Button variant="primary"` is the one filled variant: `10px 20px`, 14px/600, `--sd-radius-sm`, `--sd-accent` mixed 82% into black (70% on hover) with `#fff` text, which keeps white text above 4.5:1 in both themes.
- **Radii** in use: 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16 and 999px. There are now tokens
  for 4, 8, 10, 12, 16 and 999; new CSS uses only those.
- **One styled-jsx block** (`relational-vs-nosql.tsx`, a card hover). It is the only
  use of a second styling system, and Vite cannot compile it, so it renders unscoped
  in Storybook. Replace it with a CSS Module when that concept migrates.
- **An ad-hoc term.** horizontal-vs-vertical-scaling styles "stateless" like `Term`
  but uses a `title` attribute, so it has no keyboard access and no card.
- **Tailwind and shadcn are installed but unused for styling.** No TSX uses a utility
  class and `components/ui/button.tsx` has no callers. Tailwind's preflight *is* the
  CSS reset in effect, so removing it is not free.
- **The quiz title is a `<p>`.** `QuizSection` keeps it for parity; making it a heading
  also changes its font (`base.css` sets `h2` to the display face).

## Gotchas

- **Never put a story, test or other `.tsx` file in `src/concepts/`.** `scripts/read-time.mjs`
  treats every `.tsx` there as a concept and `pnpm test` fails on the stale read-time map.
  Concept stories and tests live in `src/stories/`; shared concept types in `types.ts`.
- **Marker ids are document-global.** Two diagrams on one page need two `ArrowMarker` ids.
- **Every named export of a `.stories.tsx` is a story.** Shared fixtures go in a plain
  module (`src/stories/pageFixtures.tsx`).

## Layout and tokens

Shell tokens live in `:root` of `src/styles/tokens.css`, are catalogued in
`foundations/tokens.ts` and shown in Storybook under Foundations, Shell Tokens.

| Token | Value | Purpose and rule |
| --- | --- | --- |
| `--sd-page-wide` | `1120px` | Content max width of the Wide variant. Replaces the 1120 literals. |
| `--sd-chrome-h` | `56px` | Fixed header height. The single sticky offset for header, sidebar, TOC and scroll margins. |
| `--sd-z-header` | `20` | Stacking of the sticky header. |
| `--sd-z-skip` | `30` | Stacking of the skip link, above the header. A dialog uses the top layer and needs no z-index. |
| `--sd-accent-text` | `#708bf7` dark, `#3952b8` light | Accent-coloured text only, never a fill. At least 4.5:1 on bg, surface, surface2 and the accent-wash composites in both themes (`src/styles/contrast.test.ts`). |

`--sd-page-max` stays `900px`.

Component-specific layout values (documented, not tokens):

- Sidebar: 252px wide, 1px `border-right`.
- TOC: 252px wide.
- Column gap: 32px.
- Content gutters: `--sd-page-pad-x` (24px; 16px at 760px and below).
- Page vertical padding: top `--sd-page-pad-y` (56px), bottom 72px.
- Prose measure: `--sd-page-max` (900px).

## Breakpoints and sticky rules

Media queries cannot read custom properties, so these are documented literals.

- 1320px: the TOC column shows at and above. Derived: 24 + 252 + 1 + 24 + 720 + 32 + 252 + 24, about 1305.
- 960px: persistent sidebar at and above, drawer below.
- 760px: mobile gutters of 16px (existing literal kept).

Sticky rules. Exactly one sticky layer: the header, `top: 0`, `z-index: var(--sd-z-header)`.

- Sidebar: sticky, `top: var(--sd-chrome-h)`, `height: calc(100vh - var(--sd-chrome-h))`, `overflow-y: auto`, `overscroll-behavior: contain`.
- TOC aside: sticky, `top: calc(var(--sd-chrome-h) + 16px)`, `max-height: calc(100vh - var(--sd-chrome-h) - 32px)`, `overflow-y: auto`.
- Scroll offset: `html { scroll-padding-top }` and `h2[id], [id]:target { scroll-margin-top }`, both `calc(var(--sd-chrome-h) + 16px)`, in `src/app/globals.css`. No `scroll-behavior: smooth`.
- Focus: one global `:focus-visible { outline: 2px solid var(--sd-accent); outline-offset: 2px; }` in `globals.css`. `--sd-accent` is at least 3:1 on every surface in both themes.
- Reduced motion: every transition has a `prefers-reduced-motion: reduce` rule.

## Layout variants

- Standard: `--sd-page-max` centred in the region right of the sidebar, no TOC.
- Documentation: prose column of `--sd-page-max` plus a 252px TOC aside from 1320px. Below that the TOC becomes an On this page disclosure.
- Wide / Interactive: `--sd-page-wide`, fluid, no right sidebar. The sidebar is open by default at 960px and above and collapsible by a header toggle whose state is session-only.
- Group disclosure in the sidebar persists in `localStorage` key `sd-nav-collapsed`.

### Table of contents and link rows

`Shell/Toc` renders one list twice: a wide `nav` ("On this page", mono 11px title, not a heading) from 1320px, and a `details` disclosure ("On this page, collapsed") below it. The hidden copy is `display: none`. Links are plain `#id` anchors, 13px/500, 32px min height; the current link carries `aria-current="location"` and a 2px `--sd-accent` bar over the 1px `--sd-border` track. `TocScrollSpy` (client) sets it from an IntersectionObserver rooted below `--sd-chrome-h` and closes the disclosure when a link is used. Scroll-spy band: a heading is current while it is within the top 40% of the viewport below the header (IntersectionObserver rootMargin `-<chrome-h> 0px -60% 0px`; the 60% is component-specific).

`Shell/LinkRow` is the shared row: 13px/500 title, optional mono 11px meta, 6px 12px padding, 32px min height, `--sd-surface2` on hover, no divider, no card. LinkRow: 12px gap between title and meta (component-specific, equals the nav row horizontal padding).

## Navigation

### SidebarNav

`src/components/Shell/SidebarNav.tsx` (server part), `NavGroup.tsx`, `NavLink.tsx`, `NavStatus.tsx` (client), styles in `SidebarNav.module.css`. Data comes from `navTree` in `src/lib/navigation.ts`. Storybook: `Shell/SidebarNav`. Tests: `SidebarNav.test.tsx`.

Contract:

- `<nav aria-label="Learning path">`, padding `12px 8px 24px`. One root `ul`; every L1 `li` after the first has a 1px `--sd-border` top divider with 4px margin and 4px padding. At most three nested `ul` levels. Summaries hold only text, an aria-hidden 12px chevron and a visually hidden count; no link, button, role or `aria-expanded`.
- L1 link section (Frontend System Design, Interview Q&A, About; `NavGroup.href`, `items: []`): plain row link, 13px sans / 600 / `--sd-text`, 32px min height, padding 6px 12px, no chevron or count; hover `--sd-surface2`; current as below.
- L1 collapsible (System Design Concepts, JavaScript and interactive practice, Applied learning and case studies, What's new): `summary` 13px sans / 600 / `--sd-text`, sentence case. DOM and visual order: label, chevron. There is no visible count; groups with concept slugs keep a visually hidden ", 0 of 7 learned" after the label for screen readers. The chevron sits at the right end.
- L2 group (concept groups): mono 11px / 600 / uppercase / 0.09em / `--sd-muted` summary, 32px min height, chevron first (12px box), label, count at the right. Container `margin-left: 12px`, 1px `--sd-border` left guide. Text becomes `--sd-text` on hover and when it holds the current page.
- L3 item rows: 13px / 1.35 / 500, `--sd-muted`, padding 6px 12px, min-height 32px, `--sd-radius-sm`. Lists nested under a row (case study shelves) use `margin-left: 12px; padding-left: 8px` and a 1px `--sd-border` left guide (component-specific values: 12px indent step, 8px nested padding, 4px divider step, 12/8/24 nav padding). Row gap: 8px between label and meta. Item rows show no reading time. The progress percent in the footer uses mono 11px / 500, tabular-nums.
- The Library tally row is a non-collapsible footer under a divider (`secondary-resources`, no summary). The Method lives in Applied learning and case studies, before Case studies and LinkedIn skills. Weights are 400/500/600 only.
- States: hover is `--sd-surface2` with `--sd-text`. Current page is `aria-current="page"` on exactly one link (exact pathname match, never on `announcement` items), `--sd-text`. Nested rows: `--sd-surface2` background and weight 600. Level 1 links and rail icons: a 1px `--sd-accent` inset ring. No left bar. The group holding the current item opens on navigation (it is removed from the collapsed list) but can be closed by hand afterwards, and stays closed until the next navigation. The chevron rotates 90deg through `details[open] > summary > .chevron` only (0.15s ease).
- Progress line (concept links under a category): the guide line is drawn per article, not per list. Each concept row is `position: relative` with a 2px `::before` segment at the list edge (`left: -8px`, full row height, so multiline labels are covered and consecutive segments touch with no gap): `--sd-border` by default, `--sd-done` when the concept is learned (`data-progress="done"`, from `statusOf(...) === "done"`, so visited-only never counts). A fully learned category therefore shows one continuous `--sd-done` line, and out-of-order reading fills only the articles read. The segment ignores `aria-current`, hover and focus. Lists without concept slugs (Exercises, What's new) keep the plain 1px `--sd-border` guide. Each status keeps a visually hidden text suffix.
- Disclosure: server HTML renders every group open so links are crawlable. After hydration `NavGroup` applies `sd-nav-collapsed` by setting `details.open` only. The active group is never collapsed.
- Motion: 0.15s ease on color, background and chevron, removed under `prefers-reduced-motion: reduce`.
- The sidebar container (width, sticky, overflow) belongs to the shell, not to SidebarNav.

### Header, drawer and shell frame

`src/components/Shell/ShellFrame.tsx` (client) composes `SkipLink`, `ShellHeader`, `NavDrawer` and the sidebar region around `main#main` (tabIndex -1). Brand, controls and sidebar are passed as ReactNode slots. Styles: `ShellFrame.module.css`, `NavDrawer.module.css`. Storybook: `Shell/Header`, `Shell/NavDrawer`, `Shell/Layouts`. Tests: `ShellFrame.test.tsx`, `NavDrawer.test.tsx`.

- Header: sticky, `--sd-chrome-h` high, never wraps, padding `0 --sd-page-pad-x` (`0 16px` at max-width 760px). Text and icons use `--sd-text`. Brand is mono 12px / 600 / 0.1em / uppercase.
- Sidebar toggle (960px and up): fixed name "Navigation sidebar", `aria-expanded`, `aria-controls="shell-sidebar"`, 32px target. Collapsed state is remembered: the reserved id `sidebar` in the `sd-nav-collapsed` list (not a nav group). The `theme-init` script in `layout.tsx` sets `data-sidebar="collapsed"` on `html` before paint and CSS keys the layout off it; the toggle writes it too. Server HTML is expanded. Moving focus: if focus was inside the sidebar region the toggle takes it.
- Sections: `navTree` groups carry a `section` (`general`, `learn`, `practice`, `footer`). General has no heading, Learn and Practice get a mono 11px uppercase muted heading (component-specific, same recipe as the old group summary). Level 1 rows (links and group summaries) show a 16px lucide icon, 13px/500 text, `--sd-text`; the current link is outlined with a 1px `--sd-accent` inset ring. Concept categories are level 1 groups with their concept links nested. General is Overview, The Method, Case studies and About. LinkedIn skills is not in the sidebar. The footer holds overall progress (`ProgressBar` plus percent), What's new and an external Support link, pushed to the bottom of the sidebar. Search, Roadmap and Playground are not exposed because those routes do not exist yet.
- Icon rail (collapsed, 960px and up): grid column 57px (component-specific: 56px plus the 1px border; items 40px, 16px icons, 8px padding). `RailNav` (client) renders one icon per top-level `navTree` entry from `navIcons.ts` (neutral `Route` fallback): links keep `aria-current="page"` with the 1px accent inset ring, collapsible groups are buttons (`aria-expanded="false"`, `aria-controls="shell-sidebar"`) that expand the sidebar and open that group. Each item has an `aria-label` equal to the label and a Base UI Tooltip (`role="tooltip"`, `--sd-surface`, 1px `--sd-border-strong`, `--sd-z-header`) that shows on hover and keyboard focus and closes on Escape. No width animation.
- Drawer trigger (below 960px): fixed name "Open navigation", `aria-haspopup="dialog"`, no `aria-expanded`, 40x40. The drawer is a native modal `<dialog>` (`min(320px, calc(100vw - 48px))`), 0.15s slide and backdrop fade, no motion under `prefers-reduced-motion`. It closes on Esc, backdrop click, route change and when `(min-width: 960px)` matches. Focus returns to the opener, or to the sidebar toggle (viewport change) or `main#main` (route change) when the opener is hidden.
- Frame: grid `252px minmax(0, 1fr)` from 960px, sidebar region sticky under the header with `--sd-surface` and a `--sd-border` right edge. `main` has no max-width and no padding; pages own both.
- Skip link: off-screen until focused, then fixed at 8px / 8px, `--sd-z-skip`.

Icon buttons (drawer trigger, sidebar toggle, close) are transparent with no border, `--sd-radius-sm` radius, `--sd-surface2` on hover with a 0.15s transition (removed under `prefers-reduced-motion`), and 16px icons. Header controls use an 8px gap and a 32px min-height. The drawer head has 8px padding with the close button right-aligned. Standard width decision: list and filter pages (`/`, `/about`, `/interview-qa`, `/case-studies`) use `--sd-page-wide` inside `--sd-page-pad-x` gutters, 56px top and 72px bottom padding.

Breadcrumb: sits above each page's own wrapper, so it carries the page gutter itself (`--sd-page-pad-x` each side, 14px top and bottom) and is capped at `--sd-page-wide` plus both gutters, centred. It no longer touches the sidebar.

## Overview page

The home page (`/`) is built in `src/components/Overview/`. Top to bottom: a hero (eyebrow "Your learning workspace", the h1
"Learn system design by building a solid foundation.", a lede and two actions: "Continue learning" (or "Start learning"
on a first visit, `tinted` link to `roadmap.next`) and "Explore topics", a `secondary` link to `#topics`); a stat strip,
one `Card` holding a `dl` of four items (icon, value, label) split by 1px `--sd-border` dividers: concepts, guides,
exercises (the `PRACTICE` count in `interviewPrep.ts`) and total reading time; a two-column row with the "Continue
learning" card (`OverviewStart`, client: concept title, "category · Chapter NN", a `tinted` Resume link, "~N min left"
as the concept's read time, and a `ProgressBar` with percent for that concept's section) and the "Your learning path"
card (`LearningPath`, client: an `ol` with one step per group, `NumberBadge` or a lucide `Check` when the group is
done, "Done" or "Next" under the label, `--sd-accent-wash` behind the Next step); and "Browse by topic"
(`section#topics`), one `Card` per group in `concepts.ts` (lucide icon in `--ds-tone`, short label and one-line blurb
from `categories.ts`, h3 title that is the stretched link to the group's first concept, `ArrowRight`). All counts
derive from `concepts.ts`, `content.ts`, `interviewPrep.ts` and `deriveRoadmap`.

Width and gutters come from the `(index)` layout (`--sd-page-wide` inside the page gutters, 56px top and 72px bottom), the same column as `/about` and `/interview-qa`; Overview adds no cap or horizontal padding of its own and pulls its top padding from 56px to 24px with a negative top margin. Component-specific values: hero max-width 640px with 12px gaps; stat strip is four equal columns, 28px icon, 20px/600 value, 13px muted label, 8px by 24px item padding; two-column row with a 16px gap; learning path steps are equal columns with a 1px `--sd-border-strong` connector; topic grid is `repeat(auto-fill, minmax(180px, 1fr))` with a 12px gap so five cards fit one row on a wide column; section gap 28px; step label 13px/600, step state 12px, progress percent 13px, all muted or `--sd-text`, "Next" in `--sd-accent-text`, "Done" in `--sd-text` beside the check; steps sit in one row (`grid-auto-flow: column`) and the connector is a 1px line from badge edge to badge edge, offset 25px from the step top and 20px in from each step centre to clear the 26px `NumberBadge` `lg`. Below 900px the stats go two per row and the row stacks; at 520px stats stack and the path becomes a vertical list. Hover raises the card border to the tone, focus-visible outlines the card, motion is off under `prefers-reduced-motion`. The hero is two columns (text 1.1fr, art 0.9fr, 24px gap) with a 44px/700 title that breaks after "design"; hero buttons are `primary` and `secondary` with 12px by 20px padding, 15px text and 16px icons. `OverviewIllustration` is a decorative `aria-hidden` inline SVG: three stacked rhombus layers filled from `--sd-accent` mixed into `--sd-surface`, a dashed `--sd-accent` link per chip, and four chips (`--sd-surface`, `--sd-border`, `--sd-radius-md`, 8px by 14px, 14px/600 text, a 14px-blur shadow mixed from `--sd-text` at 10%). It is hidden below 900px. "View all topics" is not built.

Group to icon to tone (`categories.ts`):

| Group | Icon | Tone |
| --- | --- | --- |
| Fundamentals | `Box` | accent |
| Scaling and Trade-offs | `Layers` | violet |
| Communication and APIs | `CodeXml` | teal |
| Data Storage and Management Strategies | `Database` | warm |
| System Design 101 | `Route` | pink |

`done` is reserved for completion and is not a category colour.

Deviation: cards use the `Card` `--sd-surface2` background, not the mockup's white. A white card would need a
`Card` variant proposal.

Storybook: `Pages/Overview` (first visit, returning, part done with the path showing Done and Next).

## Documentation layout

Concept pages use the Documentation variant (`ConceptLayout`). The article column is `minmax(0, var(--sd-page-max))`. From 1320px a 252px right aside (32px gap) is sticky at `top: calc(var(--sd-chrome-h) + 16px)` and holds the wide table of contents, then Related reading. Below 1320px it is one column: the collapsed table of contents is the first thing in the article and Related reading is a band after it. DOM order equals visual order: no CSS `order`, no `display: contents`. The table of contents comes from `headings[slug]` (items with `toc: false` excluded) and is server-rendered by `src/app/concepts/[slug]/page.tsx`; a concept without an entry has none.

## Retired

- Top tabs: replaced by `SidebarNav`.
- New-content toast: replaced by the "What's new" list on the overview page.
- Dashboard roadmap page and its local banner, button, badge and card copies: replaced by Overview.
- Orphaned localStorage keys (no migration): `sd-collapsed`, `sd-announced:*`.

Sticky requires no scroll-container ancestor: body uses `overflow-x: clip`, never `hidden`; dialogs inside `.controls` must keep the UA `display: none` when closed.
