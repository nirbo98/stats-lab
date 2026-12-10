/* ===================== LABS (units 7–12) ===================== */
/* draggable scatter helper: pts array of [x,y]; onChange after drag */
function dragScatter(f, getAxes, pts, onChange, which) {
  let drag = -1;
  const pos = e => { const r = f.svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  f.svg.style.touchAction = 'pan-y';
  const near = (cx, cy) => { const A = getAxes(); if (!A) return false; const r = f.svg.getBoundingClientRect(), px = cx - r.left, py = cy - r.top; return pts.some((p, i) => (!which || which(i)) && (A.sx(p[0]) - px) ** 2 + (A.sy(p[1]) - py) ** 2 < 30 * 30); };
  f.svg.addEventListener('touchstart', e => { const t = e.touches[0]; if (t && near(t.clientX, t.clientY)) e.preventDefault(); }, { passive: false });
  f.svg.addEventListener('touchmove', e => { if (drag >= 0) e.preventDefault(); }, { passive: false });
  f.svg.addEventListener('pointerdown', e => { const A = getAxes(); if (!A) return; const [px, py] = pos(e); let best = -1, bd = 30 * 30; pts.forEach((p, i) => { if (which && !which(i)) return; const dx = A.sx(p[0]) - px, dy = A.sy(p[1]) - py, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = i; } }); if (best >= 0) { drag = best; f.svg.setPointerCapture(e.pointerId); } });
  f.svg.addEventListener('pointermove', e => { if (drag < 0) return; const A = getAxes(); const [px, py] = pos(e); const inv = (v, s, a, b) => { /* bisection-free linear invert */ const s0 = s(a), s1 = s(b); return a + (v - s0) / (s1 - s0) * (b - a); }; pts[drag][0] = Math.max(A.x[0], Math.min(A.x[1], inv(px, A.sx, A.x[0], A.x[1]))); pts[drag][1] = Math.max(A.y[0], Math.min(A.y[1], inv(py, A.sy, A.y[0], A.y[1]))); onChange(); });
  const up = () => { drag = -1; }; f.svg.addEventListener('pointerup', up); f.svg.addEventListener('pointercancel', up);
}

/* ---------- U7: missing data ---------- */
LABS.missing = { u: 7, t: 'מנגנוני חסר: MCAR, MAR, MNAR', make() {
  const { card, body } = labCard('גובה ומספר מאצ׳ים באפליקציית היכרויות', 'כמו בתרגול: 300 גברים, גובה הוא שדה רשות. בחרו מה גורם לחסר, ואיך מטפלים בו. הממוצע האמיתי באוכלוסייה הוא 174 ס"מ.', ['באיזה מנגנון ממוצע הגובה במדגם השלם יוצא מוטה כלפי מעלה?', 'מה עושה השלמה בממוצע לסטיית התקן ולמתאם?', 'באיזה מנגנון השלמה מבוססת רגרסיה על גיל מתקנת את ההטיה, ובאיזה לא?']);
  let mech = 'mnar', rate = .4, how = 'list'; const f = fig(280), info = el('div');
  S.setSeed(7); const N = 300, D = Array.from({ length: N }, () => { const age = 22 + 18 * S.rand(); const h = 174 + 7 * S.randn() - .25 * (age - 31); const m = Math.max(0, 6 + .35 * (h - 174) + 3 * S.randn()); return { age, h, m, u: S.rand(), e: S.randn() }; }); S.setSeed(Date.now() % 1e6);
  const sg = seg([['mcar', 'MCAR: במקרה'], ['mar', 'MAR: לפי גיל'], ['mnar', 'MNAR: נמוכים לא ממלאים']], mech, k => { mech = k; draw(); });
  const sh = seg([['list', 'מחיקה רשימתית'], ['mean', 'השלמה בממוצע'], ['reg', 'השלמה מרגרסיה על גיל']], how, k => { how = k; draw(); });
  const sr = slider({ label: 'שיעור חסר', min: 0, max: .8, step: .01, value: rate, show: v => Math.round(v * 100) + '%', on: v => { rate = v; draw(); } });
  function draw() {
    // propensity score per mechanism, then threshold to get desired rate
    const score = D.map(d => mech === 'mcar' ? d.u : mech === 'mar' ? (d.age - 22) / 18 + .35 * d.e : -(d.h - 174) / 7 + .5 * d.e);
    const cut = S.quantile(score, 1 - rate); const miss = D.map((d, i) => rate > 0 && score[i] >= cut);
    const obs = D.filter((d, i) => !miss[i]);
    let hs, ms = D.map(d => d.m), imputed = D.map(() => false);
    if (how === 'list') { hs = obs.map(d => d.h); ms = obs.map(d => d.m); }
    else if (how === 'mean') { const mh = S.mean(obs.map(d => d.h)); hs = D.map((d, i) => miss[i] ? (imputed[i] = true, mh) : d.h); }
    else { const fit = S.ols(obs.map(d => [d.age]), obs.map(d => d.h)); hs = D.map((d, i) => miss[i] ? (imputed[i] = true, fit.b[0] + fit.b[1] * d.age) : d.h); }
    const msUse = how === 'list' ? ms : D.map(d => d.m);
    f.draw((W, H) => { const A = axes(W, H, { x: [150, 198], y: [0, 16], xl: 'גובה (ס"מ)', yl: 'מאצ׳ים', xf: v => F(v, 0), yf: v => F(v, 0) }); let s = A.g;
      D.forEach((d, i) => { if (miss[i]) s += `<circle class="dot off" cx="${A.sx(d.h)}" cy="${A.sy(Math.min(16, d.m))}" r="3"/>`; });
      if (how !== 'list') D.forEach((d, i) => { if (imputed[i]) s += `<circle class="dot imp" cx="${A.sx(hs[i])}" cy="${A.sy(Math.min(16, d.m))}" r="3.2"/>`; });
      obs.forEach(d => { s += `<circle class="dot" cx="${A.sx(d.h)}" cy="${A.sy(Math.min(16, d.m))}" r="3"/>`; });
      s += `<line class="mu" x1="${A.sx(174)}" x2="${A.sx(174)}" y1="${A.m.t}" y2="${H - A.m.b}"/><line class="mu dash" x1="${A.sx(S.mean(hs))}" x2="${A.sx(S.mean(hs))}" y1="${A.m.t}" y2="${H - A.m.b}"/>`;
      return s + txt(W - A.m.r, A.m.t + 10, 'אפור: חסר (לא ידוע לחוקר) · ירוק: ערך שהושלם', 'tk', 'end'); });
    const fullR = S.cor(D.map(d => d.h), D.map(d => d.m)), r = S.cor(hs, msUse);
    info.innerHTML = readout([['ממוצע גובה', F(S.mean(hs), 1) + ' (אמיתי ' + F(S.mean(D.map(d => d.h)), 1) + ')', Math.abs(S.mean(hs) - S.mean(D.map(d => d.h))) > 1 ? 'bad' : 'ok'], ['SD גובה', F(S.sd(hs), 2) + ' (אמיתי ' + F(S.sd(D.map(d => d.h)), 2) + ')'], ['r(גובה, מאצ׳ים)', F(r, 3) + ' (אמיתי ' + F(fullR, 3) + ')'], ['n בניתוח', hs.length]]);
  }
  body.append(controls(sg, sr, sh), f.node, info); draw(); return card;
} };

/* ---------- U7: outliers & influence, transformations ---------- */
LABS.influence = { u: 7, t: 'חריגים ותצפיות משפיעות', make() {
  const { card, body } = labCard('גררו את הנקודה האדומה', 'חריג ב־Y עם מינוף נמוך כמעט לא מזיז את הקו. נקודה עם מינוף גבוה (רחוקה ב־X) יכולה לסובב אותו. Cook\'s D מודד את ההשפעה בפועל.', ['גררו את הנקודה לאמצע ה־X ולמעלה. כמה השתנה השיפוע?', 'עכשיו גררו אותה לקצה ה־X. מה קורה ל־Cook\'s D?', 'מתי מוצדק להוציא תצפית? מה צריך להחליט מראש?']);
  S.setSeed(11); const pts = Array.from({ length: 18 }, () => { const x = 2 + 6 * S.rand(); return [x, 3 + .6 * x + .9 * S.randn()]; }); S.setSeed(Date.now() % 1e6);
  pts.push([5, 12]); const K = pts.length - 1; let lastA = null; const f = fig(300), info = el('div');
  const X = [0, 14], Y = [0, 16];
  function draw() {
    const fitAll = S.ols(pts.map(p => [p[0]]), pts.map(p => p[1])), base = pts.slice(0, K), fitNo = S.ols(base.map(p => [p[0]]), base.map(p => p[1]));
    const n = pts.length, mx = S.mean(pts.map(p => p[0])), sxx = S.sum(pts.map(p => (p[0] - mx) ** 2)), hK = 1 / n + (pts[K][0] - mx) ** 2 / sxx, eK = fitAll.res[K], cook = eK * eK / (2 * fitAll.s2) * hK / (1 - hK) ** 2;
    const zy = (pts[K][1] - S.mean(pts.map(p => p[1]))) / S.sd(pts.map(p => p[1])), stud = eK / Math.sqrt(fitAll.s2 * (1 - hK));
    f.draw((W, H) => { const A = axes(W, H, { x: X, y: Y, xl: 'X', yl: 'Y', xf: v => F(v, 0), yf: v => F(v, 0) }); A.x = X; A.y = Y; lastA = A; let s = A.g;
      s += `<path class="cv ghost" d="${A.curve(x => fitNo.b[0] + fitNo.b[1] * x)}"/><path class="cv h1" d="${A.curve(x => fitAll.b[0] + fitAll.b[1] * x)}"/>`;
      base.forEach(p => { s += `<circle class="dot" cx="${A.sx(p[0])}" cy="${A.sy(p[1])}" r="4.5"/>`; });
      s += `<circle class="dot drag" cx="${A.sx(pts[K][0])}" cy="${A.sy(pts[K][1])}" r="9"/>`;
      return s + txt(W - A.m.r, A.m.t + 10, 'אפור: הקו בלי הנקודה', 'tk', 'end'); });
    info.innerHTML = readout([['שיפוע עם / בלי', F(fitAll.b[1], 3) + ' / ' + F(fitNo.b[1], 3), 'acc'], ['מינוף h', F(hK, 3), hK > 4 / n ? 'bad' : ''], ['שארית סטודנטית', F(stud, 2), Math.abs(stud) > 2.5 ? 'bad' : ''], ["Cook's D", F(cook, 3), cook > 4 / n ? 'bad' : ''], ['z של Y', F(zy, 2)]]) + `<p class="small muted">כללי אצבע נפוצים: |z| > 3 חריג; h > 2p/n מינוף גבוה; D > 4/n או D > 1 משפיע. ⟦cooks.distance(model)⟧, ⟦hatvalues(model)⟧ ב־R.</p>`;
    info.innerHTML = fmt(info.innerHTML);
  }
  dragScatter(f, () => lastA, pts, draw, i => i === K);
  body.append(f.node, info); draw(); return card;
} };

/* ---------- U7: transforms & standardization ---------- */
LABS.transform = { u: 7, t: 'טרנספורמציות, מירכוז ותקנון', make() {
  const { card, body } = labCard('מה משנה טרנספורמציה, ומה לא', 'זמני תגובה מוטים ימינה. בחרו טרנספורמציה והשוו צורה, ממוצע ומדד הטיה (skewness).', ['איזו טרנספורמציה לא משנה את הצורה בכלל?', 'אחרי log, האם ממוצע הלוג שווה ללוג של הממוצע?']);
  S.setSeed(3); const raw = Array.from({ length: 400 }, () => 250 + 150 * S.rexp() + 30 * S.randn()).map(v => Math.max(180, v)); S.setSeed(Date.now() % 1e6);
  let tr = 'none'; const f = fig(230), info = el('div');
  const T = { none: ['מקורי', v => v], center: ['מירכוז x − x̄', v => v - S.mean(raw)], z: ['תקנון z', v => (v - S.mean(raw)) / S.sd(raw)], log: ['log(x)', Math.log], sqrt: ['√x', Math.sqrt], inv: ['\u2066−1/x\u2069', v => -1000 / v] };
  const sg = seg(Object.entries(T).map(([k, v]) => [k, v[0]]), tr, k => { tr = k; draw(); });
  const skew = a => { const m = S.mean(a), s = S.sd(a), n = a.length; return S.sum(a.map(x => ((x - m) / s) ** 3)) / n; };
  function draw() {
    const d = raw.map(T[tr][1]), lo = Math.min(...d), hi = Math.max(...d), pad = (hi - lo) * .05;
    const h = hist(d, lo - pad, hi + pad, 40), mx = Math.max(...h.c);
    f.draw((W, H) => { const A = axes(W, H, { x: [lo - pad, hi + pad], y: [0, mx * 1.1], noY: true, xl: T[tr][0] }); return A.g + histBars(A, h, c => c, 'bar pop') + `<line class="mu" x1="${A.sx(S.mean(d))}" x2="${A.sx(S.mean(d))}" y1="${A.m.t}" y2="${H - A.m.b}"/><line class="mu dash" x1="${A.sx(S.median(d))}" x2="${A.sx(S.median(d))}" y1="${A.m.t}" y2="${H - A.m.b}"/>`; });
    info.innerHTML = readout([['ממוצע', F(S.mean(d), 2)], ['חציון', F(S.median(d), 2)], ['SD', F(S.sd(d), 2)], ['Skewness', F(skew(d), 2), Math.abs(skew(d)) > 1 ? 'bad' : Math.abs(skew(d)) < .5 ? 'ok' : 'amb']]) + `<p class="small muted">קו מלא: ממוצע. מקווקו: חציון. מירכוז ותקנון הם טרנספורמציות ליניאריות: הם מזיזים ומותחים את הציר אבל לא משנים צורה, הטיה או מתאמים.</p>`;
  }
  body.append(controls(sg), f.node, info); draw(); return card;
} };

/* ---------- U8: least squares by hand ---------- */
LABS.ols = { u: 8, t: 'ריבועים פחותים: הקו שלכם מול OLS', make() {
  const { card, body } = labCard('מצאו בעצמכם את קו הרגרסיה', 'הזיזו חותך ושיפוע ונסו להקטין את סכום ריבועי השאריות (SSE). הריבועים על הגרף הם השאריות בריבוע. אפשר גם לגרור נקודות.', ['האם הקו של OLS עובר תמיד דרך (x̄, ȳ)? בדקו.', 'מה יחס בין R² למתאם r ברגרסיה פשוטה?']);
  S.setSeed(21); const pts = Array.from({ length: 12 }, () => { const x = 1 + 8 * S.rand(); return [x, 2 + .8 * x + 1.2 * S.randn()]; }); S.setSeed(Date.now() % 1e6);
  let b0 = 1, b1 = 1, sq = true, lastA = null; const f = fig(320), info = el('div');
  const s0 = slider({ label: 'חותך b₀', min: -4, max: 8, step: .05, value: b0, on: v => { b0 = v; draw(); } });
  const s1 = slider({ label: 'שיפוע b₁', min: -1, max: 2.5, step: .01, value: b1, on: v => { b1 = v; draw(); } });
  const X = [0, 10], Y = [0, 12];
  function draw() {
    const fit = S.ols(pts.map(p => [p[0]]), pts.map(p => p[1])), sse = S.sum(pts.map(p => (p[1] - b0 - b1 * p[0]) ** 2));
    f.draw((W, H) => { const A = axes(W, H, { x: X, y: Y, xl: 'X', yl: 'Y', xf: v => F(v, 0), yf: v => F(v, 0) }); A.x = X; A.y = Y; lastA = A; let s = A.g;
      if (sq) pts.forEach(p => { const yh = b0 + b1 * p[0], e = p[1] - yh, side = Math.abs(A.sy(p[1]) - A.sy(yh)); s += `<rect class="sq" x="${A.sx(p[0])}" y="${Math.min(A.sy(p[1]), A.sy(yh))}" width="${side}" height="${side}"/>`; });
      s += `<path class="cv ghost" d="${A.curve(x => fit.b[0] + fit.b[1] * x)}"/><path class="cv h1" d="${A.curve(x => b0 + b1 * x)}"/>`;
      pts.forEach(p => { s += `<line class="res" x1="${A.sx(p[0])}" x2="${A.sx(p[0])}" y1="${A.sy(p[1])}" y2="${A.sy(b0 + b1 * p[0])}"/><circle class="dot drag2" cx="${A.sx(p[0])}" cy="${A.sy(p[1])}" r="5"/>`; });
      return s; });
    const r = S.cor(pts.map(p => p[0]), pts.map(p => p[1]));
    info.innerHTML = readout([['SSE שלכם', F(sse, 2), 'acc'], ['SSE מינימלי (OLS)', F(fit.SSE, 2)], ['OLS', `ŷ = ${F(fit.b[0])} + ${F(fit.b[1])}x`], ['R²', F(fit.R2, 3)], ['r²', F(r * r, 3)]]);
  }
  dragScatter(f, () => lastA, pts, draw);
  const r = el('div', { class: 'row' }); r.append(btn('הצג פתרון OLS', () => { const fit = S.ols(pts.map(p => [p[0]]), pts.map(p => p[1])); b0 = fit.b[0]; b1 = fit.b[1]; s0.set(b0); s1.set(b1); draw(); }, 'btn sm'), btn('ריבועים: הצג/הסתר', () => { sq = !sq; draw(); }));
  body.append(controls(s0, s1, r), f.node, info); draw(); return card;
} };

/* ---------- U8: unique vs shared variance ---------- */
LABS.shared = { u: 8, t: 'תרומה ייחודית ומשותפת, מולטיקולינאריות', make() {
  const { card, body } = labCard('שני מנבאים: מה כל אחד מוסיף', 'קבעו את שלושת המתאמים. הפס מחלק את השונות של Y: תרומה ייחודית של X1 (sr₁²), של X2 (sr₂²), החלק המשותף, והשונות שלא הוסברה. מתחת: 40 מדגמים של 60 נבדקים מאותה אוכלוסייה, וכמה β₁ ו־β₂ קופצים ביניהם.', ['העלו את r₁₂ ל־0.9 (VIF ≈ 5.3). מה קורה ל־sr² של כל מנבא, ולפיזור של β₁ בין המדגמים?', 'מצאו מצב שבו החלק "המשותף" שלילי. זו סופרסיה: X2 מנקה רעש מ־X1.', 'האם β₁ יכול להיות שלילי כש־r₁y חיובי?']);
  const r = { r1: .5, r2: .4, r12: .3 }, LBL = { r1: 'r(X1, Y)', r2: 'r(X2, Y)', r12: 'r(X1, X2)' };
  const box = el('div'), info = el('div'), note = el('p', { class: 'small amb', role: 'status' }), f = fig(170), cap = el('p', { class: 'small muted' });
  const range = (x, y) => { const c = x * y, h = Math.sqrt((1 - x * x) * (1 - y * y)); return [c - h * .98, c + h * .98]; };
  const sl = {};
  const setR = (k, v) => {
    const o = k === 'r1' ? [r.r2, r.r12] : k === 'r2' ? [r.r1, r.r12] : [r.r1, r.r2], [lo, hi] = range(o[0], o[1]), c = Math.min(hi, Math.max(lo, v));
    r[k] = c;
    if (Math.abs(c - v) > 1e-9) { sl[k].set(+c.toFixed(2)); note.textContent = `${LBL[k]} נעצר ב־${F(c, 2)}. עם שני המתאמים האחרים, ערך קיצוני יותר בלתי אפשרי מתמטית: אם X1 ו־X2 כמעט זהים, הם לא יכולים להיות קשורים ל־Y בצורה שונה מאוד. כדי להמשיך, שנו קודם מתאם אחר.`; }
    else note.textContent = '';
    draw();
  };
  ['r1', 'r2', 'r12'].forEach(k => { sl[k] = slider({ label: LBL[k], min: -.95, max: .95, step: .01, value: r[k], on: v => setR(k, v) }); });
  function sims() {
    const { r1, r2, r12 } = r, L22 = Math.sqrt(1 - r12 * r12), L32 = (r2 - r12 * r1) / L22, L33 = Math.sqrt(Math.max(1e-9, 1 - r1 * r1 - L32 * L32)), n = 60, out = [];
    S.setSeed(4242);
    for (let s = 0; s < 40; s++) {
      const X = [], y = [];
      for (let i = 0; i < n; i++) { const z1 = S.randn(), z2 = S.randn(), z3 = S.randn(); X.push([z1, r12 * z1 + L22 * z2]); y.push(r1 * z1 + L32 * z2 + L33 * z3); }
      const sx1 = S.sd(X.map(v => v[0])), sx2 = S.sd(X.map(v => v[1])), sy = S.sd(y), fit = S.ols(X, y);
      if (fit) out.push([fit.b[1] * sx1 / sy, fit.b[2] * sx2 / sy]);
    }
    S.setSeed(Date.now() % 1e6); return out;
  }
  function draw() {
    const { r1, r2, r12 } = r;
    const B1 = (r1 - r2 * r12) / (1 - r12 * r12), B2 = (r2 - r1 * r12) / (1 - r12 * r12), R2 = B1 * r1 + B2 * r2;
    const sr1 = (r1 - r2 * r12) / Math.sqrt(1 - r12 * r12), sr2 = (r2 - r1 * r12) / Math.sqrt(1 - r12 * r12), u1 = sr1 * sr1, u2 = sr2 * sr2, com = R2 - u1 - u2;
    const tot = u1 + Math.max(0, com) + u2 + (1 - R2), pc = v => Math.max(0, v / tot * 100), vif = 1 / (1 - r12 * r12);
    box.innerHTML = `<div class="stackbar"><div class="u1" style="width:${pc(u1)}%"><span>X1</span></div><div class="cm" style="width:${pc(com)}%"><span>משותף</span></div><div class="u2" style="width:${pc(u2)}%"><span>X2</span></div><div class="un" style="width:${pc(1 - R2)}%"><span>לא מוסבר</span></div></div>${com < -.001 ? `<p class="small amb">החלק המשותף שלילי (${F(com, 3)}): סופרסיה. R² גדול מסכום התרומות הייחודיות, ולכן הפס מציג רק את התרומות עצמן.</p>` : ''}`;
    const sm = sims(), b1s = sm.map(v => v[0]), b2s = sm.map(v => v[1]), all = [...b1s, ...b2s, B1, B2, 0];
    const lo = Math.min(...all) - .1, hi = Math.max(...all) + .1;
    f.draw((W, H) => { const A = axes(W, H, { x: [lo, hi], y: [-.7, 1.7], noY: true, noGrid: true, xl: 'β המשוער בכל מדגם', m: { l: 54 } }); let s = A.g + `<line class="gl2" x1="${A.sx(0)}" x2="${A.sx(0)}" y1="${A.m.t}" y2="${H - A.m.b}"/>`;
      [[b1s, 1, 'gA', B1, 'β₁'], [b2s, 0, 'gB', B2, 'β₂']].forEach(([arr, row, c, tr, lab]) => { s += arr.map((v, i) => `<circle class="dot ${c}" cx="${A.sx(v)}" cy="${A.sy(row) + ((i * 7) % 13 - 6)}" r="3.5" opacity=".75"/>`).join('') + `<line class="mk" x1="${A.sx(tr)}" x2="${A.sx(tr)}" y1="${A.sy(row) - 14}" y2="${A.sy(row) + 14}"/>` + txt(8, A.sy(row) + 4, lab, 'lb', 'start'); });
      return s; });
    cap.innerHTML = `כל נקודה היא β ממדגם אחר של 60 נבדקים מאותה אוכלוסייה; הקו הוורוד הוא הערך האמיתי. SD של β₁ בין המדגמים: <b>${F(S.sd(b1s), 3)}</b>. ככל ש־r₁₂ קרוב ל־±1, הנקודות מתפזרות יותר, גם כש־R² לא משתנה: זה מה ש־VIF מודד.`;
    info.innerHTML = readout([['β₁', F(B1, 3), 'acc'], ['β₂', F(B2, 3), 'acc'], ['R²', F(R2, 3)], ['sr₁²', F(u1, 3)], ['sr₂²', F(u2, 3)], ['VIF', F(vif, 2), vif > 5 ? 'bad' : ''], ['SE מוכפל פי', F(Math.sqrt(vif), 2), vif > 5 ? 'bad' : '']]) + fmt(`<p class="small muted">⟦β₁ = (r₁y − r₂y·r₁₂) / (1 − r₁₂²)⟧ · ⟦sr₁ = (r₁y − r₂y·r₁₂) / √(1 − r₁₂²)⟧ · ⟦VIF = 1/(1 − r₁₂²)⟧ (עם שני מנבאים)</p>`);
  }
  body.append(controls(sl.r1, sl.r2, sl.r12), note, box, info, f.node, cap); draw(); return card;
} };

/* ---------- U9: dummy vs effect coding ---------- */
LABS.coding = { u: 9, t: 'קידוד דמה, קידוד אפקט וקונטרסטים', make() {
  const { card, body } = labCard('אותו מודל, מקדמים שונים', 'שלוש קבוצות. הזיזו את ממוצעי הקבוצות וראו איך כל שיטת קידוד מתרגמת אותם למקדמים. ההתאמה (R², התחזיות) זהה בכל הקידודים.', ['בקידוד דמה, מה קורה ל־b₁ אם משנים רק את ממוצע קבוצת הייחוס?', 'בקידוד אפקט, למה אין מקדם לקבוצה השלישית?']);
  let m = [10, 14, 7]; const names = ['ביקורת', 'תרגול', 'הסבר']; const f = fig(220), tbl = el('div', { class: 'scroll' });
  const sls = m.map((v, i) => slider({ label: 'ממוצע ' + names[i], min: 0, max: 20, step: .5, value: v, show: x => F(x, 1), on: x => { m[i] = x; draw(); } }));
  function draw() {
    const gm = S.mean(m);
    f.draw((W, H) => { const A = axes(W, H, { x: [0, 3], y: [0, 20], xt: [], yl: 'Y', yf: v => F(v, 0), m: { b: 30 } }); let s = A.g + `<line class="mu dash" x1="${A.m.l}" x2="${W - A.m.r}" y1="${A.sy(gm)}" y2="${A.sy(gm)}"/>` + txt(W - A.m.r, A.sy(gm) - 5, 'ממוצע הממוצעים', 'tk', 'end');
      m.forEach((v, i) => { const x0 = A.sx(i + .2), x1 = A.sx(i + .8); s += `<rect class="bar ${i ? 'smp' : 'pop'}" x="${x0}" y="${A.sy(v)}" width="${x1 - x0}" height="${A.sy(0) - A.sy(v)}"/>` + txt((x0 + x1) / 2, H - 10, names[i], 'tk'); });
      return s; });
    tbl.innerHTML = `<table class="t"><tr><th>מקדם</th><th>קידוד דמה (ייחוס: ביקורת)</th><th>קידוד אפקט (−1 לקבוצה האחרונה)</th></tr>
      <tr><td>b₀ (חותך)</td><td class="num">${F(m[0])}</td><td class="num">${F(gm)}</td></tr>
      <tr><td>b₁</td><td class="num">${F(m[1] - m[0])}</td><td class="num">${F(m[0] - gm)}</td></tr>
      <tr><td>b₂</td><td class="num">${F(m[2] - m[0])}</td><td class="num">${F(m[1] - gm)}</td></tr>
      <tr><td>פירוש</td><td>b₀ = ממוצע הייחוס, bⱼ = הפרש מקבוצת הייחוס</td><td>b₀ = ממוצע הממוצעים, bⱼ = סטייה של הקבוצה ממנו</td></tr></table>`;
  }
  body.append(controls(...sls), f.node, tbl, rcode(`d$group <- factor(d$group, levels = c("control", "practice", "explain"))\n\n# dummy (treatment) coding - the default in R\ncontrasts(d$group) <- contr.treatment(3)\ncoef(lm(y ~ group, data = d))\n\n# effect (sum) coding\ncontrasts(d$group) <- contr.sum(3)\ncoef(lm(y ~ group, data = d))\n\n# planned contrast: control vs. both treatments\ncontrasts(d$group) <- cbind(c(-2, 1, 1), c(0, -1, 1))\nsummary(lm(y ~ group, data = d))`, 'אותו מודל, שלושה קידודים')); draw(); return card;
} };

/* ---------- U9: interaction & simple slopes ---------- */
LABS.interact = { u: 9, t: 'אינטראקציה, שיפועים פשוטים ומירכוז', make() {
  const { card, body } = labCard('Y = b₀ + b₁X + b₂Z + b₃XZ', 'X: שעות לימוד (0–10). Z: חרדה מבחינות (סולם 20–80, ממוצע 50, SD 10). הקווים הם השיפועים הפשוטים של X ב־Z = −1SD, ממוצע ו־+1SD.', ['כש־b₃ = 0, מה קורה לקווים?', 'בלי מירכוז, מה המשמעות של b₁? באיזה ערך של Z הוא מתאר את השיפוע?', 'מרכזו את Z. איזה מקדם משתנה, ואיזה נשאר זהה?']);
  let b1c = .8, b2c = -.05, b3 = -.03, cen = false; const f = fig(290), info = el('div');
  const s1 = slider({ label: 'שיפוע X כש־Z בממוצע', min: -1, max: 2, step: .05, value: b1c, on: v => { b1c = v; draw(); } });
  const s2 = slider({ label: 'אפקט Z כש־X = 0', min: -.2, max: .2, step: .005, value: b2c, show: v => F(v, 3), on: v => { b2c = v; draw(); } });
  const s3 = slider({ label: 'b₃ אינטראקציה', min: -.08, max: .08, step: .002, value: b3, show: v => F(v, 3), on: v => { b3 = v; draw(); } });
  const tg = seg([['raw', 'Z גולמי'], ['c', 'Z ממורכז']], 'raw', k => { cen = k === 'c'; draw(); });
  function draw() {
    // model in centered terms: Y = c0 + b1c*(X-5)... keep X raw, Z centered at 50: Y = 6 + b1c*X + b2c*(Z-50) + b3*X*(Z-50)  (b2c defined at X=0 here)
    const c0 = 6, Yf = (x, z) => c0 + b1c * x + b2c * (z - 50) + b3 * x * (z - 50);
    // raw-Z coefficients: expand
    const raw = { b0: c0 - 50 * b2c, b1: b1c - 50 * b3, b2: b2c, b3 };
    const cc = { b0: c0, b1: b1c, b2: b2c, b3 };
    const cf = cen ? cc : raw;
    f.draw((W, H) => { const A = axes(W, H, { x: [0, 10], y: [0, 20], xl: 'שעות לימוד X', yl: 'ציון Y', xf: v => F(v, 0), yf: v => F(v, 0) }); let s = A.g;
      [[40, 'Z = 40 (−1SD)', 'h0'], [50, 'Z = 50', 'ghost2'], [60, 'Z = 60 (+1SD)', 'h1']].forEach(([z, l, c]) => { s += `<path class="cv ${c}" d="${A.curve(x => Yf(x, z), 0, 10)}"/>` + txt(A.sx(10) - 4, A.sy(Math.max(1, Math.min(19, Yf(10, z)))) - 6, l, 'tk', 'end'); });
      return s; });
    const ss = z => b1c + b3 * (z - 50);
    info.innerHTML = readout([['b₀', F(cf.b0, 2)], ['b₁ (X)', F(cf.b1, 3), 'acc'], ['b₂ (Z)', F(cf.b2, 3)], ['b₃ (X×Z)', F(cf.b3, 3)]]) + readout([['שיפוע ב־Z = 40', F(ss(40), 3)], ['ב־Z = 50', F(ss(50), 3)], ['ב־Z = 60', F(ss(60), 3)]]) + `<p class="small muted">${cen ? 'Z ממורכז: b₁ הוא השיפוע של X אצל מי שבחרדה ממוצעת.' : 'Z גולמי: b₁ הוא השיפוע של X כש־Z = 0, ערך שלא קיים בסולם 20–80. b₃ זהה בשני המצבים.'}</p>`;
  }
  body.append(controls(s1, s2, s3, tg), f.node, info, rcode(`d$anx_c <- d$anxiety - mean(d$anxiety)\nfit <- lm(score ~ hours * anx_c, data = d)\nsummary(fit)\n\n# simple slopes at -1SD, mean, +1SD\nlibrary(interactions)\nsim_slopes(fit, pred = hours, modx = anx_c)\ninteract_plot(fit, pred = hours, modx = anx_c)`)); draw(); return card;
} };

/* ---------- U10: overfitting & CV ---------- */
LABS.overfit = { u: 10, t: 'התאמת יתר ו־Cross-Validation', make() {
  const { card, body } = labCard('דרגת הפולינום מול שגיאת הכללה', '20 תצפיות אימון (כחולות) ממודל אמיתי עקום עם רעש. ככל שהמודל מורכב יותר, שגיאת האימון יורדת תמיד. שגיאת המבחן (על 300 תצפיות חדשות) ושגיאת ה־CV מגלות מתי זה כבר שינון.', ['באיזו דרגה שגיאת המבחן מינימלית?', 'האם CV בוחר דרגה קרובה לזו שממזערת את שגיאת המבחן?', 'הגדילו n. מה קורה לפער בין אימון למבחן?']);
  let deg = 3, n = 20, K = 5, seed = 5; const f1 = fig(250), f2 = fig(210), info = el('div');
  const sd = slider({ label: 'דרגת פולינום', min: 1, max: 12, step: 1, value: deg, show: v => v, on: v => { deg = v; draw(); } });
  const sn = slider({ label: 'n אימון', min: 12, max: 120, step: 1, value: n, show: v => v, on: v => { n = v; gen(); } });
  const sk = seg([['5', '5-fold'], ['10', '10-fold'], ['0', 'LOOCV']], '5', k => { K = +k; draw(); });
  const truth = x => Math.sin(2.2 * x) + .5 * x;
  let tr = [], te = [];
  const feats = (x, d) => Array.from({ length: d }, (_, j) => (x / 1.5) ** (j + 1));
  const fitPoly = (P, d) => S.ols(P.map(p => feats(p[0], d)), P.map(p => p[1]), 1e-6);
  const pred = (b, x) => b.b[0] + feats(x, b.b.length - 1).reduce((s, v, j) => s + v * b.b[j + 1], 0);
  const mse = (b, P) => S.mean(P.map(p => (p[1] - pred(b, p[0])) ** 2));
  function gen() { S.setSeed(seed * 97 + n); tr = Array.from({ length: n }, () => { const x = -1.5 + 3 * S.rand(); return [x, truth(x) + .45 * S.randn()]; }); te = Array.from({ length: 300 }, () => { const x = -1.5 + 3 * S.rand(); return [x, truth(x) + .45 * S.randn()]; }); S.setSeed(Date.now() % 1e6); draw(); }
  function cv(d) { const k = K || n, idx = Array.from({ length: n }, (_, i) => i), errs = []; for (let f = 0; f < k; f++) { const test = idx.filter(i => i % k === f), train = idx.filter(i => i % k !== f); const b = fitPoly(train.map(i => tr[i]), d); if (!b) return NaN; errs.push(...test.map(i => (tr[i][1] - pred(b, tr[i][0])) ** 2)); } return S.mean(errs); }
  function draw() {
    const b = fitPoly(tr, deg);
    f1.draw((W, H) => { const A = axes(W, H, { x: [-1.5, 1.5], y: [-2.5, 2.5], xl: 'x', yl: 'y', yf: v => F(v, 0) }); let s = A.g + te.slice(0, 120).map(p => `<circle class="dot off" cx="${A.sx(p[0])}" cy="${A.sy(p[1])}" r="2"/>`).join('');
      s += `<path class="cv ghost" d="${A.curve(truth)}"/><path class="cv h1" d="${A.curve(x => pred(b, x), -1.5, 1.5, 300)}"/>` + tr.map(p => `<circle class="dot" cx="${A.sx(p[0])}" cy="${A.sy(p[1])}" r="4"/>`).join(''); return s; });
    const rows = Array.from({ length: 12 }, (_, i) => { const bb = fitPoly(tr, i + 1); return [i + 1, mse(bb, tr), mse(bb, te), cv(i + 1)]; });
    const lg = v => Math.log10(Math.max(1e-3, v)), vals = rows.flatMap(r => [r[1], r[2], r[3]]).filter(isFinite), ylo = Math.floor(lg(Math.min(...vals)) * 2) / 2, yhi = Math.min(2, Math.ceil(lg(Math.max(...vals)) * 2) / 2);
    f2.draw((W, H) => { const A = axes(W, H, { x: [1, 12], y: [ylo, yhi], xl: 'דרגה (מורכבות)', yl: 'MSE (סקאלה לוגריתמית)', xt: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], xf: v => F(v, 0), yf: v => F(10 ** v, v < 0 ? 2 : 1) }); let s = A.g; const line = (j, c) => `<path class="cv ${c}" d="${rows.map((r, i) => (i ? 'L' : 'M') + A.sx(r[0]) + ',' + A.sy(Math.min(yhi, lg(r[j])))).join('')}"/>`;
      s += line(1, 'h0') + line(2, 'h1') + line(3, 'amb') + `<line class="crit" x1="${A.sx(deg)}" x2="${A.sx(deg)}" y1="${A.m.t}" y2="${H - A.m.b}"/>`;
      return s; });
    const best = rows.reduce((a, r) => r[2] < a[2] ? r : a), bestCV = rows.reduce((a, r) => r[3] < a[3] ? r : a);
    info.innerHTML = readout([['MSE אימון', F(rows[deg - 1][1], 3)], ['MSE מבחן', F(rows[deg - 1][2], 3), 'acc'], ['MSE ב־CV', F(rows[deg - 1][3], 3)], ['הדרגה הטובה (מבחן)', best[0]], ['הדרגה ש־CV בוחר', bestCV[0]]]);
  }
  body.append(controls(sd, sn, sk, btn('נתונים חדשים', () => { seed++; gen(); }, 'btn sm')), f1.node, f2.node, el('div', { class: 'legend' }, '<span><i style="background:var(--ink)"></i>שגיאת אימון</span><span><i style="background:var(--mg)"></i>שגיאת מבחן (נתונים חדשים)</span><span><i style="background:var(--br)"></i>שגיאת CV</span><span>קו מקווקו: הדרגה שבחרתם</span>'), info); gen(); return card;
} };

/* ---------- U11: regularization paths ---------- */
LABS.lasso = { u: 11, t: 'Ridge, LASSO ו־Elastic Net', make() {
  const { card, body } = labCard('מסלולי מקדמים כפונקציה של λ', '8 מנבאים מתוקננים, 3 מהם באמת קשורים ל־Y (X1–X3). שניים מהם (X1, X4) מתואמים מאוד. הזיזו את λ וצפו מי נעלם.', ['ב־LASSO, באיזה סדר המקדמים מתאפסים?', 'ב־Ridge, האם מקדם כלשהו מגיע בדיוק ל־0?', 'מה עושה Ridge לשני מנבאים מתואמים מאוד, לעומת LASSO?']);
  let alpha = 1, li = 20; const NL = 40; const f1 = fig(260), f2 = fig(190), info = el('div');
  S.setSeed(99); const n = 80, p = 8, trueB = [1, -.7, .5, 0, 0, 0, 0, 0];
  const Xr = Array.from({ length: n }, () => { const z = Array.from({ length: p }, () => S.randn()); z[3] = .9 * z[0] + Math.sqrt(1 - .81) * z[3]; return z; });
  const yr = Xr.map(r => r.reduce((s, v, j) => s + v * trueB[j], 0) + 1.2 * S.randn()); S.setSeed(Date.now() % 1e6);
  const stdz = (M) => { const mu = M[0].map((_, j) => S.mean(M.map(r => r[j]))), sd = M[0].map((_, j) => Math.sqrt(S.mean(M.map(r => (r[j] - mu[j]) ** 2)))); return M.map(r => r.map((v, j) => (v - mu[j]) / sd[j])); };
  const X = stdz(Xr), ym = S.mean(yr), y = yr.map(v => v - ym);
  const lams = Array.from({ length: NL }, (_, i) => Math.exp(Math.log(1.2) + (Math.log(.002) - Math.log(1.2)) * i / (NL - 1)));
  let paths = [], cvErr = [];
  const sg = seg([['1', 'LASSO (α = 1)'], ['0.5', 'Elastic Net (α = .5)'], ['0', 'Ridge (α = 0)']], '1', k => { alpha = +k; compute(); });
  const sl = slider({ label: 'log λ', min: 0, max: NL - 1, step: 1, value: li, show: v => F(Math.log(lams[v]), 2), on: v => { li = v; draw(); } });
  function compute() {
    const a = alpha, sc = a === 0 ? 1 : 1; // same grid
    paths = lams.map(l => S.enet(X, y, l * sc, a, 300));
    const K = 5; cvErr = lams.map(l => { const e = []; for (let f = 0; f < K; f++) { const tri = [], tei = []; for (let i = 0; i < n; i++) (i % K === f ? tei : tri).push(i); const b = S.enet(tri.map(i => X[i]), tri.map(i => y[i]), l, a, 200); tei.forEach(i => e.push((y[i] - X[i].reduce((s, v, j) => s + v * b[j], 0)) ** 2)); } return [S.mean(e), S.sd(e) / Math.sqrt(e.length)]; });
    draw();
  }
  function draw() {
    const ll = lams.map(Math.log), lo = Math.min(...ll), hi = Math.max(...ll);
    f1.draw((W, H) => { const A = axes(W, H, { x: [hi, lo], y: [-1, 1.2], xl: 'log λ (ענישה חזקה ← חלשה)', yl: 'מקדם', xf: v => F(v, 1) }); let s = A.g + `<line class="gl2" x1="${A.m.l}" x2="${W - A.m.r}" y1="${A.sy(0)}" y2="${A.sy(0)}"/>`;
      for (let j = 0; j < p; j++) { s += `<path class="cv ${j < 3 ? 'p' + j : 'pn'}" d="${paths.map((b, i) => (i ? 'L' : 'M') + A.sx(ll[i]).toFixed(1) + ',' + A.sy(b[j]).toFixed(1)).join('')}"/>`; const last = paths[NL - 1][j]; s += txt(A.sx(lo) + 4, A.sy(last) + 4, 'X' + (j + 1), 'tk', 'start'); }
      s += `<line class="crit" x1="${A.sx(ll[li])}" x2="${A.sx(ll[li])}" y1="${A.m.t}" y2="${H - A.m.b}"/>`; return s; });
    const mn = cvErr.reduce((a, e, i) => e[0] < cvErr[a][0] ? i : a, 0), se1 = cvErr.findIndex(e => e[0] <= cvErr[mn][0] + cvErr[mn][1]);
    f2.draw((W, H) => { const ys = cvErr.map(e => e[0]); const A = axes(W, H, { x: [hi, lo], y: [Math.min(...ys) * .9, Math.max(...ys) * 1.05], xl: 'log λ', yl: 'MSE ב־CV', xf: v => F(v, 1) }); return A.g + `<path class="cv amb" d="${cvErr.map((e, i) => (i ? 'L' : 'M') + A.sx(ll[i]) + ',' + A.sy(e[0])).join('')}"/><line class="crit" x1="${A.sx(ll[li])}" x2="${A.sx(ll[li])}" y1="${A.m.t}" y2="${H - A.m.b}"/><circle class="dot big" cx="${A.sx(ll[mn])}" cy="${A.sy(cvErr[mn][0])}" r="5"/><circle class="dot" cx="${A.sx(ll[se1])}" cy="${A.sy(cvErr[se1][0])}" r="5"/>` + txt(A.sx(ll[mn]), A.sy(cvErr[mn][0]) + 18, 'min', 'tk') + txt(A.sx(ll[se1]), A.sy(cvErr[se1][0]) - 10, '1SE', 'tk'); });
    const b = paths[li];
    info.innerHTML = `<div class="scroll"><table class="t"><tr><th></th>${b.map((_, j) => `<th>X${j + 1}</th>`).join('')}</tr><tr><td>אמיתי</td>${trueB.map(v => `<td class="num">${F(v, 2)}</td>`).join('')}</tr><tr><td>באומדן</td>${b.map(v => `<td class="num ${Math.abs(v) < 1e-6 ? 'muted' : ''}">${Math.abs(v) < 1e-6 ? '0' : F(v, 2)}</td>`).join('')}</tr></table></div>` + readout([['λ', F(lams[li], 3)], ['מקדמים ≠ 0', b.filter(v => Math.abs(v) > 1e-6).length], ['MSE ב־CV', F(cvErr[li][0], 3), 'acc']]);
  }
  body.append(controls(sg, sl), f1.node, f2.node, info, rcode(`library(glmnet)\nX <- scale(as.matrix(d[, predictors]))   # glmnet also standardizes by default\ny <- d$y\ncv <- cv.glmnet(X, y, alpha = 1, nfolds = 10)   # alpha = 0 ridge, 1 LASSO\nplot(cv)\ncv$lambda.min; cv$lambda.1se\ncoef(cv, s = "lambda.1se")\nplot(glmnet(X, y, alpha = 1), xvar = "lambda")`)); compute(); return card;
} };

/* ---------- U12: logistic curve ---------- */
LABS.logit = { u: 12, t: 'הפונקציה הלוגיסטית ויחס הסיכויים', make() {
  const { card, body } = labCard('הסתברות לעבור מבחן לפי שעות לימוד', 'logit(p) = b₀ + b₁x. הזיזו את המקדמים, או בקשו את אומדן הנראות המרבית (MLE). הנקודות הן תלמידים (1 = עבר).', ['מה קורה לעקומה כש־b₁ = 0?', 'אם b₁ = 0.7, פי כמה גדלים ה־odds עם כל שעה? האם ההסתברות גדלה פי אותו מספר?', 'באיזה x ההסתברות היא בדיוק 0.5?']);
  S.setSeed(8); const pts = Array.from({ length: 40 }, () => { const x = 10 * S.rand(); return [x, S.rand() < S.logistic(-3.5 + .75 * x) ? 1 : 0]; }); S.setSeed(Date.now() % 1e6);
  let b0 = -2, b1 = .5, x0 = 5; const f = fig(280), info = el('div');
  const s0 = slider({ label: 'b₀', min: -8, max: 4, step: .05, value: b0, on: v => { b0 = v; draw(); } });
  const s1 = slider({ label: 'b₁', min: -1, max: 2.5, step: .01, value: b1, on: v => { b1 = v; draw(); } });
  const sx = slider({ label: 'x לחישוב', min: 0, max: 10, step: .1, value: x0, show: v => F(v, 1), on: v => { x0 = v; draw(); } });
  function draw() {
    const ll = S.sum(pts.map(([x, y]) => { const p = S.logistic(b0 + b1 * x); return y ? Math.log(p) : Math.log(1 - p); }));
    f.draw((W, H) => { const A = axes(W, H, { x: [0, 10], y: [-.05, 1.05], xl: 'שעות לימוד', yl: 'P(עבר)', xf: v => F(v, 0), yt: [0, .25, .5, .75, 1] }); let s = A.g;
      pts.forEach(([x, y], i) => { s += `<circle class="dot ${y ? 'gB' : 'gA'}" cx="${A.sx(x)}" cy="${A.sy(y + (y ? -.02 : .02) * ((i % 3) - 1))}" r="4"/>`; });
      s += `<path class="cv h1" d="${A.curve(x => S.logistic(b0 + b1 * x), 0, 10)}"/>`;
      const p = S.logistic(b0 + b1 * x0); s += `<line class="crit" x1="${A.sx(x0)}" x2="${A.sx(x0)}" y1="${A.sy(0)}" y2="${A.sy(p)}"/><line class="crit" x1="${A.m.l}" x2="${A.sx(x0)}" y1="${A.sy(p)}" y2="${A.sy(p)}"/><circle class="dot big" cx="${A.sx(x0)}" cy="${A.sy(p)}" r="6"/>`; return s; });
    const z = b0 + b1 * x0, p = S.logistic(z), odds = p / (1 - p);
    info.innerHTML = readout([['logit = b₀ + b₁x', F(z, 2)], ['odds = e^logit', F(odds, 3)], ['p = odds/(1+odds)', F(p, 3), 'acc'], ['OR = e^b₁', F(Math.exp(b1), 3), 'acc'], ['p = .5 ב־x =', b1 ? F(-b0 / b1, 2) : '—'], ['log-likelihood', F(ll, 2)]]);
  }
  const fit = () => { const b = S.logit(pts.map(p => [p[0]]), pts.map(p => p[1])); b0 = b[0]; b1 = b[1]; s0.set(b0); s1.set(b1); draw(); };
  body.append(controls(s0, s1, sx, btn('אומדן MLE', fit, 'btn sm')), f.node, info, rcode(`fit <- glm(passed ~ hours, family = binomial, data = d)\nsummary(fit)\nexp(coef(fit))             # odds ratios\nexp(confint(fit))          # CI for OR\npredict(fit, newdata = data.frame(hours = 5), type = "response")`)); draw(); return card;
} };

/* ---------- U12: classification, ROC ---------- */
LABS.roc = { u: 12, t: 'סף סיווג, מטריצת בלבול ו־ROC', make() {
  const { card, body } = labCard('מאותו מודל, ספים שונים', 'התפלגות הציון של המודל אצל מי שבאמת חיובי (ורוד) ושלילי (חום). כל סף נותן נקודה אחת על עקומת ה־ROC.', ['מה קורה לרגישות ולסגוליות כשמורידים את הסף?', 'שיעור החיוביים יורד ל־5%. מה קורה ל־precision באותו סף? ול־AUC?', 'למה accuracy יכול להטעות בנתונים לא מאוזנים?']);
  let dd = 1.5, th = 0, prev = .3; const f1 = fig(200), f2 = fig(240), info = el('div');
  const sd = slider({ label: 'הפרדה בין הקבוצות (d)', min: 0, max: 4, step: .05, value: dd, on: v => { dd = v; draw(); } });
  const st = slider({ label: 'סף', min: -3, max: 5, step: .05, value: th, on: v => { th = v; draw(); } });
  const sp = slider({ label: 'שיעור חיוביים באוכלוסייה', min: .01, max: .9, step: .01, value: prev, show: v => Math.round(v * 100) + '%', on: v => { prev = v; draw(); } });
  function draw() {
    const sens = 1 - S.pnorm(th - dd), spec = S.pnorm(th), N = 1000, P = Math.round(N * prev), Nn = N - P;
    const TP = Math.round(P * sens), FN = P - TP, TN = Math.round(Nn * spec), FP = Nn - TN, prec = TP / (TP + FP || 1), acc = (TP + TN) / N, auc = S.pnorm(dd / Math.SQRT2);
    f1.draw((W, H) => { const A = axes(W, H, { x: [-3.5, 5.5], y: [0, .45], noY: true, xl: 'ציון המודל' }); return A.g + `<path class="ar alpha" d="${A.area(x => S.dnorm(x) * (1 - prev) / Math.max(prev, 1 - prev), th, 5.5)}"/><path class="ar pw" d="${A.area(x => S.dnorm(x, dd) * prev / Math.max(prev, 1 - prev), th, 5.5)}"/><path class="cv h0" d="${A.curve(x => S.dnorm(x) * (1 - prev) / Math.max(prev, 1 - prev))}"/><path class="cv h1" d="${A.curve(x => S.dnorm(x, dd) * prev / Math.max(prev, 1 - prev))}"/><line class="mu" x1="${A.sx(th)}" x2="${A.sx(th)}" y1="${A.m.t}" y2="${H - A.m.b}"/>`; });
    f2.draw((W, H) => { const s0 = Math.min(W, H + 60); const A = axes(W, H, { x: [0, 1], y: [0, 1], xl: '1 − סגוליות (FPR)', yl: 'רגישות (TPR)', m: { l: 46, r: Math.max(14, W - s0 + 14) } }); let s = A.g + `<path class="cv ghost" d="M${A.sx(0)},${A.sy(0)}L${A.sx(1)},${A.sy(1)}"/>`;
      s += `<path class="cv h1" d="${Array.from({ length: 121 }, (_, i) => { const t = 6 - i * 10 / 120; return (i ? 'L' : 'M') + A.sx(1 - S.pnorm(t)) + ',' + A.sy(1 - S.pnorm(t - dd)); }).join('')}"/><circle class="dot big" cx="${A.sx(1 - spec)}" cy="${A.sy(sens)}" r="6"/>`; return s + txt(A.sx(.98), A.sy(.06), 'AUC = ' + F(auc, 3), 'lb', 'end'); });
    info.innerHTML = `<div class="cm2"><table class="t"><tr><th></th><th>מנובא +</th><th>מנובא −</th></tr><tr><th>באמת +</th><td class="num ok">TP ${TP}</td><td class="num bad">FN ${FN}</td></tr><tr><th>באמת −</th><td class="num bad">FP ${FP}</td><td class="num ok">TN ${TN}</td></tr></table></div>` + readout([['רגישות TP/(TP+FN)', F(sens, 3), 'acc'], ['סגוליות TN/(TN+FP)', F(spec, 3), 'acc'], ['Precision TP/(TP+FP)', F(prec, 3)], ['Accuracy', F(acc, 3)], ['AUC', F(auc, 3)]]);
  }
  body.append(controls(sd, st, sp), f1.node, f2.node, info); draw(); return card;
} };
