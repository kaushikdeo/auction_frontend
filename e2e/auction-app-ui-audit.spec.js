/**
 * Auction app only (no /fantasy/*). Desktop + mobile screenshots and heuristic UI checks.
 * Output: e2e/artifacts/auction-ui-audit.json + System_Design_Docs/Auction_UI_Audit.md
 */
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

const SHOT_DIR = path.join(__dirname, 'artifacts', 'screenshots', 'auction-audit');
const REPORT_JSON = path.join(__dirname, 'artifacts', 'auction-ui-audit.json');
const REPORT_MD = path.join(__dirname, '..', 'System_Design_Docs', 'Auction_UI_Audit.md');

const viewports = [
  { w: 1440, h: 900, tag: '1440' },
  { w: 390, h: 844, tag: '390' },
];

const findings = [];
const visits = [];

function finding(sev, page, title, detail, selector) {
  findings.push({
    severity: sev,
    page,
    title,
    detail,
    selector: selector || null,
    shot: visits.find((v) => v.page === page && v.viewport)?.shot || null,
  });
}

async function analyzeDom(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const bodyText = document.body?.innerText || '';
    const brokenImgs = [...document.querySelectorAll('img')].filter(
      (img) => img.complete && img.naturalWidth === 0 && img.src && !img.src.startsWith('data:')
    ).length;
    const tinyButtons = [...document.querySelectorAll('button, a.btn, input[type="button"], input[type="submit"]')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.width < 32 || r.height < 28);
      }).length;
    const overflows = [...document.querySelectorAll('*')].filter((el) => {
      if (el.scrollWidth <= el.clientWidth + 2) return false;
      const cs = getComputedStyle(el);
      return cs.overflowX !== 'hidden' && cs.overflowX !== 'clip' && el.clientWidth > 80;
    }).slice(0, 5).map((el) => ({
      tag: el.tagName.toLowerCase(),
      class: el.className?.toString?.().slice(0, 80) || '',
      sw: el.scrollWidth,
      cw: el.clientWidth,
    }));
    const brandEl = document.querySelector('.sidebar .sidebar-brand');
    let sidebarBrandLeak = false;
    if (brandEl) {
      const cs = getComputedStyle(brandEl);
      sidebarBrandLeak =
        parseFloat(cs.height) > 40 &&
        cs.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
        cs.backgroundColor !== 'transparent';
    }
    return {
      hOverflow: doc.scrollWidth > doc.clientWidth + 2,
      stuckLoading: bodyText.includes('LOADING . . .'),
      reactOverlay: !!document.querySelector('#webpack-dev-server-client-overlay'),
      brokenImgs,
      tinyButtons,
      innerOverflows: overflows,
      sidebarBrandLeak,
      hasAuthShell: !!document.querySelector('.auth-container'),
      hasAuctioneerShell: !!document.querySelector('.auctioneer-dashboard'),
      hasPlayerShell: !!document.querySelector('.player-dashboard-container'),
      hasViewerShell: !!document.querySelector('.viewer-dashboard'),
      hasRoleShell: !!document.querySelector('.userRoleContainer'),
      placeholderOnly: bodyText.trim().length < 80 && !bodyText.includes('Login'),
    };
  });
}

async function capture(page, meta, viewportTag) {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const safe = meta.name.replace(/[^a-z0-9-]+/gi, '-').slice(0, 72);
  const file = path.join(SHOT_DIR, `${meta.role}-${safe}-${viewportTag}.png`);
  await page.screenshot({ path: file, fullPage: true });
  const dom = await analyzeDom(page);
  const relShot = path.relative(path.join(__dirname, '..'), file);
  const entry = { ...meta, viewport: viewportTag, shot: relShot, url: page.url(), dom };
  visits.push(entry);

  if (dom.hOverflow) finding('high', meta.name, 'Horizontal page overflow', 'Document scrollWidth exceeds viewport.', null);
  if (dom.stuckLoading) finding('critical', meta.name, 'Stuck on loading state', 'Body shows "LOADING . . .".', null);
  if (dom.reactOverlay) finding('medium', meta.name, 'Dev overlay visible', 'Webpack error overlay on screen.', '#webpack-dev-server-client-overlay');
    if (dom.brokenImgs > 0) finding('medium', meta.name, 'Broken images', `${dom.brokenImgs} image(s) failed to load.`, 'img');
  if (dom.sidebarBrandLeak) {
    finding('high', meta.name, 'Sidebar brand CSS leak', 'Global .logo styles affecting .sidebar-brand', '.sidebar-brand');
  }
    const brandLeak = await page.evaluate(() => {
      const el = document.querySelector('.sidebar .sidebar-brand');
      if (!el) return false;
      const cs = getComputedStyle(el);
      return parseFloat(cs.height) > 40 && cs.backgroundColor !== 'rgba(0, 0, 0, 0)';
    });
    if (brandLeak) {
      finding('high', meta.name, 'Sidebar brand CSS leak', 'Fantasy .logo global styles may be affecting .sidebar-brand', '.sidebar-brand');
    }
  if (dom.tinyButtons > 3) finding('low', meta.name, 'Small tap targets', `${dom.tinyButtons} buttons/links under 32×28px.`, 'button');
  if (dom.innerOverflows.length) {
    finding(
      'medium',
      meta.name,
      'Inner content overflow',
      dom.innerOverflows.map((o) => `${o.tag}.${o.class} ${o.sw}/${o.cw}`).join('; ')
    );
  }
  return entry;
}

async function gotoStable(page, route) {
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1400);
  await dismissDevOverlay(page);
}

async function auditAt(page, route, meta, vp) {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await gotoStable(page, route);
  return capture(page, { path: route, ...meta }, vp.tag);
}

test.describe.configure({ mode: 'serial' });

test.describe('Auction app UI audit (no fantasy)', () => {
  test.afterAll(() => {
    fs.mkdirSync(path.dirname(REPORT_JSON), { recursive: true });
    fs.writeFileSync(REPORT_JSON, JSON.stringify({ visits, findings }, null, 2));

    const lines = [];
    lines.push('# Auction App — UI audit (Playwright)');
    lines.push('');
    lines.push(`Generated: ${new Date().toISOString()}`);
    lines.push('');
    lines.push('## Scope');
    lines.push('All auction routes except `/fantasy/*`. Viewports: 1440×900 and 390×844.');
    lines.push('');
    lines.push('## Re-run');
    lines.push('```bash');
    lines.push('cd auction_frontend && npx playwright test e2e/auction-app-ui-audit.spec.js');
    lines.push('```');
    lines.push('');
    lines.push(`Pages captured: **${visits.length}** | Findings: **${findings.length}**`);
    lines.push('');
    lines.push('## UI changes required');
    if (!findings.length) {
      lines.push('_No automated findings; review screenshots manually._');
    } else {
      const byPage = {};
      findings.forEach((f) => {
        byPage[f.page] = byPage[f.page] || [];
        byPage[f.page].push(f);
      });
      Object.keys(byPage)
        .sort()
        .forEach((pg) => {
          lines.push(`### ${pg}`);
          byPage[pg].forEach((f, i) => {
            lines.push(`${i + 1}. **[${f.severity}]** ${f.title} — ${f.detail}`);
            if (f.shot) lines.push(`   - Evidence: \`${f.shot}\``);
          });
          lines.push('');
        });
    }
    lines.push('## Screenshot index');
    lines.push('| Page | Role | Viewport | File |');
    lines.push('| --- | --- | --- | --- |');
    visits.forEach((v) => {
      lines.push(`| ${v.path || v.name} | ${v.role} | ${v.viewport} | \`${v.shot}\` |`);
    });
    lines.push('');
    fs.writeFileSync(REPORT_MD, lines.join('\n'));
    console.log(`Report: ${REPORT_MD}`);
    console.log(`Findings: ${findings.length}, screenshots: ${visits.length}`);
  });

  test('public + logged-out private', async ({ page }) => {
    for (const vp of viewports) {
      await auditAt(page, '/', { name: 'home', role: 'public' }, vp);
      await auditAt(page, '/login', { name: 'login', role: 'public' }, vp);
      await auditAt(page, '/register', { name: 'register', role: 'public' }, vp);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoStable(page, '/auctioneerDashboard');
    if (!page.url().includes('/login')) {
      finding('high', 'auth-guard', 'Private route reachable while logged out', page.url());
    }
    await capture(page, { path: '/auctioneerDashboard', name: 'logged-out-guard', role: 'public' }, '1440');
  });

  test('auctioneer hub + profile + password', async ({ page }) => {
    await login(page, EMAIL, PASSWORD);
    await dismissDevOverlay(page);
    const routes = [
      { path: '/role', name: 'role-picker' },
      { path: '/dashboard', name: 'dashboard-alias' },
      { path: '/auctioneerDashboard', name: 'auctioneer-dashboard' },
      { path: '/connections', name: 'connections' },
      { path: '/newAuction', name: 'new-auction-step1' },
      { path: '/additionalAuctioneerInfo', name: 'auctioneer-profile' },
      { path: '/additionalPlayerInfo', name: 'player-info-stub' },
      { path: '/change-password', name: 'change-password' },
    ];
    for (const vp of viewports) {
      if (vp.tag === '390') {
        await selectRole(page, 'Auctioneer');
      }
      for (const r of routes) {
        const entry = await auditAt(page, r.path, { name: r.name, role: 'auctioneer' }, vp);
        if (r.path === '/additionalPlayerInfo' && entry.dom.placeholderOnly) {
          finding('medium', r.name, 'Placeholder profile page', 'Minimal stub content; not production-ready.', '.stub-info-page');
        }
        if (
          ['/auctioneerDashboard', '/connections', '/newAuction', '/additionalAuctioneerInfo'].includes(r.path) &&
          !entry.dom.hasAuctioneerShell
        ) {
          finding('high', r.name, 'Missing auctioneer layout shell', 'Expected .auctioneer-dashboard wrapper.', '.auctioneer-dashboard');
        }
        if (r.path === '/login' || r.path === '/register') {
          /* skip */
        }
      }
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoStable(page, '/newAuction');
    await page.locator('input[type="button"][value="Next"]').click().catch(() => {});
    await page.waitForTimeout(800);
    await capture(page, { path: '/newAuction', name: 'new-auction-step2-empty', role: 'auctioneer' }, '1440');
    const step2Text = await page.locator('body').innerText();
    if (step2Text.includes('Teams Added (0)') || step2Text.includes('Upload')) {
      /* expected empty teams step */
    }

    await gotoStable(page, '/auctioneerDashboard');
    const card = page.locator('.auction-card').first();
    if (await card.isVisible().catch(() => false)) {
      await card.getByRole('button', { name: 'Configure auction' }).click();
      await page.waitForTimeout(600);
      await capture(page, { path: '/auctioneerDashboard', name: 'configure-auction-modal', role: 'auctioneer' }, '1440');
      const modal = page.locator('.react-modal-overlay');
      if (await modal.isVisible()) {
        const modalDiag = await page.evaluate(() => {
          const m = document.querySelector('.react-modal-content, .auction-config-modal');
          if (!m) return { ok: false };
          const r = m.getBoundingClientRect();
          return { ok: r.width > 200, w: r.width, offScreen: r.right > window.innerWidth + 4 };
        });
        if (modalDiag.offScreen) {
          finding('high', 'configure-auction-modal', 'Modal clipped off-screen', `width=${modalDiag.w}`);
        }
      }
      await page.keyboard.press('Escape');
      await page.locator('.btn-cancel').click().catch(() => {});
      await page.waitForTimeout(400);
    }
  });

  test('live auction floor (auctioneer)', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await login(page, EMAIL, PASSWORD);
    await selectRole(page, 'Auctioneer');
    const graphqlUrl = getAuditGraphqlUrl();
    const auctionId = await page.evaluate(async (url) => {
      const token = JSON.parse(localStorage.getItem('auth_token'));
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ query: '{ auctions { auctionId auctionName } }' }),
      });
      const json = await res.json();
      return json.data?.auctions?.[0]?.auctionId;
    }, graphqlUrl);
    if (!auctionId) {
      finding('medium', 'auction-live-floor', 'No auction for live floor screenshots', 'Create an auction first.');
    } else {
      for (const vp of viewports) {
        await auditAt(page, `/auction/${auctionId}`, { name: `auctioneer-live-${auctionId.slice(0, 8)}`, role: 'auctioneer' }, vp);
      }
    }
    await ctx.close();
  });

  test('captain + viewer surfaces', async ({ browser }) => {
    const graphqlUrl = getAuditGraphqlUrl();
    const auctioneerCtx = await browser.newContext();
    const ap = await auctioneerCtx.newPage();
    await login(ap, EMAIL, PASSWORD);
    const auctionId = await ap.evaluate(async (url) => {
      const token = JSON.parse(localStorage.getItem('auth_token'));
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ query: '{ auctions { auctionId } }' }),
      });
      const json = await res.json();
      return json.data?.auctions?.[0]?.auctionId;
    }, graphqlUrl);
    await auctioneerCtx.close();

    const captainCtx = await browser.newContext();
    const cp = await captainCtx.newPage();
    const captainOk = await login(cp, CAPTAIN_EMAIL, CAPTAIN_PASSWORD, { optional: true });
    if (captainOk) {
      await selectRole(cp, 'Team Captain');
      for (const vp of viewports) {
        const e = await auditAt(cp, '/playerDashboard', { name: 'captain-dashboard', role: 'captain' }, vp);
        if (!e.dom.hasPlayerShell) finding('high', 'captain-dashboard', 'Missing player dashboard shell', '', '.player-dashboard-container');
        if (auctionId) {
          await auditAt(cp, `/playerauction/${auctionId}`, { name: 'captain-live-floor', role: 'captain' }, vp);
        }
      }
    } else {
      finding('info', 'captain-dashboard', 'Captain audit skipped', `Login failed for ${CAPTAIN_EMAIL}`);
    }
    await captainCtx.close();

    const viewerCtx = await browser.newContext();
    const vp = await viewerCtx.newPage();
    const viewerOk = await login(vp, VIEWER_EMAIL, VIEWER_PASSWORD, { optional: true });
    if (viewerOk) {
      await selectRole(vp, 'Viewer');
      for (const vport of viewports) {
        const e = await auditAt(vp, '/viewerAuctionList', { name: 'viewer-list', role: 'viewer' }, vport);
        if (!e.dom.hasViewerShell) finding('high', 'viewer-list', 'Missing viewer dashboard shell', '', '.viewer-dashboard');
        if (auctionId) {
          await auditAt(vp, `/viewerAuction/${auctionId}`, { name: 'viewer-live', role: 'viewer' }, vport);
        }
      }
    } else {
      finding('info', 'viewer-list', 'Viewer audit skipped', 'Test user 3fh@gmail.com not in DB');
    }
    await viewerCtx.close();
  });

  test('sanity: visited minimum auction surfaces', async () => {
    const names = new Set(visits.map((v) => v.name));
    const required = ['home', 'login', 'register', 'auctioneer-dashboard', 'connections', 'new-auction-step1'];
    for (const r of required) {
      expect(names.has(r), `missing capture for ${r}`).toBeTruthy();
    }
  });
});