const { test, expect } = require('@playwright/test');
const { login, selectRole } = require('./helpers/auth');

const AUCTIONEER_EMAIL = process.env.AUDIT_AUCTIONEER_EMAIL || 'kaushikmdeo@gmail.com';
const AUCTIONEER_PASSWORD = process.env.AUDIT_AUCTIONEER_PASSWORD || 'Kaushik@123';
const CAPTAIN_EMAIL = process.env.AUDIT_CAPTAIN_EMAIL || 'dhanaraj@gmail.com';
const CAPTAIN_PASSWORD = process.env.AUDIT_CAPTAIN_PASSWORD || 'Dhanaraj@123';
const VIEWER_EMAIL = process.env.AUDIT_VIEWER_EMAIL || '3fh@gmail.com';
const VIEWER_PASSWORD = process.env.AUDIT_VIEWER_PASSWORD || '3fh@123';

test.describe('Navigation and shell UI', () => {
  test('auctioneer sidebar navigates dashboard, connections, new auction', async ({ page }) => {
    await login(page, AUCTIONEER_EMAIL, AUCTIONEER_PASSWORD);
    await selectRole(page, 'Auctioneer');
    await page.goto('/auctioneerDashboard');
    await expect(page.locator('.auctioneer-dashboard')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Auctioneer Dashboard' })).toBeVisible();

    await page.getByRole('button', { name: 'Connections' }).click();
    await expect(page).toHaveURL(/\/connections$/);
    await expect(page.getByRole('heading', { name: 'Your Connections' })).toBeVisible();
    await expect(page.locator('.nav-item.active')).toContainText('Connections');
    await expect(page.getByText('Add by email')).toBeVisible();
    await expect(page.getByText('Import from Excel')).toBeVisible();

    await page.getByRole('button', { name: 'Auctions' }).click();
    await expect(page).toHaveURL(/\/auctioneerDashboard$/);
    await expect(page.locator('.nav-item.active')).toContainText('Auctions');

    await page.getByRole('button', { name: 'New Auction' }).click();
    await expect(page).toHaveURL(/\/newAuction$/);
    await expect(page.locator('.auctioneer-dashboard')).toBeVisible();
    await expect(page.locator('.nav-item.active')).toContainText('New Auction');
    await expect(page.getByRole('heading', { name: 'Create auction' })).toBeVisible();

    await page.getByRole('button', { name: 'Profile' }).click();
    await expect(page).toHaveURL(/\/additionalAuctioneerInfo$/);
    await expect(page.getByRole('heading', { name: 'Auctioneer profile', level: 1 })).toBeVisible();
    await expect(page.locator('.nav-item.active')).toContainText('Profile');
  });

  test('captain player dashboard has navigation shell', async ({ page }) => {
    test.skip(!(await login(page, CAPTAIN_EMAIL, CAPTAIN_PASSWORD, { optional: true })), 'Captain test user not in DB');
    await selectRole(page, 'Team Captain');
    await page.goto('/playerDashboard');
    await expect(page.locator('body')).not.toContainText('LOADING . . .');
    await expect(page.getByText(/current auctions|no auctions/i).first()).toBeVisible({ timeout: 15000 });
  });

  test('viewer list has navigation shell', async ({ page }) => {
    test.skip(!(await login(page, VIEWER_EMAIL, VIEWER_PASSWORD, { optional: true })), 'Viewer test user not in DB');
    await selectRole(page, 'Viewer');
    await page.goto('/viewerAuctionList');
    await expect(page.locator('.dashboard-sidebar').first()).toBeVisible({ timeout: 10000 });
  });
});