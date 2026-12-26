const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { login, selectRole, dismissDevOverlay } = require('./helpers/auth');
const { getAuditGraphqlUrl } = require('./helpers/apiUrl');

const EMAIL = process.env.AUDIT_AUCTIONEER_EMAIL || 'kaushikmdeo@gmail.com';
const PASSWORD = process.env.AUDIT_AUCTIONEER_PASSWORD || 'Kaushik@123';
const CAPTAIN_EMAIL = process.env.AUDIT_CAPTAIN_EMAIL || 'dhanaraj@gmail.com';
const CAPTAIN_PASSWORD = process.env.AUDIT_CAPTAIN_PASSWORD || 'Dhanaraj@123';
const VIEWER_EMAIL = process.env.AUDIT_VIEWER_EMAIL || '3fh@gmail.com';
const VIEWER_PASSWORD = process.env.AUDIT_VIEWER_PASSWORD || '3fh@123';
const FANTASY_SLUG = process.env.FANTASY_AUDIT_SLUG || 'fantasy-cd3d976e';

const issues = [];
const visited = [];

function record(entry) {
  issues.push(entry);
}

async function uiChecks(page, meta) {
  const diag = await page.evaluate(() => {
    const body = document.body;
    const text = body?.innerText || '';
    const root = document.querySelector('.afl-root');
    const select = document.querySelector('.afl-root .ant-select.control');
    let selectBorders = 0;
    if (select) {
      const outer = getComputedStyle(select);
      const inner = select.querySelector('.ant-select-selector');
      const innerCs = inner ? getComputedStyle(inner) : null;
      if (outer.borderWidth && outer.borderWidth !== '0px' && outer.borderStyle !== 'none') selectBorders++;
      if (innerCs?.borderWidth && innerCs.borderWidth !== '0px') selectBorders++;
    }
    return {
      stuckLoading: text.includes('LOADING . . .'),
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      reactError: !!document.querySelector('#webpack-dev-server-client-overlay, [data-testid="error-overlay"]'),
      hasAfl: !!root,
      selectDoubleBorder: selectBorders > 1,
      title: document.title,
    };
  });

  if (diag.stuckLoading) record({ ...meta, type: 'loading', detail: 'Stuck on LOADING' });
  if (diag.horizontalOverflow) record({ ...meta, type: 'layout', detail: 'Horizontal overflow' });
  if (diag.selectDoubleBorder) record({ ...meta, type: 'css', detail: 'Fantasy select double border' });

  const shotDir = path.join(__dirname, 'artifacts', 'screenshots');
  fs.mkdirSync(shotDir, { recursive: true });
  const safe = meta.name.replace(/[^a-z0-9-]+/gi, '-').slice(0, 80);
  await page.screenshot({ path: path.join(shotDir, `full-${safe}-1440.png`), fullPage: true });
  visited.push({ ...meta, ...diag });
}

async function gotoAndAudit(page, path, meta) {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  await dismissDevOverlay(page);
  await uiChecks(page, { path, ...meta });
}

test.describe.configure({ mode: 'serial' });

test.describe('Full site UI audit', () => {
  test.beforeAll(() => {
    issues.length = 0;
    visited.length = 0;
  });

  test.afterAll(() => {
    const out = path.join(__dirname, 'artifacts', 'full-site-ui-issues.json');
    fs.writeFileSync(out, JSON.stringify({ visited, issues }, null, 2));
    console.log(`Visited ${visited.length} pages; ${issues.length} issue(s). Report: ${out}`);
    if (issues.length) console.log(JSON.stringify(issues, null, 2));
  });

  test('public pages', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoAndAudit(page, '/', { name: 'home', role: 'public' });
    await gotoAndAudit(page, '/login', { name: 'login', role: 'public' });
    await gotoAndAudit(page, '/register', { name: 'register', role: 'public' });
  });

  test('auctioneer shell pages', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page, EMAIL, PASSWORD);
    await dismissDevOverlay(page);
    await selectRole(page, 'Auctioneer');
    const routes = [
      { path: '/role', name: 'role-picker' },
      { path: '/auctioneerDashboard', name: 'auctioneer-dashboard' },
      { path: '/connections', name: 'connections' },
      { path: '/newAuction', name: 'new-auction' },
      { path: '/additionalAuctioneerInfo', name: 'auctioneer-profile' },
      { path: '/additionalPlayerInfo', name: 'player-info-stub' },
      { path: '/dashboard', name: 'dashboard' },
    ];
    for (const r of routes) {
      await gotoAndAudit(page, r.path, { name: r.name, role: 'auctioneer' });
      if (r.path === '/auctioneerDashboard') {
        await expect(page.locator('.auctioneer-dashboard')).toBeVisible();
      }
      if (r.path === '/newAuction') {
        await expect(page.getByRole('heading', { name: 'Create auction' })).toBeVisible();
      }
    }
  });

  test('fantasy league pages', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page, EMAIL, PASSWORD);
    await dismissDevOverlay(page);
    await gotoAndAudit(page, '/fantasy', { name: 'fantasy-list', role: 'auctioneer' });
    await gotoAndAudit(page, '/fantasy/new', { name: 'fantasy-create', role: 'auctioneer' });
    await gotoAndAudit(page, `/fantasy/${FANTASY_SLUG}`, { name: 'fantasy-hub-overview', role: 'auctioneer' });
    const tabs = [
      'Round 1',
      'My Dugout',
      'Match centre',
      'Squads',
      'Leaderboard',
      'Fan Pulse',
      'Rules',
      'Organiser',
    ];
    for (const tab of tabs) {
      await page.goto(`/fantasy/${FANTASY_SLUG}`);
      await page.waitForSelector('.afl-root', { timeout: 60000 });
      if (tab === 'Organiser') {
        await page.getByRole('button', { name: tab, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`/fantasy/${FANTASY_SLUG}/admin`));
      } else {
        await page.getByRole('button', { name: tab, exact: true }).click();
        await page.waitForTimeout(400);
      }
      await uiChecks(page, { path: `/fantasy/${FANTASY_SLUG}`, name: `fantasy-tab-${tab}`, role: 'auctioneer' });
    }
    await gotoAndAudit(page, `/fantasy/${FANTASY_SLUG}/admin`, { name: 'fantasy-admin', role: 'auctioneer' });
    await expect(page.locator('.admin-organiser')).toBeVisible();
  });

  test('live auction and role dashboards', async ({ browser }) => {
    const desktop = { width: 1440, height: 900 };
    let auctionId = null;

    const auctioneerCtx = await browser.newContext({ viewport: desktop });
    const auctioneerPage = await auctioneerCtx.newPage();
    await login(auctioneerPage, EMAIL, PASSWORD);
    const graphqlUrl = getAuditGraphqlUrl();
    auctionId = await auctioneerPage.evaluate(async (url) => {
      const token = JSON.parse(localStorage.getItem('auth_token'));
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ query: '{ auctions { auctionId } }' }),
      });
      const json = await res.json();
      return json.data?.auctions?.[0]?.auctionId;
    }, graphqlUrl);
    if (auctionId) {
      await gotoAndAudit(auctioneerPage, `/auction/${auctionId}`, {
        name: 'auctioneer-live-floor',
        role: 'auctioneer',
      });
    }
    await auctioneerCtx.close();

    const captainCtx = await browser.newContext({ viewport: desktop });
    const captainPage = await captainCtx.newPage();
  const captainOk = await login(captainPage, CAPTAIN_EMAIL, CAPTAIN_PASSWORD, { optional: true });
    if (captainOk) {
      await selectRole(captainPage, 'Team Captain');
      await gotoAndAudit(captainPage, '/playerDashboard', { name: 'captain-dashboard', role: 'captain' });
      if (auctionId) {
        await gotoAndAudit(captainPage, `/playerauction/${auctionId}`, {
          name: 'captain-auction-view',
          role: 'captain',
        });
      }
    } else {
      record({ path: '/playerDashboard', name: 'captain-skipped', role: 'captain', type: 'env', detail: 'Captain test user missing in DB' });
    }
    await captainCtx.close();

    const viewerCtx = await browser.newContext({ viewport: desktop });
    const viewerPage = await viewerCtx.newPage();
  const viewerOk = await login(viewerPage, VIEWER_EMAIL, VIEWER_PASSWORD, { optional: true });
    if (viewerOk) {
      await selectRole(viewerPage, 'Viewer');
      await gotoAndAudit(viewerPage, '/viewerAuctionList', { name: 'viewer-list', role: 'viewer' });
      if (auctionId) {
        await gotoAndAudit(viewerPage, `/viewerAuction/${auctionId}`, { name: 'viewer-auction', role: 'viewer' });
      }
    } else {
      record({ path: '/viewerAuctionList', name: 'viewer-skipped', role: 'viewer', type: 'env', detail: 'Viewer test user missing in DB' });
    }
    await viewerCtx.close();
  });

  test('no critical UI regressions in report', async () => {
    const critical = issues.filter((i) => i.type === 'loading' || i.type === 'css');
    expect(critical, `UI issues: ${JSON.stringify(critical)}`).toEqual([]);
    expect(visited.length).toBeGreaterThanOrEqual(18);
  });
});