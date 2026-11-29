@AGENTS.md

# System Design Bits

Free, no-signup study site for system design concepts. Public repo `felipprodrigues/system-design-tips`, deployed on Vercel.

## Stack

Next.js 16.3 (App Router), React 19, TypeScript, Tailwind v4, shadcn on Base UI, Storybook 10, Vitest.

## Layout

- `src/concepts/*.tsx`: one file per concept page, rendered by `src/app/concepts/[slug]/page.tsx`
- `src/lib/concepts.ts`: concept registry; `scripts/concepts.json` is the publishing queue
- `src/components/`, `src/design-system/`, `src/styles/`: UI and `--sd-*` tokens
- `drafts/`: unpublished concepts; `scripts/ship-next-concept.mjs` moves the next one into `src/` in CI
- `docs/adr/`: architecture decisions; read the relevant ones before proposing structural changes

## Commands

- `npm run check`: lint, typecheck and tests; the gate for every change
- `npm run dev`: already running on localhost:3000, reuse it

## Workflow

Multi-file features go through `/ship` (architect, implementer, reviewer). Small edits are done directly.
