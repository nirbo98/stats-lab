// Phone-like perf: 4x CPU throttle, time the heaviest button and a slider move in every lab.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +(process.argv[2] || 4) });
  await p.goto('file:///tmp/statool/index.html#labs'); await p.waitForTimeout(900);
  const ls = await p.$$eval('a', a => [...new Set(a.map(x => x.getAttribute('href')).filter(h => h && h.startsWith('#lab-')))]);
  const rows = [];
  for (const h of ls) {
    const t0 = Date.now(); await p.evaluate(h => location.hash = h, h); await p.waitForFunction(() => document.querySelector('.lab'), null, { timeout: 20000 }); const load = Date.now() - t0;
    const r = await p.evaluate(() => {
      const card = document.querySelector('.lab'); const bs = [...card.querySelectorAll('button')].filter(x => /^\+[\d,]+$/.test(x.textContent.trim()));
      const big = bs.sort((a, b) => +b.textContent.replace(/\D/g, '') - +a.textContent.replace(/\D/g, ''))[0];
      let tb = null; if (big) { const t = performance.now(); big.click(); tb = Math.round(performance.now() - t); }
      const sl = card.querySelector('input[type=range]'); let ts = null;
      if (sl) { const t = performance.now(); sl.value = (+sl.min + +sl.max) / 2; sl.dispatchEvent(new Event('input', { bubbles: true })); ts = Math.round(performance.now() - t); }
      return [big ? big.textContent.trim() : '-', tb, ts];
    });
    await p.waitForTimeout(250);
    rows.push([h.slice(5), load, ...r]);
  }
  rows.sort((a, b) => (b[3] || 0) - (a[3] || 0));
  rows.forEach(r => console.log(r.join('\t')));
  console.log(errs.length ? errs.join('\n') : 'NO ERRORS'); await b.close();
})();
