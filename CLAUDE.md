# Playwright Commands Cheat Sheet — AI Assistant Guide

A static, single-page interactive web dashboard providing a quick reference for Playwright testing commands. Users can browse, search, filter, and view syntax-highlighted code examples. Hosted on GitHub Pages at `https://youvegotnigel.github.io/playwright-commands-cheat-sheet/`. Command popularity and visitor counts are tracked via Supabase.

---

## Core Principles

- **No build step.** Pure vanilla ES modules. No bundler, no transpilation, no compilation.
- **Zero runtime dependencies.** All `package.json` deps are `devDependencies` (Playwright, ESLint, Prettier, Serve).
- **No CDN imports.** Everything loads from the repo or the browser's native APIs.
- **Run the tests** before marking any change complete: `npm test`.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla JavaScript (ES2022+ modules), HTML5, CSS3 |
| Syntax highlighting | Custom dependency-free highlighter (`js/highlight.js`) |
| Analytics backend | Supabase (PostgreSQL + Edge Functions on Deno) |
| Testing | `@playwright/test` v1.65.1 |
| Linting | ESLint 9 flat config |
| Formatting | Prettier 3 |
| Dev server | `npx serve` on port 3000 |
| Hosting | GitHub Pages |
| CI/CD | GitHub Actions |

---

## Repository Layout

```
playwright-commands-cheat-sheet/
├── index.html                    # Main markup: header, meta-bar, page switch, search, filters, grid, modal
├── waiting.html                  # Waiting guide page: shared header + meta-bar, page switch, guide shell
├── locators.html                 # Locator guide page: same shell as waiting.html
├── async.html                    # Async guide page: same shell as locators.html
├── mocking.html                  # Mocking guide page: same shell as locators.html
├── api-testing.html              # API testing mind map page: same shell, plus nav#mindmap
├── fixtures.html                 # Fixtures mind map page: same shell, plus nav#mindmap and ol#flow
├── style.css                     # Single stylesheet: dark theme, flat pastel category tile fills
├── js/
│   ├── app.js                    # Primary logic: render, filter, search, modal, meta-bar (~350 lines)
│   ├── highlight.js              # Dependency-free syntax highlighter (JS/TS + shell, ~130 lines)
│   ├── meta-bar.js               # loadMetaBadges(): fills #pw-version and #last-updated (every page)
│   ├── guide.js                  # renderGuide(): shared guide renderer, copy buttons, links back
│   ├── waiting.js                # Waiting guide: SECTIONS content
│   ├── locators.js               # Locator guide: SECTIONS content
│   ├── async.js                  # Async guide: SECTIONS content
│   ├── mocking.js                # Mocking guide: SECTIONS content
│   ├── api-testing.js            # API testing mind map: SECTIONS + MIND_MAP content
│   ├── fixtures.js               # Fixtures mind map: SECTIONS + MIND_MAP + FLOW (lifecycle ribbon)
│   ├── mind-map.js               # renderMindMap(): mind map, icons, curved links, section breadcrumbs
│   ├── page-tabs.js              # Page tab icon animation after a tab click
│   ├── popular-commands.js       # Command open tracking via Supabase (~95 lines)
│   ├── visitor-counter.js        # Visitor increment on page load (~40 lines)
│   ├── visitor-display.js        # Live visitor count display, polls every 30s (~75 lines)
│   ├── meta.json                 # { "lastUpdated": "YYYY-MM-DD" } — auto-stamped by CI
│   └── data/
│       ├── index.js              # Imports and re-exports all category modules (order = display order)
│       ├── config.js             # Config commands (baseURL, testDir, timeout, launchOptions…)
│       ├── setup.js              # Setup commands (test(), describe(), beforeEach()…)
│       ├── actions.js            # Action commands (click, fill, press, drag…)
│       ├── queries.js            # Locator commands (getByRole, getByLabel, locator…)
│       ├── assertions.js         # Assertion commands (toBeVisible, toHaveText…)
│       ├── utility.js            # Utility commands (goto, screenshot, evaluate, events…) — largest file
│       ├── network.js            # Network & Mocking (route, fulfill, HAR, WebSocket…)
│       ├── api.js                # API commands (request.get/post/put/delete…)
│       ├── accessibility.js      # Accessibility commands (ARIA roles, aria-*)
│       ├── fixtures.js           # Fixtures (test.extend(), scopes, auto, options, mergeTests(), title/box/timeout)
│       ├── clock.js              # Clock & Time (clock.install(), setFixedTime, fastForward…)
│       ├── tracing.js            # Tracing & Debugging (trace, pause(), codegen, show-trace…)
│       ├── component.js          # Component Testing (stories model, mount(), migration…)
│       ├── media.js              # Media & Audio (HTMLMediaElement state, AnalyserNode, getStats…)
│       ├── patterns.js           # Common patterns (auth, POM, popups, WebAuthn…)
│       └── cli.js                # CLI commands (npx playwright, flags…)
├── tests/
│   ├── cheatsheet.spec.js        # UI: page load, search, filters, modal, views, keyboard, URL state
│   ├── data-integrity.spec.js    # Data: required fields, level enum, docs URLs, code validity
│   ├── highlight.spec.js         # Highlighter: keywords, strings, comments, shell, escaping
│   ├── meta-bar.spec.js          # Meta-bar: version badge, last-updated, command count, visitor counter
│   ├── popular-commands.spec.js  # Popularity: count loading, 🔥 badge, "Popular" filter, caching
│   ├── waiting-guide.spec.js     # Waiting guide: shell, page switch, sections, copy, links back, layout
│   ├── locator-guide.spec.js     # Locator guide + content rules
│   ├── async-guide.spec.js       # Async guide + async content rules (floating promises, multi-user)
│   ├── mocking-guide.spec.js     # Mocking guide + mocking content rules (awaited routes, resolved handlers)
│   ├── api-guide.spec.js         # API testing mind map: map, sections, API content rules
│   ├── fixtures-guide.spec.js    # Fixtures mind map: map, icons, lifecycle ribbon, fixture content rules
│   ├── guide-renderer.spec.js    # Unit: inline(), tagline, lead, shell highlighting, read time
│   ├── mind-map.spec.js          # Unit: renderMindMap() on a fixture map: markup, crumbs, links
│   ├── page-switch.spec.js       # Page switch, cross-page checks, phone tab layout, tab animation
│   └── helpers/guide.js          # Shared guide spec helpers (mocks, contrast, bracket balance, unit harness)
├── supabase/
│   ├── migrations/
│   │   ├── 0001_visits_counter.sql       # Visitor counter table + RPC + RLS
│   │   └── 0002_command_views.sql        # Command views table + RPC + RLS
│   └── functions/
│       ├── increment-visitor/index.ts    # Edge Function: increment visitor count
│       └── increment-command-view/index.ts  # Edge Function: record command open
├── docs/superpowers/
│   ├── plans/                    # Feature implementation plans
│   └── specs/                    # Feature design specifications
├── images/                       # Dashboard and modal screenshots
├── .github/workflows/
│   ├── test.yml                  # CI: run full test suite (chromium + 2 mobile) on push/PR
│   ├── stamp-date.yml            # CI: auto-update js/meta.json on push to master
│   └── cheatsheet-sync.yml       # CI: weekly drift check, agent sync PR on new Playwright releases
├── .claude/skills/playwright-release-sync/
│   ├── SKILL.md                  # How to sync js/data/ with a Playwright release (CI + local)
│   ├── references/quality-bar.md # Entry writing rules, anchors, test template, report format
│   └── scripts/                  # release-delta.mjs, check-docs-links.mjs (Node only, no deps)
├── playwright.config.js          # Test config: webServer port 3000, 3 projects
├── eslint.config.js              # Flat config: lints js/ only, per-block globals
├── .prettierrc                   # singleQuote, semi, tabWidth: 2, trailingComma: es5
├── package.json                  # devDependencies only; scripts: test, lint, format
├── AGENTS.md                     # Comprehensive contributor guide
└── readme.md                     # User-facing documentation
```

---

## Commands

```bash
# Testing
npm test                          # Full suite (all 3 projects)
npm run test:chromium             # Desktop Chrome only
npm run test:iphone               # iPhone 16 emulation
npm run test:pixel                # Pixel 7 emulation
npm run test:mobile               # Both mobile projects
npm run test:ui                   # Interactive Playwright UI mode
npm run test:report               # Show last HTML report

# Linting & formatting
npm run lint                      # ESLint on js/
npm run lint:fix                  # ESLint with --fix
npm run format                    # Prettier on js/ and tests/
npm run format:check              # Prettier check (no write)

# Playwright release sync (see .claude/skills/playwright-release-sync/)
npm run release:delta             # Release notes between pinned and latest Playwright
npm run release:delta -- --check  # One-line pinned/latest/behind summary
npm run check:links               # Every docs URL and #anchor resolves on playwright.dev (network)
```

---

## Playwright Configuration

- **Test directory:** `./tests/`
- **Dev server:** `npx serve` auto-started on `http://localhost:3000`
- **Projects:**
  - `chromium` — desktop Chrome
  - `iPhone 16` — mobile emulation
  - `Pixel 7` — mobile emulation
- **Reporter:** `github` when `process.env.CI` is set, otherwise `list` + `html`
- **Artifacts:** test reports uploaded on failure, retained 14 days

---

## Data Schema

Every command lives in a category module under `js/data/`. Each file exports a single `Category` object:

```js
/** @type {import('./index.js').Category} */
export default {
  cat: 'Display Name',     // shown in filter buttons and tiles
  cls: 'css-class',        // matches CSS class for the tile fill
  color: '#hexcolor',      // 6-digit hex tile fill, validated by the test suite
  items: [
    {
      name: 'commandName()',                    // display name, globally unique
      level: 'beginner',                        // 'beginner' | 'intermediate' | 'advanced'
      desc: 'What this does.',                  // short description
      tip: 'Pro tip or warning.',               // pro tip / gotcha
      docs: 'https://playwright.dev/docs/...',  // must be https and playwright.dev
      code: `// JS/TS code example
await page.doSomething();`,                     // template literal, min 20 chars
    },
  ],
};
```

**Every category module uses `export default`, not a named export.**

**All six item fields are required.** `data-integrity.spec.js` fails on a missing, blank, or whitespace-only value for any of `name`, `level`, `desc`, `tip`, `docs`, `code`. Beyond presence, it enforces:

| Rule | Check |
|------|-------|
| `level` | one of `beginner` \| `intermediate` \| `advanced` |
| `docs` | starts with `https://` **and** contains `playwright.dev` |
| `code` | at least 20 characters after trimming |
| `name` | unique within its category **and** across every category |
| `color` | matches `/^#[0-9a-fA-F]{6}$/` |
| all fields | contain no em-dash `—` or en-dash `–` |

Because `code` is a template literal, escape any literal `${` as `\${` and any backslash sequence (e.g. a regex `\.`) as `\\.`.

### Adding a new category

1. Create `js/data/mycategory.js` with `export default { cat, cls, color, items }`
2. In `js/data/index.js`, add **both** the `import` line and an entry in the exported
   `categories` array — array position controls display and filter-button order
3. Add a flat fill rule `.mycategory { background: <color>; }` in `style.css`, under the
   comment for its family, using the same hex as `color`
4. Add `['mycategory', '<color>']` to `PALETTE` in `tests/tile-colours.spec.js` at its display
   position
5. Run `npm test` — `data-integrity.spec.js` and `tile-colours.spec.js` will catch errors

**Colour families.** Categories are grouped into families (Setup blue, Finding cyan, Acting
green, Debugging yellow, Checking orange, Structure rose). Put the new category in the right
family and keep each family contiguous in `index.js`. Reuse a shade from the
`periodic-colour-families` skill, or generate one with it. Every fill must have at least 4.5:1
contrast against the tile text `#0f172a`. Tiles are flat (no gradients) and square, and all tile
text is `#0f172a`. Families are colour and order only, not a data field.

The filter button is built automatically from the `categories` array (`buildFilters()` in
`app.js`), so no markup change is needed in `index.html`.

### Adding commands to an existing category

Append to the `items` array in the relevant `js/data/*.js` file. The `data-integrity.spec.js` test will validate the new entry automatically.

---

## Syntax Highlighting

`js/highlight.js` exports two functions:

- **`highlight(code)`** — for JavaScript/TypeScript snippets
- **`highlightShell(code)`** — for CLI/shell snippets

`app.js` picks the shell highlighter when `item.cls === 'cli'` **or** the snippet starts with
`npx` or a `#` comment (`/^\s*(npx|#)/`); everything else uses `highlight()`. Both return HTML
with `<span class="tok-*">` tokens. The highlighter HTML-escapes all text and uses single-pass
regex tokenization, so `Copy` always yields the original source exactly.

**Token CSS classes** (six, shared by both highlighters):

| Class | JS/TS meaning | Shell meaning |
|-------|---------------|---------------|
| `tok-keyword` | language keywords | flags (`-x`, `--xyz`) |
| `tok-string` | string literals | quoted strings |
| `tok-comment` | `//` and `/* */` | `#` comments (`//` is **not** a comment) |
| `tok-number` | numeric literals | numeric literals |
| `tok-fn` | function names | not used |
| `tok-api` | Playwright API identifiers | known program names |

---

## Popular Commands Feature

- Each time a user opens a command modal, `popular-commands.js` calls the Supabase Edge Function `increment-command-view`
- Deduplication: one open per command per session (`sessionStorage`)
- Bot guard: `navigator.webdriver` check skips automation runs
- Counts are fetched from Supabase REST API and cached to `localStorage`
- Commands in the top ~10% by view count receive a 🔥 badge and appear under the "Popular" filter
- Stable command ID scheme: `` `${item.cls}:${item.name}` ``

---

## Visitor Counter

- `visitor-counter.js` increments the Supabase counter once per page load
- Deduplication: `sessionStorage` key prevents re-increment on reload
- Bot guard: `navigator.webdriver` check
- `visitor-display.js` polls the Supabase REST API every 30 seconds and updates the meta-bar
- Falls back gracefully to `localStorage` cached value if Supabase is unavailable

---

## Guide Pages

`waiting.html`, `locators.html`, `async.html`, `mocking.html`, `api-testing.html` and `fixtures.html` are sister pages
of the dashboard, reached through the **Commands / Waits / Selectors / Async / Mocks / API Tests / Fixtures** page
switch (`nav.page-switch`, links styled `.page-tab`, identical on all seven pages except `aria-current`). Each guide is a data module plus one page,
rendered by the shared `js/guide.js`.

- **Waiting guide** (`js/waiting.js`): a restyled port of the standalone "Playwright Waiting Cheat
  Sheet": eight sections on auto-waiting, explicit waits and timeouts.
- **Locator guide** (`js/locators.js`): nine sections on choosing a locator: the priority ladder
  (its pills, the last in `.pill.warn`), role options, scoping and filtering, lists, frames and
  shadow DOM, strict mode, fragile vs robust, team practices and a summary.
- **Async guide** (`js/async.js`): nine sections on mastering async TypeScript in Playwright tests:
  how async works, forgotten awaits (every row flagged), loops, parallel work, multi-user tests
  (one browser context per actor), hand-offs between actors, events, helpers and fixtures, and a
  summary. Examples are TypeScript from a healthcare-style app (doctor, patient, nurse, admin,
  receptionist). Exposed as `window.asyncSections`.
- **Mocking guide** (`js/mocking.js`): nine sections on network mocking decisions: how much to fake
  (the spectrum from real backend to blocked), the four route outcomes, URL matching, handler order
  and scope, HAR record and replay, WebSockets and offline, asserting on traffic, pitfalls (every
  row flagged, `// Wrong` then `// Right`) and a summary. Same healthcare-style app. Exposed as
  `window.mockingSections`.
- **API testing mind map** (`js/api-testing.js`): seventeen sections on a fixture-driven API test
  framework in TypeScript (key features, framework structure, fixtures, hooks vs fixtures, config,
  auth, GET, POST, PUT/PATCH, DELETE + cleanup, assertions, other methods, API + UI hybrid, runner +
  reports, sixteen junior mistakes flagged `// Avoid` then `// Do this`, summary, pro tips), plus
  `MIND_MAP`: a root, four groups read clockwise (tile-family colours) and thirteen branches, one per
  section, with leaves as memory joggers and Fixtures as the gold heart. `renderMindMap()` in
  `js/mind-map.js` draws it into `nav#mindmap` after `renderGuide()`: curved SVG links redrawn on
  resize, a stacked tree below 900px, and a breadcrumb with a link back to the map on every section.
  The code is the verified reference suite (users API), kept verbatim. Exposed as
  `window.apiSections` and `window.apiMindMap`.
- **Fixtures mind map** (`js/fixtures.js`): seventeen sections on Playwright fixtures in TypeScript
  (fixtures in one minute, built-ins, TestInfo + WorkerInfo, lifecycle + order, `test.extend()` +
  POM, hooks vs fixtures, setup + teardown, test vs worker scope, auto fixtures, option fixtures,
  overriding built-ins, `mergeTests()`, report + timeouts, daily recipes, thirteen common mistakes
  flagged `// Avoid` then `// Do this`, summary, pro tips), plus `MIND_MAP` (four groups, thirteen
  branches, `test.extend()` + POM as the gold heart, a line icon on the root and every branch) and
  `FLOW`, the lifecycle ribbon (`ol#flow`, ten steps in the run order measured on 1.65.1, coloured
  worker / hook / test / test body), drawn by `renderFlow()` in the module. Examples come from a
  clinic-portal reference suite (nurse and doctor roles, patients API) that was type-checked and
  run green; the reference suite is not in the repo. Exposed as `window.fixtureSections`,
  `window.fixtureMindMap` and `window.fixtureFlow`.
- **Mind map icons.** A map's root and branches may name an `icon` from `ICONS` in
  `js/mind-map.js` (20 x 20 line drawings, `currentColor`, parts with class `dot` filled). Icons
  are decorative SVGs in the group colour, dark on the gold heart; an unknown name draws nothing.
- **One renderer.** `renderGuide(sections, { linkColumns })` in `js/guide.js` draws the TOC and
  tables, wires the Copy buttons and calls `loadMetaBadges()`. Never fork it per guide.
- **Content lives in each module's `SECTIONS`** (row = `[col1, col2, col3, flag?]`; a trailing
  `true` flags the row). Optional section fields: `tagline` (one-line takeaway under the heading)
  and `lead` (a callout after the table, titled `leadTitle`, default "Lead's note."). Backticks make a code chip and `<tag>X</tag>` makes a warning tag.
  `text: true` makes the third column prose. Exposed as `window.waitingSections` /
  `window.locatorSections` / `window.asyncSections` / `window.mockingSections` /
  `window.apiSections` / `window.fixtureSections` for tests.
- **Code uses the dashboard's `highlight()`**, so all pages share one token palette (a snippet
  that starts with `npx` or a `#` comment uses `highlightShell()`, as on the dashboard). The six
  `.tok-*` rules in `style.css` match `#m-code` and `.guide`.
- **All guide CSS is scoped under `.guide`.** The global `pre` rule and generic class names would
  otherwise collide with the dashboard.
- **Tile links** (opt-in, the fixtures guide uses them). `renderGuide(sections, { tiles })` takes
  `[pattern, command name]` pairs. Each code example gets an "On the dashboard" strip of every
  tile whose pattern matches it, in table order, each a mini tile in its category's fill, and any
  chip that matches a pattern (cells, taglines, notes, leads; `inline(text, link, tiles)`) links to
  its tile. Tile links go to `index.html#search=<name>&open=<name>`, which opens that command's
  modal on the dashboard; a name the dashboard lacks never makes a link. The fixtures spec checks
  every name exists, no pattern is dead, each strip matches the table, and every link opens its
  modal.
- **Links back.** Each module's `LINK_COLUMN` maps a section id to the column (0 or 1) whose chips
  link to `index.html#search=<full command name>`, for example `all()` to `#search=locator.all()`
  (`searchTerm()` tries `receiver.key()`, `key()`, then any `obj.key()`, else the bare key). A
  chip no command name mentions is not a link, so a link never lands on an empty grid.
- **Page tabs** carry custom inline SVG icons (`svg.tab-icon.icon-<page>`, `aria-hidden`,
  `focusable="false"`), so the tabs are announced as plain text. Lines use `currentColor`; one
  `.accent` part takes the page colour from `--accent` (green, sky, purple, rose, amber, peach, coral). `js/page-tabs.js`
  plays the landing page's icon animation after every tab click (a `sessionStorage` flag set on
  click; storage errors just skip it). All motion sits inside
  `@media (prefers-reduced-motion: no-preference)`. Each icon's animation is scoped to its own
  `.icon-<page>` class. Below 600px the tabs wrap into at most two centred rows of equal-width
  pills (`--cols` is 2, or 3 once there is a fifth tab, so four tabs make 2 + 2, five make
  3 + 2 and six make 3 + 3). Seven tabs make 4 + 3 below 900px (they need about 860px for one
  row); below 600px each of those pills stacks its icon over a 13px label, the one place a tab
  differs from the 15px filter pills. From 900px the seven share one row.
- **Specs pin content and colours.** `tests/waiting-guide.spec.js`,
  `tests/locator-guide.spec.js`, `tests/async-guide.spec.js`, `tests/mocking-guide.spec.js`, `tests/api-guide.spec.js` and `tests/fixtures-guide.spec.js` check every cell against `SECTIONS`, the colour palette, WCAG AA
  contrast, and that tokens, header, meta-bar and tabs match the dashboard. The locator spec also
  enforces its content rules: discouraged patterns only on flagged rows, `// Fragile` before
  `// Robust`, version notes no newer than the pinned `@playwright/test`, and balanced brackets
  in both guides' examples. The async spec enforces its own rules: no floating Playwright calls or
  un-awaited web-first assertions in unflagged examples, `.forEach(async`, `waitForTimeout(` and
  `.then(` only on flagged rows, `// Flaky` before `// Correct`, multi-user examples that close what
  they open, and hand-offs that wait on the receiving side. The mocking spec enforces its own rules:
  unflagged routes are awaited, registered before `page.goto(` and resolved (`fulfill`, `continue`,
  `fallback` or `abort`), JSON replies use `json:` not `body: JSON.stringify(`, and every pitfall
  shows `// Wrong` then `// Right`. The API spec enforces awaited `toBeOK()` / `.rejects`, a
  `ctx.dispose()` for every `newContext(`, discouraged patterns (axios, `data: JSON.stringify(`,
  sleeps) only on the sixteen flagged pitfalls, and that every section is reachable from the map.
  The fixtures spec enforces that every `use()` call is awaited, worker fixtures never take `page`,
  `context` or `request`, every context or page opened is closed or disposed, `({}, use)` always
  carries its `no-empty-pattern` comment, clock dates carry an offset, specs using custom fixtures
  import `test` from the fixtures, sleeps and `{ testInfo }` appear only on the thirteen flagged
  mistakes, and the ribbon follows the measured run order.
  `tests/page-switch.spec.js` holds the
  page switch, cross-page, phone layout and tab animation tests, driven by `PAGES`.
  Shared helpers live in `tests/helpers/guide.js`. Update the specs alongside any intended
  content or colour change.
- **Copy buttons** copy the snippet's source string from `SECTIONS`, not the DOM text.
- Dark only, no Google Fonts or CDN, and no popularity tracking. Both `visitor-counter.js`
  (one count per session across all pages) and `visitor-display.js` are loaded, so every page's
  meta-bar shows four badges: playwright, last updated, a page badge, visitors. The page badge is
  `commands` on the dashboard and `read time` on a guide (`#read-time`, filled by `renderGuide()`
  from every word in `SECTIONS` at 200 words a minute, rounded, at least 1 min). On phones the four
  make a 2 x 2 grid.
- `categories` is a window global on the dashboard only. On a guide, import
  `./js/data/index.js` instead.
- **Adding a guide:** a `js/<name>.js` data module, a page copied from `locators.html`, a tab with
  its own icon on every page, a spec mirroring `tests/locator-guide.spec.js`, an entry appended to `PAGES` in
  `tests/helpers/guide.js` (the page-switch tests then cover its tab), and meta-bar fallbacks
  bumped with the others.

## State Management

| Mechanism | Used for |
|-----------|---------|
| URL hash | Filter + search state (`#filter=beginner&search=goto`); `open=<command name>` also opens that command's modal (exact name; closing the modal drops it) |
| `localStorage` | Popularity counts cache, visitor count cache |
| `sessionStorage` | Per-session dedup for visitor increment and command opens |
| `window.categories` | Exposed for test access (via `page.evaluate`) |
| `window.highlight` / `window.highlightShell` | Exposed for test access |
| `window.popularCommands` | Exposed for test access |

---

## Testing Patterns

### Accessing app internals

Tests reach internal state via window globals:

```js
const categories = await page.evaluate(() => window.categories);
const highlighted = await page.evaluate(() => window.highlight('await page.click()'));
```

### Unit-testing the guide renderer and the mind map

`openHarness(page)` in `tests/helpers/guide.js` serves a bare guide shell at `/__unit__.html`
through `page.route()` (so no test-only file ships with the site). Specs then import the real
modules in the page and call them on small fixture data:

```js
await openHarness(page);
await page.evaluate(async (secs) => {
  const { renderGuide } = await import('/js/guide.js');
  renderGuide(secs, { linkColumns: {} });
}, sections);
```

`tests/guide-renderer.spec.js` and `tests/mind-map.spec.js` use it. Add a case there when you
change `js/guide.js` or `js/mind-map.js`.

### Mocking Supabase

All tests that involve analytics mock both the REST API and Edge Functions using `page.route()` to avoid real increments and network dependency:

```js
await page.route('**/rest/v1/**', route => route.fulfill({ json: [] }));
await page.route('**/functions/v1/**', route => route.fulfill({ status: 200 }));
```

### Simulating real visitors

The `poseAsRealVisitor` helper uses `addInitScript` to set `navigator.webdriver = false`, bypassing the bot guard:

```js
await page.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
```

---

## Code Style

- **Indentation:** 2 spaces
- **Quotes:** single
- **Semicolons:** required
- **Trailing commas:** ES5 style
- **Line length:** ~100 chars (Prettier enforced)
- **No em-dashes or en-dashes in command data.** Never use `—` (em-dash) or `–` (en-dash) in any `js/data/` item field (`name`, `desc`, `tip`, `code`, etc.). Use a period, comma, or colon to break a sentence, and a hyphen `-` for ranges (e.g. `200-299`). `data-integrity.spec.js` enforces this — a stray dash fails the suite.
- **ESLint globals:** `eslint.config.js` has two blocks, `js/**/*.js` and `tests/**/*.js`, each with its own explicit globals whitelist. There is no `env`, so a browser global not on the list is reported as `no-undef` — add it to the right block when you use a new one.

---

## CI/CD

### `test.yml`

- Triggers: push to `master`, PR to `master`
- Concurrency: superseded runs on the same ref are cancelled
- Matrix: chromium, iPhone 16, Pixel 7
- Steps: checkout → Node 20 → `npm ci` → install Playwright → run tests → upload report artifacts

### `stamp-date.yml`

- Triggers: push to `master` only
- Writes today's date to `js/meta.json` and commits with `[skip ci]`
- Keeps the "Last Updated" meta-bar badge accurate after every merge

### `cheatsheet-sync.yml`

- Triggers: weekly cron (06:00 UTC Mondays) plus manual `workflow_dispatch` (optional `dry_run`)
- A deterministic "Detect drift" step runs `release:delta --check` and `check:links` first; the agent only runs when Playwright is behind, a docs link is broken, or the run is manual
- The agent follows the `playwright-release-sync` skill and opens a PR (draft + `[CI FAILING]` if a gate fails); it never merges
- To sync locally, ask Claude Code to "sync the cheat sheet to the latest Playwright"; the same skill applies

---

## Important Gotchas

- **No build step.** Never introduce a bundler, transpiler, or import from a CDN. The app must work by opening `index.html` directly with a static file server.
- **`npm run lint` covers `js/` only.** `eslint.config.js` does define a `tests/**/*.js` block, but the `lint` script runs `eslint js/`, so test files are Prettier-formatted and never linted in practice. Pass `npx eslint tests/` explicitly if you want them checked.
- **Meta-bar fallbacks live in seven pages.** `index.html`, `waiting.html`, `locators.html`, `async.html`, `mocking.html`, `api-testing.html` and `fixtures.html` all hold `#pw-version` and `#last-updated` fallback values, shown when the runtime fetches fail. Bump all seven on a Playwright release (a cross-page test checks they match).
- **`js/meta.json` is auto-updated by CI.** Do not manually edit it; the `stamp-date.yml` workflow overwrites it on every push to master. Those stamp commits land only on master, so a stale date on `develop` is expected, and editing the file there makes the PR conflict.
- **Supabase URLs are public but RLS-protected.** The Supabase project URL and anon key are intentionally embedded in client-side JS. RLS policies ensure users can only increment counts, never read raw rows directly (aggregates only).
- **`data-integrity.spec.js` is your schema enforcer.** Run it after any change to `js/data/`. It validates required fields, the level enum, docs URLs, global name uniqueness, and the dash ban. It checks `code` length only — it does **not** parse the snippet, so a syntax error in an example will ship silently. Read your example back before committing.
- **Mobile tests use real device emulation.** The `playwright.config.js` uses `iPhone 16` and `Pixel 7` device descriptors. UI tests written for desktop may fail on mobile — check responsive behaviour.
