import { test, expect } from './fixtures';

test('should count by click', async ({ page }) => {
    // A full page load prerenders Counter in Node.js, even though it is a Client Component.
    // Chromium then hydrates it. MCR maps both runs back to the same counter.tsx entry.
    await page.goto('/');

    // Clicks and the resulting useEffect runs are browser-only coverage.
    await page.getByText('Click me').click();
    await expect(page.locator('.count')).toContainText('You clicked 1 times');

    await page.getByText('Click me').click();
    await expect(page.locator('.count')).toContainText('You clicked 2 times');

    // Stop at 2 so the report shows both covered and uncovered browser code:
    // The count > 1 branch is taken; the other branches need 3 and 101 clicks.
});
