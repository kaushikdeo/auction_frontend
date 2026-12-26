const { test, expect } = require('@playwright/test');
const path = require('path');
const { execSync } = require('child_process');
const {
  state,
  recordPage,
  recordBug,
  recordUi,
  recordImprovement,
  collectPageDiagnostics,
  screenshot,
  writeReport,
} = require('./helpers/auditCollector');
const { login, selectRole, logoutViaStorage, dismissDevOverlay } = require('./helpers/auth');
const { getAuditGraphqlUrl } = require('./helpers/apiUrl');

const AUCTIONEER_EMAIL = process.env.AUDIT_AUCTIONEER_EMAIL || 'kaushikmdeo@gmail.com';
const AUCTIONEER_PASSWORD = process.env.AUDIT_AUCTIONEER_PASSWORD || 'Kaushik@123';
const CAPTAIN_EMAIL = process.env.AUDIT_CAPTAIN_EMAIL || 'dhanaraj@gmail.com';
const CAPTAIN_PASSWORD = process.env.AUDIT_CAPTAIN_PASSWORD || 'Dhanaraj@123';
const VIEWER_EMAIL = process.env.AUDIT_VIEWER_EMAIL || '3fh@gmail.com';
const VIEWER_PASSWORD = process.env.AUDIT_VIEWER_PASSWORD || '3fh@123';

const ROUTES = [
  { path: '/login', public: true },
  { path: '/register', public: true },
  { path: '/role', role: 'any' },
  { path: '/connections', role: 'auctioneer' },
  { path: '/auctioneerDashboard', role: 'auctioneer' },
  { path: '/newAuction', role: 'auctioneer' },
  { path: '/additionalPlayerInfo', role: 'any' },
  { path: '/additionalAuctioneerInfo', role: 'any' },
  { path: '/playerDashboard', role: 'bidder' },
  { path: '/viewerAuctionList', role: 'viewer' },
];

test.describe.configure({ mode: 'serial' });

async function visitRoute(page, route, role, viewport) {
  const viewportLabel = `${viewport.width}x${viewport.height}`;
  const diag = await collectPageDiagnostics(page, route, viewportLabel, async () => {
    await page.setViewportSize(viewport);
    await page.goto(route);
    await page.waitForTimeout(1500);
  });
  const shot = await screenshot(page, `${role || 'public'}-${route}-${viewport.width}`);
  const entry = { ...diag, role, viewport: `${viewport.width}x${viewport.height}`, screenshot: shot };

  if (diag.stuckLoading) {
    recordBug({
      title: 'Private route stuck on loading without auth user hydrate',
      severity: 'high',
      route,
      file: 'auction_frontend/src/components/Routing/PrivateRoutes.js',
      detail: 'Body shows "LOADING . . ." instead of redirecting to login or rendering content.',
      repro: `Open ${route} while logged out or before getMe resolves`,
    });
    entry.notes = 'stuck loading';
  }
  if (route === '/additionalPlayerInfo' && diag.bodyPreview.length < 120) {
    recordUi({
      title: 'Stub / placeholder page',
      route,
      viewport: entry.viewport,
      detail: 'Route renders minimal placeholder content only.',
    });
  }
  if (route === '/additionalAuctioneerInfo' && !diag.bodyPreview.includes('Auctioneer profile')) {
    recordUi({
      title: 'Auctioneer profile missing expected shell',
      route,
      viewport: entry.viewport,
      detail: 'Expected auctioneer layout and profile form copy.',
    });
  }
  if (route === '/newAuction' && !diag.bodyPreview.includes('Create auction')) {
    recordUi({
      title: 'New auction wizard missing shell',
      route,
      viewport: entry.viewport,
      detail: 'Expected auctioneer layout header on wizard route.',
    });
  }
  recordPage(entry);
  return entry;
}

async function fillAntDateToday(page, placeholder) {
  const input = page.getByPlaceholder(placeholder);
  await input.scrollIntoViewIfNeeded();
  await input.click();
  await page.waitForTimeout(500);
  const picked = await page.evaluate(() => {
    const dropdown = document.querySelector('.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)');
    if (!dropdown) return false;
    const now = dropdown.querySelector('.ant-picker-now-btn, .ant-picker-now a');
    if (now) {
      now.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    } else {
      const cell = dropdown.querySelector('.ant-picker-cell-today');
      cell?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    const ok = dropdown.querySelector('.ant-picker-ok button, .ant-picker-footer .ant-btn-primary');
    ok?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return true;
  });
  if (!picked) {
    recordBug({
      title: 'Date picker could not be filled in automated audit',
      severity: 'medium',
      route: '/newAuction',
      detail: 'Ant Design DatePicker dropdown not interactable via Playwright in this layout.',
    });
  }
  await page.waitForTimeout(400);
}

test('Playwright app audit', async ({ browser }) => {
  const desktop = { width: 1440, height: 900 };
  const mobile = { width: 390, height: 844 };
  let auctionId = null;
  let auctionName = null;
  let viewerUserId = null;

  try {
    execSync('node e2e/fixtures/create-teams-template.mjs', {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
    });
  } catch (e) {
    recordBug({
      title: 'Could not generate teams Excel fixture',
      severity: 'low',
      detail: String(e.message),
    });
  }

  try {
  const publicPage = await browser.newPage();
  for (const r of ROUTES.filter((x) => x.public)) {
    await visitRoute(publicPage, r.path, 'public', desktop);
  }
  await publicPage.goto('/newAuction');
  await publicPage.waitForTimeout(1500);
  expect(publicPage.url()).toMatch(/\/login/);
  const loggedOutBody = await publicPage.locator('body').innerText();
  expect(loggedOutBody).not.toContain('LOADING . . .');
  await screenshot(publicPage, 'logged-out-private-newauction-1440');
  await publicPage.close();

  const auctioneer = await browser.newPage();
  await login(auctioneer, AUCTIONEER_EMAIL, AUCTIONEER_PASSWORD);
  await dismissDevOverlay(auctioneer);
  await selectRole(auctioneer, 'Auctioneer');
  await auctioneer.waitForURL('**/auctioneerDashboard', { timeout: 30000 }).catch(() => {});
  if (!auctioneer.url().includes('auctioneerDashboard')) {
    await auctioneer.goto('/auctioneerDashboard');
    await auctioneer.waitForTimeout(2000);
  }

  for (const r of ROUTES.filter((x) => x.role === 'auctioneer' || x.role === 'any')) {
    await visitRoute(auctioneer, r.path, 'auctioneer', desktop);
  }
  await visitRoute(auctioneer, '/connections', 'auctioneer', mobile);

  await auctioneer.goto('/connections');
  await expect(auctioneer.locator('.auctioneer-dashboard')).toBeVisible();
  await expect(auctioneer.getByRole('heading', { name: 'Your Connections' })).toBeVisible();
  if ((await auctioneer.locator('.connections-table tbody tr').count()) === 0) {
    recordUi({
      title: 'Connections list empty',
      route: '/connections',
      viewport: '1440x900',
      detail: 'No rows in connections table; add/import flows are shown.',
    });
  }
  await auctioneer.setViewportSize(desktop);
  await auctioneer.goto('/auctioneerDashboard');

  auctionName = `Playwright Audit ${Date.now()}`;
  await auctioneer.goto('/newAuction');
  await auctioneer.waitForTimeout(1000);

  await auctioneer.getByPlaceholder('Auction Name').fill(auctionName);
  await auctioneer.getByPlaceholder('Venue').fill('Audit Ground');
  await auctioneer.getByPlaceholder('Sport Name').fill('Cricket');
  const rosterBucket = auctioneer.locator('.roster-bucket-select');
  await rosterBucket.click();
  const poolOption = auctioneer.locator('.ant-select-item-option').filter({ hasText: 'PoolA' });
  if ((await poolOption.count()) > 0) {
    await poolOption.first().click();
  } else {
    await auctioneer.locator('.ant-select-item-option').first().click();
  }
  await auctioneer.getByPlaceholder('Initial Wallet Balance').fill('1000');
  await auctioneer.getByPlaceholder('Wallet Balance Difference').fill('100');
  await auctioneer.getByPlaceholder('Minimum Bid').fill('10');
  await auctioneer.getByPlaceholder('Bid Raise By').fill('10');
  await fillAntDateToday(auctioneer, 'Start Date and Time');
  await fillAntDateToday(auctioneer, 'End Date and Time');

  const switchStats = auctioneer.locator('.ant-switch');
  if (await switchStats.count()) {
    await switchStats.first().click();
    await switchStats.first().click();
  }

  await auctioneer.locator('input[type="button"][value="Next"]').click();
  await auctioneer.waitForTimeout(800);

  const teamsFile = path.join(__dirname, 'fixtures', 'teams-audit.xlsx');
  const fileInput = auctioneer.locator('.excelUploadSection input[type="file"]');
  await fileInput.setInputFiles(teamsFile);
  await auctioneer.waitForTimeout(3000);
  await expect(auctioneer.getByText(/Teams Added \(\d+\)/)).toBeVisible();
  const importSummary = auctioneer.locator('.teams-import-summary-modal');
  if (await importSummary.isVisible().catch(() => false)) {
    await importSummary.getByRole('button', { name: 'Continue' }).click();
    await expect(importSummary).toBeHidden({ timeout: 10000 });
  }

  await auctioneer.locator('input[type="button"][value="Next"]').click();
  await auctioneer.waitForTimeout(1000);
  const bucketSelect = auctioneer.locator('.bucket-select');
  if (await bucketSelect.isVisible()) {
    await bucketSelect.click();
    await auctioneer.locator('.ant-select-item-option').filter({ hasText: /^ALL$/ }).first().click();
    await auctioneer.waitForTimeout(400);
  }
  await expect(auctioneer.getByText(/Import roster on/).first()).toBeVisible();
  const addAll = auctioneer.getByRole('button', { name: 'Add entire pool' });
  await expect(addAll).toBeVisible();
  await addAll.click();
  await auctioneer.waitForTimeout(1500);
  await expect(auctioneer.getByText(/Tournament Players \(([3-9]|\d{2,})\)/)).toBeVisible({ timeout: 15000 });
  await auctioneer.locator('input[type="button"][value="Next"]').click();
  await auctioneer.waitForTimeout(500);
  await expect(auctioneer.getByText('Summary & auction rules')).toBeVisible();
  await auctioneer.locator('input[type="button"][value="Create Auction"]').click();
  await auctioneer.waitForURL('**/auctioneerDashboard', { timeout: 60000 });
  await screenshot(auctioneer, 'auction-created-dashboard');

  const card = auctioneer.locator('.auction-card').filter({ hasText: auctionName }).first();
  await expect(card).toBeVisible({ timeout: 20000 });
  await card.locator('.configure-button').click();
  await auctioneer.waitForTimeout(500);
  const viewerSelect = auctioneer.locator('.ant-select').last();
  await viewerSelect.click();
  const viewerOption = auctioneer.locator('.ant-select-item-option').filter({ hasText: VIEWER_EMAIL }).first();
  if (await viewerOption.count()) {
    await viewerOption.click();
    viewerUserId = VIEWER_EMAIL;
  }
  await auctioneer.getByRole('button', { name: 'Save Changes' }).click().catch(() => {});
  await auctioneer.waitForTimeout(2000);
  await auctioneer.keyboard.press('Escape');
  await auctioneer.waitForTimeout(300);
  await auctioneer.locator('.btn-cancel').click();
  await auctioneer.waitForTimeout(500);
  await expect(auctioneer.locator('.react-modal-overlay')).toHaveCount(0);
  await card.locator('.configure-button').click();
  await auctioneer.waitForTimeout(300);
  await auctioneer.locator('.btn-cancel').click();
  await expect(auctioneer.locator('.react-modal-overlay')).toHaveCount(0);

  const graphqlUrl = getAuditGraphqlUrl();
  const auctionMeta = await auctioneer.evaluate(async ({ name, graphqlUrl }) => {
    const token = JSON.parse(localStorage.getItem('auth_token'));
    const res = await fetch(graphqlUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        query: `query { auctions { auctionId auctionName } }`,
      }),
    });
    const json = await res.json();
    return (json.data?.auctions || []).find((a) => a.auctionName === name);
  }, { name: auctionName, graphqlUrl });
  auctionId = auctionMeta?.auctionId;
  if (!auctionId) {
    await card.click({ force: true });
    await auctioneer.waitForURL(/\/auction\//, { timeout: 30000 });
    auctionId = auctioneer.url().split('/auction/')[1]?.split('?')[0];
  } else {
    await auctioneer.goto(`/auction/${auctionId}`);
  }
  state.liveAuction.auctionId = auctionId;
  state.liveAuction.auctionName = auctionName;
  state.liveAuction.steps = {};

  await auctioneer.waitForTimeout(2000);
  const autoSwitch = auctioneer.getByText('Auto Selection').locator('..').locator('.ant-switch');
  if ((await autoSwitch.getAttribute('aria-checked')) === 'true') {
    await autoSwitch.click();
    await auctioneer.waitForTimeout(500);
  }
  await expect(auctioneer.getByText(/Player Bucket \([1-9]\d*\)/)).toBeVisible({ timeout: 20000 });
  const selectBtn = auctioneer.getByRole('button', { name: 'Select Player' }).first();
  await expect(selectBtn).toBeVisible({ timeout: 20000 });
  await selectBtn.click();
  await auctioneer.waitForTimeout(2000);
  const hasCurrentPlayer = await auctioneer
    .getByText('Current Player')
    .isVisible()
    .catch(() => false);
  state.liveAuction.steps.selectPlayer = hasCurrentPlayer ? 'ok' : 'failed';

  await auctioneer.getByRole('button', { name: 'Increase Bid' }).click();
  await auctioneer.waitForTimeout(800);
  state.liveAuction.steps.increaseBid = 'ok';

  await auctioneer.getByRole('button', { name: 'Sell' }).click();
  await auctioneer.locator('.custom-dropdown-control').click();
  await auctioneer.locator('.custom-dropdown-menu .Dropdown-option').first().click();
  await auctioneer.getByRole('button', { name: 'Confirm Sell' }).click();
  await auctioneer.waitForTimeout(2500);
  state.liveAuction.steps.sellPlayer = (await auctioneer.getByText('Player sold').count()) > 0 ? 'ok' : 'unknown';

  const selectBtn2 = auctioneer.getByRole('button', { name: 'Select Player' }).first();
  if (await selectBtn2.isVisible()) {
    await selectBtn2.click();
    await auctioneer.waitForTimeout(1500);
    await auctioneer.getByRole('button', { name: 'Shift Player To Unsold' }).click();
    await auctioneer.getByRole('button', { name: 'Yes' }).click();
    await auctioneer.waitForTimeout(2000);
    state.liveAuction.steps.unsoldPlayer = 'ok';
  }

  const exportBtn = auctioneer.getByRole('button', { name: 'Export Auction Details' });
  if (await exportBtn.isVisible()) {
    await exportBtn.click();
    state.liveAuction.steps.exportExcel = 'clicked';
  }

  await screenshot(auctioneer, 'live-auctioneer');

  const captainCtx = await browser.newContext();
  const captainPage = await captainCtx.newPage();
  await login(captainPage, CAPTAIN_EMAIL, CAPTAIN_PASSWORD);
  await selectRole(captainPage, 'Team Captain');
  await captainPage.goto(`/playerauction/${auctionId}`);
  await captainPage.waitForTimeout(4000);
  await expect(captainPage.locator('.auction-floor-notice')).toContainText(
    'Bidding is managed by the auctioneer on the live floor'
  );
  await screenshot(captainPage, 'live-captain');
  await visitRoute(captainPage, '/playerDashboard', 'bidder', desktop);
  await captainCtx.close();

  const viewerCtx = await browser.newContext();
  const viewerPage = await viewerCtx.newPage();
  await login(viewerPage, VIEWER_EMAIL, VIEWER_PASSWORD);
  await selectRole(viewerPage, 'Viewer');
  await viewerPage.goto('/viewerAuctionList');
  await viewerPage.waitForTimeout(2000);
  await visitRoute(viewerPage, '/viewerAuctionList', 'viewer', desktop);
  const viewerCard = viewerPage.locator('.auction-card, .viewer-auction-card').filter({ hasText: auctionName }).first();
  if (await viewerCard.count()) {
    await viewerCard.click();
  } else {
    await viewerPage.goto(`/viewerAuction/${auctionId}`);
  }
  await viewerPage.waitForTimeout(4000);
  await screenshot(viewerPage, 'live-viewer');
  await expect(viewerPage.getByRole('heading', { name: 'Teams' })).toBeVisible({ timeout: 10000 });
  await visitRoute(viewerPage, `/viewerAuction/${auctionId}`, 'viewer', mobile);
  await viewerCtx.close();

  await auctioneer.reload();
  await auctioneer.waitForTimeout(1500);
  await screenshot(auctioneer, `live-auctioneer-${desktop.width}`);

  await logoutViaStorage(auctioneer);
  await auctioneer.close();
  } catch (err) {
    recordBug({
      title: 'Audit run failed',
      severity: 'critical',
      detail: err.message,
    });
    throw err;
  } finally {
    const report = writeReport();
    console.log('Audit report written to', report);
  }
});