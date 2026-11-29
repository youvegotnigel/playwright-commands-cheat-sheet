import { test, expect } from '@playwright/test';
import { PAGES, fallbacks, mockBackends } from './helpers/guide.js';

test.beforeEach(async ({ page }) => {
  await mockBackends(page);
});

const COUNT = PAGES.length;
const TABS = PAGES.map((p) => p.tab);
const nav = (page) => page.getByRole('navigation', { name: 'Pages' });
const tab = (page, label) => nav(page).getByText(label, { exact: true });

// The page a tab opens: the dashboard shows its grid, a guide is named by its path
async function expectOpened(page, target) {
  if (target.path === '/') {
    await expect(page).toHaveURL(/\/(index\.html)?$/);
    await expect(page.locator('#grid')).toBeVisible();
  } else {
    await expect(page).toHaveURL(new RegExp(target.path.replace('.html', '(\\.html)?') + '$'));
    await expect(page.locator('h1')).toBeVisible();
  }
}

/* ── PAGE SWITCH ───────────────────────────────────────────────── */
test.describe('Page switch', () => {
  test('is on every page with aria-current on the current one', async ({ page }) => {
    for (const { path, tab: current } of PAGES) {
      await page.goto(path);
      const links = nav(page).getByRole('link');
      await expect(links, path).toHaveCount(COUNT);
      for (const [i, label] of TABS.entries()) {
        await expect(links.nth(i), path).toHaveAccessibleName(label);
      }
      await expect(nav(page).locator('[aria-current="page"]'), path).toHaveAccessibleName(current);
    }
  });

  // Custom line icons, one per page. The lines take the tab's text colour; one detail takes
  // the page's accent from the palette.
  test('each tab has its own decorative SVG icon with a page accent, and no emoji', async ({
    page,
  }) => {
    for (const { path } of PAGES) {
      await page.goto(path);
      await expect(page.locator('.page-switch .page-tab'), path).toHaveText(TABS);

      const icons = await page.locator('.page-tab svg.tab-icon').evaluateAll((svgs) =>
        svgs.map((svg) => ({
          hidden: svg.getAttribute('aria-hidden'),
          focusable: svg.getAttribute('focusable'),
          cls: svg.getAttribute('class'),
          markup: svg.innerHTML,
          line: getComputedStyle(svg).stroke,
          text: getComputedStyle(svg.closest('.page-tab')).color,
          accent: getComputedStyle(svg.querySelector('.accent')).stroke,
        }))
      );
      expect(icons, path).toHaveLength(COUNT);
      expect(new Set(icons.map((i) => i.markup)).size, path).toBe(COUNT);
      icons.forEach((icon, i) => {
        expect(icon.hidden, path).toBe('true');
        expect(icon.focusable, path).toBe('false');
        expect(icon.cls, path).toContain(`icon-${PAGES[i].icon}`);
        expect(icon.line, path).toBe(icon.text);
        expect(icon.accent, path).toBe(PAGES[i].accent);
      });
    }
  });

  test('tab icons take the same space, so the tabs look balanced', async ({ page }) => {
    await page.goto('/waiting.html');
    const boxes = await page
      .locator('.page-tab .tab-icon')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
    expect(boxes).toHaveLength(COUNT);
    for (const box of boxes) {
      expect(Math.abs(boxes[0].width - box.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(boxes[0].height - box.height)).toBeLessThanOrEqual(1);
    }

    const tabs = await page
      .locator('.page-tab')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    for (const height of tabs) expect(Math.abs(tabs[0] - height)).toBeLessThanOrEqual(1);
  });

  // One test per starting page: every page to every page in a single test grows with the
  // square of the page count, and with six pages it ran out of its 30s on CI WebKit
  for (const from of PAGES) {
    test(`every tab opens its page from the ${from.tab} page`, async ({ page }) => {
      for (const to of PAGES) {
        await page.goto(from.path);
        await tab(page, to.tab).click();
        await expectOpened(page, to);
      }
    });
  }

  test('navigates both ways', async ({ page }) => {
    await page.goto('/waiting.html');
    await tab(page, 'Commands').click();
    await expectOpened(page, PAGES[0]);

    await tab(page, 'Waits').click();
    await expect(page).toHaveURL(/waiting/);
    await expect(page.locator('h1')).toHaveText('Playwright Waiting Cheat Sheet');
  });

  test('does not add filter buttons to the dashboard', async ({ page }) => {
    await page.goto('/');
    const expected = await page.evaluate(() => categories.length + 3);
    await expect(page.locator('.filter-btn')).toHaveCount(expected);
  });

  test('keyboard focus shows the white focus ring on every tab', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit does not move Tab focus to links by default');
    await page.goto('/locators.html');
    const focused = () =>
      page.evaluate(() => {
        const el = document.activeElement;
        const cs = getComputedStyle(el);
        return {
          cls: el.className,
          name: el.textContent.trim(),
          ring: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
        };
      });
    const ring = 'solid 3px rgb(248, 250, 252)';
    for (const label of TABS) {
      await page.keyboard.press('Tab');
      expect(await focused(), label).toEqual({ cls: 'page-tab', name: label, ring });
    }
  });
});

/* ── CROSS-PAGE ────────────────────────────────────────────────── */
test.describe('Cross-page', () => {
  test('all pages share an identical header', async ({ page }) => {
    const headers = [];
    for (const { path } of PAGES) {
      await page.goto(path);
      headers.push(await page.locator('header').evaluate((el) => el.outerHTML));
    }
    for (const header of headers) expect(header).toBe(headers[0]);
  });

  test('the meta-bar fallbacks match on all pages', async ({ page }) => {
    const [dashboard, ...guides] = await Promise.all(PAGES.map((p) => fallbacks(page, p.path)));
    for (const guide of guides) expect(guide).toEqual(dashboard);
  });

  test('every page shows the live visitor count', async ({ page }) => {
    await page.route('**/rest/v1/visits**', (route) =>
      route.fulfill({ json: [{ total_count: 12345 }] })
    );
    for (const { path } of PAGES) {
      await page.goto(path);
      await expect(page.locator('.meta-badge.visitor-counter .k'), path).toHaveText('visitors');
      await expect(page.locator('#visitor-count-number'), path).toHaveText('12,345');
    }
  });

  // Every page carries four badges: the dashboard counts its commands, a guide shows its
  // read time in the same slot, so the bar keeps one shape across the tabs.
  test('every page shows four badges, with the page badge in the third slot', async ({ page }) => {
    for (const { path } of PAGES) {
      await page.goto(path);
      const third = path === '/' ? 'commands' : 'read time';
      await expect(page.locator('.meta-badge .k'), path).toHaveText([
        'playwright',
        'last updated',
        third,
        'visitors',
      ]);
    }
  });

  // Read time: every word a guide's SECTIONS shows (titles, taglines, notes, lead's notes,
  // headers, cells, code)
  // at 200 words a minute, rounded, never under a minute
  test('each guide shows a read time worked out from its own content', async ({ page }) => {
    for (const { path, sections } of PAGES.filter((p) => p.sections)) {
      await page.goto(path);
      const minutes = await page.evaluate((name) => {
        const text = window[name]
          .flatMap((s) => [
            s.title,
            s.tagline ?? '',
            s.note ?? '',
            s.lead ?? '',
            ...s.cols,
            ...s.rows.flatMap((r) => r.slice(0, 3)),
          ])
          .join(' ');
        return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));
      }, sections);
      await expect(page.locator('#read-time'), path).toHaveText(`${minutes} min`);
    }
  });

  test('the read time grows with the guide', async ({ page }) => {
    const times = {};
    for (const { path } of PAGES.filter((p) => p.sections)) {
      await page.goto(path);
      await expect(page.locator('#read-time'), path).toHaveText(/^\d+ min$/);
      times[path] = parseInt(await page.locator('#read-time').textContent(), 10);
    }
    // Waits is the shortest guide, and the two mind maps (API testing, fixtures) the longest
    const shortest = Math.min(...Object.values(times));
    const longest = Math.max(...Object.values(times));
    expect(times['/waiting.html']).toBe(shortest);
    expect([times['/api-testing.html'], times['/fixtures.html']]).toContain(longest);
    expect(longest).toBeGreaterThan(shortest);
  });

  test('every page falls back to the cached visitor count, dimmed, when offline', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('visitor-count-cache', '9876'));
    await page.route('**/rest/v1/visits**', (route) => route.abort());
    for (const { path } of PAGES) {
      await page.goto(path);
      const number = page.locator('#visitor-count-number');
      await expect(number, path).toHaveText('9,876');
      await expect(number, path).toHaveCSS('opacity', '0.6');
      await expect(number, path).toHaveAttribute('title', /Last known count/);
    }
  });

  test('on desktop the tabs share one row', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const { path } of PAGES) {
      await page.goto(path);
      const tops = await page
        .locator('.page-tab')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
      expect(new Set(tops).size, path).toBe(1);
    }
  });
});

/* ── PHONE LAYOUT ──────────────────────────────────────────────── */
// Below 600px the tabs wrap into at most two centred rows of equal-width pills,
// ceil(n / 2) on the first row. Four tabs make 2 + 2, five make 3 + 2, six make 3 + 3 and seven
// make 4 + 3. Seven tabs also take the two-row layout on tablets, below 900px.
async function tabRows(page) {
  return page.evaluate(() => {
    const switcher = document.querySelector('.page-switch');
    const box = switcher.getBoundingClientRect();
    const cs = getComputedStyle(switcher);
    const inner = {
      left: box.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft),
      right: box.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight),
    };
    const rows = new Map();
    for (const el of switcher.querySelectorAll('.page-tab')) {
      const r = el.getBoundingClientRect();
      const key = Math.round(r.top);
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key).push({
        left: r.left,
        right: r.right,
        width: r.width,
        clipped: el.scrollWidth > el.clientWidth,
      });
    }
    return {
      inner,
      rows: [...rows.entries()].sort((x, y) => x[0] - y[0]).map(([, tabs]) => tabs),
      sideScroll: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
}

function expectTidyRows({ inner, rows, sideScroll }, count, label) {
  expect(rows.length, label).toBeLessThanOrEqual(2);
  expect(
    rows.map((row) => row.length),
    label
  ).toEqual(count > 3 ? [Math.ceil(count / 2), Math.floor(count / 2)] : [count]);
  const widths = rows.flat().map((t) => t.width);
  for (const width of widths) expect(Math.abs(width - widths[0]), label).toBeLessThanOrEqual(1);
  for (const row of rows) {
    const gapLeft = row[0].left - inner.left;
    const gapRight = inner.right - row.at(-1).right;
    expect(Math.abs(gapLeft - gapRight), label).toBeLessThanOrEqual(1);
    for (const tab of row) expect(tab.clipped, label).toBe(false);
  }
  expect(sideScroll, label).toBe(false);
}

test.describe('Phone layout', () => {
  // Seven pills need about 860px in one row, so tablets get the same tidy two rows as phones
  for (const width of [900, 768, 640]) {
    test(`on tablets seven tabs wrap into two tidy rows (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/fixtures.html');
      expectTidyRows(await tabRows(page), COUNT, `at ${width}`);
    });
  }

  test('from 901px the seven tabs share one row, unclipped', async ({ page }) => {
    await page.setViewportSize({ width: 901, height: 900 });
    await page.goto('/fixtures.html');
    const { rows, sideScroll } = await tabRows(page);
    expect(rows.map((row) => row.length)).toEqual([COUNT]);
    for (const tab of rows[0]) expect(tab.clipped).toBe(false);
    expect(sideScroll).toBe(false);
  });

  test('on phones each of the seven pills stacks its icon over its label', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/fixtures.html');
    const stacked = await page.locator('.page-tab').evaluateAll((tabs) =>
      tabs.map((tab) => {
        const icon = tab.querySelector('.tab-icon').getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(tab.lastChild);
        return icon.bottom <= range.getBoundingClientRect().top + 1;
      })
    );
    expect(stacked).toEqual(Array(COUNT).fill(true));
  });

  for (const width of [360, 390]) {
    test(`on phones the tabs wrap into at most two centred rows (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      for (const { path } of PAGES) {
        await page.goto(path);
        expectTidyRows(await tabRows(page), COUNT, `${path} at ${width}`);
      }
    });

    test(`on phones the meta-bar is a full 2 x 2 grid on every page (${width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 740 });
      for (const { path } of PAGES) {
        await page.goto(path);
        const boxes = await page
          .locator('.meta-badge')
          .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
        const rows = new Map();
        for (const b of boxes)
          rows.set(Math.round(b.top), [...(rows.get(Math.round(b.top)) ?? []), b]);
        expect(
          [...rows.values()].map((r) => r.length),
          path
        ).toEqual([2, 2]);
        for (const b of boxes)
          expect(Math.abs(b.width - boxes[0].width), path).toBeLessThanOrEqual(1);
      }
    });

    // Removing an early tab shifts every later tab's position. WebKit did not re-match
    // :has(> .page-tab:nth-child(7)) after such a shift, so the seven-tab layout stayed on six
    // tabs (4 + 2). The tab count is now a quantity query on the tabs, which re-matches.
    test(`the phone layout follows the count when an early tab goes (${width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 740 });
      for (const { path } of PAGES) {
        await page.goto(path);
        await page.evaluate(() =>
          document.querySelector('.page-switch > .page-tab:not([aria-current])').remove()
        );
        expectTidyRows(await tabRows(page), COUNT - 1, `${path} at ${width}`);
      }
    });

    // Seven tabs fill 4 + 3; with one tab fewer the same rule gives 3 + 3
    test(`the phone layout holds with one tab fewer (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      for (const { path } of PAGES) {
        await page.goto(path);
        await page.evaluate(() => {
          const switcher = document.querySelector('.page-switch');
          [...switcher.children]
            .reverse()
            .find((t) => !t.hasAttribute('aria-current'))
            .remove();
        });
        const layout = await tabRows(page);
        expectTidyRows(layout, COUNT - 1, `${path} at ${width}`);
      }
    });
  }
});

/* ── PAGE TAB ANIMATION ────────────────────────────────────────── */
// A tab click navigates away at once, so the icon plays on arrival: the landing page's
// current tab animates after every tab click, and stays still on a plain visit.
test.describe('Page tabs: icon animation on click', () => {
  // Whether the current tab's icon is set to play, and whether any of its parts has a CSS
  // animation applied (computed style, so the check does not race the animation's end)
  const icon = (page, name) =>
    page.locator(`.page-tab[aria-current] svg.icon-${name}`).evaluate((svg) => ({
      play: svg.classList.contains('play'),
      animated: [...svg.querySelectorAll('*')].some(
        (el) => getComputedStyle(el).animationName !== 'none'
      ),
    }));
  const PLAYS = { play: true, animated: true };
  const STILL = { play: false, animated: false };
  const byIcon = (name) => PAGES.find((p) => p.icon === name);

  test('every tab click plays the icon of the page it opens', async ({ page }) => {
    await page.goto('/');
    expect(await icon(page, 'commands')).toEqual(STILL);

    for (const name of ['waiting', 'locators', 'waiting', 'waiting', 'commands']) {
      // 3rd: clicked before, plays again. 4th: the current tab, reloads and plays
      await tab(page, byIcon(name).tab).click();
      await expect(page.locator(`.page-tab[aria-current] svg.icon-${name}`)).toHaveClass(
        /\bplay\b/
      );
      expect(await icon(page, name), name).toEqual(PLAYS);
    }
  });

  test('a plain visit or reload, without a tab click, does not animate', async ({ page }) => {
    await page.goto('/');
    await tab(page, 'Selectors').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-locators')).toHaveClass(/\bplay\b/);
    await page.reload();
    expect(await icon(page, 'locators')).toEqual(STILL);
  });

  test('reduced motion: the icon never moves', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await tab(page, 'Selectors').click();
    await expect(page.locator('h1')).toHaveText('Playwright Locator Cheat Sheet');
    expect((await icon(page, 'locators')).animated).toBe(false);
  });

  test('each icon animates only its own parts', async ({ page }) => {
    const accentAnimation = (name) =>
      page
        .locator(`svg.icon-${name} .accent`)
        .first()
        .evaluate((el) => getComputedStyle(el).animationName);

    await page.goto('/');
    await tab(page, 'Async').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-async')).toHaveClass(/\bplay\b/);
    expect(await accentAnimation('async')).toBe('handoff');

    await tab(page, 'Waits').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-waiting')).toHaveClass(/\bplay\b/);
    expect(await accentAnimation('waiting')).toBe('spin-back');

    await tab(page, 'Mocks').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-mocking')).toHaveClass(/\bplay\b/);
    expect(await accentAnimation('mocking')).toBe('reply-slide');

    await tab(page, 'API Tests').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-api')).toHaveClass(/\bplay\b/);
    expect(await accentAnimation('api')).toBe('node-pop');

    await tab(page, 'Fixtures').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-fixtures')).toHaveClass(/\bplay\b/);
    expect(await accentAnimation('fixtures')).toBe('plug-in');

    await tab(page, 'Waits').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-waiting')).toHaveClass(/\bplay\b/);
    expect(await accentAnimation('waiting')).toBe('spin-back');
  });

  test('the Fixtures plug moves as one piece, about as long as the Waits icon', async ({
    page,
  }) => {
    const parts = (name, part) =>
      page
        .locator(`svg.icon-${name} ${part}`)
        .evaluateAll((els) =>
          els.map((el) => [
            getComputedStyle(el).animationName,
            parseFloat(getComputedStyle(el).animationDuration),
          ])
        );

    await page.goto('/');
    await tab(page, 'Waits').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-waiting')).toHaveClass(/\bplay\b/);
    const [[, waits]] = await parts('waiting', '.loop');

    await tab(page, 'Fixtures').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-fixtures')).toHaveClass(/\bplay\b/);
    // Prongs and body share the animation, so the plug never comes apart mid-move
    const plug = await parts('fixtures', '.plug');
    expect(plug).toHaveLength(2);
    for (const [name, seconds] of plug) {
      expect(name).toBe('plug-in');
      expect(seconds).toBeGreaterThanOrEqual(waits);
    }
    // The cable stays still
    expect(await parts('fixtures', 'path:not(.plug)')).toEqual([['none', 0]]);
  });

  test('the Mocks icon plays about as long as the Waits icon', async ({ page }) => {
    const seconds = (name, part) =>
      page
        .locator(`svg.icon-${name} ${part}`)
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).animationDuration));

    await page.goto('/');
    await tab(page, 'Waits').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-waiting')).toHaveClass(/\bplay\b/);
    const waits = await seconds('waiting', '.loop');

    await tab(page, 'Mocks').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-mocking')).toHaveClass(/\bplay\b/);
    expect(await seconds('mocking', '.reply')).toBeGreaterThanOrEqual(waits);
  });

  test('the Async icon plays about as long as the Waits icon', async ({ page }) => {
    const seconds = (name, part) =>
      page
        .locator(`svg.icon-${name} ${part}`)
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).animationDuration));

    await page.goto('/');
    await tab(page, 'Waits').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-waiting')).toHaveClass(/\bplay\b/);
    const waits = await seconds('waiting', '.loop');

    await tab(page, 'Async').click();
    await expect(page.locator('.page-tab[aria-current] svg.icon-async')).toHaveClass(/\bplay\b/);
    expect(await seconds('async', '.handoff')).toBeGreaterThanOrEqual(waits);
  });

  test('the Async arrow is one continuous stroke, so its head draws last', async ({ page }) => {
    // Dashes restart on every subpath, so a separate arrowhead would appear before the arrow
    await page.goto('/async.html');
    const d = await page.locator('.icon-async .handoff').getAttribute('d');
    expect(d.match(/M/gi)).toHaveLength(1);
  });

  test('tabs still navigate when storage is blocked', async ({ page }) => {
    await page.addInitScript(() => {
      for (const name of ['localStorage', 'sessionStorage']) {
        Object.defineProperty(window, name, {
          get: () => {
            throw new Error('blocked');
          },
        });
      }
    });
    await page.goto('/waiting.html');
    await tab(page, 'Selectors').click();
    await expect(page.locator('h1')).toHaveText('Playwright Locator Cheat Sheet');
  });
});
