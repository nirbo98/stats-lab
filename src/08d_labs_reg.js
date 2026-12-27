/* ===================== LABS FOR LESSONS 9–11, built from the lecture decks =====================
   Numbers shown on the slides are reproduced: data sets are constructed so that their sample
   correlations and SDs are exactly the ones behind the slide tables. */

/* ---------- helpers ---------- */
const dF = (x, a, b) => x <= 0 ? 0 : Math.exp(S.lgamma((a + b) / 2) - S.lgamma(a / 2) - S.lgamma(b / 2) + a / 2 * Math.log(a / b) + (a / 2 - 1) * Math.log(x) - (a + b) / 2 * Math.log(1 + a * x / b));
const qF = (p, a, b) => { let lo = 0, hi = 2000; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (S.pf(m, a, b) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
const reseed = () => S.setSeed(Date.now() % 1e6);
// n×k columns with mean 0, SD 1 and EXACTLY the correlation matrix R; `first` optionally fixes column 1 up to scale
function exactCols(n, R, seed, first) {
  const k = R.length, Z = [], nrm = Math.sqrt(n - 1); S.setSeed(seed);
  for (let j = 0; j < k; j++) {
    let c = j === 0 && first ? first.slice() : Array.from({ length: n }, () => S.randn());
    const m = S.mean(c); c = c.map(v => v - m);
    Z.forEach(z => { const d = S.sum(c.map((v, i) => v * z[i])) / (n - 1); c = c.map((v, i) => v - d * z[i]); });
    const s = Math.sqrt(S.sum(c.map(v => v * v))) / nrm; Z.push(c.map(v => v / s));
  }
  reseed();
  const L = R.map(() => Array(k).fill(0));
  for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) { let s = R[i][j]; for (let q = 0; q < j; q++) s -= L[i][q] * L[j][q]; L[i][j] = i === j ? Math.sqrt(Math.max(1e-9, s)) : s / L[j][j]; }
  return L.map(row => Array.from({ length: n }, (_, i) => row.reduce((s, l, j) => s + l * Z[j][i], 0)));
}
const line1 = (x, y) => { const mx = S.mean(x), my = S.mean(y); let a = 0, b = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; } return [my - a / b * mx, a / b]; };
const dotsXY = (A, x, y, o = {}) => x.map((v, i) => `<circle class="dot ${o.cls || ''}" cx="${A.sx(v).toFixed(1)}" cy="${A.sy(y[i]).toFixed(1)}" r="${o.r || 3.4}" opacity="${typeof o.op === 'function' ? o.op(i) : o.op || .7}"${o.fill ? ` style="fill:${o.fill(i)}"` : ''}/>`).join('');
const seg2 = (A, x0, y0, x1, y1, cls, style = '') => `<line class="${cls}" x1="${A.sx(x0).toFixed(1)}" y1="${A.sy(y0).toFixed(1)}" x2="${A.sx(x1).toFixed(1)}" y2="${A.sy(y1).toFixed(1)}" style="${style}"/>`;
const sgn = (v, d = 2) => (v < 0 ? '− ' : '+ ') + F(Math.abs(v), d);
const coefTbl = rows => tbl(['', 'b', 'SE', 'β', 't', 'p'], rows.map(r => [r[0], F(r[1], 3), F(r[2], 3), r[3] == null ? '' : F(r[3], 3), F(r[4], 2), S.fmtP(r[5])]));
const lgnd = items => `<div class="legend">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`;
const rowOf = (...b) => { const r = el('div', { class: 'row' }); r.append(...b); return r; };
const COL3 = ['var(--sea3)', 'var(--br)', 'var(--ok)'];

/* rotating 3-D surface: o = {x:[a,b], z:[a,b], y:[a,b], fn(x,z), az, pts:[[x,z,y]], mark:{z} , xl, zl, yl} */
function surf3(W, H, o) {
  const [x0, x1] = o.x, [z0, z1] = o.z, [y0, y1] = o.y, el = .46, ca = Math.cos(o.az), sa = Math.sin(o.az), sc = Math.min((W - 70) / 2.44, (H - 74) / 2.4), cx = W / 2, cy = (H - 14) / 2;
  const P = (x, y, z) => { const u = (x - x0) / (x1 - x0) * 2 - 1, w = (z - z0) / (z1 - z0) * 2 - 1, v = ((y - y0) / (y1 - y0) * 2 - 1) * .72; const a = u * ca - w * sa, d = u * sa + w * ca; return [cx + sc * a * .86, cy - sc * v * Math.cos(el) + sc * d * .86 * Math.sin(el), d]; };
  const pt = p => p[0].toFixed(1) + ',' + p[1].toFixed(1), ln = (a, b, c, st = '') => `<line class="${c}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" style="${st}"/>`;
  const tk = (a, b) => [0, .25, .5, .75, 1].map(f => a + (b - a) * f);
  let s = `<polygon class="floor" points="${[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => pt(P(x, y0, z))).join(' ')}"/>`;
  tk(x0, x1).forEach(x => { s += ln(P(x, y0, z0), P(x, y0, z1), 'gl'); }); tk(z0, z1).forEach(z => { s += ln(P(x0, y0, z), P(x1, y0, z), 'gl'); });
  // ticks on the two edges nearest the viewer
  const zf = P(x0, y0, z0)[2] + P(x1, y0, z0)[2] > P(x0, y0, z1)[2] + P(x1, y0, z1)[2] ? z0 : z1, xf = P(x0, y0, z0)[2] + P(x0, y0, z1)[2] > P(x1, y0, z0)[2] + P(x1, y0, z1)[2] ? x0 : x1;
  tk(x0, x1).forEach(x => { const p = P(x, y0, zf); s += `<text class="tk" x="${p[0].toFixed(1)}" y="${(p[1] + 16).toFixed(1)}" text-anchor="middle">${F(x, 1)}</text>`; });
  tk(z0, z1).forEach(z => { const p = P(xf, y0, z); s += `<text class="tk" x="${p[0].toFixed(1)}" y="${(p[1] + 16).toFixed(1)}" text-anchor="middle">${F(z, 1)}</text>`; });
  const mx = P((x0 + x1) / 2, y0, zf), mz = P(xf, y0, (z0 + z1) / 2);
  s += txt(mx[0], mx[1] + 34, o.xl, 'al') + txt(mz[0], mz[1] + 34, o.zl, 'al');
  const cor = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x, z, P(x, y0, z)[0]]).sort((a, b) => a[2] - b[2])[0];
  s += ln(P(cor[0], y0, cor[1]), P(cor[0], y1, cor[1]), 'ax'); tk(y0, y1).forEach(y => { const p = P(cor[0], y, cor[1]); s += `<text class="tk" x="${(p[0] - 6).toFixed(1)}" y="${(p[1] + 4).toFixed(1)}" text-anchor="end">${F(y, 0)}</text>`; });
  const top = P(cor[0], y1, cor[1]); s += txt(top[0], top[1] - 10, o.yl, 'al');
  const K = 12, q = []; for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { const X = [x0 + (x1 - x0) * i / K, x0 + (x1 - x0) * (i + 1) / K], Z = [z0 + (z1 - z0) * j / K, z0 + (z1 - z0) * (j + 1) / K]; const c = [[X[0], Z[0]], [X[1], Z[0]], [X[1], Z[1]], [X[0], Z[1]]].map(([x, z]) => P(x, o.fn(x, z), z)); q.push([S.mean(c.map(p => p[2])), c]); }
  s += q.sort((a, b) => a[0] - b[0]).map(([, c]) => `<polygon class="mesh" points="${c.map(pt).join(' ')}"/>`).join('');
  (o.pts || []).forEach(([x, z, y, big]) => { const p = P(x, y, z); if (big) s += ln(p, P(x, o.fn(x, z), z), 'res', 'stroke-width:2.5'); s += `<circle class="dot ${big ? 'big' : ''}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${big ? 6 : 2.4}" opacity="${big ? 1 : .45}"/>`; });
  if (o.mark != null) s += ln(P(x0, o.fn(x0, o.mark), o.mark), P(x1, o.fn(x1, o.mark), o.mark), 'mk', 'stroke-width:5;stroke-linecap:round');
  return s;
}
/* horizontal drag on the figure rotates it, in step with its slider */
function spin(f, sl, on) {
  let x = null; f.svg.style.touchAction = 'pan-y'; f.svg.style.cursor = 'grab';
  f.svg.addEventListener('pointerdown', e => { x = e.clientX; f.svg.setPointerCapture(e.pointerId); });
  f.svg.addEventListener('pointermove', e => { if (x == null) return; const v = Math.max(-180, Math.min(180, sl.get() + (e.clientX - x) * .5)); x = e.clientX; sl.set(v); on(v); });
  const up = () => { x = null; }; f.svg.addEventListener('pointerup', up); f.svg.addEventListener('pointercancel', up);
}

/* ============================ LESSON 9 ============================ */
LABS.plane = { u: 9, t: 'מישור הרגרסיה: שני מנבאים', make() {
  const { card, body } = labCard('שני מנבאים = מישור, לא קו', 'לפי שקפים 2–3. גררו את הגרף לצדדים כדי לסובב אותו. הנקודה הוורודה היא נבדק אחד; הקו החום הוא המרחק שלו מהמישור.', ['מה קורה למישור כש־b₂ = 0?', 'הזיזו את הנבדק על x₁ ו־x₂ בלי לשנות את השארית. מה זז ומה לא?']);
  let b0 = 4, b1 = 1, b2 = .6, x1 = 6, x2 = 4, e = 5, az = 35, pop = false; const f = fig(360), info = el('div');
  const mk = (label, min, max, step, value, set) => slider({ label, min, max, step, value, on: v => { set(v); draw(); } });
  const sa = mk('סיבוב', -180, 180, 1, az, v => { az = v; });
  function draw() {
    const yh = b0 + b1 * x1 + b2 * x2, y = yh + e, L = pop ? ['β₀', 'β₁', 'β₂', 'μ(y|x₁,x₂)', 'ε'] : ['b₀', 'b₁', 'b₂', 'ŷ', 'e'];
    f.draw((W, H) => surf3(W, H, { x: [0, 10], z: [0, 10], y: [-10, 35], fn: (a, b) => b0 + b1 * a + b2 * b, az: az * Math.PI / 180, pts: [[x1, x2, y, 1]], xl: 'x₁', zl: 'x₂', yl: 'y' }));
    info.innerHTML = readout([[`${L[3]}: הגובה של המישור`, F(yh), 'acc'], ['y: הנבדק עצמו', F(y)], [`${L[4]} = y − ${pop ? 'μ' : 'ŷ'}`, F(e), 'amb']]) + fmt(`<p class="small">⟦${L[3]} = ${L[0]} + ${L[1]}x₁ + ${L[2]}x₂ = ${F(b0)} ${sgn(b1)}·${F(x1)} ${sgn(b2)}·${F(x2)} = ${F(yh)}⟧</p><p class="small muted">${pop ? 'באוכלוסייה: המישור הוא הממוצע האמיתי של y לכל צירוף של x₁ ו־x₂, ו־ε היא שגיאה. את שניהם לא רואים.' : 'במדגם: המישור הוא האומדן שלנו (ŷ), ו־e היא שארית שאפשר לחשב.'}</p>`);
  }
  spin(f, sa, v => { az = v; draw(); });
  body.append(seg([['s', 'אומדים (מדגם)'], ['p', 'פרמטרים (אוכלוסייה)']], 's', k => { pop = k === 'p'; draw(); }), controls(sa, mk('שיפוע לפי x₁', -1.5, 2, .1, b1, v => { b1 = v; }), mk('שיפוע לפי x₂', -1.5, 2, .1, b2, v => { b2 = v; }), mk('x₁ של הנבדק', 0, 10, .5, x1, v => { x1 = v; }), mk('x₂ של הנבדק', 0, 10, .5, x2, v => { x2 = v; }), mk('שארית', -8, 8, .5, e, v => { e = v; })), f.node, info); draw(); return card;
} };

/* effort / duration / satisfaction data that reproduce the slide tables exactly (n = 100, five duration bands) */
const EMP = (() => { let c = null; return () => { if (c) return c;
  const band = Array.from({ length: 100 }, (_, i) => 2 + 2 * (i % 5)), [d, e, s] = exactCols(100, [[1, .9426, .9078], [.9426, 1, .7452], [.9078, .7452, 1]], 31, band), sd = S.sd(band);
  return c = { dur: d.map(v => Math.round(6 + v * sd)), eff: e.map(v => 61.13 + 16.9546 * v), sat: s.map(v => 67.813 + 13.56 * v) }; }; })();
LABS.empathy = { u: 9, t: 'אמפתיה, משך טיפול ושביעות רצון: המקדם שמתהפך', make() {
  const { card, body } = labCard('אותו מנבא: ‎+0.596 לבד, ‎−0.793 במודל המרובה', 'לפי שקפים 5–7. הנתונים נבנו כך שיתנו בדיוק את המקדמים שבטבלאות השקף. עברו בין ארבעת המבטים לפי הסדר.', ['לפני מבט 3: אם מחזיקים את משך הטיפול קבוע, האם יותר מאמץ אמפתי ילך עם יותר או פחות שביעות רצון?', 'במבט 4 מנקים מהמאמץ את מה שמשך הטיפול מנבא. איזה שיפוע תקבלו?']);
  const D = EMP(), clr = ['var(--sea3)', 'var(--br)', 'var(--ok)', 'var(--mg)', 'var(--ink)']; let view = '1', dur = 0;
  const f = fig(320), out = el('div'), sd = slider({ label: 'משך הטיפול שמחזיקים קבוע', min: 0, max: 10, step: 2, value: 0, show: v => v ? v + ' חודשים' : 'כולם', on: v => { dur = v; draw(); } });
  const m1 = S.ols(D.eff.map(v => [v]), D.sat), m2 = S.ols(D.dur.map(v => [v]), D.sat), m3 = S.ols(D.eff.map((v, i) => [v, D.dur[i]]), D.sat), me = line1(D.dur, D.eff), rs = D.eff.map((v, i) => v - me[0] - me[1] * D.dur[i]), m4 = S.ols(rs.map(v => [v]), D.sat);
  const sy = S.sd(D.sat), row = (n, m, j, x) => [n, m.b[j], m.se[j], x ? m.b[j] * S.sd(x) / sy : null, m.t[j], m.p[j]], jit = D.dur.map((v, i) => v + ((i * 7) % 11 - 5) * .06);
  function draw() {
    sd.node.style.display = view === '3' ? '' : 'none';
    f.draw((W, H) => {
      if (view === '1') { const A = axes(W, H, { x: [15, 105], y: [25, 105], xl: 'מאמץ אמפתי', yl: 'שביעות רצון' }); return A.g + dotsXY(A, D.eff, D.sat) + seg2(A, 20, m1.b[0] + 20 * m1.b[1], 100, m1.b[0] + 100 * m1.b[1], 'mk'); }
      if (view === '2') { const A = axes(W, H, { x: [1, 11], y: [25, 105], xl: 'משך הטיפול (חודשים)', yl: 'שביעות רצון' }); return A.g + dotsXY(A, jit, D.sat) + seg2(A, 1.5, m2.b[0] + 1.5 * m2.b[1], 10.5, m2.b[0] + 10.5 * m2.b[1], 'mk'); }
      if (view === '3') { const A = axes(W, H, { x: [15, 105], y: [25, 105], xl: 'מאמץ אמפתי', yl: 'שביעות רצון' }); let s = A.g + dotsXY(A, D.eff, D.sat, { fill: i => clr[D.dur[i] / 2 - 1], op: i => !dur || D.dur[i] === dur ? .9 : .1 }) + seg2(A, 20, m1.b[0] + 20 * m1.b[1], 100, m1.b[0] + 100 * m1.b[1], 'mu dash');
        [2, 4, 6, 8, 10].forEach((d, k) => { const xs = D.eff.filter((_, i) => D.dur[i] === d), a = Math.min(...xs), b = Math.max(...xs), y = x => m3.b[0] + m3.b[1] * x + m3.b[2] * d; s += seg2(A, a, y(a), b, y(b), 'cv', `stroke:${clr[k]};stroke-width:3;opacity:${!dur || dur === d ? 1 : .12}`); }); return s; }
      const A = axes(W, H, { x: [-20, 20], y: [25, 105], xl: 'שארית המאמץ (מאמץ פחות המאמץ שמשך הטיפול מנבא)', yl: 'שביעות רצון' }); return A.g + seg2(A, 0, 25, 0, 105, 'gl2') + dotsXY(A, rs, D.sat) + seg2(A, -17, m4.b[0] - 17 * m4.b[1], 17, m4.b[0] + 17 * m4.b[1], 'mk');
    });
    out.innerHTML = { 1: coefTbl([row('חותך', m1, 0), row('מאמץ אמפתי', m1, 1, D.eff)]) + '<p class="small">ברגרסיה פשוטה: מאמץ רב יותר הולך עם שביעות רצון <b>גבוהה</b> יותר.</p>',
      2: coefTbl([row('חותך', m2, 0), row('משך הטיפול', m2, 1, D.dur)]) + '<p class="small">גם משך הטיפול קשור חזק לשביעות רצון, והוא קשור מאוד גם למאמץ (r = .94).</p>',
      3: coefTbl([row('חותך', m3, 0), row('משך הטיפול', m3, 2, D.dur), row('מאמץ אמפתי', m3, 1, D.eff)]) + '<p class="small">בתוך כל משך טיפול הקו <b>יורד</b>: זה המקדם ‎−0.793 של המודל המרובה. הקו השחור המקווקו הוא הרגרסיה הפשוטה, שעולה רק כי מי שבטיפול ארוך יותר גבוה בשני המשתנים.</p>',
      4: coefTbl([row('חותך', m4, 0), row('שארית המאמץ', m4, 1, rs)]) + '<p class="small">השיפוע <b>זהה</b> למקדם של המאמץ במודל המרובה (‎−0.793). זו המשמעות של "בהחזקת משך הטיפול קבוע": משתמשים רק בחלק של המאמץ שמשך הטיפול לא מנבא. ה־SE שונה, כי כאן משך הטיפול לא מסביר חלק מ־Y.</p>' }[view];
  }
  body.append(controls(seg([['1', '1. מאמץ'], ['2', '2. משך'], ['3', '3. שניהם'], ['4', '4. שארית']], '1', k => { view = k; draw(); }), sd), f.node, out); draw(); return card;
} };

LABS.multicol = { u: 9, t: 'מולטיקולינאריות: 500 מדגמים', make() {
  const { card, body } = labCard('כשהמנבאים חופפים, המודל מעביר "קרדיט" ביניהם', 'הסימולציה של שקף 9: X1 = אמפתיה בדיווח המטפל, X2 = אמפתיה בדיווח המטופל, Y = שביעות רצון. לשניהם מקדם אמיתי 0.5. כל נקודה היא מדגם של N נבדקים.', ['לפני שמעלים את r(X1,X2) ל־‎.95: מה יקרה לענן הנקודות? ולממוצע שלו?', 'ומה יקרה ל־R² של המודל?']);
  let r = .5, N = 80, res = []; const f = fig(330), f2 = fig(200), info = el('div');
  const sr = slider({ label: 'r(X1, X2)', min: 0, max: .97, step: .01, value: r, lazy: 60, on: v => { r = v; run(); } }), sn = slider({ label: 'N בכל מדגם', min: 20, max: 300, step: 10, value: N, show: v => v, lazy: 60, on: v => { N = v; run(); } });
  const sdTheo = (q, n) => Math.sqrt((.5 + .5 * q) / ((n - 4) * (1 - q * q)));
  function run() {
    const c = Math.sqrt(1 - r * r), sg = Math.sqrt(.5 + .5 * r); res = [];
    for (let s = 0; s < 500; s++) { const X = [], y = []; for (let i = 0; i < N; i++) { const a = S.randn(), b = r * a + c * S.randn(); X.push([a, b]); y.push(.5 * a + .5 * b + sg * S.randn()); } const b = lsqB(X, y), m = S.mean(y); let e = 0, t = 0; y.forEach((v, i) => { e += (v - b[0] - b[1] * X[i][0] - b[2] * X[i][1]) ** 2; t += (v - m) ** 2; }); res.push([b[1], b[2], 1 - e / t]); }
    draw();
  }
  function draw() {
    const g = j => res.map(v => v[j]), vif = 1 / (1 - r * r), cl = v => Math.max(-1.2, Math.min(2.2, v));
    f.draw((W, H) => { const A = axes(W, H, { x: [-1.2, 2.2], y: [-1.2, 2.2], xl: 'b₁ במדגם', yl: 'b₂ במדגם' }); return A.g + seg2(A, 0, -1.2, 0, 2.2, 'gl2') + seg2(A, -1.2, 0, 2.2, 0, 'gl2') + dotsXY(A, g(0).map(cl), g(1).map(cl), { cls: 'gA', r: 3, op: .45 }) + seg2(A, .5, -1.2, .5, 2.2, 'mu dash') + seg2(A, -1.2, .5, 2.2, .5, 'mu dash'); });
    f2.draw((W, H) => { const A = axes(W, H, { x: [0, 1], y: [0, Math.max(.4, sdTheo(.97, N) * 1.05)], xl: 'r(X1, X2)', yl: 'SD של b₁' }); return A.g + `<path class="cv p1" d="${A.curve(q => sdTheo(q, N), 0, .97)}"/><circle class="dot big" cx="${A.sx(r)}" cy="${A.sy(S.sd(g(0)))}" r="6"/>`; });
    info.innerHTML = readout([['ממוצע b₁ (האמת: 0.5)', F(S.mean(g(0)), 2)], ['SD של b₁', F(S.sd(g(0)), 3), 'acc'], ['Tolerance = 1 − R²ⱼ', F(1 - r * r, 3)], ['VIF = 1/Tolerance', F(vif, 2), vif > 5 ? 'bad' : ''], ['SE מוכפל פי ‎√VIF', F(Math.sqrt(vif), 2)], ['R² ממוצע של המודל', F(S.mean(g(2)), 2), 'ok'], ['מדגמים עם b₁ שלילי', F(g(0).filter(v => v < 0).length / 5, 1) + '%']]) + '<p class="small muted">המקדמים לא מוטים (הממוצע נשאר 0.5) אבל לא יציבים, והם מתקזזים: כש־b₁ גבוה במקרה, b₂ נמוך. R² כמעט לא זז, ולכן הניבוי לא קורס. הקו למטה הוא הנוסחה, והנקודה היא הסימולציה.</p>';
  }
  const q = el('div', { class: 'row' }); [.1, .5, .8, .95].forEach(v => q.append(btn('r = ' + F(v, 2), () => { r = v; sr.set(v); run(); })));
  body.append(controls(sr, sn, q), f.node, f2.node, info); run(); return card;
} };

/* data for "participant 121": n = 120, one real predictor + 30 columns of pure noise. The default seed gives numbers close to the slide table */
const P121 = seed => { S.setSeed(seed); const X = [], y = []; for (let i = 0; i < 120; i++) { const r = Array.from({ length: 31 }, () => S.randn()); X.push(r); y.push(.78 * r[0] + .62 * S.randn()); } reseed(); return { X, y }; };
const fitR2 = ({ X, y }, p, cv) => { const n = y.length, m = S.mean(y), T = S.sum(y.map(v => (v - m) ** 2)), K = cv ? 10 : 1; let e = 0; for (let f = 0; f < K; f++) { const tr = [], te = []; for (let i = 0; i < n; i++) { if (!cv || i % 10 !== f) tr.push(i); if (!cv || i % 10 === f) te.push(i); } const b = lsqB(tr.map(i => X[i].slice(0, p)), tr.map(i => y[i])); te.forEach(i => { let h = b[0]; for (let j = 0; j < p; j++) h += b[j + 1] * X[i][j]; e += (y[i] - h) ** 2; }); } return 1 - e / T; };
LABS.cv121 = { u: 9, t: 'באיזה מודל תשתמשו לנבדק 121?', make() {
  const { card, body } = labCard('R², ‏R² מתוקנן ו־‎10-fold CV על אותם 120 נבדקים', 'לפי שקפים 11–15. מנבאים התנהגות אובדנית בשנה העוקבת מדיכאון בקו הבסיס, ומוסיפים עוד ועוד מנבאים. כאן כל המנבאים הנוספים הם מספרים אקראיים לגמרי.', ['הוסיפו 20 מנבאים אקראיים. איזה מהמדדים יעלה, ואיזה ירד?', 'בשקף, ה־R² המתוקנן של המודל עם 10 המספרים האקראיים הוא הגבוה ביותר (‎.633). האם זה המודל שתבחרו?']);
  const SL = { 0: [.614, .610, .594], 10: [.644, .608, .554], 20: [.698, .633, .534] }; let seed = 1020037, p = 10, C = [], slide = true; const f = fig(300), info = el('div'), t = el('div');
  const sp = slider({ label: 'מנבאים שנוספו לדיכאון', min: 0, max: 30, step: 1, value: p, show: v => v, on: v => { p = v; draw(); } });
  const gen = () => { const D = P121(seed); C = Array.from({ length: 31 }, (_, k) => { const r = fitR2(D, k + 1); return [r, 1 - (1 - r) * 119 / (120 - k - 2), fitR2(D, k + 1, 1)]; }); draw(); };
  function draw() {
    f.draw((W, H) => { const lo = Math.floor(Math.min(...C.map(c => c[2])) * 20) / 20 - .02, hi = Math.ceil(Math.max(...C.map(c => c[0])) * 20) / 20 + .01, A = axes(W, H, { x: [0, 30], y: [lo, hi], xl: 'מספר המנבאים שנוספו', yl: 'R²', xf: v => F(v, 0) }), pa = (j, c) => `<path class="cv ${c}" style="stroke-width:3" d="${C.map((r, i) => (i ? 'L' : 'M') + A.sx(i).toFixed(1) + ',' + A.sy(r[j]).toFixed(1)).join('')}"/>`; return A.g + pa(0, 'h0') + pa(1, 'amb') + pa(2, 'h1') + vline(A, p, 'crit', H); });
    const c = C[p]; info.innerHTML = lgnd([['var(--ink)', 'R² במדגם'], ['var(--br)', 'R² מתוקנן'], ['var(--mg)', 'R² ב־‎10-fold CV']]) + readout([['R² במדגם', F(c[0], 3)], ['R² מתוקנן', F(c[1], 3), 'amb'], ['R² ב־‎10-fold CV', F(c[2], 3), 'acc'], ['ירידה מהמדגם ל־CV', F(c[0] - c[2], 3)]]);
    const cell = (k, j) => F(C[k][j], 3) + (slide ? ` <span class="muted">(${F(SL[k][j], 3)})</span>` : '');
    t.innerHTML = tbl(['מנבאים במודל', 'R² במדגם', 'R² מתוקנן', '‎10-fold CV R²'], [['דיכאון בלבד', 0], ['דיכאון + 10', 10], ['דיכאון + 20', 20]].map(([n, k]) => [n, cell(k, 0), cell(k, 1), cell(k, 2)])) + `<p class="small muted">${slide ? 'בסוגריים: הערכים מהשקף. הנתונים כאן מדומים ונבחרו כך שייצאו קרובים אליהם. בשקף 10 המנבאים הראשונים הם משתנים דמוגרפיים, והעשרה הנוספים מספרים אקראיים.' : 'מדגם חדש של 120 נבדקים. R² במדגם תמיד עולה; השאר משתנים ממדגם למדגם.'}</p>`;
  }
  body.append(controls(sp, rowOf(btn('120 נבדקים אחרים', () => { seed = 1 + Math.floor(Math.random() * 1e6); slide = false; gen(); }, 'btn sm'), btn('חזרה לנתוני השקף', () => { seed = 1020037; slide = true; gen(); }))), f.node, info, t); gen(); return card;
} };

LABS.kfold = { u: 9, t: '‎10-fold Cross-Validation, קבוצה אחרי קבוצה', make() {
  const { card, body } = labCard('מאמנים על 108, מנבאים ל־12, ומסובבים', 'לפי שקף 15. בכל סבב קבוצה אחת של 12 נבדקים יושבת בצד, הקו נאמד על 108 האחרים, והקבוצה מקבלת ניבוי ממודל שלא ראה אותה.', ['האם הקו זז הרבה בין הסבבים?', 'בסוף: כמה ניבויים "מבחוץ" יש לכל נבדק?']);
  const D = P121(1020037), x = D.X.map(r => 20 + 6 * r[0]), y = D.y.map(v => 10 + 3 * v), n = 120, my = S.mean(y), T = S.sum(y.map(v => (v - my) ** 2)); let k = 0; const f = fig(300), strip10 = el('div', { class: 'folds' }), info = el('div');
  const fits = Array.from({ length: 10 }, (_, q) => line1(x.filter((_, i) => i % 10 !== q), y.filter((_, i) => i % 10 !== q)));
  function draw() {
    const q = k - 1, L = q >= 0 ? fits[q] : null, done = i => i % 10 < k; strip10.innerHTML = Array.from({ length: 10 }, (_, i) => `<div class="${i === q ? 'now' : i < q ? 'was' : ''}"><b>${i + 1}</b><span>12</span></div>`).join('');
    f.draw((W, H) => { const A = axes(W, H, { x: [2, 38], y: [-1, 21], xl: 'דיכאון בקו הבסיס', yl: 'התנהגות אובדנית' }); let s = A.g + dotsXY(A, x, y, { cls: 'gA', op: i => q >= 0 && i % 10 === q ? 0 : .35 });
      if (L) { s += seg2(A, 3, L[0] + 3 * L[1], 37, L[0] + 37 * L[1], 'cv h0'); x.forEach((v, i) => { if (i % 10 === q) s += seg2(A, v, y[i], v, L[0] + L[1] * v, 'res', 'stroke-width:2') + `<circle class="dot big" cx="${A.sx(v)}" cy="${A.sy(y[i])}" r="5"/>`; }); } return s; });
    let sse = 0; x.forEach((v, i) => { if (done(i)) { const b = fits[i % 10]; sse += (y[i] - b[0] - b[1] * v) ** 2; } });
    info.innerHTML = readout([['סבב', k ? `${k} / 10` : 'עוד לא התחלנו'], ['אומן על', k ? 108 : '—'], ['הקו בסבב הזה', L ? `${F(L[0])} + ${F(L[1])}x` : '—'], ['נבדקים עם ניבוי מבחוץ', `${12 * k} / 120`], ['סכום ריבועי הטעויות עד כה', k ? F(sse, 0) : '—'], ['R² ב־CV', k === 10 ? F(1 - sse / T, 3) : 'אחרי 10 סבבים', k === 10 ? 'acc' : '']]) + (k === 10 ? fmt(`<p class="small">⟦R²_CV = 1 − ${F(sse, 0)}/${F(T, 0)} = ${F(1 - sse / T, 3)}⟧, לעומת ${F(S.cor(x, y) ** 2, 3)} כשאומדים ובודקים על אותם 120 נבדקים.</p>`) : '');
  }
  const r = el('div', { class: 'row' }); r.append(btn('הקבוצה הבאה', () => { k = k >= 10 ? 1 : k + 1; draw(); }, 'btn sm'), btn('כל 10 הסבבים', () => { k = 10; draw(); }), btn('מההתחלה', () => { k = 0; draw(); }));
  body.append(r, strip10, f.node, info); draw(); return card;
} };

/* ============================ LESSON 10 ============================ */
const DEP = { b0: 11.075, b1: .863, b2: -.537, b3: -.184, ms: 5.5, mp: 5 }; // slide 21: centred coefficients; stress and support on 1–10
LABS.moderate = { u: 10, t: 'לחץ × תמיכה חברתית: מתי הקווים נפתחים', make() {
  const { card, body } = labCard('ההשפעה של לחץ על דיכאון תלויה בתמיכה', 'לפי שקפים 17–18 ו־21–22. ערכי ההתחלה הם המקדמים מהשקף, עם מנבאים ממורכזים. אפשר לקרוא את אותו מודל משני הכיוונים.', ['מה יקרה לשלושת הקווים כש־b₃ = 0?', 'באיזו רמת תמיכה (ממורכזת) הלחץ כבר לא קשור לדיכאון?', 'עברו לכיוון השני: מה עושה עלייה של יחידה בלחץ לשיפוע של התמיכה?']);
  let { b0, b1, b2, b3 } = DEP, dir = 's', w = 0; const f = fig(330), info = el('div'); S.setSeed(77); const P = Array.from({ length: 180 }, () => [-4.5 + 9 * S.rand(), -4 + 9 * S.rand(), S.randn()]); reseed();
  const s1 = slider({ label: 'b₁ (לחץ)', min: -1, max: 2, step: .01, value: b1, on: v => { b1 = v; draw(); } }), s2 = slider({ label: 'b₂ (תמיכה)', min: -1.5, max: 1.5, step: .01, value: b2, on: v => { b2 = v; draw(); } }), s3 = slider({ label: 'b₃ (אינטראקציה)', min: -.4, max: .4, step: .001, value: b3, show: v => F(v, 3), on: v => { b3 = v; draw(); } }), sw = slider({ label: 'ערך המשתנה הממתן (ממורכז)', min: -4, max: 5, step: .1, value: w, show: v => F(v, 1), on: v => { w = v; draw(); } });
  const set = o => { ({ b0, b1, b2, b3 } = Object.assign({ b0, b1, b2, b3 }, o)); s1.set(b1); s2.set(b2); s3.set(b3); draw(); };
  function draw() {
    const st = dir === 's', Y = (a, m) => st ? b0 + b1 * a + b2 * m + b3 * a * m : b0 + b1 * m + b2 * a + b3 * a * m, lv = [-2.5, .5, 3.5], sl = m => (st ? b1 : b2) + b3 * m, nX = st ? 'לחץ' : 'תמיכה', nM = st ? 'תמיכה' : 'לחץ', LV = st ? ['תמיכה נמוכה', 'תמיכה בינונית', 'תמיכה גבוהה'] : ['לחץ נמוך', 'לחץ בינוני', 'לחץ גבוה'], x0 = st ? -4.5 : -4, x1 = st ? 4.5 : 5, grp = m => m < -1 ? 0 : m < 2 ? 1 : 2;
    f.draw((W, H) => { const A = axes(W, H, { x: [x0, x1], y: [0, 24], xl: nX + ' (ממורכז)', yl: 'דיכאון' }); return A.g + dotsXY(A, P.map(p => p[st ? 0 : 1]), P.map(p => Y(p[st ? 0 : 1], p[st ? 1 : 0]) + p[2]), { fill: i => COL3[grp(P[i][st ? 1 : 0])], op: .4, r: 3 }) + lv.map((m, i) => `<path class="cv" style="stroke:${COL3[i]};stroke-width:3" d="${A.curve(a => Y(a, m), x0, x1, 2)}"/>`).join('') + `<path class="cv h1" style="stroke-dasharray:7 5;stroke-width:3" d="${A.curve(a => Y(a, w), x0, x1, 2)}"/>`; });
    info.innerHTML = lgnd([...LV.map((t, i) => [COL3[i], t]), ['var(--mg)', `${nM} = ${F(w, 1)} (הסליידר)`]]) + readout([...LV.map((t, i) => [`שיפוע: ${t}`, F(sl(lv[i]), 2)]), [`${nM} ממוצע${st ? 'ת' : ''} (0)`, F(sl(0), 2)], [`בסליידר (${F(w, 1)})`, F(sl(w), 2), 'acc']])
      + fmt(`<p class="small">⟦ŷ = ${F(b0)} ${st ? sgn(b2) + '·תמיכה' : sgn(b1) + '·לחץ'} + (${F(st ? b1 : b2)} ${sgn(b3, 3)}·${nM})·${nX}⟧</p><p class="small">${Math.abs(b3) < .0005 ? 'b₃ = 0: הקווים מקבילים. השיפוע של ה' + nX + ' זהה בכל רמות ה' + nM + ', ואין אינטראקציה.' : `על כל עלייה של יחידה ב${nM}, השיפוע של ה${nX} משתנה ב־${F(b3, 3)}.`}</p>`);
  }
  body.append(seg([['s', 'השיפוע של הלחץ'], ['p', 'השיפוע של התמיכה']], 's', k => { dir = k; draw(); }), controls(s1, s2, s3, sw, rowOf(btn('ערכי השקף', () => set(DEP), 'btn sm'), btn('בלי אינטראקציה (b₃ = 0)', () => set({ b3: 0 })))), f.node, info); draw(); return card;
} };

LABS.surface = { u: 10, t: 'משטח מפותל ומרכוז', make() {
  const { card, body } = labCard('איזה קו על המשטח הוא b₁?', 'לפי שקפים 19–20. גררו לצדדים כדי לסובב. הקו הוורוד הוא מה ש־b₁ מתאר: השיפוע של הלחץ כשהתמיכה שווה 0. מרכוז לא מזיז את המשטח, רק את המקום שנקרא 0.', ['לפני שעוברים למרכוז: אילו מארבעת המקדמים ישתנו?', 'קבעו b₃ = 0. למה עכשיו b₁ זהה בשני המצבים?']);
  let cen = false, b3 = DEP.b3, az = -35; const f = fig(380), info = el('div'), t = el('div'), { ms, mp } = DEP;
  const sa = slider({ label: 'סיבוב', min: -180, max: 180, step: 1, value: az, show: v => F(v, 0) + '°', on: v => { az = v; draw(); } }), s3 = slider({ label: 'b₃ (אינטראקציה)', min: -.3, max: .3, step: .001, value: b3, show: v => F(v, 3), on: v => { b3 = v; draw(); } });
  S.setSeed(12); const P = Array.from({ length: 140 }, () => [1 + 9 * S.rand(), 1 + 9 * S.rand(), S.randn()]); reseed();
  function draw() {
    const { b0, b1, b2 } = DEP, Y = (s, p) => b0 + b1 * (s - ms) + b2 * (p - mp) + b3 * (s - ms) * (p - mp), ox = cen ? ms : 0, oz = cen ? mp : 0;
    const raw = [b0 - b1 * ms - b2 * mp + b3 * ms * mp, b1 - b3 * mp, b2 - b3 * ms, b3], ce = [b0, b1, b2, b3];
    f.draw((W, H) => surf3(W, H, { x: [1 - ox, 10 - ox], z: [0 - oz, 10 - oz], y: [0, 24], fn: (x, z) => Y(x + ox, z + oz), az: az * Math.PI / 180, pts: P.map(([s, p, e]) => [s - ox, p - oz, Y(s, p) + e]), mark: 0, xl: cen ? 'לחץ ממורכז' : 'לחץ', zl: cen ? 'תמיכה ממורכזת' : 'תמיכה', yl: 'דיכאון' }));
    t.innerHTML = tbl(['', 'b₀', 'b₁ לחץ', 'b₂ תמיכה', 'b₃'], [['לא ממורכז', ...raw.map((v, i) => F(v, i === 3 ? 3 : 2))], ['ממורכז', ...ce.map((v, i) => F(v, i === 3 ? 3 : 2))]]);
    info.innerHTML = `<p class="small">${cen ? `ממורכז: b₁ = ${F(b1, 2)} הוא השיפוע של הלחץ אצל מי שהתמיכה שלו <b>ממוצעת</b>. הקו עובר באמצע הנתונים.` : `לא ממורכז: b₁ = ${F(raw[1], 2)} הוא השיפוע של הלחץ כשהתמיכה שווה <b>0</b>, ערך שלא קיים בסולם 1–10. הקו יושב על שפת המשטח.`} b₃ זהה בשני המצבים, וגם המשטח והניבויים.</p>`;
  }
  spin(f, sa, v => { az = v; draw(); });
  body.append(controls(seg([['r', 'לא ממורכז'], ['c', 'ממורכז']], 'r', k => { cen = k === 'c'; draw(); }), sa, s3), f.node, t, info); draw(); return card;
} };

/* Johnson–Neyman bounds: solve (a + b·w)² = t²·(va + w²·vb + 2w·cov) */
function jnBounds(a, b, va, vb, cov, t) { const A = b * b - t * t * vb, B = 2 * (a * b - t * t * cov), C = a * a - t * t * va, D = B * B - 4 * A * C; if (Math.abs(A) < 1e-14) return Math.abs(B) < 1e-14 ? [] : [-C / B]; if (D < 0) return []; const q = Math.sqrt(D); return [(-B - q) / 2 / A, (-B + q) / 2 / A].sort((x, y) => x - y); }
function jnPlot(f, o) { // o: a,b,va,vb,cov,t,lo,hi,w,xl,yl
  const sl = w => o.a + o.b * w, se = w => Math.sqrt(Math.max(0, o.va + w * w * o.vb + 2 * w * o.cov)), J = jnBounds(o.a, o.b, o.va, o.vb, o.cov, o.t).filter(w => w > o.lo && w < o.hi);
  f.draw((W, H) => {
    const g = Array.from({ length: 61 }, (_, i) => o.lo + (o.hi - o.lo) * i / 60), up = g.map(w => sl(w) + o.t * se(w)), dn = g.map(w => sl(w) - o.t * se(w)), a = Math.min(0, ...dn), b = Math.max(0, ...up), pd = (b - a) * .08 || .1, A = axes(W, H, { x: [o.lo, o.hi], y: [a - pd, b + pd], xl: o.xl, yl: o.yl, m: { l: 54 } });
    const band = (i0, i1, c) => `<path class="ar ${c}" d="${g.slice(i0, i1 + 1).map((w, i) => (i ? 'L' : 'M') + A.sx(w).toFixed(1) + ',' + A.sy(up[i0 + i]).toFixed(1)).join('')}${g.slice(i0, i1 + 1).map((w, i) => [w, dn[i0 + i]]).reverse().map(([w, v]) => 'L' + A.sx(w).toFixed(1) + ',' + A.sy(v).toFixed(1)).join('')}Z"/>`;
    let s = A.g + seg2(A, o.lo, 0, o.hi, 0, 'mu dash'); for (let i = 0; i < 60; i++) { const m = (g[i] + g[i + 1]) / 2; s += band(i, i + 1, Math.abs(sl(m)) > o.t * se(m) ? 'jsig' : 'jns'); }
    s += `<path class="cv h0" style="stroke-width:3" d="${A.curve(sl, o.lo, o.hi, 2)}"/>` + J.map((w, i) => { const x = A.sx(w), tight = i && x + 74 > W; return vline(A, w, 'crit', H) + txt(tight ? W - 4 : x + (i ? 5 : -5), H - A.m.b - (tight ? 28 : 10), 'J-N = ' + F(w, 2), 'lb', i && !tight ? 'start' : 'end'); }).join('');
    return s + `<line class="mk" x1="${A.sx(o.w)}" x2="${A.sx(o.w)}" y1="${A.sy(sl(o.w) + o.t * se(o.w))}" y2="${A.sy(sl(o.w) - o.t * se(o.w))}"/><circle class="dot big" cx="${A.sx(o.w)}" cy="${A.sy(sl(o.w))}" r="6"/>`;
  });
  return { J, sl: sl(o.w), se: se(o.w) };
}
LABS.jn = { u: 10, t: 'Johnson–Neyman: מתי השיפוע של הלחץ מובהק?', make() {
  const { card, body } = labCard('השיפוע של הלחץ בכל רמה של תמיכה, עם רווח סמך', 'לפי שקף 23, עם המקדמים וטעויות התקן מטבלת שקף 21. נקודת J-N היא המקום שבו רווח הסמך נוגע ב־0: מצד אחד השיפוע מובהק, מהצד השני לא.', ['בשקף J-N = 4.27. מה אפשר לומר על מי שהתמיכה הממורכזת שלו 4.5?', 'הקטינו את המדגם. לאיזה כיוון נקודת ה־J-N תזוז, ולמה?', 'קבעו b₃ = 0. מה נשאר מהגרף?']);
  let b1 = .863, b3 = -.1836, w = 2, k = 1, cov = 0; const f = fig(330), info = el('div'), t = S.qt(.975, 296);
  const s1 = slider({ label: 'b₁: השיפוע בתמיכה ממוצעת', min: -.5, max: 1.5, step: .001, value: b1, on: v => { b1 = v; draw(); } }), s3 = slider({ label: 'b₃: אינטראקציה', min: -.4, max: .4, step: .0001, value: b3, show: v => F(v, 3), on: v => { b3 = v; draw(); } }), sk = slider({ label: 'גודל המדגם ביחס לשקף', min: .02, max: 2, step: .01, value: k, show: v => '×' + F(v, 2), on: v => { k = v; draw(); } }), sw = slider({ label: 'תמיכה ממורכזת', min: -4, max: 5, step: .01, value: w, on: v => { w = v; draw(); } });
  function draw() {
    const va = .0213 ** 2 / k, vb = .00798 ** 2 / k, r = jnPlot(f, { a: b1, b: b3, va, vb, cov, t, lo: -4, hi: 5, w, xl: 'תמיכה חברתית (ממורכזת)', yl: 'השיפוע של הלחץ' }), lo = r.sl - t * r.se, hi = r.sl + t * r.se, sig = lo > 0 || hi < 0;
    info.innerHTML = lgnd([['var(--mg)', 'השיפוע מובהק'], ['var(--mut)', 'לא מובהק (הרווח כולל 0)']]) + readout([['b לחץ | תמיכה', F(r.sl, 3), 'acc'], ['SE', F(r.se, 3)], ['רווח סמך 95%', `[${F(lo, 2)}, ${F(hi, 2)}]`], ['מסקנה', sig ? 'מובהק' : 'לא מובהק', sig ? 'ok' : 'bad'], ['נקודות J-N בטווח', r.J.length ? r.J.map(v => F(v, 2)).join(' , ') : 'אין']]) + fmt(`<p class="small">⟦b₁ + b₃·תמיכה = ${F(b1, 3)} ${sgn(b3, 3)}·(${F(w)}) = ${F(r.sl, 3)}⟧</p><p class="small">⟦SE = √(Var(b₁) + תמיכה²·Var(b₃) + 2·תמיכה·Cov(b₁, b₃))⟧ <span class="muted">(כאן Cov = 0, כי הטבלה בשקף לא מדווחת עליה; עם מנבאים ממורכזים היא קרובה ל־0.)</span></p>`);
  }
  body.append(controls(s1, s3, sk, sw, rowOf(btn('ערכי השקף', () => { b1 = .863; b3 = -.1836; k = 1; s1.set(b1); s3.set(b3); sk.set(k); draw(); }, 'btn sm'))), f.node, info); draw(); return card;
} };

LABS.threeway = { u: 10, t: 'אינטראקציה משולשת: וויסות רגשי', make() {
  const { card, body } = labCard('האינטראקציה עצמה משתנה', 'לפי שקפים 24–26. למעלה: לחץ × תמיכה אצל מי שהוויסות שלו נמוך, ממוצע וגבוה. למטה: האינטראקציה לחץ × תמיכה כפונקציה של הוויסות, עם נקודות ה־J-N מהשקף (3.24 ו־3.89).', ['באיזה מהגרפים הקווים הכי פחות מקבילים?', 'קבעו b₇ = 0. מה יקרה לשלושת הגרפים?']);
  let b4 = -.22, b7 = .062, w = -3; const row = el('div', { class: 'figs3' }), fs = [0, 1, 2].map(() => fig(220)), f = fig(290), info = el('div'), t = S.qt(.975, 292), RG = [-4, 0, 4]; fs.forEach(x => row.appendChild(x.node));
  const s4 = slider({ label: 'b₄ (לחץ × תמיכה)', min: -.4, max: .4, step: .001, value: b4, show: v => F(v, 3), on: v => { b4 = v; draw(); } }), s7 = slider({ label: 'b₇ (האיבר המשולש)', min: -.12, max: .12, step: .001, value: b7, show: v => F(v, 3), on: v => { b7 = v; draw(); } }), sw = slider({ label: 'וויסות רגשי (ממורכז)', min: -4.5, max: 4.5, step: .01, value: w, on: v => { w = v; draw(); } });
  function draw() {
    fs.forEach((g, i) => { const R = i === 1 ? w : RG[i], ib = b4 + b7 * R; g.draw((W, H) => { const A = axes(W, H, { x: [-4.5, 4.5], y: [-2, 24], xl: 'לחץ (ממורכז)', m: { l: 30, t: 40 } }); return A.g + txt(W / 2, 16, i === 1 ? `וויסות = ${F(R, 1)} (הסליידר)` : `וויסות ${i ? 'גבוה' : 'נמוך'} (${F(R, 0)})`, 'lb') + txt(W / 2, 32, `b = ${F(ib, 2)}`, 'tk') + [-2.5, .5, 3.5].map((p, j) => `<path class="cv" style="stroke:${COL3[j]};stroke-width:2.6" d="${A.curve(x => DEP.b0 + DEP.b1 * x + DEP.b2 * p + ib * x * p, -4.5, 4.5, 2)}"/>`).join(''); }); });
    const r = jnPlot(f, { a: b4, b: b7, va: 4.25e-5, vb: 4.9e-6, cov: 0, t, lo: -4.6, hi: 4.6, w, xl: 'וויסות רגשי (ממורכז)', yl: 'האינטראקציה לחץ × תמיכה' }), lo = r.sl - t * r.se, hi = r.sl + t * r.se, sig = lo > 0 || hi < 0;
    info.innerHTML = lgnd([[COL3[0], 'תמיכה נמוכה'], [COL3[1], 'תמיכה בינונית'], [COL3[2], 'תמיכה גבוהה']]) + readout([['b לחץ×תמיכה | וויסות', F(r.sl, 3), 'acc'], ['רווח סמך 95%', `[${F(lo, 3)}, ${F(hi, 3)}]`], ['האינטראקציה', sig ? 'מובהקת' : 'לא מובהקת', sig ? 'ok' : 'bad'], ['נקודות J-N בטווח', r.J.length ? r.J.map(v => F(v, 2)).join(' , ') : 'אין']]) + fmt(`<p class="small">⟦b₄ + b₇·וויסות = ${F(b4, 3)} ${sgn(b7, 3)}·(${F(w)}) = ${F(r.sl, 3)}⟧</p><p class="small muted">b₄, ‏b₇ וטעויות התקן נקראו מהגרף שבשקף. b₁ ו־b₂ נלקחו משקף 21, ושאר המקדמים הושמטו (0) כדי להתמקד באיבר המשולש.</p>`);
  }
  body.append(controls(s4, s7, sw), row, f.node, info); draw(); return card;
} };

/* ============================ LESSON 11 ============================ */
function fDist(f, F0, d1, d2) { const c = qF(.95, d1, d2); f.draw((W, H) => { const hi = Math.max(c * 1.8, Math.min(F0 * 1.15, c * 6), 4), pk = Math.max(...Array.from({ length: 120 }, (_, i) => dF(.05 + hi * i / 120, d1, d2))), A = axes(W, H, { x: [0, hi], y: [0, Math.min(pk, 1.6) * 1.12], noY: true, xl: `התפלגות F(${d1}, ${d2}) כש־H0 נכונה`, m: { l: 20 } }), fx = Math.min(F0, hi); return A.g + `<path class="ar alpha" d="${A.area(x => dF(x, d1, d2), c, hi)}"/><path class="cv h0" d="${A.curve(x => dF(x, d1, d2), .02, hi)}"/>` + vline(A, c, 'crit', H) + txt(A.sx(c), A.m.t + 10, 'קריטי: ' + F(c, 2), 'lb') + vline(A, fx, 'mk', H) + txt(A.sx(fx), A.m.t + 28, 'F = ' + F(F0, 2) + (F0 > hi ? ' →' : ''), 'lb h1t', fx > hi * .85 ? 'end' : 'middle'); }); return c; }

LABS.omnibus = { u: 11, t: 'השערת האומניבוס: מ־R² ל־F', make() {
  const { card, body } = labCard('האם המודל כולו טוב יותר מלנבא לכולם את הממוצע?', 'לפי שקף 13. קובעים R², מספר מנבאים וגודל מדגם, ורואים איך נבנה F ואיפה הוא נופל בהתפלגות שתחת H0.', ['אותו R² = ‎.10: מה קורה ל־F כשמגדילים את N מ־30 ל־200?', 'אותו R² ואותו N: מה קורה ל־F כשיש יותר מנבאים?']);
  let R = .1, k = 3, N = 60; const f = fig(260), info = el('div'), mk = (label, min, max, step, value, set, show) => slider({ label, min, max, step, value, show, on: v => { set(v); draw(); } });
  function draw() {
    const d2 = N - k - 1, reg = R / k, res = (1 - R) / d2, F0 = reg / res, p = 1 - S.pf(F0, k, d2); fDist(f, F0, k, d2);
    info.innerHTML = tbl(['', 'SS (כחלק מ־SS_TOT)', 'df', 'MS'], [['רגרסיה', F(R, 3), k, F(reg, 5)], ['שארית', F(1 - R, 3), d2, F(res, 5)]]) + readout([['F', F(F0, 2), 'acc'], ['df', `${k} , ${d2}`], ['p', S.fmtP(p)], ['H0: β₁ = … = βₖ = 0', p < .05 ? 'נדחית' : 'לא נדחית', p < .05 ? 'ok' : 'bad']]) + fmt(`<p class="small">⟦F = (R²/k) / ((1 − R²)/(N − k − 1)) = (${F(R)}/${k}) / (${F(1 - R)}/${d2}) = ${F(F0, 2)}⟧</p>`);
  }
  body.append(controls(mk('R²', 0, .9, .01, R, v => { R = v; }), mk('k: מספר המנבאים', 1, 10, 1, k, v => { k = v; }, v => v), mk('N', 15, 400, 1, N, v => { N = v; }, v => v)), f.node, info); draw(); return card;
} };

LABS.dr2 = { u: 11, t: 'תוספת לשונות מוסברת: ΔR²', make() {
  const { card, body } = labCard('מה המשתנים החדשים מוסיפים מעבר למה שכבר במודל?', 'לפי שקפים 14–17: ניבוי המשכורת השנתית הממוצעת בגיל 35. עברו בין שלושת השלבים של השקף, ואז שנו את המספרים.', ['בשלב 3, ΔR² = ‎.20 עם 2 משתנים ו־N = 200. האם F יהיה קרוב ל־5 או ל־50?', 'אותו ΔR²: מה קורה ל־F אם נדרשו 10 משתנים כדי להשיג אותו?']);
  const ST = { 1: [0, .25, 1, 1, 'ציון פסיכומטרי'], 2: [.25, .40, 1, 2, 'ממוצע תואר ראשון'], 3: [.40, .60, 2, 4, 'שביעות רצון מקשר זוגי + דימוי עצמי'] }; let step = '3', a = .4, b = .6, q = 2, kr = 2, N = 200; const f = fig(230), bar = el('div'), info = el('div');
  const mk = (label, min, max, st2, value, set, show) => slider({ label, min, max, step: st2, value, show, on: v => { set(v); step = null; draw(); } });
  const sa = mk('R² של המודל המצומצם', 0, .9, .01, a, v => { a = v; if (b < a) { b = a; sb.set(b); } }), sb = mk('R² של המודל המלא', 0, .95, .01, b, v => { b = Math.max(v, a); if (b !== v) sb.set(b); }), sq = mk('q: כמה משתנים נוספו', 1, 10, 1, q, v => { q = v; }, v => v), sk = mk('כמה מנבאים היו קודם', 0, 10, 1, kr, v => { kr = v; }, v => v), sn = mk('N', 30, 500, 5, N, v => { N = v; }, v => v);
  function draw() {
    const kf = kr + q, d2 = N - kf - 1, d = b - a, F0 = (d / q) / ((1 - b) / d2), p = 1 - S.pf(F0, q, d2), pc = v => (v * 100).toFixed(1); fDist(f, F0, q, d2);
    bar.innerHTML = fmt(`<div class="stackbar"><div class="u1" style="width:${pc(a)}%"><span>${a >= .08 ? 'היה: ' + F(a) : ''}</span></div><div class="cm" style="width:${pc(d)}%"><span>${d >= .08 ? 'ΔR² = ' + F(d) : ''}</span></div><div class="un" style="width:${pc(1 - b)}%"><span>${1 - b >= .12 ? 'לא מוסבר' : ''}</span></div></div>${step ? `<p class="small" style="margin-top:8px">${{ 1: 'מודל 1: ציון פסיכומטרי ← משכורת. ⟦R² = .25⟧.', 2: 'מודל 2: מוסיפים ממוצע תואר ראשון. התרומה הייחודית שלו מעבר לפסיכומטרי: ⟦.40 − .25 = .15⟧.', 3: 'מודל 3: מוסיפים יחד שני משתנים "אישיותיים" (שביעות רצון מקשר זוגי, דימוי עצמי). התוספת מעבר לציונים: ⟦.60 − .40 = .20⟧.' }[step]}</p>` : ''}`);
    info.innerHTML = readout([['ΔR²', F(d, 2), 'acc'], ['F', F(F0, 2), 'acc'], ['df', `${q} , ${d2}`], ['p', S.fmtP(p)], ['H0: ΔR² = 0', p < .05 ? 'נדחית' : 'לא נדחית', p < .05 ? 'ok' : 'bad']]) + fmt(`<p class="small">⟦F = (ΔR²/q) / ((1 − R²_full)/(N − k_full − 1)) = (${F(d)}/${q}) / (${F(1 - b)}/${d2}) = ${F(F0, 2)}⟧</p>${step && step !== '3' ? '<p class="small muted">בשקף N = 200 מופיע רק בחישוב של שלב 3; כאן אותו N משמש גם בשלבים הקודמים.</p>' : ''}`);
  }
  const sg = seg([['1', '1. פסיכומטרי'], ['2', '2. + תואר'], ['3', '3. + אישיות']], '3', k => { step = k; [a, b, q] = ST[k]; kr = ST[k][3] - q; N = 200; sa.set(a); sb.set(b); sq.set(q); sk.set(kr); sn.set(N); draw(); });
  body.append(sg, bar, controls(sa, sb, sq, sk, sn), f.node, info); draw(); return card;
} };

LABS.products = { u: 11, t: 'סכום המכפלות: מלבנים ירוקים ואדומים', make() {
  const { card, body } = labCard('מהמכפלות אל הקו־וריאנס, המתאם והשיפוע', 'לפי שקפים 18–19. כל נבדק הוא מלבן: המרחק שלו מהממוצע ב־X כפול המרחק שלו מהממוצע ב־Y. ירוק = מכפלה חיובית, אדום = שלילית. גררו נקודות.', ['איפה צריכה לשבת נקודה כדי להוסיף הרבה לסכום?', 'הכפילו את Y פי 3. מה ישתנה: הקו־וריאנס, המתאם או שניהם?', 'עברו לציוני תקן. למה השיפוע שווה עכשיו ל־r?']);
  const pts = []; let kind = 'pos', k = 1, z = false, lastA = null; const row = el('div', { class: 'figs2' }), f = fig(320), f2 = fig(320), info = el('div'); row.append(f.node, f2.node);
  const gen = () => { const r = { pos: .92, no: .16, neg: -.97 }[kind], [a, b] = exactCols(21, [[1, r], [r, 1]], 18); pts.splice(0, pts.length, ...a.map((v, i) => [v * 1.35, b[i] * 1.3])); draw(); };
  function draw() {
    let x = pts.map(p => p[0]), y = pts.map(p => p[1] * k); if (z) { const mx = S.mean(x), sx = S.sd(x), my = S.mean(y), sy = S.sd(y); x = x.map(v => (v - mx) / sx); y = y.map(v => (v - my) / sy); }
    const mx = S.mean(x), my = S.mean(y), pr = x.map((v, i) => (v - mx) * (y[i] - my)), sum = S.sum(pr), cov = sum / (x.length - 1), r = S.cor(x, y), [b0, b1] = line1(x, y), yl = z ? 4 : 4 * k;
    f.draw((W, H) => { const A = axes(W, H, { x: [-4, 4], y: [-yl, yl], xl: z ? 'Z של X' : 'X', yl: z ? 'Z של Y' : 'Y' }); lastA = { sx: A.sx, sy: v => A.sy(v * k), x: [-4, 4], y: [-4, 4] };
      return A.g + x.map((v, i) => `<rect class="${pr[i] >= 0 ? 'pp' : 'pn2'}" x="${Math.min(A.sx(v), A.sx(mx)).toFixed(1)}" y="${Math.min(A.sy(y[i]), A.sy(my)).toFixed(1)}" width="${Math.abs(A.sx(v) - A.sx(mx)).toFixed(1)}" height="${Math.abs(A.sy(y[i]) - A.sy(my)).toFixed(1)}"/>`).join('') + seg2(A, mx, -yl, mx, yl, 'mu') + seg2(A, -4, my, 4, my, 'mu') + seg2(A, -4, b0 - 4 * b1, 4, b0 + 4 * b1, 'cv h1') + dotsXY(A, x, y, { cls: z ? '' : 'drag', r: 5, op: 1 }); });
    f2.draw((W, H) => { const s = pr.slice().sort((a, b) => a - b), a = Math.min(-.5, s[0]), b = Math.max(.5, s[s.length - 1]), A = axes(W, H, { x: [-.5, s.length - .5], y: [a * 1.08, b * 1.08], xl: 'נבדקים, לפי גודל המכפלה', yl: '(X − X̄)(Y − Ȳ)', xt: [] }), bw = (A.sx(1) - A.sx(0)) * .8; return A.g + s.map((v, i) => `<rect class="${v >= 0 ? 'pp' : 'pn2'} solid" x="${(A.sx(i) - bw / 2).toFixed(1)}" y="${A.sy(Math.max(v, 0)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(.5, Math.abs(A.sy(v) - A.sy(0))).toFixed(1)}"/>`).join('') + seg2(A, -.5, 0, s.length - .5, 0, 'mu'); });
    info.innerHTML = readout([['סכום המכפלות', F(sum, 2), sum >= 0 ? 'ok' : 'bad'], ['cov = סכום / (N − 1)', F(cov, 2)], ['r', F(r, 2), 'acc'], ['var(X)', F(S.variance(x), 2)], [z ? 'β₁ = r / 1' : 'b₁ = cov / var(X)', F(b1, 2), 'acc']]);
  }
  dragScatter(f, () => z ? null : lastA, pts, draw);
  const sk = slider({ label: 'להכפיל את Y פי', min: 1, max: 3, step: .5, value: 1, on: v => { k = v; draw(); } });
  body.append(seg([['pos', 'קשר חיובי'], ['no', 'אין קשר'], ['neg', 'קשר שלילי']], kind, v => { kind = v; gen(); }), controls(seg([['r', 'ציונים גולמיים'], ['z', 'ציוני תקן']], 'r', v => { z = v === 'z'; draw(); }), sk), row, info); gen(); return card;
} };

/* anxiety (A), depression (D), sleep problems (S): every r, partial r, path and total effect on slides 20–27 follows from these */
const ADS = { ad: .836, sd: .708, as: .53, sA: 11, sD: 11 * .98, sS: 11 * .86, mA: 60, mD: 49, mS: 50 };
LABS.partial = { u: 11, t: 'מתאם חלקי וחצי־חלקי: לנקות את הדיכאון', make() {
  const { card, body } = labCard('חרדה והפרעות שינה, אחרי שמנקים את הדיכאון', 'לפי שקפים 20–22. ערכי ההתחלה משחזרים את השקף: ‎r = .53, מתאם חלקי ‎−.16, חצי־חלקי ‎−.11. עברו שלב אחרי שלב.', ['המתאם הגולמי הוא ‎.53. נחשו את הסימן שלו אחרי ניכוי הדיכאון.', 'מה ההבדל היחיד בין שלב 4 לשלב 5?', 'קבעו r(חרדה, דיכאון) = 0. מה קורה למתאם החצי־חלקי?']);
  let v = '1', R = { as: ADS.as, ad: ADS.ad, sd: ADS.sd }; const f = fig(330), info = el('div'), note = el('p', { class: 'small amb', role: 'status' }), LB = { as: 'r(חרדה, שינה)', ad: 'r(חרדה, דיכאון)', sd: 'r(שינה, דיכאון)' }, sl = {};
  const setR = (k, x) => { const o = Object.keys(R).filter(q => q !== k).map(q => R[q]), c = o[0] * o[1], h = Math.sqrt((1 - o[0] ** 2) * (1 - o[1] ** 2)) * .97, y = Math.max(c - h, Math.min(c + h, x)); R[k] = y; if (Math.abs(y - x) > 1e-9) { sl[k].set(y); note.textContent = `${LB[k]} נעצר ב־${F(y)}: עם שני המתאמים האחרים ערך קיצוני יותר לא יכול להתקיים.`; } else note.textContent = ''; draw(); };
  Object.keys(R).forEach(k => { sl[k] = slider({ label: LB[k], min: -.95, max: .95, step: .001, value: R[k], on: x => setR(k, x) }); });
  function draw() {
    const [a, d, s] = exactCols(80, [[1, R.ad, R.as], [R.ad, 1, R.sd], [R.as, R.sd, 1]], 5), A0 = a.map(x => ADS.mA + ADS.sA * x), D0 = d.map(x => ADS.mD + ADS.sD * x), S0 = s.map(x => ADS.mS + ADS.sS * x), la = line1(D0, A0), ls = line1(D0, S0), ea = A0.map((x, i) => x - la[0] - la[1] * D0[i]), es = S0.map((x, i) => x - ls[0] - ls[1] * D0[i]);
    const num = R.as - R.ad * R.sd, pr = num / Math.sqrt((1 - R.ad ** 2) * (1 - R.sd ** 2)), sr = num / Math.sqrt(1 - R.ad ** 2), R2 = (R.as ** 2 + R.sd ** 2 - 2 * R.as * R.ad * R.sd) / (1 - R.ad ** 2);
    const V = { 1: [A0, S0, 'חרדה', 'הפרעות שינה', 0], 2: [D0, A0, 'דיכאון', 'חרדה', 'var(--bad)'], 3: [D0, S0, 'דיכאון', 'הפרעות שינה', 'var(--ok)'], 4: [ea, es, 'שאריות החרדה', 'שאריות השינה', 0], 5: [ea, S0, 'שאריות החרדה', 'הפרעות שינה (גולמי)', 0] }[v], pad = z => { const lo = Math.min(...z), hi = Math.max(...z), g = (hi - lo) * .07; return [lo - g, hi + g]; };
    f.draw((W, H) => { const x = pad(V[0]), A = axes(W, H, { x, y: pad(V[1]), xl: V[2], yl: V[3] }), L = line1(V[0], V[1]); return A.g + (V[4] ? V[0].map((q, i) => seg2(A, q, V[1][i], q, L[0] + L[1] * q, 'res', `stroke:${V[4]}`)).join('') : '') + (v > 3 ? vline(A, 0, 'gl2', H) : '') + dotsXY(A, V[0], V[1]) + seg2(A, x[0], L[0] + L[1] * x[0], x[1], L[0] + L[1] * x[1], 'mk'); });
    info.innerHTML = `<p class="small">${{ 1: `המתאם הגולמי: r = ${F(R.as)}.`, 2: 'מנבאים חרדה מדיכאון. הקווים האדומים הם <b>שאריות החרדה</b>: החלק בחרדה שהדיכאון לא מנבא.', 3: 'מנבאים הפרעות שינה מדיכאון. הקווים הירוקים הם <b>שאריות השינה</b>.', 4: `<b>מתאם חלקי</b>: המתאם בין שתי השאריות. הדיכאון נוקה <b>משני</b> המשתנים. r = ${F(pr)}.`, 5: `<b>מתאם חצי־חלקי</b>: שאריות החרדה מול השינה <b>הגולמית</b>. הדיכאון נוקה <b>רק מהחרדה</b>. r = ${F(sr)}.` }[v]}</p>` + readout([['r גולמי', F(R.as)], ['חלקי r(SA.D)', F(pr, 3), v === '4' ? 'acc' : ''], ['חצי־חלקי r(S(A.D))', F(sr, 3), v === '5' ? 'acc' : ''], ['R² עם חרדה ודיכאון', F(R2, 3)], ['R² עם דיכאון בלבד', F(R.sd ** 2, 3)], ['ההפרש = חצי־חלקי²', F(R2 - R.sd ** 2, 3), 'ok']]) + fmt(`<p class="small">⟦המונה בשתי הנוסחאות: ${F(R.as, 3)} − ${F(R.ad, 3)}×${F(R.sd, 3)} = ${F(num, 3)}⟧. מה שמחסירים הוא החלק בקשר שקיים רק כי שני המשתנים קשורים לדיכאון.</p>`);
  }
  body.append(seg([['1', '1. גולמי'], ['2', '2. חרדה~דיכאון'], ['3', '3. שינה~דיכאון'], ['4', '4. חלקי'], ['5', '5. חצי־חלקי']], '1', k => { v = k; draw(); }), f.node, info, controls(sl.as, sl.ad, sl.sd), note, rowOf(btn('ערכי השקף', () => { R = { as: ADS.as, ad: ADS.ad, sd: ADS.sd }; Object.keys(R).forEach(k => sl[k].set(R[k])); note.textContent = ''; draw(); }, 'btn sm'))); draw(); return card;
} };

function pathSVG(W, H, o) { // x→m→y path diagram
  const nr = W < 520, bw = nr ? 88 : 140, bh = 44, X = [bw / 2 + 8, H - 50], Y = [W - bw / 2 - 8, H - 50], M = [W / 2, 40], box = (p, t) => `<rect class="pbox" x="${p[0] - bw / 2}" y="${p[1] - bh / 2}" width="${bw}" height="${bh}" rx="9"/>` + `<text class="plab" x="${p[0]}" y="${p[1] + 5}" text-anchor="middle"${nr ? ' style="font-size:12px"' : ''}>${t}</text>`;
  const wd = v => 1.5 + Math.min(7, Math.abs(v) * o.sc), ar = (p, q, v, c, lab, dy) => { const dx = q[0] - p[0], dd = q[1] - p[1], l = Math.hypot(dx, dd), ux = dx / l, uy = dd / l, e = [q[0] - ux * 10, q[1] - uy * 10]; return `<line x1="${p[0]}" y1="${p[1]}" x2="${e[0]}" y2="${e[1]}" style="stroke:${c};stroke-width:${wd(v)}"/><polygon points="${q[0]},${q[1]} ${q[0] - ux * 14 - uy * 8},${q[1] - uy * 14 + ux * 8} ${q[0] - ux * 14 + uy * 8},${q[1] - uy * 14 - ux * 8}" style="fill:${c}"/>` + `<text class="lb" x="${(p[0] + q[0]) / 2}" y="${(p[1] + q[1]) / 2 + dy}" text-anchor="middle">${lab}</text>`; };
  return ar([X[0] + 10, X[1] - bh / 2], [M[0] - bw / 2, M[1] + 8], o.a, 'var(--ok)', `a = ${F(o.a)}`, -12) + ar([M[0] + bw / 2, M[1] + 8], [Y[0] - 10, Y[1] - bh / 2], o.b, 'var(--ok)', `b = ${F(o.b)}`, -12) + ar([X[0] + bw / 2, X[1]], [Y[0] - bw / 2, Y[1]], o.cp, 'var(--br)', `c′ = ${F(o.cp)}`, 24) + box(X, o.nx) + box(M, o.nm) + box(Y, o.ny);
}
LABS.mediation = { u: 11, t: 'תיווך: c, ‏c′‎ ו־ab', make() {
  const { card, body } = labCard('האפקט הכולל מתפצל לשני מסלולים', 'לפי שקפים 23–26. ירוק: המסלול העקיף דרך המתווך. חום: המסלול הישיר. עובי החץ לפי גודל המקדם.', ['x = מספר המחמאות, a = 2, b = 4. בכמה יעלה האושר דרך הדימוי העצמי בעקבות מחמאה אחת נוספת?', 'קבעו a = 0. למה אין תיווך גם אם b גדול?', 'בדוגמת החרדה c′‎ שלילי ו־c חיובי. איך זה ייתכן?']);
  let ex = 'm', a = 2, b = 4, cp = 1; const f = fig(230), f2 = fig(110), info = el('div'), NM = { m: ['מחמאות (x)', 'דימוי עצמי (m)', 'אושר (y)'], a: ['חרדה (x)', 'דיכאון (m)', 'שינה (y)'] };
  const sa = slider({ label: 'a: מ־x אל m', min: -5, max: 5, step: .01, value: a, on: v => { a = v; draw(); } }), sb = slider({ label: 'b: מ־m אל y, כש־x קבוע', min: -5, max: 5, step: .01, value: b, on: v => { b = v; draw(); } }), sc = slider({ label: 'c′‎: האפקט הישיר', min: -5, max: 5, step: .01, value: cp, on: v => { cp = v; draw(); } });
  function draw() {
    const n = NM[ex], ab = a * b, c = cp + ab, sc2 = ex === 'm' ? 1 : 5;
    f2.draw((W, H) => { const nr = W < 520, bw = nr ? 88 : 140, y = H / 2 + 6, w = 1.5 + Math.min(7, Math.abs(c) * sc2 * .5); return `<line x1="${bw + 12}" y1="${y}" x2="${W - bw - 22}" y2="${y}" style="stroke:var(--mg);stroke-width:${w}"/><polygon points="${W - bw - 10},${y} ${W - bw - 26},${y - 9} ${W - bw - 26},${y + 9}" style="fill:var(--mg)"/><text class="lb" x="${W / 2}" y="${y - 14}" text-anchor="middle">c = ${F(c)}</text>` + [[8, n[0]], [W - bw - 8, n[2]]].map(([x, t]) => `<rect class="pbox" x="${x}" y="${y - 22}" width="${bw}" height="44" rx="9"/><text class="plab" x="${x + bw / 2}" y="${y + 5}" text-anchor="middle"${nr ? ' style="font-size:12px"' : ''}>${t}</text>`).join(''); });
    f.draw((W, H) => pathSVG(W, H, { a, b, cp, sc: sc2, nx: n[0], nm: n[1], ny: n[2] }));
    info.innerHTML = readout([['c: אפקט כולל', F(c, 2), 'acc'], ['ab: אפקט עקיף', F(ab, 2), 'ok'], ['c′‎: אפקט ישיר', F(cp, 2), 'amb'], ['c − c′‎', F(c - cp, 2), 'ok']]) + fmt(`<p class="small">⟦ŷ = b₀ ${sgn(c)}·x⟧ · ⟦m̂ = b₀ ${sgn(a)}·x⟧ · ⟦ŷ = b₀ ${sgn(cp)}·x ${sgn(b)}·m⟧</p><p class="small">${ex === 'm' ? `מחמאה אחת נוספת משנה את הדימוי העצמי ב־${F(a)}, וכל יחידה של דימוי עצמי משנה את האושר ב־${F(b)}. דרך המתווך: ${F(a)} × ${F(b)} = <b>${F(ab)}</b>.` : `יחידה אחת של חרדה משנה את הדיכאון ב־${F(a)}, וכל יחידה של דיכאון משנה את הפרעות השינה ב־${F(b)}: ab = <b>${F(ab)}</b>.`}</p>`);
  }
  const sg = seg([['m', 'מחמאות ואושר (שקף 25)'], ['a', 'חרדה ושינה (שקף 27)']], 'm', k => { ex = k; [a, b, cp] = k === 'm' ? [2, 4, 1] : [.82, .77, -.18]; sa.set(a); sb.set(b); sc.set(cp); draw(); });
  body.append(sg, f2.node, f.node, info, controls(sa, sb, sc), el('p', { class: 'small muted' }, 'בשקף 25 נתונים רק a = 2 ו־b = 4; הערך c′‎ = 1 הוא דוגמה. בשקף 27 מופיע c = 0.46, וההפרש מ־0.45 הוא עיגול.')); draw(); return card;
} };

LABS.medboot = { u: 11, t: 'Bootstrap לאפקט העקיף ab', make() {
  const { card, body } = labCard('האם 0 נמצא בתוך רווח הסמך של ab?', 'לפי שקף 27: האם דיכאון מתווך את הקשר בין חרדה להפרעות שינה? דוגמים נבדקים מחדש עם החזרה, ובכל דגימה מחשבים a, ‏b ו־ab.', ['בשקף ab = 0.63 ורווח הסמך [0.43, 0.82]. מה המסקנה?', 'הורידו את b ל־0.15. האם האפקט העקיף עדיין מובהק?', 'הקטינו את n. מה קורה לרוחב ההתפלגות?']);
  let n = 100, b = .772, D = null, AB = [], last = null; const f = fig(270), info = el('div'), cp = -.177, a0 = ADS.ad * .98;
  const ab1 = idx => { let ma = 0, md = 0, ms = 0; const N = idx.length; for (const i of idx) { ma += D[0][i]; md += D[1][i]; ms += D[2][i]; } ma /= N; md /= N; ms /= N; let aa = 0, dd = 0, ad = 0, as = 0, ds = 0; for (const i of idx) { const x = D[0][i] - ma, y = D[1][i] - md, z = D[2][i] - ms; aa += x * x; dd += y * y; ad += x * y; as += x * z; ds += y * z; } const A = ad / aa, B = (ds * aa - as * ad) / (dd * aa - ad * ad); return [A, B, A * B]; };
  const all = () => Array.from({ length: n }, (_, i) => i), add = k => { for (let q = 0; q < k; q++) { last = ab1(Array.from({ length: n }, () => Math.floor(S.rand() * n))); AB.push(last[2]); } draw(); };
  const gen = () => { const sS = .86, rs = (cp + b * a0) / sS, rd = (cp * a0 + b * .98 ** 2) / (.98 * sS), c = exactCols(n, [[1, ADS.ad, rs], [ADS.ad, 1, rd], [rs, rd, 1]], 27); D = [c[0], c[1].map(v => v * .98), c[2].map(v => v * sS)]; AB = []; last = null; add(1000); };
  const sb = slider({ label: 'b: דיכאון ← שינה', min: 0, max: 1, step: .01, value: b, lazy: 60, on: v => { b = v; gen(); } }), sn = slider({ label: 'n', min: 20, max: 400, step: 10, value: n, show: v => v, lazy: 60, on: v => { n = v; gen(); } });
  function draw() {
    const e = ab1(all()), s = AB.slice().sort((x, y) => x - y), N = s.length, has = N >= 100, lo = has ? S.quantile(s, .025) : NaN, hi = has ? S.quantile(s, .975) : NaN, zero = lo <= 0 && hi >= 0, mn = Math.min(-.1, N ? s[Math.floor(N * .001)] : 0), mx = Math.max(.9, N ? s[Math.ceil(N * .999) - 1] : 0) + .1, h = hist(AB, mn, mx, 46), top = Math.max(1, ...h.c) * 1.12;
    f.draw((W, H) => { const A = axes(W, H, { x: [mn, mx], y: [0, top], xl: 'ab בכל דגימת bootstrap', yl: 'שכיחות', yf: v => F(v, 0) }); return A.g + histBars(A, h, c => c, 'bar') + vline(A, 0, 'mu', H) + vline(A, e[2], 'mk', H) + (has ? vline(A, lo, 'crit', H) + vline(A, hi, 'crit', H) : ''); });
    info.innerHTML = lgnd([['var(--mg)', 'ab במדגם'], ['var(--br)', 'גבולות רווח הסמך 95%'], ['var(--ink)', '0']]) + readout([['ab במדגם', F(e[2], 2), 'acc'], ['דגימות bootstrap', N.toLocaleString()], ['הדגימה האחרונה', last ? `${F(last[0])} × ${F(last[1])} = ${F(last[2])}` : '—'], ['רווח סמך 95%', has ? `[${F(lo)}, ${F(hi)}]` : 'צריך לפחות 100'], ['H0: ab = 0', has ? zero ? 'לא נדחית' : 'נדחית' : '—', has ? zero ? 'bad' : 'ok' : '']]) + `<p class="small">${has ? zero ? 'רווח הסמך כולל 0, ולכן אי אפשר לומר שהאפקט העקיף מובהק.' : 'רווח הסמך לא כולל 0, ולכן אומרים שהאפקט העקיף מובהק.' : 'הוסיפו דגימות.'}</p><p class="small muted">הנתונים נבנו כך ש־a, ‏b ו־c′‎ במדגם יהיו כמו בשקף. n לא כתוב בשקף; עם 100 נבדקים רוחב הרווח דומה.</p>`;
  }
  const r = runBtns(add, () => { AB = []; last = null; draw(); }, 5000);
  body.append(controls(sb, sn, r), f.node, info); gen(); return card;
} };

Object.assign(LIFE.l, {
  plane: 'מחיר דירה לפי שטח וקומה: כל צירוף של שטח וקומה נותן גובה אחר על המישור, והדירה הספציפית יושבת מעליו או מתחתיו.',
  empathy: 'יותר כבאים בשריפה הולכים עם יותר נזק. אבל בין שריפות באותו גודל, יותר כבאים הולכים עם פחות נזק.',
  multicol: 'שני זמרים שרים באוניסון: השיר נשמע אותו דבר בכל הקלטה, אבל חלוקת הקרדיט ביניהם קופצת.',
  cv121: 'לשנן את מבחן הדוגמה: הציון בדוגמה עולה, והציון במבחן האמיתי לא.',
  kfold: 'עשר ערמות שאלות: בכל פעם לומדים מתשע ונבחנים על העשירית.',
  moderate: 'שבוע עמוס מפיל את מי שלבד, ופחות את מי שיש לו למי להתקשר.',
  surface: 'לשנות את נקודת האפס של הגובה מפני הים לקומת הקרקע: הבניין לא זז, רק המספרים בלחצני המעלית.',
  jn: 'עד איזו כמות שינה הקפה עדיין עושה הבדל שאפשר לסמוך עליו?',
  threeway: 'חבר טוב עוזר בשבוע עמוס, אבל בעיקר למי שמתקשה להירגע לבד.',
  omnibus: 'לפני ששואלים איזה תבלין עבד: האם המרק בכלל טעים יותר ממים?',
  dr2: 'כמה טוב יותר ננחש משכורת אם נדע גם את ממוצע התואר, אחרי שכבר ידענו את הפסיכומטרי?',
  products: 'גבוה וכבד מהממוצע, או נמוך וקל מהממוצע: שניהם "מצביעים" בעד קשר חיובי.',
  partial: 'גלידה וטביעות קשורות. אחרי שמנקים את הטמפרטורה, הקשר כמעט נעלם.',
  mediation: 'מחמאה משפרת את הדימוי העצמי, והדימוי העצמי משפר את מצב הרוח.',
  medboot: 'שולפים שוב ושוב "כיתה" מאותם תלמידים, ובודקים אם המסלול העקיף שורד בכל פעם.',
});
