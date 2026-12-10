const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto('file:///tmp/statool/index.html#home'); await p.waitForTimeout(700);
  const pages = process.argv.slice(2);
  for (const h of pages) {
    await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(400);
    if (h.includes('/')) { }
    const r = await p.evaluate(() => { const out = []; const W = 360; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.left < innerWidth - 362 || r.right > innerWidth + 2) && !e.closest(".rail")) { let par = e.parentElement, inner = false; while (par) { const pr = par.getBoundingClientRect(); if ((pr.left < innerWidth - 362) && par !== document.body && !par.matches('main,.app,html')) { inner = true; break; } par = par.parentElement; } out.push((inner ? '  ' : '') + e.tagName + '.' + (e.className && e.className.baseVal == null ? e.className : '') + ' w' + Math.round(r.width) + ' r' + Math.round(r.right) + ' "' + (e.textContent || '').trim().slice(0, 30) + '"'); } }); return [innerWidth, document.documentElement.scrollWidth, out.filter(x => !x.startsWith('  ')).slice(0, 15)]; });
    console.log(h, JSON.stringify(r, null, 0));
  }
  await b.close();
})();
