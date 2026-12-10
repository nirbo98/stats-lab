const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
 const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
 await p.goto('file:///tmp/statool/index.html#lab-clt'); await p.waitForTimeout(600);
 console.log(await p.evaluate(() => [[...document.querySelectorAll('main summary')].map(s => s.className + ':' + s.getBoundingClientRect().height),matchMedia('(pointer:coarse)').matches, getComputedStyle(document.querySelector('.tasks summary')).minHeight, document.querySelector('.tasks summary').getBoundingClientRect().height, getComputedStyle(document.querySelector('.chk input,input[type=checkbox]') || document.body).width]));
 await b.close(); })();
