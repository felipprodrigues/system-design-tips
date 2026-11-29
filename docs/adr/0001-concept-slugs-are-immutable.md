# 0001. Concept slugs are immutable

- Status: accepted
- Date: 2026-10-21

## Context

Concept pages live at `/concepts/<slug>`. Two older URL generations 308 to them, configured in `next.config.ts`:

- 2026-10-06: the authoring number was dropped (`/lessons/07-request-lifecycle` → `/lessons/request-lifecycle`).
- 2026-10-21: the section was renamed (`/lessons/*` → `/concepts/*`).

The numbered rule must stay before the catch-all, or numbered paths redirect to a slug that does not exist.

## Decision

A shipped slug never changes.

## Consequences

- Browsers cache 308s with no expiry, search ranking has moved onto the current slugs, and published social posts cannot be edited, so a rename breaks links permanently.
- If a slug must change anyway, it needs its own redirect entry; neither prefix rule covers it.
- Reader progress (`sd-completed` in localStorage) is keyed by slug, so a rename silently wipes it.
