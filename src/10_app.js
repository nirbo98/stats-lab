/* ===================== APP: state, routing, pages ===================== */
const MODS = [[0, 'יסודות'], [1, 'הסקה, בייס ושחזוריות'], [2, 'עיבוד מקדים'], [3, 'רגרסיה ובניית מודלים']];
const U = id => UNITS.find(u => u.id === +id);
const UL = id => (id === 0 || id === '0') ? 'יסודות' : (id == null || id === '' || isNaN(+id)) ? 'משולב' : 'שיעור ' + id;
const UN = u => u.id ? u.id + '. ' : '';
const UT = u => u.id ? `שיעור ${u.id}: ${u.title}` : u.title;
const MODT = (m, t) => m ? `מודול ${m}: ${t}` : 'רקע: ' + t;
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const addD = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
const diffD = (a, b) => { const p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); };
const hdate = s => { const [, m, d] = s.split('-'); return `${+d}.${+m}`; };
const LET = 'אבגדהו';
const REV = [1, 3, 7, 14, 30], BOX = [0, 1, 3, 7, 16];

/* ---------- state ---------- */
const LS = 'statool-state-v1';
const fresh = () => ({ v: 3, upd: 0, exam: '', covered: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1 }, u: {}, cards: {}, mist: [], notes: {}, sheet: {}, calc: 0, gen: {}, exams: [], days: {} });
function migrate(s) { if ((s.v || 1) < 2) { s.notes ||= {}; if (s.notes[0] != null) { s.notes.g = s.notes[0]; delete s.notes[0]; } s.covered ||= {}; s.covered[0] = 1; s.v = 2; }
  if (s.v < 3) { // lessons 9–11 were rewritten from the lecture decks: progress keyed by the old questions no longer means anything
    const old = u => +u >= 9 && +u <= 11;
    [9, 10, 11].forEach(id => { s.covered[id] = 1; delete (s.u || {})[id];
      const e = (s.sheet || {})[id]; if (e != null) { const t = new DOMParser().parseFromString(e.replace(/<\/(li|dd|dt|p|div|h3|h4|tr)>|<br>/g, '\n$&'), 'text/html').body.textContent.replace(/\n\s*\n/g, '\n').trim(); s.notes ||= {}; s.notes[id] = [s.notes[id], 'הטקסט שערכתם בגרסה הקודמת של השיעור:\n' + t].filter(Boolean).join('\n\n'); delete s.sheet[id]; } });
    Object.keys(s.cards || {}).forEach(k => { if (old(k.split(':')[0])) delete s.cards[k]; });
    s.mist = (s.mist || []).filter(m => !old(m.u)); ['coding', 'shrink', 'slopes', 'cv'].forEach(g => delete (s.gen || {})[g]); s.v = 3;
  }
  return s; }
let st = fresh();
try { const raw = localStorage.getItem(LS); if (raw) st = migrate(Object.assign(fresh(), JSON.parse(raw))); } catch (e) { }
const us = id => (st.u[id] ||= { read: {}, quiz: { best: -1, n: 0 }, labs: {}, rev: null, we: {} });
let DB = null, pushT = null, pushing = Promise.resolve(), EXAM_ON = false;
function setSync(t) { const n = $('#sync'); if (n) n.textContent = t; }
function save() { st.upd = Date.now(); try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { } if (DB) { clearTimeout(pushT); pushT = setTimeout(push, 1200); } navCounts(); }
function push() { if (!DB) return; const s = JSON.stringify(st), upd = st.upd; pushing = pushing.then(() => DB.set({ s, upd })).then(() => setSync('נשמר בחשבון שלכם')).catch(() => setSync('נשמר בדפדפן בלבד')); }
function bump() { const t = today(); st.days[t] = (st.days[t] || 0) + 1; }
function gap(base) { if (!st.exam) return base; const left = diffD(today(), st.exam); if (left <= 1) return 1; return Math.max(1, Math.min(base, Math.round(left * .2))); }
function toast(t) { const n = $('#toast'); n.textContent = t; n.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => n.classList.remove('show'), 2200); }

/* ---------- progress ---------- */
function prog(id) {
  const u = U(id), s = st.u[id]; if (!s) return 0;
  const rd = Object.keys(s.read).length / Math.max(1, u.sections.length), q = Math.max(0, s.quiz.best), lb = Object.keys(s.labs).length / Math.max(1, u.labs.length);
  const gs = u.gens.reduce((a, g) => a + Math.min(1, ((st.gen[g] || {}).ok || 0) / 2), 0) / Math.max(1, u.gens.length);
  return Math.min(1, .3 * rd + .4 * q + .15 * lb + .15 * gs);
}
function level(id) { const s = st.u[id]; if (!s) return 0; if (s.quiz.best >= .8 && s.rev && s.rev.stage >= 2) return 3; if (s.quiz.best >= .8) return 2; return prog(id) > 0 ? 1 : 0; }
const LEVELS = ['עוד לא התחלתם', 'בתהליך', 'עברתם את מבחן השיעור', 'מבוסס: עבר 2 חזרות מרווחות'];
const ring = p => { const r = 8, c = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 22 22" aria-hidden="true"><circle class="bg" cx="11" cy="11" r="${r}"/><circle class="fg" cx="11" cy="11" r="${r}" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 11 11)"/></svg>`; };
const studied = () => UNITS.filter(u => st.covered[u.id] || (st.u[u.id] && st.u[u.id].quiz.n > 0)).map(u => u.id);
function dueReviews() { const t = today(); return UNITS.filter(u => { const s = st.u[u.id]; return s && s.rev && s.rev.due <= t; }); }
function allCards(scope) { const out = []; UNITS.forEach(u => { if (scope === 'cov' && !studied().includes(u.id)) return; if (typeof scope === 'number' && u.id !== scope) return; u.cards.forEach((c, i) => out.push({ k: u.id + ':' + i, u: u.id, f: c[0], b: c[1] })); }); return out; }
function dueCards(scope = 'cov') { const t = today(); return allCards(scope).filter(c => { const s = st.cards[c.k]; return !s || s.due <= t; }); }
const openMist = () => st.mist.filter(m => !m.fixed);

/* ---------- numbers ---------- */
function evalExpr(s) {
  let i = 0;
  const num = () => { const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  const atom = () => { if (s[i] === '(') { i++; const v = expr(); if (s[i++] !== ')') throw 0; return v; } if (s.startsWith('sqrt', i)) { i += 4; return Math.sqrt(atom()); } if (s.startsWith('ln', i)) { i += 2; return Math.log(atom()); } if (s.startsWith('exp', i)) { i += 3; return Math.exp(atom()); } if (s[i] === '-') { i++; return -pw(); } if (s[i] === '+') { i++; return pw(); } return num(); };
  const pw = () => { const b = atom(); if (s[i] === '^') { i++; return b ** pw(); } return b; };
  const term = () => { let v = pw(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], r = pw(); v = o === '*' ? v * r : v / r; } return v; };
  const expr = () => { let v = term(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], r = term(); v = o === '+' ? v + r : v - r; } return v; };
  const v = expr(); if (i !== s.length) throw 0; return v;
}
function clean(str) { let s = String(str).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/√/g, 'sqrt').toLowerCase(); if (/,/.test(s) && !/\./.test(s) && !/,\d{3}(\D|$)/.test(s)) s = s.replace(/,/g, '.'); else s = s.replace(/,/g, ''); return s; }
function parseNum(str) { let s = clean(str); if (!s) return NaN; let pct = false; if (s.endsWith('%')) { pct = true; s = s.slice(0, -1); } try { const v = evalExpr(s); return pct ? v / 100 : v; } catch (e) { return NaN; } }
function numOk(str, v, tol) {
  const x = parseNum(str); if (!isFinite(x)) return false; const d = Math.abs(x - v);
  if (d <= (tol != null ? tol : Math.max(.01, Math.abs(v) * .005)) + 1e-9) return true;
  if (d <= Math.abs(v) * .005) return true;
  const s = clean(str); if (/^-?\d*\.?\d+$/.test(s)) { const dd = (s.split('.')[1] || '').length; if (Math.abs(v) * 10 ** dd >= 10 && Math.abs(x - +v.toFixed(dd)) < 1e-9) return true; }
  return false;
}
const ansF = v => F(v, Math.abs(v) < 1 ? 4 : 3);

/* ---------- mistakes & item pool ---------- */
function logMiss(m) {
  const id = m.k === 'q' ? m.ref : m.k === 'w' ? 'w:' + m.it.q : 'g:' + m.g + ':' + m.l;
  const ex = st.mist.find(x => x.id === id);
  if (ex) { ex.n++; ex.t = today(); ex.fixed = 0; } else st.mist.unshift(Object.assign({}, m, { id, n: 1, t: today(), fixed: 0 }));
  if (st.mist.length > 250) st.mist.length = 250;
}
const missOf = x => x.ref === 'wi' ? { k: 'w', it: x.it, u: x.u } : { k: 'q', ref: x.ref, u: x.u };
function calcToggle() { const l = el('label', { class: 'chk', style: 'margin-top:8px' }, `<input type="checkbox" ${st.calc ? 'checked' : ''}> לכלול גם שאלות של חישוב ידני (כברירת מחדל הכלי מתמקד בהבנה: הוא מחשב, ואתם מפרשים)`); $('input', l).onchange = e => { st.calc = e.target.checked ? 1 : 0; save(); route(); }; return l; }
function pool(ids) { const out = []; ids.forEach(id => { const u = U(id); u.quiz.forEach((it, i) => { if (st.calc || it.type !== 'num') out.push({ it, ref: id + ':q' + i, u: id }); }); u.sections.forEach((s, j) => { if (s.check && (st.calc || s.check.type !== 'num')) out.push({ it: s.check, ref: id + ':c' + j, u: id }); }); }); return out; }
function byRef(ref) { const [id, r] = ref.split(':'); const u = U(id); if (!u) return null; return r[0] === 'q' ? u.quiz[+r.slice(1)] : (u.sections[+r.slice(1)] || {}).check; }

/* ---------- question widget (instant feedback) ---------- */
function askItem(it, done, o = {}) {
  const w = el('div', { class: 'q' });
  w.innerHTML = (o.head ? `<div class="qh">${o.head}</div>` : '') + `<div class="qt">${fmt(it.q)}</div>`;
  const finish = (ok, shown) => {
    const fb = el('div', { class: 'fb ' + (ok ? 'ok' : 'no') }, `<b>${ok ? 'נכון.' : 'לא בדיוק.'}</b> ${ok ? '' : 'התשובה: <b>' + shown + '</b>. '}${fmt(it.ex || '')}`);
    w.appendChild(fb); done && done(ok);
  };
  if (it.type === 'num') {
    const row = el('div', { class: 'numin' }), inp = el('input', { type: 'text', inputmode: 'decimal', dir: 'ltr', 'aria-label': 'תשובה', autocomplete: 'off' }), b = btn('בדיקה', null, 'btn sm');
    row.append(inp, b, el('span', { class: 'small muted' }, 'אפשר לכתוב ביטוי: 12/6, sqrt(2), 2^3'));
    const go = () => { if (!isFinite(parseNum(inp.value))) { inp.focus(); return; } inp.disabled = b.disabled = true; finish(numOk(inp.value, it.a, it.tol), ansF(it.a)); };
    b.onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
    w.appendChild(row);
  } else {
    const opts = it.type === 'tf' ? ['נכון', 'לא נכון'] : it.opts, a = it.type === 'tf' ? (it.a ? 0 : 1) : it.a, box = el('div', { class: 'opts' });
    opts.forEach((t, i) => { const b = el('button', { type: 'button', class: 'opt' }, `<span class="l">${LET[i]}</span><span>${fmt(t)}</span>`); b.onclick = () => { $$('.opt', box).forEach((x, j) => { x.disabled = true; if (j === a) x.classList.add('right'); else if (j === i) x.classList.add('wrong'); }); finish(i === a, fmt(opts[a])); }; box.appendChild(b); });
    w.appendChild(box);
  }
  return w;
}

/* ---------- quiz runner (one question at a time) ---------- */
function runQuiz(host, items, o = {}) {
  let i = 0, right = 0; const res = [];
  host.innerHTML = ''; const wrap = el('div'); host.appendChild(wrap);
  const next = () => {
    if (i >= items.length) return end();
    const x = items[i];
    wrap.innerHTML = `<div class="row small muted"><b>${o.title || 'תרגול'}</b><span class="sp"></span><span>${i + 1} / ${items.length}</span></div><div class="pbar"><i style="width:${i / items.length * 100}%"></i></div>`;
    const q = askItem(x.it, ok => {
      bump(); if (ok) right++; else logMiss(missOf(x)); res.push({ x, ok }); save();
      const r = el('div', { class: 'row', style: 'margin-top:10px' }); const nb = btn(i + 1 < items.length ? 'לשאלה הבאה' : 'לתוצאות', () => { i++; next(); }, 'btn'); r.appendChild(nb); q.appendChild(r);
    }, { head: `<span class="tag">${UL(x.u)}</span>` });
    wrap.appendChild(q);
  };
  const end = () => {
    const sc = items.length ? right / items.length : 0, wrong = res.filter(r => !r.ok);
    wrap.innerHTML = `<div class="stats" style="margin:8px 0 12px"><div class="stat"><b>${Math.round(sc * 100)}%</b><span>${right} מתוך ${items.length} נכונות</span></div></div>` +
      (wrong.length ? `<p class="small">שאלות שפספסתם נכנסו ל<a href="#mistakes">יומן הטעויות</a>. ננסה אותן שוב בעוד כמה ימים.</p><ul class="small">${wrong.map(r => `<li>${fmt(r.x.it.q)}</li>`).join('')}</ul>` : '<p>כל התשובות נכונות.</p>');
    o.onEnd && o.onEnd(sc, res, wrap);
  };
  next();
}

/* ---------- generator problem widget with fading ---------- */
const MODES = [['ex', 'להבין את החישוב'], ['concept', 'שאלות הבנה'], ['solo', 'לחשב לבד']];
const MODE_NOTE = { ex: 'הכלי מחשב הכול. קראו כל שלב ונסו להסביר לעצמכם למה, לפני שאתם פותחים את ההסבר.', concept: 'המספרים כבר מחושבים. עונים רק על המשמעות: מה זה אומר, ומה היה קורה אם…', solo: 'למי שרוצה גם לחשב: פתרו את כל השלבים בעצמכם.', fade: 'השלבים הראשונים פתורים. השלימו את השאר.' };
function genBox(key, mode, onDone) {
  const g = GEN[key]; let P; try { P = g.make(); } catch (e) { P = { problem: '<p>לא הצלחתי לייצר תרגיל. נסו שוב.</p>', steps: [] }; }
  if (mode === 'concept') { P.steps = P.steps.map(x => x.mc ? x : Object.assign({}, x, { given: 1 })); if (g.u != null) wiItems([g.u], 2).forEach(x => P.steps.push({ l: 'מה יקרה אם… ' + x.it.q, mc: x.it.opts, a: x.it.a, why: x.it.ex })); }
  const card = el('div', { class: 'card gp' }), n = P.steps.length, given = mode === 'ex' ? n : mode === 'fade' ? Math.ceil(n / 2) : 0, isGiven = i => i < given || !!P.steps[i].given;
  card.innerHTML = `<div class="row" style="margin-bottom:6px"><span class="tag">${g.u != null ? UL(g.u) : 'משולב'}</span><span class="tag br">${g.t}</span>${P.tag ? `<span class="tag mg">${P.tag}</span>` : ''}</div><p class="fade-note">${MODE_NOTE[mode]}</p><div class="prob">${fmt(P.problem)}</div>`;
  let pending = P.steps.filter((_, i) => !isGiven(i)).length; const toAnswer = pending, miss = [], fin = el('div');
  const check = () => {
    if (pending > 0) return; const all = toAnswer, perfect = !miss.length;
    if (all) { const s = (st.gen[key] ||= { n: 0, ok: 0 }); s.n++; if (perfect) s.ok++; bump(); save(); }
    fin.innerHTML = `<div class="fb ${perfect ? 'ok' : 'no'}"><b>${perfect ? 'כל השלבים נכונים.' : `${all - miss.length} מתוך ${all} שלבים נכונים.`}</b> ${perfect ? '' : 'השלבים שפספסתם נשמרו ביומן הטעויות.'}</div>`;
    onDone && onDone(perfect, mode, fin);
  };
  P.steps.forEach((s, i) => {
    const row = el('div', { class: 'step' }); row.innerHTML = `<div class="sn">${i + 1}</div><div><div class="sl2">${fmt(s.l)}</div><div class="bd"></div></div>`;
    const bd = $('.bd', row), ansTxt = s.mc ? fmt(s.mc[s.a]) : ansF(s.v);
    const why = open => { const d = el('details', { class: 'why' }); if (open) d.open = true; d.innerHTML = `<summary>${open ? 'הסבר' : 'למה? הסבירו לעצמכם, ואז פתחו'}</summary>${fmt(s.why || '')}`; bd.appendChild(d); };
    const fail = () => { miss.push(i); logMiss({ k: 'g', g: key, u: g.u, l: s.l }); };
    if (isGiven(i)) { row.classList.add('done'); bd.innerHTML = `<div>${i < given ? 'תשובה' : 'הכלי חישב'}: ${s.mc ? `<b>${ansTxt}</b>` : `<span class="ans">${ansTxt}</span>`}</div>`; why(false); }
    else if (s.mc) {
      const box = el('div', { class: 'opts' });
      s.mc.forEach((t, j) => { const b = el('button', { type: 'button', class: 'opt' }, `<span class="l">${LET[j]}</span><span>${fmt(t)}</span>`); b.onclick = () => { $$('.opt', box).forEach((x, k) => { x.disabled = true; if (k === s.a) x.classList.add('right'); else if (k === j) x.classList.add('wrong'); }); const good = j === s.a; row.classList.add(good ? 'done' : 'miss'); if (!good) fail(); why(true); pending--; check(); }; box.appendChild(b); });
      bd.appendChild(box);
    } else {
      const r = el('div', { class: 'numin' }), inp = el('input', { type: 'text', inputmode: 'decimal', dir: 'ltr', 'aria-label': 'תשובה לשלב ' + (i + 1), autocomplete: 'off' }), b = btn('בדיקה', null, 'btn sm'), h = btn('הצגת התשובה', null);
      r.append(inp, b, h); bd.appendChild(r);
      const out = (good, typed) => { inp.disabled = b.disabled = h.disabled = true; row.classList.add(good ? 'done' : 'miss'); bd.appendChild(el('div', { class: 'small', style: 'margin-top:6px' }, good ? `נכון. ערך מדויק: <span class="ans">${ansTxt}</span>` : `${typed ? 'כתבתם <span class="ans">' + esc(inp.value) + '</span>. ' : ''}התשובה: <span class="ans">${ansTxt}</span>`)); if (!good) fail(); why(true); pending--; check(); };
      b.onclick = () => { if (!isFinite(parseNum(inp.value))) { inp.focus(); return; } out(numOk(inp.value, s.v, s.tol), true); };
      inp.onkeydown = e => { if (e.key === 'Enter') b.onclick(); };
      h.onclick = () => out(false, false);
    }
    card.appendChild(row);
  });
  card.appendChild(fin);
  if (given === n && n) { const b = btn('עברתי על כל השלבים', () => { b.remove(); onDone && onDone(true, 'ex', fin); }, 'btn sm'); fin.appendChild(b); }
  return card;
}

/* ---------- shell ---------- */
const BRAND = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="var(--sea)"/><path d="M4 30 C10 30 12 10 20 10 S30 30 36 30" fill="none" stroke="var(--ink)" stroke-width="2.4"/><path d="M20 10 V30" stroke="var(--mg)" stroke-width="2" stroke-dasharray="2 3"/><circle cx="20" cy="10" r="3" fill="var(--mg)"/></svg>`;
const BNAV = [['home', 'היום', 'M4 11 12 4l8 7M6 9.5V20h12V9.5'], ['menu', 'שיעורים', 'M4 6h16M4 12h16M4 18h16'], ['cards', 'כרטיסיות', 'M7 4h11v14H7zM4 7v13h11'], ['labs', 'מעבדות', 'M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7 15h10'], ['gen', 'תרגול', 'M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01']];
function shell() {
  document.body.innerHTML = `<div class="app"><aside class="rail" id="rail" aria-label="ניווט">
  <a class="brand" href="#home">${BRAND}<span><b>שיטות מחקר מתקדמות</b><small>מעבדת לימוד, סמסטר א׳</small></span></a>
  <nav class="nav" id="nav"></nav><div class="sync" id="sync">נשמר בדפדפן הזה</div></aside>
  <div><div class="top"><button class="btn sm ghost" id="menu" type="button" aria-label="תפריט">☰ תפריט</button><b id="toptitle"></b></div>
  <main class="main" id="main"></main></div></div><div class="toast" id="toast" role="status"></div>
  <nav class="bnav" aria-label="ניווט מהיר">${BNAV.map(([h, t, d]) => h === 'menu' ? `<button type="button" class="bmenu" aria-label="כל השיעורים והעמודים"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span>${t}</span></button>` : `<a href="#${h}" data-b="${h}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span>${t}</span>${h === 'cards' ? '<i class="bc" data-c="bcards"></i>' : ''}</a>`).join('')}</nav>`;
  $('#menu').onclick = () => $('#rail').classList.toggle('open');
  $('.bmenu').onclick = () => $('#rail').classList.toggle('open');
  $('#rail').addEventListener('click', e => { if (e.target.closest('a')) $('#rail').classList.remove('open'); });
  document.addEventListener('click', e => { const r = $('#rail'); if (r.classList.contains('open') && !e.target.closest('#rail') && !e.target.closest('#menu,.bmenu')) r.classList.remove('open'); });
  buildNav();
}
function buildNav() {
  const it = (h, t, cnt) => `<a href="#${h}" data-h="${h}"><span>${t}</span>${cnt != null ? `<span class="cnt" data-c="${h}"></span>` : ''}</a>`;
  let s = it('home', 'היום ומפת הקורס') + it('cards', 'כרטיסיות', 1) + it('mistakes', 'יומן טעויות', 1) + it('exam', 'מבחן מדומה') +
    `<h5>תרגול</h5>` + it('gen', 'מחולל תרגילים') + it('labs', 'כל המעבדות') + it('sheet', 'דף נוסחאות') + it('method', 'איך הכלי בנוי');
  MODS.forEach(([m, t]) => { s += `<h5>${MODT(m, t)}</h5>`; UNITS.filter(u => u.mod === m).forEach(u => { s += `<a href="#u-${u.id}" data-h="u-${u.id}" data-u="${u.id}"><span data-r>${ring(prog(u.id))}</span><span class="ul">${UN(u)}${u.title}</span></a>`; }); });
  $('#nav').innerHTML = s; navCounts();
}
function navCounts() {
  const set = (h, n) => { const c = $(`[data-c="${h}"]`); if (c) { c.textContent = n; c.classList.toggle('z', !n); } };
  set('cards', dueCards().length); set('mistakes', openMist().length); set('bcards', dueCards().length);
  $$('#nav [data-u]').forEach(a => { $('[data-r]', a).innerHTML = ring(prog(+a.dataset.u)); });
}
let TIMER = null;
function route() {
  ROS.forEach(r => r.disconnect()); ROS.length = 0; clearInterval(TIMER); EXAM_ON = false;
  const h = (location.hash || '#home').slice(1), m = $('#main'); m.innerHTML = '';
  $$('.bnav a').forEach(a => a.classList.toggle('on', a.dataset.b === h || (a.dataset.b === 'labs' && h.startsWith('lab-'))));
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === h || (h.startsWith('u-') && a.dataset.h === h.split('-').slice(0, 2).join('-'))));
  let title = '';
  try {
    if (/^u-\d+$/.test(h) && U(h.slice(2))) title = pageUnit(m, +h.slice(2));
    else if (h.startsWith('lab-') && LABS[h.slice(4)]) title = pageLab(m, h.slice(4));
    else title = ({ cards: pageCards, mistakes: pageMist, exam: pageExam, gen: pageGen, labs: pageLabs, sheet: pageSheet, method: pageMethod }[h] || pageHome)(m);
  } catch (e) { m.innerHTML = `<div class="card"><h2>משהו השתבש בעמוד הזה</h2><p class="small muted">${esc(e.message || e)}</p><a class="btn" href="#home">חזרה לדף הבית</a></div>`; console.error(e); }
  $('#toptitle').textContent = title || '';
  window.scrollTo(0, 0);
}

/* ---------- home: today + map ---------- */
const POS = { 0: [668, 96], 1: [575, 78], 2: [515, 130], 3: [572, 192], 4: [505, 246], 5: [430, 200], 6: [440, 118], 7: [335, 165], 8: [250, 92], 9: [205, 168], 10: [252, 244], 11: [150, 232], 12: [88, 140] };
function blob(cx, cy, rx, ry, k) { let d = ''; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, f = 1 + .07 * Math.sin(3 * a + k) + .05 * Math.cos(5 * a + 2 * k); d += (i ? 'L' : 'M') + (cx + rx * f * Math.cos(a)).toFixed(1) + ',' + (cy + ry * f * Math.sin(a)).toFixed(1); } return d + 'Z'; }
function mapSVG() {
  const B = [[668, 96, 30, 36, 4, 'יסודות'], [505, 162, 112, 118, 1, 'מודול 1'], [335, 165, 44, 56, 2, 'מודול 2'], [172, 170, 140, 118, 3, 'מודול 3']];
  let s = '';
  B.forEach(([x, y, rx, ry, k]) => { [1.32, 1.18].forEach(f => s += `<path class="contour" d="${blob(x, y, rx * f, ry * f, k)}"/>`); });
  B.forEach(([x, y, rx, ry, k, t]) => { s += `<path class="land" d="${blob(x, y, rx, ry, k)}"/><text class="mlab" x="${x}" y="${y - ry - 8}" text-anchor="middle">${t}</text>`; });
  s += `<path class="route" d="${UNITS.map((u, i) => (i ? 'L' : 'M') + POS[u.id].join(',')).join('')}"/>`;
  UNITS.forEach(u => { const [x, y] = POS[u.id], lv = level(u.id); s += `<a href="#u-${u.id}" class="isl" aria-label="${esc(UT(u))}, ${LEVELS[lv]}"><circle class="c${lv}" cx="${x}" cy="${y}" r="19"/><text x="${x}" y="${y + 5}" class="${lv >= 2 ? 'w' : ''}">${u.id || 'Σ'}</text><title>${esc(u.title)}</title></a>`; });
  return `<svg viewBox="0 0 712 320" preserveAspectRatio="xMidYMid meet" role="img" aria-label="מפת הקורס">${s}</svg>`;
}
function streak() { let n = 0, d = today(); if (!st.days[d]) d = addD(d, -1); while (st.days[d]) { n++; d = addD(d, -1); } return n; }
function pageHome(m) {
  const t = today(), left = st.exam ? diffD(t, st.exam) : null, revs = dueReviews(), nc = dueCards().length, nm = openMist().length;
  const next = UNITS.find(u => st.covered[u.id] && prog(u.id) < .6) || UNITS.find(u => prog(u.id) < .6);
  const mastered = UNITS.filter(u => level(u.id) >= 2).length, week = Array.from({ length: 7 }, (_, i) => st.days[addD(t, -i)] || 0).reduce((a, b) => a + b, 0);
  const hero = el('section', { class: 'hero' });
  hero.innerHTML = `<div><h1>${left != null ? (left > 0 ? `עוד ${left} ימים למבחן` : left === 0 ? 'המבחן היום' : 'המבחן מאחוריכם') : 'מה לומדים היום'}</h1>
  <p>יחידת יסודות (SST, MSE, R², df, Likelihood) ו־12 השיעורים של סמסטר א׳, כל אחד עם הסבר, סימולציות שמזיזים, דוגמאות פתורות שנעלמות בהדרגה ותרגילים שלא נגמרים. החזרות המרווחות נקבעות לבד לפי מה שכבר עשיתם${st.exam ? ' ולפי תאריך המבחן' : ''}.</p>
  <div class="stats"><div class="stat"><b>${mastered}/${UNITS.length}</b><span>שיעורים שעברתם</span></div><div class="stat"><b>${streak()}</b><span>ימים ברצף</span></div><div class="stat"><b>${week}</b><span>תשובות השבוע</span></div></div>
  <div class="row" style="margin-top:14px"><label for="exd" class="small"><b>תאריך המבחן</b></label><input type="date" id="exd" value="${st.exam}"><span class="small muted">${st.exam ? 'החזרות נדחסות ל־20% מהזמן שנשאר.' : 'עוד לא ידוע? השאירו ריק.'}</span></div></div>
  <div><div class="map">${mapSVG()}</div><div class="legend">${LEVELS.map((l, i) => `<span><i style="background:var(${['--pane', '--sea2', '--br', '--mg'][i]})"></i>${l}</span>`).join('')}</div></div>`;
  m.appendChild(hero);
  $('#exd', hero).onchange = e => { st.exam = e.target.value; save(); route(); };

  const plan = el('div', { class: 'card' }); plan.innerHTML = '<h2>התוכנית להיום</h2>';
  const ol = el('div', { class: 'opts' }); plan.appendChild(ol);
  const task = (h, sub, b) => { const r = el('div', { class: 'q', style: 'margin:0;display:flex;gap:12px;align-items:center;flex-wrap:wrap' }); r.innerHTML = `<div style="flex:1 1 240px"><b>${h}</b><div class="small muted">${sub}</div></div>`; r.appendChild(b); ol.appendChild(r); };
  revs.forEach(u => task(`חזרה מרווחת: ${UL(u.id)}`, `${esc(u.title)}. חזרה מספר ${st.u[u.id].rev.stage + 1}: 7 שאלות, 5 מהשיעור ו־2 משיעורים אחרים.`, btn('להתחיל', () => review(u.id), 'btn sm mg')));
  if (nc) task(`${nc} כרטיסיות לחזרה`, 'מושגים והגדרות בשיטת לייטנר: מה שאתם יודעים חוזר פחות.', el('a', { class: 'btn sm', href: '#cards' }, 'לכרטיסיות'));
  if (next) task(`להמשיך: ${UL(next.id)}`, `${esc(next.title)}. ${Math.round(prog(next.id) * 100)}% הושלמו.`, el('a', { class: 'btn sm', href: '#u-' + next.id }, 'לשיעור'));
  if (nm) task(`${nm} טעויות לתיקון`, 'שאלות ותרגילים שפספסתם. תשובה נכונה מוציאה אותם מהיומן.', el('a', { class: 'btn sm ghost', href: '#mistakes' }, 'ליומן'));
  task('תרגול משולב יומי', 'שאלות הבנה מעורבבות מכל השיעורים שלמדתם, כולל "מה יקרה אם…?"', btn('10 שאלות', () => mixed(), 'btn sm ghost'));
  const qhost = el('div', { id: 'qhost' }); plan.appendChild(qhost);
  m.appendChild(plan);

  const cov = el('div', { class: 'card flat' });
  cov.innerHTML = `<h3>אילו שיעורים כבר נלמדו בכיתה?</h3><p class="small muted">התרגול המשולב, הכרטיסיות והמבחן המדומה מושכים שאלות רק מהשיעורים שסימנתם (וגם משיעורים שתרגלתם כאן).</p>`;
  const chk = el('div', { class: 'chk' }); UNITS.forEach(u => { const l = el('label', {}, `<input type="checkbox" ${st.covered[u.id] ? 'checked' : ''}> ${UN(u)}${u.title.split(':')[0]}`); $('input', l).onchange = e => { if (e.target.checked) st.covered[u.id] = 1; else delete st.covered[u.id]; save(); }; chk.appendChild(l); });
  cov.append(chk, calcToggle()); m.appendChild(cov);

  MODS.forEach(([mi, mt]) => {
    m.appendChild(el('h2', { style: 'margin-top:26px' }, MODT(mi, mt)));
    const g = el('div', { class: 'grid' });
    UNITS.filter(u => u.mod === mi).forEach(u => { const p = prog(u.id), s = st.u[u.id]; g.appendChild(el('a', { class: 'card ucard', href: '#u-' + u.id }, `<span class="num">${UL(u.id)}${st.covered[u.id] ? ' · נלמד בכיתה' : ''}</span><b>${u.title}</b><span class="small muted">${u.sub}</span><div class="pbar"><i style="width:${p * 100}%"></i></div><span class="small muted">${Math.round(p * 100)}%${s && s.quiz.best >= 0 ? ` · מבחן שיעור: ${Math.round(s.quiz.best * 100)}%` : ''}${s && s.rev ? ` · חזרה הבאה: ${hdate(s.rev.due)}` : ''}</span>`)); });
    m.appendChild(g);
  });
  const act = el('div', { class: 'card flat', style: 'margin-top:20px' }); const days = Array.from({ length: 28 }, (_, i) => addD(t, i - 27)), mx = Math.max(1, ...days.map(d => st.days[d] || 0));
  act.innerHTML = `<h3>פעילות ב־4 השבועות האחרונים</h3><div style="display:grid;grid-template-columns:repeat(28,minmax(0,1fr));gap:3px" role="img" aria-label="פעילות יומית">${days.map(d => `<div title="${hdate(d)}: ${st.days[d] || 0}" style="aspect-ratio:1;border-radius:3px;background:${st.days[d] ? `color-mix(in srgb,var(--sea3) ${30 + 70 * (st.days[d] / mx)}%,transparent)` : 'var(--line)'}"></div>`).join('')}</div><p class="small muted">כל ריבוע הוא יום. הוא מתמלא בכל תשובה או תרגיל.</p>`;
  m.appendChild(act);
  return 'היום';
}
function review(id) {
  const host = $('#qhost'), others = studied().filter(x => x !== id);
  const items = shuffle([...shuffle(pool([id])).slice(0, 4), ...wiItems([id], 2), ...shuffle(pool(others.length ? others : [id])).slice(0, 1)]);
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  runQuiz(host, items, { title: `חזרה מרווחת: ${UL(id)}`, onEnd: (sc, res, w) => {
    const s = us(id), r = s.rev || { stage: 0, due: today() };
    if (sc >= .7) { r.stage++; r.due = addD(today(), gap(REV[Math.min(r.stage, REV.length - 1)])); } else { r.stage = Math.max(0, r.stage - 1); r.due = addD(today(), 1); }
    s.rev = r; save();
    w.appendChild(el('p', {}, sc >= .7 ? `יפה. החזרה הבאה על ${UL(id)}: ${hdate(r.due)}.` : `פחות מ־70%. נחזור על ${UL(id)} מחר. כדאי לעבור שוב על הסיכום שלו.`));
    w.appendChild(el('a', { class: 'btn sm', href: '#home', onclick: () => setTimeout(route, 0) }, 'חזרה לתוכנית'));
  } });
}
function mixed(host) {
  host = host || $('#qhost'); const ids = studied(); if (!ids.length) { toast('סמנו קודם אילו שיעורים נלמדו'); return; }
  const items = shuffle([...shuffle(pool(ids)).slice(0, 6), ...wiItems(ids, 4)]);
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  runQuiz(host, items, { title: 'תרגול משולב', onEnd: (sc, res, w) => { w.appendChild(btn('עוד 10', () => mixed(host), 'btn sm')); w.appendChild(el('a', { class: 'btn sm ghost', href: '#gen', style: 'margin-inline-start:8px' }, 'לתרגיל חישובי משולב')); } });
}

/* ---------- unit page ---------- */
const TABS = [['learn', 'לימוד'], ['lab', 'מעבדה'], ['we', 'הבנת החישוב'], ['prac', 'תרגול'], ['r', 'R'], ['sum', 'סיכום']];
let TAB = {}, FOCUS = null;
function pageUnit(m, id) {
  const u = U(id), s = us(id), i = UNITS.indexOf(u), prev = UNITS[i - 1], next = UNITS[i + 1];
  const head = el('header', { class: 'uhead' });
  head.innerHTML = `<div class="meta"><span class="tag">${u.mod ? 'מודול ' + u.mod : 'רקע'}</span><span>${UL(u.id)}</span><span>${u.lect}</span><span>${LEVELS[level(id)]}</span></div><h1 style="margin-top:8px">${u.title}</h1><p class="muted" style="max-width:70ch">${u.sub}</p>
  <div class="row"><div class="pbar" style="flex:1 1 200px;max-width:340px"><i style="width:${prog(id) * 100}%"></i></div><span class="small muted">${Math.round(prog(id) * 100)}% · ${s.rev ? 'חזרה מרווחת הבאה: ' + hdate(s.rev.due) : 'החזרות מתחילות אחרי מבחן השיעור'}</span>
  <span class="sp"></span>${prev ? `<a class="btn sm ghost" href="#u-${prev.id}">הקודם: ${prev.id || 'יסודות'}</a>` : ''}${next ? `<a class="btn sm ghost" href="#u-${next.id}">הבא: ${next.id}</a>` : ''}</div>`;
  m.appendChild(head);
  const tabs = el('div', { class: 'tabs', role: 'tablist' }), body = el('div');
  const show = k => { TAB[id] = k; $$('button', tabs).forEach(b => b.classList.toggle('on', b.dataset.k === k)); ROS.forEach(r => r.disconnect()); ROS.length = 0; body.innerHTML = ''; ({ learn: tLearn, lab: tLab, we: tWE, prac: tPrac, r: tR, sum: tSum })[k](body, u); };
  TABS.forEach(([k, t]) => { const b = el('button', { type: 'button', role: 'tab', 'data-k': k }, t); b.onclick = () => show(k); tabs.appendChild(b); });
  m.append(tabs, body); show(TAB[id] || 'learn');
  return UL(id);
}
function tLearn(b, u) {
  const s = us(u.id);
  b.appendChild(el('div', { class: 'card flat' }, `<h3>בסוף השיעור תדעו</h3><ul class="goals">${u.goals.map(g => `<li>${fmt(g)}</li>`).join('')}</ul><p class="small muted">כל קטע נגמר בשאלת בדיקה קצרה. ענו לפני שאתם ממשיכים: השליפה עצמה היא חלק מהלמידה.</p>`));
  const fl = FLINK[u.id] || [];
  if (fl.length) { const c = el('div', { class: 'card flat fnd' }); c.innerHTML = `<h3>מושגי יסוד שהשיעור נשען עליהם</h3><p class="small muted">לחצו על מושג לתזכורת קצרה. ההסבר המלא, עם מעבדה ושאלות, ביחידת היסודות.</p><div class="fchips">${fl.map(j => `<details class="fchip"><summary>${FSHORT[j][0]}</summary><div>${fmt(FSHORT[j][1])} <a href="#u-0" data-fs="${j}">להסבר המלא ←</a></div></details>`).join('')}</div>`; c.addEventListener('click', e => { const a = e.target.closest('[data-fs]'); if (a) { FOCUS = +a.dataset.fs; TAB[0] = 'learn'; } }); b.appendChild(c); }
  if (u.id === 0) { const c = el('div', { class: 'card flat fnd' }); c.innerHTML = `<h3>מפת היסודות: איפה כל מושג חוזר בקורס</h3><table class="t ftoc">${FSHORT.map((f, j) => { const us2 = Object.keys(FLINK).filter(k => FLINK[k].includes(j)).map(Number); return `<tr><td><a href="#u-0" data-go="${j}">${j + 1}. ${f[0]}</a></td><td class="small">${us2.map(k => `<a href="#u-${k}">${k}</a>`).join(' · ')}</td></tr>`; }).join('')}</table>`; c.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); const t = $('#sec-0-' + a.dataset.go); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }); b.appendChild(c); }
  u.sections.forEach((sec, j) => {
    const c = el('section', { class: 'card sec', id: 'sec-' + u.id + '-' + j }), lf = LIFE.s[u.id + '.' + j]; c.innerHTML = `<h3><span class="n">${u.id}.${j + 1}</span>${sec.t}</h3>${lf ? `<div class="life"><b>קודם אינטואיציה, מהחיים</b><div>${fmt(lf)}</div></div>` : ''}${sec.src ? `<p class="src">${sec.src}</p>` : ''}${fmt(sec.h)}`;
    if (sec.check) c.appendChild(askItem(sec.check, ok => { s.read[j] = 1; bump(); if (!ok) logMiss({ k: 'q', ref: u.id + ':c' + j, u: u.id }); save(); }, { head: `בדיקה קצרה${s.read[j] ? ' · עניתם כבר בעבר' : ''}` }));
    else { const bb = btn(s.read[j] ? 'סומן כנקרא' : 'סיימתי את הקטע', () => { s.read[j] = 1; save(); bb.textContent = 'סומן כנקרא'; }); c.appendChild(bb); }
    b.appendChild(c);
  });
  if (u.id === 0 && FOCUS != null) { const t = $('#sec-0-' + FOCUS, b); FOCUS = null; if (t) setTimeout(() => t.scrollIntoView({ block: 'start' }), 40); }
  const nx = el('div', { class: 'row' }); nx.append(el('span', { class: 'small muted' }, 'הצעד הבא: לשחק עם הסימולציות של השיעור.'), btn('למעבדה', () => $('.tabs [data-k=lab]').click(), 'btn sm'));
  b.appendChild(nx);
}
function tLab(b, u) {
  if (!u.labs.length) { b.appendChild(el('div', { class: 'empty' }, 'אין מעבדה לשיעור הזה.')); return; }
  b.appendChild(el('p', { class: 'muted small' }, 'לפני כל הזזה, פתחו את "משימות חיזוי" ונחשו מה יקרה. חיזוי שמתברר כשגוי הוא בדיוק הרגע שבו לומדים.'));
  u.labs.forEach(k => b.appendChild(mountLab(k, u.id)));
}
function mountLab(k, uid) {
  const L = LABS[k]; let node;
  try { node = L.make(); } catch (e) { console.error(e); node = el('div', { class: 'card' }, `<b>${L.t}</b><p class="small bad">המעבדה לא נטענה.</p>`); }
  const lt = LIFE.l[k], dp = node.querySelector('p.muted'); if (lt && dp) dp.after(el('div', { class: 'life sm' }, `<b>בחיים:</b> ${fmt(lt)}`));
  const mark = () => { const s = us(uid || L.u); if (!s.labs[k]) { s.labs[k] = 1; bump(); save(); } node.removeEventListener('input', mark); node.removeEventListener('click', mark); };
  node.addEventListener('input', mark); node.addEventListener('click', mark);
  return node;
}
function tWE(b, u) {
  const s = us(u.id);
  b.appendChild(el('p', { class: 'muted small' }, 'כאן לא צריך לחשב ידנית. "להבין את החישוב": הכלי מחשב כל שלב, ואתם מסבירים לעצמכם למה. "שאלות הבנה": המספרים נתונים, ואתם עונים על המשמעות ועל "מה יקרה אם…". "לחשב לבד" הוא אופציה למי שרוצה. כל לחיצה על "תרגיל חדש" מייצרת מספרים חדשים.'));
  u.gens.forEach(gk => {
    const box = el('div', { style: 'margin-bottom:22px' }), area = el('div'); let lv = s.we[gk] || 0;
    const bar = el('div', { class: 'modebar' }); box.append(el('h3', {}, GEN[gk].t), bar, area);
    const draw = () => { bar.innerHTML = ''; bar.append(seg(MODES, MODES[lv][0], k => { lv = MODES.findIndex(x => x[0] === k); s.we[gk] = lv; save(); draw(); }), btn('תרגיל חדש', draw));
      area.innerHTML = ''; area.appendChild(genBox(gk, MODES[lv][0], (perfect, mode, fin) => {
        if (perfect && lv < 1) { lv++; s.we[gk] = lv; save(); fin.appendChild(btn(`לתרגיל הבא ברמה "${MODES[lv][1]}"`, draw, 'btn sm mg')); }
        else fin.appendChild(btn(perfect ? 'עוד תרגיל' : 'עוד תרגיל באותה רמה', draw, 'btn sm'));
      })); };
    draw(); b.appendChild(box);
  });
}
function tPrac(b, u) {
  const s = us(u.id), host = el('div', { class: 'card' }), qz = u.quiz.map((it, i) => ({ it, ref: u.id + ':q' + i, u: u.id })).filter(x => st.calc || x.it.type !== 'num');
  host.innerHTML = `<h3>מבחן שיעור</h3><p class="small muted">${qz.length} שאלות הבנה על השיעור הזה, עם משוב מיידי. 80% ומעלה = עברתם. אחרי הפעם הראשונה נקבעת חזרה מרווחת.</p>${s.quiz.best >= 0 ? `<p>התוצאה הטובה ביותר: <b>${Math.round(s.quiz.best * 100)}%</b> (${s.quiz.n} ניסיונות)</p>` : ''}`;
  const go = btn(s.quiz.n ? 'לנסות שוב' : 'להתחיל', () => runQuiz(host, shuffle(qz), { title: 'מבחן ' + UL(u.id), onEnd: sc => {
    s.quiz.best = Math.max(s.quiz.best, sc); s.quiz.n++; if (!s.rev) s.rev = { stage: 0, due: addD(today(), gap(REV[0])) }; save();
    host.appendChild(el('p', {}, sc >= .8 ? `עברתם. חזרה מרווחת ראשונה: ${hdate(s.rev.due)}.` : 'עוד לא 80%. כדאי לעבור שוב על הקטעים שבהם טעיתם, ולנסות שוב מחר.'));
    host.appendChild(btn('לנסות שוב', () => route(), 'btn sm ghost'));
  } }), 'btn');
  host.appendChild(go); b.appendChild(host);
  const wf = el('div', { class: 'card' }); wf.innerHTML = `<h3>מה יקרה אם…?</h3><p class="small muted">שאלות בלי חישוב: משנים דבר אחד (n, α, Prior, מרכוז, r בין מנבאים, סף…) וצריך לחזות מה יקרה. המספרים משתנים בכל סבב. אחרי כל שאלה כדאי לבדוק את התשובה במעבדה.</p>`;
  wf.appendChild(btn('סבב שאלות', () => runQuiz(wf, wiItems([u.id], 8), { title: 'מה יקרה אם… ' + UL(u.id), onEnd: (sc, r, w) => w.appendChild(btn('סבב נוסף', () => tPrac(b.replaceChildren() || b, u), 'btn sm')) }), 'btn'));
  b.appendChild(wf);
  const mix = el('div', { class: 'card' }); mix.innerHTML = `<h3>תרגול משולב</h3><p class="small muted">שאלות מהשיעור הזה מעורבבות עם שיעורים קודמים. קשה יותר, ובדיוק בגלל זה עובד: צריך לזהות קודם איזה כלי מתאים.</p>`;
  mix.appendChild(btn('10 שאלות משולבות', () => { const ids = [...new Set([u.id, ...studied().filter(x => x <= u.id)])]; const own = shuffle(pool([u.id])).slice(0, 4), rest = shuffle(pool(ids.filter(x => x !== u.id))).slice(0, 6); runQuiz(mix, shuffle([...own, ...(rest.length ? rest : shuffle(pool([u.id])).slice(4, 10))]), { title: 'תרגול משולב' }); }, 'btn sm'));
  b.appendChild(mix);
  const gen = el('div', { class: 'card' }); gen.innerHTML = `<h3>תרגילים חישוביים בלי סוף</h3><p class="small muted">${u.gens.map(g => GEN[g].t).join(' · ')}</p>`;
  gen.appendChild(el('a', { class: 'btn sm ghost', href: '#gen', onclick: () => { GSEL = 'u' + u.id; } }, 'למחולל, מסונן לשיעור הזה'));
  b.appendChild(gen);
}
function tR(b, u) {
  b.appendChild(el('div', { class: 'warn small' }, 'לפי מדיניות הקורס את הקוד במטלות כותבים בעצמכם. הקוד כאן נועד להבנה: הריצו אותו ב־RStudio, שנו פרמטרים, ובדקו שאתם יודעים להסביר כל שורה.'));
  b.appendChild(rcode(u.r, 'RStudio'));
}
function tSum(b, u) {
  b.appendChild(el('div', { class: 'card' }, `<h3>הנקודות שחייבים לזכור</h3>${fmt(u.sum)}`));
  b.appendChild(el('div', { class: 'card' }, `<h3>מושגים (${u.cards.length})</h3><div class="sheet" style="background:var(--pane);color:var(--ink);border:0;padding:0"><dl>${u.cards.map(c => { const ex = LIFE.c[u.id + '|' + c[0]]; return `<dt>${fmt(c[0])}</dt><dd>${fmt(c[1])}${ex ? `<div class="ex">מהחיים: ${fmt(ex)}</div>` : ''}</dd>`; }).join('')}</dl></div>`));
  const nc = el('div', { class: 'card' }); nc.append(el('h3', {}, 'ההערות שלי מהשיעור'), el('p', { class: 'small muted' }, 'ההערות נשמרות ומופיעות גם בדף הנוסחאות ובקובץ ה־PDF.'), noteBox(u.id, 'הערות')); b.appendChild(nc);
  const r = el('div', { class: 'row' }); r.append(el('a', { class: 'btn sm', href: '#cards', onclick: () => { CSCOPE = u.id; } }, 'כרטיסיות של השיעור'), el('a', { class: 'btn sm ghost', href: '#sheet' }, 'לדף הנוסחאות: לערוך ולהוריד'));
  b.appendChild(r);
}

/* ---------- generator page ---------- */
let GSEL = 'mix', GMODE = 'concept';
function pageGen(m) {
  m.appendChild(el('h1', {}, 'מחולל תרגילים'));
  m.appendChild(el('p', { class: 'muted', style: 'max-width:68ch' }, 'כל תרגיל נוצר מחדש עם מספרים אחרים, ופתרון שלב אחרי שלב. במצב "מעורב" הנושא מוגרל מתוך השיעורים שלמדתם, כדי לתרגל גם את ההחלטה איזה כלי מתאים.'));
  const ctl = el('div', { class: 'ctl' }), sel = el('select', { 'aria-label': 'נושא' });
  sel.innerHTML = `<option value="mix">מעורב: מכל השיעורים שלמדתם</option><option value="whatif">מה יקרה אם…? (הבנה, משולב)</option><option value="which">איזה ניתוח? (זיהוי, משולב)</option>` + UNITS.map(u => `<optgroup label="שיעור ${u.id}: ${esc(u.title)}"><option value="u${u.id}">כל התרגילים של ${UL(u.id)}</option>${u.gens.map(g => `<option value="${g}">${GEN[g].t}</option>`).join('')}</optgroup>`).join('');
  sel.value = GSEL; const wrap = el('label', { class: 'sl' }); wrap.append(el('span', { style: 'font-weight:600;font-size:14px' }, 'נושא'), sel);
  ctl.append(wrap, seg(MODES, GMODE, k => { GMODE = k; draw(); }), el('div', { class: 'row' }));
  $('.row', ctl).appendChild(btn('תרגיל חדש', () => draw(), 'btn sm'));
  sel.onchange = () => { GSEL = sel.value; draw(); };
  const area = el('div', { style: 'margin-top:14px' }), stats = el('div', { class: 'card flat' });
  m.append(ctl, calcToggle(), area, stats);
  function pickKey() {
    if (GSEL === 'mix') { if (!st.calc && Math.random() < .5) return pick(['whatif', 'whatif', 'which']); const ids = studied(); const ks = Object.keys(GEN).filter(k => GEN[k].u == null || ids.includes(GEN[k].u)); return pick(ks.length ? ks : Object.keys(GEN)); }
    if (/^u\d+$/.test(GSEL)) return pick(U(GSEL.slice(1)).gens);
    return GSEL;
  }
  function draw() { area.innerHTML = ''; area.appendChild(genBox(pickKey(), GMODE, (p, mode, fin) => { fin.appendChild(btn('תרגיל חדש', draw, 'btn sm mg')); drawStats(); })); }
  function drawStats() {
    const rows = Object.keys(GEN).filter(k => st.gen[k]).map(k => [k, st.gen[k]]);
    stats.innerHTML = `<h3>הסטטיסטיקה שלכם</h3>` + (rows.length ? `<div class="bars">${rows.map(([k, s]) => `<div class="br"><span>${GEN[k].t}</span><div class="pbar"><i style="width:${s.ok / s.n * 100}%"></i></div><span class="v">${s.ok}/${s.n}</span></div>`).join('')}</div><p class="small muted">מספר התרגילים שנפתרו במלואם בלי טעות, מתוך כל התרגילים שסיימתם.</p>` : '<div class="empty">עוד לא פתרתם תרגילים כאן.</div>');
  }
  draw(); drawStats();
  return 'מחולל תרגילים';
}

/* ---------- labs ---------- */
function pageLabs(m) {
  m.appendChild(el('h1', {}, 'כל המעבדות'));
  m.appendChild(el('p', { class: 'muted', style: 'max-width:68ch' }, `${Object.keys(LABS).length} סימולציות. בכל אחת מזיזים פרמטר ורואים מה קורה להתפלגות, למודל או להחלטה. כל מעבדה מגיעה עם משימות חיזוי.`));
  UNITS.forEach(u => { const ks = Object.keys(LABS).filter(k => LABS[k].u === u.id); if (!ks.length) return; m.appendChild(el('h3', { style: 'margin-top:20px' }, `${UT(u)}`)); const g = el('div', { class: 'grid' }); ks.forEach(k => g.appendChild(el('a', { class: 'card ucard', href: '#lab-' + k }, `<b>${LABS[k].t}</b><span class="small muted">${st.u[u.id] && st.u[u.id].labs[k] ? 'ביקרתם' : 'עוד לא ניסיתם'}</span>`))); m.appendChild(g); });
  return 'מעבדות';
}
function pageLab(m, k) {
  const L = LABS[k], u = U(L.u);
  m.appendChild(el('div', { class: 'row', style: 'margin-bottom:10px' }, `<a class="btn sm ghost" href="#labs">כל המעבדות</a><a class="btn sm ghost" href="#u-${u.id}">${UT(u)}</a>`));
  m.appendChild(mountLab(k, u.id));
  return L.t;
}

/* ---------- flashcards (Leitner) ---------- */
let CSCOPE = 'cov';
function pageCards(m) {
  m.appendChild(el('h1', {}, 'כרטיסיות'));
  m.appendChild(el('p', { class: 'muted', style: 'max-width:68ch' }, 'נסו לענות בקול לפני שהופכים. כרטיס שידעתם עולה קופסה וחוזר אחרי יותר ימים (1, 3, 7, 16). כרטיס שלא ידעתם חוזר לקופסה 1 ויופיע שוב בסוף הסבב.'));
  const ctl = el('div', { class: 'row', style: 'margin-bottom:10px' }), sel = el('select', { 'aria-label': 'אילו כרטיסיות' });
  sel.innerHTML = `<option value="cov">השיעורים שלמדתם</option><option value="all">כל השיעורים והיסודות</option>${UNITS.map(u => `<option value="${u.id}">${esc(UT(u))}</option>`).join('')}`;
  sel.value = String(CSCOPE); sel.onchange = () => { CSCOPE = sel.value === 'cov' || sel.value === 'all' ? sel.value : +sel.value; route(); };
  ctl.append(sel); m.appendChild(ctl);
  const all = allCards(CSCOPE), t = today(), box = [0, 0, 0, 0, 0, 0];
  all.forEach(c => { const s = st.cards[c.k]; box[s ? s.box : 0]++; });
  m.appendChild(el('div', { class: 'boxes', style: 'margin-bottom:14px;grid-template-columns:repeat(6,minmax(0,1fr))' }, `<div><b>${box[0]}</b>חדשים</div>` + [1, 2, 3, 4, 5].map(i => `<div><b>${box[i]}</b>קופסה ${i}</div>`).join('')));
  const seen = all.filter(c => st.cards[c.k] && st.cards[c.k].due <= t), fresh = all.filter(c => !st.cards[c.k]);
  let q = shuffle(seen).concat(fresh.slice(0, 15)), done = 0, ok = 0;
  const area = el('div'); m.appendChild(area);
  const nextC = () => {
    area.innerHTML = '';
    if (!q.length) { area.appendChild(el('div', { class: 'empty' }, done ? `סיימתם את הסבב: ${ok} מתוך ${done} ידעתם. נתראה בחזרה הבאה.` : 'אין כרטיסיות לחזרה היום. מחר יגיעו עוד.')); if (fresh.length > 15 && done) area.appendChild(btn('עוד 15 כרטיסים חדשים', () => route(), 'btn sm')); navCounts(); return; }
    const c = q[0], s = st.cards[c.k];
    area.appendChild(el('div', { class: 'small muted' }, `נשארו ${q.length} · ${UL(c.u)} · ${s ? 'קופסה ' + s.box : 'כרטיס חדש'}`));
    const f = el('div', { class: 'flash', tabindex: 0, role: 'button', 'aria-label': 'הפיכת הכרטיס' }, `<div class="in2"><div class="face front"><small>${UL(c.u)}</small><b>${fmt(c.f)}</b><span class="small muted" style="margin-top:12px">לחצו או רווח כדי להפוך</span></div><div class="face back"><small>${fmt(c.f)}</small><div>${fmt(c.b)}</div>${LIFE.c[c.u + '|' + c.f] ? `<div class="ex">מהחיים: ${fmt(LIFE.c[c.u + '|' + c.f])}</div>` : ''}</div></div>`);
    const r = el('div', { class: 'row', style: 'justify-content:center;visibility:hidden' });
    const grade = good => { const b = good ? Math.min(5, (s ? s.box : 0) + 1) : 1; st.cards[c.k] = { box: b, due: good ? addD(t, gap(BOX[b - 1] || 1)) : t }; q.shift(); done++; if (good) ok++; else q.push(c); bump(); save(); nextC(); };
    r.append(btn('לא ידעתי', () => grade(false), 'btn bad'), btn('ידעתי', () => grade(true), 'btn ok'));
    const flip = () => { f.classList.toggle('flip'); r.style.visibility = 'visible'; };
    f.onclick = flip; f.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } };
    area.append(f, r);
  };
  nextC();
  return 'כרטיסיות';
}

/* ---------- mistakes ---------- */
function pageMist(m) {
  m.appendChild(el('h1', {}, 'יומן טעויות'));
  m.appendChild(el('p', { class: 'muted', style: 'max-width:68ch' }, 'כל שאלה או שלב שפספסתם נשמרים כאן. כשעונים נכון, הפריט יוצא מהיומן. בתרגילים חישוביים מקבלים תרגיל חדש מאותו סוג, לא את אותם מספרים.'));
  const open = openMist();
  if (!open.length) { m.appendChild(el('div', { class: 'empty' }, 'היומן ריק. טעויות מהתרגול יופיעו כאן.')); return 'יומן טעויות'; }
  const byU = {}; open.forEach(x => (byU[x.u] ||= []).push(x));
  Object.keys(byU).sort((a, b) => a - b).forEach(uid => {
    m.appendChild(el('h3', { style: 'margin-top:18px' }, U(uid) ? UT(U(uid)) : 'משולב'));
    byU[uid].forEach(x => {
      const c = el('div', { class: 'card' });
      if (x.k === 'q' || x.k === 'w') { const it = x.k === 'w' ? x.it : byRef(x.ref); if (!it) return; c.appendChild(el('div', { class: 'small muted' }, `טעיתם ${x.n} ${x.n > 1 ? 'פעמים' : 'פעם'} · לאחרונה ${hdate(x.t)}`)); c.appendChild(askItem(it, ok => { bump(); if (ok) { x.fixed = 1; toast('יצא מהיומן'); } else { x.n++; x.t = today(); } save(); })); }
      else { c.innerHTML = `<div class="row"><div style="flex:1 1 220px"><b>${GEN[x.g] ? GEN[x.g].t : x.g}</b><div class="small muted">השלב: ${fmt(x.l)} · ${x.n} ${x.n > 1 ? 'פעמים' : 'פעם'}</div></div></div>`;
        const area = el('div'); const go = btn('תרגיל חדש מאותו סוג', () => { go.remove(); area.appendChild(genBox(x.g, 'solo', p => { if (p) { x.fixed = 1; save(); toast('יצא מהיומן'); } })); }, 'btn sm'); $('.row', c).appendChild(go); c.appendChild(area); }
      m.appendChild(c);
    });
  });
  m.appendChild(btn('לנקות פריטים שכבר תוקנו', () => { st.mist = st.mist.filter(x => !x.fixed); save(); route(); }));
  return 'יומן טעויות';
}

/* ---------- mock exam ---------- */
let XCFG = { n: 20, min: 45, calc: 0, units: null };
function pageExam(m) {
  m.appendChild(el('h1', {}, 'מבחן מדומה'));
  const prevE = st.exams.slice(-5).reverse();
  const card = el('div', { class: 'card' });
  card.innerHTML = `<p style="max-width:68ch">שאלות מכל השיעורים שתבחרו, בלי משוב עד הסוף, עם שעון. כ־40% מהשאלות הן "מה יקרה אם…", ושאר השאלות בודקות הבנה, לא חישוב. בסוף: ציון לפי שיעור והסבר לכל שאלה. <span class="muted">הפורמט של המבחן האמיתי עוד לא ידוע, ולכן זה תרגול של שליפה תחת לחץ זמן ולא חיקוי שלו.</span></p>`;
  const units = XCFG.units || studied(); const chk = el('div', { class: 'chk' });
  UNITS.forEach(u => { const l = el('label', {}, `<input type="checkbox" value="${u.id}" ${units.includes(u.id) ? 'checked' : ''}> ${u.id || 'יסודות'}`); l.title = u.title; chk.appendChild(l); });
  const opt = (lab, key, vals, f) => { const s = el('select', { 'aria-label': lab }); s.innerHTML = vals.map(v => `<option value="${v}" ${XCFG[key] === v ? 'selected' : ''}>${f(v)}</option>`).join(''); s.onchange = () => XCFG[key] = +s.value; const w = el('label', { class: 'sl' }); w.append(el('span', { style: 'font-weight:600;font-size:14px' }, lab), s); return w; };
  const ctl = el('div', { class: 'ctl' }); ctl.append(opt('מספר שאלות', 'n', [10, 20, 30], v => v + ' שאלות'), opt('זמן', 'min', [20, 45, 60, 90], v => v + ' דקות'), opt('תרגילים חישוביים ידניים', 'calc', [0, 1, 2, 3], v => v ? v + ' (שווים 2 נק׳ כל אחד)' : 'בלי (מומלץ)'));
  card.append(el('h3', {}, 'שיעורים'), chk, ctl);
  const go = btn('להתחיל את המבחן', () => { const ids = $$('input:checked', chk).map(x => +x.value); if (!ids.length) { toast('בחרו לפחות שיעור אחד'); return; } XCFG.units = ids; startExam(m, ids); }, 'btn mg');
  card.appendChild(el('div', { class: 'row', style: 'margin-top:12px' })).appendChild(go);
  m.appendChild(card);
  if (prevE.length) m.appendChild(el('div', { class: 'card flat' }, `<h3>מבחנים קודמים</h3><table class="t"><tr><th>תאריך</th><th>שאלות</th><th>ציון</th></tr>${prevE.map(e => `<tr><td>${hdate(e.d)}</td><td class="num">${e.n}</td><td class="num">${Math.round(e.sc * 100)}%</td></tr>`).join('')}</table>`));
  return 'מבחן מדומה';
}
function startExam(m, ids) {
  const nw = Math.round(XCFG.n * .4), items = shuffle([...shuffle(pool(ids)).slice(0, XCFG.n - nw), ...wiItems(ids, nw)]).map(x => ({ ...x, kind: 'q' }));
  const gks = ids.flatMap(id => U(id).gens);
  for (let i = 0; i < XCFG.calc && gks.length; i++) { const k = pick(gks); let P; try { P = GEN[k].make(); } catch (e) { continue; } items.push({ kind: 'g', k, P, u: GEN[k].u }); }
  const ans = items.map(x => x.kind === 'g' ? x.P.steps.map(() => null) : null);
  let cur = 0, end = Date.now() + XCFG.min * 60000; const t0 = Date.now();
  m.innerHTML = ''; EXAM_ON = true;
  const top = el('div', { class: 'row', style: 'position:sticky;top:0;z-index:5;background:var(--bg);padding:8px 0;border-bottom:1px solid var(--line);margin-bottom:12px' });
  const tm = el('span', { class: 'timer', role: 'timer' }), nav = el('div', { class: 'qnav' }), fin = btn('הגשה', () => confirmEnd(), 'btn sm mg');
  top.append(tm, el('span', { class: 'sp' }), fin); m.append(top, nav); const area = el('div', { style: 'margin-top:12px' }); m.appendChild(area);
  const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); tm.textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`; tm.classList.toggle('low', s < 300); if (s <= 0) finish(); };
  clearInterval(TIMER); TIMER = setInterval(tick, 1000); tick();
  const answered = i => items[i].kind === 'g' ? ans[i].some(v => v != null && v !== '') : ans[i] != null && ans[i] !== '';
  const drawNav = () => { nav.innerHTML = ''; items.forEach((_, i) => { const b = el('button', { type: 'button', class: (answered(i) ? 'a ' : '') + (i === cur ? 'cur' : ''), 'aria-label': 'שאלה ' + (i + 1) }, i + 1); b.onclick = () => { cur = i; draw(); }; nav.appendChild(b); }); };
  const choice = (opts, val, on) => { const box = el('div', { class: 'opts' }); opts.forEach((t, j) => { const b = el('button', { type: 'button', class: 'opt' + (val === j ? ' sel' : '') }, `<span class="l">${LET[j]}</span><span>${fmt(t)}</span>`); b.onclick = () => { $$('.opt', box).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); on(j); drawNav(); }; box.appendChild(b); }); return box; };
  const numIn = (val, on) => { const i = el('input', { type: 'text', inputmode: 'decimal', dir: 'ltr', autocomplete: 'off', 'aria-label': 'תשובה' }); i.value = val || ''; i.oninput = () => { on(i.value); drawNav(); }; return i; };
  function draw() {
    drawNav(); area.innerHTML = ''; const x = items[cur], c = el('div', { class: 'card' });
    c.appendChild(el('div', { class: 'small muted' }, `שאלה ${cur + 1} מתוך ${items.length}${x.kind === 'g' ? ' · תרגיל חישובי, 2 נקודות' : ''}`));
    if (x.kind === 'q') { const it = x.it; c.appendChild(el('div', { class: 'qt', style: 'font-weight:600;margin:8px 0 12px' }, fmt(it.q)));
      if (it.type === 'num') c.appendChild(numIn(ans[cur], v => ans[cur] = v)); else c.appendChild(choice(it.type === 'tf' ? ['נכון', 'לא נכון'] : it.opts, ans[cur], j => ans[cur] = j)); }
    else { c.appendChild(el('div', { class: 'prob' }, fmt(x.P.problem))); x.P.steps.forEach((s, j) => { const r = el('div', { class: 'step' }, `<div class="sn">${j + 1}</div><div><div class="sl2">${fmt(s.l)}</div></div>`); $('.sl2', r).parentNode.appendChild(s.mc ? choice(s.mc, ans[cur][j], v => ans[cur][j] = v) : numIn(ans[cur][j], v => ans[cur][j] = v)); c.appendChild(r); }); }
    const r = el('div', { class: 'row', style: 'margin-top:14px' }); if (cur > 0) r.appendChild(btn('הקודמת', () => { cur--; draw(); })); r.appendChild(el('span', { class: 'sp' })); if (cur < items.length - 1) r.appendChild(btn('הבאה', () => { cur++; draw(); }, 'btn sm'));
    c.appendChild(r); area.appendChild(c);
  }
  function confirmEnd() { const left = items.filter((_, i) => !answered(i)).length; area.innerHTML = ''; const c = el('div', { class: 'card' }, `<h3>${left ? `${left} שאלות בלי תשובה.` : 'עניתם על הכול.'} להגיש?</h3>`); const r = el('div', { class: 'row' }); r.append(btn('להגיש', finish, 'btn mg'), btn('חזרה למבחן', draw)); c.appendChild(r); area.appendChild(c); }
  function finish() {
    clearInterval(TIMER); EXAM_ON = false; let pts = 0, tot = 0; const per = {}, rev = [];
    const okItem = (it, a) => it.type === 'num' ? (a != null && a !== '' && numOk(a, it.a, it.tol)) : it.type === 'tf' ? a === (it.a ? 0 : 1) : a === it.a;
    items.forEach((x, i) => {
      const P = per[x.u] ||= [0, 0];
      if (x.kind === 'q') { const ok = okItem(x.it, ans[i]); pts += ok; tot++; P[0] += ok; P[1]++; if (!ok) logMiss(missOf(x)); rev.push({ x, ok, a: ans[i] }); }
      else { const okS = x.P.steps.map((s, j) => s.mc ? ans[i][j] === s.a : (ans[i][j] != null && ans[i][j] !== '' && numOk(ans[i][j], s.v, s.tol))); const f = okS.filter(Boolean).length / Math.max(1, okS.length); pts += 2 * f; tot += 2; P[0] += 2 * f; P[1] += 2; okS.forEach((o, j) => { if (!o) logMiss({ k: 'g', g: x.k, u: x.u, l: x.P.steps[j].l }); }); rev.push({ x, okS, a: ans[i] }); }
    });
    const sc = tot ? pts / tot : 0, mins = Math.round((Date.now() - t0) / 60000); st.exams.push({ d: today(), sc, n: items.length, mins }); bump(); save();
    m.innerHTML = '';
    m.appendChild(el('div', { class: 'card' }, `<div class="stats"><div class="stat"><b>${Math.round(sc * 100)}%</b><span>ציון</span></div><div class="stat"><b>${F(pts, 1)}/${tot}</b><span>נקודות</span></div><div class="stat"><b>${mins}</b><span>דקות</span></div></div><h3 style="margin-top:16px">לפי שיעור</h3><div class="bars">${Object.keys(per).sort((a, b) => a - b).map(u => `<div class="br"><span>${U(u) ? UL(u) : 'משולב'}</span><div class="pbar"><i style="width:${per[u][0] / per[u][1] * 100}%"></i></div><span class="v">${Math.round(per[u][0] / per[u][1] * 100)}%</span></div>`).join('')}</div><p class="small muted" style="margin-top:10px">כל מה שפספסתם נכנס ל<a href="#mistakes">יומן הטעויות</a>. השיעורים עם הציון הנמוך הם המקום הראשון לחזור אליו.</p>`));
    m.appendChild(el('h2', { style: 'margin-top:20px' }, 'כל השאלות, עם הסברים'));
    rev.forEach((r, i) => {
      const c = el('div', { class: 'card' }), x = r.x;
      if (x.kind === 'q') { const it = x.it, opts = it.type === 'tf' ? ['נכון', 'לא נכון'] : it.opts, a = it.type === 'tf' ? (it.a ? 0 : 1) : it.a;
        c.innerHTML = `<div class="small muted">${i + 1} · ${UL(x.u)} · <b class="${r.ok ? 'ok' : 'bad'}">${r.ok ? 'נכון' : 'שגוי'}</b></div><div class="qt" style="font-weight:600;margin:6px 0">${fmt(it.q)}</div>` +
          (it.type === 'num' ? `<p>ענית: <span class="ans">${esc(r.a == null || r.a === '' ? '—' : r.a)}</span> · התשובה: <span class="ans">${ansF(it.a)}</span></p>` : `<div class="opts">${opts.map((t, j) => `<div class="opt ${j === a ? 'right' : j === r.a ? 'wrong' : ''}"><span class="l">${LET[j]}</span><span>${fmt(t)}</span></div>`).join('')}</div>`) + `<div class="why">${fmt(it.ex || '')}</div>`; }
      else { c.innerHTML = `<div class="small muted">${i + 1} · ${GEN[x.k].t}</div><div class="prob">${fmt(x.P.problem)}</div>` + x.P.steps.map((s, j) => `<div class="step ${r.okS[j] ? 'done' : 'miss'}"><div class="sn">${j + 1}</div><div><div class="sl2">${fmt(s.l)}</div><div>ענית: ${s.mc ? `<b>${r.a[j] == null ? '—' : fmt(s.mc[r.a[j]])}</b>` : `<span class="ans">${r.a[j] == null || r.a[j] === '' ? '—' : esc(r.a[j])}</span>`} · התשובה: ${s.mc ? `<b>${fmt(s.mc[s.a])}</b>` : `<span class="ans">${ansF(s.v)}</span>`}</div><div class="why">${fmt(s.why || '')}</div></div></div>`).join(''); }
      m.appendChild(c);
    });
    m.appendChild(el('a', { class: 'btn', href: '#exam', onclick: () => setTimeout(route, 0) }, 'מבחן חדש'));
    window.scrollTo(0, 0);
  }
  draw();
}

/* ---------- formula sheet (editable, with personal notes) ---------- */
let SHEET = null;
const SH_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'P', 'BR', 'SPAN', 'DIV', 'DL', 'DT', 'DD', 'H3', 'H4', 'SUB', 'SUP', 'CODE', 'MARK', 'TABLE', 'TBODY', 'THEAD', 'TR', 'TD', 'TH']);
const SH_DROP = /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|LINK|META|TEMPLATE|SVG|IMG|VIDEO|AUDIO|FORM|INPUT|TEXTAREA|BUTTON)$/;
function sanitize(html) {
  const d = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html'), root = d.body.firstChild;
  const walk = n => [...n.children].forEach(c => {
    if (!SH_TAGS.has(c.tagName)) { if (SH_DROP.test(c.tagName)) c.replaceWith(); else { walk(c); c.replaceWith(...c.childNodes); } return; }
    [...c.attributes].forEach(a => { if (!(a.name === 'class' && /^(f|f block|mynote)$/.test(a.value))) c.removeAttribute(a.name); });
    walk(c);
  });
  if (!root) return ''; walk(root); return root.innerHTML;
}
const sheetBase = u => `${fmt(u.sum)}<dl>${u.cards.map(c => `<dt>${fmt(c[0])}</dt><dd>${fmt(c[1])}</dd>`).join('')}</dl>`;
const sheetBody = id => { const e = st.sheet && st.sheet[id]; return e != null ? sanitize(e) : sheetBase(U(id)); };
const noteHTML = t => t && t.trim() ? `<div class="mynote"><b>ההערות שלי</b><div>${esc(t).replace(/\n/g, '<br>')}</div></div>` : '';
function sheetHTML(ids) { const n = st.notes || {}; return noteHTML(n.g) + ids.map(id => { const u = U(id); return `<h2>${UN(u)}${u.title}</h2>${noteHTML(n[id])}${sheetBody(id)}`; }).join(''); }
function setNote(id, v) { st.notes ||= {}; if (v.trim()) st.notes[id] = v; else delete st.notes[id]; }
function noteBox(id, label) {
  const w = el('label', { class: 'notebox' }), ta = el('textarea', { rows: 3, placeholder: 'מה המרצה הדגיש, טריק לזכור, דוגמה מהכיתה…' });
  ta.value = (st.notes || {})[id] || ''; let t = null;
  ta.oninput = () => { clearTimeout(t); t = setTimeout(() => { setNote(id, ta.value); save(); }, 500); };
  ta.onblur = () => { clearTimeout(t); setNote(id, ta.value); save(); };
  w.append(el('span', {}, label), ta); return w;
}
function pageSheet(m) {
  m.appendChild(el('h1', {}, 'דף נוסחאות'));
  m.appendChild(el('p', { class: 'muted', style: 'max-width:70ch' }, 'בחרו שיעורים. אפשר להוסיף הערות משלכם לכל שיעור, וללחוץ על כל טקסט בדף כדי לערוך, למחוק או להוסיף. הכול נשמר אוטומטית. "הורדה" שומרת קובץ שנפתח בדפדפן ומציע מיד הדפסה או שמירה כ־PDF. בטלפון: פותחים את הקובץ שירד ולוחצים על הכפתור "הדפסה / שמירה כ־PDF" שבראשו.'));
  const ids = SHEET || studied(), chk = el('div', { class: 'chk' });
  UNITS.forEach(u => chk.appendChild(el('label', {}, `<input type="checkbox" value="${u.id}" ${ids.includes(u.id) ? 'checked' : ''}> ${UN(u)}${u.title.split(':')[0]}`)));
  const ed = el('div', { class: 'sheet sheet-ed', style: 'margin-top:14px' }), r = el('div', { class: 'row', style: 'margin-top:12px' });
  const sel = () => $$('input:checked', chk).map(x => +x.value);
  const tool = (cmd, label, title) => { const b = btn(label, null, 'btn sm ghost'); b.title = title; b.onmousedown = e => e.preventDefault(); b.onclick = () => { try { document.execCommand(cmd); } catch (e) { } }; return b; };
  const draw = () => {
    SHEET = sel(); ed.innerHTML = '';
    ed.appendChild(noteBox('g', 'הערות כלליות לראש הדף'));
    if (!SHEET.length) { ed.appendChild(el('p', {}, 'לא נבחרו שיעורים.')); return; }
    SHEET.forEach(id => {
      const u = U(id), edited = st.sheet && st.sheet[id] != null, sec = el('section', { class: 'shu' });
      sec.appendChild(el('h2', {}, `${UN(u)}${u.title}`));
      sec.appendChild(noteBox(id, 'ההערות שלי מהשיעור'));
      const tb = el('div', { class: 'row shtool' }); tb.append(tool('bold', 'B', 'הדגשה'), tool('insertUnorderedList', '• רשימה', 'רשימה'), tool('removeFormat', 'ניקוי עיצוב', 'ניקוי עיצוב'), el('span', { class: 'sp' }));
      const body = el('div', { class: 'shbody', contenteditable: 'true', spellcheck: 'false', 'aria-label': 'טקסט דף הנוסחאות של שיעור ' + id }, sheetBody(id));
      const reset = btn('שחזור הטקסט המקורי', () => { delete st.sheet[id]; save(); draw(); }, 'linkbtn');
      reset.style.visibility = edited ? 'visible' : 'hidden'; tb.appendChild(reset);
      let t = null; const store = () => { st.sheet ||= {}; st.sheet[id] = sanitize(body.innerHTML); save(); reset.style.visibility = 'visible'; };
      body.oninput = () => { clearTimeout(t); t = setTimeout(() => { t = null; store(); }, 700); };
      body.onblur = () => { if (t) { clearTimeout(t); t = null; store(); } };
      body.onpaste = e => { const cd = e.clipboardData; if (cd) { e.preventDefault(); document.execCommand('insertText', false, cd.getData('text/plain')); } };
      sec.append(tb, body); ed.appendChild(sec);
    });
  };
  chk.onchange = draw;
  const flush = () => { const a = document.activeElement; if (a && ed.contains(a)) a.blur(); };
  const dl = btn('הורדה להדפסה / PDF', async () => {
    flush(); const d = await claude_use('downloads');
    const doc = `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>דף נוסחאות: שיטות מחקר מתקדמות</title><style>body{font:11.5px/1.45 Heebo,Arial,sans-serif;margin:14mm;color:#111;columns:2;column-gap:10mm}h1{column-span:all;font-size:20px;margin:0 0 6px}h2{font-size:14px;border-bottom:1.5px solid #111;margin:10px 0 4px;break-after:avoid}ul{padding-inline-start:1.2em;margin:3px 0}dl{margin:4px 0}dt{font-weight:700}dd{margin:0 0 3px}.f{font-family:Consolas,monospace;background:#f1f1ea;padding:0 3px;border-radius:3px;direction:ltr;unicode-bidi:isolate}.f.block{display:block;white-space:pre-wrap}.mynote{border-right:3px solid #d6127e;background:#fdf0f6;padding:4px 8px;margin:4px 0;break-inside:avoid}@page{size:A4;margin:0}.pbtn{column-span:all;display:block;width:100%;margin:0 0 12px;padding:14px;font:700 17px Heebo,Arial,sans-serif;border:0;border-radius:12px;background:#d6127e;color:#fff;cursor:pointer}.phint{column-span:all;font-size:13px;color:#555;margin:0 0 12px}@media screen and (max-width:700px){body{columns:1;margin:14px;font-size:15px;line-height:1.55}h2{font-size:17px}}@media print{.pbtn,.phint{display:none}}</style></head><body><button class="pbtn" type="button" onclick="print()">הדפסה / שמירה כ־PDF</button><p class="phint">בחלון ההדפסה בוחרים "שמירה כ־PDF" כיעד. בטלפון זה נמצא בתפריט השיתוף או ההדפסה של הדפדפן.</p><h1>דף נוסחאות · שיטות מחקר מתקדמות, סמסטר א׳</h1>${sheetHTML(sel())}<script>addEventListener('load',()=>setTimeout(()=>print(),300))<\/script></body></html>`;
    if (!d) { /* standalone HTML file (shared outside Claude): a plain browser download */ try { const a = el('a', { href: URL.createObjectURL(new Blob([doc], { type: 'text/html' })), download: 'stats-formula-sheet.html' }); document.body.appendChild(a); a.click(); a.replaceWith(); toast('הקובץ ירד. פתחו אותו ובחרו "שמירה כ־PDF".'); } catch (e) { toast('ההורדה לא זמינה כאן. אפשר להעתיק את הטקסט.'); } return; }
    try { await d.save({ filename: 'stats-formula-sheet.html', data: doc }); toast('הקובץ נשמר. פתחו אותו ובחרו "שמירה כ־PDF".'); } catch (e) { if (e && e.code !== 'declined') toast('ההורדה לא הצליחה. אפשר להעתיק את הטקסט.'); }
  }, 'btn');
  const cp = btn('העתקת הטקסט', async () => { flush(); const tmp = el('div', { style: 'position:fixed;left:-9999px;white-space:pre-wrap' }, sheetHTML(sel())); document.body.appendChild(tmp); const txt = tmp.innerText; tmp.replaceWith(); try { await navigator.clipboard.writeText(txt); toast('הועתק'); } catch (e) { toast('סמנו את הטקסט והעתיקו ידנית'); } });
  r.append(dl, cp);
  m.append(chk, r, ed); draw();
  return 'דף נוסחאות';
}
const claude_use = async n => { try { return window.claude && claude.use ? await claude.use(n) : null; } catch (e) { return null; } };

/* ---------- method ---------- */
function pageMethod(m) {
  const M = [
    ['סימולציה של חזרות רבות', 'מעבדות "אלפי מדגמים" בכל שיעור: התפלגות דגימה, עוצמה, BF, הטיה, מולטיקולינאריות', 'כשרואים תוחלת והתפלגות נבנות מאלפי חזרות, מבינים מה נוסחה אומרת בלי לחשב אותה ידנית. זה גם הדגש של המרצה בקורס: הבנה עמוקה, לא חישוב.', 'Chance, delMas & Garfield, 2004; Tintle et al., 2011'],
    ['חיזוי "מה יקרה אם"', 'שאלות "מה יקרה אם…" בכל שיעור ובמבחן המדומה', 'לחזות את ההשפעה של שינוי אחד (n, α, Prior, מרכוז) מחייב מודל מנטלי של המנגנון, ולא רק זיכרון של נוסחה.', 'Crouch et al., 2004'],
    ['תרגול שליפה', 'בדיקות קצרות בסוף כל קטע, מבחן שיעור, תרגול משולב, כרטיסיות', 'לשלוף מהזיכרון משפר שימור יותר מקריאה חוזרת, גם בלי משוב. זו אחת משתי הטכניקות היחידות שקיבלו "תועלת גבוהה" בסקירה של Dunlosky ועמיתיו.', 'Roediger & Karpicke, 2006; Dunlosky et al., 2013; Adesope et al., 2017 (מטא־אנליזה)'],
    ['חזרה מרווחת', 'חזרות על כל שיעור אחרי 1, 3, 7, 14 ו־30 ימים; כרטיסיות לייטנר', 'פיזור החזרות לאורך זמן עדיף על ריכוז. המרווח האופטימלי הוא בערך 10%–20% מהזמן עד המבחן, ולכן כשמזינים תאריך מבחן הכלי דוחס את המרווחים ל־20% מהימים שנשארו.', 'Cepeda et al., 2006; Cepeda et al., 2008'],
    ['שזירה (interleaving)', 'תרגול משולב, מחולל "מעורב", "איזה ניתוח מתאים?"', 'ערבוב סוגי בעיות מאלץ להחליט קודם איזה כלי מתאים, וזו בדיוק המיומנות שנבחנת. האפקט חזק במיוחד כשהקטגוריות דומות זו לזו.', 'Rohrer & Taylor, 2007; Brunmair & Richter, 2019 (מטא־אנליזה)'],
    ['דוגמאות פתורות ודעיכה', 'לשונית "דוגמה פתורה": פתורה, חצי פתורה, לבד', 'למתחילים, דוגמה פתורה מלמדת יותר מפתרון עצמאי. כשהמומחיות עולה, היתרון מתהפך, ולכן הפתרון "דועך" בהדרגה.', 'Sweller & Cooper, 1985; Renkl & Atkinson, 2003; Kalyuga et al., 2003'],
    ['הסבר עצמי', '"למה? הסבירו לעצמכם, ואז פתחו" בכל שלב פתור', 'לומדים שמסבירים לעצמם כל שלב מבינים לעומק יותר מאלה שרק קוראים.', 'Chi et al., 1994; Bisra et al., 2018 (מטא־אנליזה)'],
    ['חיזוי לפני הדגמה', 'משימות חיזוי בכל מעבדה', 'הדגמה מלמדת הרבה יותר כשמנבאים את התוצאה לפניה. בלי חיזוי, צופים מתקנים פחות תפיסות שגויות.', 'Crouch et al., 2004'],
    ['ייצוג כפול', 'כל מושג מופיע גם כגרף חי שמזיזים וגם כמילים ונוסחה', 'מילים יחד עם תמונה מתאימה מלמדות יותר ממילים לבד.', 'Mayer, 2009'],
    ['למידה מטעויות ומשוב', 'משוב מיידי עם הסבר, יומן טעויות שחוזר עד לתשובה נכונה', 'משוב מסביר עדיף על "נכון/לא נכון", וטעות שמתוקנת נזכרת היטב.', 'Hattie & Timperley, 2007; Metcalfe, 2017'],
  ];
  m.appendChild(el('h1', {}, 'איך הכלי בנוי, ולמה'));
  m.appendChild(el('p', { class: 'muted', style: 'max-width:68ch' }, 'כל רכיב בכלי מבוסס על ממצא מחקרי בלמידה. ההסבר המלא, עם תוכנית שבועית, נמצא במסמך תוכנית הלימוד.'));
  M.forEach(([t, where, why, src]) => m.appendChild(el('div', { class: 'card' }, `<h3>${t}</h3><p><span class="tag">בכלי</span> ${where}</p><p>${why}</p><p class="small muted">${src}</p>`)));
  m.appendChild(el('div', { class: 'card flat' }, `<h3>שגרה מומלצת לשבוע</h3><ol><li>ביום ההרצאה: לשונית "לימוד" ושאלות הבדיקה, ואז המעבדה עם משימות החיזוי.</li><li>למחרת: דוגמאות פתורות עד רמת "לבד", ואז מבחן השיעור.</li><li>כל יום, 15–20 דקות: מה שמופיע ב"התוכנית להיום" (חזרות, כרטיסיות, טעויות).</li><li>פעם בשבוע: תרגול משולב או מבחן מדומה קצר על כל מה שנלמד.</li><li>לפני מטלה: לשונית R, להריץ ולשנות בעצמכם, ואז לכתוב את הקוד של המטלה לבד.</li></ol>`));
  return 'השיטה';
}

/* ---------- boot ---------- */
shell();
addEventListener('hashchange', () => { if (EXAM_ON && !location.hash.startsWith('#exam')) { /* leaving an exam abandons it */ } route(); });
route();
(async () => {
  try {
    const db = await claude_use('db'), user = await claude_use('user');
    if (!db || !user) { setSync('נשמר בדפדפן הזה בלבד'); return; }
    const id = await user.id(); if (!id) { setSync('נשמר בדפדפן הזה בלבד'); return; }
    const ref = db.doc('data/users/' + id + '/state');
    const snap = await Promise.race([ref.get(), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 10000))]);
    DB = ref;
    if (snap.exists) {
      const d = snap.data(); let remote = null; try { remote = JSON.parse(d.s); } catch (e) { }
      if (remote && (remote.upd || 0) > (st.upd || 0)) { st = migrate(Object.assign(fresh(), remote)); try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { } if (!EXAM_ON) { buildNav(); route(); } }
      else if ((st.upd || 0) > (d.upd || 0)) push();
    } else if (!(snap.metadata && snap.metadata.fromCache) && st.upd) push();
    setSync('ההתקדמות נשמרת בחשבון שלכם');
  } catch (e) { setSync('נשמר בדפדפן הזה בלבד'); }
})();
