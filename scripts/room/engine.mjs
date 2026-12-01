// Keyframe engine: records value tracks over time and compiles them to CSS
// @keyframes. Everything the SVG animates goes through here, so an SVG shown
// as a plain <img> (no scripts) can still play a scripted scene.

const EASE_DEF = {
  lin: null,
  io: [0.45, 0, 0.55, 1],
  sine: [0.37, 0, 0.63, 1],
  out: [0.22, 0.7, 0.35, 1],
  in: [0.6, 0, 0.85, 0.45],
};

function cubic(p1x, p1y, p2x, p2y) {
  const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
  const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
  const X = (t) => ((ax * t + bx) * t + cx) * t;
  const Y = (t) => ((ay * t + by) * t + cy) * t;
  return (x) => {
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 30; i++) {
      const v = X(t);
      if (Math.abs(v - x) < 1e-5) break;
      if (v < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return Y(t);
  };
}

const EASE_FN = Object.fromEntries(
  Object.entries(EASE_DEF).map(([k, v]) => [k, v ? cubic(...v) : (x) => x]),
);
const EASE_CSS = Object.fromEntries(
  Object.entries(EASE_DEF).map(([k, v]) => [k, v ? `cubic-bezier(${v.join(',')})` : 'linear']),
);

const EPS = 1e-6;

export class Track {
  constructor(v) {
    this.k = [{ t: 0, v, e: 'lin' }];
  }
  last() {
    return this.k[this.k.length - 1];
  }
  // Keyframe at time t; `e` is the easing of the segment that ends here.
  key(t, v, e = 'io') {
    const L = this.last();
    if (t < L.t - EPS) throw new Error(`track went back in time (${t} < ${L.t})`);
    if (t - L.t < EPS) {
      L.v = v;
      return;
    }
    this.k.push({ t, v, e });
  }
  hold(t) {
    const L = this.last();
    if (t > L.t + EPS) this.k.push({ t, v: L.v, e: 'lin' });
  }
  move(t0, t1, v, e = 'io') {
    this.hold(t0);
    this.key(t1, v, e);
  }
  jump(t, v) {
    this.hold(t);
    this.key(t + 0.002, v, 'lin');
  }
  at(t) {
    const k = this.k;
    if (t <= k[0].t) return k[0].v;
    for (let i = 1; i < k.length; i++) {
      if (t <= k[i].t) {
        const a = k[i - 1], b = k[i];
        const u = (t - a.t) / (b.t - a.t || 1);
        return a.v + (b.v - a.v) * EASE_FN[b.e](u);
      }
    }
    return k[k.length - 1].v;
  }
}

export class Timeline {
  constructor(state) {
    this.s0 = { ...state };
    this.tracks = new Map();
  }
  tr(key) {
    if (!this.tracks.has(key)) {
      if (!(key in this.s0)) throw new Error(`unknown key ${key}`);
      this.tracks.set(key, new Track(this.s0[key]));
    }
    return this.tracks.get(key);
  }
  cur(key) {
    const tr = this.tracks.get(key);
    if (tr) return tr.last().v;
    if (!(key in this.s0)) throw new Error(`unknown key ${key}`);
    return this.s0[key];
  }
  get(key, t) {
    const tr = this.tracks.get(key);
    return tr ? tr.at(t) : this.s0[key];
  }
  lastTime() {
    let m = 0;
    for (const tr of this.tracks.values()) m = Math.max(m, tr.last().t);
    return m;
  }
  stateAt(t) {
    const s = { ...this.s0 };
    for (const [k, tr] of this.tracks) s[k] = tr.at(t);
    return s;
  }
}

const r2 = (n) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? 0 : v;
};
const pct = (n) => `${Math.round(n * 1000) / 1000}%`;

function frames(el, tl, dur) {
  const times = new Set([0, dur]);
  for (const key of el.keys) {
    const tr = tl.tracks.get(key);
    if (!tr) continue;
    for (const k of tr.k) if (k.t > 0 && k.t < dur) times.add(k.t);
  }
  const ts = [...times].sort((a, b) => a - b);
  const out = ts.map((t) => {
    const vals = {};
    for (const key of el.keys) vals[key] = tl.get(key, t);
    return { t, css: el.css(vals, r2) };
  });
  // Easing for each segment comes from the track that changes at its end.
  for (let i = 0; i < out.length - 1; i++) {
    const t1 = out[i + 1].t;
    let ease = 'lin';
    for (const key of el.keys) {
      const tr = tl.tracks.get(key);
      if (!tr) continue;
      const k = tr.k.find((q) => Math.abs(q.t - t1) < EPS);
      if (k && k.e !== 'lin' && Math.abs(tl.get(key, out[i].t) - k.v) > 1e-4) {
        ease = k.e;
        break;
      }
    }
    out[i].ease = ease;
  }
  // Drop frames that sit between two identical neighbours.
  const slim = [];
  for (let i = 0; i < out.length; i++) {
    const p = out[i - 1], c = out[i], n = out[i + 1];
    if (p && n && p.css === c.css && c.css === n.css) continue;
    slim.push(c);
  }
  return slim;
}

const isConst = (f) => f.every((x) => x.css === f[0].css);

function keyframesCss(name, prop, f, dur) {
  // The most common easing becomes the animation default; only the other
  // segments spell theirs out.
  const count = {};
  for (const x of f.slice(0, -1)) count[x.ease] = (count[x.ease] || 0) + 1;
  const def = Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] || 'lin';
  const body = f
    .map((x, i) => {
      const e = i < f.length - 1 ? x.ease : def;
      const tf = e !== def ? `;animation-timing-function:${EASE_CSS[e]}` : '';
      return `${pct((x.t / dur) * 100)}{${prop}:${x.css}${tf}}`;
    })
    .join('');
  return { css: `@keyframes ${name}{${body}}`, ease: EASE_CSS[def] };
}

// elements: [{ sel, prop: 'transform'|'opacity', keys: [...], css(vals, r) }]
export function compile(elements, intro, introDur, loop, loopDur) {
  const rules = [];
  let n = 0;
  for (const el of elements) {
    const lf = frames(el, loop, loopDur);
    const base = lf[0].css;
    const inf = intro ? frames(el, intro, introDur) : null;
    const anims = [];
    if (inf && !(isConst(inf) && inf[0].css === base)) {
      const name = `i${n}`;
      const k = keyframesCss(name, el.prop, inf, introDur);
      rules.push(k.css);
      anims.push(`${name} ${r2(introDur)}s ${k.ease} both`);
    }
    if (!isConst(lf)) {
      const name = `l${n}`;
      const k = keyframesCss(name, el.prop, lf, loopDur);
      rules.push(k.css);
      anims.push(`${name} ${r2(loopDur)}s ${k.ease} ${intro ? r2(introDur) : 0}s infinite`);
    }
    const a = anims.length ? `;animation:${anims.join(',')}` : '';
    rules.push(`${el.sel}{${el.prop}:${base}${a}}`);
    n++;
  }
  return rules.join('\n');
}

// Small deterministic PRNG so a render can be reproduced from its seed.
export function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * next());
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.chance = (p) => next() < p;
  next.weighted = (pairs) => {
    const tot = pairs.reduce((s, [, w]) => s + w, 0);
    let x = next() * tot;
    for (const [v, w] of pairs) {
      x -= w;
      if (x <= 0) return v;
    }
    return pairs[pairs.length - 1][0];
  };
  return next;
}

// ---- tiny SVG helpers -------------------------------------------------------

export const f1 = (n) => {
  const v = Math.round(n * 10) / 10;
  return Object.is(v, -0) ? '0' : String(v);
};

export function pathD(pts) {
  return `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' ')}Z`;
}

export function poly(pts, fill, extra = '') {
  return `<path d="${pathD(pts)}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
}

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex([r, g, b]) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
// amt > 0 lightens towards white, < 0 darkens towards black.
export function shade(hex, amt) {
  const c = hexToRgb(hex);
  return rgbToHex(c.map((v) => (amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
}
export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
}
