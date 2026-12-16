import { test, expect } from './fixtures';

test('should navigate to the about page', async ({ page }) => {
    // Loading Home also renders the root layout and Home Server Component in Node.js.
    await page.goto('/');

    // The click starts in Chromium, but the About Server Component runs in Node.js.
    await page.click('text=About');
    await expect(page).toHaveURL('/about');
    await expect(page.locator('h1')).toContainText('About');

    // About calls request({ id: 1 }) while rendering on the server. This covers the
    // success path in actions.ts, not the error path (which needs an id other than 1).
    // No Server Action is invoked directly by the browser in this test.
    await expect(page.getByText('response: success', { exact: true })).toBeVisible();
});
