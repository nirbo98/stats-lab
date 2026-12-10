const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const go = async h => { await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(400); };
  await p.goto('file:///tmp/statool/index.html#home'); await p.waitForTimeout(700);
  await p.screenshot({ path: 'f_home.png' });
  for (const l of ['ssdecomp', 'r2sim', 'estmse', 'likeli']) { await go('#lab-' + l); await p.screenshot({ path: 'f_' + l + '.png', fullPage: true }); }
  await go('#u-8'); await p.click('.fchip summary'); await p.waitForTimeout(200); await p.screenshot({ path: 'f_u8.png' });
  await p.click('.fchip[open] a[data-fs]'); await p.waitForTimeout(700);
  console.log('hash', await p.evaluate(() => location.hash), 'scrollY', await p.evaluate(() => scrollY));
  await p.screenshot({ path: 'f_u0jump.png' });
  await go('#u-0'); await p.screenshot({ path: 'f_u0.png' });
  await go('#sheet'); await p.waitForTimeout(300); console.log('sheet h2', await p.$$eval('.shu h2', a => a.map(x => x.textContent).slice(0, 3)));
  await go('#cards'); console.log('cards opt', await p.$$eval('select option', a => a.slice(0, 4).map(x => x.textContent)));
  await go('#gen'); await p.selectOption('select', 'u0'); await p.waitForTimeout(400); await p.screenshot({ path: 'f_gen.png', fullPage: true });
  await p.setViewportSize({ width: 400, height: 900 }); await go('#lab-ssdecomp'); console.log('sw400', await p.evaluate(() => document.documentElement.scrollWidth)); await p.screenshot({ path: 'f_m_ss.png', fullPage: true });
  console.log(errs.length ? errs.join('\n') : 'NO ERRORS'); await b.close();
})();
