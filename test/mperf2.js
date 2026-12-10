// Worst-case slider settings, 4x throttle: set every slider to max, then time the biggest button.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto('file:///tmp/statool/index.html#labs'); await p.waitForTimeout(900);
  const ls = await p.$$eval('a', a => [...new Set(a.map(x => x.getAttribute('href')).filter(h => h && h.startsWith('#lab-')))]);
  for (const h of ls) {
    await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(300);
    const r = await p.evaluate(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms)); const card = document.querySelector('.lab'); let worst = 0;
      for (const sl of card.querySelectorAll('input[type=range]')) { for (const v of [sl.max, sl.min]) { const t = performance.now(); sl.value = v; sl.dispatchEvent(new Event('input', { bubbles: true })); await sleep(260); worst = Math.max(worst, performance.now() - t - 260); } sl.value = sl.max; sl.dispatchEvent(new Event('input', { bubbles: true })); await sleep(260); }
      const bs = [...card.querySelectorAll('button')].filter(x => /^\+[\d,]+$/.test(x.textContent.trim())).sort((a, b) => +b.textContent.replace(/\D/g, '') - +a.textContent.replace(/\D/g, ''));
      let tb = 0; if (bs[0]) { const t = performance.now(); bs[0].click(); tb = performance.now() - t; }
      return [Math.round(worst), Math.round(tb)];
    });
    if (r[0] > 250 || r[1] > 250) console.log(h.slice(5), 'slider-worst', r[0], 'button', r[1]);
  }
  console.log('done'); await b.close();
})();
