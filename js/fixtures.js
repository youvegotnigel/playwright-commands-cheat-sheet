// =============================================================
// fixtures.js: content of the fixtures mind map (fixtures.html).
// SECTIONS is the content source: edit it here to change the page.
// MIND_MAP groups the sections into the branches drawn at the top,
// and FLOW is the lifecycle ribbon under the map.
// js/guide.js renders the sections, js/mind-map.js the map.
// =============================================================

import { renderGuide, inline } from './guide.js';
import { renderMindMap } from './mind-map.js';

const SECTIONS = [
  {
    id: 'basics',
    title: 'Fixtures in one minute',
    tagline: 'Setup a test asks for by name, and teardown it never has to remember',
    text: true,
    cols: ['Question', 'Answer', 'In your suite'],
    rows: [
      [
        'What is a fixture?',
        'A named, typed value a test receives by destructuring its first argument. Code before `await use(value)` is setup, code after it is teardown.',
        '`async ({ page }) => {}` already uses one: `page` is a fixture.',
      ],
      [
        'Why not helpers and hooks?',
        'Fixtures are lazy, composable, typed, and torn down even when the test fails. A hook runs for every test in its scope, whether the test needs it or not.',
        'A sign-in helper called in 300 tests becomes one `dashboardPage` fixture that arrives open and signed in.',
      ],
      [
        'Built-in or custom?',
        'Playwright ships `page`, `context`, `browser`, `browserName`, `request` and `playwright`, plus option fixtures such as `baseURL` and `storageState`. You add your own with `test.extend()`.',
        'Page objects, API clients, signed-in roles, seeded data, guards and flags.',
      ],
      [
        'Is testInfo a fixture?',
        'No. `TestInfo` is the second argument of a test or hook, and the third of a fixture. Destructuring `{ testInfo }` fails with "Test has unknown parameter".',
        '`async ({ page }, testInfo) => {}`',
      ],
      [
        'Which scopes exist?',
        'Two: `test`, the default, fresh for every test, and `worker`, once per worker process. Run-once setup belongs in a setup project, not in a scope.',
        'Page objects per test, an API token per worker, a health check in `seed.setup.ts`.',
      ],
      [
        'Where do they live?',
        'In one `src/fixtures/` folder, one file per concern, merged by `mergeTests()` into the single `test` every spec imports.',
        "`import { test, expect } from '../src/fixtures'`",
      ],
    ],
    lead: 'Teach fixtures as dependency injection for tests. A spec lists what it needs in its arguments, and the framework builds it, hands it over and cleans it up. Once a junior sees `page` as just the first fixture, `test.extend()` stops being magic.',
  },
  {
    id: 'builtins',
    title: 'Built-in fixtures',
    tagline: 'Five you use every day, all lazy, all cleaned up for you',
    note: 'Each example runs with the plain `test` from `@playwright/test`: nothing custom yet.',
    cols: ['Fixture', 'Scope and job', 'Day-to-day example'],
    rows: [
      [
        '`page`',
        'Test scope. A fresh tab in a fresh context for every test.',
        `import { test, expect } from '@playwright/test';

test('the sign-in page loads', async ({ page }) => {
  await page.goto('/login');
  await expect(page).toHaveTitle('Sign in');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled();
});`,
      ],
      [
        '`context`',
        'Test scope. The browser profile behind `page`: cookies, storage, permissions, routes, clock.',
        `import { test, expect } from '@playwright/test';

test('a consent cookie set up front hides the banner', async ({ context, page, baseURL }) => {
  await context.addCookies([{ name: 'cookie_consent', value: 'accepted', url: baseURL }]);
  await page.goto('/login');
  await expect(page.getByRole('dialog', { name: 'Cookies' })).toBeHidden();
});`,
      ],
      [
        '`browser`',
        'Worker scope. Shared by every test in the worker. Use it to open extra, isolated contexts.',
        `import { test, expect } from '@playwright/test';

test('two staff sessions stay isolated', async ({ browser }) => {
  // Each context is a fresh profile: own cookies, own storage
  const nurse = await browser.newContext();
  const doctor = await browser.newContext();
  for (const [context, email] of [
    [nurse, 'nurse@clinic.test'],
    [doctor, 'doctor@clinic.test'],
  ] as const) {
    const page = await context.newPage();
    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('secret');
    await page.getByRole('button', { name: 'Sign in' }).click();
  }
  await expect(nurse.pages()[0].getByTestId('role')).toHaveText('nurse');
  await expect(doctor.pages()[0].getByTestId('role')).toHaveText('doctor');
  // Contexts you open, you close. A fixture does this for you, even on failure.
  await nurse.close();
  await doctor.close();
});`,
      ],
      [
        '`browserName`',
        "Worker scope. `'chromium'`, `'firefox'` or `'webkit'`, for the rare browser-specific branch.",
        `import { test, expect } from '@playwright/test';

test('the dashboard script heap stays small', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP sessions are Chromium only');
  await page.goto('/login');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const heap = metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0;
  expect(heap).toBeLessThan(50 * 1024 * 1024);
});`,
      ],
      [
        '`request`',
        'Test scope. An `APIRequestContext` that honours `baseURL` and `extraHTTPHeaders`, with no browser.',
        `import { test, expect } from '@playwright/test';

test('the clinic API is healthy', async ({ request }) => {
  // No browser is launched: this test never asks for page or context
  const res = await request.get('/api/health');
  await expect(res).toBeOK();
  expect(await res.json()).toEqual({ status: 'ok' });
});`,
      ],
    ],
    lead: 'The sixth built-in, `playwright`, is worker scoped and mostly lives inside your own worker fixtures: `playwright.request.newContext()` builds the per-worker API client in Daily recipes.',
  },
  {
    id: 'testinfo',
    title: 'TestInfo + WorkerInfo',
    tagline: 'Not fixtures: the extra argument that tells you about the running test or worker',
    cols: ['Where', 'What you get', 'Code'],
    rows: [
      [
        'Second argument of a test',
        '`testInfo.attach()` puts evidence in the HTML report, and in Allure.',
        `test('attaches the sign-in page to the report', async ({ page }, testInfo) => {
  await page.goto('/login');
  await testInfo.attach('sign-in page', {
    body: await page.screenshot(),
    contentType: 'image/png',
  });
});`,
      ],
      [
        '`testInfo.outputPath()`',
        "A file path inside this test's own output folder: parallel safe, cleaned between runs.",
        `// eslint-disable-next-line no-empty-pattern
test('writes the ward export into its own output folder', async ({}, testInfo) => {
  const file = testInfo.outputPath('ward-export.csv');
  await fs.promises.writeFile(file, 'name,dob\\nAda Lovelace,1815-12-10\\n');
  expect(fs.readFileSync(file, 'utf8')).toContain('Ada Lovelace');
});`,
      ],
      [
        'Third argument of a fixture',
        'TestInfo inside a test fixture, WorkerInfo inside a worker fixture: `parallelIndex` for per-worker accounts, `testId` and `project` for traceable data.',
        `import { test as base, expect } from '@playwright/test';

const test = base.extend<{ uniqueName: string }, { staffEmail: string }>({
  // WorkerInfo: one staff account per parallel slot, so workers never share a login
  staffEmail: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use, workerInfo) => {
      await use(\`nurse\${workerInfo.parallelIndex}@clinic.test\`);
    },
    { scope: 'worker' },
  ],

  // TestInfo: data named after its test, so a stray row leads back to the test that made it
  // eslint-disable-next-line no-empty-pattern
  uniqueName: async ({}, use, testInfo) => {
    await use(\`\${testInfo.project.name}-\${testInfo.testId.slice(0, 6)}-\${Date.now()}\`);
  },
});

test('worker and test info shape the data', async ({ staffEmail, uniqueName }) => {
  expect(staffEmail).toMatch(/^nurse\\d+@clinic\\.test$/);
  expect(uniqueName).toMatch(/^(nurse|doctor)-/);
});`,
      ],
      [
        '`testInfo.locks` (v1.66+)',
        'Lists the locks declared for this test, including ones inherited from an enclosing describe. It only reflects what was declared, not whether the lock is currently held.',
        `test('exclusive ward database reset', { lock: 'ward-db' }, async ({ page }, testInfo) => {
  console.log(testInfo.locks); // ['ward-db']
  await page.goto('/admin/reset-ward-db');
});`,
      ],
      [
        '`test.info()` in a helper',
        "A helper has no `testInfo` parameter, so it asks for the running test's.",
        `// src/support/link-issue.ts
import { test } from '@playwright/test';

// A helper has no testInfo parameter, so it asks for the running test's
export function linkIssue(key: string) {
  test.info().annotations.push({
    type: 'issue',
    description: \`https://jira.example.com/browse/\${key}\`,
  });
}`,
      ],
    ],
  },
  {
    id: 'lifecycle',
    title: 'Lifecycle + order',
    tagline:
      'Lazy, dependency first, torn down in reverse: the order drawn above, measured on 1.65.1',
    text: true,
    cols: ['Rule', 'What happens', 'Why it matters'],
    rows: [
      [
        'Lazy',
        'A fixture runs only when a test, a hook or another fixture asks for it. Auto fixtures are the exception.',
        'An API test that never names `page` launches no browser.',
      ],
      [
        'Dependencies first',
        'If A needs B, B is set up before A and torn down after it.',
        'The per-worker API context outlives every factory built on it.',
      ],
      [
        'Reverse teardown',
        'Test fixtures tear down in reverse order of setup, right after `afterEach`.',
        'Cleanup can still call the client it depends on.',
      ],
      [
        'Teardown on failure',
        'Code after `use()` runs when the test fails or times out.',
        'No orphaned patients after a red run: verified with a failing test.',
      ],
      [
        'Worker lifetime',
        'Worker fixtures tear down after `afterAll`, when the worker shuts down. A failed test restarts the worker, so they set up again.',
        'Make worker setup idempotent and cache what you can, like a storage state file.',
      ],
      [
        'Shared timeout',
        'Fixture setup counts against the test timeout unless the fixture sets its own `timeout`.',
        'Give slow worker seeding `{ timeout: 60_000 }` instead of raising every test timeout.',
      ],
      [
        'One use() call',
        '`use()` must run exactly once. Never calling it fails with "use() was not called in fixture".',
        'Returning a value instead of passing it to `use()` is the classic first mistake.',
      ],
    ],
  },
  {
    id: 'extend',
    title: 'test.extend() + POM',
    tagline: 'Page objects as fixtures: the spec names the page it needs and gets it ready to use',
    cols: ['File', 'Its job', 'Code'],
    rows: [
      [
        '`src/pages/login.page.ts`',
        'A plain page object: locators and actions, no assertions, no fixtures.',
        `// src/pages/login.page.ts
import type { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly signIn: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByLabel('Email');
    this.password = page.getByLabel('Password');
    this.signIn = page.getByRole('button', { name: 'Sign in' });
    this.error = page.getByRole('alert');
  }

  async goto() {
    await this.page.goto('/login');
  }

  async signInAs(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.signIn.click();
  }
}`,
      ],
      [
        '`src/fixtures/pages.fixtures.ts`',
        'Types first, then one fixture per page object. A fixture can also prepare the page, like opening the dashboard.',
        `// src/fixtures/pages.fixtures.ts
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { DashboardPage } from '../pages/dashboard.page';

type PageFixtures = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
};

export const test = base.extend<PageFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  // Arrives already open: every test that asks for it starts on the dashboard
  dashboardPage: async ({ page }, use) => {
    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await use(dashboard);
  },
});`,
      ],
      [
        '`tests/dashboard.spec.ts`',
        'The spec asks for `dashboardPage` and `role`, and never writes a `beforeEach`.',
        `// tests/dashboard.spec.ts
import { test, expect } from '../src/fixtures';

test('lands on the dashboard already signed in, as the project role', async ({
  dashboardPage,
  role,
}) => {
  await expect(dashboardPage.welcome).toBeVisible();
  await expect(dashboardPage.role).toHaveText(role);
});

test('the new booking flow follows its feature flag', async ({ dashboardPage, featureFlags }) => {
  test.skip(!featureFlags.includes('newBooking'), 'newBooking is off in this project');
  await expect(dashboardPage.newBooking).toBeVisible();
});`,
      ],
    ],
    lead: 'Type parameters go test fixtures first, worker fixtures second: `base.extend<TestFixtures, WorkerFixtures>()`. With them in place, a typo in a fixture name is a compile error, not a runtime surprise in CI.',
  },
  {
    id: 'hooks',
    title: 'Hooks vs fixtures',
    tagline: 'Hooks still have a place: small, local, and never shared across files',
    text: true,
    cols: ['Aspect', 'beforeEach / afterEach', 'Fixtures'],
    rows: [
      [
        'Reuse',
        'Copied into each file, or hidden in a shared `describe`.',
        'Defined once, imported everywhere through `test`.',
      ],
      [
        'Runs for',
        'Every test in scope, needed or not.',
        'Only the tests that ask for it, unless it is `auto`.',
      ],
      [
        'Teardown',
        'A separate `afterEach`, easy to forget, and blind to what setup made.',
        'Right after `use()`, in the same closure as the data it removes.',
      ],
      [
        'Passing data',
        'Module-level `let` variables that leak between tests.',
        'A typed value handed to the test.',
      ],
      [
        'Scope',
        '`beforeAll` is per worker, per file, and cannot use `page`.',
        '`test` or `worker` scope, picked per fixture.',
      ],
      [
        'Report',
        'Shows as a hook step.',
        'Shows under its own name, or a `title`, or hidden with `box`.',
      ],
      [
        'Still right for',
        "One file, one-line setup, like `await page.goto('/patients')`.",
        'Anything shared, anything with cleanup, anything slow.',
      ],
    ],
  },
  {
    id: 'teardown',
    title: 'Setup + teardown',
    tagline: 'Everything before `use()` is setup, everything after it is cleanup that always runs',
    cols: ['Pattern', 'When to use it', 'Code'],
    rows: [
      [
        'Value with cleanup',
        'One record per test, removed afterwards, even when the test removed it first.',
        `// tests/discharge.spec.ts
import { randomUUID } from 'node:crypto';
import { test as base, expect } from '../src/fixtures';
import type { Patient } from '../src/api/patients.client';

const test = base.extend<{ admittedPatient: Patient }>({
  admittedPatient: async ({ patients }, use) => {
    // Setup: everything before use()
    const res = await patients.create({
      name: \`Admitted \${randomUUID().slice(0, 8)}\`,
      dob: '1975-01-30',
    });
    await expect(res).toBeOK();
    const patient = await res.json();

    await use(patient); // the test runs here

    // Teardown: everything after use(), and it runs even when the test fails
    await patients.remove(patient.id);
  },
});

test('a discharged patient is gone', async ({ admittedPatient, patients }) => {
  expect((await patients.remove(admittedPatient.id)).status()).toBe(204);
  expect((await patients.get(admittedPatient.id)).status()).toBe(404);
});`,
      ],
      [
        'Factory fixture',
        'The test needs zero, one or many records. The fixture tracks each one and removes them all.',
        `// A factory fixture: the test makes as many patients as it needs, the fixture removes them all
createPatient: async ({ patients }, use) => {
  const created: Patient[] = [];
  await use(async (overrides = {}) => {
    const res = await patients.create({
      name: \`Patient \${randomUUID().slice(0, 8)}\`,
      dob: '1990-04-12',
      ...overrides,
    });
    await expect(res).toBeOK();
    const patient = await res.json();
    created.push(patient);
    return patient;
  });
  // Teardown runs even when the test failed. 404 is fine: the test may have deleted it.
  for (const { id } of created) {
    const res = await patients.remove(id);
    expect([204, 404]).toContain(res.status());
  }
},`,
      ],
      [
        'Second actor',
        "A multi-user flow: the fixture opens and closes the doctor's own context, pass or fail.",
        `// tests/handover.spec.ts
import type { Page } from '@playwright/test';
import { test as base, expect } from '../src/fixtures';
import { LoginPage } from '../src/pages/login.page';

const test = base.extend<{ doctorPage: Page }>({
  // A second actor in its own context. The fixture closes it, pass or fail.
  doctorPage: async ({ browser }, use) => {
    const context = await browser.newContext({ storageState: undefined });
    const page = await context.newPage();
    const login = new LoginPage(page);
    await login.goto();
    await login.signInAs('doctor@clinic.test', process.env.CLINIC_PASSWORD ?? 'secret');
    await use(page);
    await context.close();
  },
});

test('nurse and doctor both see a new patient', async ({ page, doctorPage, createPatient }) => {
  const patient = await createPatient();
  for (const actor of [page, doctorPage]) {
    await actor.goto('/patients');
    await expect(actor.getByRole('row', { name: patient.name })).toBeVisible();
  }
});`,
      ],
    ],
  },
  {
    id: 'scopes',
    title: 'Test vs worker scope',
    tagline: 'Test scope for isolation, worker scope for cost, a setup project for run-once',
    cols: ['Scope', 'Lives for', 'Code'],
    rows: [
      [
        'Test (default)',
        'One test. Fresh state, no leaks. Can use `page` and `context`.',
        `loginPage: async ({ page }, use) => {
  await use(new LoginPage(page));
},`,
      ],
      [
        'Worker',
        "Every test the worker runs. Declared as a tuple with `{ scope: 'worker' }`, and may only depend on other worker fixtures.",
        `// One authenticated API context per worker: logging in for every test is slow
apiContext: [
  async ({ playwright }, use, workerInfo) => {
    const baseURL = workerInfo.project.use.baseURL;
    const auth = await playwright.request.newContext({ baseURL });
    const login = await auth.post('/api/login', {
      data: { email: 'api@clinic.test', password: process.env.CLINIC_PASSWORD ?? 'secret' },
    });
    await expect(login).toBeOK();
    const { token } = await login.json();
    await auth.dispose();

    const api = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Authorization: \`Bearer \${token}\` },
    });
    await use(api);
    await api.dispose();
  },
  { scope: 'worker' },
],`,
      ],
      [
        'Setup project',
        'Once per run, before the projects that depend on it. Unlike `globalSetup`, it shows in the report and records traces.',
        `// tests/seed.setup.ts: runs first, through project dependencies
import { test as setup, expect } from '@playwright/test';

setup('the clinic API is up', async ({ request }) => {
  await expect(await request.get('/api/health')).toBeOK();
});`,
      ],
    ],
    lead: 'Start every fixture in test scope. Move it to worker scope only when the HTML report shows its setup dominating test time, and only if the value is safe to share: read-only data, a token, a storage state file.',
  },
  {
    id: 'auto',
    title: 'Auto fixtures',
    tagline: 'Cross-cutting guards every test gets without asking: keep them cheap and quiet',
    cols: ['Guard', 'What it does', 'Code'],
    rows: [
      [
        'Stub third-party scripts',
        'Analytics and chat widgets never slow or flake a test.',
        `// Fulfil, do not abort: an aborted script logs a console error of its own
stubThirdParty: [
  async ({ context }, use) => {
    await context.route(/analytics\\.example\\.com|widget\\.chat\\.example/, (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: '' })
    );
    await use();
  },
  { auto: true, title: 'stub third-party scripts' },
],`,
      ],
      [
        'Fail on console errors',
        'An uncaught error or `console.error` fails the test, with an opt-out option.',
        `// The opt-out: a test that expects an error says so with test.use()
allowedConsoleErrors: [[], { option: true }],

// Every UI test fails on an uncaught error or console.error, without asking for it
failOnConsoleErrors: [
  async ({ page, allowedConsoleErrors }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await use();
    const unexpected = errors.filter((e) => !allowedConsoleErrors.some((a) => e.includes(a)));
    expect(unexpected, 'console errors during the test').toEqual([]);
  },
  { auto: true, box: true },
],`,
      ],
      [
        'Attach evidence on failure',
        '`testInfo.status` tells the fixture whether the test failed, so the report only carries what triage needs.',
        `// Evidence for triage: failed API calls the page made, attached only when the test fails
attachFailedCalls: [
  async ({ page }, use, testInfo) => {
    const failed: string[] = [];
    page.on('response', (res) => {
      if (res.url().includes('/api/') && res.status() >= 400)
        failed.push(\`\${res.status()} \${res.request().method()} \${res.url()}\`);
    });
    await use();
    if (testInfo.status !== testInfo.expectedStatus && failed.length)
      await testInfo.attach('failed-api-calls', {
        body: failed.join('\\n'),
        contentType: 'text/plain',
      });
  },
  { auto: true, box: true },
],`,
      ],
      [
        'Opt out per file',
        'A test that expects the error says so, and the guard stays on for everyone else.',
        `// tests/login.spec.ts
import { test, expect } from '../src/fixtures';

test.use({
  // Signed out: reset the storageState the auth fixture would inject
  storageState: { cookies: [], origins: [] },
  // The rejected sign-in is the point of this test, so its 401 is not a failure
  allowedConsoleErrors: ['401 (Unauthorized)'],
});

test('a wrong password shows an error', async ({ loginPage }) => {
  await loginPage.goto();
  await loginPage.signInAs('nurse@clinic.test', 'wrong-password');
  await expect(loginPage.error).toHaveText('Invalid email or password');
});`,
      ],
    ],
    lead: 'An auto fixture that names `page` creates a browser page for every test that imports it, API tests included. That is why API-only specs import the lean `apiTest` from the fixtures index.',
  },
  {
    id: 'options',
    title: 'Option fixtures',
    tagline:
      'Values the config, a project or a single file can change without touching the fixture',
    cols: ['Piece', 'What it does', 'Code'],
    rows: [
      [
        'Test option',
        'Declared with `{ option: true }`. An array default goes inside the tuple.',
        `// src/fixtures/options.fixtures.ts
import { test as base } from '@playwright/test';

export type FlagOptions = { featureFlags: string[] };

export const test = base.extend<FlagOptions>({
  // An array default goes inside the tuple: [[], { option: true }], not [{ option: true }]
  featureFlags: [[], { option: true }],

  // Override the built-in context: the app reads its flags before any script runs
  context: async ({ context, featureFlags }, use) => {
    await context.addInitScript((flags) => {
      localStorage.setItem('flags', JSON.stringify(flags));
    }, featureFlags);
    await use(context);
  },
});`,
      ],
      [
        'Worker option',
        'Read by worker fixtures, so it must be worker scoped too.',
        `// A worker option: each project picks the role its tests run as
role: ['nurse', { scope: 'worker', option: true }],`,
      ],
      [
        'Set per project',
        'Type the config with your options, then give each project its own values.',
        `// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';
import type { AuthOptions, FlagOptions } from './src/fixtures';

export default defineConfig<FlagOptions, AuthOptions>({
  testDir: './tests',
  fullyParallel: true,
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:4010',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'setup', testMatch: /.*\\.setup\\.ts/ },
    {
      name: 'nurse',
      use: { ...devices['Desktop Chrome'], role: 'nurse' },
      dependencies: ['setup'],
    },
    {
      name: 'doctor',
      use: { ...devices['Desktop Chrome'], role: 'doctor', featureFlags: ['newBooking'] },
      dependencies: ['setup'],
    },
  ],
  webServer: {
    command: 'node stub/server.mjs',
    url: 'http://localhost:4010/api/health',
    reuseExistingServer: !process.env.CI,
  },
});`,
      ],
      [
        'Set per file',
        '`test.use()` at the top of a file or `describe`, for built-in and custom options alike.',
        `test.use({
  // Signed out: reset the storageState the auth fixture would inject
  storageState: { cookies: [], origins: [] },
  // The rejected sign-in is the point of this test, so its 401 is not a failure
  allowedConsoleErrors: ['401 (Unauthorized)'],
});`,
      ],
    ],
  },
  {
    id: 'overrides',
    title: 'Override built-ins',
    tagline: 'Wrap `page`, `context` or `storageState` once, and every test gets the change',
    cols: ['Override', 'What it changes', 'Code'],
    rows: [
      [
        '`storageState`',
        'Every context starts signed in, from a file a worker fixture wrote.',
        `// Override the built-in option: every context starts signed in
storageState: async ({ workerStorageState }, use) => {
  await use(workerStorageState);
},`,
      ],
      [
        '`context` + clock',
        "Every test in the file runs at the same moment, in the clinic's timezone and locale (clock since v1.45).",
        `import { test as base, expect } from '@playwright/test';

const test = base.extend({
  // Override the built-in context: every test here runs on Monday 2 March 2026, 09:00 in Berlin.
  // Give the offset: a bare date string is read in the timezone of the machine running Node.
  context: async ({ context }, use) => {
    await context.clock.setFixedTime(new Date('2026-03-02T09:00:00+01:00'));
    await use(context);
  },
});

// Built-in options per file: the clinic is in Berlin, and its staff read German
test.use({ locale: 'de-DE', timezoneId: 'Europe/Berlin' });

test('the clinic opens on a Monday morning', async ({ page }) => {
  await page.goto('/login');
  const now = await page.evaluate(() => new Date().toLocaleString(navigator.language));
  expect(now).toBe('2.3.2026, 09:00:00');
});`,
      ],
      [
        '`context` + init script',
        'Feature flags land in `localStorage` before the app reads them.',
        `// Override the built-in context: the app reads its flags before any script runs
context: async ({ context, featureFlags }, use) => {
  await context.addInitScript((flags) => {
    localStorage.setItem('flags', JSON.stringify(flags));
  }, featureFlags);
  await use(context);
},`,
      ],
      [
        '`locateOnlyVisible` (v1.66+)',
        'A plain built-in option, like locale above, not a fixture to wrap. A CSS or text locator, plus first(), last() and nth(), then matches visible elements only. Role-based locators are unaffected, they already read the accessibility tree.',
        `// No override needed, this is a built-in option, same as locale and timezoneId above
test.use({ locateOnlyVisible: true });

test('a hidden duplicate row never wins first()', async ({ page }) => {
  await page.goto('/patients');
  // A hidden duplicate of the old top row stays in the DOM while the list re-sorts
  await expect(page.locator('.patient-row').first()).toHaveText('Ada Lovelace');
});`,
      ],
    ],
    lead: 'An override receives the original fixture as its argument, so `context: async ({ context }, use) => {}` wraps the real one. Built-in options such as `locale` or `baseURL` need no override at all: set them with `test.use()` or in the config.',
  },
  {
    id: 'compose',
    title: 'mergeTests()',
    tagline: 'Small fixture files, one merged `test`: the only import a spec needs (since v1.39)',
    cols: ['File', 'Its job', 'Code'],
    rows: [
      [
        '`src/fixtures/index.ts`',
        'Merges every concern, re-exports `expect` and the option types for the config.',
        `// src/fixtures/index.ts: the ONE import every spec uses
import { mergeTests } from '@playwright/test';
import { test as authTest } from './auth.fixtures';
import { test as optionsTest } from './options.fixtures';
import { test as guardsTest } from './guards.fixtures';
import { test as pagesTest } from './pages.fixtures';
import { test as dataTest } from './data.fixtures';
import { test as a11yTest } from './a11y.fixtures';

export const test = mergeTests(authTest, optionsTest, guardsTest, pagesTest, dataTest, a11yTest);
// API-only specs: no auto UI guards, so no browser page is created
export { test as apiTest } from './data.fixtures';
export { expect } from '@playwright/test';
export type { AuthOptions, Role } from './auth.fixtures';
export type { FlagOptions } from './options.fixtures';
export type { GuardOptions } from './guards.fixtures';`,
      ],
      [
        'A lean test for API specs',
        'Imports only what it needs: no page, no browser, no UI guards.',
        `// tests/api/patients.api.spec.ts
import { apiTest as test, expect } from '../../src/fixtures';

test('a created patient can be read back', async ({ patients, createPatient }) => {
  const created = await createPatient({ name: 'Grace Hopper' });

  const res = await patients.get(created.id);
  await expect(res).toBeOK();
  expect(await res.json()).toEqual(created);
});`,
      ],
      [
        'Extend the merged test',
        'A file adds its own slow, local fixture on top of the shared ones. The ward name is unique per worker: a fixed name collided the first time this ran in parallel.',
        `// tests/ward.spec.ts
import { randomUUID } from 'node:crypto';
import { test as base, expect } from '../src/fixtures';
import { PatientsClient, type Patient } from '../src/api/patients.client';

type Ward = { name: string; beds: Patient[] };

const test = base.extend<{}, { seededWard: Ward }>({
  // Slow, shared, read-only data: worker scope, with its own timeout and a readable title
  seededWard: [
    async ({ apiContext }, use) => {
      const patients = new PatientsClient(apiContext);
      // Unique per worker: parallel workers each seed their own ward, never the same rows
      const name = \`Ward \${randomUUID().slice(0, 6)}\`;
      const beds: Patient[] = [];
      for (const bed of [1, 2, 3]) {
        const res = await patients.create({ name: \`\${name} Bed \${bed}\`, dob: '1960-07-01' });
        await expect(res).toBeOK();
        beds.push(await res.json());
      }
      await use({ name, beds });
      for (const { id } of beds) await patients.remove(id);
    },
    { scope: 'worker', timeout: 60_000, title: 'seed a ward of three patients' },
  ],
});

test('every bed on the ward is listed', async ({ page, seededWard }) => {
  await page.goto('/patients');
  await page.getByRole('searchbox', { name: 'Search patients' }).fill(seededWard.name);
  await expect(page.getByRole('row').filter({ hasText: seededWard.name })).toHaveCount(
    seededWard.beds.length
  );
});`,
      ],
    ],
    lead: 'Custom matchers merge the same way: build them with `expect.extend()` in their own files and combine them with `mergeExpects()`. Keep one fixtures folder per test suite, owned like production code.',
  },
  {
    id: 'report',
    title: 'Report + timeouts',
    tagline: '`title`, `box` and `timeout` decide how a fixture shows up, and how long it may take',
    cols: ['Option', 'Effect', 'Code'],
    rows: [
      [
        '`title`',
        'A readable step name in the report and trace, instead of the fixture key.',
        `// In the report: "sign in once per worker", not the fixture key
{ scope: 'worker', title: 'sign in once per worker' },`,
      ],
      [
        '`box: true`',
        'Hides the plumbing: the fixture and its inner steps leave the report, and an error points at the test.',
        `// The console guard and failure evidence stay out of every report
{ auto: true, box: true },`,
      ],
      [
        '`timeout`',
        'Its own budget, so slow seeding does not eat the test timeout.',
        `// Seeding three patients gets a minute of its own
{ scope: 'worker', timeout: 60_000, title: 'seed a ward of three patients' },`,
      ],
    ],
  },
  {
    id: 'recipes',
    title: 'Daily recipes',
    tagline: 'The fixtures a real suite reaches for every day, from the verified reference suite',
    cols: ['Recipe', 'What it solves', 'Code'],
    rows: [
      [
        'Sign in once per worker',
        'One account per worker and role, saved as storage state and reused by every test in that worker.',
        `// src/fixtures/auth.fixtures.ts
import fs from 'node:fs';
import path from 'node:path';
import { test as base, expect } from '@playwright/test';

export type Role = 'nurse' | 'doctor' | 'admin';
export type AuthOptions = { role: Role };
type AuthWorkerFixtures = { workerStorageState: string };

export const test = base.extend<{}, AuthOptions & AuthWorkerFixtures>({
  // A worker option: each project picks the role its tests run as
  role: ['nurse', { scope: 'worker', option: true }],

  // One signed-in account per worker and role, reused by every test in that worker
  workerStorageState: [
    async ({ browser, role }, use, workerInfo) => {
      const id = workerInfo.parallelIndex;
      const file = path.resolve(workerInfo.project.outputDir, \`.auth/\${role}-\${id}.json\`);
      if (!fs.existsSync(file)) {
        // Sign in from a clean page: no storage state, so no stale session
        const page = await browser.newPage({
          storageState: undefined,
          baseURL: workerInfo.project.use.baseURL,
        });
        await page.goto('/login');
        await page.getByLabel('Email').fill(\`\${role}\${id}@clinic.test\`);
        await page.getByLabel('Password').fill(process.env.CLINIC_PASSWORD ?? 'secret');
        await page.getByRole('button', { name: 'Sign in' }).click();
        await expect(page.getByRole('heading', { name: /^Welcome/ })).toBeVisible();
        await page.context().storageState({ path: file });
        await page.close();
      }
      await use(file);
    },
    { scope: 'worker', title: 'sign in once per worker' },
  ],

  // Override the built-in option: every context starts signed in
  storageState: async ({ workerStorageState }, use) => {
    await use(workerStorageState);
  },
});`,
      ],
      [
        'API client per worker',
        'Logs in through the API once, then hands each test a typed client and a factory with cleanup.',
        `// src/fixtures/data.fixtures.ts
import { randomUUID } from 'node:crypto';
import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { PatientsClient, type NewPatient, type Patient } from '../api/patients.client';

type DataFixtures = {
  patients: PatientsClient;
  createPatient: (overrides?: Partial<NewPatient>) => Promise<Patient>;
};
type ApiWorkerFixtures = { apiContext: APIRequestContext };

export const test = base.extend<DataFixtures, ApiWorkerFixtures>({
  // One authenticated API context per worker: logging in for every test is slow
  apiContext: [
    async ({ playwright }, use, workerInfo) => {
      const baseURL = workerInfo.project.use.baseURL;
      const auth = await playwright.request.newContext({ baseURL });
      const login = await auth.post('/api/login', {
        data: { email: 'api@clinic.test', password: process.env.CLINIC_PASSWORD ?? 'secret' },
      });
      await expect(login).toBeOK();
      const { token } = await login.json();
      await auth.dispose();

      const api = await playwright.request.newContext({
        baseURL,
        extraHTTPHeaders: { Authorization: \`Bearer \${token}\` },
      });
      await use(api);
      await api.dispose();
    },
    { scope: 'worker' },
  ],

  patients: async ({ apiContext }, use) => {
    await use(new PatientsClient(apiContext));
  },

  // A factory fixture: the test makes as many patients as it needs, the fixture removes them all
  createPatient: async ({ patients }, use) => {
    const created: Patient[] = [];
    await use(async (overrides = {}) => {
      const res = await patients.create({
        name: \`Patient \${randomUUID().slice(0, 8)}\`,
        dob: '1990-04-12',
        ...overrides,
      });
      await expect(res).toBeOK();
      const patient = await res.json();
      created.push(patient);
      return patient;
    });
    // Teardown runs even when the test failed. 404 is fine: the test may have deleted it.
    for (const { id } of created) {
      const res = await patients.remove(id);
      expect([204, 404]).toContain(res.status());
    }
  },
});`,
      ],
      [
        'Seed through the API, check in the UI',
        'Data arrives in milliseconds, unique per test, and disappears afterwards.',
        `// tests/patients.spec.ts
import { test, expect } from '../src/fixtures';

test('a new patient appears in search', async ({ page, createPatient }) => {
  const patient = await createPatient();

  await page.goto('/patients');
  await page.getByRole('searchbox', { name: 'Search patients' }).fill(patient.name);
  await expect(page.getByRole('row', { name: patient.name })).toBeVisible();
});

test('search narrows the list', async ({ page, createPatient }) => {
  const [first] = await Promise.all([createPatient(), createPatient()]);

  await page.goto('/patients');
  await page.getByRole('searchbox', { name: 'Search patients' }).fill(first.name);
  await expect(page.getByRole('row').filter({ hasText: /^Patient / })).toHaveCount(1);
});`,
      ],
      [
        'Accessibility scan',
        "An axe factory with the team's WCAG tags, so every scan is configured the same way.",
        `// src/fixtures/a11y.fixtures.ts
import AxeBuilder from '@axe-core/playwright';
import { test as base } from '@playwright/test';

type A11yFixtures = { makeAxeBuilder: () => AxeBuilder };

export const test = base.extend<A11yFixtures>({
  // A factory, so each test can still narrow the scan with .include() or .disableRules()
  makeAxeBuilder: async ({ page }, use) => {
    await use(() =>
      new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .exclude('#third-party-chat')
    );
  },
});`,
      ],
      [
        'Accessibility test',
        'The spec asks for the page and the scanner, nothing else.',
        `// tests/a11y.spec.ts
import { test, expect } from '../src/fixtures';

test('the dashboard has no WCAG A or AA violations', async ({ dashboardPage, makeAxeBuilder }) => {
  await expect(dashboardPage.welcome).toBeVisible();
  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});`,
      ],
    ],
  },
  {
    id: 'pitfalls',
    title: 'Common mistakes',
    tagline: 'Thirteen mistakes seen in real reviews, each with the fix',
    cols: ['Mistake', 'Why it hurts', 'Avoid vs do this'],
    rows: [
      [
        'Not awaiting `use()`',
        'Teardown runs while the test is still going. Verified: the test can even pass against data that is already gone.',
        `// Avoid
admittedPatient: async ({ patients }, use) => {
  const patient = await (await patients.create(newPatient)).json();
  use(patient);
  await patients.remove(patient.id); // runs before the test ends
},

// Do this
admittedPatient: async ({ patients }, use) => {
  const patient = await (await patients.create(newPatient)).json();
  await use(patient);
  await patients.remove(patient.id);
},`,
        true,
      ],
      [
        'Returning instead of `use()`',
        'Fails with "use() was not called in fixture".',
        `// Avoid
loginPage: async ({ page }) => new LoginPage(page),

// Do this
loginPage: async ({ page }, use) => {
  await use(new LoginPage(page));
},`,
        true,
      ],
      [
        'Importing the base `test` in a spec',
        'Custom fixtures are unknown: "Test has unknown parameter".',
        `// Avoid
import { test, expect } from '@playwright/test';

// Do this
import { test, expect } from '../src/fixtures';`,
        true,
      ],
      [
        'Destructuring `testInfo`',
        'It is not a fixture, so the test fails before it starts.',
        `// Avoid
test('attaches evidence', async ({ page, testInfo }) => {
  await testInfo.attach('page', { body: await page.screenshot(), contentType: 'image/png' });
});

// Do this
test('attaches evidence', async ({ page }, testInfo) => {
  await testInfo.attach('page', { body: await page.screenshot(), contentType: 'image/png' });
});`,
        true,
      ],
      [
        'A worker fixture that needs `page`',
        'The whole file fails to load: a worker fixture cannot depend on a test fixture.',
        `// Avoid
account: [async ({ page }, use) => {
  await use(await signUp(page));
}, { scope: 'worker' }],

// Do this
account: [async ({ browser }, use) => {
  const page = await browser.newPage();
  await use(await signUp(page));
  await page.close();
}, { scope: 'worker' }],`,
        true,
      ],
      [
        'Signing in for every test',
        'The slowest step of the suite runs hundreds of times.',
        `// Avoid
dashboardPage: async ({ page }, use) => {
  await new LoginPage(page).signInAs('nurse@clinic.test', 'secret');
  await use(new DashboardPage(page));
},

// Do this
// auth.fixtures.ts: sign in once per worker, then override storageState
storageState: async ({ workerStorageState }, use) => {
  await use(workerStorageState);
},`,
        true,
      ],
      [
        'Cleanup at the end of the test',
        'The first failing assertion skips it, and the data leaks into the next run.',
        `// Avoid
test('edits a patient', async ({ patients }) => {
  const patient = await (await patients.create(newPatient)).json();
  expect(patient.name).toBe(newPatient.name);
  await patients.remove(patient.id); // skipped when the line above fails
});

// Do this
test('edits a patient', async ({ createPatient }) => {
  const patient = await createPatient(newPatient); // removed by the fixture
  expect(patient.name).toBe(newPatient.name);
});`,
        true,
      ],
      [
        'Module-level shared state',
        "Tests depend on each other's leftovers and break under `fullyParallel`.",
        `// Avoid
let patient: Patient;
test.beforeAll(async ({ request }) => {
  patient = await (await request.post('/api/patients', { data: newPatient })).json();
});

// Do this
test('shows the patient', async ({ createPatient }) => {
  const patient = await createPatient();
  expect(patient.id).toBeTruthy();
});`,
        true,
      ],
      [
        'Hard-coded test data',
        'Two workers create the same "John Smith" and each test finds two rows.',
        `// Avoid
await patients.create({ name: 'John Smith', dob: '1980-01-01' });

// Do this
const patient = await createPatient(); // unique name, removed afterwards`,
        true,
      ],
      [
        'Sleeping in a fixture',
        'Too short on CI, too long on a laptop: flaky and slow at once.',
        `// Avoid
await page.waitForTimeout(3000); // wait for the search index

// Do this
await expect.poll(async () => (await patients.get(patient.id)).status()).toBe(200);`,
        true,
      ],
      [
        'Asking for `page` in an API test',
        'A browser context and page are created for nothing.',
        `// Avoid
test('reads a patient', async ({ page, patients }) => {
  await expect(await patients.get('p-1')).toBeOK();
});

// Do this
apiTest('reads a patient', async ({ patients }) => {
  await expect(await patients.get('p-1')).toBeOK();
});`,
        true,
      ],
      [
        'Auto for what few tests need',
        'Every test pays for seeding that three tests use.',
        `// Avoid
seededWard: [async ({ apiContext }, use) => {
  await use(await seedWard(apiContext));
}, { scope: 'worker', auto: true }],

// Do this
seededWard: [async ({ apiContext }, use) => {
  await use(await seedWard(apiContext));
}, { scope: 'worker' }],`,
        true,
      ],
      [
        '`test.extend()` in every spec',
        'Copies of the same fixture drift apart, and fixes land in one copy only.',
        `// Avoid
// patients.spec.ts, ward.spec.ts and a11y.spec.ts each define createPatient
const test = base.extend<{ createPatient: CreatePatient }>({ createPatient });

// Do this
// one definition in src/fixtures/data.fixtures.ts, merged in index.ts
import { test, expect } from '../src/fixtures';`,
        true,
      ],
    ],
  },
  {
    id: 'summary',
    title: 'Summary',
    tagline: 'Ten rules for fixtures you can defend in a design review',
    text: true,
    cols: ['Rule', 'In one line', 'Branch'],
    rows: [
      [
        'Name what you need',
        'Destructure only what the test uses; everything else stays lazy.',
        'Built-in fixtures, Lifecycle + order',
      ],
      [
        'testInfo is an argument',
        'Second for tests, third for fixtures, `test.info()` in helpers.',
        'TestInfo + WorkerInfo',
      ],
      [
        'Page objects are fixtures',
        'Specs ask for `loginPage`, they never call `new LoginPage(page)`.',
        'test.extend() + POM',
      ],
      ['Always await use()', 'Teardown belongs after it, and always runs.', 'Setup + teardown'],
      [
        'Factories for data',
        'Unique records per test, tracked and removed by the fixture.',
        'Setup + teardown, Daily recipes',
      ],
      [
        'Worker scope for cost',
        'Tokens, storage state and read-only seeds, never mutable data.',
        'Test vs worker scope',
      ],
      [
        'Auto only for guards',
        'Cheap, universal checks; anything else is opt-in.',
        'Auto fixtures',
      ],
      [
        'Options over forks',
        'Roles, flags and environments are options set per project.',
        'Option fixtures, Override built-ins',
      ],
      [
        'One import',
        'Merge every concern into one `test`, with a lean one for API specs.',
        'mergeTests()',
      ],
      [
        'Readable reports',
        '`title` the slow ones, `box` the plumbing, `timeout` the seeding.',
        'Report + timeouts',
      ],
    ],
    lead: 'Fixtures first, then page objects, then data factories, then worker-scoped auth. In that order each step builds on the last, and none of them needs a `beforeEach`.',
    leadTitle: 'What I would teach a junior first.',
  },
  {
    id: 'tips',
    title: 'Pro tips',
    tagline: 'Habits that keep a fixtures folder healthy at scale',
    text: true,
    cols: ['Tip', 'Do this', 'Payoff'],
    rows: [
      [
        'Lint for missing awaits',
        'Turn on `eslint-plugin-playwright` and `@typescript-eslint/no-floating-promises`.',
        'An unawaited `use()` fails review before it fails a run.',
      ],
      [
        'Allow the empty pattern',
        'Write `// eslint-disable-next-line no-empty-pattern` above `async ({}, use) =>`.',
        'ESLint stays strict everywhere else.',
      ],
      [
        'Name by what the test gets',
        '`dashboardPage`, `createPatient`, `allowedConsoleErrors`, not `setup1` or `helper`.',
        'Specs read like requirements.',
      ],
      [
        'Fixtures check only themselves',
        'A fixture asserts its own setup worked, like `await expect(res).toBeOK()`. Feature checks stay in tests.',
        'A red fixture means broken setup, never a product bug in disguise.',
      ],
      [
        'Stub, do not abort',
        'Fulfil third-party scripts with an empty body instead of `route.abort()`.',
        'No "Failed to load resource" noise for the console guard.',
      ],
      [
        'Give dates an offset',
        "`new Date('2026-03-02T09:00:00+01:00')`, never a bare date string.",
        'The clock fixture means the same moment on every CI agent.',
      ],
      [
        'Own the folder',
        'Add `src/fixtures/` to CODEOWNERS and review it like production code.',
        'A change that touches every spec gets the right reviewer.',
      ],
      [
        'Read the report',
        'Look at fixture time in the HTML report or trace before moving anything to worker scope.',
        'Optimise the slow setup, not the one you suspect.',
      ],
    ],
  },
];

// The map: a root, four groups read clockwise (1 to 4), and one branch per section. Leaves are
// memory joggers; a leaf with an id links to that section (a sub-branch). icon names a line icon
// from js/mind-map.js.
const MIND_MAP = {
  root: 'Playwright fixtures',
  sub: 'Setup you ask for, teardown you never forget',
  icon: 'plug',
  start: { id: 'basics', label: 'Start: in one minute' },
  recap: [
    { id: 'summary', label: 'Recap: summary' },
    { id: 'tips', label: 'Pro tips' },
  ],
  groups: [
    {
      name: 'Know the built-ins',
      branches: [
        {
          id: 'builtins',
          label: 'Built-in fixtures',
          icon: 'box',
          leaves: ['`page`, `context`, `request`', '`browser` is worker scoped', 'all lazy'],
        },
        {
          id: 'testinfo',
          label: 'TestInfo + WorkerInfo',
          icon: 'info',
          leaves: ['an argument, not a fixture', '`attach()`, `outputPath()`', '`parallelIndex`'],
        },
        {
          id: 'lifecycle',
          label: 'Lifecycle + order',
          icon: 'cycle',
          leaves: ['dependencies first', 'teardown in reverse', 'runs on failure'],
        },
      ],
    },
    {
      name: 'Build your own',
      branches: [
        {
          id: 'extend',
          label: 'test.extend() + POM',
          icon: 'puzzle',
          heart: true,
          leaves: [
            'page objects as fixtures',
            'typed: test, then worker',
            { id: 'hooks', text: 'vs `beforeEach` / `afterEach`' },
          ],
        },
        {
          id: 'teardown',
          label: 'Setup + teardown',
          icon: 'broom',
          leaves: ['`await use(value)`', 'factory fixtures', 'second actor, own context'],
        },
        {
          id: 'scopes',
          label: 'Test vs worker scope',
          icon: 'layers',
          leaves: ['test for isolation', 'worker for cost', 'setup project for once'],
        },
        {
          id: 'auto',
          label: 'Auto fixtures',
          icon: 'bolt',
          leaves: ['console error guard', 'stub third parties', 'attach on failure'],
        },
      ],
    },
    {
      name: 'Configure and compose',
      branches: [
        {
          id: 'options',
          label: 'Option fixtures',
          icon: 'sliders',
          leaves: ['`{ option: true }`', 'per project, per file', 'roles and flags'],
        },
        {
          id: 'overrides',
          label: 'Override built-ins',
          icon: 'pencil',
          leaves: ['`storageState` signs in', '`context` sets the clock', 'wrap, do not replace'],
        },
        {
          id: 'compose',
          label: 'mergeTests()',
          icon: 'merge',
          leaves: ['one import per spec', 'lean `apiTest`', '`mergeExpects()` too'],
        },
        {
          id: 'report',
          label: 'Report + timeouts',
          icon: 'stopwatch',
          leaves: ['`title` names it', '`box` hides plumbing', 'own `timeout`'],
        },
      ],
    },
    {
      name: 'Ship it daily',
      branches: [
        {
          id: 'recipes',
          label: 'Daily recipes',
          icon: 'checklist',
          leaves: ['sign in once per worker', 'seed by API, check in UI', 'axe scan fixture'],
        },
        {
          id: 'pitfalls',
          label: 'Common mistakes',
          icon: 'warning',
          leaves: ['13 mistakes, 13 fixes', 'always `await use()`', 'never sleep'],
        },
      ],
    },
  ],
};

// The lifecycle ribbon: the order Playwright runs each stage, measured on 1.65.1 by logging
// from a fixture at every step. scope colours the step: worker, test, hook or the test body.
const FLOW = [
  { scope: 'worker', title: 'Worker fixtures up', text: 'auto first, then what `beforeAll` needs' },
  { scope: 'hook', title: '`beforeAll`', text: 'once per worker, per file' },
  { scope: 'test', title: 'Test fixtures up', text: 'auto first, then what `beforeEach` needs' },
  { scope: 'hook', title: '`beforeEach`', text: 'for every test' },
  { scope: 'test', title: 'The rest, lazily', text: 'only what the test names' },
  { scope: 'body', title: 'Your test runs', text: 'inside every `use()`' },
  { scope: 'hook', title: '`afterEach`', text: 'for every test' },
  { scope: 'test', title: 'Test teardown', text: 'reverse order, pass or fail' },
  { scope: 'hook', title: '`afterAll`', text: 'once per worker, per file' },
  { scope: 'worker', title: 'Worker teardown', text: 'when the worker shuts down' },
];

// The dashboard tiles each example uses, in the order the strips list them: [pattern, tile].
// A code example gets an "On the dashboard" strip of every matching tile, and a chip that
// matches links to its tile. Fixtures first, then config, test API, hooks, browser and network,
// locators, assertions, API calls.
const TILES = [
  [/\b(?:test|base)\.extend\b/, 'test.extend()'],
  [/await use\([^;]*\);(?:[ \t]*\/\/[^\n]*)?\n\s*(?![\s}\]])/, 'Fixture setup & teardown'],
  [/scope: 'worker'/, 'Worker-scoped fixture'],
  [/auto: true/, 'Auto fixture'],
  [/option: true/, 'Option fixtures'],
  [/^\s*(?:page|context|storageState|request|browser): async \(\{/m, 'Override a built-in fixture'],
  [/\bmergeTests\b/, 'mergeTests()'],
  [
    /\{ (?:scope|auto)[^}\n]*\b(?:title|box|timeout):|^\{ timeout: |^(?:title|box: true|timeout)$/,
    'Fixture options (title, box, timeout)',
  ],
  [/\bstorageState\b/, 'storageState auth'],
  [/\bdependencies: \[/, 'projects (dependencies)'],
  [/\bbaseURL\b/, 'baseURL'],
  [/\bfullyParallel\b/, 'fullyParallel'],
  [/\btest\.use\(/, 'test.use()'],
  [/\btest\.info\(\)/, 'test.info()'],
  [/\btest\.skip\(/, 'test.skip()'],
  [/\bbeforeAll\b/, 'beforeAll()'],
  [/\bbeforeEach\b/, 'beforeEach()'],
  [/\bafterEach\b/, 'afterEach()'],
  [/\bafterAll\b/, 'afterAll()'],
  [/\bclock\.setFixedTime\(/, 'clock.setFixedTime()'],
  [/\btimezoneId\b/, 'Clock + timezoneId'],
  [/\baddInitScript\(/, 'addInitScript()'],
  [/\bcontext\.route\(/, 'context.route()'],
  [/\broute\.fulfill\(/, 'route.fulfill()'],
  [/\bon\('console'/, 'on(console)'],
  [/\bon\('pageerror'/, 'on(pageerror)'],
  [/\bon\('response'/, "on('response')"],
  [/\bAxeBuilder\b/, 'AxeBuilder - WCAG tags & rules'],
  [/\bcdp\.send\(/, 'cdpSession.send()'],
  [/\.goto\(/, 'goto()'],
  [/\.screenshot\(/, 'screenshot()'],
  [/\bwaitForTimeout\(/, 'waitForTimeout()'],
  [/\bgetByRole\(/, 'getByRole()'],
  [/\bgetByLabel\(/, 'getByLabel()'],
  [/\bgetByTestId\(/, 'getByTestId()'],
  [/\.filter\(\{/, 'filter()'],
  [/\.toBeVisible\(/, 'toBeVisible()'],
  [/\.toBeHidden\(/, 'toBeHidden()'],
  [/\.toBeEnabled\(/, 'toBeEnabled()'],
  [/\.toHaveText\(/, 'toHaveText()'],
  [/\.toHaveCount\(/, 'toHaveCount()'],
  [/\.toHaveTitle\(/, 'toHaveTitle()'],
  [/\.toBeOK\(/, 'toBeOK()'],
  [/\bexpect\.poll\(/, 'expect.poll()'],
  [/\brequest\.get\b/, 'request.get()'],
  [/\brequest\.post\b|\bauth\.post\(/, 'request.post()'],
];

// Expose for tests via page.evaluate() (same rationale as window.categories)
window.fixtureSections = SECTIONS;
window.fixtureMindMap = MIND_MAP;
window.fixtureFlow = FLOW;
window.fixtureTiles = TILES.map(([pattern, name]) => [pattern.source, pattern.flags, name]);

// Column that holds method names, per section: those chips link back to a dashboard search.
// Chips and examples that match TILES link straight to their tile instead.
const LINK_COLUMN = { builtins: 0 };

// The lifecycle ribbon: one numbered step per stage, coloured by who owns it
const SCOPE_LABEL = { worker: 'worker', test: 'test', hook: 'hook', body: 'test body' };
function renderFlow(el = document.getElementById('flow')) {
  if (!el) return;
  el.innerHTML = FLOW.map(
    (step, i) =>
      `<li class="fx-step fx-${step.scope}"><span class="fx-n">${i + 1}</span>` +
      `<span class="fx-scope">${SCOPE_LABEL[step.scope]}</span>` +
      `<strong class="fx-title">${inline(step.title, false, TILES)}</strong>` +
      `<span class="fx-text">${inline(step.text, false, TILES)}</span></li>`
  ).join('');
}

renderGuide(SECTIONS, { linkColumns: LINK_COLUMN, tiles: TILES });
renderMindMap(MIND_MAP);
renderFlow();
