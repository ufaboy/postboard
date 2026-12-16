# AGENTS.md

Postboard: a test assignment, a blog over [JSONPlaceholder](https://jsonplaceholder.typicode.com/) on
Next.js 16.5 (App Router, Cache Components, Partial Prefetching), React 19, TypeScript, Tailwind 4, shadcn/ui.
Reviewers grade the non-standard routing first; treat it as the showcase.

## Commands

| Task | Command |
|---|---|
| Dev server (port 3000) | `npm run dev`, or the `postboard-dev` entry in `.claude/launch.json` |
| Lint / types | `npm run lint`, `npm run typecheck` (runs `next typegen`, which generates `PageProps` / `LayoutProps`) |
| Unit tests | `npm test` (Vitest, `tests/unit/`) |
| E2E tests | `npm run test:e2e` (prod build in `.next-e2e`, app on 3200, local mock API on 3201; `E2E_BASE_URL` bypasses both servers) |
| Live API smoke test | `npm run test:live` (optional, read-only, excluded from CI) |
| Container | `docker build .` or `docker compose up` (standalone output, `SITE_URL` build arg) |

**Done** means lint, typecheck, unit, e2e and `docker build` are all green.

## Layout

- `app/posts/[id]/`, `app/posts/[id]/comments/` and `app/feed/[page]/`: internal routes behind the public URLs.
- `app/@breadcrumbs/`: parallel-route slot rendered by the header; mirrors the page tree.
- `app/actions.ts`: Server Actions; every argument is untrusted and parsed with zod.
- `lib/routes.ts`: URL shapes, id patterns, `parsePostId` / `parsePage`.
- `lib/jsonplaceholder.ts`: the only module that does HTTP to JSONPlaceholder; `lib/api.ts` wraps it
  with `'use cache'` (`server-only`, zod-validated) for pages and actions.
- `proxy.ts` + `lib/known-posts.ts`: real 404s before rendering (see Routing).
- `lib/post-page.ts`: shared `generateStaticParams`, `findPost` / `requirePost` for both post routes.
- `lib/feed-page.ts` + `components/feed-page.tsx`: the feed for `/` and `/?page=N`.
- `lib/site.ts`, `lib/structured-data.ts`, `*/opengraph-image.tsx`: SEO metadata, JSON-LD, OG cards.
- `lib/security-headers.ts`: CSP and other headers, applied in `next.config.ts`.
- `components/ui/`: shadcn primitives (Base UI); add new ones with the shadcn CLI per `components.json`.

## Routing

Public pages are `/`, `/?page=N`, `/post-{id}` and `/post-{id}-comments`. App Router has no partial dynamic
segments, so `rewrites` in `next.config.ts` map the public URLs onto `app/posts/[id]`, and `redirects` send the
internal URLs back with a 308: every page has exactly one URL. `/?page=N` goes to `app/feed/[page]` through a
`beforeFiles` rewrite with a `has` query condition, so the feed is prerendered instead of reading `searchParams`.

- `lib/routes.ts` is the single source of truth: links use `routes.*`, config uses the `*Patterns` objects.
  A new route shape starts there, then gains a rewrite, a redirect and a case in `tests/e2e/routing.spec.ts`.
- Canonical URLs, the sitemap, JSON-LD and OG images all come from `routes.*`, so they stay public-form.
  OG images are rewritten too (`/post-{id}/opengraph-image`); pages set `openGraph.images` explicitly so the
  file-based internal URL never reaches the markup.
- Under Cache Components a page commits to `200` before `notFound()` can run, so `proxy.ts` answers 404 first:
  for a well-formed id missing from the post list (`lib/known-posts.ts`, fails open when the API is down) and
  for any internal `/posts/...` or `/feed/...` URL that the 308 redirects did not catch. `classifyPath` in `lib/routes.ts`
  decides; a new route shape needs a case there too. The proxy also sends `/?page=N` past the last page to the
  last page with a 307, using the same id list.

## Data

- Scope is four endpoints: `GET /posts`, `GET /posts/{id}`, `GET /posts/{id}/comments`,
  `POST /posts/{id}/comments`.
- JSONPlaceholder accepts `POST` but persists nothing and always returns `id: 501`. New comments live in
  `useOptimistic` state plus `localStorage` keyed by post id (`lib/local-comments.ts`), with client keys
  from `crypto.randomUUID()`.
- Fetches use `'use cache'` + `cacheLife` + `cacheTag`. The build must succeed offline: when the id list
  fails, `postStaticParams` returns placeholder id `0`, which the page turns into `notFound()`
  (Cache Components rejects an empty `generateStaticParams`).
- Every page must read without JavaScript (`tests/e2e/no-javascript.spec.ts`). React moves a resolved
  `<Suspense>` boundary over ~12.8 KB into a hidden `<div>` revealed by an inline script, even in static HTML,
  so main content never sits inside `<Suspense>`: pages await `params` at the top (allowed with
  `generateStaticParams`) and never read `searchParams`. Keep `<Suspense>` for small, optional parts.

## Security

The CSP allows only `'self'`, so every asset, font and image is served locally. A new external origin needs
a directive in `lib/security-headers.ts` and an update to `tests/unit/security-headers.test.ts`.

## Style

- English everywhere (UI, code, tests, commits); the one exception is `README.md`, written in Russian.
- Code carries no comments: names, small functions and types carry the meaning.
- Commit subjects are short imperative sentences ("Wrap long unbroken words in comments").

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
