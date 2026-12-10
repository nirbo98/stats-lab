// The shared HTML file outside Claude: laptop + phone, progress saved in localStorage, sheet download works.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const f = 'file://' + process.argv[2];
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [name, opt] of [['laptop', { viewport: { width: 1366, height: 800 } }], ['phone', { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext({ ...opt, acceptDownloads: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(f + '#home'); await p.waitForTimeout(1500);
    const sync = await p.textContent('#sync'); const bnav = await p.evaluate(() => getComputedStyle(document.querySelector('.bnav')).display);
    await p.evaluate(() => location.hash = '#u-0'); await p.waitForTimeout(400); await p.click('.opt'); await p.waitForTimeout(300);
    await p.reload(); await p.waitForTimeout(800); const kept = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('statool-state-v1') || '{}'); return !!(s.u && s.u[0] && Object.keys(s.u[0].read).length); });
    await p.evaluate(() => location.hash = '#sheet'); await p.waitForTimeout(500);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.click('text=הורדה להדפסה / PDF')]);
    await p.screenshot({ path: `/tmp/statool/test/sa_${name}.png` });
    console.log(name, '| sync:', sync.trim(), '| bottom bar:', bnav, '| progress kept after reload:', kept, '| sheet download:', dl ? dl.suggestedFilename() : 'none', '|', errs.length ? errs.join('; ') : 'no errors');
    await ctx.close();
  }
  await b.close();
})();
