// Shared pieces for the two faculty scenes (lecture hall and cafeteria):
// people, a back-wall door with a lit corridor behind it, wall clock.

import { poly, shade, f1 } from './engine.mjs';
import { facets, makeRig, solvePose } from './rig.mjs';
import { COL, g, at, rect, hexPts } from './scene.mjs';

export const PAL = {
  lecturer: { skin: '#dfa883', hair: '#a7a29c', top: '#8fb1dc', coat: '#f6f6f3', pants: '#4b4f5d', shoe: '#3d332d', sole: '#2a2522', hoodie: false },
  girl: { skin: '#f0c4a0', hair: '#5a3220', top: '#9b6fc4', pants: '#2f3a55', shoe: '#ebe6de', hoodie: false },
  boy: { skin: '#c98f68', hair: '#1f1a17', top: '#e0a43a', pants: '#5b6b47', shoe: '#3a3a3a', sole: '#222', hoodie: false },
  girl2: { skin: '#d9a27a', hair: '#2b1d17', top: '#4f9a6a', pants: '#3a3550', shoe: '#efe9e0', hoodie: false },
  boy2: { skin: '#f1c7a6', hair: '#a5642f', top: '#3f6fb8', pants: '#2c3140', shoe: '#e9e4dc' },
  friend: { skin: '#e7b590', hair: '#7a4a2a', top: '#d9554f', pants: '#3b4560', shoe: '#f0ece4' },
  diner: { skin: '#c78e66', hair: '#1c1715', top: '#7c5cad', pants: '#4a4f5d', shoe: '#2f2f2f', sole: '#222' },
  diner2: { skin: '#efc19b', hair: '#d9b25f', top: '#e6a23a', pants: '#36506e', shoe: '#efe9e0', hoodie: false },
  staff: { skin: '#e2ad88', hair: '#f2f2f2', top: '#f4f4f2', pants: '#7a8290', shoe: '#f4f4f2', hoodie: false },
  staff2: { skin: '#c99470', hair: '#f2f2f2', top: '#f4f4f2', pants: '#7a8290', shoe: '#f4f4f2', hoodie: false },
};

// Idle loops for the posed background figures.
export const PEOPLE_CSS = [
  '.write{animation:wr 1.1s ease-in-out infinite alternate}@keyframes wr{from{transform:rotate(-4deg)}to{transform:rotate(5deg)}}',
  '.nod{animation:nd 6s ease-in-out infinite}@keyframes nd{0%,60%,100%{transform:rotate(0)}70%,85%{transform:rotate(-14deg)}}',
  '.nod2{animation:nd2 9s ease-in-out infinite}@keyframes nd2{0%,40%,100%{transform:rotate(0)}50%,70%{transform:rotate(6deg)}}',
  '.eatU{animation:eu 5s ease-in-out infinite}@keyframes eu{0%,55%,100%{transform:rotate(0)}70%,80%{transform:rotate(-38deg)}}',
  '.eatF{animation:ef 5s ease-in-out infinite}@keyframes ef{0%,55%,100%{transform:rotate(0)}70%,80%{transform:rotate(-46deg)}}',
  '.eatH{animation:eh 5s ease-in-out infinite}@keyframes eh{0%,55%,100%{transform:rotate(0)}70%,80%{transform:rotate(-8deg)}}',
  '.e2{animation-delay:-2.1s}.e3{animation-delay:-3.7s}',
  '.talk{animation:tk 3.2s ease-in-out infinite}@keyframes tk{0%,100%{transform:rotate(0)}25%{transform:rotate(-16deg)}50%{transform:rotate(-6deg)}75%{transform:rotate(-20deg)}}',
  '.serve{animation:sv 3.4s ease-in-out infinite}@keyframes sv{0%,100%{transform:rotate(0)}30%{transform:rotate(-18deg)}60%{transform:rotate(6deg)}}',
  '.sv2{animation-delay:-1.6s}',
].join('\n');

// A seated background figure. hip: [x, y]; f: 1 faces right, -1 left.
export function seated(c, hip, f, { tr = 10, hd = 10, hands = {}, feet, items = {}, hair = 'short', glasses = false, cls = {}, blink = 0 } = {}) {
  const root = { x: hip[0], y: hip[1], f };
  const pose = solvePose(root, { tr, feet: feet || [hip[0] + 38 * f, hip[1] + 40], hands });
  Object.assign(pose, { hd }, items);
  return makeRig({ c, pose, hair, glasses, cls, blink });
}

export function standing(c, hip, f, { tr = 6, hd = 8, hands = {}, items = {}, hair = 'short', cls = {}, blink = 0 } = {}) {
  const root = { x: hip[0], y: hip[1], f };
  const pose = solvePose(root, { tr, hands });
  Object.assign(pose, { hd }, items);
  return makeRig({ c, pose, hair, cls, blink });
}

// A door in the back wall (hinged on the left, opening towards the room)
// with a lit corridor behind it. Opening is 72 wide, from y 124 to the floor.
export function backDoor(cx, { color = '#9c6b43', frame = '#f4efe6', picture = true } = {}) {
  const x0 = cx - 36;
  let s = '';
  s += rect(x0, 124, 72, 166, 'url(#hall)');
  s += rect(x0, 270, 72, 20, '#9c6a42') + rect(x0, 268, 72, 3, '#e1cba6');
  if (picture) s += rect(x0 + 18, 160, 30, 24, COL.slate) + rect(x0 + 20, 162, 26, 20, '#86b9d6') + poly([[x0 + 20, 182], [x0 + 30, 170], [x0 + 37, 177], [x0 + 46, 168], [x0 + 46, 182]], '#5c9a63');
  s += rect(x0, 124, 6, 166, '#00000018');
  const panel =
    facets([[0, 0], [72, 0], [72, 166], [0, 166]], color, { k: 0.06 }) +
    `<path d="M9 12H63V72H9ZM14 17V67H58V17Z" fill="${shade(color, -0.14)}" fill-rule="evenodd"/>` +
    rect(14, 17, 44, 50, shade(color, 0.05)) +
    `<path d="M9 86H63V154H9ZM14 91V149H58V91Z" fill="${shade(color, -0.14)}" fill-rule="evenodd"/>` +
    rect(14, 91, 44, 58, shade(color, 0.05)) +
    rect(68, 0, 4, 166, shade(color, -0.3)) +
    rect(57, 80, 10, 4, '#d9b45a') + rect(61, 78, 4, 9, '#c79f45');
  s += at(x0, 124, panel, 'dr');
  s += `<path d="M${x0 - 9} 118H${x0 + 81}V290H${x0 + 72}V124H${x0}V290H${x0 - 9}Z" fill="${frame}"/>`;
  s += rect(x0 - 9, 118, 90, 2, shade(frame, -0.1)) + rect(x0 + 72, 124, 2, 166, shade(frame, -0.12));
  return s;
}

export const DOOR_ELEMENT = {
  sel: '#dr', prop: 'transform', keys: ['door'],
  css: (v, r) => `scale(${r(1 - 0.8 * v.door)},1) skewY(${r(12 * v.door)}deg)`,
};
export const doorIn = { y: 292 - 75 * 0.9, s: 0.9 };

export function exitSign(cx, y) {
  return rect(cx - 12, y, 24, 13, '#2f9d5c') +
    poly([[cx - 4, y + 3.5], [cx - 1, y + 2.5], [cx + 1, y + 6.5], [cx + 4, y + 9.5], [cx + 2, y + 10.5], [cx - 1, y + 7.5], [cx - 4, y + 10.5], [cx - 6, y + 9.5], [cx - 3, y + 5.5]], '#ffffff');
}

// Wall clock whose hands follow real time (#chh, #chm, #chs, animated by sceneCSS).
export function clock(cx, cy) {
  let s = poly(hexPts(cx, cy, 18), COL.slate) + `<circle cx="${cx}" cy="${cy}" r="14.8" fill="#fbf8f1"/>`;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r0 = i % 3 ? 12 : 10.5;
    s += `<path d="M${f1(cx + Math.sin(a) * r0)} ${f1(cy - Math.cos(a) * r0)}L${f1(cx + Math.sin(a) * 13.5)} ${f1(cy - Math.cos(a) * 13.5)}" stroke="${COL.slate}" stroke-width="${i % 3 ? 0.9 : 1.6}"/>`;
  }
  return s + at(cx, cy,
    `<g id="chh"><path d="M-1.5 2L0 -7.5L1.5 2Z" fill="${COL.slate}"/></g>` +
    `<g id="chm"><path d="M-1 2.4L0 -11L1 2.4Z" fill="${COL.slate}"/></g>` +
    `<g id="chs"><path d="M-.35 3L0 -12L.35 3Z" fill="#d9483b"/></g><circle r="1.5" fill="${COL.slate}"/>`);
}

export const ambientElements = (op) => [
  { sel: '#bd', prop: 'transform', keys: ['bdx', 'bdy'], css: (v, r) => `translate(${r(v.bdx)}px,${r(v.bdy)}px)` },
  op('#bdf', 'bdf'),
  op('#bdp', 'bdp'),
  { sel: '#pl', prop: 'transform', keys: ['plx'], css: (v, r) => `translate(${r(v.plx)}px,${r(-v.plx * 0.08)}px)` },
  { sel: '#ss', prop: 'transform', keys: ['ssx'], css: (v, r) => `translate(${r(v.ssx)}px,${r(v.ssx * 0.35)}px)` },
  op('#sso', 'sso'),
  { sel: '#hl', prop: 'transform', keys: ['hlx'], css: (v, r) => `translate(${r(v.hlx)}px,0)` },
  op('#hlo', 'hlo'),
];
export const AMBIENT_STATE = { bdx: -40, bdy: 150, bdf: 0, bdp: 0, plx: -60, ssx: 0, sso: 0, hlx: 0, hlo: 0, phg: 0 };
export const op = (sel, k) => ({ sel, prop: 'opacity', keys: [k], css: (v, r) => `${r(v[k])}` });
export { g, at, rect };
