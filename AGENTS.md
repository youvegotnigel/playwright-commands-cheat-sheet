# AGENTS.md

Guidance for AI agents (and humans) working on the **Playwright Commands Cheat Sheet**.
Read this before making changes. Follow existing patterns; keep the project simple.

## What this is

A static, single-page dashboard of Playwright commands. Users browse command
**tiles** grouped by category, filter/search, and open a **modal** showing the
command's description, syntax-highlighted code, a tip, and a docs link.

## Golden rules

1. **No build step.** Plain ES modules (`<script type="module">`) served as static
   files (GitHub Pages). Do **not** introduce bundlers, transpilers, frameworks,
   TypeScript, or npm runtime dependencies. Keep it vanilla and offline-friendly.
2. **No CDN / third-party runtime libraries.** Everything ships from the repo.
3. **Change behavior → add/adjust a Playwright test.** See "Testing".
4. **Run `npm run lint` and `npm test` before considering work done.** Both must be clean.
5. **Don't commit, push, merge, or open PRs unless asked.** Default branch is
   `master`; active work happens on `develop` and merges to `master` via PR.

## Project structure

```
index.html              # markup: header, meta bar, page switch, filters, grid, modal
waiting.html            # Waiting guide page (sister page, same header and meta bar)
locators.html           # Locator guide page (same shell as waiting.html)
async.html              # Async guide page (same shell)
mocking.html            # Mocking guide page (same shell)
api-testing.html        # API testing mind map page (same shell, plus #mindmap)
fixtures.html           # Fixtures mind map page (same shell, plus #mindmap and #flow)
style.css               # all styles (single file)
js/
  app.js                # UI logic: render tiles, filter/search, modal, meta bar
  highlight.js          # dependency-free syntax highlighter (JS/TS + shell)
  meta-bar.js           # loadMetaBadges(): version + last-updated badges, every page
  guide.js              # renderGuide(): shared guide renderer, copy, links back
  waiting.js            # Waiting guide content (SECTIONS)
  locators.js           # Locator guide content (SECTIONS)
  async.js              # Async guide content (SECTIONS)
  mocking.js            # Mocking guide content (SECTIONS)
  api-testing.js        # API testing mind map content (SECTIONS + MIND_MAP)
  fixtures.js           # Fixtures mind map content (SECTIONS + MIND_MAP + FLOW)
  mind-map.js           # renderMindMap(): mind map, icons, curved links, section breadcrumbs
  page-tabs.js          # page tab icon animation on click
  visitor-counter.js    # increments the Supabase visitor count (once per session)
  visitor-display.js    # reads + displays the live count (polls, caches)
  meta.json             # { "lastUpdated": "YYYY-MM-DD" } — stamped by CI
  data/
    index.js            # imports + orders all categories -> `categories`
    <category>.js       # one file per category (the command data)
tests/                  # Playwright specs (see Testing)
supabase/               # visitor-counter backend (SQL migration + Edge Function)
docs/superpowers/       # design specs + implementation plans for features
.github/workflows/      # test.yml (CI tests) + stamp-date.yml (meta.json)
```

`js/app.js` exposes `window.categories`, `window.highlight`, and
`window.highlightShell` **only so tests can reach them** via `page.evaluate()`.
Keep that pattern if you add testable internals.

## Command data: adding / editing tiles

Each category is a file in `js/data/` with this shape:

```js
export default { cat: 'Action', cls: 'action', color: '#22c55e', items: [
  { name: 'click()',
    level: 'beginner',            // 'beginner' | 'intermediate' | 'advanced'
    desc:  'Clicks an element…',
    tip:   'Auto-waits for actionability before clicking.',
    docs:  'https://playwright.dev/docs/...',
    code:  `await page.getByRole('button').click();` },
  // …more items
]};
```

Current categories (`cat` → `cls`): Config→config, Setup→setup, Action→action,
Query→query, Assertions→assertion, Utility→utility, API→api,
Accessibility→accessibility, Patterns→pattern, CLI→cli.

**To add a command:** append an `Item` to the right category's `items` array. That's
it — the tile renders, the modal works, and syntax highlighting applies
automatically (see below). All `Item` fields are required.

**No em-dashes or en-dashes in command data.** Never use `—` (em-dash) or `–`
(en-dash) in any `Item` field (`name`, `desc`, `tip`, `code`, etc.). Use a period,
comma, or colon to break a sentence, and a hyphen `-` for ranges (e.g. `200-299`).
This is enforced by `data-integrity.spec.js`, so a stray dash fails the test suite.

**To add a new category:** create `js/data/<name>.js` exporting a `Category`, then
import and add it to the array in `js/data/index.js`. Add a matching flat tile-fill
rule `.<cls> { background: <color>; }` under its family comment in `style.css`, and add
`[cls, color]` to `PALETTE` in `tests/tile-colours.spec.js`. Keep each colour family
contiguous in `index.js` and use a shade from the `periodic-colour-families` skill. Note the
visible command count in the meta bar updates automatically.

**Keeping commands accurate:** when adding or revising a command, verify the API,
signature, and `docs` URL against what the pinned Playwright release **shipped**,
not memory. In order of authority: the installed `.d.ts` files
(`node_modules/playwright-core/types/types.d.ts`, `node_modules/playwright/types/test.d.ts`),
`npx playwright <cmd> --help`, and the release notes at the release tag
(`npm run release:delta`). Context7 (`/microsoft/playwright`) is useful for discovery,
but it indexes `main`, which can describe unreleased APIs. The `docs` link should point
to the specific Playwright page for that command; `npm run check:links` proves every
anchor exists. For a whole release, follow the `playwright-release-sync` skill in
`.claude/skills/`.

## Syntax highlighting

`js/highlight.js` is a tiny, escape-safe, single-pass regex highlighter. Two exports:
- `highlight(code)` — JS/TS snippets.
- `highlightShell(code)` — CLI/shell snippets (`#` comments, flags, programs; leaves
  URLs/paths plain — does NOT treat `//` as a comment).

`openModal()` in `js/app.js` routes by category: `item.cls === 'cli'` uses
`highlightShell`, everything else uses `highlight`. Token colors are `.tok-*` rules
scoped to `#m-code` in `style.css`.

**Automatic for new tiles?** Yes — highlighting runs at render time on every
`item.code`. New commands in existing categories just work. Caveats:
- A new **shell** category under a non-`cli` `cls` would get the JS highlighter;
  extend the routing condition (or add a per-item `lang` field) if you introduce one.
- New JS keywords / Playwright APIs aren't colored until added to the `KEYWORDS` /
  `APIS` sets in `highlight.js`. Unknown tokens render plain — graceful, never broken.
- **Never break Copy:** the modal sets `#m-code.innerHTML = highlight(...)`, but the
  Copy button reads `innerText`, which strips tags and returns the exact source. The
  highlighter HTML-escapes everything; keep both invariants.

## Meta bar

The badges under the header are populated at load (`initMetaBar` in `js/app.js`; the
version and date fetches live in `loadMetaBadges()` in `js/meta-bar.js`, which
the guide pages also use):
- **playwright version** — read from `package.json` (`@playwright/test`, range prefix stripped).
- **last updated** — read from `js/meta.json`, which the `stamp-date.yml` workflow
  writes on every push to `master` (committer date). Don't hand-edit `meta.json`.
- **commands** — count derived from the data (dashboard only).
- **read time** — guides only, in the commands slot: every word in the guide's `SECTIONS`
  at 200 words a minute, rounded, at least 1 min (`renderGuide()` in `js/guide.js`).
- **visitors** — see below.

All fetches fail gracefully, falling back to the hardcoded values in `index.html`,
`waiting.html`, `locators.html`, `async.html`, `mocking.html`, `api-testing.html` and `fixtures.html` (the guides swap the commands count for their read time, so every page has four badges).

## Guide pages

`waiting.html`, `locators.html`, `async.html`, `mocking.html`, `api-testing.html` and `fixtures.html`
are guide pages next to the dashboard, reached through the
**Commands / Waits / Selectors / Async / Mocks / API Tests / Fixtures** page switch on all seven pages. Each guide is a data module
plus one HTML page; `js/guide.js` renders them all:

- `renderGuide(sections, { linkColumns })` draws the TOC and section tables, wires the Copy
  buttons (they copy the source string from `sections`, not the DOM) and fills the meta bar.
- A section is `{ id, title, tagline?, note?, text?, cols, rows, lead?, leadTitle? }`; a row is
  `[col1, col2, col3, flag?]`. `tagline` is a one-line takeaway under the heading; `lead` is a
  callout after the table, titled `leadTitle` (default "Lead's note."). Notes, taglines and
  leads take the same inline markup as cells. Code that starts with `npx` or a `#` comment uses
  the shell highlighter, as on the dashboard.
  A trailing `true` flags the row (orange edge). Backticks make a code chip and
  `<tag>X</tag>` a warning tag. `text: true` makes the third column prose instead of code.
- `linkColumns` maps a section id to the column (0 or 1) whose chips link to
  `index.html#search=<full command name>` (e.g. `locator.all()`), only when the dashboard has a
  matching item. A chip with no match is a plain chip, so a link never lands on an empty grid.
- `tiles` (optional) is a list of `[pattern, command name]` pairs. Each code example gets an
  "On the dashboard" strip linking every matching tile, and matching chips link to their tile.
  Tile links use `index.html#search=<name>&open=<name>`: the dashboard opens that command's modal
  for an exact `open=` name and drops `open=` when the modal closes. The fixtures guide uses it
  (`TILES` in `js/fixtures.js`).

**API testing mind map** (`api-testing.html`, `js/api-testing.js`): seventeen sections rendered
by `renderGuide()`, plus `MIND_MAP` drawn into `nav#mindmap` by `renderMindMap()` in
`js/mind-map.js` (run it after `renderGuide()`). The map has a root, four groups read clockwise
(Build the framework, Send and receive, Prove it, Run and review, coloured with the tile families)
and thirteen branches, one per section, with short leaves as memory joggers; Fixtures is the gold
heart. Curved SVG links are redrawn on resize; below 900px the map becomes a stacked tree. Every
section gets a breadcrumb naming its branch with a link back to the map. Exposed as
`window.apiSections` and `window.apiMindMap`.

**Fixtures mind map** (`fixtures.html`, `js/fixtures.js`): seventeen sections on Playwright
fixtures, a map with four groups (Know the built-ins, Build your own, Configure and compose, Ship
it daily) and thirteen branches with `test.extend()` + POM as the gold heart, and `FLOW`, a
lifecycle ribbon of ten steps in the run order measured on 1.65.1, drawn into `ol#flow`. The root
and every branch name an `icon` from `ICONS` in `js/mind-map.js` (decorative line SVGs in the group
colour; an unknown name draws nothing). The TypeScript comes from a clinic-portal reference suite
that was type-checked and run green on 1.65.1. Exposed as `window.fixtureSections`,
`window.fixtureMindMap` and `window.fixtureFlow`.

Keep guide CSS scoped under `.guide`, keep it dark and CDN-free, and use `highlight()` for code.
On the guides `categories` is not a window global: import `./js/data/index.js` instead.

**Locator guide content rules** (`tests/locator-guide.spec.js` enforces them): discouraged
patterns (`page.$(`, `nth-child`, absolute XPath, `text=`, `>>`, `:visible`) appear in code only
on flagged rows; `nth()` / `first()` / `last()` likewise, except in the `lists` section; every
`fragile` row shows `// Fragile` then `// Robust`; version notes like "(v1.64+)" never exceed the
pinned `@playwright/test`; every example has balanced brackets and quotes.

**Async guide content rules** (`tests/async-guide.spec.js` enforces them): an unflagged example
never floats a Playwright call or skips `await` on a web-first assertion; `.forEach(async`,
`waitForTimeout(`, `setTimeout(` and `.then(` appear only on flagged rows; every `awaits` row shows
`// Flaky` then `// Correct`; every multi-user example that calls `newContext(` also closes it or
is a fixture using `await use(`; every hand-off waits on the receiving side with a web-first
assertion or `expect.poll()`.

**Mocking guide content rules** (`tests/mocking-guide.spec.js` enforces them): in an unflagged
example every `page.route(` / `context.route(` / `routeFromHAR(` / `routeWebSocket(` is awaited and
comes before `page.goto(`; every route handler resolves the route (`fulfill`, `continue`, `fallback`
or `abort`); JSON replies use `json:`; `waitForTimeout(`, `'networkidle'` and
`body: JSON.stringify(` appear only on flagged rows; every `pitfalls` row shows `// Wrong` then
`// Right` with `await` in the right half; the first `strategy` row is the unflagged real backend.

**API testing content rules** (`tests/api-guide.spec.js` enforces them): in an unflagged example
every `expect(...)` that ends in `toBeOK()`, `.rejects` or `.resolves` is awaited, and every
`newContext(` has a matching `ctx.dispose()`; axios, `data: JSON.stringify(`, promise sleeps and
`waitForTimeout(` appear only on flagged rows; only the sixteen `pitfalls` rows are flagged, each
`// Avoid` then `// Do this`; every section is reachable from the map; version notes never exceed
the pinned `@playwright/test`; every example has balanced brackets and quotes.

**Fixtures content rules** (`tests/fixtures-guide.spec.js` enforces them): in an unflagged example
every `use()` call is awaited; worker fixtures never depend on `page`, `context` or `request`;
every `newContext(` / `newPage(` is closed or disposed; `({}, use)` sits under an
`// eslint-disable-next-line no-empty-pattern` comment; `new Date('...')` always has an offset;
specs that use custom fixtures import `test` from the fixtures; `waitForTimeout(`, `{ testInfo }`,
hard-coded names and `route.abort()` appear only on the thirteen flagged `pitfalls` rows, each
`// Avoid` then `// Do this`.

**Page tabs** carry custom inline SVG icons (`.tab-icon`, `aria-hidden`, `focusable="false"`):
lines in `currentColor`, one `.accent` detail in the page's colour (`--accent` on `.icon-*`).
`js/page-tabs.js` plays the landing page's icon animation after every tab click (a
`sessionStorage` flag set on click), and the CSS motion sits inside
`@media (prefers-reduced-motion: no-preference)`. The nav markup is identical on every page
except `aria-current`. Below 600px the tabs wrap into at most two centred rows (`--cols` is 2, or
3 from a fifth tab, so five tabs make 3 + 2 and six make 3 + 3). Seven tabs make 4 + 3 below 900px,
and below 600px each of those pills stacks its icon over a 13px label so "Commands" fits a quarter
of a 360px screen. Each icon's animation is scoped to its own `.icon-<page>` class.

### Adding a guide

1. Create `js/<name>.js` with `SECTIONS`, a `LINK_COLUMN` map, `window.<name>Sections =
   SECTIONS` (for tests) and `renderGuide(SECTIONS, { linkColumns: LINK_COLUMN })`.
2. Copy `locators.html`'s shell (header, meta bar, nav, `main.guide.container` with `h1`, lede,
   pills, `#toc`, `#content`) and point its module script at the new file.
3. Add a tab, with its own SVG icon and animation, to the nav on **every** page, and check that
   the tabs still wrap into tidy centred rows on a 360px phone.
4. Add a spec mirroring `tests/locator-guide.spec.js`, and append the page to `PAGES` in
   `tests/helpers/guide.js` so `tests/page-switch.spec.js` covers its tab and cross-page checks.
5. The page holds meta-bar fallbacks: bump them with the others on each release.

## Visitor counter (Supabase)

- **Backend** lives in `supabase/`: `migrations/0001_visits_counter.sql` (single-row
  `visits` table + atomic `increment_visits()` RPC + read-only RLS) and
  `functions/increment-visitor/index.ts` (Edge Function; runs on **Deno** — the
  `@ts-nocheck` and URL imports are intentional, not errors).
- **Reads** are direct REST with the publishable anon key (safe in client JS).
  **Writes** happen only inside the Edge Function via the service-role key (never
  put the service-role key in client code).
- **Increment is once per tab session** (`sessionStorage` guard) — refreshes don't
  re-count.
- **Automated browsers don't count.** `incrementCounter()` returns early when
  `navigator.webdriver` is true (Playwright/CI, Selenium, most bots), so test runs
  and crawlers never inflate the count. Tests that assert the increment fires must
  fake `navigator.webdriver = false` via `addInitScript` before `goto` (see the
  `poseAsRealVisitor` helper in `tests/meta-bar.spec.js`).
- **Reset the count:** run `update public.visits set total_count = 0 where id = 1;`
  in the Supabase SQL editor (cannot be done from client/anon key).
- The Edge Function slug **must** be exactly `increment-visitor`.

## Popular commands (Supabase)

Reuses the visitor-counter infra to count command **opens** and surface the most
popular ones.

- **Backend**: `supabase/migrations/0002_command_views.sql` (`command_views`
  table keyed by `command_id` + atomic `increment_command_view(cmd_id)` upsert
  RPC + read-only RLS) and `functions/increment-command-view/index.ts` (Edge
  Function; validates `command_id`, writes with the service-role key). The
  function slug **must** be exactly `increment-command-view`.
- **Client**: `js/popular-commands.js`. Reads all counts via REST with the anon
  key; writes go only through the Edge Function. `commandId(item)` is
  `` `${item.cls}:${item.name}` `` — the stable per-command key (the data has no
  ids). `app.js` calls `recordOpen()` from `openModal()` and re-renders after
  `loadCounts()` resolves.
- **Counted once per session per command** (`sessionStorage` `cmd-opened:<id>`
  guard) and **never for automated browsers** (`navigator.webdriver`), same as
  the visitor counter.
- **"Popular" = top ~10%** of commands that have at least one view, ranked by
  count. Surfaced as a 🔥 badge on tiles and a "🔥 Popular" filter (next to
  "⭐ Start Here") that sorts most-viewed-first.
- **Reset the counts:** run `delete from public.command_views;` in the Supabase
  SQL editor (cannot be done from the client/anon key).

## Testing

Playwright, configured in `playwright.config.js`. Projects: `chromium`,
`iPhone 16`, `Pixel 7`. Dev server is `npx serve` (auto-started by the config).

- `npm test` — full suite. `npm run test:chromium` for a quick single-project run.
  Single file: `npx playwright test <file>.spec.js --project=chromium`.
- Tests run in a **real browser**; reach app internals via `window.*` inside
  `page.evaluate()` (e.g. `window.categories`).
- **The repo is NOT `"type": "module"`**, so Playwright transpiles specs to CommonJS.
  Do **not** use `import.meta`, `readFileSync`, or filesystem imports of project ESM
  files in specs — test through the page (`fetch('./package.json')` in page context, etc.).
- **Mock external services** (Supabase REST + Edge Function, and `js/meta.json` when
  asserting the date) with `page.route(...)`. This keeps tests deterministic and
  **prevents real visitor-count increments**. See `tests/meta-bar.spec.js` for the
  pattern.
- Existing specs: `cheatsheet.spec.js` (UI), `data-integrity.spec.js` (data shape),
  `meta-bar.spec.js` (meta bar + visitor counter), `highlight.spec.js` (highlighter),
  `waiting-guide.spec.js` (waiting guide page), `locator-guide.spec.js` (locator guide),
  `async-guide.spec.js` (async guide and its content rules), `mocking-guide.spec.js` (mocking guide and
  its content rules), `api-guide.spec.js` (API testing mind map and its content rules), `fixtures-guide.spec.js`
  (fixtures mind map, lifecycle ribbon and its content rules), `guide-renderer.spec.js` and
  `mind-map.spec.js` (unit tests of `js/guide.js` and `js/mind-map.js` on fixture data, through
  the `openHarness()` page) and `page-switch.spec.js` (the page
  switch, cross-page checks, phone tab layout and tab animation, driven by `PAGES`).
  `tests/helpers/guide.js` holds the guide specs' shared helpers (`PAGES`, `fallbacks`, backend
  mocks, contrast, bracket balance, and `openHarness()`, a bare guide shell served by a route
  at `/__unit__.html` for unit tests).

## Lint / format

- `npm run lint` (ESLint flat config, lints `js/` only) and `npm run format:check`.
- Browser/test globals are whitelisted per-block in `eslint.config.js`. If you use a
  new browser global (e.g. `IntersectionObserver`) or a global inside a
  `page.evaluate()` callback in a spec, add it to the relevant `globals` block rather
  than disabling the rule.

## Working on features

Non-trivial features follow brainstorm → spec → plan, saved under
`docs/superpowers/specs/` and `docs/superpowers/plans/`. Check there for context.

### Known / planned improvements
- Other ideas raised: favorites (localStorage), deep-link to a specific command,
  keyboard navigation, light/dark theme toggle, PWA/offline, multi-language snippets.
