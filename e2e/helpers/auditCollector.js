const fs = require('fs');
const path = require('path');

const ARTIFACTS = path.join(__dirname, '..', 'artifacts');
const SCREENSHOTS = path.join(ARTIFACTS, 'screenshots');

const state = {
  pages: [],
  bugs: [],
  ui: [],
  improvements: [],
  liveAuction: {},
  meta: {
    startedAt: new Date().toISOString(),
    finishedAt: null,
  },
};

function ensureDirs() {
  fs.mkdirSync(SCREENSHOTS, { recursive: true });
}

function slug(text) {
  return String(text).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
}

function recordPage(entry) {
  state.pages.push({ ...entry, at: new Date().toISOString() });
}

function recordBug(entry) {
  state.bugs.push({ ...entry, at: new Date().toISOString() });
}

function recordUi(entry) {
  state.ui.push({ ...entry, at: new Date().toISOString() });
}

function recordImprovement(entry) {
  state.improvements.push({ ...entry, at: new Date().toISOString() });
}

async function collectPageDiagnostics(page, route, viewport, action) {
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  const onConsole = (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  };
  const onPageError = (err) => {
    pageErrors.push(err.message);
  };
  const onResponse = (res) => {
    const url = res.url();
    if (
      res.status() >= 400 &&
      (url.includes('/graphql') || url.includes('localhost:3000'))
    ) {
      failedRequests.push({ status: res.status(), url });
    }
  };

  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('response', onResponse);
  await action();
  page.off('console', onConsole);
  page.off('pageerror', onPageError);
  page.off('response', onResponse);

  const bodyText = await page.locator('body').innerText().catch(() => '');
  const stuckLoading =
    bodyText.includes('LOADING . . .') && route !== '/login' && route !== '/register';

  return {
    label: route,
    route,
    viewport,
    url: page.url(),
    title: await page.title(),
    consoleErrors,
    pageErrors,
    failedRequests,
    stuckLoading,
    bodyPreview: bodyText.slice(0, 400),
  };
}

function attachDiagnostics(page, label) {
  return collectPageDiagnostics;
}

async function screenshot(page, name) {
  ensureDirs();
  const file = path.join(SCREENSHOTS, `${slug(name)}.png`);
  await page.screenshot({ path: file, fullPage: true });
  return file;
}

function writeReport() {
  ensureDirs();
  state.meta.finishedAt = new Date().toISOString();
  const reportPath = path.join(
    __dirname,
    '..',
    '..',
    'System_Design_Docs',
    'App_Audit_Playwright.md'
  );
  const jsonPath = path.join(ARTIFACTS, 'audit-raw.json');
  fs.writeFileSync(jsonPath, JSON.stringify(state, null, 2));

  const lines = [];
  lines.push('# App Audit — Playwright');
  lines.push('');
  lines.push(`Run: ${state.meta.startedAt} → ${state.meta.finishedAt}`);
  lines.push('');
  lines.push('## Re-run');
  lines.push('```bash');
  lines.push('cd auction_frontend && npm run test:audit');
  lines.push('```');
  lines.push('');
  lines.push('## Summary');
  lines.push(`- Pages visited: ${state.pages.length}`);
  lines.push(`- Bugs recorded: ${state.bugs.length}`);
  lines.push(`- UI issues: ${state.ui.length}`);
  lines.push(`- Improvement notes: ${state.improvements.length}`);
  lines.push('');
  lines.push('Screenshots: `auction_frontend/e2e/artifacts/screenshots/`');
  lines.push('Raw JSON: `auction_frontend/e2e/artifacts/audit-raw.json`');
  lines.push('');

  if (state.liveAuction.auctionId) {
    lines.push('## Live auction exercise');
    lines.push(`- Auction ID: \`${state.liveAuction.auctionId}\``);
    lines.push(`- Auction name: ${state.liveAuction.auctionName || 'n/a'}`);
    Object.entries(state.liveAuction.steps || {}).forEach(([k, v]) => {
      lines.push(`- ${k}: ${v}`);
    });
    lines.push('');
  }

  lines.push('## Bugs');
  if (!state.bugs.length) lines.push('- None newly filed during this run.');
  state.bugs.forEach((b, i) => {
    lines.push(`### ${i + 1}. ${b.title} (${b.severity})`);
    lines.push(`- Route: ${b.route || 'n/a'}`);
    if (b.file) lines.push(`- Likely file: \`${b.file}\``);
    lines.push(`- ${b.detail}`);
    if (b.repro) lines.push(`- Repro: ${b.repro}`);
    lines.push('');
  });

  lines.push('## UI defects');
  if (!state.ui.length) lines.push('- None.');
  state.ui.forEach((u, i) => {
    lines.push(`### ${i + 1}. ${u.title}`);
    lines.push(`- Route: ${u.route || 'n/a'} | Viewport: ${u.viewport || 'n/a'}`);
    lines.push(`- ${u.detail}`);
    lines.push('');
  });

  lines.push('## UX / product improvements');
  lines.push('### Auctioneer');
  state.improvements
    .filter((x) => x.audience === 'auctioneer')
    .forEach((x) => lines.push(`- ${x.text}`));
  lines.push('### Bidder / captain');
  state.improvements
    .filter((x) => x.audience === 'bidder')
    .forEach((x) => lines.push(`- ${x.text}`));
  lines.push('### Viewer');
  state.improvements
    .filter((x) => x.audience === 'viewer')
    .forEach((x) => lines.push(`- ${x.text}`));
  lines.push('### Shared');
  state.improvements
    .filter((x) => x.audience === 'shared')
    .forEach((x) => lines.push(`- ${x.text}`));
  lines.push('');

  lines.push('## Page crawl log');
  lines.push('| Route | Role | Viewport | URL | Issues |');
  lines.push('| --- | --- | --- | --- | --- |');
  state.pages.forEach((p) => {
    const issues = [];
    if (p.stuckLoading) issues.push('stuck loading');
    if (p.consoleErrors?.length) issues.push(`${p.consoleErrors.length} console errors`);
    if (p.failedRequests?.length) issues.push(`${p.failedRequests.length} failed requests`);
    if (p.notes) issues.push(p.notes);
    lines.push(
      `| ${p.route} | ${p.role || '-'} | ${p.viewport} | ${p.url} | ${issues.join('; ') || 'ok'} |`
    );
  });
  lines.push('');

  fs.writeFileSync(reportPath, lines.join('\n'));
  return reportPath;
}

module.exports = {
  state,
  recordPage,
  recordBug,
  recordUi,
  recordImprovement,
  attachDiagnostics,
  collectPageDiagnostics,
  screenshot,
  writeReport,
  ARTIFACTS,
};