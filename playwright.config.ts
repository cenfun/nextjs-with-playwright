import { defineConfig, devices } from '@playwright/test';

import type { CoverageReportOptions } from 'monocart-reporter';

// Merge Chromium coverage from e2e/fixtures.js with Node.js coverage from
// global-teardown.js, using source maps to report both against the original files.
const coverageReportOptions: CoverageReportOptions = {
    // logging: 'debug',
    name: 'Next.js V8 Coverage Report',

    entryFilter: (entry) => {
        // Accept browser assets and files executed by the Next.js server.
        return entry.url.includes('/_next/') || /\/\.next\/(?:dev\/)?server\//.test(entry.url);
    },

    sourceFilter: (sourcePath) => {
        return sourcePath.includes('src/app');
    },

    sourcePath: (fileSource) => {
        const list = ['_N_E/', 'nextjs-with-playwright/'];
        for (const pre of list) {
            if (fileSource.startsWith(pre)) {
                return fileSource.slice(pre.length);
            }
        }
        return fileSource;
    },

    // Exclude generated bundles and Turbopack's synthetic proxy modules.
    outputFilter: 'src/app/**/*.{js,jsx,ts,tsx}',
    reports: ['v8', 'v8-json', 'console-details']
};

// Use process.env.PORT by default and fallback to port 3000
const PORT = process.env.PORT || 3000;

// Set webServer.url and use.baseURL with the location of the WebServer respecting the correct set port
const baseURL = `http://localhost:${PORT}`;

// Reference: https://playwright.dev/docs/test-configuration
export default defineConfig({
    // Timeout per test
    timeout: 30 * 1000,
    // Test directory
    testDir: './e2e',
    // If a test fails, retry it additional 2 times
    retries: 2,
    // Artifacts folder where screenshots, videos, and traces are stored.
    outputDir: '.temp/test-results/',

    // Run your local dev server before starting the tests:
    // https://playwright.dev/docs/test-advanced#launching-a-development-web-server-during-the-tests
    webServer: {
        command: 'npm run test:command',
        url: baseURL,
        timeout: 120 * 1000,
        stdout: 'pipe',
        stderr: 'pipe',
        // Coverage requires the instrumented server started by Playwright.
        reuseExistingServer: false
    },

    globalTeardown: './global-teardown.js',

    reporter: [
        ['list'],
        ['monocart-reporter', {
            outputFile: '.temp/monocart-report/index.html',
            coverage: coverageReportOptions

        }]
    ],

    use: {
        // Use baseURL so to make navigations relative.
        // More information: https://playwright.dev/docs/api/class-testoptions#test-options-base-url
        baseURL,

        // Retry a test if its failing with enabled tracing. This allows you to analyze the DOM, console logs, network traffic etc.
        // More information: https://playwright.dev/docs/trace-viewer
        trace: 'retry-with-trace'

        // All available context options: https://playwright.dev/docs/api/class-browser#browser-new-context
        // contextOptions: {
        //   ignoreHTTPSErrors: true,
        // },
    },

    projects: [
        {
            name: 'Desktop Chrome',
            use: {
                ...devices['Desktop Chrome']
            }
        }
        // {
        //   name: 'Desktop Firefox',
        //   use: {
        //     ...devices['Desktop Firefox'],
        //   },
        // },
        // {
        //   name: 'Desktop Safari',
        //   use: {
        //     ...devices['Desktop Safari'],
        //   },
        // },
        // Test against mobile viewports.
        // {
        //   name: 'Mobile Chrome',
        //   use: {
        //     ...devices['Pixel 5'],
        //   },
        // },
        // {
        //   name: 'Mobile Safari',
        //   use: devices['iPhone 12'],
        // },
    ]
});
