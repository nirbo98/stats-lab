/* ===================== SIMULATION LABS: many repetitions -> expectation ===================== */
// fast least squares (coefficients only, intercept first); S.ols also computes SEs and p-values, which the simulations do not need
function lsqB(X, y, ridge = 0) { const n = y.length, p = (X[0] ? X[0].length : 0) + 1, A = Array.from({ length: p }, () => Array(p).fill(0)), v = Array(p).fill(0); for (let r = 0; r < n; r++) { const z = [1, ...X[r]]; for (let i = 0; i < p; i++) { v[i] += z[i] * y[r]; for (let j = i; j < p; j++) A[i][j] += z[i] * z[j]; } } for (let i = 0; i < p; i++) { for (let j = 0; j < i; j++) A[i][j] = A[j][i]; if (i) A[i][i] += ridge; } return S.solve(A, v) || Array(p).fill(0); }
const strip = (A, vals, y, cls, r = 3) => vals.map((v, i) => `<circle class="dot ${cls}" cx="${A.sx(v).toFixed(1)}" cy="${(y + ((i * 37) % 23 - 11)).toFixed(1)}" r="${r}" opacity=".55"/>`).join('');
const vline = (A, x, cls, H) => `<line class="${cls}" x1="${A.sx(x)}" x2="${A.sx(x)}" y1="${A.m.t}" y2="${H - A.m.b}"/>`;
const runBtns = (add, reset, big = 2000) => { const r = el('div', { class: 'row' }); r.append(btn('+1', () => add(1)), btn('+100', () => add(100), 'btn sm'), btn('+' + big.toLocaleString(), () => add(big)), btn('איפוס', reset)); return r; };
function cumLine(A, arr) { const N = arr.length, step = Math.max(1, Math.floor(N / 300)); let s = 0, d = ''; for (let i = 0; i < N; i++) { s += arr[i]; if (i % step === 0 || i === N - 1) d += (d ? 'L' : 'M') + A.sx(i + 1).toFixed(1) + ',' + A.sy(s / (i + 1)).toFixed(1); } return d; }

/* ---------- U1: unbiasedness of s² ---------- */
LABS.unbias = { u: 1, t: 'למה n − 1: התוחלת של אומד, בסימולציה', make() {
  const { card, body } = labCard('אלפי מדגמים: האם האומד "פוגע" בממוצע?', 'דוגמים שוב ושוב מאוכלוסייה עם σ² = 100, ומחשבים בכל מדגם שונות בשתי דרכים: חלוקה ב־n וחלוקה ב־n − 1. הקווים הם הממוצע המצטבר של כל אומד. אומד חסר הטיה הוא אומד שהממוצע שלו, על פני אינסוף מדגמים, שווה לפרמטר.', ['עם n = 2, לאן יתכנס האומד עם מכנה n? (נסו לנחש לפני שמריצים)', 'מה קורה לפער בין שני האומדים כש־n = 30?', 'בהיסטוגרמה: האם רוב המדגמים מעריכים את σ² מעל או מתחת ל־100? איך זה מתיישב עם "חסר הטיה"?']);
  let n = 3, runs = []; const f1 = fig(230), f2 = fig(190), info = el('div');
  const add = k => { for (let i = 0; i < k; i++) { const x = Array.from({ length: n }, () => 50 + 10 * S.randn()), m = S.mean(x), ss = x.reduce((a, v) => a + (v - m) ** 2, 0); runs.push([ss / n, ss / (n - 1)]); } draw(); };
  const sn = slider({ label: 'גודל מדגם n', min: 2, max: 30, step: 1, value: n, show: v => v, on: v => { n = v; runs = []; add(200); } });
  function draw() {
    const N = runs.length, a = runs.map(r => r[0]), b = runs.map(r => r[1]), th = 100 * (n - 1) / n;
    f1.draw((W, H) => { const A = axes(W, H, { x: [1, Math.max(10, N)], y: [40, 160], xl: 'מספר מדגמים שנדגמו', yl: 'ממוצע מצטבר', xf: v => F(v, 0), yf: v => F(v, 0) });
      return A.g + `<line class="mu dash" x1="${A.m.l}" x2="${W - A.m.r}" y1="${A.sy(100)}" y2="${A.sy(100)}"/><line class="crit" x1="${A.m.l}" x2="${W - A.m.r}" y1="${A.sy(th)}" y2="${A.sy(th)}"/>` + (N ? `<path class="cv amb" d="${cumLine(A, a)}"/><path class="cv h1" d="${cumLine(A, b)}"/>` : '') + txt(W - A.m.r - 4, A.sy(100) - 6, 'σ² = 100 (האמת)', 'lb', 'end') + txt(W - A.m.r - 4, A.sy(th) + 15, `${F(th, 1)} = σ²·(n−1)/n`, 'lb', 'end'); });
    f2.draw((W, H) => { const hi = 100 * (n < 6 ? 5 : 3), h = hist(b, 0, hi, 60), mx = Math.max(1, ...h.c); const A = axes(W, H, { x: [0, hi], y: [0, mx * 1.1], noY: true, xl: 's² עם n − 1 בכל מדגם', xf: v => F(v, 0) }); return A.g + histBars(A, h, c => c, 'bar smp') + vline(A, 100, 'mu', H) + (N ? vline(A, S.mean(b), 'mk', H) : ''); });
    info.innerHTML = readout([['מדגמים', N.toLocaleString()], ['ממוצע האומד עם n', N ? F(S.mean(a), 1) : '—', 'amb'], ['ממוצע האומד עם n − 1', N ? F(S.mean(b), 1) : '—', 'acc'], ['מדגמים מתחת ל־100', N ? Math.round(b.filter(v => v < 100).length / N * 100) + '%' : '—']]) + `<div class="legend"><span><i style="background:var(--br)"></i>חלוקה ב־n</span><span><i style="background:var(--mg)"></i>חלוקה ב־n − 1</span><span>קו ורוד בהיסטוגרמה: הממוצע של כל המדגמים</span></div>`;
  }
  body.append(controls(sn, runBtns(add, () => { runs = []; draw(); })), f1.node, f2.node, info); add(200); return card;
} };

/* ---------- U2: power by simulation ---------- */
LABS.powersim = { u: 2, t: 'עוצמה בסימולציה: אלף ניסויים', make() {
  const { card, body } = labCard('מריצים את אותו ניסוי אלף פעמים', 'בכל ניסוי: שתי קבוצות של n נבדקים, אפקט אמיתי d, מבחן t דו־צדדי. שיעור הניסויים המובהקים מתכנס לעוצמה. בהיסטוגרמה: האפקט שנמדד בכל ניסוי; בוורוד, הניסויים שיצאו מובהקים.', ['עם d = 0: לאיזה שיעור מובהקים יתכנס הקו? איך קוראים לזה?', 'עם d = 0.3 ו־n = 20: מה הממוצע של האפקט הנמדד בקרב המובהקים בלבד, לעומת d האמיתי?', 'כמה n צריך כדי שהקו יגיע ל־80%?']);
  let d = .4, n = 25, alpha = .05, runs = []; const f1 = fig(200), f2 = fig(210), info = el('div');
  const add = k => { const df = 2 * n - 2; for (let i = 0; i < k; i++) { let s1 = 0, s2 = 0, q1 = 0, q2 = 0; for (let j = 0; j < n; j++) { const a = S.randn(), b = d + S.randn(); s1 += a; q1 += a * a; s2 += b; q2 += b * b; } const m1 = s1 / n, m2 = s2 / n, v1 = (q1 - n * m1 * m1) / (n - 1), v2 = (q2 - n * m2 * m2) / (n - 1), sp = Math.sqrt((v1 + v2) / 2), t = (m2 - m1) / (sp * Math.sqrt(2 / n)), p = 2 * (1 - S.pt(Math.abs(t), df)); runs.push([(m2 - m1) / sp, p < alpha]); } draw(); };
  const reset = () => { runs = []; add(300); };
  const sd = slider({ label: 'אפקט אמיתי d', min: 0, max: 1.2, step: .05, value: d, on: v => { d = v; reset(); } });
  const sn = slider({ label: 'n בכל קבוצה', min: 5, max: 150, step: 1, value: n, show: v => v, on: v => { n = v; reset(); } });
  const sa = seg([['.05', 'α = .05'], ['.01', 'α = .01']], '.05', k => { alpha = +k; reset(); });
  function draw() {
    const N = runs.length, z = S.qnorm(1 - alpha / 2), del = d * Math.sqrt(n / 2), pw = 1 - S.pnorm(z - del) + S.pnorm(-z - del), sig = runs.filter(r => r[1]);
    f1.draw((W, H) => { const A = axes(W, H, { x: [1, Math.max(10, N)], y: [0, 1], xl: 'מספר ניסויים', yl: 'שיעור מובהקים', xf: v => F(v, 0), yf: v => Math.round(v * 100) + '%' }); return A.g + `<line class="crit" x1="${A.m.l}" x2="${W - A.m.r}" y1="${A.sy(pw)}" y2="${A.sy(pw)}"/>` + txt(W - A.m.r - 4, A.sy(pw) - 6, `עוצמה תאורטית ${Math.round(pw * 100)}%`, 'lb', 'end') + (N ? `<path class="cv h1" d="${cumLine(A, runs.map(r => +r[1]))}"/>` : ''); });
    f2.draw((W, H) => { const lo = -1.5, hi = 2.5, h = hist(runs.map(r => r[0]), lo, hi, 64), mx = Math.max(1, ...h.c); const A = axes(W, H, { x: [lo, hi], y: [0, mx * 1.1], noY: true, xl: 'd שנמדד בכל ניסוי' });
      const hs = hist(sig.map(r => r[0]), lo, hi, 64); return A.g + histBars(A, h, c => c, 'bar pop') + histBars(A, hs, c => c, 'bar hl') + vline(A, d, 'mu', H) + (sig.length ? vline(A, S.mean(sig.map(r => r[0])), 'mk', H) : ''); });
    info.innerHTML = readout([['ניסויים', N.toLocaleString()], ['מובהקים בסימולציה', N ? F(sig.length / N * 100, 1) + '%' : '—', 'acc'], ['עוצמה תאורטית', F(pw * 100, 1) + '%'], ['d ממוצע, כל הניסויים', N ? F(S.mean(runs.map(r => r[0])), 2) : '—'], ['d ממוצע, רק המובהקים', sig.length ? F(S.mean(sig.map(r => r[0])), 2) : '—', 'bad']]);
  }
  body.append(controls(sd, sn, sa, runBtns(add, () => { runs = []; draw(); }, 1000)), f1.node, f2.node, info); add(300); return card;
} };

/* ---------- U4: distribution of BF across studies ---------- */
LABS.bfsim = { u: 4, t: 'Bayes Factor על פני 500 מחקרים', make() {
  const { card, body } = labCard('מה BF עושה כשחוזרים על מחקר הרבה פעמים', 'בוחרים מה נכון באמת, ומריצים 500 מחקרים של שתי קבוצות. כל עמודה היא log₁₀ של BF₁₀ ממחקר אחד. ימינה: ראיה ל־H1. שמאלה: ראיה ל־H0. האזור האמצעי: לא חד־משמעי.', ['כש־H0 נכונה, מה קורה להיסטוגרמה כש־n גדל מ־20 ל־200? ומה היה קורה לשיעור ה־p < .05?', 'עם d = 0.2 ו־n = 20, כמה מהמחקרים בכלל מגיעים לראיה ברורה?', 'כמה פעמים BF נותן "ראיה מטעה" (BF₁₀ > 3 כש־H0 נכונה)?']);
  let d = 0, n = 30, runs = []; const f = fig(230), info = el('div');
  const run = () => { runs = []; const N = n / 2, df = 2 * n - 2; for (let i = 0; i < 500; i++) { let s1 = 0, s2 = 0, q1 = 0, q2 = 0; for (let j = 0; j < n; j++) { const a = S.randn(), b = d + S.randn(); s1 += a; q1 += a * a; s2 += b; q2 += b * b; } const m1 = s1 / n, m2 = s2 / n, sp = Math.sqrt(((q1 - n * m1 * m1) + (q2 - n * m2 * m2)) / (2 * n - 2)), t = (m2 - m1) / (sp * Math.sqrt(2 / n)); runs.push([Math.log10(Math.max(1e-6, S.bf10t(t, N, df))), 2 * (1 - S.pt(Math.abs(t), df)) < .05]); } draw(); };
  const sg = seg([['0', 'H0 נכונה (d = 0)'], ['0.2', 'd = 0.2'], ['0.5', 'd = 0.5']], '0', k => { d = +k; run(); });
  const sn = slider({ label: 'n בכל קבוצה', min: 10, max: 300, step: 5, value: n, show: v => v, on: v => { n = v; run(); } });
  function draw() {
    const v = runs.map(r => Math.max(-2.5, Math.min(3.5, r[0]))), h = hist(v, -2.5, 3.5, 48), mx = Math.max(1, ...h.c), t3 = Math.log10(3);
    f.draw((W, H) => { const A = axes(W, H, { x: [-2.5, 3.5], y: [0, mx * 1.12], noY: true, xl: 'log₁₀ BF₁₀', xt: [-2, -1, -t3, 0, t3, 1, 2, 3], xf: x => Math.abs(x - t3) < .01 ? '3' : Math.abs(x + t3) < .01 ? '1/3' : x === 0 ? '1' : '10' + (x < 0 ? '⁻' : '') + ['⁰', '¹', '²', '³'][Math.abs(x)] });
      return A.g + `<rect x="${A.sx(-2.5)}" y="${A.m.t}" width="${A.sx(-t3) - A.sx(-2.5)}" height="${H - A.m.t - A.m.b}" fill="var(--sea)" opacity=".45"/><rect x="${A.sx(t3)}" y="${A.m.t}" width="${A.sx(3.5) - A.sx(t3)}" height="${H - A.m.t - A.m.b}" fill="var(--mgs)" opacity=".8"/>` + histBars(A, h, c => c, 'bar smp') + txt(A.sx(-1.5), A.m.t + 14, 'ראיה ל־H0', 'lb') + txt(A.sx(2.2), A.m.t + 14, 'ראיה ל־H1', 'lb'); });
    const N = runs.length, p1 = runs.filter(r => r[0] > t3).length / N, p0 = runs.filter(r => r[0] < -t3).length / N, ps = runs.filter(r => r[1]).length / N;
    info.innerHTML = readout([['BF₁₀ > 3', Math.round(p1 * 100) + '%', d === 0 ? 'bad' : 'acc'], ['BF₁₀ < 1/3', Math.round(p0 * 100) + '%', d === 0 ? 'ok' : 'bad'], ['לא חד־משמעי', Math.round((1 - p1 - p0) * 100) + '%'], ['ולשם השוואה: p < .05', Math.round(ps * 100) + '%']]) + `<p class="small muted">כש־H0 נכונה, שיעור ה־p < .05 נשאר בערך 5% בכל n. BF, לעומתו, מצטבר לטובת H0 ככל שיש יותר נתונים.</p>`;
  }
  body.append(controls(sg, sn, btn('עוד 500 מחקרים', run, 'btn sm')), f.node, info); run(); return card;
} };

/* ---------- U7: bias of missing-data methods across samples ---------- */
LABS.misssim = { u: 7, t: 'הטיה של שיטות השלמה: 300 מדגמים', make() {
  const { card, body } = labCard('הטיה = התוחלת של האומד פחות האמת', 'מדגם של 200 גברים: גובה (ממוצע אמיתי 174, SD 7) וגיל שקשור לגובה. בכל אחד מ־300 מדגמים חלק מהגבהים חסרים, ומעריכים את הממוצע ואת ה־SD. כל נקודה היא מדגם אחד. הקו השחור הוא האמת; הקו הוורוד הוא הממוצע של כל הנקודות.', ['ב־MCAR: האם יש הטיה במחיקה רשימתית? ומה עם הפיזור?', 'ב־MAR (חסר לפי גיל): איזו שיטה מתקנת את ההטיה?', 'ב־MNAR (הנמוכים לא מדווחים): האם משהו מציל אותנו?', 'מה השלמה בממוצע עושה ל־SD, בכל מנגנון?']);
  let mech = 'mar', rate = .4, res = []; const f1 = fig(170), f2 = fig(170), info = el('div');
  const run = () => { res = []; const n = 200;
    for (let s = 0; s < 300; s++) {
      const X = [], Y = [], sc = [];
      for (let i = 0; i < n; i++) { const x = S.randn(), y = 174 + 7 * (.6 * x + .8 * S.randn()); X.push(x); Y.push(y); sc.push(mech === 'mcar' ? S.rand() : mech === 'mar' ? x + .6 * S.randn() : -(y - 174) / 7 + .6 * S.randn()); }
      const cut = S.quantile(sc, 1 - rate), obs = sc.map(v => v <= cut);
      const yo = Y.filter((_, i) => obs[i]), xo = X.filter((_, i) => obs[i]), mo = S.mean(yo);
      const fit = S.ols(xo.map(v => [v]), yo), imp = Y.map((y, i) => obs[i] ? y : fit.b[0] + fit.b[1] * X[i]), mimp = Y.map((y, i) => obs[i] ? y : mo);
      res.push({ lw: mo, reg: S.mean(imp), sdC: S.sd(yo), sdM: S.sd(mimp), sdR: S.sd(imp) });
    } draw(); };
  const sg = seg([['mcar', 'MCAR: באקראי'], ['mar', 'MAR: לפי גיל'], ['mnar', 'MNAR: הנמוכים חסרים']], mech, k => { mech = k; run(); });
  const sr = slider({ label: 'שיעור חסר', min: .1, max: .7, step: .05, value: rate, show: v => Math.round(v * 100) + '%', on: v => { rate = v; run(); } });
  const panel = (fg, rows, truth, xl) => fg.draw((W, H) => { const all = rows.flatMap(r => r[1]), lo = Math.min(truth, ...all) - .3, hi = Math.max(truth, ...all) + .3; const A = axes(W, H, { x: [lo, hi], y: [-.6, rows.length - .4], noY: true, noGrid: true, xl, m: { l: 120 } }); let s = A.g + vline(A, truth, 'mu', H);
    rows.forEach(([lab, vals], i) => { const y = A.sy(rows.length - 1 - i); s += strip(A, vals, y, i ? 'gB' : 'gA') + `<line class="mk" x1="${A.sx(S.mean(vals))}" x2="${A.sx(S.mean(vals))}" y1="${y - 16}" y2="${y + 16}"/>` + txt(8, y + 4, lab, 'lb', 'start'); }); return s; });
  function draw() {
    const g = k => res.map(r => r[k]);
    panel(f1, [['מחיקה רשימתית', g('lw')], ['השלמה ברגרסיה', g('reg')]], 174, 'ממוצע הגובה המשוער');
    panel(f2, [['SD, רק תצפיות שלמות', g('sdC')], ['SD, השלמה בממוצע', g('sdM')]], 7, 'SD הגובה המשוער');
    const b = k => S.mean(g(k)) - (k.startsWith('sd') ? 7 : 174);
    info.innerHTML = readout([['הטיה (ס״מ): מחיקה רשימתית', F(b('lw'), 2), Math.abs(b('lw')) > .3 ? 'bad' : 'ok'], ['הטיה (ס״מ): השלמה ברגרסיה', F(b('reg'), 2), Math.abs(b('reg')) > .3 ? 'bad' : 'ok'], ['הטיה ב־SD: השלמה בממוצע', F(b('sdM'), 2), 'bad'], ['פיזור בין מדגמים (מחיקה)', F(S.sd(g('lw')), 2)]]);
  }
  body.append(controls(sg, sr, btn('עוד 300 מדגמים', run, 'btn sm')), f1.node, f2.node, info); run(); return card;
} };

/* ---------- U8: sampling distribution of the slope ---------- */
LABS.slopesim = { u: 8, t: 'התפלגות הדגימה של השיפוע', make() {
  const { card, body } = labCard('אותה אוכלוסייה, הרבה מדגמים, הרבה קווים', 'בכל מדגם מתאימים קו רגרסיה. למעלה: 60 הקווים האחרונים מול הקו האמיתי (שחור). למטה: ההתפלגות של b₁ על פני כל המדגמים, עם העקומה שהנוסחה של SE מנבאת.', ['מה התוחלת של b₁? האם OLS "פוגע" בממוצע?', 'מה קורה לפיזור הקווים כשמכפילים את הרעש σ? וכשמגדילים n פי 4?', 'עם β₁ = 0: באיזה אחוז מהמדגמים b₁ יצא מובהק?']);
  let B = .5, n = 20, sg = 3, runs = []; const f1 = fig(220), f2 = fig(190), info = el('div');
  const add = k => { for (let s = 0; s < k; s++) { const x = Array.from({ length: n }, () => 10 * S.rand()), y = x.map(v => 2 + B * v + sg * S.randn()), fit = S.ols(x.map(v => [v]), y); if (fit) runs.push([fit.b[0], fit.b[1], fit.p[1] < .05]); } draw(); };
  const reset = () => { runs = []; add(200); };
  const sb = slider({ label: 'שיפוע אמיתי β₁', min: 0, max: 1.5, step: .05, value: B, on: v => { B = v; reset(); } });
  const sn = slider({ label: 'n', min: 5, max: 200, step: 1, value: n, show: v => v, on: v => { n = v; reset(); } });
  const ss = slider({ label: 'רעש σ', min: .5, max: 8, step: .5, value: sg, on: v => { sg = v; reset(); } });
  function draw() {
    const se = sg / (10 / Math.sqrt(12) * Math.sqrt(Math.max(1, n - 1))), b1 = runs.map(r => r[1]);
    f1.draw((W, H) => { const A = axes(W, H, { x: [0, 10], y: [-6, 26], xl: 'X', yl: 'Y', yf: v => F(v, 0) }); let s = A.g; runs.slice(-60).forEach(r => { s += `<line class="cv ghost" x1="${A.sx(0)}" x2="${A.sx(10)}" y1="${A.sy(r[0])}" y2="${A.sy(r[0] + 10 * r[1])}" style="opacity:.45;stroke:var(--sea3)"/>`; }); return s + `<line class="cv h0" x1="${A.sx(0)}" x2="${A.sx(10)}" y1="${A.sy(2)}" y2="${A.sy(2 + 10 * B)}" style="stroke-width:3"/>`; });
    f2.draw((W, H) => { const lo = B - 4.5 * se, hi = B + 4.5 * se, h = hist(b1, lo, hi, 50), N = Math.max(1, b1.length), dens = c => c / (N * h.w); const A = axes(W, H, { x: [lo, hi], y: [0, S.dnorm(0, 0, se) * 1.3], noY: true, xl: 'b₁ בכל מדגם' }); return A.g + histBars(A, h, dens, 'bar smp') + `<path class="cv h1" d="${A.curve(x => S.dnorm(x, B, se))}"/>` + vline(A, B, 'mu', H); });
    const N = runs.length;
    info.innerHTML = readout([['מדגמים', N.toLocaleString()], ['ממוצע b₁', N ? F(S.mean(b1), 3) : '—', 'acc'], ['β₁ אמיתי', F(B, 2)], ['SD של b₁ (בפועל)', N > 1 ? F(S.sd(b1), 3) : '—'], ['SE לפי הנוסחה', F(se, 3)], ['מובהקים', N ? Math.round(runs.filter(r => r[2]).length / N * 100) + '%' : '—']]);
  }
  body.append(controls(sb, sn, ss, runBtns(add, () => { runs = []; draw(); }, 1000)), f1.node, f2.node, info); add(200); return card;
} };

/* ---------- U9: centering and the stability of b1 ---------- */
LABS.centersim = { u: 9, t: 'מירכוז באינטראקציה: 300 מדגמים', make() {
  const { card, body } = labCard('למה b₁ "קופץ" כשלא ממרכזים', 'מודל עם אינטראקציה: ציון ~ שעות לימוד × חרדה. החרדה נמדדת בסולם 20–80. בכל מדגם (n = 80) אומדים את המודל פעמיים: עם חרדה גולמית ועם חרדה ממורכזת. כל נקודה היא מדגם.', ['למה b₁ בלי מירכוז מפוזר הרבה יותר? על איזה נבדק הוא מדבר?', 'האם b₃ משתנה בכלל בין שני המודלים?', 'הזיזו את גודל האינטראקציה ל־0. מה קורה להבדל?']);
  let b3 = -.02, res = []; const f = fig(220), info = el('div');
  const run = () => { res = []; for (let s = 0; s < 300; s++) { const X = [], Y = []; for (let i = 0; i < 80; i++) { const h = 10 * S.rand(), z = 50 + 10 * S.randn(); X.push([h, z]); Y.push(50 + 2 * h - .1 * (z - 50) + b3 * h * (z - 50) + 8 * S.randn()); } const zm = S.mean(X.map(r => r[1])); const raw = S.ols(X.map(([h, z]) => [h, z, h * z]), Y), cen = S.ols(X.map(([h, z]) => [h, z - zm, h * (z - zm)]), Y); if (raw && cen) res.push([raw.b[1], cen.b[1], raw.b[3], cen.b[3]]); } draw(); };
  const s3 = slider({ label: 'אינטראקציה אמיתית (שינוי בשיפוע לכל נקודת חרדה)', min: -.06, max: .06, step: .005, value: b3, show: v => F(v, 3), on: v => { b3 = v; run(); } });
  function draw() {
    const g = j => res.map(r => r[j]), all = [...g(0), ...g(1)], lo = Math.min(...all) - .3, hi = Math.max(...all) + .3;
    f.draw((W, H) => { const A = axes(W, H, { x: [lo, hi], y: [-.6, 1.6], noY: true, noGrid: true, xl: 'b₁ (השיפוע של שעות לימוד)', m: { l: 130 } }); return A.g + strip(A, g(0), A.sy(1), 'gB') + strip(A, g(1), A.sy(0), 'gA') + txt(8, A.sy(1) + 4, 'חרדה גולמית', 'lb', 'start') + txt(8, A.sy(0) + 4, 'חרדה ממורכזת', 'lb', 'start') + vline(A, 2, 'mu', H); });
    info.innerHTML = readout([['SD של b₁, גולמי', F(S.sd(g(0)), 3), 'bad'], ['SD של b₁, ממורכז', F(S.sd(g(1)), 3), 'ok'], ['ממוצע b₁ גולמי', F(S.mean(g(0)), 2)], ['ממוצע b₁ ממורכז', F(S.mean(g(1)), 2)], ['b₃ זהה בשני המודלים', res.filter(r => Math.abs(r[2] - r[3]) < 1e-6).length + ' / ' + res.length]]) + `<p class="small muted">בלי מירכוז, b₁ הוא השיפוע אצל מי שהחרדה שלו 0, ערך שלא קיים בסולם. זו אקסטרפולציה רחוקה מהנתונים, ולכן הוא רועש ומשנה משמעות. אחרי מירכוז הוא השיפוע אצל נבדק עם חרדה ממוצעת (קו שחור: 2).</p>`;
  }
  body.append(controls(s3, btn('עוד 300 מדגמים', run, 'btn sm')), f.node, info); run(); return card;
} };

/* ---------- U10: bias-variance by simulation ---------- */
LABS.bvsim = { u: 10, t: 'Bias–Variance: 150 מערכי נתונים', make() {
  const { card, body } = labCard('מה קורה "בממוצע" למודל מורכב מדי', 'מאמנים את אותו מודל פולינומי על 150 מערכי נתונים שונים מאותה אוכלוסייה. למעלה: 30 מהעקומות שהתקבלו, הממוצע שלהן (ורוד) והאמת (שחור). למטה, לכל דרגה: bias² (כמה העקומה הממוצעת רחוקה מהאמת), variance (כמה העקומות מתפזרות סביב הממוצע), ושגיאת המבחן הצפויה.', ['בדרגה 1: האם הבעיה היא bias או variance?', 'בדרגה 9: האם העקומה הממוצעת קרובה לאמת? אז למה המודל גרוע?', 'הגדילו n. איזה רכיב קטן, ואיזה כמעט לא זז?']);
  let deg = 3, n = 25; const f1 = fig(220), f2 = fig(200), info = el('div');
  const truth = x => Math.sin(2.2 * x) + .5 * x, grid = Array.from({ length: 41 }, (_, i) => -1.5 + 3 * i / 40), feats = (x, d) => Array.from({ length: d }, (_, j) => (x / 1.5) ** (j + 1));
  let stats = [], curves = [];
  const compute = () => {
    S.setSeed(777 + n); const R = 150, D = 10, sets = Array.from({ length: R }, () => Array.from({ length: n }, () => { const x = -1.5 + 3 * S.rand(); return [x, truth(x) + .45 * S.randn()]; })); S.setSeed(Date.now() % 1e6);
    stats = []; curves = [];
    for (let d = 1; d <= D; d++) {
      const preds = sets.map(P => { const b = lsqB(P.map(p => feats(p[0], d)), P.map(p => p[1]), 1e-6); return grid.map(x => b[0] + feats(x, d).reduce((s, v, j) => s + v * b[j + 1], 0)); });
      const mean = grid.map((_, g) => S.mean(preds.map(p => p[g]))), bias2 = S.mean(grid.map((x, g) => (mean[g] - truth(x)) ** 2)), vr = S.mean(grid.map((_, g) => S.variance(preds.map(p => p[g]))));
      stats.push([d, bias2, vr, bias2 + vr + .45 ** 2]); curves.push({ preds: preds.slice(0, 30), mean });
    } draw();
  };
  const sd = slider({ label: 'דרגת פולינום', min: 1, max: 10, step: 1, value: deg, show: v => v, on: v => { deg = v; draw(); } });
  const sn = slider({ label: 'n בכל מערך נתונים', min: 12, max: 100, step: 1, value: n, show: v => v, on: v => { n = v; clearTimeout(sn.t); sn.t = setTimeout(compute, 150); } });
  function draw() {
    const c = curves[deg - 1]; if (!c) return;
    f1.draw((W, H) => { const A = axes(W, H, { x: [-1.5, 1.5], y: [-3, 3], xl: 'x', yl: 'y', yf: v => F(v, 0) }); const path = arr => grid.map((x, g) => (g ? 'L' : 'M') + A.sx(x).toFixed(1) + ',' + A.sy(Math.max(-3.2, Math.min(3.2, arr[g]))).toFixed(1)).join('');
      return A.g + c.preds.map(p => `<path class="cv ghost" d="${path(p)}" style="opacity:.35;stroke:var(--sea3)"/>`).join('') + `<path class="cv h0" d="${A.curve(truth)}" style="stroke-width:2.5"/><path class="cv h1" d="${path(c.mean)}" style="stroke-width:3"/>`; });
    const lg = v => Math.log10(Math.max(1e-4, v)), all = stats.flatMap(s => [s[1], s[2], s[3]]), ylo = Math.floor(lg(Math.min(...all))), yhi = Math.min(2, Math.ceil(lg(Math.max(...all))));
    f2.draw((W, H) => { const A = axes(W, H, { x: [1, 10], y: [ylo, yhi], xl: 'דרגה', yl: 'סקאלה לוגריתמית', xt: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], xf: v => F(v, 0), yf: v => F(10 ** v, v < 0 ? 3 : 0) }); const line = (j, cl) => `<path class="cv ${cl}" d="${stats.map((s, i) => (i ? 'L' : 'M') + A.sx(s[0]) + ',' + A.sy(Math.min(yhi, lg(s[j])))).join('')}"/>`; return A.g + line(1, 'amb') + line(2, 'p1') + line(3, 'h1') + vline(A, deg, 'crit', H); });
    const s = stats[deg - 1];
    info.innerHTML = readout([['bias²', F(s[1], 4), 'amb'], ['variance', F(s[2], 4)], ['שגיאת מבחן צפויה', F(s[3], 3), 'acc'], ['הדרגה הטובה ביותר', stats.reduce((a, b) => b[3] < a[3] ? b : a)[0]]]) + `<div class="legend"><span><i style="background:var(--br)"></i>bias²</span><span><i style="background:var(--sea3)"></i>variance</span><span><i style="background:var(--mg)"></i>שגיאת מבחן צפויה = bias² + variance + רעש</span></div>`;
  }
  body.append(controls(sd, sn), f1.node, f2.node, info); compute(); return card;
} };

/* ---------- U11: selection stability ---------- */
LABS.lassostab = { u: 11, t: 'יציבות הבחירה של LASSO: 100 מדגמים', make() {
  const { card, body } = labCard('באיזו תדירות כל מנבא נבחר', '8 מנבאים: X1, X2, X3 באמת קשורים ל־Y; X4 מתואם מאוד עם X1 אבל לא תורם בעצמו; השאר רעש. מריצים LASSO על 100 מדגמים ובודקים בכמה מהם כל מקדם יצא שונה מ־0.', ['עם λ קטן: כמה מנבאי רעש "נבחרים" לפעמים?', 'מה קורה ל־X1 ול־X4? האם LASSO בוחר ביניהם בעקביות?', 'עברו ל־Elastic Net. מה משתנה בזוג X1/X4?']);
  let ll = -2.3, n = 80, alpha = 1, freq = []; const f = fig(230), info = el('div');
  const run = () => { const lam = Math.exp(ll), cnt = Array(8).fill(0);
    for (let s = 0; s < 100; s++) {
      const Xr = [], yr = []; for (let i = 0; i < n; i++) { const z = Array.from({ length: 8 }, () => S.randn()); z[3] = .9 * z[0] + Math.sqrt(1 - .81) * z[3]; Xr.push(z); yr.push(z[0] - .7 * z[1] + .5 * z[2] + 1.2 * S.randn()); }
      const mu = Array.from({ length: 8 }, (_, j) => S.mean(Xr.map(r => r[j]))), sdv = Array.from({ length: 8 }, (_, j) => S.sd(Xr.map(r => r[j]))), X = Xr.map(r => r.map((v, j) => (v - mu[j]) / sdv[j])), ym = S.mean(yr), y = yr.map(v => v - ym);
      S.enet(X, y, lam, alpha, 150).forEach((b, j) => { if (Math.abs(b) > 1e-6) cnt[j]++; });
    } freq = cnt; draw(); };
  const sl = slider({ label: 'log λ', min: -5, max: 0, step: .1, value: ll, on: v => { ll = v; run(); } });
  const sn = slider({ label: 'n', min: 30, max: 300, step: 10, value: n, show: v => v, on: v => { n = v; run(); } });
  const sg = seg([['1', 'LASSO'], ['0.5', 'Elastic Net (α = .5)']], '1', k => { alpha = +k; run(); });
  function draw() {
    f.draw((W, H) => { const A = axes(W, H, { x: [.4, 8.6], y: [0, 100], xl: 'מנבא', yl: 'נבחר ב־% מהמדגמים', xt: [1, 2, 3, 4, 5, 6, 7, 8], xf: v => 'X' + v, yf: v => v + '%' }); const bw = (A.sx(2) - A.sx(1)) * .6;
      return A.g + freq.map((c, j) => `<rect class="bar ${j < 3 ? 'smp' : j === 3 ? 'hl' : 'pop'}" x="${A.sx(j + 1) - bw / 2}" y="${A.sy(c)}" width="${bw}" height="${A.sy(0) - A.sy(c)}"/>` + txt(A.sx(j + 1), A.sy(c) - 5, c + '%', 'tk')).join(''); });
    info.innerHTML = `<div class="legend"><span><i style="background:var(--sea3)"></i>מנבאים אמיתיים</span><span><i style="background:var(--mg)"></i>X4: מתואם עם X1, בלי תרומה משלו</span><span><i style="background:var(--sea)"></i>רעש</span></div>` + readout([['λ', F(Math.exp(ll), 3)], ['מנבאי רעש שנבחרו בממוצע (מתוך 4)', F(freq.slice(4).reduce((a, b) => a + b, 0) / 100, 2)]]);
  }
  body.append(controls(sl, sn, sg), f.node, info); run(); return card;
} };

/* ---------- U12: sampling distribution of the odds ratio ---------- */
LABS.logitsim = { u: 12, t: 'כמה יציב יחס הסיכויים? 300 מדגמים', make() {
  const { card, body } = labCard('התפלגות הדגימה של OR', 'הסיכוי לעבור מבחן תלוי בשעות לימוד (0–10), עם OR אמיתי לכל שעה. בכל מדגם מאמדים רגרסיה לוגיסטית. כל עמודה: log(OR) שנאמד במדגם אחד.', ['עם n = 30: האם ההתפלגות סימטרית סביב האמת? לאיזה כיוון היא נמתחת?', 'כמה מדגמים מגיעים ל"הפרדה מלאה", שבה האומד בורח לאינסוף?', 'כמה n צריך כדי שהאומדים יתרכזו סביב האמת?']);
  let OR = 1.8, n = 40, res = []; const f = fig(220), info = el('div');
  const run = () => { res = []; const b1 = Math.log(OR), b0 = -5 * b1; for (let s = 0; s < 300; s++) { const X = [], y = []; for (let i = 0; i < n; i++) { const h = 10 * S.rand(); X.push([h]); y.push(S.rand() < S.logistic(b0 + b1 * h) ? 1 : 0); } const ones = y.reduce((a, b) => a + b, 0); if (ones === 0 || ones === n) { res.push(null); continue; } const b = S.logit(X, y, 40); res.push(isFinite(b[1]) ? b[1] : null); } draw(); };
  const so = slider({ label: 'OR אמיתי לכל שעת לימוד', min: 1, max: 4, step: .1, value: OR, lazy: 90, on: v => { OR = v; run(); } });
  const sn = slider({ label: 'n', min: 15, max: 500, step: 5, value: n, show: v => v, lazy: 90, on: v => { n = v; run(); } });
  function draw() {
    const tb = Math.log(OR), ok = res.filter(v => v != null && Math.abs(v) < 6), sep = res.length - ok.length, lo = -1, hi = Math.max(2.2, tb * 3), h = hist(ok.map(v => Math.min(hi - 1e-9, Math.max(lo, v))), lo, hi, 50), mx = Math.max(1, ...h.c);
    f.draw((W, H) => { const A = axes(W, H, { x: [lo, hi], y: [0, mx * 1.1], noY: true, xl: 'log(OR) שנאמד (b₁)' }); return A.g + histBars(A, h, c => c, 'bar smp') + vline(A, tb, 'mu', H) + (ok.length ? vline(A, S.mean(ok), 'mk', H) : '') + vline(A, 0, 'gl2', H); });
    const sorted = ok.slice().sort((a, b) => a - b);
    info.innerHTML = readout([['OR אמיתי', F(OR, 2)], ['OR חציוני שנאמד', ok.length ? F(Math.exp(sorted[Math.floor(sorted.length / 2)]), 2) : '—', 'acc'], [`ממוצע b₁ (האמת: ${F(tb, 3)})`, ok.length ? F(S.mean(ok), 3) : '—'], ['הפרדה מלאה / לא התכנס', sep + ' / 300', sep ? 'bad' : ''], ['OR < 1 (כיוון הפוך)', ok.length ? Math.round(ok.filter(v => v < 0).length / ok.length * 100) + '%' : '—']]) + `<p class="small muted">בקו השחור: האמת. בוורוד: הממוצע של האומדים. במדגמים קטנים, MLE של רגרסיה לוגיסטית נוטה להגזים בגודל האפקט.</p>`;
  }
  body.append(controls(so, sn, btn('עוד 300 מדגמים', run, 'btn sm')), f.node, info); run(); return card;
} };

/* attach to units (after existing labs) */
['unbias', 'powersim', 'bfsim', 'misssim', 'slopesim', 'centersim', 'bvsim', 'lassostab', 'logitsim'].forEach(k => { const u = UNITS.find(x => x.id === LABS[k].u); if (u && !u.labs.includes(k)) u.labs.push(k); });
Object.assign(LIFE.l, {
  unbias: 'מודדים את אותו חפץ אלף פעם במשקל: משקל "חסר הטיה" לא צודק בכל שקילה, אבל הממוצע של השקילות פוגע בדיוק.',
  powersim: 'אם אלף מעבדות מריצות את אותו ניסוי, איזה חלק מהן "יגלה" את האפקט? זו העוצמה.',
  bfsim: 'אותו בלש, אלף זירות פשע: באיזו תדירות הראיות מצביעות על החשוד הנכון, ובאיזו תדירות הן מטעות?',
  misssim: 'סקר בעיתון שבו רק המרוצים עונים: גם אלף סקרים כאלה ייתנו בממוצע תמונה ורודה מדי. הטיה לא נעלמת עם חזרות.',
  slopesim: 'חוק האצבע של הגלידה, לפי קיץ אחר בכל פעם: כמה הוא היה משתנה?',
  centersim: 'לשאול "מה הקפה עושה למי שישן 0 שעות?" זה לנחש על אדם שלא קיים. לכן התשובה קופצת.',
  bvsim: 'מאה סטודנטים, כל אחד שינן מבחן דוגמה אחר: הממוצע שלהם אולי נכון, אבל כל אחד לחוד טועה בגדול.',
  lassostab: 'אם הרכב הקבוצה משתנה מכל משחק למשחק, אל תסמכו על אף הרכב בודד.',
  logitsim: 'עם 30 סטודנטים, "כל שעת לימוד מכפילה את הסיכוי פי 5" יכול לצאת סתם במזל.',
});
