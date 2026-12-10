const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 1000 }, deviceScaleFactor: .8 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///tmp/statool/index.html#u-2'); await p.waitForTimeout(400);
  await p.click('.tabs [data-k=we]'); await p.waitForTimeout(300);
  await (await p.$('.gp')).screenshot({ path: '/tmp/statool/test/concept.png' });
  await p.click('.tabs [data-k=prac]'); await p.waitForTimeout(200);
  console.log('quiz text', await p.$eval('.card p', e => e.textContent));
  await p.click('text=סבב שאלות'); await p.waitForTimeout(200);
  for (let i = 0; i < 8; i++) { const o = await p.$('.opt:not([disabled])'); if (!o) break; await o.click(); const nb = await p.$('text=לשאלה הבאה') || await p.$('text=לתוצאות'); if (nb) await nb.click(); }
  await p.evaluate(() => location.hash = '#gen'); await p.waitForTimeout(300);
  for (let i = 0; i < 60; i++) { await p.click('text=תרגיל חדש'); }
  await p.selectOption('select', 'whatif'); for (let i = 0; i < 60; i++) { await p.click('text=תרגיל חדש'); }
  await p.evaluate(() => location.hash = '#exam'); await p.waitForTimeout(200); await p.click('text=להתחיל את המבחן'); await p.waitForTimeout(200);
  console.log('exam qs', await p.$$eval('.qnav button', b => b.length));
  await p.evaluate(() => location.hash = '#mistakes'); await p.waitForTimeout(300);
  console.log('mistake cards', await p.$$eval('.main .card', c => c.length));
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
