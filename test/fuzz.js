// Fuzz every lab: sliders to extremes/random, click every button/seg/checkbox, look for errors & bad output.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  let cur = '';
  const errs = [];
  p.on('pageerror', e => errs.push(`[${cur}] PAGEERR ${e.message}`));
  p.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errs.push(`[${cur}] CONSOLE ${m.text()}`); });
  await p.goto('file:///tmp/statool/index.html#labs'); await p.waitForTimeout(400);
  const labs = await p.$$eval('a', a => a.map(x => x.getAttribute('href')).filter(h => h && h.startsWith('#lab-')));
  const only = process.argv[2];
  for (const h of labs) {
    if (only && h !== '#lab-' + only) continue;
    cur = h; await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(250);
    const report = await p.evaluate(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const bad = new Set();
      const card = document.querySelector('.lab') || document.querySelector('main');
      const scan = tag => {
        const t = card.innerText + ' ' + [...card.querySelectorAll('svg')].map(s => s.innerHTML).join(' ');
        if (/NaN|Infinity|undefined|null(?![a-z])/.test(t)) { const m = t.match(/.{0,60}(NaN|Infinity|undefined|null).{0,40}/); bad.add(tag + ' :: ' + (m ? m[0] : '')); }
        if (/בלתי אפשרי|לא אפשרי/.test(card.innerText)) bad.add(tag + ' :: impossible-message');
        [...card.querySelectorAll('svg')].forEach(s => { if (s.innerHTML.trim() === '' && s.closest('.fig') && s.closest('.fig').clientWidth) bad.add(tag + ' :: empty svg'); });
      };
      const sliders = [...card.querySelectorAll('input[type=range]')];
      const set = (r, v) => { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); };
      scan('init');
      for (let i = 0; i < sliders.length; i++) {
        const r = sliders[i];
        for (const v of [r.min, r.max, (+r.min + +r.max) / 2]) { set(r, v); await sleep(5); scan(`slider${i}=${v}`); }
      }
      for (let k = 0; k < 40; k++) { sliders.forEach(r => set(r, +r.min + Math.random() * (r.max - r.min))); await sleep(5); scan('random#' + k + ' ' + sliders.map(r => r.value.slice(0, 5)).join(',')); }
      for (const bt of [...card.querySelectorAll('button')]) { if (/העתקה/.test(bt.textContent)) continue; for (let j = 0; j < 2; j++) { bt.click(); await sleep(30); } scan('btn ' + bt.textContent.trim().slice(0, 20)); }
      for (const c of [...card.querySelectorAll('input[type=checkbox]')]) { c.click(); await sleep(20); scan('chk'); c.click(); }
      // all extremes combos for sliders (min/max) up to 3 sliders
      if (sliders.length && sliders.length <= 4) { const n = sliders.length; for (let m = 0; m < 1 << n; m++) { sliders.forEach((r, i) => set(r, m >> i & 1 ? r.max : r.min)); await sleep(5); scan('combo ' + m); } }
      return [...bad].slice(0, 12);
    });
    if (report.length) console.log(h, '\n  ' + report.join('\n  '));
  }
  console.log(errs.length ? errs.slice(0, 40).join('\n') : 'NO JS ERRORS');
  await b.close();
})().catch(e => { console.error('TESTFAIL', e); process.exit(1); });
