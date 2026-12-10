const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///tmp/statool/index.html#home'); await p.waitForTimeout(300);
  for (const k of ['unbias', 'powersim', 'bfsim', 'misssim', 'slopesim', 'centersim', 'bvsim', 'lassostab', 'logitsim']) {
    const t0 = Date.now(); await p.evaluate(k => location.hash = '#lab-' + k, k); await p.waitForSelector('.lab'); const t1 = Date.now();
    // time one slider input
    const dt = await p.evaluate(() => { const r = document.querySelector('.lab input[type=range]'); const t = performance.now(); r.value = (+r.min + +r.max) / 2; r.dispatchEvent(new Event('input', { bubbles: true })); return Math.round(performance.now() - t); });
    console.log(k, 'load ms', t1 - t0, 'slider ms', dt);
  }
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
