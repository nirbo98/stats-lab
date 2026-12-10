/* ===================== STATS ENGINE ===================== */
const S = (() => {
  const sum = a => a.reduce((s, x) => s + x, 0);
  const mean = a => a.length ? sum(a) / a.length : NaN;
  const variance = a => { const m = mean(a); return sum(a.map(x => (x - m) ** 2)) / (a.length - 1); };
  const sd = a => Math.sqrt(variance(a));
  const median = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
  const quantile = (a, p) => { const b = a.slice().sort((x, y) => x - y); const h = (b.length - 1) * p, lo = Math.floor(h); return b[lo] + (h - lo) * ((b[lo + 1] ?? b[lo]) - b[lo]); };
  const cor = (x, y) => { const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } return sxy / Math.sqrt(sxx * syy); };

  /* ---------- RNG (seedable) ---------- */
  let seed = (Date.now() % 2147483646) + 1;
  const setSeed = s => { seed = (s % 2147483646) + 1; };
  const rand = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
  let spare = null;
  const randn = () => { if (spare != null) { const s = spare; spare = null; return s; } let u, v, r; do { u = rand() * 2 - 1; v = rand() * 2 - 1; r = u * u + v * v; } while (r >= 1 || r === 0); const m = Math.sqrt(-2 * Math.log(r) / r); spare = v * m; return u * m; };
  const rint = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const pick = a => a[Math.floor(rand() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rexp = () => -Math.log(1 - rand());
  const rgamma = k => { if (k < 1) return rgamma(k + 1) * Math.pow(rand(), 1 / k); const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { x = randn(); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = rand(); if (u < 1 - .0331 * x ** 4 || Math.log(u) < .5 * x * x + d * (1 - v + Math.log(v))) return d * v; } };
  const rbeta = (a, b) => { const x = rgamma(a); return x / (x + rgamma(b)); };

  /* ---------- special functions ---------- */
  function lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t);
    let s = 1.000000000190015; for (let j = 0; j < 6; j++) s += c[j] / ++y;
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function betacf(a, b, x) {
    const FP = 1e-300; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-14) break;
    }
    return h;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  const dbeta = (x, a, b) => (x <= 0 || x >= 1) ? 0 : Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - (lgamma(a) + lgamma(b) - lgamma(a + b)));
  const pbeta = (x, a, b) => ibeta(x, a, b);
  const qbeta = (p, a, b) => { let lo = 0, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (ibeta(m, a, b) < p) lo = m; else hi = m; } return (lo + hi) / 2; };

  /* normal */
  const dnorm = (x, m = 0, s = 1) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
  function erf(x) { const t = 1 / (1 + 0.5 * Math.abs(x)); const y = 1 - t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? y : -y; }
  const pnorm = (x, m = 0, s = 1) => 0.5 * (1 + erf((x - m) / (s * Math.SQRT2)));
  function qnorm(p) { // Acklam
    if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
      b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
      c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
      d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], pl = 0.02425;
    let q, r;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  /* t */
  const dt = (x, v) => Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + x * x / v));
  const pt = (x, v) => { const ib = ibeta(v / (v + x * x), v / 2, 0.5); return x >= 0 ? 1 - ib / 2 : ib / 2; };
  const qt = (p, v) => { let lo = -60, hi = 60; for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if (pt(m, v) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
  /* F, chi2 */
  const pf = (f, d1, d2) => f <= 0 ? 0 : ibeta(d1 * f / (d1 * f + d2), d1 / 2, d2 / 2);
  const dbinom = (k, n, p) => Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p));
  const logistic = z => 1 / (1 + Math.exp(-z));

  /* ---------- Bayes factor (JZS, Rouder et al. 2009) ---------- */
  // one-sample: N = n, df = n-1; two-sample: N = n1n2/(n1+n2), df = n1+n2-2. r = Cauchy prior scale
  function bf10t(t, N, df, r = Math.SQRT1_2) {
    const lnull = -(df + 1) / 2 * Math.log(1 + t * t / df);
    // integrate over g with substitution g = exp(u)
    let s = 0; const lo = -14, hi = 14, K = 700, h = (hi - lo) / K;
    for (let i = 0; i <= K; i++) {
      const u = lo + i * h, g = Math.exp(u);
      const a = 1 + N * g * r * r;
      const lf = -0.5 * Math.log(a) - (df + 1) / 2 * Math.log(1 + t * t / (a * df)) - 0.5 * Math.log(2 * Math.PI) - 1.5 * u - 1 / (2 * g) + u; // + u for dg = g du
      const w = (i === 0 || i === K) ? 1 : (i % 2 ? 4 : 2);
      s += w * Math.exp(lf - lnull);
    }
    return s * h / 3;
  }
  const bfLabel = bf => { const b = bf >= 1 ? bf : 1 / bf, side = bf >= 1 ? 'H1' : 'H0'; if (b < 1.0001) return 'אין עדיפות לאף השערה'; const w = b < 3 ? 'ראיה חלשה (אנקדוטלית)' : b < 10 ? 'ראיה בינונית' : b < 30 ? 'ראיה חזקה' : b < 100 ? 'ראיה חזקה מאוד' : 'ראיה מכרעת'; return `${w} לטובת ${side}`; };

  /* ---------- linear algebra & models ---------- */
  function solve(A, b) { // Gaussian elimination, A n×n
    const n = A.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c]; if (Math.abs(d) < 1e-12) return null;
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / d; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  }
  function inv(A) { const n = A.length; return A.map((_, j) => solve(A, A.map((_, i) => i === j ? 1 : 0))).reduce((R, col, j) => { col.forEach((v, i) => { R[i][j] = v; }); return R; }, A.map(() => Array(n).fill(0))); }
  // OLS: X rows (without intercept), returns b (with intercept first), se, t, p, R2
  function ols(X, y, ridge = 0) {
    const n = y.length, k = X[0] ? X[0].length : 0, Z = X.map(r => [1, ...r]), p = k + 1;
    const XtX = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => { let s = 0; for (let r = 0; r < n; r++) s += Z[r][i] * Z[r][j]; return s + (i === j && i > 0 ? ridge : 0); }));
    const Xty = Array.from({ length: p }, (_, i) => { let s = 0; for (let r = 0; r < n; r++) s += Z[r][i] * y[r]; return s; });
    const b = solve(XtX, Xty); if (!b) return null;
    const yhat = Z.map(r => r.reduce((s, v, i) => s + v * b[i], 0)), res = y.map((v, i) => v - yhat[i]);
    const my = mean(y), SST = sum(y.map(v => (v - my) ** 2)), SSE = sum(res.map(v => v * v));
    const df = n - p, s2 = SSE / df, Vi = inv(XtX);
    const se = Vi.map((r, i) => Math.sqrt(s2 * r[i]));
    const t = b.map((v, i) => v / se[i]), pv = t.map(v => 2 * (1 - pt(Math.abs(v), df)));
    const R2 = 1 - SSE / SST;
    return { b, se, t, p: pv, yhat, res, SSE, SST, R2, adjR2: 1 - (1 - R2) * (n - 1) / (n - p), df, s2 };
  }
  // standardized lasso/elastic net by coordinate descent (X standardized, y centered). alpha=1 lasso, 0 ridge
  function enet(X, y, lambda, alpha = 1, iters = 200) {
    const n = y.length, k = X[0].length, b = Array(k).fill(0), r = y.slice();
    for (let it = 0; it < iters; it++) {
      let maxd = 0;
      for (let j = 0; j < k; j++) {
        let rho = 0, xx = 0; for (let i = 0; i < n; i++) { rho += X[i][j] * (r[i] + X[i][j] * b[j]); xx += X[i][j] ** 2; }
        rho /= n; xx /= n;
        const st = Math.sign(rho) * Math.max(0, Math.abs(rho) - lambda * alpha);
        const nb = st / (xx + lambda * (1 - alpha));
        const d = nb - b[j]; if (d) { for (let i = 0; i < n; i++) r[i] -= X[i][j] * d; b[j] = nb; maxd = Math.max(maxd, Math.abs(d)); }
      }
      if (maxd < 1e-7) break;
    }
    return b;
  }
  // logistic regression via IRLS; X without intercept
  function logit(X, y, iters = 30) {
    const n = y.length, p = X[0].length + 1, Z = X.map(r => [1, ...r]); let b = Array(p).fill(0);
    for (let it = 0; it < iters; it++) {
      const mu = Z.map(r => logistic(r.reduce((s, v, i) => s + v * b[i], 0)));
      const W = mu.map(m => Math.max(m * (1 - m), 1e-9));
      const H = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => { let s = 0; for (let r = 0; r < n; r++) s += Z[r][i] * W[r] * Z[r][j]; return s; }));
      const g = Array.from({ length: p }, (_, i) => { let s = 0; for (let r = 0; r < n; r++) s += Z[r][i] * (y[r] - mu[r]); return s; });
      const d = solve(H, g); if (!d) break; b = b.map((v, i) => v + d[i]);
      if (Math.max(...d.map(Math.abs)) < 1e-8) break;
    }
    return b;
  }

  /* ---------- formatting ---------- */
  const r2 = (x, d = 2) => { if (!isFinite(x)) return x; const p = Math.pow(10, d); return Math.round(x * p) / p; };
  const fmt = (x, d = 2) => { if (x == null || Number.isNaN(x)) return '—'; if (!isFinite(x)) return x > 0 ? '∞' : '−∞'; const v = r2(x, d); return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: d }); };
  const fmtP = p => p < .001 ? '< .001' : fmt(p, 3).replace(/^0/, '');
  const fmtBF = b => b >= 1000 ? '> 1000' : b < 0.001 ? '< 0.001' : fmt(b, b < 10 ? 2 : 1);

  return { sum, mean, variance, sd, median, quantile, cor, rand, randn, rint, pick, shuffle, rexp, rgamma, rbeta, setSeed, lgamma, ibeta, dbeta, pbeta, qbeta, dnorm, pnorm, qnorm, dt, pt, qt, pf, dbinom, logistic, bf10t, bfLabel, solve, inv, ols, enet, logit, r2, fmt, fmtP, fmtBF };
})();
