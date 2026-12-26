const { test, expect } = require('@playwright/test');
const { loginAsAuctioneer } = require('./helpers/auth');

test.describe('Fantasy League shell', () => {
  test('role picker shows Fantasy League and routes to list', async ({ page }) => {
    await loginAsAuctioneer(page);
    await page.goto('/role');
    await page.getByRole('heading', { name: 'Fantasy League' }).click();
    await expect(page).toHaveURL(/\/fantasy$/);
    await expect(page.locator('.afl-root')).toBeVisible();
    await page.getByRole('button', { name: 'Create league' }).click();
    await expect(page).toHaveURL(/\/fantasy\/new/);
  });
});