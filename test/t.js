const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await p.goto('file:///tmp/statool/index.html#home');
  await p.waitForTimeout(800);
  await p.screenshot({ path: '/tmp/statool/test/home.png' });
  const go = async h => { await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(250); };
  for (let id = 0; id <= 12; id++) {
    await go('#u-' + id);
    for (const k of ['learn', 'lab', 'we', 'prac', 'r', 'sum']) {
      await p.click(`.tabs [data-k=${k}]`); await p.waitForTimeout(150);
      if (k === 'lab') { // click every button in labs
        const n = await p.$$eval('.lab button', bs => { bs.forEach(b => { try { b.click(); } catch (e) {} }); return bs.length; });
        await p.$$eval('.lab input[type=range]', rs => rs.forEach(r => { r.value = (+r.min + +r.max) / 2; r.dispatchEvent(new Event('input', { bubbles: true })); }));
        await p.waitForTimeout(300);
      }
      if (k === 'we') { // solve all steps by showing answer / clicking first option
        await p.$$eval('.step button', bs => bs.forEach(b => { if (/הצגת|עברתי/.test(b.textContent)) b.click(); }));
        await p.$$eval('.step .opt', bs => { bs.forEach(b => !b.disabled && b.click()); });
      }
      if (k === 'prac') { await p.click('.card .btn'); for (let i = 0; i < 12; i++) { const o = await p.$('.opt:not([disabled])'); if (o) await o.click(); else { const inp = await p.$('.numin input:not([disabled])'); if (inp) { await inp.fill('1'); await p.keyboard.press('Enter'); } } const nb = await p.$('text=לשאלה הבאה') || await p.$('text=לתוצאות'); if (nb) await nb.click(); else break; } }
      if (k === 'learn') { await p.$$eval('.sec .opts', bxs => bxs.forEach(bx => bx.querySelector('.opt').click())); }
    }
    if (id === 4 || id === 8) await p.screenshot({ path: `/tmp/statool/test/u${id}.png`, fullPage: false });
  }
  for (const h of ['#gen', '#labs', '#cards', '#mistakes', '#sheet', '#method', '#home']) { await go(h); }
  await go('#gen'); for (let i = 0; i < 40; i++) { await p.click('text=תרגיל חדש'); await p.waitForTimeout(20); }
  await p.selectOption('select', 'which'); await p.waitForTimeout(100);
  await go('#cards'); const f = await p.$('.flash'); if (f) { await f.click(); await p.click('text=ידעתי'); }
  await go('#mistakes'); await p.screenshot({ path: '/tmp/statool/test/mist.png' });
  await go('#exam'); await p.click('text=להתחיל את המבחן'); await p.waitForTimeout(200);
  for (let i = 0; i < 25; i++) { const o = await p.$('.opt'); if (o) await o.click(); const nx = await p.$('button:has-text("הבאה")'); if (!nx) break; await nx.click(); }
  await p.screenshot({ path: '/tmp/statool/test/exam.png' });
  await p.click('text=הגשה'); await p.click('button:has-text("להגיש")'); await p.waitForTimeout(200);
  await p.screenshot({ path: '/tmp/statool/test/examres.png' });
  const labs = await p.$$eval('a', a => a.map(x => x.getAttribute('href')).filter(h => h && h.startsWith('#lab-')));
  await go('#labs'); const lk = await p.$$eval('a', a => a.map(x => x.getAttribute('href')).filter(h => h && h.startsWith('#lab-')));
  for (const h of lk) await go(h);
  await go('#home'); await p.screenshot({ path: '/tmp/statool/test/home2.png' });
  await p.setViewportSize({ width: 400, height: 860 });
  await go('#u-8'); await p.click('.tabs [data-k=lab]'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/statool/test/m_u8.png' });
  await go('#home'); await p.waitForTimeout(200); await p.screenshot({ path: '/tmp/statool/test/m_home.png' });
  const wide = await p.evaluate(() => document.documentElement.scrollWidth); console.log('scrollWidth@400', wide);
  await p.emulateMedia({ colorScheme: 'dark' }); await go('#u-4'); await p.click('.tabs [data-k=lab]'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/statool/test/d_u4.png' });
  console.log('labs visited', lk.length); console.log(errs.length ? errs.join('\n') : 'NO ERRORS');
  await b.close();
})().catch(e => { console.error('TESTFAIL', e); process.exit(1); });
