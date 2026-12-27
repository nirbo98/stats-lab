/* ===================== UI + PLOT HELPERS ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function el(tag, attrs = {}, html) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) e[k] = v; else if (v != null) e.setAttribute(k, v); }
  if (html != null) e.innerHTML = html;
  return e;
}
// ⟦...⟧ → inline formula/code
// Hebrew words inside an LTR formula are isolated, so "a·תמיכה)·לחץ" keeps its left-to-right order
// .80 and −.16 lose their leading sign to the wrong side inside Hebrew text; an LRM before them (never inside a tag) keeps it in place
const TAG = '<\\/?[a-z][^>]*>', NUMRE = new RegExp(`(${TAG}|^|[^\\w\u200e.])([−-]\\.?\\d|\\.\\d)|${TAG}`, 'gi');
const ltrNum = s => String(s).replace(NUMRE, (m, a, n) => n ? a + '\u200e' + n : m);
const fmt = s => ltrNum(s).replace(/⟦([^⟧]*)⟧/g, (_, f) => `<span class="f">${f.replace(/[\u0590-\u05FF](?:[\u0590-\u05FF ]*[\u0590-\u05FF])?/g, '\u2068$&\u2069')}</span>`);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const F = S.fmt;

/* slider: returns {node, get, set} */
let SLID = 0;
function slider(o) {
  const id = 'sl' + (++SLID);
  const w = el('div', { class: 'sl' });
  w.innerHTML = `<label for="${id}"><span>${o.label}</span><output>${(o.show || (v => F(v, 2)))(o.value)}</output></label><input type="range" id="${id}" min="${o.min}" max="${o.max}" step="${o.step || 'any'}" value="${o.value}">`;
  const inp = $('input', w), out = $('output', w); inp.style.setProperty('--p', ((o.value - o.min) / (o.max - o.min) * 100) + '%');
  const show = () => { out.textContent = (o.show || (v => F(v, 2)))(+inp.value); inp.style.setProperty('--p', ((+inp.value - o.min) / (o.max - o.min) * 100) + '%'); };
  let lz = null; inp.oninput = () => { show(); if (!o.on) return; if (o.lazy) { clearTimeout(lz); lz = setTimeout(() => o.on(+inp.value), o.lazy); } else o.on(+inp.value); };
  return { node: w, get: () => +inp.value, set: v => { inp.value = v; show(); } };
}
function controls(...nodes) { const c = el('div', { class: 'ctl' }); nodes.forEach(n => c.appendChild(n.node || n)); return c; }
function btn(text, on, cls = 'btn sm ghost') { return el('button', { class: cls, type: 'button', onclick: on }, text); }
function seg(opts, val, on) { // segmented control
  const w = el('div', { class: 'seg', role: 'group' });
  opts.forEach(([k, t]) => { const b = el('button', { type: 'button', 'data-k': k, class: k === val ? 'on' : '' }, t); b.onclick = () => { $$('button', w).forEach(x => x.classList.toggle('on', x === b)); on(k); }; w.appendChild(b); });
  return w;
}

/* figure with ResizeObserver: draw(W,H) returns svg inner string */
const ROS = [];
function fig(h = 300, cls = '') {
  const box = el('div', { class: 'fig ' + cls, style: `min-height:${h}px` });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  box.appendChild(svg);
  let drawFn = null;
  const redraw = () => { if (!drawFn) return; const W = box.clientWidth, H = box.clientHeight; if (!W) return; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = drawFn(W, H); };
  const ro = new ResizeObserver(redraw); ro.observe(box); ROS.push(ro);
  return { node: box, svg, draw(fn) { drawFn = fn; redraw(); }, redraw };
}
/* axes builder */
function axes(W, H, o) {
  const m = Object.assign({ l: 46, r: 14, t: 14, b: 36 }, o.m || {});
  const [x0, x1] = o.x, [y0, y1] = o.y;
  const sx = v => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r);
  const sy = v => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
  const nice = (a, b, n) => { const span = b - a, step0 = span / n, p = Math.pow(10, Math.floor(Math.log10(step0))), f = step0 / p, st = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; const out = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) out.push(+v.toFixed(10)); return out; };
  const narrow = W < 520;
  const ticks = (a, b, n, f) => { f = f || (v => F(v, 2)); let t = nice(a, b, n); while (n > 1 && new Set(t.map(f)).size < t.length) { n--; t = nice(a, b, n); } return t; };
  let g = '';
  if (!o.noGrid) {
    (o.yt || ticks(y0, y1, narrow ? 3 : 5, o.yf)).forEach(v => { g += `<line class="gl" x1="${m.l}" x2="${W - m.r}" y1="${sy(v)}" y2="${sy(v)}"/>` + (o.noY ? '' : `<text class="tk" x="${m.l - 6}" y="${sy(v) + 4}" text-anchor="end">${(o.yf || (v => F(v, 2)))(v)}</text>`); });
  }
  (o.xt || ticks(x0, x1, narrow ? 4 : 8, o.xf)).forEach(v => { g += `<line class="ax" x1="${sx(v)}" x2="${sx(v)}" y1="${H - m.b}" y2="${H - m.b + 4}"/><text class="tk" x="${sx(v)}" y="${H - m.b + 17}" text-anchor="middle">${(o.xf || (v => F(v, 2)))(v)}</text>`; });
  g += `<line class="ax" x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}"/>`;
  const rtl = t => /[\u0590-\u05FF]/.test(t) ? ' direction="rtl"' : ''; // mixed Hebrew/Latin labels read right to left
  if (o.xl) g += `<text class="al" x="${(m.l + W - m.r) / 2}" y="${H - 3}" text-anchor="middle"${rtl(o.xl)}>${o.xl}</text>`;
  if (o.yl) g += `<text class="al" x="12" y="${(m.t + H - m.b) / 2}" text-anchor="middle" transform="rotate(-90 12 ${(m.t + H - m.b) / 2})"${rtl(o.yl)}>${o.yl}</text>`;
  const curve = (f, a = x0, b = x1, n = 220) => { let d = ''; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = f(x); if (!isFinite(y)) continue; d += (d ? 'L' : 'M') + sx(x).toFixed(1) + ',' + sy(Math.min(Math.max(y, y0 - (y1 - y0)), y1 + (y1 - y0))).toFixed(1); } return d; };
  const area = (f, a, b, n = 140) => { a = Math.max(a, x0); b = Math.min(b, x1); if (b <= a) return ''; let d = `M${sx(a)},${sy(Math.max(y0, 0))}`; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; d += `L${sx(x).toFixed(1)},${sy(Math.min(f(x), y1)).toFixed(1)}`; } return d + `L${sx(b)},${sy(Math.max(y0, 0))}Z`; };
  return { sx, sy, g, m, curve, area, W, H, narrow };
}
/* histogram counts */
function hist(data, a, b, bins) { const c = Array(bins).fill(0), w = (b - a) / bins; data.forEach(v => { const i = Math.floor((v - a) / w); if (i >= 0 && i < bins) c[i]++; }); return { c, w, a }; }
function histBars(A, h, scale, cls = 'bar', hl) { // scale: count -> y value
  let s = ''; h.c.forEach((n, i) => { if (!n) return; const x0 = h.a + i * h.w, x1 = x0 + h.w, yv = scale(n); s += `<rect class="${hl && hl(x0, x1) ? cls + ' hl' : cls}" x="${A.sx(x0) + .5}" y="${A.sy(yv)}" width="${Math.max(0, A.sx(x1) - A.sx(x0) - 1)}" height="${Math.max(0, A.sy(0) - A.sy(yv))}"/>`; });
  return s;
}
const txt = (x, y, t, cls = 'lb', anchor = 'middle') => { const m = String(t).replace(/<[^>]*>/g, '').match(/[A-Za-z\u0590-\u05FF]/), he = m && /[\u0590-\u05FF]/.test(m[0]); if (he && anchor !== 'middle') anchor = anchor === 'end' ? 'start' : 'end'; return `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}"${he ? ' direction="rtl"' : ''}>${t}</text>`; };
/* stat readout row */
function readout(items) { return `<div class="ro">${items.map(([k, v, c]) => `<div class="${c || ''}"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`; }
/* R code block with copy */
function rcode(code, note) {
  const w = el('div', { class: 'rc' });
  w.innerHTML = `<div class="rch"><span>R</span>${note ? `<small>${note}</small>` : ''}<button type="button" class="linkbtn">העתקה</button></div><pre dir="ltr"><code>${esc(code)}</code></pre>`;
  $('button', w).onclick = async e => { try { await navigator.clipboard.writeText(code); e.target.textContent = 'הועתק'; } catch (_) { e.target.textContent = 'סמנו והעתיקו ידנית'; } setTimeout(() => e.target.textContent = 'העתקה', 1600); };
  return w;
}
