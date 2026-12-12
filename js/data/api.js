/** @type {import('./index.js').Category} */
export default {
  cat: 'API',
  cls: 'api',
  color: '#feb671',
  items: [
    {
      name: 'request.get()',
      level: 'beginner',
      desc: 'Sends an HTTP GET request from within the test. Returns a response object you can assert against.',
      tip: 'Use to verify API behaviour directly, or to fetch data before asserting on it without going through the UI. Since v1.65 a string or URLSearchParams params value is appended to the query the URL already has, instead of replacing it.',
      docs: 'https://playwright.dev/docs/api/class-apirequestcontext#api-request-context-get',
      code: `const res = await request.get('/api/users');
expect(res.status()).toBe(200);

const body = await res.json();
expect(body).toHaveLength(10);

// Query params append to the URL's own query (v1.65+)
await request.get('/api/users?role=admin', { params: 'page=2' });
// GET /api/users?role=admin&page=2`,
    },

    {
      name: 'request.post()',
      level: 'beginner',
      desc: 'Sends an HTTP POST request with a JSON body. Use for creating resources or logging in via API.',
      tip: 'Faster than UI login flows. Log in via API and inject the session token. Saves many seconds per test.',
      docs: 'https://playwright.dev/docs/api/class-apirequestcontext#api-request-context-post',
      code: `const res = await request.post('/api/login', {
  data: {
    email: 'test@mail.com',
    password: 'secret'
  }
});
expect(res.status()).toBe(200);`,
    },

    {
      name: 'request.put()',
      level: 'intermediate',
      desc: 'Sends an HTTP PUT request to fully replace a resource.',
      tip: 'Use to set up test state via API rather than navigating through the UI. Much faster for test setup.',
      docs: 'https://playwright.dev/docs/api/class-apirequestcontext#api-request-context-put',
      code: `const res = await request.put('/api/users/1', {
  data: { name: 'Updated Name', role: 'admin' }
});
expect(res.status()).toBe(200);`,
    },

    {
      name: 'request.patch()',
      level: 'intermediate',
      desc: 'Sends an HTTP PATCH request to partially update a resource.',
      tip: 'Use PATCH when you only want to update specific fields, not replace the whole resource.',
      docs: 'https://playwright.dev/docs/api/class-apirequestcontext#api-request-context-patch',
      code: `const res = await request.patch('/api/users/1', {
  data: { status: 'active' }
});
expect(res.status()).toBe(200);`,
    },

    {
      name: 'request.delete()',
      level: 'intermediate',
      desc: 'Sends an HTTP DELETE request to remove a resource.',
      tip: 'Use in afterEach() to clean up test data that was created during a test run.',
      docs: 'https://playwright.dev/docs/api/class-apirequestcontext#api-request-context-delete',
      code: `const res = await request.delete('/api/users/1');
expect(res.status()).toBe(204);`,
    },

    {
      name: 'request.head()',
      level: 'intermediate',
      desc: 'Sends an HTTP HEAD request: the same status and headers as a GET, without the response body.',
      tip: 'A cheap check for health endpoints, file existence, cache and ETag headers or content length, without downloading the payload.',
      docs: 'https://playwright.dev/docs/api/class-apirequestcontext#api-request-context-head',
      code: `const res = await request.head('/files/discharge-summary.pdf');
await expect(res).toBeOK();
expect(res.headers()['content-type']).toBe('application/pdf');
expect(Number(res.headers()['content-length'])).toBeGreaterThan(0);`,
    },

    {
      name: 'apiResponse.ok() / status()',
      level: 'beginner',
      desc: 'Reads the outcome of an API call: ok() is true for statuses 200 to 299, status() returns the code and statusText() the reason phrase.',
      tip: 'In assertions prefer await expect(res).toBeOK(): on failure it prints the call log (method, URL, headers, status) and a text response body, where a bare ok() check only says false. Use status() for exact expectations such as 201 or 204.',
      docs: 'https://playwright.dev/docs/api/class-apiresponse#api-response-ok',
      code: `const res = await request.post('/api/patients', { data: { name: 'Ada Lovelace' } });

expect(res.ok()).toBe(true); // any 2xx
expect(res.status()).toBe(201); // exactly Created
expect(res.statusText()).toBe('Created');

// Better failure output for the common case
await expect(res).toBeOK();`,
    },

    {
      name: 'apiResponse.headersArray()',
      level: 'intermediate',
      desc: 'Returns every response header as a list of name and value pairs, keeping headers that appear more than once, such as several Set-Cookie lines. headers() returns them as one object instead.',
      tip: 'Names in headersArray() keep their original case, while headers() lowercases them. For binary payloads such as PDFs and images, read body(), which returns a Buffer.',
      docs: 'https://playwright.dev/docs/api/class-apiresponse#api-response-headers-array',
      code: `const res = await request.post('/api/login', {
  data: { email: 'nurse@clinic.test', password: process.env.CLINIC_PASSWORD },
});

const cookies = res
  .headersArray()
  .filter((h) => h.name.toLowerCase() === 'set-cookie')
  .map((h) => h.value);
expect(cookies).toEqual(
  expect.arrayContaining([expect.stringContaining('session='), expect.stringContaining('csrf=')])
);

// Binary payloads: body() returns a Buffer
const pdf = await request.get('/files/discharge-summary.pdf');
expect((await pdf.body()).subarray(0, 4).toString()).toBe('%PDF');`,
    },

    {
      name: 'apiResponse.timing()',
      level: 'advanced',
      desc: 'Returns resource timing for an API response: an absolute startTime plus the DNS, connect, TLS, request, and response milestones. Lets an API test assert on latency without a separate HTTP client. Added in Playwright v1.62.',
      tip: 'Every field except startTime is measured in milliseconds relative to startTime, and anything unavailable comes back as -1. Responses replayed from a HAR file report -1 for all of them. For a redirect chain you get the timing of the last request only.',
      docs: 'https://playwright.dev/docs/api/class-apiresponse#api-response-timing',
      code: `const res = await request.get('/api/users');
const t = res.timing();

// Time to first byte, relative to the start of the request
expect(t.responseStart).toBeLessThan(500);

// Full round trip, in milliseconds
const total = t.responseEnd - t.requestStart;
console.log('total ms', total);

// Unavailable values are -1, so guard before using them
if (t.domainLookupEnd !== -1) {
  console.log('dns ms', t.domainLookupEnd - t.domainLookupStart);
}`,
    },

    {
      name: 'request.addCookies() / cookies()',
      level: 'intermediate',
      desc: 'Manages the cookie jar of an API request context: addCookies() seeds cookies, cookies() reads them, and clearCookies() removes them. Mirrors the BrowserContext cookie methods. Added in Playwright v1.64.',
      tip: 'Seed a session cookie once and every following request.* call sends it, with no hand-built Cookie header. clearCookies() takes the same name, domain and path filters as context.clearCookies(). Since v1.65 cookies(url) matches by RFC 6265: host-only cookies are not returned for subdomains, and a Path=/api cookie does not match /apiv2. Since v1.66 addCookies() with a url and no explicit path defaults to the RFC 6265 path, without its final slash, so https://example.com/api/login now gets /api instead of /api/.',
      docs: 'https://playwright.dev/docs/api/class-apirequestcontext#api-request-context-add-cookies',
      code: `await request.addCookies([
  { name: 'session-id', value: '42', url: 'https://example.com' },
]);

// Sent automatically with every request from this context
const res = await request.get('https://example.com/api/me');
await expect(res).toBeOK();

console.log(await request.cookies('https://example.com'));
await request.clearCookies({ name: 'session-id' });`,
    },

    {
      name: 'apiRequestContext.dispose()',
      level: 'intermediate',
      desc: 'Releases an API request context made with request.newContext(), together with the responses it stored in memory. Any call on a disposed context throws.',
      tip: 'The built-in request fixture is disposed for you, the contexts you create are not. Create them in a fixture and dispose after use() so they close even when a test fails. Read every body you need first, since stored responses go with the context.',
      docs: 'https://playwright.dev/docs/api/class-apirequestcontext#api-request-context-dispose',
      code: `// fixtures.ts: one authenticated API context per worker
apiContext: [async ({ playwright }, use) => {
  const ctx = await playwright.request.newContext({
    baseURL: 'https://api.clinic.test',
    extraHTTPHeaders: { Authorization: \`Bearer \${process.env.API_TOKEN}\` },
  });
  await use(ctx);
  await ctx.dispose(); // runs even when a test failed
}, { scope: 'worker' }],`,
    },
  ],
};
