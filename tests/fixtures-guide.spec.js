import { test, expect } from '@playwright/test';
import {
  MOCK_DATE,
  mockBackends,
  fallbacks,
  contrastOf,
  plain,
  unbalanced,
} from './helpers/guide.js';

test.beforeEach(async ({ page }) => {
  await mockBackends(page);
});

const PATH = '/fixtures.html';
const sections = (page) => page.evaluate(() => window.fixtureSections);
const mindMap = (page) => page.evaluate(() => window.fixtureMindMap);
const flow = (page) => page.evaluate(() => window.fixtureFlow);

/* ── PAGE SHELL ────────────────────────────────────────────────── */
test.describe('Fixtures mind map: page shell', () => {
  for (const path of [PATH, '/fixtures']) {
    test(`loads at ${path} with title, h1, logos and the dashboard stylesheet`, async ({
      page,
    }) => {
      await page.goto(path);

      await expect(page).toHaveTitle(/Playwright Fixtures Mind Map/);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText('Playwright Fixtures Mind Map');
      await expect(page.locator('header img.header-logo')).toHaveCount(2);
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(bg).toBe('rgb(15, 23, 42)');
    });
  }

  test('meta-bar shows the playwright, last-updated, read-time and visitors badges', async ({
    page,
  }) => {
    await page.goto(PATH);

    await expect(page.locator('.meta-badge .k')).toHaveText([
      'playwright',
      'last updated',
      'read time',
      'visitors',
    ]);
    await expect(page.locator('#last-updated')).toHaveText(MOCK_DATE);
  });

  test('failed fetches leave the exact fallback values in place', async ({ page }) => {
    const expected = await fallbacks(page, PATH);
    await page.route('**/js/meta.json**', (route) => route.abort());
    await page.route('**/package.json**', (route) => route.abort());
    await page.goto(PATH);

    await expect(page.locator('#pw-version')).toHaveText(expected.version);
    await expect(page.locator('#last-updated')).toHaveText(expected.date);
  });

  test('the pills state what was verified', async ({ page }) => {
    await page.goto(PATH);
    await expect(page.locator('.guide .pill')).toHaveText([
      'Verified on 1.65.1',
      '40 / 40 reference tests green',
      '13 branches',
    ]);
  });

  test('the footer keeps the verification note and links every source', async ({ page }) => {
    await page.goto(PATH);
    const foot = page.locator('.guide .foot');
    await expect(foot).toContainText('157 of 157 runs green');
    await expect(foot).toContainText('teardown still removes the data');
    const hrefs = await page
      .locator('.guide .foot a')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href')));
    expect(hrefs).toHaveLength(9);
    expect(new Set(hrefs).size).toBe(9);
    for (const href of hrefs) expect(href).toMatch(/^https:\/\/playwright\.dev\/docs\//);
  });

  test('loads with no page errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(PATH);
    await expect(page.locator('.guide section')).toHaveCount(17);
    expect(errors).toEqual([]);
  });

  test('counts one visit per session from the guide', async ({ page }) => {
    // The counter skips navigator.webdriver, so pose as a real visitor
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'webdriver', { get: () => false })
    );
    const state = await mockBackends(page);
    await page.goto(PATH);
    await expect.poll(() => state.posts).toBe(1);

    await page.reload();
    await expect(page.locator('h1')).toBeVisible();
    await expect.poll(() => state.posts).toBe(1);
  });
});

/* ── MIND MAP ──────────────────────────────────────────────────── */
const GROUPS = ['Know the built-ins', 'Build your own', 'Configure and compose', 'Ship it daily'];
const BRANCHES = [
  'builtins',
  'testinfo',
  'lifecycle',
  'extend',
  'teardown',
  'scopes',
  'auto',
  'options',
  'overrides',
  'compose',
  'report',
  'recipes',
  'pitfalls',
];

test.describe('Fixtures mind map: the map', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PATH);
  });

  test('has four numbered groups and thirteen branches, in reading order', async ({ page }) => {
    const map = page.getByRole('navigation', { name: 'Mind map' });
    await expect(map.locator('.mm-group-title')).toHaveText(GROUPS.map((g, i) => `${i + 1}${g}`));
    const ids = await map
      .locator('.mm-node')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href').slice(1)));
    expect(ids).toEqual(BRANCHES);
  });

  test('every node shows the number of the section it opens', async ({ page }) => {
    for (const id of BRANCHES) {
      const num = await page.locator(`#${id} h2 .num`).textContent();
      await expect(page.locator(`.mm-node[href="#${id}"] .mm-num`), id).toHaveText(num);
    }
  });

  test('every section is reachable from the map', async ({ page }) => {
    const linked = await page
      .locator('#mindmap a')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href').slice(1)));
    const all = (await sections(page)).map((s) => s.id);
    expect(new Set(linked)).toEqual(new Set(all));
  });

  test('clicking a node scrolls its section into view', async ({ page }) => {
    await page.locator('.mm-node[href="#pitfalls"]').click();
    await expect(page.locator('#pitfalls h2')).toBeInViewport();
    await expect(page).toHaveURL(/#pitfalls$/);
  });

  test('test.extend() with page objects is the gold heart of the map', async ({ page }) => {
    await expect(page.locator('.mm-branch.mm-heart')).toHaveCount(1);
    const heart = page.locator('.mm-heart .mm-node');
    await expect(heart).toHaveAttribute('href', '#extend');
    await expect(heart).toHaveCSS('background-color', 'rgb(251, 191, 36)');
  });

  test('every branch and the root carry their own line icon', async ({ page }) => {
    const branchIcons = await page
      .locator('.mm-node')
      .evaluateAll((els) => els.map((el) => el.querySelector('svg.mm-icon')?.innerHTML ?? null));
    expect(branchIcons).toHaveLength(13);
    expect(branchIcons).not.toContain(null);
    expect(new Set(branchIcons).size).toBe(13);
    await expect(page.locator('.mm-root svg.mm-root-icon')).toHaveCount(1);
    await expect(page.locator('#mindmap svg[aria-hidden="true"]')).toHaveCount(15);
  });

  test('every branch carries memory-jogger leaves', async ({ page }) => {
    const counts = await page
      .locator('.mm-branch')
      .evaluateAll((els) => els.map((el) => el.querySelectorAll('.mm-leaves li').length));
    expect(counts).toHaveLength(13);
    for (const n of counts) expect(n).toBeGreaterThanOrEqual(3);
  });

  test('every section has a breadcrumb back to the map', async ({ page }) => {
    const ids = (await sections(page)).map((s) => s.id);
    for (const id of ids) {
      const back = page.locator(`#${id} .mm-crumb a`);
      await expect(back, id).toHaveAttribute('href', '#mindmap');
    }
    await expect(page.locator('#options .mm-crumb span')).toHaveText(
      '3 Configure and compose › Option fixtures'
    );
    await expect(page.locator('#hooks .mm-crumb span')).toHaveText(
      '2 Build your own › test.extend() + POM'
    );
    await page.locator('#tips .mm-crumb a').click();
    await expect(page.locator('#mindmap')).toBeInViewport();
  });

  test('on wide screens a curved link joins the root to every branch', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.locator('.mm-links path')).toHaveCount(13);
    await expect(page.locator('.mm-links path.mm-heart')).toHaveCount(1);
  });

  test('on phones the map is a single column tree, groups in order', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.mm-links')).toBeHidden();
    const tops = await page
      .locator('.mm-root, .mm-group')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);
  });

  test('the map data matches what is drawn', async ({ page }) => {
    const map = await mindMap(page);
    expect(map.groups.map((g) => g.name)).toEqual(GROUPS);
    expect(map.groups.flatMap((g) => g.branches.map((b) => b.id))).toEqual(BRANCHES);
    const labels = await page
      .locator('.mm-node')
      .evaluateAll((els) => els.map((el) => el.lastChild.textContent));
    expect(labels).toEqual(map.groups.flatMap((g) => g.branches.map((b) => b.label)));
  });
});

/* ── LIFECYCLE RIBBON ──────────────────────────────────────────── */
// The run order measured on 1.65.1: worker fixtures, beforeAll, test fixtures, beforeEach, the
// rest of the test fixtures, the body, afterEach, test teardown, afterAll, worker teardown
const FLOW_SCOPES = [
  'worker',
  'hook',
  'test',
  'hook',
  'test',
  'body',
  'hook',
  'test',
  'hook',
  'worker',
];
const SCOPE_COLOURS = {
  worker: 'rgb(118, 186, 254)',
  test: 'rgb(62, 200, 125)',
  hook: 'rgb(148, 163, 184)',
  body: 'rgb(15, 23, 42)',
};

test.describe('Fixtures mind map: lifecycle ribbon', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PATH);
  });

  test('is a labelled ordered list of ten steps, between the map and the index', async ({
    page,
  }) => {
    const list = page.getByRole('list', { name: 'Fixture lifecycle' });
    await expect(list.getByRole('listitem')).toHaveCount(10);
    const order = await page
      .locator('#mindmap, #flow, #toc')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  test('steps follow the measured run order, numbered 1 to 10', async ({ page }) => {
    expect((await flow(page)).map((s) => s.scope)).toEqual(FLOW_SCOPES);
    await expect(page.locator('.fx-n')).toHaveText(FLOW_SCOPES.map((_, i) => String(i + 1)));
    const classes = await page
      .locator('.fx-step')
      .evaluateAll((els) => els.map((el) => el.classList[1]));
    expect(classes).toEqual(FLOW_SCOPES.map((s) => `fx-${s}`));
  });

  test('every step shows exactly its data, chips included', async ({ page }) => {
    const steps = await flow(page);
    await expect(page.locator('.fx-title')).toHaveText(steps.map((s) => plain(s.title)));
    await expect(page.locator('.fx-text')).toHaveText(steps.map((s) => plain(s.text)));
    await expect(page.locator('.fx-step').nth(1).locator('.inl')).toHaveText('beforeAll');
  });

  test('hooks wrap the fixtures in the order the runner uses', async ({ page }) => {
    const titles = (await flow(page)).map((s) => plain(s.title));
    const at = (t) => titles.indexOf(t);
    expect(at('beforeAll')).toBeLessThan(at('beforeEach'));
    expect(at('Test fixtures up')).toBeLessThan(at('beforeEach'));
    expect(at('beforeEach')).toBeLessThan(at('Your test runs'));
    expect(at('afterEach')).toBeLessThan(at('Test teardown'));
    expect(at('Test teardown')).toBeLessThan(at('afterAll'));
    expect(titles.at(-1)).toBe('Worker teardown');
  });

  test('each step takes its scope colour, and the body is gold', async ({ page }) => {
    const colours = await page
      .locator('.fx-scope')
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
    expect(colours).toEqual(FLOW_SCOPES.map((s) => SCOPE_COLOURS[s]));
    await expect(page.locator('.fx-step.fx-body')).toHaveCSS(
      'background-color',
      'rgb(251, 191, 36)'
    );
  });

  test('the legend names the four owners in their colours', async ({ page }) => {
    await expect(page.locator('.fx-legend > span')).toHaveText([
      'worker',
      'hook',
      'test',
      'test body',
    ]);
    const dots = await page
      .locator('.fx-legend > span')
      .evaluateAll((els) => els.map((el) => getComputedStyle(el, '::before').backgroundColor));
    expect(dots).toEqual([
      'rgb(118, 186, 254)',
      'rgb(148, 163, 184)',
      'rgb(62, 200, 125)',
      'rgb(251, 191, 36)',
    ]);
  });

  for (const [width, cols] of [
    [1280, 5],
    [800, 2],
    [390, 2],
  ]) {
    test(`lays out in ${cols} columns at ${width}px, with no side scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const lefts = await page
        .locator('.fx-step')
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
      expect(new Set(lefts).size).toBe(cols);
      const clipped = await page
        .locator('.fx-step')
        .evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).length);
      expect(clipped).toBe(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
      ).toBe(true);
    });
  }
});

/* ── SECTIONS ──────────────────────────────────────────────────── */
const SECTION_IDS = [
  'basics',
  'builtins',
  'testinfo',
  'lifecycle',
  'extend',
  'hooks',
  'teardown',
  'scopes',
  'auto',
  'options',
  'overrides',
  'compose',
  'report',
  'recipes',
  'pitfalls',
  'summary',
  'tips',
];
const ROW_COUNTS = [6, 5, 4, 7, 3, 7, 3, 3, 4, 4, 3, 3, 3, 5, 13, 10, 8];
const TEXT_SECTIONS = ['basics', 'lifecycle', 'hooks', 'summary', 'tips'];
const CODE_ROWS = SECTION_IDS.reduce(
  (n, id, i) => n + (TEXT_SECTIONS.includes(id) ? 0 : ROW_COUNTS[i]),
  0
);

test.describe('Fixtures mind map: sections', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PATH);
  });

  test('renders the seventeen sections in order with numbered headings', async ({ page }) => {
    const ids = await page.locator('.guide section').evaluateAll((els) => els.map((el) => el.id));
    expect(ids).toEqual(SECTION_IDS);
    for (const [i, id] of SECTION_IDS.entries()) {
      await expect(page.locator(`#${id} h2 .num`)).toHaveText(String(i + 1).padStart(2, '0'));
    }
  });

  test('section index has seventeen working anchors', async ({ page }) => {
    const links = page.locator('#toc a');
    await expect(links).toHaveCount(17);
    await expect(links.first()).toHaveText('01 Fixtures in one minute');
    await links.last().click();
    await expect(page.locator('#tips h2')).toBeInViewport();
  });

  test('row counts match the data', async ({ page }) => {
    for (const [i, id] of SECTION_IDS.entries()) {
      await expect(page.locator(`#${id} tbody tr`)).toHaveCount(ROW_COUNTS[i]);
    }
    expect((await sections(page)).map((s) => s.rows.length)).toEqual(ROW_COUNTS);
  });

  test('prose sections have no code blocks, and tables use column headers', async ({ page }) => {
    for (const id of TEXT_SECTIONS) await expect(page.locator(`#${id} pre`)).toHaveCount(0);
    expect((await sections(page)).filter((s) => s.text).map((s) => s.id)).toEqual(TEXT_SECTIONS);
    const scopes = await page
      .locator('.guide th')
      .evaluateAll((els) => els.map((el) => el.getAttribute('scope')));
    expect(scopes.length).toBe(17 * 3);
    expect(new Set(scopes)).toEqual(new Set(['col']));
  });

  test('every section has a tagline, and notes and taglines render chips', async ({ page }) => {
    const secs = await sections(page);
    for (const s of secs) {
      await expect(page.locator(`#${s.id} .tagline`), s.id).toHaveText(plain(s.tagline));
      if (s.note) await expect(page.locator(`#${s.id} .note`), s.id).toHaveText(plain(s.note));
    }
    await expect(page.locator('#teardown .tagline code.inl')).toHaveText('use()');
  });

  test("lead's notes render after their table, with their title", async ({ page }) => {
    const withLead = (await sections(page)).filter((s) => s.lead);
    expect(withLead.map((s) => s.id)).toEqual([
      'basics',
      'builtins',
      'extend',
      'scopes',
      'auto',
      'overrides',
      'compose',
      'summary',
    ]);
    for (const s of withLead) {
      const note = page.locator(`#${s.id} .table-card + .lead-note`);
      await expect(note, s.id).toHaveText(`${s.leadTitle ?? "Lead's note."} ${plain(s.lead)}`);
    }
    await expect(page.locator('#summary .lead-note strong')).toHaveText(
      'What I would teach a junior first.'
    );
  });

  test('TypeScript snippets use the JS highlighter, with the dashboard tokens', async ({
    page,
  }) => {
    const pre = page.locator('#extend tbody tr').nth(1).locator('pre');
    await expect(pre.locator('.tok-keyword').first()).toHaveText('import');
    await expect(pre.locator('.tok-comment').first()).toHaveText(
      '// src/fixtures/pages.fixtures.ts'
    );
    await expect(pre.locator('.tok-string').first()).toHaveText("'@playwright/test'");
  });
});

/* ── LINKS BACK TO THE DASHBOARD ───────────────────────────────── */
test.describe('Fixtures mind map: links to the dashboard', () => {
  test('every link opens a dashboard search that shows at least one tile', async ({ page }) => {
    await page.goto(PATH);
    const hrefs = await page
      .locator('.guide td a.inl')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href')));
    expect(hrefs.length).toBeGreaterThanOrEqual(4);
    for (const href of hrefs) expect(href).toMatch(/^index\.html#search=/);

    await page.goto('/');
    const empty = await page.evaluate(
      async (hs) => {
        const misses = [];
        for (const h of hs) {
          const hash = h.slice(h.indexOf('#'));
          const changed = new Promise((r) =>
            window.addEventListener('hashchange', r, { once: true })
          );
          location.hash = hash;
          await changed;
          if (!document.querySelectorAll('#grid .tile').length) misses.push(hash);
        }
        return misses;
      },
      [...new Set(hrefs)]
    ); // de-duplicated: re-setting the current hash fires no hashchange
    expect(empty).toEqual([]);
  });

  test('search links come only from the built-in fixture names; every other link opens a tile', async ({
    page,
  }) => {
    await page.goto(PATH);
    const links = await page.locator('.guide section a.inl').evaluateAll((els) =>
      els.map((el) => ({
        section: el.closest('section').id,
        cell: el.closest('td')?.cellIndex ?? null,
        tile: el.getAttribute('href').includes('&open='),
      }))
    );
    const search = links.filter((l) => !l.tile);
    expect(search.length).toBeGreaterThanOrEqual(4);
    for (const l of search) expect(l).toEqual({ section: 'builtins', cell: 0, tile: false });
    expect(links.filter((l) => l.tile).length).toBeGreaterThanOrEqual(15);
  });
});

/* ── TILE LINKS ────────────────────────────────────────────────── */
// TILES maps patterns in the examples to dashboard tiles: each code example lists its tiles in
// an "On the dashboard" strip, and matching chips (cells, taglines, leads, ribbon) link to the
// tile. A tile link opens that command's modal on the dashboard.
const tiles = (page) => page.evaluate(() => window.fixtureTiles);
const tileHref = (name) =>
  `index.html#search=${encodeURIComponent(name)}&open=${encodeURIComponent(name)}`;
const stripOf = (page, id, row) =>
  page
    .locator(`#${id} tbody tr`)
    .nth(row)
    .locator('.tile-strip a.tile-link')
    .evaluateAll((els) => els.map((el) => el.textContent));

test.describe('Fixtures mind map: tile links', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PATH);
  });

  test('every tile in the table is a real dashboard command, listed once', async ({ page }) => {
    const names = (await tiles(page)).map(([, , name]) => name);
    expect(names.length).toBeGreaterThanOrEqual(40);
    expect(new Set(names).size).toBe(names.length);
    const commands = await page.evaluate(async () => {
      const { categories } = await import('/js/data/index.js');
      return categories.flatMap((c) => c.items.map((i) => i.name));
    });
    for (const name of names) expect(commands, name).toContain(name);
  });

  test('every entry links from the page at least once: no dead patterns', async ({ page }) => {
    const hrefs = new Set(
      await page
        .locator('.guide a.tile-link, .guide a.inl, #flow a.inl')
        .evaluateAll((els) => els.map((el) => el.getAttribute('href')))
    );
    const unused = (await tiles(page))
      .map(([, , name]) => name)
      .filter((name) => !hrefs.has(tileHref(name)));
    expect(unused).toEqual([]);
  });

  test('every strip matches the table, in table order', async ({ page }) => {
    const [table, secs] = await Promise.all([tiles(page), sections(page)]);
    const expected = secs.flatMap((s) =>
      s.text
        ? []
        : s.rows.map((r) =>
            table.filter(([src, flags]) => new RegExp(src, flags).test(r[2])).map((t) => t[2])
          )
    );
    const drawn = await page
      .locator('.guide .block')
      .evaluateAll((blocks) =>
        blocks.map((b) =>
          [...b.parentElement.querySelectorAll('.tile-strip a.tile-link')].map((a) => a.textContent)
        )
      );
    expect(drawn).toEqual(expected);
    // Nearly every example names at least one tile
    expect(drawn.filter((names) => names.length).length).toBeGreaterThanOrEqual(drawn.length - 6);
  });

  test('strips name the right tiles for the key examples', async ({ page }) => {
    expect(await stripOf(page, 'extend', 1)).toEqual(['test.extend()', 'goto()']);
    expect(await stripOf(page, 'compose', 0)).toEqual(['mergeTests()']);
    expect(await stripOf(page, 'overrides', 1)).toEqual([
      'test.extend()',
      'Override a built-in fixture',
      'test.use()',
      'clock.setFixedTime()',
      'Clock + timezoneId',
      'goto()',
    ]);
    const auth = await stripOf(page, 'recipes', 0);
    for (const name of [
      'Worker-scoped fixture',
      'Option fixtures',
      'Override a built-in fixture',
      'Fixture options (title, box, timeout)',
      'storageState auth',
    ])
      expect(auth).toContain(name);
    expect(await stripOf(page, 'recipes', 3)).toContain('AxeBuilder - WCAG tags & rules');
    expect(await stripOf(page, 'pitfalls', 9)).toEqual(['waitForTimeout()', 'expect.poll()']);
  });

  test('every example that defines fixtures links to test.extend()', async ({ page }) => {
    const missing = [];
    for (const s of await sections(page)) {
      if (s.text) continue;
      for (const [i, r] of s.rows.entries()) {
        if (!/\b(?:test|base)\.extend\b/.test(r[2])) continue;
        if (!(await stripOf(page, s.id, i)).includes('test.extend()')) missing.push(`${s.id}:${i}`);
      }
    }
    expect(missing).toEqual([]);
  });

  test('chips for hooks, scopes and options link to their tiles', async ({ page }) => {
    const chip = (sel, text) =>
      page.locator(sel).locator('a.inl', { hasText: text }).first().getAttribute('href');
    expect(await chip('#flow', 'beforeAll')).toBe(tileHref('beforeAll()'));
    expect(await chip('#flow', 'afterEach')).toBe(tileHref('afterEach()'));
    expect(await chip('#scopes', "{ scope: 'worker' }")).toBe(tileHref('Worker-scoped fixture'));
    expect(await chip('#options', '{ option: true }')).toBe(tileHref('Option fixtures'));
    expect(await chip('#report', 'box: true')).toBe(
      tileHref('Fixture options (title, box, timeout)')
    );
    expect(await chip('#basics', 'mergeTests()')).toBe(tileHref('mergeTests()'));
    // use() is a fixture argument, not test.use(): it never links
    await expect(page.locator('.guide a.inl', { hasText: /^(await )?use\(/ })).toHaveCount(0);
  });

  test('every tile link opens its command on the dashboard', async ({ page }) => {
    const hrefs = [
      ...new Set(
        await page
          .locator('a.tile-link, a.inl[href*="&open="]')
          .evaluateAll((els) => els.map((el) => el.getAttribute('href')))
      ),
    ];
    await page.goto('/');
    const wrong = await page.evaluate(async (hs) => {
      const misses = [];
      for (const h of hs) {
        const hash = h.slice(h.indexOf('#'));
        const changed = new Promise((r) =>
          window.addEventListener('hashchange', r, { once: true })
        );
        location.hash = hash;
        await changed;
        const name = new URLSearchParams(hash.slice(1)).get('open');
        const shown = document.getElementById('modal').style.display === 'flex';
        const title = document.getElementById('m-title').textContent;
        if (!shown || title !== name || !document.querySelectorAll('#grid .tile').length)
          misses.push(hash);
        document.getElementById('modal').style.display = 'none';
      }
      return misses;
    }, hrefs);
    expect(hrefs.length).toBeGreaterThanOrEqual(40);
    expect(wrong).toEqual([]);
  });

  test('clicking a strip link lands on the open tile', async ({ page }) => {
    await page
      .locator('#overrides tbody tr')
      .nth(1)
      .locator('a.tile-link', { hasText: 'clock.setFixedTime()' })
      .click();
    await expect(page).toHaveURL(/\/(index\.html)?#search=.*&open=/);
    await expect(page.locator('#m-title')).toHaveText('clock.setFixedTime()');
    await expect(page.locator('#grid .tile')).toHaveCount(1);
  });

  test('strip links meet AA contrast and stay inside their cell', async ({ page }) => {
    const fills = await page
      .locator('a.tile-link')
      .evaluateAll((els) => [...new Set(els.map((el) => el.classList[1]))]);
    for (const cls of fills)
      expect(await contrastOf(page, `a.tile-link.${cls}`), cls).toBeGreaterThanOrEqual(4.5);
    await expect(page.locator('.tile-strip > span').first()).toHaveCSS(
      'color',
      'rgb(148, 163, 184)'
    );
    expect(await contrastOf(page, '.tile-strip > span')).toBeGreaterThanOrEqual(4.5);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const spilling = await page.locator('a.tile-link').evaluateAll(
        (links) =>
          links.filter((a) => {
            const td = a.closest('td').getBoundingClientRect();
            return a.getBoundingClientRect().right > td.right + 0.5;
          }).length
      );
      expect(spilling, `${width}px`).toBe(0);
    }
  });
});

/* ── COPY BUTTONS ──────────────────────────────────────────────── */
test.describe('Fixtures mind map: copy buttons', () => {
  async function stubClipboard(page, { reject = false } = {}) {
    await page.addInitScript((shouldReject) => {
      window.__copied = [];
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (text) => {
            window.__copied.push(text);
            return shouldReject ? Promise.reject(new Error('denied')) : Promise.resolve();
          },
        },
      });
    }, reject);
  }

  test('there is one copy button per code row', async ({ page }) => {
    await page.goto(PATH);
    await expect(page.locator('.guide-copy')).toHaveCount(CODE_ROWS);
  });

  test('copies the exact source text, template literals and blank lines included', async ({
    page,
  }) => {
    await stubClipboard(page);
    await page.goto(PATH);

    await page.locator('#recipes tbody tr').first().locator('.guide-copy').click();
    await page.locator('#pitfalls tbody tr').first().locator('.guide-copy').click();

    const { copied, expected } = await page.evaluate(() => {
      const rows = (id) => window.fixtureSections.find((s) => s.id === id).rows;
      return {
        copied: window.__copied,
        expected: [rows('recipes')[0][2], rows('pitfalls')[0][2]],
      };
    });
    expect(copied).toEqual(expected);
    expect(copied[0]).toContain('`.auth/${role}-${id}.json`');
    expect(copied[1]).toContain('\n\n// Do this\n');
  });

  for (const width of [1280, 390]) {
    test(`the copy button never covers code at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(PATH);
      const covering = await page.locator('.guide .block').evaluateAll((blocks) =>
        blocks
          .filter((b) => {
            const btn = b.querySelector('.guide-copy').getBoundingClientRect();
            const code = b.querySelector('pre code').getBoundingClientRect();
            return btn.bottom > code.top + 0.5;
          })
          .map((b) => b.querySelector('pre').textContent.split('\n')[0])
      );
      expect(covering).toEqual([]);
    });
  }

  test('shows feedback, then resets', async ({ page }) => {
    await stubClipboard(page);
    await page.goto(PATH);
    const button = page.locator('.guide-copy').first();
    await button.click();
    await expect(button).toHaveText('✓ Copied!');
    await expect(button).toHaveText('Copy', { timeout: 4000 });
  });

  test('says Select and copy when the clipboard write is rejected', async ({ page }) => {
    await stubClipboard(page, { reject: true });
    await page.goto(PATH);
    const button = page.locator('.guide-copy').first();
    await button.click();
    await expect(button).toHaveText('Select and copy');
  });
});

/* ── LAYOUT ────────────────────────────────────────────────────── */
test.describe('Fixtures mind map: layout', () => {
  const noSideScroll = (page) =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  test('has no horizontal page scroll on this device', async ({ page }) => {
    await page.goto(PATH);
    expect(await noSideScroll(page)).toBe(true);
  });

  test('phone layout stacks rows with labelled cells', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PATH);

    await expect(page.locator('#extend thead')).toBeHidden();
    const labels = await page
      .locator('#extend tbody tr')
      .first()
      .locator('td')
      .evaluateAll((els) =>
        els.map((el) => ({
          display: getComputedStyle(el).display,
          content: getComputedStyle(el, '::before').content,
        }))
      );
    expect(labels).toEqual([
      { display: 'block', content: '"File"' },
      { display: 'block', content: '"Its job"' },
      { display: 'block', content: '"Code"' },
    ]);
    expect(await noSideScroll(page)).toBe(true);
  });

  for (const width of [1280, 800, 390]) {
    test(`chips stay inside their cell at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(PATH);
      const spilling = await page.locator('.guide td .inl').evaluateAll((chips) =>
        chips
          .filter((chip) => {
            const td = chip.closest('td');
            const edge =
              td.getBoundingClientRect().right - parseFloat(getComputedStyle(td).paddingRight);
            return chip.getBoundingClientRect().right > edge + 0.5;
          })
          .map((chip) => chip.textContent)
      );
      expect(spilling).toEqual([]);
    });
  }
});

/* ── CONTENT CORRECTNESS ───────────────────────────────────────── */
// The code a reader should be able to copy and trust: the rows that are not flagged
const unflagged = (secs) =>
  secs
    .filter((s) => !s.text)
    .flatMap((s) => s.rows.filter((r) => !r[3]).map((r) => [`${s.id}: ${r[0]}`, r[2]]));

// Every call of a fixture's use() callback that is not awaited. test.use(), the `use`
// parameter itself and mentions in comments are not calls of it.
function unawaitedUse(code) {
  code = code.replace(/\/\/[^\n]*/g, '');
  return [...code.matchAll(/(?<![.\w])use\(/g)]
    .filter((m) => !/await\s+$/.test(code.slice(0, m.index)))
    .map((m) => code.slice(m.index, code.indexOf('\n', m.index)));
}

// The arguments of each worker-scoped fixture: the nearest `async ({ ... })` before its
// `{ scope: 'worker'` options
function workerFixtureArgs(code) {
  return [...code.matchAll(/\{ scope: 'worker'/g)]
    .map((m) => code.lastIndexOf('async ({', m.index))
    .filter((at) => at !== -1)
    .map((at) => code.slice(at + 'async ({'.length, code.indexOf('}', at)).trim());
}

test.describe('Fixtures mind map: content', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PATH);
  });

  test('section titles and column headers are exact', async ({ page }) => {
    const expected = {
      basics: ['Fixtures in one minute', ['Question', 'Answer', 'In your suite']],
      builtins: ['Built-in fixtures', ['Fixture', 'Scope and job', 'Day-to-day example']],
      testinfo: ['TestInfo + WorkerInfo', ['Where', 'What you get', 'Code']],
      lifecycle: ['Lifecycle + order', ['Rule', 'What happens', 'Why it matters']],
      extend: ['test.extend() + POM', ['File', 'Its job', 'Code']],
      hooks: ['Hooks vs fixtures', ['Aspect', 'beforeEach / afterEach', 'Fixtures']],
      teardown: ['Setup + teardown', ['Pattern', 'When to use it', 'Code']],
      scopes: ['Test vs worker scope', ['Scope', 'Lives for', 'Code']],
      auto: ['Auto fixtures', ['Guard', 'What it does', 'Code']],
      options: ['Option fixtures', ['Piece', 'What it does', 'Code']],
      overrides: ['Override built-ins', ['Override', 'What it changes', 'Code']],
      compose: ['mergeTests()', ['File', 'Its job', 'Code']],
      report: ['Report + timeouts', ['Option', 'Effect', 'Code']],
      recipes: ['Daily recipes', ['Recipe', 'What it solves', 'Code']],
      pitfalls: ['Common mistakes', ['Mistake', 'Why it hurts', 'Avoid vs do this']],
      summary: ['Summary', ['Rule', 'In one line', 'Branch']],
      tips: ['Pro tips', ['Tip', 'Do this', 'Payoff']],
    };
    for (const [id, [title, cols]] of Object.entries(expected)) {
      const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      await expect(page.locator(`#${id} h2`)).toHaveText(new RegExp(`\\d${escaped}$`));
      await expect(page.locator(`#${id} th`)).toHaveText(cols);
    }
  });

  test('every rendered cell shows exactly its data', async ({ page }) => {
    const secs = await sections(page);
    const rendered = await page.locator('.guide section').evaluateAll((els) =>
      els.map((sec) =>
        [...sec.querySelectorAll('tbody tr')].map((tr) => {
          const tds = tr.querySelectorAll('td');
          const pre = tds[2].querySelector('pre');
          return [
            tds[0].textContent,
            tds[1].textContent,
            pre ? pre.textContent : tds[2].textContent,
          ];
        })
      )
    );
    secs.forEach((s, i) => {
      const expected = s.rows.map((r) => [plain(r[0]), plain(r[1]), s.text ? plain(r[2]) : r[2]]);
      expect(rendered[i], s.id).toEqual(expected);
    });
  });

  test('flagged rows are exactly the thirteen common mistakes', async ({ page }) => {
    const fromData = (await sections(page)).map((s) => s.rows.map((r) => r[3] === true));
    const fromDom = await page
      .locator('.guide section')
      .evaluateAll((els) =>
        els.map((sec) =>
          [...sec.querySelectorAll('tbody tr')].map((tr) => tr.classList.contains('flag'))
        )
      );
    expect(fromDom).toEqual(fromData);
    await expect(page.locator('.guide tr.flag')).toHaveCount(13);
    await expect(page.locator('#pitfalls tr.flag')).toHaveCount(13);
  });

  test('every mistake shows what to avoid, then what to do', async ({ page }) => {
    const pitfalls = (await sections(page)).find((s) => s.id === 'pitfalls');
    for (const [label, , code, flag] of pitfalls.rows) {
      expect(flag, label).toBe(true);
      expect(code, label).toMatch(/^\/\/ Avoid\n/);
      expect(code.split('\n\n// Do this\n'), label).toHaveLength(2);
    }
  });

  test('every use() a fixture calls is awaited, outside the mistakes', async ({ page }) => {
    const rows = unflagged(await sections(page));
    const calls = rows.flatMap(([, code]) => [
      ...code.replace(/\/\/[^\n]*/g, '').matchAll(/(?<![.\w])use\(/g),
    ]);
    expect(calls.length).toBeGreaterThan(15);
    const floating = rows
      .map(([label, code]) => [label, unawaitedUse(code)])
      .filter(([, found]) => found.length);
    expect(floating).toEqual([]);
  });

  test('the first mistake really is an unawaited use()', async ({ page }) => {
    const [avoid, fix] = (await sections(page))
      .find((s) => s.id === 'pitfalls')
      .rows[0][2].split('\n\n// Do this\n');
    expect(unawaitedUse(avoid)).toHaveLength(1);
    expect(unawaitedUse(fix)).toEqual([]);
  });

  test('worker fixtures never depend on test-scoped built-ins', async ({ page }) => {
    const args = unflagged(await sections(page)).flatMap(([label, code]) =>
      workerFixtureArgs(code).map((a) => [label, a])
    );
    // apiContext, workerStorageState, staffEmail and seededWard, some shown more than once
    expect(new Set(args.map(([, a]) => a)).size).toBeGreaterThanOrEqual(4);
    const bad = args.filter(([, a]) => /\b(page|context|request)\b/.test(a));
    expect(bad).toEqual([]);
  });

  test('every context or page a snippet opens, it closes', async ({ page }) => {
    const leaks = unflagged(await sections(page)).filter(([, code]) => {
      const opened = (code.match(/\.(newContext|newPage)\(/g) ?? []).length;
      const pagesFromContexts = (code.match(/context\.newPage\(/g) ?? []).length;
      const closed = (code.match(/\.(close|dispose)\(\)/g) ?? []).length;
      return opened - pagesFromContexts > closed;
    });
    expect(leaks.map(([label]) => label)).toEqual([]);
  });

  test('an empty fixture pattern always carries its ESLint comment', async ({ page }) => {
    const missing = [];
    for (const [label, code] of unflagged(await sections(page))) {
      const lines = code.split('\n');
      lines.forEach((line, i) => {
        if (/\(\{\},/.test(line) && !/eslint-disable-next-line no-empty-pattern/.test(lines[i - 1]))
          missing.push(`${label}: ${line.trim()}`);
      });
    }
    expect(missing).toEqual([]);
  });

  test('clock dates always carry an offset', async ({ page }) => {
    const dates = unflagged(await sections(page)).flatMap(([label, code]) =>
      [...code.matchAll(/new Date\('([^']+)'\)/g)].map((m) => [label, m[1]])
    );
    expect(dates.length).toBeGreaterThanOrEqual(1);
    for (const [label, date] of dates)
      expect(date, label).toMatch(/T\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)$/);
  });

  test('specs that use custom fixtures import test from the fixtures, not the base', async ({
    page,
  }) => {
    const CUSTOM = /\(\{[^)]*\b(dashboardPage|loginPage|createPatient|makeAxeBuilder|patients)\b/;
    const wrong = unflagged(await sections(page))
      .filter(([, code]) => /import \{ test, expect \} from '@playwright\/test'/.test(code))
      .filter(([, code]) => CUSTOM.test(code))
      .map(([label]) => label);
    expect(wrong).toEqual([]);
  });

  test('discouraged patterns appear in code only on flagged rows', async ({ page }) => {
    const DISCOURAGED = /waitForTimeout\(|[{,]\s*testInfo\s*\}|'John Smith'|route\.abort\(\)/;
    for (const s of await sections(page)) {
      if (s.text) continue;
      for (const [label, , code, flag] of s.rows) {
        if (DISCOURAGED.test(code)) expect(flag, `${s.id}: ${label}`).toBe(true);
      }
    }
  });

  test('version notes never name a version above the pinned Playwright', async ({ page }) => {
    // Read through the server, as the page does: specs never touch the filesystem
    const pkg = await (await page.request.get('/package.json')).json();
    const [maj, min] = pkg.devDependencies['@playwright/test']
      .replace(/^\D+/, '')
      .split('.')
      .map(Number);
    const cells = (await sections(page)).flatMap((s) => [
      s.title,
      s.tagline ?? '',
      s.note ?? '',
      s.lead ?? '',
      ...s.rows.flat(),
    ]);
    const versions = cells
      .filter((c) => typeof c === 'string')
      .flatMap((c) => [...c.matchAll(/\bv(\d+)\.(\d+)/g)].map((m) => [+m[1], +m[2], m[0]]));
    expect(versions.length).toBeGreaterThanOrEqual(2);
    for (const [a, b, text] of versions)
      expect(a * 1000 + b, text).toBeLessThanOrEqual(maj * 1000 + min);
  });

  test('every code example has balanced brackets and quotes', async ({ page }) => {
    const bad = (await sections(page))
      .filter((s) => !s.text)
      .flatMap((s) => s.rows.map((r) => [`${s.id}: ${r[0]}`, unbalanced(r[2])]))
      .filter(([, problem]) => problem !== null);
    expect(bad).toEqual([]);
  });

  test('content follows the project text rules: no dashes, real code examples', async ({
    page,
  }) => {
    for (const s of await sections(page)) {
      for (const text of [
        s.title,
        s.tagline ?? '',
        s.note ?? '',
        s.lead ?? '',
        ...s.cols,
        ...s.rows.flat().filter((c) => typeof c === 'string'),
      ]) {
        expect(text, s.id).not.toMatch(/[–—]/);
      }
      if (!s.text)
        for (const r of s.rows) expect(r[2].trim().length, r[0]).toBeGreaterThanOrEqual(20);
    }
    expect(JSON.stringify(await mindMap(page))).not.toMatch(/[–—]/);
    expect(JSON.stringify(await flow(page))).not.toMatch(/[–—]/);
  });

  test('the summary has ten rules, and every branch it names is on the map', async ({ page }) => {
    const summary = (await sections(page)).find((s) => s.id === 'summary');
    expect(summary.rows).toHaveLength(10);
    const labels = await page
      .locator('.mm-node')
      .evaluateAll((els) => els.map((el) => el.lastChild.textContent));
    const named = new Set();
    for (const [rule, , branches] of summary.rows) {
      for (const branch of branches.split(', ')) {
        expect(labels, rule).toContain(branch);
        named.add(branch);
      }
    }
    // The recap covers the whole map except the mistakes, which have their own section
    expect([...named].sort()).toEqual(labels.filter((l) => l !== 'Common mistakes').sort());
  });

  test('the basics correct the classic myths', async ({ page }) => {
    const basics = (await sections(page)).find((s) => s.id === 'basics');
    const answer = (q) => basics.rows.find((r) => r[0] === q)[1];
    expect(answer('Is testInfo a fixture?')).toMatch(/^No\./);
    expect(answer('Which scopes exist?')).toMatch(/^Two: `test`.*and `worker`/);
    expect(answer('Which scopes exist?')).toContain('setup project, not in a scope');
  });
});

/* ── COLOURS ───────────────────────────────────────────────────── */
// The dashboard palette, as pinned for the other guides, plus the map and ribbon colours
const PALETTE = [
  ['body', 'backgroundColor', 'rgb(15, 23, 42)'],
  ['.guide h1', 'color', 'rgb(226, 232, 240)'],
  ['.guide .lede', 'color', 'rgb(148, 163, 184)'],
  ['.guide .pill', 'color', 'rgb(74, 222, 128)'],
  ['.guide .pill', 'backgroundColor', 'rgba(22, 163, 74, 0.2)'],
  ['.guide #toc a', 'color', 'rgb(148, 163, 184)'],
  ['.guide h2', 'color', 'rgb(226, 232, 240)'],
  ['.guide h2 .num', 'color', 'rgb(46, 173, 51)'],
  ['.guide .note', 'color', 'rgb(148, 163, 184)'],
  ['.guide .tagline', 'color', 'rgb(226, 232, 240)'],
  ['.guide .lead-note', 'backgroundColor', 'rgb(30, 41, 59)'],
  ['.guide .lead-note strong', 'color', 'rgb(56, 189, 248)'],
  ['.guide .table-card', 'backgroundColor', 'rgb(30, 41, 59)'],
  ['.guide th', 'color', 'rgb(148, 163, 184)'],
  ['.guide td', 'color', 'rgb(203, 213, 225)'],
  ['.guide pre', 'backgroundColor', 'rgb(2, 6, 23)'],
  ['.guide code.inl', 'backgroundColor', 'rgb(2, 6, 23)'],
  ['.guide-copy', 'backgroundColor', 'rgb(56, 189, 248)'],
  ['.guide pre .tok-keyword', 'color', 'rgb(56, 189, 248)'],
  ['.guide pre .tok-string', 'color', 'rgb(74, 222, 128)'],
  ['.guide pre .tok-api', 'color', 'rgb(192, 132, 252)'],
  ['.guide pre .tok-comment', 'color', 'rgb(148, 163, 184)'],
  ['.guide pre .tok-fn', 'color', 'rgb(251, 191, 36)'],
  ['.mm-root', 'backgroundColor', 'rgb(226, 232, 240)'],
  ['.mm-g1 .mm-group-title', 'color', 'rgb(118, 186, 254)'],
  ['.mm-g2 .mm-group-title', 'color', 'rgb(62, 200, 125)'],
  ['.mm-g3 .mm-group-title', 'color', 'rgb(254, 182, 113)'],
  ['.mm-g4 .mm-group-title', 'color', 'rgb(249, 150, 169)'],
  ['.mm-g1 .mm-icon', 'stroke', 'rgb(118, 186, 254)'],
  ['.mm-g3 .mm-icon', 'stroke', 'rgb(254, 182, 113)'],
  ['.mm-heart .mm-icon', 'stroke', 'rgb(15, 23, 42)'],
  ['.mm-node', 'backgroundColor', 'rgb(30, 41, 59)'],
  ['.fx-step', 'backgroundColor', 'rgb(30, 41, 59)'],
  ['.fx-title', 'color', 'rgb(226, 232, 240)'],
  ['.fx-text', 'color', 'rgb(148, 163, 184)'],
];

test.describe('Fixtures mind map: colours', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PATH);
  });

  test('every guide element uses the dashboard palette', async ({ page }) => {
    for (const [selector, prop, value] of PALETTE) {
      const actual = await page
        .locator(selector)
        .first()
        .evaluate((el, p) => getComputedStyle(el)[p], prop);
      expect(actual, `${selector} ${prop}`).toBe(value);
    }
  });

  test('all guide text meets WCAG AA contrast (4.5:1)', async ({ page }) => {
    for (const selector of [
      '.guide h1',
      '.guide .lede',
      '.guide .pill',
      '.guide #toc a',
      '.guide h2 .num',
      '.guide .tagline',
      '.guide .note',
      '.guide .lead-note',
      '.guide .lead-note strong',
      '.guide th',
      '.guide td',
      '.guide code.inl',
      '.guide-copy',
      '.guide .foot p',
      '.guide .foot a',
      '.page-tab:not([aria-current])',
      '.page-tab[aria-current]',
      '.guide pre code',
      '.guide pre .tok-keyword',
      '.guide pre .tok-string',
      '.guide pre .tok-api',
      '.guide pre .tok-comment',
      '.guide pre .tok-fn',
      '.mm-root-title',
      '.mm-root-sub',
      '.mm-root-links a',
      '.mm-g1 .mm-group-title',
      '.mm-g2 .mm-group-title',
      '.mm-g3 .mm-group-title',
      '.mm-g4 .mm-group-title',
      '.mm-step',
      '.mm-node',
      '.mm-g1 .mm-num',
      '.mm-g2 .mm-num',
      '.mm-g3 .mm-num',
      '.mm-g4 .mm-num',
      '.mm-heart .mm-node',
      '.mm-leaves li',
      '.mm-sub',
      '.mm-g1.mm-crumb',
      '.mm-g4.mm-crumb',
      '.mm-crumb a',
      '.fx-flow-title',
      '.fx-legend > span',
      '.fx-worker .fx-scope',
      '.fx-test .fx-scope',
      '.fx-hook .fx-scope',
      '.fx-worker .fx-n',
      '.fx-title',
      '.fx-text',
      '.fx-body .fx-scope',
      '.fx-body .fx-title',
      '.fx-body .fx-text',
    ]) {
      expect(await contrastOf(page, selector), selector).toBeGreaterThanOrEqual(4.5);
    }
  });
});
