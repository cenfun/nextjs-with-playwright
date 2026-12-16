# Next.js + Playwright

This example uses Next.js 16 with Turbopack and Playwright to generate a combined browser and server V8 coverage report. Use Node.js 22.18+ on the 22.x line, or Node.js 24+.

## Run locally

```sh
npm install
npm run dev
```

Use `npm run build` to verify a production build.

## Generate a coverage report

```sh
npx playwright install chromium
npm test
```

Playwright starts its own instrumented Next.js dev server on port `3000` (or `PORT` when set). Stop any server already using that port before running the tests. The test server also needs inspector ports `9229` and `9230` to be free.

### Tools used

This example uses two Monocart packages together:

| Tool | Role |
| --- | --- |
| [`monocart-reporter`](https://www.npmjs.com/package/monocart-reporter) | Integrates with Playwright, produces the test report, and accepts browser and server coverage through `addCoverageReport()`. |
| [`monocart-coverage-reports`](https://www.npmjs.com/package/monocart-coverage-reports) | Provides the CDP client used to request the server's V8 coverage, maps and merges both sets of coverage data, and generates the HTML and V8 JSON coverage reports. |

### How browser and server coverage are combined

- [e2e/fixtures.js](e2e/fixtures.js) collects browser V8 coverage through Chromium's Playwright coverage API.
- [global-teardown.js](global-teardown.js) asks the Next.js Node.js process on inspector port `9230` to write its V8 coverage before Playwright stops the server.
- [playwright.config.ts](playwright.config.ts) configures Monocart Coverage Reports (MCR) to map both sets of data back to the original `src/app` files using Turbopack's source maps. If the same file runs in both environments, its coverage appears in a single source entry.

### What to look for in the report

| Example | Where it runs | Expected coverage |
| --- | --- | --- |
| [Home and About navigation](e2e/app.spec.ts) | The click starts in Chromium; the root layout and page components run on the server. | About calls `request({ id: 1 })` while rendering in Node.js. The success path in `actions.ts` is covered; the error path is not. |
| [Counter interaction](e2e/counter.spec.ts) | Next.js prerenders `Counter` on the server on a full page load. Chromium hydrates it and runs its effect and click handler. | Both runtimes contribute to the same `counter.tsx` entry. After two clicks, the `count > 1` branch is taken, while the `count > 2` and `count > 100` branches remain untaken. |

Open the HTML report at `monocart-report/coverage/index.html` or the V8 JSON report at `monocart-report/coverage/coverage-report.json`.

This example targets Turbopack in development mode (`next dev`), with Chromium for browser coverage and Node.js for server coverage. The reports include JS/TS source files under `src/app`, not CSS or generated bundles.
