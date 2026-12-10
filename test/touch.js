// Touch: dragging a point moves it (no page scroll); swiping on empty chart area scrolls the page.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  await p.goto('file:///tmp/statool/index.html#lab-ssdecomp'); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelector('.fig').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  const swipe = async (x, y, dx, dy) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 8, y: y + dy * i / 8 }] }); await p.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(400); };
  const state = () => p.evaluate(() => { const c = [...document.querySelectorAll('.fig circle.drag')].map(e => [+e.getAttribute('cx'), +e.getAttribute('cy')]); const r = document.querySelector('.fig svg').getBoundingClientRect(); return { y: scrollY, c, r: [r.left, r.top], sse: document.querySelectorAll('.ro b')[2].textContent }; });
  let s0 = await state(); const [cx, cy] = s0.c[2], X = s0.r[0] + cx, Y = s0.r[1] + cy;
  await swipe(X, Y, 0, -60);
  let s1 = await state();
  console.log('drag point: scroll', s0.y, '->', s1.y, '| point y', cy.toFixed(0), '->', s1.c[2][1].toFixed(0), '| SSE', s0.sse, '->', s1.sse);
  // empty area: top-left corner of the plot, far from points
  await swipe(s1.r[0] + 60, s1.r[1] + 20, 0, -150);
  let s2 = await state();
  console.log('swipe empty: scroll', s1.y, '->', s2.y, '| points unchanged', JSON.stringify(s1.c) === JSON.stringify(s2.c));
  // slider by touch
  await p.goto('file:///tmp/statool/index.html#lab-unbias'); await p.waitForTimeout(800);
  const box = await (await p.$('input[type=range]')).boundingBox(); const before = await p.$eval('input[type=range]', e => e.value);
  await swipe(box.x + box.width * .2, box.y + box.height / 2, box.width * .5, 0);
  console.log('slider by touch', before, '->', await p.$eval('input[type=range]', e => e.value), '| thumb height', await p.$eval('input[type=range]', e => getComputedStyle(e).height));
  console.log(errs.length ? errs.join('\n') : 'NO ERRORS'); await b.close();
})();
