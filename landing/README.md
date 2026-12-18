# PRVAIL landing page

A warm, light marketing page for PRVAIL, a verification workspace for AI-era
content: a live headline strip, the hero in four languages, a still of the
Verification workspace, what it does, the trust and coverage lists, the
early-access programme and the footer. The copy keeps one honest rule: PRVAIL
is not a deepfake detector, and every result is a lead, not proof.

Every section is its own component and all copy lives in one file.

## Run it

```sh
bun install
bun run dev        # http://localhost:5173 (Vite + the Worker in workerd)
bun run build      # dist/client (assets) + dist/saas_landing/index.js (Worker)
```

## Edit it

- `src/content.ts` holds every string, headline language, list and link. Start there.
- `src/sections/*` are the page sections. `src/App.tsx` stacks them; delete or
  reorder lines there to remove or move a section.
- `src/styles.css` holds the design tokens: paper background, ink, teal action
  colour, seal red for the hand-written word, IBM Plex Sans and Caveat. Every
  rounded rectangle is a squircle via `corner-shape`; true circles use `.round`.
  Bordered surfaces use the `depth` utility instead of a border.
- `src/components/DashboardMock.tsx` is the Executive Briefing still in the hero.
- `src/worker/index.ts` is the Cloudflare Worker. `/api/subscribe` is a demo
  endpoint kept for the Worker tests; the page has no email form.

## Background photo

The page can show a photo behind the mint gradient. It is optional.

- The file is `public/background.jpg`. Delete it and only the gradient shows.
- To use another photo, replace that file. Keep it wide (about 1400px across)
  and light, because the text sits on top of it.
- How much of it shows is `--image-page-strength` in the first `@theme` block
  of `src/styles.css`: `0` hides it, `1` shows it fully. It is set to `0.5`.
- The layer is fixed, so it does not scroll with the page.

## shadcn/ui

`components.json` is set up, so more components can be added from here:

```sh
bunx shadcn@latest add card        # writes src/components/ui/card.tsx
```

- `src/lib/utils.ts` holds `cn()`, the class merge helper every shadcn
  component uses. The project's own `src/lib/cx.ts` still exists for the
  hand-written components.
- `src/components/ui/` holds `button`, `input`, `label` and `dialog`.
- The shadcn colour names (`bg-background`, `text-muted-foreground`,
  `border-input`, `ring` and so on) are mapped onto the PRVAIL colours in the
  second `@theme` block of `src/styles.css`. `--color-accent` and
  `--color-muted` keep their existing PRVAIL meaning, so shadcn's quiet text
  grey is `--color-muted-foreground`.
- No dark theme: `@custom-variant dark` only reacts to a `.dark` class.

## Deploy the Worker

```sh
npm run deploy
```

This runs `vite build`, which keeps the source maps, then deploys the Worker with Wrangler.
Do not use `npm run build` to prepare a deploy. Its `postbuild` step deletes the source maps, and then Wrangler deploy fails because the maps are missing.
The `deploy` script runs its own `vite build`, so a full deploy needs only `npm run deploy`.

## Deploy with Freebuff Sites

`deploy.json` already points at the build output. After `bun run build`, deploy
it with the `sites_deploy` tool (or the Sites API) from this directory.
