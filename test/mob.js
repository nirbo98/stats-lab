const { chromium, devices } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const W = +(process.argv[2] || 360), shots = process.argv[3] === 'shots';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: W, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto('file:///tmp/statool/index.html#home'); await p.waitForTimeout(900);
  const audit = async tag => p.evaluate(tag => {
    const vw = innerWidth, out = [];
    if (document.documentElement.scrollWidth > vw + 1) out.push('PAGE-OVERFLOW ' + document.documentElement.scrollWidth);
    const seen = new Set();
    document.querySelectorAll('main *').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') return; if (r.right > vw + 2 || r.left < -2) { if (e.closest('.scroll,pre,.rc,.tabs,.f.block,.qnav,svg')) return; const k = e.tagName + '.' + e.className; if (!seen.has(k)) { seen.add(k); out.push('WIDE ' + k + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); } } });
    const small = new Set(); document.querySelectorAll('main button, main a.btn, main .opt, main summary, main input[type=checkbox], main select, .top button').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.height < 34)) small.add(e.tagName + '.' + e.className + ' h' + Math.round(r.height) + ' "' + (e.textContent || '').trim().slice(0, 15) + '"'); });
    if (small.size) out.push('SMALL ' + [...small].slice(0, 8).join(' | '));
    return out.map(x => tag + ': ' + x);
  }, tag);
  const go = async h => { await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(350); };
  let res = [];
  for (const h of ['#home', '#cards', '#mistakes', '#exam', '#gen', '#labs', '#sheet', '#method', '#u-0', '#u-8']) { await go(h); res.push(...await audit(h)); if (shots) await p.screenshot({ path: `m${W}_${h.slice(1)}.png`, fullPage: h === '#home' }); }
  for (const k of ['lab', 'we', 'prac', 'r', 'sum']) { await p.click(`.tabs [data-k=${k}]`); await p.waitForTimeout(300); res.push(...await audit('#u-8/' + k)); if (shots) await p.screenshot({ path: `m${W}_u8_${k}.png` }); }
  const labs = await p.evaluate(() => { location.hash = '#labs'; return null; }); await p.waitForTimeout(400);
  const ls = await p.$$eval('a', a => [...new Set(a.map(x => x.getAttribute('href')).filter(h => h && h.startsWith('#lab-')))]);
  const times = [];
  for (const h of ls) { const t0 = Date.now(); await go(h); times.push([h, Date.now() - t0 - 350]); res.push(...await audit(h)); if (shots && /ssdecomp|r2sim|shared|bvsim|clt/.test(h)) await p.screenshot({ path: `m${W}_${h.slice(1)}.png`, fullPage: true }); }
  console.log(res.join('\n')); console.log('slow labs', times.filter(t => t[1] > 300).map(t => t.join(':')).join(' '));
  console.log(errs.length ? errs.join('\n') : 'NO ERRORS'); await b.close();
})();
