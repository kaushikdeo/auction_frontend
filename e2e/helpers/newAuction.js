async function fillAntDateToday(page, placeholder) {
  const input = page.getByPlaceholder(placeholder);
  await input.scrollIntoViewIfNeeded();
  await input.click();
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const dropdown = document.querySelector(
      '.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)'
    );
    if (!dropdown) return;
    const now = dropdown.querySelector('.ant-picker-now-btn, .ant-picker-now a');
    if (now) {
      now.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    } else {
      const cell = dropdown.querySelector('.ant-picker-cell-today');
      cell?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    const ok = dropdown.querySelector(
      '.ant-picker-ok button, .ant-picker-footer .ant-btn-primary'
    );
    ok?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await page.waitForTimeout(400);
}

async function selectRosterBucket(page, bucketName) {
  const rosterBucket = page.locator('.roster-bucket-select');
  await rosterBucket.click();
  const option = page
    .locator('.ant-select-item-option')
    .filter({ hasText: bucketName });
  if ((await option.count()) > 0) {
    await option.first().click();
  } else {
    await page.locator('.ant-select-item-option').first().click();
  }
  await page.waitForTimeout(400);
}

async function addTeamWithCaptain(page, { teamName, captainEmail, walletOverride }) {
  await page.getByPlaceholder('Enter Team Name').fill(teamName);
  const search = page.getByPlaceholder(/Type to search/i);
  await search.fill('');
  await search.fill(captainEmail);
  await page.waitForTimeout(2000);
  await page.locator('.search-result').first().click();
  await page.getByPlaceholder('Enter Description').fill('E2E per-team wallet');
  await page.getByRole('button', { name: 'Add Team' }).click();
  await page.waitForTimeout(600);
  if (walletOverride != null && walletOverride !== '') {
    const inputs = page.locator('.team-wallet-override-input input');
    await inputs.last().fill(String(walletOverride));
  }
}

async function dismissTeamsImportModal(page) {
  const importSummary = page.locator('.teams-import-summary-modal');
  if (await importSummary.isVisible().catch(() => false)) {
    await importSummary.getByRole('button', { name: 'Continue' }).click();
    await importSummary.waitFor({ state: 'hidden', timeout: 15000 });
  }
}

async function addAllPlayersFromPool(page) {
  const bucketSelect = page.locator('.bucket-select');
  if (await bucketSelect.isVisible()) {
    await bucketSelect.click();
    await page
      .locator('.ant-select-item-option')
      .filter({ hasText: /^ALL$/ })
      .first()
      .click();
    await page.waitForTimeout(400);
  }
  await page.getByRole('button', { name: 'Add entire pool' }).click();
  await page.waitForTimeout(1500);
}

module.exports = {
  fillAntDateToday,
  selectRosterBucket,
  dismissTeamsImportModal,
  addAllPlayersFromPool,
  addTeamWithCaptain,
};