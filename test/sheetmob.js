// Capture the downloaded formula-sheet file (mock downloads capability) and render it on a phone viewport.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.addInitScript(() => { window.claude = { use: async n => n === 'downloads' ? { save: async x => { window.__doc = x; return { status: 'saved' }; } } : null }; });
  await p.goto('file:///tmp/statool/index.html#sheet'); await p.waitForTimeout(800);
  await p.click('text=הורדה להדפסה / PDF'); await p.waitForTimeout(500);
  const d = await p.evaluate(() => window.__doc && { f: window.__doc.filename, data: window.__doc.data });
  console.log('file', d && d.f, d && d.data.length);
  fs.writeFileSync('/tmp/statool/test/sheet_dl.html', d.data.replace(/<script>[\s\S]*?<\/script>/, ''));
  const q = await ctx.newPage(); await q.goto('file:///tmp/statool/test/sheet_dl.html'); await q.waitForTimeout(500);
  console.log('scrollWidth', await q.evaluate(() => document.documentElement.scrollWidth), 'columns', await q.evaluate(() => getComputedStyle(document.body).columnCount));
  await q.screenshot({ path: '/tmp/statool/test/sheet_dl.png' });
  await b.close();
})();
