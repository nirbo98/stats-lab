const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 0.75 });
  await p.goto('file:///tmp/statool/index.html#labs'); await p.waitForTimeout(400);
  const labs = await p.$$eval('a', a => a.map(x => x.getAttribute('href')).filter(h => h && h.startsWith('#lab-')));
  const only = process.argv.slice(2);
  for (const h of labs) {
    const k = h.slice(5); if (only.length && !only.includes(k)) continue;
    await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(300);
    // click the first primary button (simulate) twice
    await p.evaluate(async () => { const c = document.querySelector('.lab'); const bs = [...c.querySelectorAll('.btn')].filter(b => !/איפוס|העתקה/.test(b.textContent)); for (const b of bs.slice(0, 3)) { b.click(); await new Promise(r => setTimeout(r, 60)); } });
    await p.waitForTimeout(250);
    const el = await p.$('.lab'); await el.screenshot({ path: `/tmp/statool/test/lab_${k}.png` });
  }
  await b.close();
})();
