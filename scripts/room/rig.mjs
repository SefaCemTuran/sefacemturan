// The characters: a low-poly figure drawn in profile (for walking, sitting,
// lying) and, for the main character, from the front/back (doors, windows,
// counters), plus an Actor that turns actions into keyframes.
//
// Several figures can share one SVG: each animated figure gets an id/key
// prefix, and background figures can be drawn in a fixed pose without ids.

import { pathD, shade, f1 } from './engine.mjs';

export const C = {
  skin: '#e8b38c',
  hair: '#2a1f1a',
  hood: '#3a9a8c',
  pants: '#3a4460',
  shoe: '#f2efe8',
  sole: '#8e887d',
  pack: '#e2793e',
  mug: '#df5a4c',
  phone: '#2b2f3a',
  book: '#c84f4f',
  pen: '#3d6fd1',
};

// Light comes from the window side, up and to the left.
const LIGHT = (() => {
  const v = [-0.45, -0.9];
  const n = Math.hypot(...v);
  return [v[0] / n, v[1] / n];
})();

// Fan a polygon into triangles and shade each one by the way its outer edge
// faces the light. A base fill underneath hides antialiasing seams.
export function facets(pts, base, { k = 0.16, c = null, dark = 0 } = {}) {
  const col = dark ? shade(base, -dark) : base;
  const cx = c ? c[0] : pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = c ? c[1] : pts.reduce((s, p) => s + p[1], 0) / pts.length;
  let out = `<path d="${pathD(pts)}" fill="${col}"/>`;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ex = b[0] - a[0], ey = b[1] - a[1];
    let nx = ey, ny = -ex;
    const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
    if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
    const nl = Math.hypot(nx, ny) || 1;
    const lam = (nx / nl) * LIGHT[0] + (ny / nl) * LIGHT[1];
    const fill = shade(col, lam * k);
    out += `<path d="${pathD([[cx, cy], a, b])}" fill="${fill}"/>`;
  }
  return out;
}

const g = (attrs, inner) => `<g ${attrs}>${inner}</g>`;
const tl = (x, y, inner) => g(`transform="translate(${f1(x)} ${f1(y)})"`, inner);

// ---- geometry ---------------------------------------------------------------

export const LEG = { th: 35, sh: 33, foot: 7 };
export const ARM = { ua: 29, fa: 25 };
const SHOULDER = { 1: [-1, -45], 2: [2, -44] };
const HIPJ = { 1: [-1, 0], 2: [1, 0] };
export const STAND_Y = LEG.th + LEG.sh + LEG.foot; // hip height above the soles

const HELD = ['hm', 'hp', 'hn', 'hbk', 'htr', 'hsp', 'hgl'];

// Builds one figure.
//   p       id/key prefix ('' for the main character)
//   c       palette (see C); `coat` adds a white coat, `top` overrides C.hood
//   frontal also draw the front/back view (main character only)
//   pose    draw in this fixed pose with no ids (background figures)
//   cls     { joint: 'css-class' } small idle loops for posed figures
//   hair    'short' | 'long' | 'bun' | 'bald'
export function makeRig({ p = '', c = C, frontal = true, pose = null, cls = {}, hair = 'short', glasses = false, blink = 0 } = {}) {
  const top = c.top || c.hood;
  const sleeve = c.coat || top;
  const rotOf = (name) => (name.startsWith('tr') ? pose.tr : pose[name]) || 0;
  // A joint: animated by id, or posed with a fixed rotation.
  const J = (name, inner) => {
    if (!pose) return g(`id="${p}${name}"`, inner);
    const body = cls[name] ? g(`class="${cls[name]}"`, inner) : inner;
    return g(`transform="rotate(${f1(rotOf(name))})"`, body);
  };
  // Something that is shown or hidden: animated opacity, or fixed.
  const O = (name, inner, on = 0) => {
    if (!pose) return g(`id="${p}${name}"`, inner);
    return (pose[name] ?? on) ? inner : '';
  };
  const blinkAttr = `class="eb"${blink ? ` style="animation-delay:-${f1(blink)}s"` : ''}`;

  function arm(side) {
    const d = side === 1 ? 0.14 : 0;
    const sl = shade(sleeve, -d), skin = shade(c.skin, -d);
    const upper = facets([[-5, -3], [5, -3], [4.6, 29], [-4.2, 29]], sl, { c: [0, 12] });
    let fore =
      facets([[-4.4, -1], [4.4, -1], [4, 17], [-4, 17]], sl, { c: [0, 8] }) +
      `<path d="M-4.2 15.5H4.2V19H-4.2Z" fill="${shade(sl, -0.18)}"/>` +
      facets([[-3.6, 18.6], [3.6, 18.6], [4.6, 23], [2.6, 28], [-2, 28], [-3.9, 23]], skin, { c: [0, 23] });
    if (side === 2) {
      // Things the near hand can hold, drawn upright for a forearm at -80deg.
      const items = {
        hm:
          `<path d="M-5 -10H5V2L3.5 4H-3.5L-5 2Z" fill="${C.mug}"/>` +
          `<path d="M0 -10H5V2L3.5 4H0Z" fill="${shade(C.mug, -0.15)}"/>` +
          `<path d="M5 -7.5h3.2v6.5H5v-1.8h1.6v-2.9H5Z" fill="${shade(C.mug, -0.2)}"/>` +
          `<path d="M-4 -10H4v1.5H-4Z" fill="#5a3324"/>`,
        hp:
          `<path d="M-1.6 -14H1.6V3H-1.6Z" fill="${C.phone}"/>` +
          `<path d="M-2.8 -13H-1.6V2H-2.8Z" fill="#9fd8ff" opacity=".9"/>`,
        hn: `<path d="M-0.9 -14L0.9 -14L0.9 4L0 6L-0.9 4Z" fill="${C.pen}"/>`,
        hbk:
          `<path d="M-3 -16L3 -17L4 9L-2 10Z" fill="${C.book}"/>` +
          `<path d="M-1.6 -15L2.6 -15.6L3.4 8L-0.8 8.6Z" fill="#f4efe2"/>`,
        // Tray with a plate and a glass, carried flat in front.
        htr:
          `<path d="M-3 -1H30L31 2H-4Z" fill="#a8744d"/><path d="M-3 2H31V3.4H-3Z" fill="#7d5539"/>` +
          `<path d="M3 -1H17L15 -4H5Z" fill="#f6f3ec"/><path d="M6 -4H14L12.5 -6.5H7.5Z" fill="#d6893f"/>` +
          `<path d="M21 -1V-10H26V-1Z" fill="#f4f1ea" opacity=".95"/><path d="M21.6 -7H25.4V-1.6H21.6Z" fill="#fbfbf7"/>`,
        hsp: `<path d="M-0.6 -12H0.6V2H-0.6Z" fill="#c9ced8"/><path d="M-1.8 -15H1.8L1.2 -11.5H-1.2Z" fill="#c9ced8"/>`,
        hgl: `<path d="M-3 -10H3L2.4 2H-2.4Z" fill="#eef1f4" opacity=".95"/><path d="M-2.6 -6H2.6L2.3 1.4H-2.3Z" fill="#fbfbf6"/>`,
      };
      fore += g('transform="translate(0 24) rotate(80)"', HELD.map((k) => O(k, items[k])).join(''));
    }
    return tl(SHOULDER[side][0], SHOULDER[side][1], J(`ua${side}`, upper + tl(0, ARM.ua, J(`fa${side}`, fore))));
  }

  function leg(side) {
    const d = side === 1 ? 0.16 : 0;
    const pants = shade(c.pants, -d), shoe = shade(c.shoe, -d * 0.7);
    const thigh = facets([[-7, -5], [7.5, -4], [6.5, 35], [-5.5, 35]], pants, { c: [0, 14] });
    const shin =
      facets([[-5.8, -1], [6, -1], [5, 31], [-5, 31]], pants, { c: [0, 14] }) +
      facets([[-6, 29.5], [4, 29], [9, 32.5], [14, 35], [14, 40], [-6.2, 40]], shoe, { c: [3, 35], k: 0.1 }) +
      `<path d="M-6.2 38.3H14V40.4H-6.2Z" fill="${c.sole || C.sole}"/>`;
    return tl(HIPJ[side][0], HIPJ[side][1], J(`th${side}`, thigh + tl(0, LEG.th, J(`sh${side}`, shin))));
  }

  function hairSVG() {
    const hc = c.hair;
    if (hair === 'bald') {
      return facets([[-11, -8], [-12.5, -17], [-9, -21], [-5, -15], [-3, -8.5], [-7, -5.5]], hc, { k: 0.2 }) +
        `<path d="M4 -19.5L9 -20L9.5 -19H4Z" fill="${shade(hc, -0.2)}"/>`;
    }
    let s = facets(
      [[-11, -8], [-12.5, -19], [-7.5, -28.5], [1, -31.5], [9.5, -29], [14.5, -22], [13.2, -17.5], [8.5, -20.5], [3, -19], [0, -14], [-3.5, -8.5], [-7, -5.5]],
      hc, { c: [0, -21], k: 0.25 });
    if (hair === 'long') s = facets([[-12, -20], [-16, -6], [-15, 8], [-8, 9], [-5, -4], [-6, -16]], shade(hc, -0.05), { k: 0.2 }) + s;
    if (hair === 'bun') s += facets([[-14, -26], [-10, -33], [-4, -33], [-3, -27], [-8, -23]], hc, { k: 0.25 });
    return s;
  }

  function head() {
    const skin = c.skin;
    const face = facets(
      [[-7, -1], [-10, -9], [-9, -21], [-1, -27], [8, -25], [12, -18], [13, -13], [16.5, -10], [13, -7], [12, -3], [7, 0], [1, 1]],
      skin, { c: [3, -12], k: 0.12 });
    const ear = `<path d="M-2.5 -14.5L2 -15.5L3 -10L0 -7L-2.4 -9Z" fill="${shade(skin, -0.12)}"/>`;
    const eyeOpen = O('eo', tl(8.7, -14, g(blinkAttr, `<path d="M-1.2 -1.6H1.2V1.6H-1.2Z" fill="${C.hair}"/>`)), 1);
    const eyeClosed = O('ec', `<path d="M6.8 -13.6H10.6V-12.5H6.8Z" fill="${C.hair}"/>`, 0);
    const browC = hair === 'bald' ? shade(c.hair, -0.25) : c.hair;
    const brow = `<path d="M6.3 -18.6L11.4 -18.4V-17.2L6.3 -17.3Z" fill="${browC}"/>`;
    const mouth = `<path d="M10.4 -4.7L13.2 -4.9V-4L10.4 -3.8Z" fill="#a8654f"/>`;
    const yawn = O('my', `<path d="M10.2 -6.2L12.6 -7.4L13.8 -5L12.8 -2.4L10.6 -2.9Z" fill="#6d2f2a"/>`, 0);
    const specs = glasses
      ? `<path d="M6 -16.6H12V-11.4H6ZM7 -15.6V-12.4H11V-15.6Z" fill="#2f3346" fill-rule="evenodd"/><path d="M-1 -14.6L6 -14.4V-13.6L-1 -13.8Z" fill="#2f3346"/>`
      : '';
    return face + ear + hairSVG() + eyeOpen + eyeClosed + brow + mouth + yawn + specs;
  }

  function torso() {
    const body = facets(
      [[-11.5, 7], [10, 7], [12.5, -12], [13.5, -30], [9.5, -45], [4, -49], [-4, -49.5], [-10.5, -46], [-12.5, -30], [-12.5, -8]],
      top, { c: [0, -22], k: 0.14 });
    let s = body;
    if (c.coat) {
      // An open white coat over the shirt, down to mid-thigh.
      s += facets([[-13, -47], [3, -49], [6, -30], [5, 36], [-14, 36], [-14, -10]], c.coat, { c: [-4, -6], k: 0.1 });
      s += facets([[8, -44], [13, -30], [14.5, -8], [13, 36], [9, 36], [10, -26]], shade(c.coat, -0.04), { k: 0.1 });
      s += `<path d="M-8 6H1V8H-8Z" fill="${shade(c.coat, -0.14)}"/><path d="M2 -49L6 -40L4 -38Z" fill="${shade(c.coat, -0.2)}"/>`;
    } else {
      s += `<path d="M-11.6 4H10.2V7.5H-11.6Z" fill="${shade(top, -0.2)}"/>`;
      if (c.hoodie !== false) s += facets([[-12, -47], [-4, -52], [3, -49], [-3, -43], [-8, -41]], shade(top, -0.12), { k: 0.1 });
    }
    if (c.pack) {
      s += O('bpb',
        facets([[-24, -40], [-11, -44], [-9.5, -9], [-21.5, -6.5], [-25.5, -16]], c.pack, { k: 0.18 }) +
        `<path d="M-23.5 -24L-14 -25L-13 -12L-21 -11Z" fill="${shade(c.pack, -0.16)}"/>` +
        `<path d="M-10 -44.5L5 -47.5L7.5 -43L3.5 -27H0.5L3.2 -41.5L-9 -40.5Z" fill="${shade(c.pack, -0.28)}"/>`);
    }
    return s + tl(1, -49, J('hd', head()));
  }

  function front() {
    const legF = (id) =>
      g(`id="${p}${id}"`,
        facets([[-6, -3], [6, -3], [5.6, 66], [-5.6, 66]], c.pants, { c: [0, 30] }) +
        facets([[-6.8, 64.5], [6.8, 64.5], [7.6, 72], [7.6, 75], [-7.6, 75], [-7.6, 72]], c.shoe, { k: 0.08 }));
    const armF = (id, x) =>
      tl(x, -44, g(`id="${p}${id}"`,
        facets([[-4.2, -3], [4.2, -3], [3.6, 40], [-3.6, 40]], top, { c: [0, 18] }) +
        facets([[-3.6, 39.5], [3.6, 39.5], [3.8, 47], [0, 50.5], [-3.8, 47]], c.skin, { k: 0.1 })));
    const body = facets(
      [[-13, 7], [13, 7], [15, -14], [16, -38], [12, -46.5], [4, -49.5], [-4, -49.5], [-12, -46.5], [-16, -38], [-15, -14]],
      top, { c: [0, -20], k: 0.14 });
    const tray = g(`id="${p}ftr"`,
      `<path d="M-24 2H24L25 5H-25Z" fill="#a8744d"/><path d="M-25 5H25V6.6H-25Z" fill="#7d5539"/>`);
    const pocket = g(`id="${p}fpk"`, `<path d="M-9 -7H9L10.5 3H-10.5Z" fill="${shade(top, -0.14)}"/>` +
      `<path d="M-3.5 -46V-33h1.2V-46ZM2.3 -46V-35h1.2V-46Z" fill="#eef3f1"/>`);
    const hoodBack = `<path id="${p}fhd" d="M-9.5 -49H9.5L7.5 -37H-7.5Z" fill="${shade(top, -0.16)}"/>`;
    const pack = g(`id="${p}fbp"`,
      facets([[-12.5, -43], [12.5, -43], [13.5, -8], [-13.5, -8]], c.pack, { k: 0.12 }) +
      `<path d="M-9 -25H9V-12H-9Z" fill="${shade(c.pack, -0.16)}"/>` +
      `<path d="M-5 -47h10v4H-5Z" fill="${shade(c.pack, -0.3)}"/>`);
    const straps = `<path id="${p}fbs" d="M-11 -47h3v24h-3ZM8 -47h3v24h-3Z" fill="${shade(c.pack, -0.28)}"/>`;
    const neck = `<path d="M-4 -52H4V-46H-4Z" fill="${shade(c.skin, -0.14)}"/>`;
    const face = facets([[-10, -54], [-11, -66], [-8, -75], [0, -78], [8, -75], [11, -66], [10, -54], [5, -50], [-5, -50]], c.skin, { c: [0, -63], k: 0.1 });
    const ears = `<path d="M-11.5 -66h2.5v7h-2.5ZM9 -66h2.5v7H9Z" fill="${shade(c.skin, -0.12)}"/>`;
    const hairBack = g(`id="${p}fhb"`, facets([[-11.2, -55], [-12.4, -67], [-8.5, -77.5], [0, -80.5], [8.5, -77.5], [12.4, -67], [11.2, -55], [6, -51.5], [-6, -51.5]], c.hair, { c: [0, -66], k: 0.22 }));
    const eye = (x) => tl(x, -63, g('class="eb"', `<path d="M-1.1 -1.5H1.1V1.5H-1.1Z" fill="${C.hair}"/>`));
    const faceFront = g(`id="${p}fhf"`, facets([[-11.2, -63], [-12.4, -69], [-8.5, -77.5], [0, -80.5], [8.5, -77.5], [12.4, -69], [11.2, -63], [7, -70], [0, -68.5], [-7, -70]], c.hair, { c: [0, -73], k: 0.22 }) +
      eye(-4.2) + eye(4.2) +
      `<path d="M-6 -67.5h4v1h-4ZM2 -67.5h4v1H2Z" fill="${c.hair}"/>` +
      `<path d="M-2.2 -56.4h4.4v1h-4.4Z" fill="#a8654f"/>`);
    return g(`id="${p}fv"`, g(`id="${p}fs"`,
      tray + tl(-7, 0, legF('fll')) + tl(7, 0, legF('flr')) +
      body + pocket + hoodBack + pack + straps +
      armF('fal', -15.5) + armF('far', 15.5) +
      neck + face + ears + hairBack + faceFront));
  }

  const profile =
    J('tr1', arm(1)) + leg(1) + leg(2) + J('tr0', torso()) + J('tr2', arm(2));
  if (pose) {
    const root = `translate(${f1(pose.x)} ${f1(pose.y)}) rotate(${f1(pose.tilt || 0)}) scale(${pose.f || 1} 1)`;
    return g(`transform="${root}"`, profile);
  }
  return g(`id="${p}cx"`, g(`id="${p}cy"`, g(`id="${p}cv"`, g(`id="${p}ct"`, g(`id="${p}cb"`,
    g(`id="${p}cf"`, g(`id="${p}pv"`, profile)) + (frontal ? front() : ''))))));
}

export const rigSVG = () => makeRig({ c: { ...C } });

// ---- animated elements ------------------------------------------------------

const BASE_STATE = {
  x: 0, y: 0, s: 1, vis: 1, tilt: 0, bob: 0, f: 1,
  pv: 1, fv: 0, fsx: 1, back: 1,
  tr: 0, hd: 0, ua1: 2, fa1: -10, ua2: -2, fa2: -10, th1: 0, sh1: 0, th2: 0, sh2: 0,
  fll: 0, flr: 0, fal: 3, far: -3,
  eye: 1, yawn: 0, hm: 0, hp: 0, hn: 0, hbk: 0, htr: 0, hsp: 0, hgl: 0, ftr: 0, bp: 0,
};
const RIG_KEYS = new Set(Object.keys(BASE_STATE));

export function rigState(p = '') {
  return Object.fromEntries(Object.entries(BASE_STATE).map(([k, v]) => [p + k, v]));
}
export const RIG_STATE = rigState('');

const r1 = (n) => Math.round(n * 10) / 10 || 0;

// frontal: include the front/back view elements; pack: include the backpack.
export function rigElements(p = '', { frontal = true, pack = true } = {}) {
  const K = (k) => p + k;
  const id = (...names) => names.map((n) => `#${p}${n}`).join(',');
  const rot = (k) => ({ sel: id(k), prop: 'transform', keys: [K(k)], css: (v) => `rotate(${r1(v[K(k)])}deg)` });
  const op = (sel, k) => ({ sel, prop: 'opacity', keys: [K(k)], css: (v, r) => `${r(v[K(k)])}` });
  const els = [
    { sel: id('cx'), prop: 'transform', keys: [K('x')], css: (v, r) => `translate(${r(v[K('x')])}px,0)` },
    { sel: id('cy'), prop: 'transform', keys: [K('y'), K('s')], css: (v, r) => `translate(0,${r(v[K('y')])}px) scale(${r(v[K('s')])})` },
    op(id('cv'), 'vis'),
    { sel: id('ct'), prop: 'transform', keys: [K('tilt')], css: (v) => `rotate(${r1(v[K('tilt')])}deg)` },
    { sel: id('cb'), prop: 'transform', keys: [K('bob')], css: (v, r) => `translate(0,${r(v[K('bob')])}px)` },
    { sel: id('cf'), prop: 'transform', keys: [K('f')], css: (v, r) => `scale(${r(v[K('f')])},1)` },
    { sel: id('tr0', 'tr1', 'tr2'), prop: 'transform', keys: [K('tr')], css: (v) => `rotate(${r1(v[K('tr')])}deg)` },
    ...['hd', 'ua1', 'fa1', 'ua2', 'fa2', 'th1', 'sh1', 'th2', 'sh2'].map(rot),
    op(id('eo'), 'eye'),
    { sel: id('ec'), prop: 'opacity', keys: [K('eye')], css: (v, r) => `${r(1 - v[K('eye')])}` },
    op(id('my'), 'yawn'),
    ...HELD.map((k) => op(id(k), k)),
  ];
  if (frontal) {
    els.push(
      op(id('pv'), 'pv'), op(id('fv'), 'fv'),
      { sel: id('fs'), prop: 'transform', keys: [K('fsx')], css: (v, r) => `scale(${r(v[K('fsx')])},1)` },
      rot('fal'), rot('far'),
      { sel: id('fll'), prop: 'transform', keys: [K('fll')], css: (v, r) => `translate(0,${r(v[K('fll')])}px)` },
      { sel: id('flr'), prop: 'transform', keys: [K('flr')], css: (v, r) => `translate(0,${r(v[K('flr')])}px)` },
      op(id('ftr'), 'ftr'),
      { sel: id('fbs'), prop: 'opacity', keys: [K('bp'), K('back')], css: (v, r) => `${r(v[K('bp')] * (1 - v[K('back')]))}` },
      op(id('fhb', 'fhd'), 'back'),
      { sel: id('fhf', 'fpk'), prop: 'opacity', keys: [K('back')], css: (v, r) => `${r(1 - v[K('back')])}` },
    );
  }
  if (pack) els.push(op(frontal ? id('bpb', 'fbp') : id('bpb'), 'bp'));
  return els;
}
export const RIG_ELEMENTS = rigElements('');

export const RIG_CSS =
  '.eb{animation:blink 4.7s linear infinite}' +
  '@keyframes blink{0%,95%,100%{transform:scaleY(1)}97%{transform:scaleY(.12)}}';

// ---- poses ------------------------------------------------------------------

export const STAND = { tr: 0, hd: 0, ua1: 2, fa1: -10, ua2: -2, fa2: -10, th1: 0, sh1: 0, th2: 0, sh2: 0, bob: 0 };

// Quarter-cycle gait keys: near leg forward, passing, far leg forward, passing.
const GAIT = [
  { th2: -24, sh2: 6, th1: 19, sh1: 15, ua2: 17, fa2: -14, ua1: -17, fa1: -26, bob: 1.2 },
  { th2: -5, sh2: 4, th1: -12, sh1: 46, ua2: 3, fa2: -16, ua1: -2, fa1: -20, bob: -2.2 },
  { th1: -24, sh1: 6, th2: 19, sh2: 15, ua1: 17, fa1: -14, ua2: -17, fa2: -26, bob: 1.2 },
  { th1: -5, sh1: 4, th2: -12, sh2: 46, ua1: 3, fa1: -16, ua2: -2, fa2: -20, bob: -2.2 },
];

const D = 180 / Math.PI;
const rotP = ([x, y], deg) => {
  const a = deg / D;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

// Two-bone IK. Limb rest direction is straight down; positive angles turn
// clockwise. bend = -1 folds the lower bone forward (arms), +1 back (legs).
function ik2(vx, vy, L1, L2, bend) {
  let d = Math.hypot(vx, vy);
  d = Math.min(Math.max(d, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.01);
  const phiV = Math.atan2(-vx, vy);
  const alpha = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const beta = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
  const rel = Math.PI - beta;
  return bend < 0
    ? [(phiV + alpha) * D, -rel * D]
    : [(phiV - alpha) * D, rel * D];
}

// Pose angles for a figure placed at `root` (no timeline needed).
export function solvePose(root, { hands = {}, feet = null, tr = 0 } = {}) {
  const a = new Actor(null);
  a.cur = (k) => ({ tr, tilt: 0, s: 1, ...root })[k];
  const out = { ...STAND, ...root, tr };
  if (feet) Object.assign(out, a.legsTo(feet));
  for (const [side, pt] of Object.entries(hands)) Object.assign(out, a.armIK(Number(side), ...pt));
  return out;
}

export class Actor {
  // p: key prefix of the figure this actor moves (scene keys are shared).
  constructor(tl, t = 0, p = '') {
    this.tl = tl;
    this.t = t;
    this.p = p;
  }
  k(name) {
    return RIG_KEYS.has(name) ? this.p + name : name;
  }
  cur(k) {
    return this.tl.cur(this.k(k));
  }
  set(vals, d, e = 'io', start = this.t) {
    for (const [k, v] of Object.entries(vals)) this.tl.tr(this.k(k)).move(start, start + d, v, e);
    return start + d;
  }
  go(vals, d, e = 'io') {
    this.t = this.set(vals, d, e);
    return this;
  }
  // Starts alongside whatever comes next; does not advance the clock.
  also(vals, d, e = 'io', delay = 0) {
    this.set(vals, d, e, this.t + delay);
    return this;
  }
  wait(d) {
    this.t += d;
    return this;
  }
  snap(vals) {
    for (const [k, v] of Object.entries(vals)) this.tl.tr(this.k(k)).jump(this.t, v);
    this.t += 0.002;
    return this;
  }

  // World point -> the facing-right local frame of the hips.
  local(wx, wy, o = {}) {
    const x = o.x ?? this.cur('x'), y = o.y ?? this.cur('y');
    const s = o.s ?? this.cur('s'), f = o.f ?? this.cur('f');
    const tilt = o.tilt ?? this.cur('tilt'), bob = o.bob ?? 0;
    const [ux, uy] = rotP([(wx - x) / s, (wy - y) / s], -tilt);
    return [ux * (Math.sign(f) || 1), uy - bob];
  }
  armIK(side, wx, wy, o = {}) {
    const tr = o.tr ?? this.cur('tr');
    const [lx, ly] = this.local(wx, wy, o);
    const [sx, sy] = rotP(SHOULDER[side], tr);
    const [vx, vy] = rotP([lx - sx, ly - sy], -tr);
    const [a1, a2] = ik2(vx, vy, ARM.ua, ARM.fa, -1);
    return { [`ua${side}`]: a1, [`fa${side}`]: a2 };
  }
  legIK(side, wx, wy, o = {}) {
    const [lx, ly] = this.local(wx, wy - LEG.foot, o);
    const [hx, hy] = HIPJ[side];
    const [a1, a2] = ik2(lx - hx, ly - hy, LEG.th, LEG.sh, 1);
    return { [`th${side}`]: a1, [`sh${side}`]: a2 };
  }
  legsTo(foot, o = {}) {
    const dir = Math.sign(o.f ?? this.cur('f')) || 1;
    return { ...this.legIK(2, foot[0], foot[1], o), ...this.legIK(1, foot[0] - 3 * dir, foot[1] - 2, o) };
  }

  turn(dir, d = 0.32) {
    if (this.cur('f') === dir) return this;
    return this.go({ f: dir }, d, 'io');
  }

  // Walks to x; with `y` the hips also rise or sink on the way (stairs).
  walkTo(x2, o = {}) {
    const x1 = this.cur('x');
    const dist = Math.abs(x2 - x1);
    if (dist < 4) {
      if (dist > 0) this.go({ x: x2, ...(o.y !== undefined ? { y: o.y } : {}) }, 0.25);
      return this;
    }
    const dir = Math.sign(x2 - x1);
    this.turn(dir);
    const speed = o.speed ?? 112;
    const stride = o.stride ?? 118;
    const quarters = Math.max(2, Math.round((dist / stride) * 4));
    const T = dist / speed;
    const q = T / quarters;
    const t0 = this.t;
    if (!o.keepArms) this.set({ tr: 3, hd: 1 }, 0.3, 'io', t0);
    this.tl.tr(this.k('x')).move(t0, t0 + T, x2, 'lin');
    if (o.y !== undefined) this.tl.tr(this.k('y')).move(t0, t0 + T, o.y, 'lin');
    for (let k = 1; k <= quarters; k++) {
      const gk = { ...GAIT[(k - 1) % 4] };
      if (o.keepArms) for (const a of ['ua1', 'fa1', 'ua2', 'fa2']) delete gk[a];
      if (o.climb) {
        // Lift the leading knee higher on stairs.
        if (gk.th2 === -24) gk.th2 = -24 - o.climb;
        if (gk.th1 === -24) gk.th1 = -24 - o.climb;
        if (gk.sh2 === 46) gk.sh2 = 46 + o.climb;
        if (gk.sh1 === 46) gk.sh1 = 46 + o.climb;
      }
      this.set(gk, q, 'sine', t0 + (k - 1) * q);
    }
    this.t = t0 + T;
    const end = { ...STAND, ...(o.end || {}) };
    if (o.keepArms) for (const a of ['ua1', 'fa1', 'ua2', 'fa2']) delete end[a];
    this.go(end, 0.3, 'out');
    return this;
  }
  // Walks a list of [x, y] points (hip positions), e.g. up and down steps.
  walkPath(pts, o = {}) {
    for (const [x, y] of pts) this.walkTo(x, { ...o, y });
    return this;
  }

  // Profile -> front/back view. The profile squashes to nothing, then the
  // flat view grows in, which reads as a quick turn on the spot.
  toFrontal(back = true, d = 0.15) {
    this.go({ f: 0 }, d, 'in');
    this.snap({ pv: 0, fv: 1, back: back ? 1 : 0, fsx: 0 });
    this.go({ fsx: 1 }, d, 'out');
    return this;
  }
  toProfile(dir, d = 0.15) {
    this.go({ fsx: 0 }, d, 'in');
    this.snap({ pv: 1, fv: 0, f: 0, fsx: 1 });
    this.go({ f: dir }, d, 'out');
    return this;
  }
  frontTurn(back, d = 0.3) {
    this.go({ fsx: 0 }, d / 2, 'in');
    this.snap({ back: back ? 1 : 0 });
    this.go({ fsx: 1 }, d / 2, 'out');
    return this;
  }
  // Small steps in the flat view; moves the hips to (x, y) at scale s.
  frontSteps(n, { x, y, s, step = 0.42 } = {}) {
    const t0 = this.t;
    const T = n * step;
    const tgt = {};
    if (x !== undefined) tgt.x = x;
    if (y !== undefined) tgt.y = y;
    if (s !== undefined) tgt.s = s;
    this.set(tgt, T, 'sine', t0);
    for (let i = 0; i < n; i++) {
      const leg = i % 2 ? 'flr' : 'fll', other = i % 2 ? 'fll' : 'flr';
      const ts = t0 + i * step;
      this.set({ [leg]: -5, [other]: 0, bob: -1.5, fal: i % 2 ? 7 : 1, far: i % 2 ? -1 : -7 }, step / 2, 'sine', ts);
      this.set({ [leg]: 0, bob: 0 }, step / 2, 'sine', ts + step / 2);
    }
    this.t = t0 + T;
    this.go({ fal: 3, far: -3 }, 0.2);
    return this;
  }
}
