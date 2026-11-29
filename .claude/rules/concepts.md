---
paths:
  - "src/concepts/**"
  - "drafts/**"
  - "scripts/concepts.json"
---

# Concept content rules

## Slugs are immutable

A shipped slug never changes (see `docs/adr/0001-concept-slugs-are-immutable.md`). Reader progress in localStorage (`sd-completed`) is keyed by slug, so a rename also wipes readers' checkmarks.

## Examples are plain-language scenarios

Scan-layer examples describe one familiar scenario end to end ("A customer pays, and Stripe calls your server to say it went through."), not API paths, event names or insider vocabulary. Keep one scenario across every item being compared so only the compared thing varies. Technical detail belongs in reference tables and body prose. Avoid negations like "with nothing sent back", which read as "nothing is returned at all".

## Common Mistakes closer

Each page ends Common Mistakes with an italic dog-voice blockquote. It must be a tight analogy for one specific mistake in the list directly above, each beat mapping to a clause of it. A closer about the page's general thesis gets rejected. Match the register of existing closers: plain commas, no em dashes, `&ldquo;`/`&rsquo;` entities.

## Drafts predate the redesign

Some drafts still carry pre-redesign styles. Before shipping one, diff its inline styles against a published page in `src/concepts/` and fix:

- hardcoded `#fff` → `var(--sd-text)` (breaks light mode)
- stale RGB triples: `108,99,255` → `76, 110, 245`; `62,207,207` → `127, 147, 242`; `251,191,36` → `106, 118, 163`; `52,211,153` → `157, 176, 247`
- left-border rounded callouts → flat `borderRadius: 0` tinted box
- eyebrow/label text missing `fontFamily: "var(--sd-font-mono)"`
