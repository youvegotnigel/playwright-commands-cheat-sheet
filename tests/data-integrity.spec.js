import { test, expect } from '@playwright/test';

// Access categories which data.js exposes as a global
test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('Data integrity', () => {
  test('categories array is non-empty', async ({ page }) => {
    const count = await page.evaluate(() => categories.length);
    expect(count).toBeGreaterThan(0);
  });

  test('every category has required fields (cat, cls, color, items)', async ({ page }) => {
    const issues = await page.evaluate(() => {
      const problems = [];
      categories.forEach((cat, i) => {
        if (!cat.cat) problems.push(`categories[${i}] missing "cat"`);
        if (!cat.cls) problems.push(`categories[${i}] missing "cls"`);
        if (!cat.color) problems.push(`categories[${i}] missing "color"`);
        if (!Array.isArray(cat.items) || cat.items.length === 0)
          problems.push(`categories[${i}] missing or empty "items"`);
      });
      return problems;
    });
    expect(issues).toEqual([]);
  });

  test('every item has required fields (name, level, desc, tip, docs, code)', async ({ page }) => {
    const issues = await page.evaluate(() => {
      const required = ['name', 'level', 'desc', 'tip', 'docs', 'code'];
      const problems = [];
      categories.forEach((cat) => {
        cat.items.forEach((item) => {
          required.forEach((field) => {
            if (!item[field])
              problems.push(`"${item.name || '?'}" in "${cat.cat}" is missing "${field}"`);
          });
        });
      });
      return problems;
    });
    expect(issues).toEqual([]);
  });

  test('every item level is one of: beginner | intermediate | advanced', async ({ page }) => {
    const invalid = await page.evaluate(() => {
      const valid = new Set(['beginner', 'intermediate', 'advanced']);
      const bad = [];
      categories.forEach((cat) => {
        cat.items.forEach((item) => {
          if (!valid.has(item.level)) bad.push(`"${item.name}" has invalid level: "${item.level}"`);
        });
      });
      return bad;
    });
    expect(invalid).toEqual([]);
  });

  test('every item docs URL starts with https://', async ({ page }) => {
    const invalid = await page.evaluate(() => {
      const bad = [];
      categories.forEach((cat) => {
        cat.items.forEach((item) => {
          if (!item.docs.startsWith('https://'))
            bad.push(`"${item.name}" has invalid docs URL: "${item.docs}"`);
        });
      });
      return bad;
    });
    expect(invalid).toEqual([]);
  });

  test('no duplicate command names within a category', async ({ page }) => {
    const duplicates = await page.evaluate(() => {
      const dupes = [];
      categories.forEach((cat) => {
        const seen = new Set();
        cat.items.forEach((item) => {
          if (seen.has(item.name)) dupes.push(`Duplicate "${item.name}" in category "${cat.cat}"`);
          seen.add(item.name);
        });
      });
      return dupes;
    });
    expect(duplicates).toEqual([]);
  });

  test('no duplicate command names across all categories', async ({ page }) => {
    const duplicates = await page.evaluate(() => {
      const seen = new Set();
      const dupes = [];
      categories.forEach((cat) => {
        cat.items.forEach((item) => {
          if (seen.has(item.name)) dupes.push(`"${item.name}" appears in more than one category`);
          seen.add(item.name);
        });
      });
      return dupes;
    });
    expect(duplicates).toEqual([]);
  });

  test('no field value is blank or whitespace only', async ({ page }) => {
    const issues = await page.evaluate(() => {
      const required = ['name', 'level', 'desc', 'tip', 'docs', 'code'];
      const problems = [];
      categories.forEach((cat) => {
        cat.items.forEach((item) => {
          required.forEach((field) => {
            if (typeof item[field] === 'string' && item[field].trim() === '')
              problems.push(`"${item.name}" in "${cat.cat}" has blank "${field}"`);
          });
        });
      });
      return problems;
    });
    expect(issues).toEqual([]);
  });

  test('all docs URLs point to playwright.dev', async ({ page }) => {
    const invalid = await page.evaluate(() => {
      const bad = [];
      categories.forEach((cat) => {
        cat.items.forEach((item) => {
          if (!item.docs.includes('playwright.dev'))
            bad.push(`"${item.name}" docs URL does not point to playwright.dev: "${item.docs}"`);
        });
      });
      return bad;
    });
    expect(invalid).toEqual([]);
  });

  test('all code snippets are non-trivial (at least 20 characters)', async ({ page }) => {
    const issues = await page.evaluate(() => {
      const bad = [];
      categories.forEach((cat) => {
        cat.items.forEach((item) => {
          if (item.code.trim().length < 20)
            bad.push(`"${item.name}" has a suspiciously short code snippet: "${item.code.trim()}"`);
        });
      });
      return bad;
    });
    expect(issues).toEqual([]);
  });

  test('all category colors are valid hex codes', async ({ page }) => {
    const invalid = await page.evaluate(() => {
      const hexPattern = /^#[0-9a-fA-F]{6}$/;
      const bad = [];
      categories.forEach((cat) => {
        if (!hexPattern.test(cat.color))
          bad.push(`Category "${cat.cat}" has invalid color: "${cat.color}"`);
      });
      return bad;
    });
    expect(invalid).toEqual([]);
  });

  test('no field contains an em-dash or en-dash (use periods, commas, or hyphens)', async ({
    page,
  }) => {
    const offenders = await page.evaluate(() => {
      const fields = ['name', 'level', 'desc', 'tip', 'docs', 'code'];
      const bad = [];
      categories.forEach((cat) => {
        cat.items.forEach((item) => {
          fields.forEach((field) => {
            const value = item[field];
            if (typeof value !== 'string') return;
            if (value.includes('—'))
              bad.push(`"${item.name}" in "${cat.cat}" has an em-dash in "${field}"`);
            if (value.includes('–'))
              bad.push(`"${item.name}" in "${cat.cat}" has an en-dash in "${field}"`);
          });
        });
      });
      return bad;
    });
    expect(offenders).toEqual([]);
  });
});

test.describe('test.info() entry', () => {
  test('test.info() exists in the Setup category', async ({ page }) => {
    const found = await page.evaluate(() => {
      const setup = categories.find((c) => c.cat === 'Setup');
      return setup ? setup.items.some((i) => i.name === 'test.info()') : false;
    });
    expect(found).toBe(true);
  });

  test('test.info() has level intermediate', async ({ page }) => {
    const level = await page.evaluate(() => {
      const setup = categories.find((c) => c.cat === 'Setup');
      return setup?.items.find((i) => i.name === 'test.info()')?.level;
    });
    expect(level).toBe('intermediate');
  });

  test('test.info() docs URL points to the TestInfo class', async ({ page }) => {
    const docs = await page.evaluate(() => {
      const setup = categories.find((c) => c.cat === 'Setup');
      return setup?.items.find((i) => i.name === 'test.info()')?.docs ?? '';
    });
    expect(docs).toBe('https://playwright.dev/docs/api/class-testinfo');
  });

  test('test.info() code covers key properties and methods', async ({ page }) => {
    const code = await page.evaluate(() => {
      const setup = categories.find((c) => c.cat === 'Setup');
      return setup?.items.find((i) => i.name === 'test.info()')?.code ?? '';
    });
    expect(code).toContain('title');
    expect(code).toContain('retry');
    expect(code).toContain('outputDir');
    expect(code).toContain('setTimeout');
    expect(code).toContain('attach');
  });

  test('test.info() tip clarifies that testInfo and test.info() are identical', async ({
    page,
  }) => {
    const tip = await page.evaluate(() => {
      const setup = categories.find((c) => c.cat === 'Setup');
      return setup?.items.find((i) => i.name === 'test.info()')?.tip ?? '';
    });
    expect(tip).toContain('testInfo');
    expect(tip.toLowerCase()).toContain('identical');
  });

  test('afterEach() tip mentions testInfo === test.info() equivalence', async ({ page }) => {
    const tip = await page.evaluate(() => {
      const setup = categories.find((c) => c.cat === 'Setup');
      return setup?.items.find((i) => i.name === 'afterEach()')?.tip ?? '';
    });
    expect(tip).toContain('testInfo');
    expect(tip).toContain('test.info()');
  });
});

test.describe('consoleMessages() entry', () => {
  test('consoleMessages() exists in the Utility category', async ({ page }) => {
    const found = await page.evaluate(() => {
      const utility = categories.find((c) => c.cat === 'Utility');
      return utility ? utility.items.some((i) => i.name === 'consoleMessages()') : false;
    });
    expect(found).toBe(true);
  });

  test('consoleMessages() has level intermediate', async ({ page }) => {
    const level = await page.evaluate(() => {
      const utility = categories.find((c) => c.cat === 'Utility');
      return utility?.items.find((i) => i.name === 'consoleMessages()')?.level;
    });
    expect(level).toBe('intermediate');
  });

  test('consoleMessages() code covers consoleMessages() and type()', async ({ page }) => {
    const code = await page.evaluate(() => {
      const utility = categories.find((c) => c.cat === 'Utility');
      return utility?.items.find((i) => i.name === 'consoleMessages()')?.code ?? '';
    });
    expect(code).toContain('consoleMessages()');
    expect(code).toContain('type()');
  });
});

test.describe('pageErrors() entry', () => {
  test('pageErrors() exists in the Utility category', async ({ page }) => {
    const found = await page.evaluate(() => {
      const utility = categories.find((c) => c.cat === 'Utility');
      return utility ? utility.items.some((i) => i.name === 'pageErrors()') : false;
    });
    expect(found).toBe(true);
  });

  test('pageErrors() has level intermediate', async ({ page }) => {
    const level = await page.evaluate(() => {
      const utility = categories.find((c) => c.cat === 'Utility');
      return utility?.items.find((i) => i.name === 'pageErrors()')?.level;
    });
    expect(level).toBe('intermediate');
  });

  test('pageErrors() code covers pageErrors() and toHaveLength', async ({ page }) => {
    const code = await page.evaluate(() => {
      const utility = categories.find((c) => c.cat === 'Utility');
      return utility?.items.find((i) => i.name === 'pageErrors()')?.code ?? '';
    });
    expect(code).toContain('pageErrors()');
    expect(code).toContain('toHaveLength');
  });
});

test.describe('expect.configure() entry', () => {
  test('expect.configure() exists in the Assertions category', async ({ page }) => {
    const found = await page.evaluate(() => {
      const assertions = categories.find((c) => c.cat === 'Assertions');
      return assertions ? assertions.items.some((i) => i.name === 'expect.configure()') : false;
    });
    expect(found).toBe(true);
  });

  test('expect.configure() has level advanced', async ({ page }) => {
    const level = await page.evaluate(() => {
      const assertions = categories.find((c) => c.cat === 'Assertions');
      return assertions?.items.find((i) => i.name === 'expect.configure()')?.level;
    });
    expect(level).toBe('advanced');
  });

  test('expect.configure() docs URL points to the expectconfigure section', async ({ page }) => {
    const docs = await page.evaluate(() => {
      const assertions = categories.find((c) => c.cat === 'Assertions');
      return assertions?.items.find((i) => i.name === 'expect.configure()')?.docs ?? '';
    });
    expect(docs).toBe('https://playwright.dev/docs/test-assertions#expectconfigure');
  });

  test('expect.configure() code covers timeout and soft defaults', async ({ page }) => {
    const code = await page.evaluate(() => {
      const assertions = categories.find((c) => c.cat === 'Assertions');
      return assertions?.items.find((i) => i.name === 'expect.configure()')?.code ?? '';
    });
    expect(code).toContain('expect.configure(');
    expect(code).toContain('timeout');
    expect(code).toContain('soft');
  });
});

test.describe('Playwright 1.62 entries', () => {
  test('locator.waitForFunction() exists in the Query category as intermediate', async ({
    page,
  }) => {
    const entry = await page.evaluate(() => {
      const query = categories.find((c) => c.cat === 'Query');
      return query?.items.find((i) => i.name === 'locator.waitForFunction()') ?? null;
    });
    expect(entry).not.toBeNull();
    expect(entry.level).toBe('intermediate');
    expect(entry.docs).toBe(
      'https://playwright.dev/docs/api/class-locator#locator-wait-for-function'
    );
  });

  test('locator.waitForFunction() code calls the method on a locator', async ({ page }) => {
    const code = await page.evaluate(() => {
      const query = categories.find((c) => c.cat === 'Query');
      return query?.items.find((i) => i.name === 'locator.waitForFunction()')?.code ?? '';
    });
    expect(code).toContain('.waitForFunction(');
    // The element is the first argument, which is what distinguishes it from
    // page.waitForFunction().
    expect(code).toContain('el');
  });

  test("scroll: 'none' option exists in the Action category as advanced", async ({ page }) => {
    const entry = await page.evaluate(() => {
      const action = categories.find((c) => c.cat === 'Action');
      return action?.items.find((i) => i.name === "scroll: 'none' option") ?? null;
    });
    expect(entry).not.toBeNull();
    expect(entry.level).toBe('advanced');
  });

  test("scroll option code shows both 'none' and the 'auto' default", async ({ page }) => {
    const code = await page.evaluate(() => {
      const action = categories.find((c) => c.cat === 'Action');
      return action?.items.find((i) => i.name === "scroll: 'none' option")?.code ?? '';
    });
    expect(code).toContain("scroll: 'none'");
    expect(code).toContain("scroll: 'auto'");
  });

  test('apiResponse.timing() exists in the API category as advanced', async ({ page }) => {
    const entry = await page.evaluate(() => {
      const api = categories.find((c) => c.cat === 'API');
      return api?.items.find((i) => i.name === 'apiResponse.timing()') ?? null;
    });
    expect(entry).not.toBeNull();
    expect(entry.level).toBe('advanced');
    expect(entry.docs).toBe(
      'https://playwright.dev/docs/api/class-apiresponse#api-response-timing'
    );
  });

  test('apiResponse.timing() code reads timing milestones and guards -1', async ({ page }) => {
    const code = await page.evaluate(() => {
      const api = categories.find((c) => c.cat === 'API');
      return api?.items.find((i) => i.name === 'apiResponse.timing()')?.code ?? '';
    });
    expect(code).toContain('.timing()');
    expect(code).toContain('responseStart');
    // Unavailable values come back as -1, so the example must show the guard.
    expect(code).toContain('-1');
  });

  test('WebAuthn passkeys entry notes v1.62 storage state persistence', async ({ page }) => {
    const tip = await page.evaluate(() => {
      const patterns = categories.find((c) => c.cat === 'Patterns');
      return patterns?.items.find((i) => i.name === 'WebAuthn passkeys')?.tip ?? '';
    });
    expect(tip).toContain('storageState');
    expect(tip).toContain('v1.62');
  });
});

test.describe('Playwright 1.64 entries', () => {
  const itemIn = (page, cat, name) =>
    page.evaluate(
      ([c, n]) => categories.find((x) => x.cat === c)?.items.find((i) => i.name === n) ?? null,
      [cat, name]
    );

  const added = [
    ['Query', 'locator.within()', 'intermediate'],
    ['Query', 'page.getByRef()', 'advanced'],
    ['API', 'request.addCookies() / cookies()', 'intermediate'],
    ['Config', 'projects (default)', 'intermediate'],
    ['Config', 'video options (fps, action styles)', 'advanced'],
    ['CLI', '--shuffle', 'intermediate'],
    ['Utility', 'page.webmcp', 'advanced'],
  ];

  for (const [cat, name, level] of added) {
    test(`"${name}" exists in ${cat} at level ${level} and is tagged v1.64`, async ({ page }) => {
      const entry = await itemIn(page, cat, name);
      expect(entry).not.toBeNull();
      expect(entry.level).toBe(level);
      expect(`${entry.desc} ${entry.tip}`).toContain('v1.64');
    });
  }

  test('locator.within() shows that nth() resolves per parent', async ({ page }) => {
    const { code, tip } = await itemIn(page, 'Query', 'locator.within()');
    expect(code).toContain('.within(');
    expect(code).toContain('.nth(2).within(');
    expect(tip).toContain('each parent');
  });

  test("page.getByRef() takes its ref from an 'ai' mode aria snapshot", async ({ page }) => {
    const { code } = await itemIn(page, 'Query', 'page.getByRef()');
    expect(code).toContain("ariaSnapshot({ mode: 'ai' })");
    expect(code).toContain("getByRef('e2')");
  });

  test('request cookie entry covers add, read and clear', async ({ page }) => {
    const { code } = await itemIn(page, 'API', 'request.addCookies() / cookies()');
    expect(code).toContain('request.addCookies(');
    expect(code).toContain('request.cookies(');
    expect(code).toContain('request.clearCookies(');
  });

  test('projects (default) opts a project out and shows how to select it', async ({ page }) => {
    const { code } = await itemIn(page, 'Config', 'projects (default)');
    expect(code).toContain('default: false');
    expect(code).toContain('--project=');
  });

  test('video options use style, not the deprecated fontSize option', async ({ page }) => {
    const { code } = await itemIn(page, 'Config', 'video options (fps, action styles)');
    expect(code).toContain('fps:');
    expect(code).toContain('style: {');
    expect(code).not.toMatch(/fontSize\s*:/);
  });

  test('--shuffle shows how to reproduce a run from its seed', async ({ page }) => {
    const { code } = await itemIn(page, 'CLI', '--shuffle');
    expect(code).toMatch(/--shuffle \d+/);
  });

  test('page.webmcp enables the Chromium flag and calls a tool', async ({ page }) => {
    const { code } = await itemIn(page, 'Utility', 'page.webmcp');
    expect(code).toContain('--enable-features=WebMCP');
    expect(code).toContain('page.webmcp.tools()');
    expect(code).toContain('page.webmcp.callTool(');
  });

  test('--update-snapshots documents the bare-flag default and the v1.64 missing mode', async ({
    page,
  }) => {
    const entry = await itemIn(page, 'CLI', '--update-snapshots');
    expect(entry.desc).toContain('changed');
    expect(entry.code).toContain('--update-snapshots=missing');
    expect(entry.tip).toContain('v1.64');
  });

  test('test() locks shows the v1.64 describe.configure({ lock }) form', async ({ page }) => {
    const { code } = await itemIn(page, 'Setup', 'test() locks');
    expect(code).toContain("test.describe.configure({ lock: 'user-settings' })");
  });
});

test.describe('Playwright 1.65 entries', () => {
  const itemIn = (page, cat, name) =>
    page.evaluate(
      ([c, n]) => categories.find((x) => x.cat === c)?.items.find((i) => i.name === n) ?? null,
      [cat, name]
    );

  const added = [
    ['Setup', 'test.fail()', 'intermediate'],
    ['Setup', 'test() locks (-exclusive-)', 'advanced'],
    ['Config', 'reporter (failures, onlyFailures)', 'intermediate'],
    ['CLI', 'bunx --bun playwright test', 'advanced'],
    ['CLI', 'clear-cache', 'intermediate'],
    ['Utility', 'cdpSession.send()', 'advanced'],
  ];

  for (const [cat, name, level] of added) {
    test(`"${name}" exists in ${cat} at level ${level} and is tagged v1.65`, async ({ page }) => {
      const entry = await itemIn(page, cat, name);
      expect(entry).not.toBeNull();
      expect(entry.level).toBe(level);
      expect(`${entry.desc} ${entry.tip}`).toContain('v1.65');
    });
  }

  // v1.65 lets test.skip/fixme/fail/slow take a description alone.
  const descriptionOnly = [
    ['test.skip()', "test.skip('Not implemented yet')"],
    ['test.fixme()', "test.fixme('Refunds crash"],
    ['test.fail()', "test.fail('Contrast bug"],
    ['test.slow()', "test.slow('Renders a 50 MB export')"],
  ];

  for (const [name, call] of descriptionOnly) {
    test(`${name} shows the v1.65 description-only call`, async ({ page }) => {
      const { code } = await itemIn(page, 'Setup', name);
      expect(code).toContain(call);
    });
  }

  test('the exclusive lock uses the built-in -exclusive- name', async ({ page }) => {
    const { code } = await itemIn(page, 'Setup', 'test() locks (-exclusive-)');
    expect(code).toContain("{ lock: '-exclusive-' }");
  });

  test('the failures reporter entry pairs it with onlyFailures', async ({ page }) => {
    const { code } = await itemIn(page, 'Config', 'reporter (failures, onlyFailures)');
    expect(code).toContain("['failures']");
    expect(code).toContain("['html', { onlyFailures: true }]");
  });

  test('--reporter lists the failures reporter', async ({ page }) => {
    const { code } = await itemIn(page, 'CLI', '--reporter');
    expect(code).toContain('--reporter=failures');
  });

  test('the Bun entry keeps the required --bun flag', async ({ page }) => {
    const { code, tip } = await itemIn(page, 'CLI', 'bunx --bun playwright test');
    expect(code).toContain('bunx --bun playwright test');
    expect(tip).toContain('still runs on Node.js');
  });

  test('clear-cache shows PLAYWRIGHT_TRANSFORM_CACHE_DIR', async ({ page }) => {
    const { code } = await itemIn(page, 'CLI', 'clear-cache');
    expect(code).toContain('npx playwright clear-cache');
    expect(code).toContain('PLAYWRIGHT_TRANSFORM_CACHE_DIR=');
  });

  test('cdpSession.send() passes options as the third argument', async ({ page }) => {
    const { code } = await itemIn(page, 'Utility', 'cdpSession.send()');
    expect(code).toContain('newCDPSession(page)');
    expect(code).toContain("send('Performance.enable', undefined, { timeout: 5000 })");
    expect(code).toContain('signal: AbortSignal.timeout(');
  });

  test('Page Object Model assigns locators in the constructor', async ({ page }) => {
    const { code, tip } = await itemIn(page, 'Patterns', 'Page Object Model');
    expect(code).toContain("this.submit = page.getByRole('button'");
    // A field initializer that reads this.page throws under useDefineForClassFields.
    expect(code).not.toMatch(/^\s*(readonly\s+)?\w+\s*=\s*this\.page\./m);
    expect(tip).toContain('useDefineForClassFields');
  });

  test('--pass-with-no-tests no longer says an empty shard needs the flag', async ({ page }) => {
    const { code, tip } = await itemIn(page, 'CLI', '--pass-with-no-tests');
    expect(code).not.toContain('Safe to use when the last shard might be empty');
    expect(tip).toContain('an empty shard passes');
  });

  test('--shard points at the merge-reports command, not a flag', async ({ page }) => {
    const { tip } = await itemIn(page, 'CLI', '--shard');
    expect(tip).not.toContain('--merge-reports');
    expect(tip).toContain('npx playwright merge-reports');
  });

  test('request.get() shows params appending to the existing query', async ({ page }) => {
    const { code } = await itemIn(page, 'API', 'request.get()');
    expect(code).toContain("request.get('/api/users?role=admin', { params: 'page=2' })");
    expect(code).toContain('/api/users?role=admin&page=2');
  });

  // Actions that wait for "not inert" since v1.65, per playwright.dev/docs/actionability.
  for (const name of [
    'click()',
    'dblclick()',
    'check()',
    'uncheck()',
    'tap()',
    'fill()',
    'clear()',
    'selectOption()',
  ]) {
    test(`${name} tip notes the v1.65 not-inert wait`, async ({ page }) => {
      const { tip } = await itemIn(page, 'Action', name);
      expect(tip).toMatch(/Since v1\.65 .*not inert/);
    });
  }
});

test.describe('Playwright 1.66 entries', () => {
  const itemIn = (page, cat, name) =>
    page.evaluate(
      ([c, n]) => categories.find((x) => x.cat === c)?.items.find((i) => i.name === n) ?? null,
      [cat, name]
    );

  const added = [
    ['Config', 'retryStrategy', 'intermediate'],
    ['Config', 'locateOnlyVisible', 'intermediate'],
    ['Config', 'projects (webServer)', 'advanced'],
    ['Config', 'reporter (junit addFileAttribute, fileRoot)', 'advanced'],
    ['Tracing & Debugging', 'page.screencast.start() / stop()', 'advanced'],
    ['Utility', 'chromium.connectOverCDP()', 'advanced'],
    ['Patterns', 'context.newPage() (background)', 'intermediate'],
  ];

  for (const [cat, name, level] of added) {
    test(`"${name}" exists in ${cat} at level ${level} and is tagged v1.66`, async ({ page }) => {
      const entry = await itemIn(page, cat, name);
      expect(entry).not.toBeNull();
      expect(entry.level).toBe(level);
      expect(`${entry.desc} ${entry.tip}`).toContain('v1.66');
    });
  }

  test('retries shows the v1.66 rule list, keyed by count and condition', async ({ page }) => {
    const { code, tip } = await itemIn(page, 'Config', 'retries');
    expect(code).toContain(
      '{ count: 3, condition: /Target crashed|worker process exited unexpectedly/ }'
    );
    // The rule-list form only shipped on TestConfig/TestProject, not describe.configure
    expect(tip).toContain(
      'test.describe.configure({ retries }) is still typed as a plain number in 1.66.0'
    );
  });

  test('retryStrategy adds the v1.66 deferred value alongside the older ones', async ({ page }) => {
    const { code, desc } = await itemIn(page, 'Config', 'retryStrategy');
    expect(code).toContain("retryStrategy: 'deferred'");
    expect(desc).toContain('v1.62');
    expect(desc).toContain('v1.66');
  });

  test('locateOnlyVisible shows the config option and the visible-only count', async ({ page }) => {
    const { code } = await itemIn(page, 'Config', 'locateOnlyVisible');
    expect(code).toContain('locateOnlyVisible: true');
    expect(code).toContain('toHaveCount(2)');
  });

  test('projects (webServer) shows a per-project server that production never starts', async ({
    page,
  }) => {
    const { code } = await itemIn(page, 'Config', 'projects (webServer)');
    expect(code).toContain("name: 'local'");
    expect(code).toContain("name: 'production'");
    // Only the 'local' project declares its own webServer
    expect(code.match(/webServer:/g)).toHaveLength(1);
  });

  test('the junit addFileAttribute entry pairs it with fileRoot', async ({ page }) => {
    const { code } = await itemIn(page, 'Config', 'reporter (junit addFileAttribute, fileRoot)');
    expect(code).toContain('addFileAttribute: true');
    expect(code).toContain("fileRoot: '.'");
  });

  test('page.screencast.start() / stop() shows the v1.66 mp4 path and the older webm form', async ({
    page,
  }) => {
    const { code, desc } = await itemIn(
      page,
      'Tracing & Debugging',
      'page.screencast.start() / stop()'
    );
    expect(code).toContain("path: 'video.mp4'");
    expect(code).toContain("path: 'video.webm'");
    expect(desc).toContain('v1.59');
  });

  test('chromium.connectOverCDP() shows the v1.66 extension and remote-debugging URL forms', async ({
    page,
  }) => {
    const { code, tip } = await itemIn(page, 'Utility', 'chromium.connectOverCDP()');
    expect(code).toContain("connectOverCDP('extension://chrome'");
    expect(code).toContain("connectOverCDP('remote-debugging://msedge')");
    expect(tip).toContain('not for CI');
  });

  test('context.newPage() (background) keeps the active tab focused', async ({ page }) => {
    const { code } = await itemIn(page, 'Patterns', 'context.newPage() (background)');
    expect(code).toContain('context.newPage({ background: true })');
  });

  test('locator.waitForFunction() tip notes the v1.66 awaited predicate', async ({ page }) => {
    const { tip } = await itemIn(page, 'Query', 'locator.waitForFunction()');
    expect(tip).toMatch(/Since v1\.66 a predicate that returns a promise is awaited/);
  });

  test('getByRole() and getByLabel() note their v1.66 accessible-name changes', async ({
    page,
  }) => {
    const role = await itemIn(page, 'Query', 'getByRole()');
    const label = await itemIn(page, 'Query', 'getByLabel()');
    expect(role.tip).toContain('Since v1.66 an option or optgroup');
    expect(label.tip).toContain(
      'Since v1.66 an associated label also resolves to a form-associated custom element'
    );
  });

  test('page.getByRef() tip notes the v1.66 relative link and baseURI change', async ({ page }) => {
    const { tip } = await itemIn(page, 'Query', 'page.getByRef()');
    expect(tip).toContain('Since v1.66 the ai snapshot shortens link URLs');
  });

  test('aria snapshot entries note the v1.66 [required] flag', async ({ page }) => {
    const matcher = await itemIn(page, 'Accessibility', 'toMatchAriaSnapshot()');
    const live = await itemIn(page, 'Accessibility', 'locator.ariaSnapshot()');
    expect(matcher.code).toContain('[required]');
    expect(matcher.tip).toContain('Since v1.66');
    expect(live.tip).toContain('Since v1.66');
  });

  test('request.addCookies() / cookies() notes the v1.66 RFC 6265 default path', async ({
    page,
  }) => {
    const { tip } = await itemIn(page, 'API', 'request.addCookies() / cookies()');
    expect(tip).toContain('/api instead of /api/');
  });

  test('test() locks shows testInfo.locks for introspection', async ({ page }) => {
    const { code, tip } = await itemIn(page, 'Setup', 'test() locks');
    expect(code).toContain('testInfo.locks');
    expect(tip).toContain('Since v1.66 testInfo.locks lists the locks declared for the test');
  });
});

test.describe('Component Testing uses the stories model', () => {
  // The @playwright/experimental-ct-* packages are removed. Only the migration
  // entry may still show them, as its "before" half.
  const MIGRATION = 'Migrating from experimental-ct';

  test('no entry outside the migration guide imports an experimental-ct package', async ({
    page,
  }) => {
    const offenders = await page.evaluate(
      (migration) =>
        categories
          .find((c) => c.cat === 'Component Testing')
          .items.filter((i) => i.name !== migration && i.code.includes('experimental-ct'))
          .map((i) => i.name),
      MIGRATION
    );
    expect(offenders).toEqual([]);
  });

  test('mount() and update() take a story id and plain props, never JSX', async ({ page }) => {
    const offenders = await page.evaluate(
      (migration) =>
        categories
          .find((c) => c.cat === 'Component Testing')
          .items.filter((i) => i.name !== migration && /(mount|update)\(\s*</.test(i.code))
          .map((i) => i.name),
      MIGRATION
    );
    expect(offenders).toEqual([]);
  });

  test('the migration entry maps the old JSX mount to a story id', async ({ page }) => {
    const code = await page.evaluate(
      (migration) =>
        categories
          .find((c) => c.cat === 'Component Testing')
          .items.find((i) => i.name === migration)?.code ?? '',
      MIGRATION
    );
    expect(code).toContain("from '@playwright/experimental-ct-react'");
    expect(code).toContain("from '@playwright/test'");
    expect(code).toMatch(/mount\('components\/[^']+'/);
  });
});

test.describe('Reorganized categories', () => {
  // Helper: return the list of category names that contain a command.
  const homesOf = (page, name) =>
    page.evaluate(
      (cmd) => categories.filter((c) => c.items.some((i) => i.name === cmd)).map((c) => c.cat),
      name
    );

  const namesIn = (page, cat) =>
    page.evaluate(
      (name) => categories.find((c) => c.cat === name)?.items.map((i) => i.name) ?? [],
      cat
    );

  const newCategories = [
    'Network & Mocking',
    'Clock & Time',
    'Fixtures',
    'Tracing & Debugging',
    'Component Testing',
    'Media & Audio',
  ];

  for (const cat of newCategories) {
    test(`category "${cat}" exists with at least one item`, async ({ page }) => {
      const count = await page.evaluate(
        (name) => categories.find((c) => c.cat === name)?.items.length ?? 0,
        cat
      );
      expect(count).toBeGreaterThan(0);
    });
  }

  /* ── Moved tiles: now in the new home, and removed from the old one ── */
  // Each entry asserts the command resolves to exactly one category (its new
  // home), which simultaneously proves it was removed from where it used to live.
  const moves = [
    // From API -> Network & Mocking
    { name: 'route()', to: 'Network & Mocking' },
    { name: 'route.fulfill()', to: 'Network & Mocking' },
    { name: 'route.abort()', to: 'Network & Mocking' },
    { name: 'route.continue()', to: 'Network & Mocking' },
    { name: 'route.fetch()', to: 'Network & Mocking' },
    { name: 'waitForResponse()', to: 'Network & Mocking' },
    { name: 'waitForRequest()', to: 'Network & Mocking' },
    { name: 'page.unroute()', to: 'Network & Mocking' },
    { name: 'context.route()', to: 'Network & Mocking' },
    { name: 'routeFromHAR()', to: 'Network & Mocking' },
    // From Utility -> Tracing & Debugging
    { name: 'pause()', to: 'Tracing & Debugging' },
    // From Config -> Tracing & Debugging
    { name: 'trace', to: 'Tracing & Debugging' },
    // From CLI -> Tracing & Debugging
    { name: '--debug', to: 'Tracing & Debugging' },
    { name: 'show-trace', to: 'Tracing & Debugging' },
    { name: 'codegen', to: 'Tracing & Debugging' },
    { name: '--trace', to: 'Tracing & Debugging' },
    // From Setup -> Fixtures
    { name: 'test.extend()', to: 'Fixtures' },
  ];

  for (const { name, to } of moves) {
    test(`"${name}" lives only in "${to}"`, async ({ page }) => {
      expect(await homesOf(page, name)).toEqual([to]);
    });
  }

  // Still an exhaustive list, so unrelated entries cannot drift back into this
  // category. apiResponse.timing() was added deliberately for Playwright v1.62
  // (it reads the response returned by these same request.* calls), and the
  // request cookie jar for v1.64 (it feeds those same calls). The coverage audit added
  // request.head(), the response readers before timing, and dispose() last, since it ends
  // the context the others use.
  test('the API category holds the request.* commands plus responses, cookies and dispose', async ({
    page,
  }) => {
    const names = await namesIn(page, 'API');
    expect(names).toEqual([
      'request.get()',
      'request.post()',
      'request.put()',
      'request.patch()',
      'request.delete()',
      'request.head()',
      'apiResponse.ok() / status()',
      'apiResponse.headersArray()',
      'apiResponse.timing()',
      'request.addCookies() / cookies()',
      'apiRequestContext.dispose()',
    ]);
  });

  test('"page.clock" was split into methods and no longer exists as an entry', async ({ page }) => {
    expect(await homesOf(page, 'page.clock')).toEqual([]);
  });

  /* ── New tiles: every newly-added command is present in its category ── */
  const expectedCommands = {
    'Network & Mocking': [
      'Block resources by type', // new
      'requests()', // new (v1.56)
      'context.setOffline()', // new
      'page.routeWebSocket()', // new (v1.48)
      'WebSocketRoute.connectToServer()', // new
    ],
    'Clock & Time': [
      'clock.install()',
      'clock.setFixedTime()',
      'clock.setSystemTime()',
      'clock.runFor()',
      'clock.fastForward()',
      'clock.pauseAt()',
      'clock.resume()',
    ],
    Fixtures: [
      'test.extend()',
      'Fixture setup & teardown',
      'Worker-scoped fixture',
      'Auto fixture',
      'Override a built-in fixture',
      'Option fixtures',
    ],
    'Tracing & Debugging': [
      'context.tracing.start()', // new
      'tracing.startChunk()', // new
    ],
    'Component Testing': [
      'Setup (stories model)',
      'Writing a story',
      'mount()',
      'Passing props',
      'Component events',
      'component.update()',
      'component.unmount()',
      'Asserting on a component',
      'Network mocking in component tests',
      'Migrating from experimental-ct',
    ],
    'Media & Audio': [
      'Assert audio is playing',
      'audio.currentTime advances',
      'Assert audio is muted',
      'AnalyserNode peak amplitude',
      'WebRTC audio via getStats()',
    ],
  };

  for (const [cat, commands] of Object.entries(expectedCommands)) {
    test(`"${cat}" contains its expected commands`, async ({ page }) => {
      const names = await namesIn(page, cat);
      expect(names).toEqual(expect.arrayContaining(commands));
    });
  }

  test('Network & Mocking requests() example uses the v1.56 method', async ({ page }) => {
    const code = await page.evaluate(() => {
      const net = categories.find((c) => c.cat === 'Network & Mocking');
      return net?.items.find((i) => i.name === 'requests()')?.code ?? '';
    });
    expect(code).toContain('page.requests()');
  });

  test('Network & Mocking WebSocket examples use the real API', async ({ page }) => {
    const { wsCode, serverCode } = await page.evaluate(() => {
      const items = categories.find((c) => c.cat === 'Network & Mocking')?.items ?? [];
      return {
        wsCode: items.find((i) => i.name === 'page.routeWebSocket()')?.code ?? '',
        serverCode: items.find((i) => i.name === 'WebSocketRoute.connectToServer()')?.code ?? '',
      };
    });
    expect(wsCode).toContain('routeWebSocket');
    expect(wsCode).toContain('ws.send(');
    expect(serverCode).toContain('connectToServer()');
  });
});

test.describe('Media & Audio entries', () => {
  // Helper: fetch one item out of the Media & Audio category by name.
  const itemIn = (page, cat, name) =>
    page.evaluate(
      ([c, n]) => categories.find((x) => x.cat === c)?.items.find((i) => i.name === n) ?? null,
      [cat, name]
    );

  const levels = [
    ['Assert audio is playing', 'intermediate'],
    ['audio.currentTime advances', 'intermediate'],
    ['Assert audio is muted', 'intermediate'],
    ['AnalyserNode peak amplitude', 'advanced'],
    ['WebRTC audio via getStats()', 'advanced'],
  ];

  for (const [name, level] of levels) {
    test(`"${name}" exists in Media & Audio at level ${level}`, async ({ page }) => {
      const entry = await itemIn(page, 'Media & Audio', name);
      expect(entry).not.toBeNull();
      expect(entry.level).toBe(level);
    });
  }

  test('playback check reads paused, ended and readyState together', async ({ page }) => {
    const code = (await itemIn(page, 'Media & Audio', 'Assert audio is playing')).code;
    // All three are needed: paused alone does not prove the media is progressing.
    expect(code).toContain('paused');
    expect(code).toContain('ended');
    expect(code).toContain('readyState');
  });

  test('currentTime entry polls the playhead rather than sleeping', async ({ page }) => {
    const code = (await itemIn(page, 'Media & Audio', 'audio.currentTime advances')).code;
    expect(code).toContain('currentTime');
    expect(code).toContain('.poll(');
    expect(code).toContain('toBeGreaterThan');
  });

  test('muted entry distinguishes muted from volume', async ({ page }) => {
    const entry = await itemIn(page, 'Media & Audio', 'Assert audio is muted');
    expect(entry.code).toContain('muted');
    expect(entry.code).toContain('volume');
    // The tip must explain that the two properties are independent.
    expect(entry.tip).toContain('volume');
  });

  test('AnalyserNode entry measures real output through the Web Audio graph', async ({ page }) => {
    const entry = await itemIn(page, 'Media & Audio', 'AnalyserNode peak amplitude');
    expect(entry.code).toContain('AudioContext');
    expect(entry.code).toContain('createAnalyser');
    expect(entry.code).toContain('getFloatTimeDomainData');
    // Reconnecting to destination is the gotcha that keeps audio audible.
    expect(entry.code).toContain('ctx.destination');
  });

  test('WebRTC entry reads totalAudioEnergy from inbound-rtp audio stats', async ({ page }) => {
    const code = (await itemIn(page, 'Media & Audio', 'WebRTC audio via getStats()')).code;
    expect(code).toContain('getStats()');
    expect(code).toContain('inbound-rtp');
    expect(code).toContain('totalAudioEnergy');
  });

  test('no Media & Audio example uses a hard wait', async ({ page }) => {
    const offenders = await page.evaluate(() => {
      // Strip // comments before scanning, otherwise a comment explaining why a
      // hard wait is unnecessary counts as a hard wait. The [^:] guard keeps
      // '://' in URLs from being treated as the start of a comment.
      const stripComments = (code) => code.replace(/(^|[^:])\/\/.*$/gm, '$1');
      const cat = categories.find((c) => c.cat === 'Media & Audio');
      return (cat?.items ?? [])
        .filter((i) => {
          const src = stripComments(i.code);
          return src.includes('waitForTimeout') || src.includes('sleep(');
        })
        .map((i) => i.name);
    });
    expect(offenders).toEqual([]);
  });
});

test.describe('Chromium launchOptions entries', () => {
  const configItem = (page, name) =>
    page.evaluate(
      (n) => categories.find((c) => c.cat === 'Config')?.items.find((i) => i.name === n) ?? null,
      name
    );

  const groups = [
    'container stability',
    'visual determinism',
    'media and autoplay',
    'proxy and security',
    'performance',
    'accessibility',
    'mobile',
  ];

  test('the launchOptions umbrella entry exists at level intermediate', async ({ page }) => {
    const entry = await configItem(page, 'launchOptions');
    expect(entry).not.toBeNull();
    expect(entry.level).toBe('intermediate');
    expect(entry.code).toContain('launchOptions');
  });

  for (const group of groups) {
    const name = `launchOptions.args (${group})`;
    test(`"${name}" exists in Config at level advanced`, async ({ page }) => {
      const entry = await configItem(page, name);
      expect(entry).not.toBeNull();
      expect(entry.level).toBe('advanced');
      // Every group must actually show an args array under launchOptions.
      expect(entry.code).toContain('launchOptions');
      expect(entry.code).toContain('args: [');
    });
  }

  const switches = [
    ['container stability', ['--no-sandbox', '--disable-dev-shm-usage']],
    ['visual determinism', ['--force-device-scale-factor=1', '--font-render-hinting=none']],
    [
      'media and autoplay',
      ['--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream'],
    ],
    ['proxy and security', ['--proxy-server=', '--ignore-certificate-errors']],
    ['performance', ['--disable-background-timer-throttling', '--disable-renderer-backgrounding']],
    ['accessibility', ['--force-prefers-reduced-motion', '--force-renderer-accessibility']],
    ['mobile', ['--touch-events=enabled', '--enable-viewport']],
  ];

  for (const [group, flags] of switches) {
    test(`"${group}" documents its defining Chromium switches`, async ({ page }) => {
      const code = (await configItem(page, `launchOptions.args (${group})`)).code;
      for (const flag of flags) expect(code).toContain(flag);
    });
  }

  // Where Playwright ships a cross-browser option, the entry must lead with it
  // rather than sending people straight to a Chromium-only flag.
  const prefersBuiltIn = [
    ['proxy and security', ['proxy:', 'ignoreHTTPSErrors']],
    ['accessibility', ['reducedMotion', 'forcedColors', 'colorScheme']],
    ['mobile', ['devices[', 'hasTouch']],
  ];

  for (const [group, options] of prefersBuiltIn) {
    test(`"${group}" shows the cross-browser option alongside the args`, async ({ page }) => {
      const code = (await configItem(page, `launchOptions.args (${group})`)).code;
      for (const option of options) expect(code).toContain(option);
    });
  }
});

/* ── COVERAGE GAPS (1.65.1 API audit) ──────────────────────────── */
// Tiles added after diffing the dashboard against the installed 1.65.1 types: everyday APIs that
// had no tile, plus the newer v1.59 and v1.60 APIs. Versions come from the `* since:` tags in the
// v1.65.1 docs source.
test.describe('Coverage gap entries', () => {
  const itemIn = (page, cat, name) =>
    page.evaluate(
      ([c, n]) => categories.find((x) => x.cat === c)?.items.find((i) => i.name === n) ?? null,
      [cat, name]
    );
  const neighbours = (page, cat, name) =>
    page.evaluate(
      ([c, n]) => {
        const items = categories.find((x) => x.cat === c).items.map((i) => i.name);
        const at = items.indexOf(n);
        return items[at - 1];
      },
      [cat, name]
    );

  // [category, name, level, docs, the tile it follows, version tag or null for older APIs]
  const ADDED = [
    [
      'Network & Mocking',
      'route.fallback()',
      'advanced',
      'class-route#route-fallback',
      'route.continue()',
      null,
    ],
    [
      'Network & Mocking',
      'tracing.startHar()',
      'advanced',
      'class-tracing#tracing-start-har',
      'routeFromHAR()',
      'v1.60',
    ],
    [
      'Assertions',
      'expect.extend()',
      'advanced',
      'test-assertions#add-custom-matchers-using-expectextend',
      'expect.configure()',
      null,
    ],
    [
      'Assertions',
      'mergeExpects()',
      'advanced',
      'test-assertions#combine-custom-matchers-from-multiple-modules',
      'expect.extend()',
      null,
    ],
    [
      'Setup',
      'test.setTimeout()',
      'intermediate',
      'class-test#test-set-timeout',
      'test.slow()',
      null,
    ],
    [
      'Setup',
      'testInfo.attach()',
      'intermediate',
      'class-testinfo#test-info-attach',
      'test.info()',
      null,
    ],
    [
      'Config',
      'actionTimeout / navigationTimeout',
      'intermediate',
      'class-testoptions#test-options-action-timeout',
      'timeout',
      null,
    ],
    [
      'Config',
      'extraHTTPHeaders',
      'intermediate',
      'class-testoptions#test-options-extra-http-headers',
      'locateOnlyVisible',
      null,
    ],
    [
      'Config',
      'snapshotPathTemplate',
      'advanced',
      'class-testconfig#test-config-snapshot-path-template',
      'screenshot / video',
      null,
    ],
    [
      'Action',
      'locator.setChecked()',
      'intermediate',
      'class-locator#locator-set-checked',
      'uncheck()',
      null,
    ],
    [
      'Action',
      'locator.drop()',
      'intermediate',
      'class-locator#locator-drop',
      'setInputFiles()',
      'v1.60',
    ],
    [
      'Query',
      'locator.normalize()',
      'advanced',
      'class-locator#locator-normalize',
      'describe()',
      'v1.59',
    ],
    [
      'Patterns',
      'context.setStorageState()',
      'advanced',
      'class-browsercontext#browser-context-set-storage-state',
      'storageState auth',
      'v1.59',
    ],
    [
      'API',
      'request.head()',
      'intermediate',
      'class-apirequestcontext#api-request-context-head',
      'request.delete()',
      null,
    ],
    [
      'API',
      'apiResponse.ok() / status()',
      'beginner',
      'class-apiresponse#api-response-ok',
      'request.head()',
      null,
    ],
    [
      'API',
      'apiResponse.headersArray()',
      'intermediate',
      'class-apiresponse#api-response-headers-array',
      'apiResponse.ok() / status()',
      null,
    ],
    [
      'API',
      'apiRequestContext.dispose()',
      'intermediate',
      'class-apirequestcontext#api-request-context-dispose',
      'request.addCookies() / cookies()',
      null,
    ],
  ];

  for (const [cat, name, level, docs, after, version] of ADDED) {
    test(`"${name}" exists in ${cat} at ${level}, after "${after}", with its docs anchor`, async ({
      page,
    }) => {
      const entry = await itemIn(page, cat, name);
      expect(entry).not.toBeNull();
      expect(entry.level).toBe(level);
      const path = docs.startsWith('class-') ? `api/${docs}` : docs;
      expect(entry.docs).toBe(`https://playwright.dev/docs/${path}`);
      expect(await neighbours(page, cat, name)).toBe(after);
      // Newer APIs say when they arrived; older ones must not claim a recent version
      if (version) expect(entry.desc).toContain(`Added in Playwright ${version}.`);
      else expect(`${entry.desc} ${entry.tip}`).not.toMatch(/Added in Playwright/);
    });
  }

  // The new async APIs are always awaited (or returned from a route handler), never left floating
  test('every call of the new async APIs in these tiles is awaited or returned', async ({
    page,
  }) => {
    const ASYNC =
      /\.(fallback|setChecked|drop|normalize|setStorageState|startHar|stopHar|head|dispose|attach)\(/;
    const floating = [];
    for (const [cat, name] of ADDED) {
      const lines = (await itemIn(page, cat, name)).code.split('\n');
      lines.forEach((line, i) => {
        if (!ASYNC.test(line) || /^\s*\/\//.test(line)) return;
        const context = `${lines[i - 1] ?? ''}\n${line}`;
        if (!/\bawait\b|\breturn\b|=>\s*$|=>\s*\S/.test(context))
          floating.push(`${name}: ${line.trim()}`);
      });
    }
    expect(floating).toEqual([]);
  });

  test('none of the new tiles teaches a deprecated or discouraged API', async ({ page }) => {
    const BANNED =
      /waitForNavigation\(|elementHandle\(|page\.(isHidden|isVisible|setChecked|dragAndDrop)\(|waitForTimeout\(|tracing\.group\(/;
    for (const [cat, name] of ADDED) {
      const { code } = await itemIn(page, cat, name);
      expect(code, name).not.toMatch(BANNED);
    }
  });

  test('route.fallback() hands on to earlier handlers, and can change the request', async ({
    page,
  }) => {
    const { code, tip } = await itemIn(page, 'Network & Mocking', 'route.fallback()');
    expect(code).toContain('await route.fallback();');
    expect(code).toContain('route.fallback({ headers:');
    expect(tip).toContain('continue() sends the request straight to the network');
  });

  test('tracing.startHar() records a minimal, filtered HAR, stops it and replays it', async ({
    page,
  }) => {
    const { code } = await itemIn(page, 'Network & Mocking', 'tracing.startHar()');
    expect(code).toContain("mode: 'minimal'");
    expect(code).toContain("urlFilter: '**/api/**'");
    expect(code).toContain('await context.tracing.stopHar();');
    expect(code).toContain('routeFromHAR(');
  });

  test('expect.extend() returns pass and a lazy message that respects .not', async ({ page }) => {
    const { code } = await itemIn(page, 'Assertions', 'expect.extend()');
    expect(code).toContain('baseExpect.extend({');
    expect(code).toContain('this.isNot');
    expect(code).toContain('message: () =>');
    expect(code).toContain("await expect(res).toHaveJsonField('dob');");
  });

  test('mergeExpects() is exported beside mergeTests() for a single import', async ({ page }) => {
    const { code } = await itemIn(page, 'Assertions', 'mergeExpects()');
    expect(code).toContain('mergeExpects(apiExpect, a11yExpect)');
    expect(code).toContain('mergeTests(');
    expect(code).toContain("import { test, expect } from '../fixtures';");
  });

  test('test.setTimeout() shows a per-test value and extending from a hook', async ({ page }) => {
    const { code, desc } = await itemIn(page, 'Setup', 'test.setTimeout()');
    expect(code).toContain('test.setTimeout(120_000);');
    expect(code).toContain('test.setTimeout(testInfo.timeout + 30_000);');
    expect(desc).toContain('beforeAll hook it sets the timeout of that hook');
  });

  test('testInfo.attach() shows both an in-memory body and a file path', async ({ page }) => {
    const { code } = await itemIn(page, 'Setup', 'testInfo.attach()');
    expect(code).toContain("contentType: 'application/json'");
    expect(code).toContain("{ path: shot, contentType: 'image/png' }");
    expect(code).toContain('testInfo.outputPath(');
  });

  test('action and navigation timeouts live under use, separate from test and expect', async ({
    page,
  }) => {
    const { code, desc } = await itemIn(page, 'Config', 'actionTimeout / navigationTimeout');
    expect(code).toMatch(/use: \{\n\s+actionTimeout: 10_000,[^\n]*\n\s+navigationTimeout: 30_000/);
    expect(code).toContain('expect: { timeout: 5_000 }');
    expect(desc).toContain('Both default to 0');
  });

  test('extraHTTPHeaders reads the token from the environment, never a literal', async ({
    page,
  }) => {
    const { code } = await itemIn(page, 'Config', 'extraHTTPHeaders');
    expect(code).toContain('Bearer ${process.env.API_TOKEN}');
    expect(code).toContain('context.setExtraHTTPHeaders(');
    expect(code).not.toMatch(/Bearer [A-Za-z0-9]{8,}/);
  });

  test('snapshotPathTemplate keeps baselines per platform and shows the update modes', async ({
    page,
  }) => {
    const { code } = await itemIn(page, 'Config', 'snapshotPathTemplate');
    expect(code).toContain('{projectName}-{platform}/{arg}{ext}');
    expect(code).toContain("updateSnapshots: 'missing'");
    expect(code).toContain('--update-snapshots=changed');
  });

  test('locator.setChecked() is driven by data, with no check/uncheck branching', async ({
    page,
  }) => {
    const { code, tip } = await itemIn(page, 'Action', 'locator.setChecked()');
    expect(code).toContain('.setChecked(on)');
    expect(code).not.toMatch(/\.(check|uncheck)\(\)/);
    expect(tip).toContain('setChecked(false) on a checked radio button throws');
  });

  test('locator.drop() shows a file payload and a data payload', async ({ page }) => {
    const { code, tip } = await itemIn(page, 'Action', 'locator.drop()');
    expect(code).toContain("files: { name: 'referral.pdf', mimeType: 'application/pdf'");
    expect(code).toContain("data: { 'text/plain':");
    expect(tip).toContain('preventDefault()');
  });

  test('locator.normalize() is awaited and printed with toString()', async ({ page }) => {
    const { code } = await itemIn(page, 'Query', 'locator.normalize()');
    expect(code).toContain('await legacy.normalize()');
    expect(code).toContain('better.toString()');
    expect(code).toContain("page.getByRef('e2')");
  });

  test('context.setStorageState() switches users in one context', async ({ page }) => {
    const { code } = await itemIn(page, 'Patterns', 'context.setStorageState()');
    const calls = code.match(/await context\.setStorageState\('[^']+'\)/g);
    expect(calls).toEqual([
      "await context.setStorageState('.auth/nurse.json')",
      "await context.setStorageState('.auth/doctor.json')",
    ]);
  });

  test('the API tiles show HEAD, headersArray(), body(), status codes and dispose()', async ({
    page,
  }) => {
    expect((await itemIn(page, 'API', 'request.head()')).code).toContain('await request.head(');
    const ok = await itemIn(page, 'API', 'apiResponse.ok() / status()');
    expect(ok.code).toContain("expect(res.statusText()).toBe('Created');");
    expect(ok.code).toContain('await expect(res).toBeOK();');
    expect(ok.tip).toContain('a text response body');
    const arr = await itemIn(page, 'API', 'apiResponse.headersArray()');
    expect(arr.code).toContain('.headersArray()');
    expect(arr.code).toContain('(await pdf.body())');
    const dispose = await itemIn(page, 'API', 'apiRequestContext.dispose()');
    expect(dispose.code.indexOf('await use(ctx);')).toBeLessThan(
      dispose.code.indexOf('await ctx.dispose();')
    );
    expect(dispose.code).toContain("{ scope: 'worker' }");
  });

  test('the fixture options tile links to the fixture timeout heading', async ({ page }) => {
    const entry = await itemIn(page, 'Fixtures', 'Fixture options (title, box, timeout)');
    expect(entry.docs).toBe('https://playwright.dev/docs/test-fixtures#fixture-timeout');
  });
});
