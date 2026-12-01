// The room: a low-poly cutaway with a desk on the left, a window, a door and
// a bed on the right. Coordinates are in the 960x380 viewBox.

import { pathD, poly, shade, mix, rng, f1 } from './engine.mjs';
import { facets } from './rig.mjs';

export const W = 960, H = 380;

// Places the story walks between.
export const P = {
  lane: 324, // soles while walking
  wall: 290, // where the back wall meets the floor
  deskSeat: { x: 206, y: 276 }, // hips when seated
  deskFeet: [168, 322],
  deskStand: 218,
  keyboard: [[163, 244], [170, 244]],
  lampSwitch: [186, 231],
  pack: [262, 312],
  packStand: 284,
  window: 364,
  door: 582,
  doorIn: { y: 292 - 75 * 0.9, s: 0.9 },
  switchAt: [648, 205],
  switchStand: 617,
  phoneSpot: [673, 252],
  alarm: [707, 244],
  nightStand: 678,
  bedStand: 830,
  bedSit: { x: 806, y: 262 },
  bedFeet: [842, 306],
  bedLong: { x: 806, y: 251 },
  bedLie: { x: 806, y: 247 },
};

export const COL = {
  wall: '#e9dcc6',
  base: '#d6c5a8',
  cut: '#454a63',
  floor: ['#bb8453', '#b17a4a', '#c48d5c', '#ad7546'],
  wood: '#a9693e',
  woodD: '#7c4a2b',
  door: '#b07745',
  frame: '#f4efe6',
  chair: '#3f4559',
  laptop: '#c5cbd5',
  lamp: '#f0b43a',
  curtain: '#d97e58',
  rad: '#f1eee8',
  leaf: '#4f9a58',
  pot: '#c96b49',
  bedFrame: '#8e5b37',
  mattress: '#f3f0e9',
  blanket: '#5068b6',
  pillow: '#fbfaf6',
  rug: '#9bb4d6',
  slate: '#3d4256',
};

export const g = (attrs, inner) => `<g ${attrs}>${inner}</g>`;
export const at = (x, y, inner, id) =>
  g(`transform="translate(${f1(x)} ${f1(y)})"`, id ? g(`id="${id}"`, inner) : inner);
export const rect = (x, y, w, h, fill, extra = '') =>
  `<path d="M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z" fill="${fill}"${extra ? ' ' + extra : ''}/>`;

// ---- sky and the view outside ----------------------------------------------

const SKY = [
  [-14, '#091229', '#18264a'],
  [-8, '#14204a', '#3a3f6e'],
  [-3, '#33467f', '#d98a6e'],
  [2, '#557fc0', '#f2b47c'],
  [8, '#5ea2e2', '#bfe0f4'],
  [30, '#4d98e4', '#cfe9fa'],
];

export function skyColors(elev) {
  if (elev <= SKY[0][0]) return [SKY[0][1], SKY[0][2]];
  for (let i = 1; i < SKY.length; i++) {
    if (elev <= SKY[i][0]) {
      const [e0, a0, b0] = SKY[i - 1], [e1, a1, b1] = SKY[i];
      const u = (elev - e0) / (e1 - e0);
      return [mix(a0, a1, u), mix(b0, b1, u)];
    }
  }
  const L = SKY[SKY.length - 1];
  return [L[1], L[2]];
}

// How dark the room is with every light off, 0..~0.62.
export const ambientDark = (elev) => Math.min(0.64, Math.max(0, (5 - elev) / 15) * 0.64);

export function outside(env) {
  const { elev, az, season, moon } = env;
  const day = Math.min(1, Math.max(0, (elev + 7) / 14));
  const [top, bot] = skyColors(elev);
  const R = rng('outside');
  const nightMix = (c, n) => mix(n, c, day);
  let s = `<rect x="300" y="94" width="128" height="106" fill="url(#sky)"/>`;
  // Stars, fading in as the sky darkens.
  if (day < 0.6) {
    let stars = '';
    for (let i = 0; i < 18; i++) {
      const x = 302 + R() * 124, y = 96 + R() * 56, r = 0.5 + R() * 0.8;
      stars += `<path class="tw" style="animation-delay:-${f1(R() * 5)}s" d="M${f1(x)} ${f1(y - r * 1.6)}L${f1(x + r)} ${f1(y)}L${f1(x)} ${f1(y + r * 1.6)}L${f1(x - r)} ${f1(y)}Z" fill="#fff8de"/>`;
    }
    s += g(`opacity="${f1(1 - day / 0.6)}"`, stars);
  }
  // Sun (south-facing window: east on the left, west on the right).
  if (elev > -3) {
    const x = 300 + ((az - 110) / 140) * 128;
    const y = 176 - Math.min(elev, 40) * 2.2;
    if (x > 290 && x < 440) {
      const c = elev < 6 ? '#ffd089' : '#fff3c4';
      s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="16" fill="${c}" opacity=".35"/>`;
      s += poly(hexPts(x, y, 7.5), c);
    }
  } else {
    // Moon, with its phase as a lit fraction.
    const lit = 1 - Math.abs(moon - 0.5) * 2;
    if (lit > 0.06) {
      const mx = 398, my = 116;
      s += `<circle cx="${mx}" cy="${my}" r="15" fill="#e8ecff" opacity=".12"/>`;
      s += poly(hexPts(mx, my, 7), '#f4f1e0') + poly(hexPts(mx, my, 7).slice(0, 3).concat([[mx, my]]), '#dcd8c4');
      // Waxing: lit on the right, the shadow slides off to the left.
      const off = (moon < 0.5 ? -1 : 1) * lit * 14;
      if (lit < 0.97) s += `<clipPath id="mn"><path d="${pathD(hexPts(mx, my, 7.2))}"/></clipPath>` + g('clip-path="url(#mn)"', poly(hexPts(mx + off, my, 7.6), mix(top, bot, 0.25)));
    }
  }
  // Far mountains.
  const snow = season === 'winter';
  const mtn = nightMix('#8ea5c4', '#263559');
  s += poly([[300, 172], [314, 150], [326, 160], [344, 138], [364, 158], [378, 146], [398, 162], [414, 148], [428, 158], [428, 172]], mtn);
  s += poly([[344, 138], [352, 150], [358, 156], [364, 158]], shade(mtn, -0.12));
  s += poly([[378, 146], [386, 156], [398, 162]], shade(mtn, -0.12));
  if (snow) {
    const sn = nightMix('#f4f7fb', '#7b8bb0');
    s += poly([[338, 145], [344, 138], [350, 146], [346, 144], [342, 148]], sn);
    s += poly([[373, 150], [378, 146], [383, 151], [379, 149]], sn);
    s += poly([[409, 152], [414, 148], [419, 153], [415, 151]], sn);
  }
  // Hills.
  const hillC = { winter: '#e2e9f0', spring: '#7fb071', summer: '#86ab5e', autumn: '#c19a5c' }[season];
  const hill = nightMix(hillC, '#1f2a4a');
  s += poly([[300, 182], [318, 166], [340, 172], [362, 162], [386, 170], [410, 160], [428, 168], [428, 200], [300, 200]], hill);
  s += poly([[318, 166], [330, 176], [340, 172]], shade(hill, -0.07));
  s += poly([[362, 162], [374, 172], [386, 170]], shade(hill, -0.07));
  // City blocks with windows that light up after dark.
  const lit = day < 0.5;
  const blocks = [[304, 170, 14, 22], [320, 164, 12, 28], [334, 174, 18, 18], [356, 167, 11, 25], [370, 172, 16, 20], [390, 162, 13, 30], [406, 170, 18, 22]];
  for (const [x, y, w, h] of blocks) {
    const c = nightMix(R() > 0.5 ? '#d9cbb8' : '#c6b9aa', '#2c3557');
    s += rect(x, y, w, h, c) + rect(x + w * 0.62, y, w * 0.38, h, shade(c, -0.1));
    for (let yy = y + 3; yy < y + h - 3; yy += 5) {
      for (let xx = x + 2; xx < x + w - 2; xx += 4) {
        const on = lit && R() < 0.45;
        s += rect(xx, yy, 1.6, 2, on ? '#ffd77a' : shade(c, -0.18), on ? '' : 'opacity=".6"');
      }
    }
  }
  // Trees.
  const treeC = { winter: '#3f6b55', spring: '#4f9a58', summer: '#3f8a4c', autumn: '#d0762f' }[season];
  const tree = nightMix(treeC, '#17223d');
  for (const [x, h] of [[306, 22], [318, 16], [396, 20], [414, 26], [424, 17]]) {
    const b = 200;
    s += poly([[x, b - h], [x + 6, b - 4], [x - 6, b - 4]], tree);
    s += poly([[x, b - h], [x + 6, b - 4], [x, b - 4]], shade(tree, -0.15));
    if (snow) s += poly([[x, b - h], [x + 2.4, b - h + 6], [x - 2.4, b - h + 6]], nightMix('#ffffff', '#8090b8'));
  }
  // Clouds drift across; a plane, a bird and a shooting star are scripted.
  const cl = nightMix('#ffffff', '#4a5683');
  const cloud = (x, y, k) =>
    poly([[x, y], [x + 6 * k, y - 5 * k], [x + 13 * k, y - 6 * k], [x + 19 * k, y - 2 * k], [x + 24 * k, y], [x + 20 * k, y + 3 * k], [x + 4 * k, y + 3 * k]], cl, `opacity="${day > 0.4 ? '.9' : '.5'}"`);
  s += g('class="cl1"', cloud(300, 118, 1)) + g('class="cl2"', cloud(300, 132, 0.7));
  s += g('id="pl"', g('transform="translate(300 106)"',
    `<path d="M0 0h7l2-1.5h1.5L9 0.8H0Z" fill="${nightMix('#f4f6fa', '#9aa5c8')}"/><path d="M-40 0.4H0v0.7h-40Z" fill="#fff" opacity=".55"/>`));
  s += g('id="ss"', g('id="sso"', `<path d="M300 100l26 9-26-8.2Z" fill="#fffbe6"/><circle cx="326" cy="109" r="1.3" fill="#fff"/>`));
  // Outer ledge where a bird can land.
  s += rect(300, 196, 128, 4, nightMix('#cfc6b8', '#3a405c'));
  const bird = (c) =>
    g('id="bdf"', `<g class="flap"><path d="M-5 0L0 -1L5 0L0 1.5Z" fill="${c}"/><path d="M-1 -1L-5 -5L1 -1ZM1 -1L5 -5L-1 -1Z" fill="${c}"/></g>`) +
    g('id="bdp"', `<path d="M-4 -2L1 -5L4 -4L6 -3.5L4 -2.5L2 1L-3 1Z" fill="${c}"/><path d="M-2 -2L3 -2L1 0L-2 0Z" fill="${shade(c, 0.25)}"/><path d="M-1 1h1v2h-1ZM1.5 1h1v2h-1Z" fill="#c98a3a"/><circle cx="2.2" cy="-3.8" r=".6" fill="#fff"/>`);
  s += g('id="bd"', bird(nightMix('#5a4b45', '#2a2a3c')));
  return { svg: g('clip-path="url(#win)"', s), top, bot, day };
}

export function hexPts(cx, cy, r) {
  const p = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return p;
}

// ---- static room -------------------------------------------------------------

export function backWall({ x0 = 38, x1 = 922, y0 = 34, y1 = 290, color = COL.wall, seed = 'wall', baseColor = COL.base } = {}) {
  const R = rng(seed);
  const cols = Math.max(1, Math.round((x1 - x0) / 55)), rows = Math.max(1, Math.round((y1 - y0) / 51));
  const mid = (x0 + x1) / 2, half = (x1 - x0) / 2 || 1;
  const pts = [];
  for (let j = 0; j <= rows; j++) {
    const row = [];
    for (let i = 0; i <= cols; i++) {
      let x = x0 + ((x1 - x0) * i) / cols, y = y0 + ((y1 - y0) * j) / rows;
      if (i > 0 && i < cols) x += (R() - 0.5) * 22;
      if (j > 0 && j < rows) y += (R() - 0.5) * 20;
      row.push([x, y]);
    }
    pts.push(row);
  }
  let s = rect(x0, y0, x1 - x0, y1 - y0, color);
  const tri = (a, b, c) => {
    const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3;
    const edge = Math.max(Math.abs(cx - mid) / (half + 38), 0) * 0.05 + ((cy - y0) / (y1 - y0)) * 0.03;
    s += poly([a, b, c], shade(color, (R() - 0.5) * 0.07 - edge));
  };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
      if ((i + j) % 2) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); }
    }
  }
  if (baseColor) s += rect(x0, y1 - 9, x1 - x0, 9, baseColor) + rect(x0, y1 - 9, x1 - x0, 1.5, shade(baseColor, 0.25));
  return s;
}

export function floor({ x0 = 38, x1 = 922, colors = COL.floor, seed = 'floor', rows = [290, 300, 311, 323, 336], plank = [90, 110] } = {}) {
  const R = rng(seed);
  let s = rect(x0, rows[0], x1 - x0, rows[rows.length - 1] - rows[0], colors[0]);
  for (let r = 0; r < rows.length - 1; r++) {
    let x = x0 - R() * plank[0];
    while (x < x1) {
      const w = plank[0] + R() * plank[1];
      const a = Math.max(x0, x), b = Math.min(x1, x + w);
      const c = shade(colors[Math.floor(R() * colors.length)], (R() - 0.5) * 0.06);
      s += poly([[a, rows[r]], [b, rows[r]], [b, rows[r + 1]], [a, rows[r + 1]]], c);
      s += poly([[a, rows[r]], [Math.min(b, a + 26), rows[r]], [a, rows[r + 1]]], shade(c, 0.04));
      if (b < x1) s += rect(b - 0.6, rows[r], 1.2, rows[r + 1] - rows[r], shade(c, -0.25));
      x += w;
    }
    s += rect(x0, rows[r + 1] - 0.7, x1 - x0, 1.2, shade(colors[1] || colors[0], -0.28), 'opacity=".55"');
  }
  return s;
}

export function shell(theme) {
  const cut = COL.cut;
  const s =
    facets([[20, 14], [940, 14], [922, 34], [38, 34]], cut, { k: 0.08 }) +
    facets([[20, 14], [38, 34], [38, 336], [20, 352]], cut, { k: 0.1 }) +
    facets([[940, 14], [940, 352], [922, 336], [922, 34]], cut, { k: 0.1 }) +
    poly([[20, 352], [38, 336], [922, 336], [940, 352]], shade(cut, -0.12)) +
    rect(20, 352, 920, 6, shade(cut, -0.3));
  const edge = theme === 'dark' ? '#5c6382' : '#2f3346';
  return s + `<path d="M20 14H940V358H20Z" fill="none" stroke="${edge}" stroke-width="1.5" stroke-linejoin="round"/>`;
}

function windowFrame() {
  let s = '';
  // Frame, mullion and transom.
  s += `<path d="M292 86H436V208H292ZM300 94V200H428V94Z" fill="${COL.frame}" fill-rule="evenodd"/>`;
  s += rect(362, 94, 4, 106, COL.frame) + rect(300, 128, 128, 4, COL.frame);
  s += rect(292, 86, 144, 2, shade(COL.frame, -0.08)) + rect(300, 94, 128, 1.5, shade(COL.frame, -0.18), 'opacity=".6"');
  // Glass glint.
  s += poly([[306, 198], [322, 136], [330, 136], [314, 198]], '#ffffff', 'opacity=".1"');
  s += poly([[372, 198], [386, 140], [391, 140], [377, 198]], '#ffffff', 'opacity=".08"');
  s += rect(358, 158, 2, 10, '#c9c2b5') + rect(368, 158, 2, 10, '#c9c2b5');
  // Sill.
  s += poly([[284, 206], [444, 206], [448, 212], [280, 212]], shade(COL.frame, -0.03));
  s += rect(280, 212, 168, 4, shade(COL.frame, -0.14));
  // Curtain rod and curtains (they sway a little).
  s += rect(262, 79, 204, 3, COL.slate) + `<circle cx="262" cy="80.5" r="3" fill="${COL.slate}"/><circle cx="466" cy="80.5" r="3" fill="${COL.slate}"/>`;
  const curtain = (x0, dir) => {
    const c = COL.curtain;
    const xs = [0, 8, 15, 23, 30].map((d) => x0 + d * dir);
    let out = '';
    for (let i = 0; i < 4; i++) {
      const a = xs[i], b = xs[i + 1];
      const fill = i % 2 ? shade(c, -0.12) : shade(c, 0.04);
      out += poly([[a, 82], [b, 82], [b + dir * (i * 0.6), 238], [a + dir * (i * 0.6 - 0.6), 238]], fill);
    }
    out += rect(Math.min(xs[0], xs[4]) - 1, 120, 32, 5, shade(c, -0.25));
    return out;
  };
  s += g('class="cu cuL"', curtain(268, 1)) + g('class="cu cuR"', curtain(460, -1));
  return s;
}

function radiator() {
  let s = rect(310, 226, 108, 50, COL.rad) + rect(310, 226, 108, 3, shade(COL.rad, 0.4));
  for (let x = 314; x < 414; x += 8) s += rect(x, 230, 4, 42, shade(COL.rad, -0.07));
  s += rect(310, 273, 108, 3, shade(COL.rad, -0.16));
  s += rect(316, 276, 3, 8, '#b9b4ab') + rect(408, 276, 3, 8, '#b9b4ab');
  return s;
}

export function plant(x, base) {
  let s = facets([[x - 13, base - 24], [x + 13, base - 24], [x + 10, base], [x - 10, base]], COL.pot, { k: 0.18 });
  s += rect(x - 14, base - 27, 28, 4, shade(COL.pot, -0.12));
  const leaves = [
    [-2, -24, -22, -70, -10], [2, -24, 18, -78, 8], [0, -24, -4, -92, -2], [-4, -24, -30, -48, -16], [4, -24, 30, -52, 14], [0, -24, 10, -60, 4],
  ];
  let L = '';
  leaves.forEach(([bx, by, tx, ty, mx], i) => {
    const c = i % 2 ? shade(COL.leaf, -0.1) : COL.leaf;
    L += poly([[x + bx, base + by], [x + mx - 6, base + (by + ty) / 2], [x + tx, base + ty], [x + mx + 6, base + (by + ty) / 2]], c);
    L += poly([[x + bx, base + by], [x + tx, base + ty], [x + mx + 6, base + (by + ty) / 2]], shade(c, -0.12));
  });
  return s + g(`class="sway" style="transform-origin:${x}px ${base - 24}px"`, L);
}

function wallDecor() {
  let s = '';
  // Shelf above the desk with books, a skull model and a small plant.
  s += poly([[42, 166], [178, 166], [178, 172], [42, 172]], COL.wood) + rect(42, 172, 136, 2, COL.woodD);
  const books = [[46, 30, '#c84f4f'], [53, 26, '#3d6fd1'], [59, 32, '#e2b33f'], [66, 28, '#4f9a58'], [72, 24, '#8a5cc2'], [78, 30, '#df7a3e']];
  for (const [x, h, c] of books) s += rect(x, 166 - h, 6, h, c) + rect(x + 4, 166 - h, 2, h, shade(c, -0.18)) + rect(x, 166 - h + 4, 6, 1.5, shade(c, 0.35));
  s += poly([[86, 166], [100, 141], [105, 143], [91, 166]], '#5a7fb8');
  // Skull.
  s += facets([[118, 166], [116, 156], [119, 147], [127, 144], [135, 147], [138, 155], [136, 166]], '#f3ecdc', { k: 0.12 });
  s += poly([[121, 154], [126, 154], [125, 158], [121, 158]], '#5a5048') + poly([[129, 154], [134, 154], [134, 158], [130, 158]], '#5a5048');
  s += rect(123, 162, 9, 1.4, '#a59a88');
  s += plant(160, 166).replace('class="sway"', 'class="sway s2"');
  // Corkboard with notes.
  s += facets([[66, 68], [158, 68], [158, 128], [66, 128]], '#c99a64', { k: 0.06 });
  s += `<path d="M66 68H158V128H66ZM69 71V125H155V71Z" fill="${COL.woodD}" fill-rule="evenodd"/>`;
  const notes = [[74, 76, '#ffe17a', -4], [94, 80, '#ff9fb2', 3], [116, 75, '#9fd8ff', -2], [136, 82, '#c1f0a6', 4], [80, 100, '#ffffff', 2], [110, 102, '#ffe17a', -3]];
  for (const [x, y, c, r] of notes) {
    s += g(`transform="rotate(${r} ${x + 8} ${y + 8})"`, rect(x, y, 16, 16, c) + rect(x + 3, y + 5, 10, 1.2, '#00000022') + rect(x + 3, y + 9, 7, 1.2, '#00000022'));
    s += `<circle cx="${x + 8}" cy="${y + 2}" r="1.6" fill="#d9483b"/>`;
  }
  // Brain poster above the bed.
  s += rect(768, 116, 86, 80, COL.slate) + rect(772, 120, 78, 72, '#fbf6ec');
  const brain = [[784, 162], [786, 146], [796, 136], [812, 132], [828, 136], [838, 146], [840, 160], [832, 170], [818, 174], [800, 173], [790, 170]];
  s += facets(brain, '#ec9fb0', { c: [812, 154], k: 0.2 });
  s += poly([[812, 133], [814, 150], [811, 172], [809, 150]], '#d97b93');
  s += poly([[818, 172], [826, 176], [824, 184], [818, 182]], '#e88fa3');
  s += rect(784, 184, 22, 1.6, '#3d4256') + rect(784, 188, 34, 1.2, '#9aa0b4');
  // Wall clock (hands are animated from the render time).
  s += poly(hexPts(496, 104, 20).concat(), COL.slate);
  s += `<circle cx="496" cy="104" r="16.5" fill="#fbf8f1"/>`;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r0 = i % 3 ? 13.5 : 12;
    s += `<path d="M${f1(496 + Math.sin(a) * r0)} ${f1(104 - Math.cos(a) * r0)}L${f1(496 + Math.sin(a) * 15)} ${f1(104 - Math.cos(a) * 15)}" stroke="${COL.slate}" stroke-width="${i % 3 ? 1 : 1.8}"/>`;
  }
  s += at(496, 104,
    `<g id="chh"><path d="M-1.6 2L0 -8.5L1.6 2Z" fill="${COL.slate}"/></g>` +
    `<g id="chm"><path d="M-1.1 2.5L0 -12.5L1.1 2.5Z" fill="${COL.slate}"/></g>` +
    `<g id="chs"><path d="M-.4 3L0 -13.5L.4 3Z" fill="#d9483b"/></g><circle r="1.6" fill="${COL.slate}"/>`);
  // Pendant lamp.
  s += rect(479.4, 34, 1.2, 30, '#2f3346');
  s += facets([[471, 76], [474, 64], [486, 64], [489, 76]], COL.slate, { k: 0.2 });
  s += g('id="clb"', `<path d="M475 76h10l-2 3h-6Z" fill="#fff4cf"/>`);
  return s;
}

function door() {
  let s = '';
  // Hallway seen through the doorway.
  s += rect(538, 124, 88, 166, 'url(#hall)');
  s += rect(538, 270, 88, 20, '#9c6a42') + rect(538, 268, 88, 3, '#e1cba6');
  s += rect(560, 160, 34, 28, COL.slate) + rect(562, 162, 30, 24, '#86b9d6') + poly([[562, 186], [574, 172], [582, 180], [592, 170], [592, 186]], '#5c9a63');
  s += rect(538, 124, 6, 166, '#00000018');
  // Door panel, hinged on the left.
  const d = COL.door;
  const panel =
    facets([[0, 0], [88, 0], [88, 166], [0, 166]], d, { k: 0.06 }) +
    `<path d="M10 12H78V72H10ZM15 17V67H73V17Z" fill="${shade(d, -0.14)}" fill-rule="evenodd"/>` +
    rect(15, 17, 58, 50, shade(d, 0.05)) +
    `<path d="M10 86H78V154H10ZM15 91V149H73V91Z" fill="${shade(d, -0.14)}" fill-rule="evenodd"/>` +
    rect(15, 91, 58, 58, shade(d, 0.05)) +
    rect(84, 0, 4, 166, shade(d, -0.3)) +
    rect(72, 80, 10, 4, '#d9b45a') + rect(76, 78, 4, 9, '#c79f45');
  s += at(538, 124, panel, 'dr');
  // Casing.
  s += `<path d="M528 118H636V290H626V124H538V290H528Z" fill="${COL.frame}"/>`;
  s += rect(528, 118, 108, 2, shade(COL.frame, -0.1)) + rect(626, 124, 2, 166, shade(COL.frame, -0.12));
  // Light switch.
  s += rect(642, 197, 12, 17, '#f8f6f1') + rect(642, 197, 12, 17, 'none', 'stroke="#c9c2b5" stroke-width=".8"');
  s += at(648, 205.5, '<path d="M-2.2 -3.5h4.4v3.5h-4.4Z" fill="#d8d2c6"/>', 'swt');
  return s;
}

function desk() {
  const wd = COL.wood, wdD = COL.woodD;
  let back = '';
  // Far legs (further back, so they end higher) and the drawer unit.
  back += rect(44, 260, 6, 44, shade(wdD, -0.15)) + rect(178, 260, 6, 44, shade(wdD, -0.15));
  back += facets([[40, 260], [96, 260], [96, 292], [40, 292]], wd, { k: 0.08 }) + rect(62, 270, 14, 2.5, '#e8d3a8');
  back += rect(44, 260, 7, 60, wdD);
  // Top: surface seen from above plus its front edge.
  back += poly([[38, 240], [190, 240], [192, 254], [38, 254]], shade(wd, 0.12));
  back += poly([[38, 240], [110, 240], [38, 252]], shade(wd, 0.18));
  back += rect(38, 254, 154, 7, wd) + rect(38, 261, 154, 1.5, wdD);
  // Book stack.
  back += rect(68, 244, 40, 4, '#3d6fd1') + rect(70, 240, 34, 4, '#e2b33f') + rect(67, 236, 37, 4, '#4f9a58');
  back += rect(68, 247, 40, 1, '#00000026') + rect(70, 243, 34, 1, '#00000026');
  // Desk lamp, clamped at the near end so he can reach its switch.
  back += facets([[176, 238], [195, 238], [193, 233], [178, 233]], COL.slate, { k: 0.1 });
  back += rect(184, 230.5, 4, 2.5, '#d9483b');
  back += poly([[183, 234], [178, 194], [181, 193.5], [186, 234]], COL.slate);
  back += poly([[180, 191], [139, 187], [139, 190.5], [180, 195]], COL.slate);
  back += `<circle cx="180" cy="193" r="2.8" fill="${COL.slate}"/>`;
  back += facets([[126, 191], [142, 185], [146, 193], [138, 203], [122, 203]], COL.lamp, { k: 0.18 });
  back += g('id="lpb"', `<path d="M122 203L138 203L135 206H125Z" fill="#fff6d0"/>`);
  // Laptop: base, lid on a hinge at (146, 245.5) and its screen face.
  const lap = COL.laptop;
  back += poly([[144, 245], [180, 245], [181, 248.5], [144, 248.5]], lap) + rect(144, 248, 37, 1.2, shade(lap, -0.25));
  back += poly([[152, 244.4], [176, 244.4], [176, 245.2], [152, 245.2]], shade(lap, -0.3));
  const lid =
    poly([[0, -1.6], [33, -1.2], [33, 1], [0, 1]], shade(lap, -0.05)) +
    g('id="scr"', `<path d="M1.5 -2.6H32V-1.4H1.5Z" fill="#bfe6ff"/>`) +
    `<circle cx="17" cy="0" r="1.6" fill="#ffffff" opacity=".7"/>`;
  back += at(146, 245.5, lid, 'lid');
  // Open textbook, nearer to him than the laptop.
  back += poly([[148, 250], [180, 250], [181, 253], [147, 253]], '#b14141');
  back += poly([[149, 250], [164, 247.6], [164, 250]], '#f6f1e4') + poly([[164, 247.6], [179, 250], [164, 250]], '#e9e1cf');
  back += at(164, 250, poly([[0, 0], [0, -2.4], [14, -0.6]], '#fbf7ec'), 'pg');
  // Mug.
  back += g('id="mgd"',
    `<path d="M184 238H194V248.5L192.5 250H185.5L184 248.5Z" fill="${'#df5a4c'}"/>` +
    `<path d="M189 238H194V248.5L192.5 250H189Z" fill="${shade('#df5a4c', -0.15)}"/>` +
    `<path d="M194 240.5h3.2v6.5H194v-1.8h1.6v-2.9H194Z" fill="${shade('#df5a4c', -0.2)}"/>` +
    `<path d="M185 238h8v1.5h-8Z" fill="#5a3324"/>`);
  // Chair (slides out when he stands up).
  const ch = COL.chair;
  const chair =
    poly([[224, 232], [232, 230], [234, 280], [226, 282]], ch) +
    poly([[226, 232], [232, 230], [232.5, 244], [226.5, 246]], shade(ch, 0.12)) +
    facets([[184, 280], [230, 280], [232, 288], [184, 288]], shade(ch, 0.1), { k: 0.1 }) +
    rect(204, 288, 6, 20, shade(ch, -0.2)) +
    poly([[184, 308], [230, 308], [232, 313], [182, 313]], shade(ch, -0.1)) +
    `<circle cx="186" cy="316" r="3" fill="#25283a"/><circle cx="207" cy="316.5" r="3" fill="#25283a"/><circle cx="228" cy="316" r="3" fill="#25283a"/>`;
  back += at(0, 0, chair, 'chr');
  // Near room-side leg sits in front of his shins.
  const front = rect(180, 260, 7, 60, wdD) + rect(180, 260, 2, 60, shade(wdD, 0.2));
  return { back, front };
}

function backpackFloor() {
  return g('id="bpf"',
    facets([[252, 322], [251, 296], [256, 288], [270, 288], [274, 296], [274, 322]], '#e2793e', { k: 0.16 }) +
    rect(255, 304, 16, 12, shade('#e2793e', -0.15)) + rect(258, 284, 10, 4, shade('#e2793e', -0.3)));
}

function nightstandAndBed() {
  let s = '';
  // Nightstand.
  s += poly([[662, 254], [710, 254], [710, 262], [662, 262]], shade(COL.wood, 0.14));
  s += facets([[662, 262], [710, 262], [710, 300], [662, 300]], COL.wood, { k: 0.06 }) + rect(662, 280, 48, 1.4, COL.woodD) + rect(680, 270, 12, 2.5, '#e8d3a8');
  s += rect(664, 300, 5, 8, COL.woodD) + rect(703, 300, 5, 8, COL.woodD);
  // Phone lying on the nightstand at night.
  s += g('id="phn"', rect(667, 255, 12, 2.4, '#2b2f3a') + g('id="phg"', rect(668, 254.4, 10, 1.2, '#9fd8ff')));
  // Alarm clock (shakes when it rings).
  s += at(698, 256,
    facets([[-8, 0], [-9, -9], [-5, -14], [5, -14], [9, -9], [8, 0]], '#e25b4d', { k: 0.18 }) +
    `<circle cx="0" cy="-7" r="4.4" fill="#fbf8f1"/><path d="M-.4 -7v-3h.8v3Zm0 0h2.5v.8H-.4Z" fill="${COL.slate}"/>` +
    `<circle cx="-5" cy="-15" r="2.4" fill="#c94c40"/><circle cx="5" cy="-15" r="2.4" fill="#c94c40"/>` +
    g('id="alr"', `<path d="M-14 -16l-4-3M-15 -9h-5M14 -16l4-3M15 -9h5" stroke="#e25b4d" stroke-width="1.4" stroke-linecap="round"/>`),
    'al');
  // Bed: headboard on the left, mattress, frame and footboard.
  s += facets([[708, 212], [722, 212], [722, 308], [708, 308]], COL.bedFrame, { k: 0.1 });
  s += poly([[708, 212], [722, 212], [724, 208], [710, 208]], shade(COL.bedFrame, 0.2));
  s += poly([[722, 248], [906, 248], [906, 262], [722, 262]], shade(COL.mattress, -0.04));
  s += rect(722, 262, 184, 14, COL.mattress) + rect(722, 274, 184, 2, shade(COL.mattress, -0.12));
  s += facets([[720, 276], [908, 276], [908, 298], [720, 298]], COL.bedFrame, { k: 0.05 });
  s += rect(726, 298, 8, 10, shade(COL.bedFrame, -0.25)) + rect(894, 298, 8, 10, shade(COL.bedFrame, -0.25));
  s += facets([[904, 244], [918, 244], [918, 308], [904, 308]], COL.bedFrame, { k: 0.1 });
  s += poly([[904, 244], [918, 244], [920, 240], [906, 240]], shade(COL.bedFrame, 0.2));
  // Pillow.
  s += facets([[724, 258], [726, 242], [740, 236], [766, 238], [776, 246], [774, 258]], COL.pillow, { k: 0.12 });
  // Made bed: blanket pulled flat.
  const bl = COL.blanket;
  s += g('id="bkf"',
    poly([[772, 246], [904, 246], [904, 262], [772, 262]], shade(bl, 0.1)) +
    poly([[772, 262], [904, 262], [904, 286], [772, 286]], bl) +
    poly([[772, 262], [808, 262], [800, 286], [772, 286]], shade(bl, 0.06)) +
    poly([[850, 262], [880, 262], [886, 286], [860, 286]], shade(bl, -0.08)) +
    poly([[760, 246], [780, 246], [778, 286], [764, 286]], shade(bl, 0.18)));
  return s;
}

function blanketOver() {
  const bl = COL.blanket;
  return g('id="bko"', g('class="breathe"',
    poly([[770, 236], [790, 226], [830, 230], [870, 232], [900, 238], [904, 262], [770, 262]], shade(bl, 0.1)) +
    poly([[790, 226], [830, 230], [812, 262], [782, 262]], shade(bl, 0.16)) +
    poly([[870, 232], [900, 238], [904, 262], [880, 262]], shade(bl, -0.04)) +
    poly([[770, 262], [904, 262], [904, 286], [770, 286]], bl) +
    poly([[770, 262], [806, 262], [798, 286], [770, 286]], shade(bl, 0.06)) +
    poly([[848, 262], [878, 262], [884, 286], [858, 286]], shade(bl, -0.08)) +
    poly([[762, 232], [782, 228], [784, 286], [764, 286]], shade(bl, 0.2))));
}

function rug() {
  return facets([[566, 312], [596, 304], [740, 304], [764, 312], [744, 330], [586, 330]], COL.rug, { k: 0.08 }) +
    `<path d="M590 308H738L752 314L738 326H592L578 314Z" fill="none" stroke="#f3f6fb" stroke-width="1.2" opacity=".7"/>`;
}

// ---- lights -----------------------------------------------------------------

function lights() {
  let s = '';
  s += g('id="lmp"',
    `<path d="M122 203L138 203L186 252L96 252Z" fill="url(#cone)"/>` +
    `<ellipse cx="140" cy="242" rx="74" ry="34" fill="url(#warm)"/>`);
  s += g('id="scg"', `<ellipse cx="172" cy="228" rx="46" ry="26" fill="url(#cool)"/>`);
  s += g('id="cll"', `<ellipse cx="480" cy="150" rx="420" ry="170" fill="url(#warm)" opacity=".55"/>` +
    `<circle cx="480" cy="80" r="16" fill="url(#bulb)"/>`);
  return s;
}

export function defs(env) {
  const [top, bot] = skyColors(env.elev);
  return `<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>
<linearGradient id="hall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f6e2b8"/><stop offset="1" stop-color="#e3c48f"/></linearGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe7a3" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></linearGradient>
<radialGradient id="warm"><stop stop-color="#ffd98a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="cool"><stop stop-color="#a9dcff" stop-opacity=".5"/><stop offset="1" stop-color="#a9dcff" stop-opacity="0"/></radialGradient>
<radialGradient id="bulb"><stop stop-color="#fff6d8"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff3c8" stop-opacity=".0"/><stop offset=".4" stop-color="#fff3c8" stop-opacity=".5"/><stop offset="1" stop-color="#fff3c8" stop-opacity=".25"/></linearGradient>
<linearGradient id="mbeam" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#cfe0ff" stop-opacity="0"/><stop offset="1" stop-color="#cfe0ff" stop-opacity=".35"/></linearGradient>
<linearGradient id="hlg" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff6dc" stop-opacity="0"/><stop offset=".5" stop-color="#fff6dc" stop-opacity=".26"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></linearGradient>
<clipPath id="win"><rect x="300" y="94" width="128" height="106"/></clipPath>
<clipPath id="room"><rect x="38" y="34" width="884" height="302"/></clipPath>
</defs>`;
}

// ---- assembly ----------------------------------------------------------------

export const SCENE_STATE = {
  door: 0, lid: 1, scr: 1, lamp: 0, ceil: 0, dark: 0, sw: 0,
  bko: 0, zz: 0, mugd: 1, phn: 0, phg: 0, bpf: 1, chx: 0,
  al: 0, alr: 0, pg: 0, beam: 1,
  bdx: -40, bdy: 150, bdf: 0, bdp: 0, plx: -60, ssx: 0, sso: 0, hlx: 0, hlo: 0,
};

const op = (k) => (v, r) => `${r(v[k])}`;
export const SCENE_ELEMENTS = [
  { sel: '#dr', prop: 'transform', keys: ['door'], css: (v, r) => `scale(${r(1 - 0.8 * v.door)},1) skewY(${r(12 * v.door)}deg)` },
  { sel: '#lid', prop: 'transform', keys: ['lid'], css: (v, r) => `rotate(${r(-104 * v.lid)}deg)` },
  { sel: '#scr', prop: 'opacity', keys: ['scr'], css: op('scr') },
  { sel: '#scg', prop: 'opacity', keys: ['scr', 'dark'], css: (v, r) => `${r(v.scr * Math.min(1, v.dark * 2.2))}` },
  { sel: '#lmp,#lpb', prop: 'opacity', keys: ['lamp'], css: op('lamp') },
  { sel: '#cll,#clb', prop: 'opacity', keys: ['ceil'], css: op('ceil') },
  { sel: '#dk', prop: 'opacity', keys: ['dark'], css: op('dark') },
  { sel: '#swt', prop: 'transform', keys: ['sw'], css: (v, r) => `translate(0,${r(3.5 * (1 - v.sw))}px)` },
  { sel: '#bko', prop: 'opacity', keys: ['bko'], css: op('bko') },
  { sel: '#bkf', prop: 'opacity', keys: ['bko'], css: (v, r) => `${r(1 - v.bko)}` },
  { sel: '#zz', prop: 'opacity', keys: ['zz'], css: op('zz') },
  { sel: '#mgd', prop: 'opacity', keys: ['mugd'], css: op('mugd') },
  { sel: '#phn', prop: 'opacity', keys: ['phn'], css: op('phn') },
  { sel: '#phg', prop: 'opacity', keys: ['phg'], css: op('phg') },
  { sel: '#bpf', prop: 'opacity', keys: ['bpf'], css: op('bpf') },
  { sel: '#chr', prop: 'transform', keys: ['chx'], css: (v, r) => `translate(${r(v.chx)}px,0)` },
  { sel: '#al', prop: 'transform', keys: ['al'], css: (v, r) => `rotate(${r(v.al)}deg)` },
  { sel: '#alr', prop: 'opacity', keys: ['alr'], css: op('alr') },
  { sel: '#pg', prop: 'transform', keys: ['pg'], css: (v, r) => `scale(${r(1 - 2 * v.pg)},1)` },
  { sel: '#bm', prop: 'opacity', keys: ['beam'], css: op('beam') },
  { sel: '#bd', prop: 'transform', keys: ['bdx', 'bdy'], css: (v, r) => `translate(${r(v.bdx)}px,${r(v.bdy)}px)` },
  { sel: '#bdf', prop: 'opacity', keys: ['bdf'], css: op('bdf') },
  { sel: '#bdp', prop: 'opacity', keys: ['bdp'], css: op('bdp') },
  { sel: '#pl', prop: 'transform', keys: ['plx'], css: (v, r) => `translate(${r(v.plx)}px,${r(-v.plx * 0.08)}px)` },
  { sel: '#ss', prop: 'transform', keys: ['ssx'], css: (v, r) => `translate(${r(v.ssx)}px,${r(v.ssx * 0.35)}px)` },
  { sel: '#sso', prop: 'opacity', keys: ['sso'], css: op('sso') },
  { sel: '#hl', prop: 'transform', keys: ['hlx'], css: (v, r) => `translate(${r(v.hlx)}px,0)` },
  { sel: '#hlo', prop: 'opacity', keys: ['hlo'], css: op('hlo') },
];

export function sceneCSS(env) {
  const { hour, minute, second } = env.local;
  const sec = hour * 3600 + minute * 60 + second;
  return [
    `#chh{transform:rotate(${f1(((sec % 43200) / 43200) * 360)}deg);animation:spin 43200s linear -${sec % 43200}s infinite}`,
    `#chm{transform:rotate(${f1(((sec % 3600) / 3600) * 360)}deg);animation:spin 3600s linear -${sec % 3600}s infinite}`,
    `#chs{animation:spin 60s steps(60) -${second}s infinite}`,
    `@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`,
    `.cl1{animation:drift 95s linear infinite;animation-delay:-${f1((sec % 95))}s}`,
    `.cl2{animation:drift 140s linear infinite;animation-delay:-${f1((sec * 1.7) % 140)}s}`,
    `@keyframes drift{from{transform:translate(-40px,0)}to{transform:translate(150px,0)}}`,
    `.cu{transform-box:fill-box;transform-origin:50% 0;animation:cu 7s ease-in-out infinite alternate}`,
    `.cuR{animation-delay:-3s}`,
    `@keyframes cu{from{transform:skewX(-1.2deg)}to{transform:skewX(1.4deg)}}`,
    `.sway{animation:sway 6s ease-in-out infinite alternate}.s2{animation-duration:5s}`,
    `@keyframes sway{from{transform:rotate(-1.6deg)}to{transform:rotate(1.8deg)}}`,
    `.breathe{transform-box:fill-box;transform-origin:50% 100%;animation:br 4.2s ease-in-out infinite}`,
    `@keyframes br{0%,100%{transform:scaleY(1)}45%{transform:scaleY(1.035)}}`,
    `.flap{animation:flap .22s linear infinite alternate}@keyframes flap{to{transform:scaleY(-.6)}}`,
    `.tw{animation:tw 3.2s ease-in-out infinite alternate}@keyframes tw{from{opacity:.25}to{opacity:1}}`,
    `.z{opacity:0;animation:zz 3.6s linear infinite}.z2{animation-delay:1.2s}.z3{animation-delay:2.4s}`,
    `@keyframes zz{0%{opacity:0;transform:translate(0,0) scale(.6)}15%{opacity:1}80%{opacity:.8}100%{opacity:0;transform:translate(16px,-26px) scale(1.15)}}`,
    `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`,
  ].join('\n');
}

export function sceneSVG(env, rig) {
  const out = outside(env);
  const d = desk();
  const dark = '#0a1430';
  // Sunlight through the window lands on the floor; moonlight at night.
  const off = env.elev > 0 ? Math.max(-60, Math.min(60, (env.az - 180) * -0.7)) : 0;
  const sun = env.elev > 2 && env.az > 100 && env.az < 260;
  const beam = sun
    ? `<path d="M${f1(300 + off)} 292L${f1(428 + off)} 292L${f1(448 + off * 1.3)} 334L${f1(286 + off * 1.3)} 334Z" fill="url(#beam)" opacity="${f1(Math.min(1, env.elev / 12) * 0.55)}"/>`
    : env.elev < -6 && env.moonLit > 0.25
      ? `<path d="M304 292L424 292L446 334L290 334Z" fill="url(#mbeam)" opacity="${f1(env.moonLit * 0.7)}"/>`
      : '';
  const zz = g('id="zz"', at(744, 222,
    ['z1', 'z2', 'z3'].map((c) => `<g class="z ${c}"><path d="M0 -6h6l-6 6h6" fill="none" stroke="#f3f0ff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></g>`).join('')));
  const headlights = g('id="hl"', g('id="hlo"', `<path d="M70 36H170L136 120H96Z" fill="url(#hlg)"/>`));
  return [
    `<ellipse cx="480" cy="364" rx="470" ry="11" fill="#000" opacity="${env.theme === 'dark' ? '.55' : '.12'}"/>`,
    shell(env.theme),
    g('clip-path="url(#room)"', [
      backWall(),
      out.svg,
      windowFrame(),
      radiator(),
      wallDecor(),
      door(),
      floor(),
      rug(),
      g('id="bm"', beam),
      plant(468, 322),
      d.back,
      backpackFloor(),
      nightstandAndBed(),
      rig,
      blanketOver(),
      d.front,
      env.tint ? rect(38, 34, 884, 302, env.tint.color, `opacity="${f1(env.tint.op)}"`) : '',
      // Night overlay with holes for the four panes, so the sky keeps its own light.
      `<path id="dk" d="M38 34H922V336H38ZM300 94V128H362V94ZM366 94V128H428V94ZM300 132V200H362V132ZM366 132V200H428V132Z" fill="${dark}" fill-rule="evenodd"/>`,
      headlights,
      lights(),
      zz,
    ].join('\n')),
  ].join('\n');
}
