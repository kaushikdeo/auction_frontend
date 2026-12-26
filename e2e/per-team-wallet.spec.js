const { test, expect } = require('@playwright/test');
const { login, selectRole, dismissDevOverlay } = require('./helpers/auth');
const { getAuditGraphqlUrl } = require('./helpers/apiUrl');
const { fetchTwoCaptainsAndBucket } = require('./helpers/connections');
const {
  fillAntDateToday,
  selectRosterBucket,
  addAllPlayersFromPool,
  addTeamWithCaptain,
} = require('./helpers/newAuction');

const AUCTIONEER_EMAIL = process.env.AUDIT_AUCTIONEER_EMAIL || 'kaushikmdeo@gmail.com';
const AUCTIONEER_PASSWORD = process.env.AUDIT_AUCTIONEER_PASSWORD || 'Kaushik@123';

const DEFAULT_WALLET = 1_000_000;
const TEAM_A_WALLET = 800_000;
const TEAM_B_WALLET = 1_200_000;

test.describe('Per-team resolved wallet balance', () => {
  test('create auction with mixed team wallets and verify live floor', async ({
    page,
    browser,
  }) => {
    const graphqlUrl = getAuditGraphqlUrl();

    await login(page, AUCTIONEER_EMAIL, AUCTIONEER_PASSWORD);
    await dismissDevOverlay(page);
    await selectRole(page, 'Auctioneer');

    const roster = await fetchTwoCaptainsAndBucket(page, graphqlUrl);
    expect(roster, 'Need a connection bucket with at least two players').toBeTruthy();

    const teamAName = `Wallet Team A ${Date.now()}`;
    const teamBName = `Wallet Team B ${Date.now()}`;
    const auctionName = `Per-team wallet E2E ${Date.now()}`;

    await page.goto('/newAuction');
    await page.waitForTimeout(800);

    await page.getByPlaceholder('Auction Name').fill(auctionName);
    await page.getByPlaceholder('Venue').fill('Wallet Test Ground');
    await page.getByPlaceholder('Sport Name').fill('Cricket');
    await selectRosterBucket(page, roster.bucket);
    await page.getByPlaceholder('Initial Wallet Balance').fill(String(DEFAULT_WALLET));
    await page.getByPlaceholder('Minimum Bid').fill('10000');
    await page.getByPlaceholder('Bid Raise By').fill('10000');
    await fillAntDateToday(page, 'Start Date and Time');
    await fillAntDateToday(page, 'End Date and Time');
    await page.locator('input[type="button"][value="Next"]').click();
    await page.waitForTimeout(600);

    await addTeamWithCaptain(page, {
      teamName: teamAName,
      captainEmail: roster.captains[0].email,
      walletOverride: TEAM_A_WALLET,
    });
    await addTeamWithCaptain(page, {
      teamName: teamBName,
      captainEmail: roster.captains[1].email,
      walletOverride: TEAM_B_WALLET,
    });
    await expect(page.getByText(/Teams Added \(2\)/)).toBeVisible();

    await page.locator('input[type="button"][value="Next"]').click();
    await page.waitForTimeout(800);
    await addAllPlayersFromPool(page);
    await expect(page.getByText(/Tournament Players \(([3-9]|\d{2,})\)/)).toBeVisible({
      timeout: 20000,
    });
    await page.locator('input[type="button"][value="Next"]').click();
    await page.waitForTimeout(500);

    const summary = page.locator('.summary-step');
    await expect(summary).toContainText('Resolved wallet');
    await expect(summary).toContainText(teamAName);
    await expect(summary).toContainText(teamBName);
    await expect(summary).toContainText(String(TEAM_A_WALLET));
    await expect(summary).toContainText(String(TEAM_B_WALLET));

    await page.locator('input[type="button"][value="Create Auction"]').click();
    await page.waitForURL('**/auctioneerDashboard', { timeout: 60000 });

    const auctionMeta = await page.evaluate(
      async ({ name, graphqlUrl }) => {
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
      },
      { name: auctionName, graphqlUrl }
    );
    expect(auctionMeta?.auctionId).toBeTruthy();

    const stored = await page.evaluate(
      async ({ auctionId, graphqlUrl }) => {
        const token = JSON.parse(localStorage.getItem('auth_token'));
        const res = await fetch(graphqlUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: `query ($auctionId: String) {
              getAuction(auctionId: $auctionId) {
                bucketWalletBalance
                auctionDetails {
                  auctionTeams {
                    initialWalletBalance
                    team { teamName }
                  }
                }
              }
            }`,
            variables: { auctionId },
          }),
        });
        const json = await res.json();
        return json.data?.getAuction;
      },
      { auctionId: auctionMeta.auctionId, graphqlUrl }
    );

    expect(stored.bucketWalletBalance).toBe(DEFAULT_WALLET);
    const byTeam = Object.fromEntries(
      (stored.auctionDetails?.auctionTeams || []).map((row) => [
        row.team.teamName,
        row.initialWalletBalance,
      ])
    );
    expect(byTeam[teamAName]).toBe(TEAM_A_WALLET);
    expect(byTeam[teamBName]).toBe(TEAM_B_WALLET);

    await page.goto(`/auction/${auctionMeta.auctionId}`);
    await page.waitForTimeout(2500);
    await expect(page.getByText('Team Details')).toBeVisible({ timeout: 20000 });

    const teamTable = page.locator('.teamsTableWrapper');
    await expect(teamTable).toContainText(teamAName);
    await expect(teamTable).toContainText(teamBName);
    await expect(teamTable).toContainText('8 L');
    await expect(teamTable).toContainText('12 L');

    await page.screenshot({
      path: 'e2e/artifacts/screenshots/per-team-wallet-auctioneer-floor.png',
      fullPage: true,
    });

    const captainCtx = await browser.newContext();
    const captainPage = await captainCtx.newPage();
    const captainPassword =
      process.env.AUDIT_CAPTAIN_PASSWORD || process.env.AUDIT_CAPTAIN_A_PASSWORD || 'Dhanaraj@123';
    const captainLoggedIn = await login(captainPage, roster.captains[0].email, captainPassword, {
      optional: true,
    });
    if (captainLoggedIn) {
      await selectRole(captainPage, 'Team Captain');
      await captainPage.goto(`/playerauction/${auctionMeta.auctionId}`);
      await captainPage.waitForTimeout(3500);
      await expect(captainPage.getByText('Initial Wallet Balance')).toBeVisible({
        timeout: 15000,
      });
      await expect(captainPage.locator('.homeContainer')).toContainText('8 L');
      await captainPage.getByRole('tab', { name: 'Teams' }).click();
      await captainPage.waitForTimeout(800);
      await expect(captainPage.locator('.table-tabs-wrapper')).toContainText('8 L');
      await expect(captainPage.locator('.table-tabs-wrapper')).toContainText('12 L');
      await captainPage.screenshot({
        path: 'e2e/artifacts/screenshots/per-team-wallet-captain-floor.png',
        fullPage: true,
      });
    }
    await captainCtx.close();
  });
});