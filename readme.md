# 🎭 VitalHub Playwright Commands Cheat Sheet

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Dashboard-0a7cff?style=for-the-badge)](https://youvegotnigel.github.io/playwright-commands-cheat-sheet/)
[![Playwright Version](https://img.shields.io/badge/Playwright-1.65.1-2EAD33?style=for-the-badge&logo=playwright)](https://playwright.dev/)

An interactive browser-based reference for Playwright users who want to quickly browse commands, examples, and official docs links in one place.

![Dashboard](images/dashboard.jpeg)
*Grid view -> search and filter every command, with tiles coloured by category family*

![Command modal](images/description.jpg)
*Command modal -> difficulty badge, description, code snippet, tip, copy button, and docs link*

## Features
- Difficulty levels: Beginner, Intermediate, and Advanced
- Category filter tabs
- Flat and Grouped view modes
- Search across name, description, tip, and code
- Copy-to-clipboard on every snippet
- Direct links to official Playwright docs
- Six guide pages, reached from the **Commands / Waits / Selectors / Async / Mocks / API Tests / Fixtures** tabs at the top of every page:
  - **Waits** (the waiting guide): auto-waiting, explicit waits, timeouts and pitfalls
  - **Selectors** (the locator guide): the locator priority ladder, precise role locators, scoping and filtering, lists and tables, frames and shadow DOM, strict mode, and fragile vs robust locators
  - **Async** (the async guide): mastering async TypeScript in Playwright tests: forgotten awaits, loops, parallel work, tests with two or more browsers that talk to each other, events, fixtures and lint rules
  - **Mocks** (the network mocking guide): how much to fake, the four route outcomes, URL matching, handler order, HAR record and replay, WebSockets and offline, asserting on traffic and the mistakes that make mocked tests lie
  - **API Tests** (the API testing mind map): a clickable mind map of a fixture-driven API test framework in TypeScript: framework structure, fixtures, config, authentication, GET / POST / PUT / PATCH / DELETE, assertions, other request options, API + UI hybrid tests, the runner and reports, sixteen junior mistakes with fixes, a summary and pro tips
  - **Fixtures** (the fixtures mind map): a clickable, icon-led mind map of Playwright fixtures in TypeScript, with a lifecycle ribbon showing the exact run order: built-in fixtures, TestInfo and WorkerInfo, `test.extend()` with page objects, setup and teardown, test vs worker scope, auto fixtures, option fixtures, overriding built-ins, `mergeTests()`, report titles and timeouts, daily recipes (sign in once per worker, API data factories with cleanup, axe scans, console error guards), thirteen common mistakes with fixes, a summary and pro tips

  All have copyable examples and links back to the matching commands.

## Categories
Config, Setup, CLI, Query, Accessibility, Action, Utility, Clock & Time, Media & Audio, Tracing & Debugging, Network & Mocking, Assertions, API, Fixtures, Patterns, Component Testing

## How to Use
1. Open [playwright commands cheat sheet](https://youvegotnigel.github.io/playwright-commands-cheat-sheet/) in your browser
2. Use **⭐ Start Here** to see beginner commands if you are new to Playwright
3. Click any tile to see the full description, code example, and tip
4. Use the **search bar** to find commands by name, description, or keyword
5. Use the **category filter tabs** to focus on one area at a time
6. Toggle **Grouped** view to see commands organised under their category headers
7. Click **Docs ↗** in the modal to open the official Playwright documentation

## Project Structure
```text
playwright-commands-cheat-sheet/
├── images/
│   ├── dashboard.jpeg
│   └── description.jpg
├── js/
│   ├── app.js
│   ├── meta-bar.js
│   ├── guide.js        # Shared guide renderer (tables, chips, Copy, links back)
│   ├── waiting.js      # Waiting guide content
│   ├── locators.js     # Locator guide content
│   ├── async.js        # Async guide content
│   ├── mocking.js      # Mocking guide content
│   ├── api-testing.js  # API testing mind map content (SECTIONS + MIND_MAP)
│   ├── fixtures.js     # Fixtures mind map content (SECTIONS + MIND_MAP + FLOW)
│   ├── mind-map.js     # Mind map renderer (branches, links, breadcrumbs)
│   ├── page-tabs.js    # Page tab icon animation on click
│   └── data/
│       ├── index.js        # imports each category and exports `categories`
│       ├── config.js
│       ├── setup.js
│       ├── actions.js
│       ├── queries.js
│       ├── assertions.js
│       ├── utility.js
│       ├── api.js
│       ├── accessibility.js
│       ├── patterns.js
│       └── cli.js
├── tests/
│   ├── cheatsheet.spec.js
│   ├── data-integrity.spec.js
│   ├── waiting-guide.spec.js
│   ├── locator-guide.spec.js
│   ├── async-guide.spec.js
│   ├── mocking-guide.spec.js
│   ├── api-guide.spec.js
│   ├── guide-renderer.spec.js
│   ├── mind-map.spec.js
│   └── page-switch.spec.js
├── index.html
├── waiting.html
├── locators.html
├── async.html
├── mocking.html
├── api-testing.html
├── fixtures.html
├── playwright.config.js
├── style.css
├── package.json
├── LICENSE
└── README.md
```

## Contributing
### Adding a New Command
Open the relevant category file in [js/data/](js/data/) (e.g. [js/data/queries.js](js/data/queries.js) for a locator, [js/data/cli.js](js/data/cli.js) for a CLI flag), and add a new object to its `items` array:

```javascript
{
  name:  'commandName()',
  level: 'beginner',        // 'beginner' | 'intermediate' | 'advanced'
  desc:  'Plain-English explanation of what it does.',
  tip:   'When to use it, gotchas, or alternatives.',
  docs:  'https://playwright.dev/docs/...',
  code:  `await page.commandName();`
},
```

### Adding a New Category
Create a new file in [js/data/](js/data/) (e.g. `js/data/network.js`) that default-exports the category object:

```javascript
/** @type {import('./index.js').Category} */
export default {
  cat:   'CategoryName',
  cls:   'category-css-class',
  color: '#hexcolor',
  items: [ /* commands go here */ ]
};
```

Then register it in [js/data/index.js](js/data/index.js) by importing the file and adding it to the `categories` array.

Finally, add the corresponding CSS class in [style.css](style.css):

```css
.category-css-class {
  background: #color; /* flat pastel fill, at least 4.5:1 against #0f172a */
}
```

## Author
* **Nigel Mulholland** - [Linkedin](https://www.linkedin.com/in/nigel-mulholland/)
