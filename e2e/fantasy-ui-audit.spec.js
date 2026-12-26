const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { login, dismissDevOverlay } = require('./helpers/auth');

const EMAIL = process.env.AUDIT_AUCTIONEER_EMAIL || 'kaushikmdeo@gmail.com';
const PASSWORD = process.env.AUDIT_AUCTIONEER_PASSWORD || 'Kaushik@123';
const SLUG = process.env.FANTASY_AUDIT_SLUG || 'fantasy-cd3d976e';

const HUB_TABS = [
  'Overview',
  'Round 1',
  'My Dugout',
  'Match centre',
  'Squads',
  'Leaderboard',
  'Fan Pulse',
  'Rules',
  'Organiser',
];

const issues = [];

function record(issue) {
  issues.push(issue);
}

async function auditShell(page, label) {
  const root = page.locator('.afl-root');
  await expect(root).toBeVisible();

  const styles = await root.evaluate((el) => {
    const cs = getComputedStyle(el);
    const h1 = el.querySelector('.hero h1, .section-head h2, h1.brand');
    const h1cs = h1 ? getComputedStyle(h1) : null;
    const tab = el.querySelector('.tab.active');
    const tabcs = tab ? getComputedStyle(tab) : null;
    const eyebrow = el.querySelector('.eyebrow');
    const ecs = eyebrow ? getComputedStyle(eyebrow) : null;
    const select = el.querySelector('.select, .ant-select-selector');
    const scs = select ? getComputedStyle(select) : null;
    return {
      fontFamily: cs.fontFamily,
      color: cs.color,
      backgroundImage: cs.backgroundImage,
      minHeight: cs.minHeight,
      h1Color: h1cs?.color,
      tabBg: tabcs?.backgroundColor,
      tabColor: tabcs?.color,
      eyebrowColor: ecs?.color,
      selectBg: scs?.backgroundColor,
      selectColor: scs?.color,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });

  if (!styles.fontFamily.toLowerCase().includes('inter')) {
    record({ label, type: 'font', detail: `Expected Inter, got ${styles.fontFamily}` });
  }
  if (styles.scrollWidth > styles.clientWidth + 2) {
    record({ label, type: 'layout', detail: 'Horizontal overflow' });
  }
  const ink = 'rgb(247, 251, 255)';
  if (styles.color !== ink && styles.color !== 'rgb(247, 251, 255)') {
    record({ label, type: 'color', detail: `Root text color ${styles.color}` });
  }
  if (styles.tabBg && !styles.tabBg.includes('254') && !styles.tabBg.includes('fe69') && styles.tabBg !== 'rgb(217, 254, 105)') {
    record({ label, type: 'color', detail: `Active tab bg ${styles.tabBg}` });
  }
  if (styles.eyebrowColor && styles.eyebrowColor !== 'rgb(217, 254, 105)') {
    record({ label, type: 'color', detail: `Eyebrow lime mismatch ${styles.eyebrowColor}` });
  }
  if (styles.selectColor === 'rgb(255, 255, 255)' && styles.selectBg === 'rgb(255, 255, 255)') {
    record({ label, type: 'contrast', detail: 'Select white on white' });
  }
}

test.describe.configure({ mode: 'serial' });

test.describe('Fantasy League UI audit', () => {
  test.beforeAll(async () => {
    issues.length = 0;
  });

  test.afterAll(async () => {
    const out = path.join(__dirname, 'artifacts', 'fantasy-ui-issues.json');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(issues, null, 2));
    if (issues.length) {
      console.log('UI issues:', JSON.stringify(issues, null, 2));
    }
  });

  test('list and create league', async ({ page }) => {
    await login(page, EMAIL, PASSWORD);
    await dismissDevOverlay(page);
    await page.goto('/fantasy');
    await page.waitForSelector('.afl-root', { timeout: 60000 });
    await auditShell(page, 'list');
    await page.screenshot({ path: 'e2e/artifacts/screenshots/fantasy-list-1440.png', fullPage: true });

    await page.getByRole('button', { name: 'Create league' }).click();
    await expect(page).toHaveURL(/\/fantasy\/new/);
    await auditShell(page, 'create');
    await expect(page.locator('.fantasy-panel')).toHaveCount(0);
    await expect(page.locator('.admin-panel')).toBeVisible();
    const primaryBtn = page.getByRole('button', { name: /Create & open organiser desk/i });
    const btnBg = await primaryBtn.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(btnBg).toMatch(/217, 254, 105|rgb\(217, 254, 105\)/);
    await page.screenshot({ path: 'e2e/artifacts/screenshots/fantasy-create-1440.png', fullPage: true });
  });

  test('league hub tabs', async ({ page }) => {
    await login(page, EMAIL, PASSWORD);
    await page.goto(`/fantasy/${SLUG}`);
    await page.waitForSelector('.afl-root', { timeout: 60000 });
    await auditShell(page, 'hub-overview');

    for (const tab of HUB_TABS) {
      await page.goto(`/fantasy/${SLUG}`);
      await page.waitForSelector('.afl-root', { timeout: 60000 });
      await page.getByRole('button', { name: tab, exact: true }).click();
      if (tab === 'Organiser') {
        await expect(page).toHaveURL(new RegExp(`/fantasy/${SLUG}/admin`));
      }
      await page.waitForTimeout(400);
      await auditShell(page, `hub-${tab}`);
      const safe = tab.replace(/\s+/g, '-').toLowerCase();
      await page.screenshot({
        path: `e2e/artifacts/screenshots/fantasy-${safe}-1440.png`,
        fullPage: true,
      });
    }
  });

  test('organiser admin', async ({ page }) => {
    await login(page, EMAIL, PASSWORD);
    await page.goto(`/fantasy/${SLUG}/admin`);
    await page.waitForSelector('.afl-root', { timeout: 60000 });
    await auditShell(page, 'admin');
    await page.screenshot({ path: 'e2e/artifacts/screenshots/fantasy-admin-1440.png', fullPage: true });
    await expect(page.getByRole('heading', { name: /Tournament organiser centre/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Step 1 · Confirm teams/i })).toBeVisible();
    await expect(page.locator('.admin-squads-grid .team').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /Round 1 calendar/i })).toBeVisible();
  });
});