const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: .8 });
  await p.goto('file:///tmp/statool/index.html#u-8'); await p.waitForTimeout(500);
  const s = await p.$('.sec >> nth=3'); await s.screenshot({ path: '/tmp/statool/test/life_sec.png' });
  await p.evaluate(() => location.hash = '#cards'); await p.waitForTimeout(300);
  await p.click('.flash'); await p.waitForTimeout(600); await (await p.$('.flash')).screenshot({ path: '/tmp/statool/test/life_card.png' });
  await b.close();
})();
