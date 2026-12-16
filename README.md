# Next.js + Playwright + Monocart: Browser and Server Coverage

This example uses Next.js 16, Turbopack, and Playwright to generate a single V8 coverage report from code executed in Chromium and on the Next.js Node.js server.

## 1. Install dependencies

Requires Node.js 22.18+.

| Dependency | Role |
| --- | --- |
| [`@playwright/test`](https://www.npmjs.com/package/@playwright/test) | Runs the end-to-end tests, starts the Next.js test server, and provides the Chromium coverage API. |
| [`monocart-reporter`](https://www.npmjs.com/package/monocart-reporter) | Integrates with Playwright, generates the test report, and accepts coverage from both runtimes through `addCoverageReport()`. |
| [`monocart-coverage-reports`](https://www.npmjs.com/package/monocart-coverage-reports) | Provides the CDP client used to request server coverage, maps and merges the V8 data, and generates the coverage reports. |

`monocart-reporter` already installs `monocart-coverage-reports` as a dependency, so no separate install is needed to generate coverage reports. This example also declares it directly because [global-teardown.js](global-teardown.js) imports its `CDPClient` for server coverage.

Install the project dependencies, then download Chromium for Playwright:

```sh
npm install
npx playwright install chromium
```

## 2. Prepare the Next.js test server

**No production build is required for coverage.** This example uses `next dev`, which compiles pages on demand with Turbopack and provides the source maps needed for the report. `npm run build` is an optional production build check, not part of the coverage workflow.

The `webServer` setting in [playwright.config.ts](playwright.config.ts) starts a fresh server through `npm run test:command`. The scripts in [package.json](package.json) clear `.temp/server-v8-coverage/` and start Next.js with `NODE_V8_COVERAGE=.temp/server-v8-coverage` and `NODE_OPTIONS=--inspect=9229`.

Don't start a separate dev server before running the tests. Keep the app port (`3000` by default, or `PORT` when set) and inspector ports `9229` and `9230` free. In this setup, the Next.js server process that handles requests listens for inspector connections on `9230`.

## 3. Collect browser coverage

The automatic fixture in [e2e/fixtures.js](e2e/fixtures.js) starts Playwright's Chromium coverage API before each test. It sets `resetOnNavigation: false` so navigation doesn't discard earlier coverage. After each test, the fixture stops collection and submits the results to `monocart-reporter` with `addCoverageReport()`.

**Where it is stored:** Browser coverage is held in memory until the fixture submits it. MCR then caches it under `.temp/monocart-report/coverage/.cache/` for merging. By default, MCR removes this temporary cache after generating the reports; there is no separate browser coverage file in `.temp/test-results/`.

## 4. Collect server coverage

After the tests finish, but before Playwright stops Next.js, [global-teardown.js](global-teardown.js) connects to the server's inspector on port `9230`. It uses `CDPClient.writeCoverage()` to ask Node.js to flush its V8 data. The teardown reads the raw files, keeps the relevant Next.js server bundles, attaches their generated source, and submits the results through the same `addCoverageReport()` API.

**Where it is stored:** Node.js writes raw `coverage-*.json` files to `.temp/server-v8-coverage/`. Those files remain after the run and are cleared before the next test run. The filtered data submitted by the teardown goes into the same temporary MCR cache as the browser data.

## 5. Merge and filter coverage

```text
Playwright starts Next.js and runs the tests
  -> After each test: the fixture submits Chromium coverage
  -> After all tests: global teardown flushes and submits Node.js coverage while Next.js is still running
  -> Playwright stops Next.js
  -> MCR maps both datasets back to source, merges them, and writes one combined coverage report (HTML and JSON)
```

Both runtimes submit coverage data before any coverage report is generated. The server data is not appended to an existing browser report.

The `coverageReportOptions` in [playwright.config.ts](playwright.config.ts) tell MCR which data to keep and how to display it:

| Option | Purpose |
| --- | --- |
| `entryFilter` | Keep raw coverage entries for browser assets under `/_next/` and Next.js server bundles under `.next/`. |
| `sourceFilter` | Keep source-map entries that refer to `src/app`. |
| `sourcePath` | Strip known bundle prefixes so the report uses consistent source paths. |
| `outputFilter` | Limit the final report to JS/TS source files under `src/app`, excluding CSS, generated bundles, and synthetic proxy modules. |
| `reports` | Write the V8 HTML report (`v8`), the V8 JSON report (`v8-json`), and the console summary (`console-details`). |

MCR uses Turbopack's source maps to merge coverage against the original files. A file that runs in both Node.js and Chromium, such as `counter.tsx`, appears only once in the final report.

## 6. Run the tests and view the reports

```sh
npm test
```

Test outputs are grouped under `.temp/`, which is ignored by Git:

- **HTML coverage:** `.temp/monocart-report/coverage/index.html`
- **V8 JSON coverage:** `.temp/monocart-report/coverage/coverage-report.json`
- **Monocart test report:** `.temp/monocart-report/index.html`
- **Playwright artifacts** (such as traces and screenshots, when captured): `.temp/test-results/`

| Test | What to look for |
| --- | --- |
| [Home and About navigation](e2e/app.spec.ts) | Navigation starts in Chromium, but About renders in Node.js and calls `request({ id: 1 })`. The success path in `actions.ts` is covered; the error path is not. |
| [Counter interaction](e2e/counter.spec.ts) | The component body runs during server prerendering and browser hydration. The click handler and `useEffect` run only in Chromium. With two clicks, the `count > 1` branch is taken, while the `count > 2` and `count > 100` branches are not. |
