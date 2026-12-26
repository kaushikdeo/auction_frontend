async function login(page, email, password, { optional = false } = {}) {
  await page.goto('/login', { waitUntil: 'networkidle' });
  const overlayDismiss = page.frameLocator('iframe').getByRole('button', { name: 'Dismiss' });
  if (await overlayDismiss.count().catch(() => 0)) {
    await overlayDismiss.first().click().catch(() => {});
  }
  await page.getByPlaceholder('Email Address').waitFor({ state: 'visible', timeout: 60000 });
  await page.getByPlaceholder('Email Address').fill(email);
  await page.getByPlaceholder('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  try {
    await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 30000 });
  } catch {
    if (optional) return false;
    throw new Error(`Login failed for ${email}`);
  }
  return true;
}

async function dismissDevOverlay(page) {
  const dismiss = page.frameLocator('iframe').getByRole('button', { name: 'Dismiss' });
  if (await dismiss.count().catch(() => 0)) {
    await dismiss.first().click().catch(() => {});
  }
}

async function selectRole(page, roleTitle) {
  await page.goto('/role');
  await dismissDevOverlay(page);
  await page.getByRole('heading', { name: roleTitle, exact: true }).click();
  await page.waitForTimeout(1200);
}

async function logoutViaStorage(page) {
  await page.evaluate(() => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_session');
    sessionStorage.removeItem('auth_session');
  });
}

const AUCTIONEER_EMAIL = process.env.AUDIT_AUCTIONEER_EMAIL || 'kaushikmdeo@gmail.com';
const AUCTIONEER_PASSWORD = process.env.AUDIT_AUCTIONEER_PASSWORD || 'Kaushik@123';

async function loginAsAuctioneer(page) {
  await login(page, AUCTIONEER_EMAIL, AUCTIONEER_PASSWORD);
  await dismissDevOverlay(page);
}

module.exports = { login, loginAsAuctioneer, selectRole, logoutViaStorage, dismissDevOverlay };