const { test, expect } = require('@playwright/test');
const { login, selectRole } = require('./helpers/auth');

const AUCTIONEER_EMAIL = process.env.AUDIT_AUCTIONEER_EMAIL || 'kaushikmdeo@gmail.com';
const AUCTIONEER_PASSWORD = process.env.AUDIT_AUCTIONEER_PASSWORD || 'Kaushik@123';
const CAPTAIN_EMAIL = process.env.AUDIT_CAPTAIN_EMAIL || 'dhanaraj@gmail.com';
const CAPTAIN_PASSWORD = process.env.AUDIT_CAPTAIN_PASSWORD || 'Dhanaraj@123';
const VIEWER_EMAIL = process.env.AUDIT_VIEWER_EMAIL || '3fh@gmail.com';
const VIEWER_PASSWORD = process.env.AUDIT_VIEWER_PASSWORD || '3fh@123';

async function expectNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => {
    const sw = document.documentElement.scrollWidth;
    const cw = document.documentElement.clientWidth;
    return sw > cw + 2;
  });
  expect(overflow, 'unexpected horizontal page overflow').toBe(false);
}

test.describe('UI shell consistency', () => {
  test('public auth pages share auth-container', async ({ page }) => {
    for (const path of ['/login', '/register']) {
      await page.goto(path);
      await expect(page.locator('.auth-container')).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
  });

  test('auctioneer hub routes share auctioneer-dashboard shell', async ({ page }) => {
    await login(page, AUCTIONEER_EMAIL, AUCTIONEER_PASSWORD);
    await selectRole(page, 'Auctioneer');
    const routes = [
      '/auctioneerDashboard',
      '/connections',
      '/newAuction',
      '/additionalAuctioneerInfo',
    ];
    for (const path of routes) {
      await page.goto(path);
      await expect(page.locator('.auctioneer-dashboard')).toBeVisible();
      await expect(page.locator('.dashboard-sidebar').first()).toBeVisible();
      await expect(page.locator('.dashboard-header').first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
  });

  test('captain dashboard uses player shell', async ({ page }) => {
    test.skip(!(await login(page, CAPTAIN_EMAIL, CAPTAIN_PASSWORD, { optional: true })), 'Captain test user not in DB');
    await selectRole(page, 'Team Captain');
    await page.goto('/playerDashboard');
    await expect(page.locator('.player-dashboard-container')).toBeVisible();
    await expect(page.locator('.sidebar').first()).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto('/additionalPlayerInfo');
    await expect(page.locator('.stub-info-page')).toBeVisible();
  });

  test('viewer routes share viewer-dashboard shell', async ({ page }) => {
    test.skip(!(await login(page, VIEWER_EMAIL, VIEWER_PASSWORD, { optional: true })), 'Viewer test user not in DB');
    await selectRole(page, 'Viewer');
    await page.goto('/viewerAuctionList');
    await expect(page.locator('.viewer-dashboard')).toBeVisible();
    await expect(page.locator('.dashboard-sidebar').first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('role gate uses dedicated layout', async ({ page }) => {
    await login(page, AUCTIONEER_EMAIL, AUCTIONEER_PASSWORD);
    await page.goto('/role');
    await expect(page.locator('.userRoleContainer')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});