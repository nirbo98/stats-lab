/* ===================== LABS (units 1–6) ===================== */
const LABS = {};
function labCard(title, desc, tasks) {
  const card = el('div', { class: 'card lab' });
  card.innerHTML = `<h3>${title}</h3><p class="muted small">${desc}</p>`;
  const body = el('div', { class: 'labb' }); card.appendChild(body);
  if (tasks && tasks.length) { const t = el('details', { class: 'tasks' }, `<summary>משימות חיזוי: נחשו לפני שמזיזים</summary><ol>${tasks.map(x => `<li>${fmt(x)}</li>`).join('')}</ol>`); card.appendChild(t); }
  return { card, body };
}
const POPS = {
  normal: { n: 'נורמלית', r: () => 50 + 10 * S.randn(), mu: 50, sd: 10, lo: 10, hi: 90 },
  skew: { n: 'מוטה ימינה (זמני תגובה)', r: () => 30 + 12 * S.rexp(), mu: 42, sd: 12, lo: 25, hi: 110 },
  unif: { n: 'אחידה', r: () => 20 + 60 * S.rand(), mu: 50, sd: 60 / Math.sqrt(12), lo: 15, hi: 85 },
  bimod: { n: 'דו־שיאית', r: () => (S.rand() < .5 ? 35 : 65) + 6 * S.randn(), mu: 50, sd: Math.sqrt(36 + 225), lo: 10, hi: 90 },
};

/* ---------- U1: sampling distribution & CLT ---------- */
LABS.clt = { u: 1, t: 'התפלגות הדגימה ומשפט הגבול המרכזי', make() {
  const { card, body } = labCard('התפלגות הדגימה של הממוצע', 'בחרו אוכלוסייה וגודל מדגם, ודגמו שוב ושוב. כל נקודה בהיסטוגרמה התחתונה היא ממוצע של מדגם אחד.', ['באוכלוסייה מוטה עם ⟦n = 2⟧, האם התפלגות הממוצעים תהיה סימטרית?', 'מה יקרה לרוחב התפלגות הממוצעים כשמגדילים את n פי 4?', 'האם הצורה של האוכלוסייה משפיעה על התוחלת של הממוצעים?']);
  let pop = 'skew', n = 5, means = [], last = [];
  const f1 = fig(150), f2 = fig(230), info = el('div');
  const sn = slider({ label: 'גודל מדגם n', min: 1, max: 100, step: 1, value: n, show: v => v, on: v => { n = v; means = []; last = []; draw(); } });
  const sg = seg(Object.entries(POPS).map(([k, p]) => [k, p.n]), pop, k => { pop = k; means = []; last = []; draw(); });
  const draw1 = k => { for (let i = 0; i < k; i++) { last = Array.from({ length: n }, POPS[pop].r); means.push(S.mean(last)); } draw(); };
  const ctl = controls(sg, sn, el('div', { class: 'row' }));
  ctl.lastChild.append(btn('מדגם אחד', () => draw1(1), 'btn sm'), btn('+100', () => draw1(100)), btn('+2,000', () => draw1(2000)), btn('איפוס', () => { means = []; last = []; draw(); }));
  function draw() {
    const P = POPS[pop], se = P.sd / Math.sqrt(n);
    const popS = Array.from({ length: 4000 }, P.r);
    f1.draw((W, H) => { const h = hist(popS, P.lo, P.hi, 50), mx = Math.max(...h.c); const A = axes(W, H, { x: [P.lo, P.hi], y: [0, mx * 1.1], noY: true, noGrid: true, m: { b: 30, l: 16 } }); return A.g + histBars(A, h, c => c, 'bar pop') + last.map(v => `<circle class="dot" cx="${A.sx(v)}" cy="${H - 38}" r="4"/>`).join('') + (last.length ? `<line class="mk" x1="${A.sx(S.mean(last))}" x2="${A.sx(S.mean(last))}" y1="${A.m.t}" y2="${H - A.m.b}"/>` : '') + txt(W - 10, 18, 'האוכלוסייה', 'lb', 'end'); });
    f2.draw((W, H) => {
      const lo = P.lo, hi = P.hi, bins = 70, h = hist(means, lo, hi, bins), dens = c => c / (means.length * h.w);
      const peak = S.dnorm(0, 0, se); const A = axes(W, H, { x: [lo, hi], y: [0, peak * 1.25], noY: true, xl: 'ממוצע המדגם' });
      return A.g + (means.length ? histBars(A, h, dens, 'bar smp') : '') + `<path class="cv h0" d="${A.curve(x => S.dnorm(x, P.mu, se), lo, hi, 300)}"/>` + txt(W - 10, 18, `נורמלית תאורטית: SE = σ/√n = ${F(se)}`, 'lb', 'end');
    });
    info.innerHTML = readout([['מדגמים', means.length.toLocaleString()], ['ממוצע הממוצעים', means.length ? F(S.mean(means)) : '—'], ['SD של הממוצעים', means.length > 1 ? F(S.sd(means)) : '—'], ['σ/√n', F(se), 'acc']]);
  }
  body.append(ctl, f1.node, f2.node, info); draw1(1); return card;
} };

/* ---------- U1: CI coverage ---------- */
LABS.ci = { u: 1, t: 'כיסוי של רווחי סמך', make() {
  const { card, body } = labCard('מה בדיוק אומר "רווח סמך של 95%"', 'כל קו הוא רווח סמך ממדגם אחר מאותה אוכלוסייה (μ = 100, σ = 15). קווים אדומים מפספסים את μ.', ['אם תורידו את רמת הביטחון ל־80%, כמה מתוך 100 רווחים צפויים לפספס?', 'מה קורה לאורך הרווחים כשמגדילים n? ולשיעור הכיסוי?', 'האם לרווח מסוים יש "95% סיכוי" להכיל את μ אחרי שחושב?']);
  let n = 20, conf = .95, cis = [];
  const f = fig(340), info = el('div');
  const gen = () => { cis = Array.from({ length: 100 }, () => { const x = Array.from({ length: n }, () => 100 + 15 * S.randn()); const m = S.mean(x), s = S.sd(x), q = S.qt(1 - (1 - conf) / 2, n - 1), e = q * s / Math.sqrt(n); return [m - e, m + e, m]; }); draw(); };
  const s1 = slider({ label: 'n', min: 3, max: 200, step: 1, value: n, show: v => v, on: v => { n = v; gen(); } });
  const s2 = slider({ label: 'רמת ביטחון', min: .5, max: .99, step: .01, value: conf, show: v => Math.round(v * 100) + '%', on: v => { conf = v; gen(); } });
  function draw() {
    const miss = cis.filter(c => c[0] > 100 || c[1] < 100).length;
    f.draw((W, H) => { const A = axes(W, H, { x: [70, 130], y: [0, 101], noY: true, noGrid: true, xl: 'μ = 100' }); let s = A.g; cis.forEach((c, i) => { const bad = c[0] > 100 || c[1] < 100, y = A.sy(i + 1); s += `<line class="${bad ? 'cim' : 'cih'}" x1="${A.sx(Math.max(70, c[0]))}" x2="${A.sx(Math.min(130, c[1]))}" y1="${y}" y2="${y}"/><circle cx="${A.sx(c[2])}" cy="${y}" r="1.6" class="dot"/>`; }); return s + `<line class="mu" x1="${A.sx(100)}" x2="${A.sx(100)}" y1="${A.m.t}" y2="${H - A.m.b}"/>`; });
    info.innerHTML = readout([['מכילים את μ', (100 - miss) + ' / 100', 'ok'], ['מפספסים', miss, 'bad'], ['צפוי לפספס', Math.round((1 - conf) * 100)], ['ערך t קריטי', F(S.qt(1 - (1 - conf) / 2, n - 1), 3)]]);
  }
  body.append(controls(s1, s2, el('div', { class: 'row' }, '')), f.node, info);
  $('.row', body).appendChild(btn('100 מדגמים חדשים', gen, 'btn sm')); gen(); return card;
} };

/* ---------- U2: NHST, errors & power ---------- */
LABS.nhst = { u: 2, t: 'α, β ועוצמה', make() {
  const { card, body } = labCard('שתי התפלגויות דגימה: תחת H0 ותחת H1', 'הציר הוא סטטיסטי z של ההפרש. השטח הכתום הוא α, השטח המקווקו הוא β, והשטח הוורוד הוא העוצמה.', ['מה קורה לעוצמה כשמורידים α מ־.05 ל־.01?', 'מצאו n שנותן עוצמה של 80% עבור d = 0.5 בשתי קבוצות.', 'מה קורה לעוצמה במבחן חד־צדדי כשהאפקט בכיוון ההפוך?']);
  let d = .5, n = 30, a = .05, tails = 2;
  const f = fig(300), info = el('div');
  const sd = slider({ label: 'גודל אפקט d', min: -1, max: 1.5, step: .05, value: d, on: v => { d = v; draw(); } });
  const sn = slider({ label: 'n בכל קבוצה', min: 5, max: 300, step: 1, value: n, show: v => v, on: v => { n = v; draw(); } });
  const sa = slider({ label: 'α', min: .001, max: .2, step: .001, value: a, show: v => F(v, 3), on: v => { a = v; draw(); } });
  const tg = seg([['2', 'דו־צדדי'], ['1', 'חד־צדדי (H1: μ1 > μ2)']], '2', k => { tails = +k; draw(); });
  function draw() {
    const delta = d * Math.sqrt(n / 2); // noncentrality in z
    const zc = tails === 2 ? S.qnorm(1 - a / 2) : S.qnorm(1 - a);
    const power = tails === 2 ? (1 - S.pnorm(zc - delta)) + S.pnorm(-zc - delta) : 1 - S.pnorm(zc - delta);
    const lo = Math.min(-4, delta - 4), hi = Math.max(4, delta + 4);
    f.draw((W, H) => {
      const A = axes(W, H, { x: [lo, hi], y: [0, .46], noY: true, xl: 'סטטיסטי המבחן (z)' }); let s = A.g;
      const f0 = x => S.dnorm(x), f1 = x => S.dnorm(x, delta);
      s += `<path class="ar pw" d="${A.area(f1, zc, hi)}"/>` + (tails === 2 ? `<path class="ar pw" d="${A.area(f1, lo, -zc)}"/>` : '');
      s += `<path class="ar beta" d="${A.area(f1, tails === 2 ? -zc : lo, zc)}"/>`;
      s += `<path class="ar alpha" d="${A.area(f0, zc, hi)}"/>` + (tails === 2 ? `<path class="ar alpha" d="${A.area(f0, lo, -zc)}"/>` : '');
      s += `<path class="cv h0" d="${A.curve(f0, lo, hi)}"/><path class="cv h1" d="${A.curve(f1, lo, hi)}"/>`;
      s += `<line class="crit" x1="${A.sx(zc)}" x2="${A.sx(zc)}" y1="${A.m.t}" y2="${H - A.m.b}"/>` + (tails === 2 ? `<line class="crit" x1="${A.sx(-zc)}" x2="${A.sx(-zc)}" y1="${A.m.t}" y2="${H - A.m.b}"/>` : '');
      s += txt(A.sx(0), A.sy(.42), 'H0', 'lb h0t') + txt(A.sx(delta), A.sy(.42) + (Math.abs(delta) < .6 ? 14 : 0), 'H1', 'lb h1t');
      return s;
    });
    info.innerHTML = readout([['ערך קריטי', '±'.slice(0, tails === 2 ? 1 : 0) + F(zc, 3)], ['α (טעות סוג I)', F(a, 3), 'amb'], ['β (טעות סוג II)', F(1 - power, 3)], ['עוצמה 1−β', F(power, 3), 'acc'], ['δ = d·√(n/2)', F(delta)]]);
  }
  body.append(controls(sd, sn, sa, tg), f.node, info); draw(); return card;
} };

/* ---------- U2: dance of the p-values ---------- */
LABS.pdance = { u: 2, t: 'הריקוד של ערכי p', make() {
  const { card, body } = labCard('איך מתפלגים ערכי p', '2,000 ניסויים מדומים (מבחן t לשני מדגמים). כש־H0 נכונה (d = 0) ערכי p מתפלגים אחיד. כשיש אפקט הם נערמים ליד 0, ככל שהעוצמה גבוהה יותר.', ['ב־d = 0, איזה אחוז מהניסויים ייצא מובהק? למה?', 'האם p = .04 בניסוי אחד הוא ראיה חזקה לאפקט כשהעוצמה נמוכה?']);
  let d = 0, n = 20; const f = fig(260), info = el('div');
  const sd = slider({ label: 'אפקט אמיתי d', min: 0, max: 1.2, step: .05, value: d, on: v => { d = v; run(); } });
  const sn = slider({ label: 'n בכל קבוצה', min: 5, max: 150, step: 1, value: n, show: v => v, on: v => { n = v; run(); } });
  let ps = [];
  function run() {
    ps = []; for (let k = 0; k < 2000; k++) { let a = 0, b = 0, aa = 0, bb = 0; for (let i = 0; i < n; i++) { const x = S.randn(), y = S.randn() + d; a += x; aa += x * x; b += y; bb += y * y; } const ma = a / n, mb = b / n, va = (aa - n * ma * ma) / (n - 1), vb = (bb - n * mb * mb) / (n - 1); const t = (mb - ma) / Math.sqrt((va + vb) / n); ps.push(2 * (1 - S.pt(Math.abs(t), 2 * n - 2))); }
    const h = hist(ps, 0, 1, 20), mx = Math.max(...h.c);
    f.draw((W, H) => { const A = axes(W, H, { x: [0, 1], y: [0, mx * 1.1], xl: 'p', yl: 'ניסויים', yf: v => F(v, 0) }); return A.g + histBars(A, h, c => c, 'bar smp', x0 => x0 < .05) + `<line class="crit" x1="${A.sx(.05)}" x2="${A.sx(.05)}" y1="${A.m.t}" y2="${H - A.m.b}"/>`; });
    const sig = ps.filter(p => p < .05).length / ps.length;
    info.innerHTML = readout([[d === 0 ? 'שיעור מובהקים = טעות סוג I' : 'שיעור מובהקים = העוצמה', F(sig * 100, 1) + '%', 'acc'], ['p חציוני', F(S.median(ps), 3)]]);
  }
  body.append(controls(sd, sn, btn('הרצה חוזרת', run, 'btn sm')), f.node, info); run(); return card;
} };

/* ---------- U3: bootstrap ---------- */
LABS.boot = { u: 3, t: 'Bootstrap: רווח סמך מהמדגם עצמו', make() {
  const { card, body } = labCard('Bootstrap לחציון', 'המדגם המקורי משמש קירוב לאוכלוסייה. דוגמים ממנו עם החזרה, באותו גודל, ומחשבים את הסטטיסטי מחדש. אפשר להקליד נתונים משלכם.', ['למה דוגמים עם החזרה? מה היה קורה בלי החזרה?', 'האם רווח ה־bootstrap של החציון סימטרי סביב החציון המקורי? למה?']);
  let data = [312, 287, 455, 390, 268, 702, 341, 299, 515, 330, 276, 410, 1020, 362, 295, 448, 308, 381], stat = 'median', boots = [], lastRe = [];
  const inp = el('textarea', { class: 'in', rows: 2, dir: 'ltr', 'aria-label': 'נתונים' }, data.join(', '));
  inp.onchange = () => { const v = inp.value.split(/[\s,;]+/).map(Number).filter(x => isFinite(x)); if (v.length >= 3) { data = v; boots = []; lastRe = []; draw(); } };
  const sg = seg([['median', 'חציון'], ['mean', 'ממוצע'], ['sd', 'סטיית תקן']], stat, k => { stat = k; boots = []; draw(); });
  const fS = { median: S.median, mean: S.mean, sd: S.sd };
  const f1 = fig(110), f2 = fig(240), info = el('div');
  const go = k => { for (let i = 0; i < k; i++) { lastRe = data.map(() => data[Math.floor(S.rand() * data.length)]); boots.push(fS[stat](lastRe)); } draw(); };
  function draw() {
    const lo = Math.min(...data), hi = Math.max(...data), pad = (hi - lo) * .05, obs = fS[stat](data);
    const cnt = {}; lastRe.forEach(v => cnt[v] = (cnt[v] || 0) + 1);
    f1.draw((W, H) => { const A = axes(W, H, { x: [lo - pad, hi + pad], y: [0, 1], noY: true, noGrid: true, m: { b: 26, l: 16 } }); return A.g + data.map(v => `<circle class="${cnt[v] ? 'dot on' : 'dot off'}" cx="${A.sx(v)}" cy="${H / 2 - 6}" r="${4 + 2.5 * (cnt[v] || 0)}"><title>${v}${cnt[v] ? ' ×' + cnt[v] : ''}</title></circle>`).join('') + txt(W - 8, 14, lastRe.length ? 'גודל העיגול = כמה פעמים נבחר' : 'המדגם המקורי', 'lb', 'end'); });
    const b = boots.length ? [S.quantile(boots, .025), S.quantile(boots, .975)] : null;
    f2.draw((W, H) => { if (!boots.length) return txt(W / 2, H / 2, 'לחצו על "1,000 דגימות"', 'lb'); const bl = Math.min(...boots), bh = Math.max(...boots), p = (bh - bl) * .1 + 1e-6; const h = hist(boots, bl - p, bh + p, 40), mx = Math.max(...h.c); const A = axes(W, H, { x: [bl - p, bh + p], y: [0, mx * 1.12], noY: true, xl: 'הסטטיסטי במדגמי bootstrap' }); return A.g + histBars(A, h, c => c, 'bar smp', (x0, x1) => x1 < b[0] || x0 > b[1]) + `<line class="mu" x1="${A.sx(obs)}" x2="${A.sx(obs)}" y1="${A.m.t}" y2="${H - A.m.b}"/><line class="crit" x1="${A.sx(b[0])}" x2="${A.sx(b[0])}" y1="${A.m.t}" y2="${H - A.m.b}"/><line class="crit" x1="${A.sx(b[1])}" x2="${A.sx(b[1])}" y1="${A.m.t}" y2="${H - A.m.b}"/>`; });
    info.innerHTML = readout([['במדגם', F(obs)], ['מדגמי bootstrap', boots.length.toLocaleString()], ['SE (bootstrap)', boots.length > 1 ? F(S.sd(boots)) : '—', 'acc'], ['רווח אחוזונים 95%', b ? `[${F(b[0])}, ${F(b[1])}]` : '—', 'acc']]);
  }
  const r = el('div', { class: 'row' }); r.append(btn('דגימה אחת', () => go(1), 'btn sm'), btn('1,000 דגימות', () => go(1000)), btn('איפוס', () => { boots = []; lastRe = []; draw(); }));
  body.append(el('label', { class: 'small muted' }, 'נתונים (זמני תגובה במ"ש):'), inp, controls(sg, r), f1.node, f2.node, info); draw(); return card;
} };

/* ---------- U3: permutation ---------- */
LABS.perm = { u: 3, t: 'מבחן פרמוטציה', make() {
  const { card, body } = labCard('מבחן פרמוטציה להפרש ממוצעים', 'אם למניפולציה אין השפעה, התוויות "ניסוי" ו"ביקורת" שרירותיות. מערבבים אותן שוב ושוב (בלי החזרה, שומרים על גדלי הקבוצות) ובונים התפלגות אפס אמפירית.', ['מה ההבדל בשאלה שעליה עונים bootstrap ופרמוטציה?', 'למה p מחושב עם |הפרש| כשההשערה דו־צדדית?']);
  let A0 = [12, 15, 9, 14, 18, 11, 16, 13], B0 = [17, 21, 14, 19, 23, 16, 20, 18], perms = [], lastLab = null;
  const obsDiff = () => S.mean(B0) - S.mean(A0);
  const f1 = fig(120), f2 = fig(240), info = el('div');
  const shift = slider({ label: 'הזזה של קבוצת הניסוי', min: -6, max: 6, step: .5, value: 0, on: v => { B0 = [17, 21, 14, 19, 23, 16, 20, 18].map(x => x + v); perms = []; lastLab = null; draw(); } });
  const go = k => { const all = [...A0, ...B0]; for (let i = 0; i < k; i++) { const sh = S.shuffle(all.map((v, j) => j)); const a = sh.slice(0, A0.length).map(j => all[j]), b = sh.slice(A0.length).map(j => all[j]); lastLab = sh; perms.push(S.mean(b) - S.mean(a)); } draw(); };
  function draw() {
    const all = [...A0, ...B0], d0 = obsDiff();
    f1.draw((W, H) => { const lo = Math.min(...all) - 2, hi = Math.max(...all) + 2; const A = axes(W, H, { x: [lo, hi], y: [0, 2], noY: true, noGrid: true, m: { b: 26, l: 60 } }); let s = A.g;
      const grpOf = j => lastLab ? (lastLab.indexOf(j) < A0.length ? 0 : 1) : (j < A0.length ? 0 : 1);
      all.forEach((v, j) => { const g = grpOf(j); s += `<circle class="dot ${g ? 'gB' : 'gA'}" cx="${A.sx(v) + (j % 3 - 1) * 2}" cy="${A.sy(g ? 1.45 : .55)}" r="6"/>`; });
      return s + txt(52, A.sy(1.45) + 4, 'ניסוי', 'lb', 'end') + txt(52, A.sy(.55) + 4, 'ביקורת', 'lb', 'end'); });
    const ext = perms.filter(x => Math.abs(x) >= Math.abs(d0) - 1e-9).length;
    f2.draw((W, H) => { if (!perms.length) return txt(W / 2, H / 2, 'לחצו על "1,000 ערבובים"', 'lb'); const m = Math.max(Math.abs(d0), ...perms.map(Math.abs)) * 1.1; const h = hist(perms, -m, m, 41), mx = Math.max(...h.c); const A = axes(W, H, { x: [-m, m], y: [0, mx * 1.12], noY: true, xl: 'הפרש ממוצעים אחרי ערבוב' }); return A.g + histBars(A, h, c => c, 'bar smp', (x0, x1) => x0 >= Math.abs(d0) - h.w / 2 || x1 <= -Math.abs(d0) + h.w / 2) + `<line class="mu" x1="${A.sx(d0)}" x2="${A.sx(d0)}" y1="${A.m.t}" y2="${H - A.m.b}"/><line class="mu dash" x1="${A.sx(-d0)}" x2="${A.sx(-d0)}" y1="${A.m.t}" y2="${H - A.m.b}"/>`; });
    info.innerHTML = readout([['הפרש שנצפה', F(d0)], ['ערבובים', perms.length.toLocaleString()], ['קיצוניים לפחות כמוהו', ext], ['p (דו־צדדי)', perms.length ? F((ext + 1) / (perms.length + 1), 4) : '—', 'acc']]);
  }
  const r = el('div', { class: 'row' }); r.append(btn('ערבוב אחד', () => go(1), 'btn sm'), btn('1,000 ערבובים', () => go(1000)), btn('איפוס', () => { perms = []; lastLab = null; draw(); }));
  body.append(controls(shift, r), f1.node, f2.node, info); draw(); return card;
} };

/* ---------- U4: Bayes rule with natural frequencies ---------- */
LABS.bayesRule = { u: 4, t: 'משפט בייס בשכיחויות טבעיות', make() {
  const { card, body } = labCard('מבחן סינון: מה הסיכוי שחיובי הוא באמת חולה?', '1,000 אנשים. כל ריבוע הוא אדם. ⟦P(חולה | חיובי) = P(חיובי | חולה)·P(חולה) / P(חיובי)⟧.', ['עם שיעור בסיס של 1%, מה בערך P(חולה | חיובי) לפני שמזיזים?', 'מה משפיע יותר: להעלות רגישות ל־99% או להעלות סגוליות ל־99%?']);
  let base = .02, sens = .9, spec = .95; const f = fig(260), info = el('div');
  const s1 = slider({ label: 'שיעור בסיס P(חולה)', min: .001, max: .5, step: .001, value: base, show: v => F(v * 100, 1) + '%', on: v => { base = v; draw(); } });
  const s2 = slider({ label: 'רגישות P(+|חולה)', min: .5, max: 1, step: .01, value: sens, show: v => Math.round(v * 100) + '%', on: v => { sens = v; draw(); } });
  const s3 = slider({ label: 'סגוליות P(−|בריא)', min: .5, max: 1, step: .005, value: spec, show: v => F(v * 100, 1) + '%', on: v => { spec = v; draw(); } });
  function draw() {
    const N = 1000, sick = Math.round(N * base), tp = Math.round(sick * sens), fp = Math.round((N - sick) * (1 - spec));
    f.draw((W, H) => { const cols = 50, rows = 20, cw = Math.min((W - 10) / cols, (H - 30) / rows), ox = (W - cw * cols) / 2; let s = '';
      for (let i = 0; i < N; i++) { const r = Math.floor(i / cols), c = i % cols; const cls = i < tp ? 'tp' : i < sick ? 'fn' : i < sick + fp ? 'fp' : 'tn'; s += `<rect class="ic ${cls}" x="${ox + c * cw + .5}" y="${r * cw + .5}" width="${cw - 1}" height="${cw - 1}"/>`; }
      return s + `<g class="lg2" transform="translate(8,${rows * cw + 18})"><rect class="ic tp" width="10" height="10" y="-9"/>${txt(14, 0, `חולים, חיובי (${tp})`, 'lb', 'start')}<rect class="ic fp" width="10" height="10" y="-9" x="${Math.min(200, W / 2)}"/>${txt(Math.min(200, W / 2) + 14, 0, `בריאים, חיובי (${fp})`, 'lb', 'start')}</g>`; });
    const post = tp / (tp + fp || 1), exact = sens * base / (sens * base + (1 - spec) * (1 - base));
    info.innerHTML = readout([['חיוביים', tp + fp], ['מהם חולים', tp], ['P(חולה | +)', F(exact * 100, 1) + '%', 'acc'], ['יחס סבירות LR+', F(sens / (1 - spec), 1)]]) + `<p class="small muted">${fmt(`⟦${F(sens, 2)}×${F(base, 3)} / (${F(sens, 2)}×${F(base, 3)} + ${F(1 - spec, 3)}×${F(1 - base, 3)}) = ${F(exact, 3)}⟧`)}</p>`;
  }
  body.append(controls(s1, s2, s3), f.node, info); draw(); return card;
} };

/* ---------- U4: Beta-binomial updating ---------- */
LABS.betaBin = { u: 4, t: 'עדכון בייסיאני: Prior, Likelihood, Posterior', make() {
  const { card, body } = labCard('עדכון אמונה על שיעור (θ)', 'Prior מסוג Beta(a, b), נתונים של k הצלחות מתוך n. ה־Posterior הוא Beta(a + k, b + n − k): הנתונים מתווספים ל־Prior.', ['עם Prior חזק (a = b = 50) ו־10 תצפיות, לאן יהיה ה־Posterior קרוב יותר?', 'מה יקרה ל־Posterior כש־n גדל מאוד, לא משנה מה ה־Prior?']);
  let a = 2, b = 2, k = 7, n = 10; const f = fig(280), info = el('div');
  const sa = slider({ label: 'a (הצלחות "מדומות" ב־Prior)', min: .5, max: 50, step: .5, value: a, show: v => F(v, 1), on: v => { a = v; draw(); } });
  const sb = slider({ label: 'b (כישלונות "מדומים")', min: .5, max: 50, step: .5, value: b, show: v => F(v, 1), on: v => { b = v; draw(); } });
  const sn = slider({ label: 'n תצפיות', min: 0, max: 200, step: 1, value: n, show: v => v, on: v => { n = v; if (k > n) { k = n; sk.set(k); } draw(); } });
  const sk = slider({ label: 'k הצלחות', min: 0, max: 200, step: 1, value: k, show: v => v, on: v => { k = Math.min(v, n); draw(); } });
  function draw() {
    const A2 = a + k, B2 = b + n - k, pm = A2 / (A2 + B2), lo = S.qbeta(.025, A2, B2), hi = S.qbeta(.975, A2, B2);
    const lik = x => n ? Math.exp(k * Math.log(x) + (n - k) * Math.log(1 - x) - (S.lgamma(k + 1) + S.lgamma(n - k + 1) - S.lgamma(n + 2))) : 1; // normalized likelihood (as Beta(k+1,n-k+1))
    let mx = 0; for (let i = 1; i < 200; i++) { const x = i / 200; mx = Math.max(mx, S.dbeta(x, a, b), S.dbeta(x, A2, B2), lik(x)); }
    f.draw((W, H) => { const A = axes(W, H, { x: [0, 1], y: [0, Math.min(mx * 1.12, 40)], noY: true, xl: 'θ' }); return A.g + `<path class="ar post" d="${A.area(x => S.dbeta(x, A2, B2), lo, hi)}"/><path class="cv prior" d="${A.curve(x => S.dbeta(x, a, b), .001, .999)}"/><path class="cv lik" d="${A.curve(lik, .001, .999)}"/><path class="cv postc" d="${A.curve(x => S.dbeta(x, A2, B2), .001, .999)}"/>` + `<g class="leg">${txt(W - 10, 18, 'Prior', 'lb pri', 'end')}${txt(W - 10, 36, 'Likelihood', 'lb lik', 'end')}${txt(W - 10, 54, 'Posterior', 'lb pos', 'end')}</g>`; });
    info.innerHTML = readout([['Posterior', `Beta(${F(A2, 1)}, ${F(B2, 1)})`], ['ממוצע Prior', F(a / (a + b), 3)], ['k/n', n ? F(k / n, 3) : '—'], ['ממוצע Posterior', F(pm, 3), 'acc'], ['רווח אמינות 95%', `[${F(lo, 3)}, ${F(hi, 3)}]`, 'acc']]);
  }
  body.append(controls(sa, sb, sn, sk), f.node, info); draw(); return card;
} };

/* ---------- U4: Bayes factor for t ---------- */
LABS.bf = { u: 4, t: 'Bayes Factor למבחן t', make() {
  const { card, body } = labCard('Bayes Factor מול p', 'Bayes Factor של JZS (ברירת המחדל ב־JASP וב־BayesFactor): Prior קושי על גודל האפקט δ ברוחב r. ⟦BF₁₀ = P(נתונים | H1) / P(נתונים | H0)⟧.', ['קבעו t = 2.1. מה קורה ל־p ול־BF כש־n עולה מ־20 ל־2,000?', 'הגדילו את r. מה קורה ל־BF₁₀ כשהאפקט שנצפה קטן?', 'מצאו מצב שבו p > .05 אבל BF₀₁ > 3. מה אפשר לומר שם ש־p לא מאפשר?']);
  let t = 2.1, n = 30, r = Math.SQRT1_2, des = 'one'; const f = fig(250), info = el('div');
  const st = slider({ label: 'ערך t שנצפה', min: 0, max: 6, step: .05, value: t, on: v => { t = v; draw(); } });
  const sn = slider({ label: 'n (בכל קבוצה במערך בלתי תלוי)', min: 5, max: 2000, step: 1, value: n, show: v => v, on: v => { n = v; draw(); } });
  const sr = slider({ label: 'רוחב Prior r', min: .1, max: 1.5, step: .01, value: r, show: v => F(v, 3), on: v => { r = v; draw(); } });
  const sg = seg([['one', 'מדגם אחד / מזווג'], ['two', 'שני מדגמים בלתי תלויים']], des, k => { des = k; draw(); });
  function draw() {
    const N = des === 'one' ? n : n / 2, df = des === 'one' ? n - 1 : 2 * n - 2;
    const bf = S.bf10t(t, N, df, r), p = 2 * (1 - S.pt(t, df));
    // BF as function of t for fixed n
    f.draw((W, H) => { const A = axes(W, H, { x: [0, 6], y: [-3, 5], xl: 't', yl: 'log₁₀ BF₁₀', yf: v => v === 0 ? '1' : '10' + (v < 0 ? '⁻' : '') + '⁰¹²³⁴⁵'[Math.abs(v)] }); let s = A.g;
      [[Math.log10(3), 'BF = 3'], [-Math.log10(3), '1/3']].forEach(([y, l]) => { s += `<line class="gl2" x1="${A.m.l}" x2="${W - A.m.r}" y1="${A.sy(y)}" y2="${A.sy(y)}"/>` + txt(W - A.m.r - 4, A.sy(y) - 4, l, 'tk', 'end'); });
      s += `<path class="cv h1" d="${A.curve(x => Math.log10(S.bf10t(x, N, df, r)), 0, 6, 90)}"/>`;
      s += `<line class="crit" x1="${A.sx(S.qt(.975, df))}" x2="${A.sx(S.qt(.975, df))}" y1="${A.m.t}" y2="${H - A.m.b}"/>` + txt(A.sx(S.qt(.975, df)) + 4, A.m.t + 12, 'p = .05', 'tk', 'start');
      s += `<circle class="dot big" cx="${A.sx(t)}" cy="${A.sy(Math.max(-3, Math.min(5, Math.log10(bf))))}" r="6"/>`; return s; });
    info.innerHTML = readout([['p (דו־צדדי)', S.fmtP(p), p < .05 ? 'acc' : ''], ['BF₁₀', S.fmtBF(bf), 'acc'], ['BF₀₁', S.fmtBF(1 / bf)], ['פרשנות', S.bfLabel(bf)]]) + `<p class="small muted">ב־R: ⟦ttestBF(x, mu = 0, rscale = ${F(r, 3)})⟧ מחבילת BayesFactor. ב־JASP: Bayesian T-Test, Prior width.</p>`;
    info.innerHTML = fmt(info.innerHTML);
  }
  body.append(controls(st, sn, sr, sg), f.node, info); draw(); return card;
} };

/* ---------- U4: sequential BF ---------- */
LABS.seqbf = { u: 4, t: 'Bayes Factor רציף', make() {
  const { card, body } = labCard('ניטור ראיות לאורך איסוף הנתונים', 'מוסיפים נבדק אחר נבדק ומחשבים BF₁₀ אחרי כל אחד. קווי 1/10 ו־10 הם כללי עצירה אפשריים, שנקבעו מראש.', ['כשאין אפקט (d = 0), לאן נודד BF? האם הוא נשאר סביב 1?', 'השוו לסימולציית העצירה האופציונלית של p במשבר השחזור: למה כאן זה פחות בעייתי?']);
  let d = .3, maxN = 200; const f = fig(260), info = el('div');
  const sd = slider({ label: 'אפקט אמיתי d', min: 0, max: 1, step: .05, value: d, on: v => { d = v; run(); } });
  let paths = [];
  function run(add) {
    if (!add) paths = [];
    const x = [], path = []; let sm = 0, ss = 0;
    for (let i = 1; i <= maxN; i++) { const v = d + S.randn(); x.push(v); sm += v; ss += v * v; if (i >= 5) { const m = sm / i, s = Math.sqrt((ss - i * m * m) / (i - 1)); path.push([i, Math.log10(S.bf10t(m / (s / Math.sqrt(i)), i, i - 1))]); } }
    paths.push(path); if (paths.length > 8) paths.shift(); draw();
  }
  function draw() {
    f.draw((W, H) => { const A = axes(W, H, { x: [5, maxN], y: [-2, 4], xl: 'n', yl: 'log₁₀ BF₁₀', yf: v => v === 0 ? '1' : v > 0 ? '10' + '⁰¹²³⁴'[v] : '10⁻' + '⁰¹²'[-v] }); let s = A.g;
      [[1, '10'], [-1, '1/10']].forEach(([y, l]) => { s += `<line class="crit" x1="${A.m.l}" x2="${W - A.m.r}" y1="${A.sy(y)}" y2="${A.sy(y)}"/>`; });
      paths.forEach((p, i) => { s += `<path class="cv ${i === paths.length - 1 ? 'h1' : 'ghost'}" d="${p.map(([n, b], j) => (j ? 'L' : 'M') + A.sx(n).toFixed(1) + ',' + A.sy(Math.max(-2, Math.min(4, b))).toFixed(1)).join('')}"/>`; });
      return s; });
    const last = paths[paths.length - 1], fin = last[last.length - 1][1], cross = last.find(([, b]) => Math.abs(b) >= 1);
    info.innerHTML = readout([['BF₁₀ בסוף', S.fmtBF(10 ** fin), 'acc'], ['חצה סף לראשונה ב־n =', cross ? cross[0] + (cross[1] > 0 ? ' (לטובת H1)' : ' (לטובת H0)') : 'לא חצה']]);
  }
  body.append(controls(sd, el('div', { class: 'row' })), f.node, info);
  $('.row', body).append(btn('נבדקים חדשים', () => run(), 'btn sm'), btn('הוסף מסלול', () => run(true))); run(); return card;
} };

/* ---------- U5: optional stopping ---------- */
LABS.optstop = { u: 5, t: 'עצירה אופציונלית', make() {
  const { card, body } = labCard('מציצים בנתונים עד שיוצא מובהק', 'H0 נכונה (אין אפקט). החוקר בודק p אחרי כל קבוצה של נבדקים ועוצר ברגע ש־p < .05. כל ניסוי מדומה מתחיל מ־10 נבדקים בקבוצה.', ['אם מציצים פעם אחת בלבד, מה שיעור החיוביים הכוזבים?', 'כמה הצצות צריך כדי ששיעור החיוביים הכוזבים יעבור 20%?']);
  let looks = 5, step = 10; const f = fig(230), info = el('div');
  const sl = slider({ label: 'מספר הצצות', min: 1, max: 30, step: 1, value: looks, show: v => v, lazy: 90, on: v => { looks = v; run(); } });
  const ss = slider({ label: 'נבדקים שמתווספים בכל הצצה (לקבוצה)', min: 2, max: 30, step: 1, value: step, show: v => v, lazy: 90, on: v => { step = v; run(); } });
  function run() {
    const R = 2000; let fp = 0; const when = Array(looks).fill(0);
    for (let k = 0; k < R; k++) { let sa = 0, sb = 0, qa = 0, qb = 0, n = 0;
      for (let l = 0; l < looks; l++) { const add = l === 0 ? 10 : step; for (let i = 0; i < add; i++) { const x = S.randn(), y = S.randn(); sa += x; qa += x * x; sb += y; qb += y * y; } n += add;
        const ma = sa / n, mb = sb / n, va = (qa - n * ma * ma) / (n - 1), vb = (qb - n * mb * mb) / (n - 1), t = (mb - ma) / Math.sqrt((va + vb) / n);
        if (2 * (1 - S.pt(Math.abs(t), 2 * n - 2)) < .05) { fp++; when[l]++; break; } } }
    const cum = []; when.reduce((s, v, i) => (cum[i] = s + v, s + v), 0);
    f.draw((W, H) => { const A = axes(W, H, { x: [1, Math.max(2, looks)], y: [0, Math.max(.3, cum[cum.length - 1] / R * 1.15)], xl: 'מספר הצצה', yl: 'חיוביים כוזבים (מצטבר)', yf: v => Math.round(v * 100) + '%', xf: v => F(v, 0) }); return A.g + `<line class="crit" x1="${A.m.l}" x2="${W - A.m.r}" y1="${A.sy(.05)}" y2="${A.sy(.05)}"/>` + `<path class="cv h1" d="${cum.map((c, i) => (i ? 'L' : 'M') + A.sx(i + 1) + ',' + A.sy(c / R)).join('')}"/>` + cum.map((c, i) => `<circle class="dot" cx="${A.sx(i + 1)}" cy="${A.sy(c / R)}" r="3"/>`).join(''); });
    info.innerHTML = readout([['α נומינלית', '5%'], ['α בפועל', F(fp / R * 100, 1) + '%', 'bad'], ['n מקסימלי לקבוצה', 10 + step * (looks - 1)]]);
  }
  body.append(controls(sl, ss), f.node, info); run(); return card;
} };

/* ---------- U5: winner's curse ---------- */
LABS.winner = { u: 5, t: 'קללת המנצח', make() {
  const { card, body } = labCard('האפקטים שמתפרסמים מנופחים', '1,000 מחקרים על אותו אפקט אמיתי. רק המובהקים (בצבע) "מתפרסמים". הקו הוא האפקט האמיתי.', ['בעוצמה נמוכה, מה ממוצע האפקט בין המחקרים המובהקים?', 'כמה n צריך כדי שההטיה כמעט תיעלם?']);
  let d = .3, n = 20; const f = fig(250), info = el('div');
  const sd = slider({ label: 'אפקט אמיתי d', min: 0, max: 1, step: .05, value: d, on: v => { d = v; run(); } });
  const sn = slider({ label: 'n בכל קבוצה', min: 5, max: 300, step: 1, value: n, show: v => v, on: v => { n = v; run(); } });
  function run() {
    const se = Math.sqrt(2 / n), est = Array.from({ length: 1000 }, () => d + se * S.randn()), crit = 1.96 * se;
    const sig = est.filter(x => x > crit), lo = Math.min(-1, d - 4 * se), hi = Math.max(1.6, d + 4 * se);
    const h = hist(est, lo, hi, 50), mx = Math.max(...h.c);
    f.draw((W, H) => { const A = axes(W, H, { x: [lo, hi], y: [0, mx * 1.12], noY: true, xl: 'גודל האפקט שנמדד (d)' }); return A.g + histBars(A, h, c => c, 'bar pop', x0 => x0 >= crit) + `<line class="mu" x1="${A.sx(d)}" x2="${A.sx(d)}" y1="${A.m.t}" y2="${H - A.m.b}"/>` + (sig.length ? `<line class="mu dash" x1="${A.sx(S.mean(sig))}" x2="${A.sx(S.mean(sig))}" y1="${A.m.t}" y2="${H - A.m.b}"/>` + txt(A.sx(S.mean(sig)) + 5, A.m.t + 12, 'ממוצע המובהקים', 'tk', 'start') : ''); });
    const pw = 1 - S.pnorm(1.96 - d / se);
    info.innerHTML = readout([['עוצמה', F(pw * 100, 0) + '%'], ['מחקרים מובהקים', sig.length], ['ממוצע d במובהקים', sig.length ? F(S.mean(sig)) : '—', 'bad'], ['ניפוח', sig.length && d > 0 ? '×' + F(S.mean(sig) / d, 2) : '—']]);
  }
  body.append(controls(sd, sn), f.node, info); run(); return card;
} };

/* ---------- U5: p-hacking garden ---------- */
LABS.phack = { u: 5, t: 'גן השבילים המתפצלים', make() {
  const { card, body } = labCard('דרגות חופש של החוקר', 'H0 נכונה בכל המקרים. סמנו אילו "גמישויות" החוקר מרשה לעצמו, ובדקו כמה פעמים מתקבל לפחות תוצאה מובהקת אחת (על פי Simmons et al., 2011).', ['איזו גמישות לבדה מעלה הכי הרבה את שיעור החיוביים הכוזבים?', 'מה הפתרון המוסדי לבעיה הזו?']);
  const opts = [['dv', 'שני משתנים תלויים (r = .5), מדווחים את המובהק'], ['more', 'מוסיפים 10 נבדקים אם לא יצא מובהק'], ['cov', 'מנסים גם עם ובלי משתנה בקרה'], ['drop', 'מנסים גם בלי אחד משלושה תנאים']];
  const on = { dv: true, more: true, cov: false, drop: false }; const info = el('div');
  const box = el('div', { class: 'chk' }); opts.forEach(([k, t]) => { const l = el('label', {}, `<input type="checkbox" ${on[k] ? 'checked' : ''}> ${t}`); $('input', l).onchange = e => { on[k] = e.target.checked; run(); }; box.appendChild(l); });
  function tt(a, b) { const na = a.length, nb = b.length, ma = S.mean(a), mb = S.mean(b), v = ((na - 1) * S.variance(a) + (nb - 1) * S.variance(b)) / (na + nb - 2), t = (mb - ma) / Math.sqrt(v * (1 / na + 1 / nb)); return 2 * (1 - S.pt(Math.abs(t), na + nb - 2)); }
  function run() {
    const R = 1500; let hit = 0;
    for (let k = 0; k < R; k++) {
      const mk = n => Array.from({ length: n }, () => { const z = S.randn(), e = S.randn(), c = S.randn(); return [z, .5 * z + Math.sqrt(.75) * e, c]; });
      let g = [mk(20), mk(20), mk(20)];
      const tests = gg => { const ps = []; const pairs = on.drop ? [[0, 1], [0, 2]] : [[0, 1]]; const dvs = on.dv ? [0, 1, 'avg'] : [0];
        pairs.forEach(([i, j]) => dvs.forEach(dv => { const val = r => dv === 'avg' ? (r[0] + r[1]) / 2 : r[dv]; let a = gg[i].map(val), b = gg[j].map(val); ps.push(tt(a, b)); if (on.cov) { const res = (arr, grp) => arr.map((v, q) => v - .3 * grp[q][2]); ps.push(tt(res(a, gg[i]), res(b, gg[j]))); } })); return ps; };
      let ps = tests(g);
      if (!ps.some(p => p < .05) && on.more) { g = g.map(x => x.concat(mk(10))); ps = tests(g); }
      if (ps.some(p => p < .05)) hit++;
    }
    const v = hit / R;
    info.innerHTML = `<div class="meter"><div style="width:${Math.min(100, v * 100 * 2)}%"></div></div>` + readout([['α נומינלית', '5%'], ['שיעור "תגליות"', F(v * 100, 1) + '%', 'bad']]);
  }
  body.append(box, info); run(); return card;
} };

/* ---------- U6: multiple comparisons ---------- */
LABS.multi = { u: 6, t: 'השוואות מרובות: Bonferroni, Holm, FDR', make() {
  const { card, body } = labCard('תיקון להשוואות מרובות', 'מחוללים m מבחנים: חלקם עם אפקט אמיתי. משווים ללא תיקון, Bonferroni, Holm ו־Benjamini–Hochberg (FDR).', ['איזו שיטה מגלה הכי הרבה אפקטים אמיתיים? ובאיזה מחיר?', 'למה Holm תמיד מגלה לפחות את מה ש־Bonferroni מגלה?']);
  let m = 20, k = 5, pw = 3; const info = el('div'), tbl = el('div', { class: 'scroll' }), f = fig(200);
  const sm = slider({ label: 'מספר מבחנים m', min: 2, max: 60, step: 1, value: m, show: v => v, on: v => { m = v; if (k > m) k = m; run(); } });
  const sk = slider({ label: 'מהם עם אפקט אמיתי', min: 0, max: 60, step: 1, value: k, show: v => v, on: v => { k = Math.min(v, m); run(); } });
  const sp = slider({ label: 'חוזק האפקט (z ממוצע)', min: 1, max: 5, step: .1, value: pw, on: v => { pw = v; run(); } });
  function run() {
    const tests = Array.from({ length: m }, (_, i) => { const real = i < k, z = (real ? pw : 0) + S.randn(); return { real, p: 2 * (1 - S.pnorm(Math.abs(z))) }; }).sort((a, b) => a.p - b.p);
    const a = .05, holmStop = tests.findIndex((t, i) => t.p > a / (m - i)), bhMax = tests.reduce((mx, t, i) => t.p <= (i + 1) / m * a ? i : mx, -1);
    tests.forEach((t, i) => { t.none = t.p < a; t.bon = t.p < a / m; t.holm = holmStop === -1 || i < holmStop; t.bh = i <= bhMax; });
    const cnt = key => [tests.filter(t => t[key] && t.real).length, tests.filter(t => t[key] && !t.real).length];
    const rows = [['ללא תיקון', 'none'], ['Bonferroni', 'bon'], ['Holm', 'holm'], ['BH (FDR)', 'bh']];
    tbl.innerHTML = `<table class="t"><tr><th>שיטה</th><th>גילויים אמיתיים</th><th>חיוביים כוזבים</th></tr>${rows.map(([n, key]) => { const [tp, fp] = cnt(key); return `<tr><td>${n}</td><td class="num">${tp} / ${k}</td><td class="num ${fp ? 'bad' : ''}">${fp}</td></tr>`; }).join('')}</table>`;
    f.draw((W, H) => { const A = axes(W, H, { x: [.5, m + .5], y: [0, Math.min(1, Math.max(.2, tests[Math.min(m - 1, Math.max(k, 5))].p * 1.3))], xl: 'דירוג p (מהקטן לגדול)', yl: 'p', xf: v => F(v, 0), yf: v => F(v, 2) }); let s = A.g;
      s += `<path class="cv amb" d="M${A.sx(.5)},${A.sy(a)}L${A.sx(m + .5)},${A.sy(a)}"/><path class="cv h0" d="${tests.map((_, i) => (i ? 'L' : 'M') + A.sx(i + 1) + ',' + A.sy(a / (m - i))).join('')}"/><path class="cv h1" d="M${A.sx(.5)},${A.sy(a * .5 / m)}L${A.sx(m + .5)},${A.sy(a * (m + .5) / m)}"/>`;
      tests.forEach((t, i) => { s += `<circle class="dot ${t.real ? 'gB' : 'gA'}" cx="${A.sx(i + 1)}" cy="${A.sy(Math.min(t.p, 1))}" r="4"/>`; });
      return s + txt(W - A.m.r, A.m.t + 10, 'α · BH · Holm', 'tk', 'end'); });
    info.innerHTML = readout([['FWER ללא תיקון (אם כל H0 נכונות)', F((1 - .95 ** m) * 100, 1) + '%', 'bad'], ['סף Bonferroni', F(a / m, 4)]]);
  }
  body.append(controls(sm, sk, sp, btn('הגרלה חדשה', run, 'btn sm')), f.node, tbl, info); run(); return card;
} };

/* ---------- U6: precision & sample size ---------- */
LABS.precision = { u: 6, t: 'דיוק: רוחב רווח הסמך לגודל אפקט', make() {
  const { card, body } = labCard('כמה נבדקים צריך כדי לדעת משהו', 'רוחב רווח סמך 95% ל־d בשתי קבוצות. מחקר "מובהק" עם רווח מ־0.05 עד 1.2 כמעט לא מלמד על גודל האפקט.', ['כמה n בקבוצה צריך כדי שחצי־רוחב הרווח יהיה 0.2?', 'עוצמה מול דיוק: מה ההבדל בשאלה שכל אחד מהם עונה עליה?']);
  let d = .4, n = 50; const f = fig(220), info = el('div');
  const sd = slider({ label: 'd שנצפה', min: 0, max: 1.2, step: .05, value: d, on: v => { d = v; draw(); } });
  const sn = slider({ label: 'n בכל קבוצה', min: 5, max: 500, step: 1, value: n, show: v => v, on: v => { n = v; draw(); } });
  const se = (dd, nn) => Math.sqrt(2 / nn + dd * dd / (4 * nn));
  function draw() {
    f.draw((W, H) => { const A = axes(W, H, { x: [5, 500], y: [-.6, 1.8], xl: 'n בכל קבוצה', yl: 'd ורווח הסמך', xf: v => F(v, 0) }); let s = A.g + `<line class="gl2" x1="${A.m.l}" x2="${W - A.m.r}" y1="${A.sy(0)}" y2="${A.sy(0)}"/>`;
      s += `<path class="ar post" d="M${A.sx(5)},${A.sy(d + 1.96 * se(d, 5))}${Array.from({ length: 100 }, (_, i) => { const nn = 5 + i * 4.95; return `L${A.sx(nn)},${A.sy(d + 1.96 * se(d, nn))}`; }).join('')}${Array.from({ length: 100 }, (_, i) => { const nn = 500 - i * 4.95; return `L${A.sx(nn)},${A.sy(d - 1.96 * se(d, nn))}`; }).join('')}Z"/>`;
      s += `<line class="cih" x1="${A.sx(n)}" x2="${A.sx(n)}" y1="${A.sy(d - 1.96 * se(d, n))}" y2="${A.sy(d + 1.96 * se(d, n))}" style="stroke-width:4"/><circle class="dot big" cx="${A.sx(n)}" cy="${A.sy(d)}" r="6"/>`; return s; });
    const hw = 1.96 * se(d, n);
    info.innerHTML = readout([['רווח סמך ל־d', `[${F(d - hw)}, ${F(d + hw)}]`, 'acc'], ['חצי־רוחב', F(hw)], ['n לחצי־רוחב 0.2', Math.ceil((1.96 / .2) ** 2 * (2 + d * d / 4))]]);
  }
  body.append(controls(sd, sn), f.node, info); draw(); return card;
} };
