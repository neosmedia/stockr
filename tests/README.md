# Tests

Unit tests use Vitest. End to end tests use Playwright. Install once, in this folder (your `package.json` is not changed for you):

    npm i -D vitest @playwright/test
    npx playwright install chromium

Add these two lines to `scripts` in `package.json`:

    "test": "vitest run --config tests/vitest.config.js",
    "test:e2e": "playwright test --config tests/playwright.config.js"

Run `npm test` for the unit tests. For the end to end tests, run `npm run build && npm run preview` in one terminal and `npm run test:e2e` in another.
What is covered now: week and season boundaries in UTC, the year in review window, and a smoke test of the demo app.
