// The lecture hall: five tiered rows rising to the left, a stage with a
// lectern and a projection screen, and the door to the corridor at the front.

import { poly, shade } from './engine.mjs';
import { facets } from './rig.mjs';
import { backWall, floor, shell, COL } from './scene.mjs';
import { PAL, seated, backDoor, exitSign, clock, DOOR_ELEMENT, doorIn, op, g, rect } from './campus.mjs';

const ROW_W = 86;
export const HP = {
  lane: 324,
  rows: [0, 1, 2, 3, 4].map((i) => ({ x0: 470 - ROW_W * (i + 1), x1: 470 - ROW_W * i, h: 14 * (i + 1) })),
  stage: [574, 790],
  lecturerHome: 536,
  lectern: [486, 518],
  screen: { x: 576, y: 50, k: 1.22 }, // slides are drawn 180x118 and scaled
  door: 872,
  doorIn,
};
HP.rows[4].x0 = 38;
// His place: row 2.
const R2 = HP.rows[1];
const fl2 = HP.lane - R2.h;
Object.assign(HP, {
  seat: { x: R2.x0 + 28, y: fl2 - 40 },
  seatFeet: [R2.x0 + 66, fl2],
  seatStand: R2.x0 + 44,
  notebook: [R2.x1 - 22, fl2 - 69],
  bottle: [R2.x1 - 8, fl2 - 76],
  bag: [R2.x0 + 52, fl2],
});
HP.screen.x1 = HP.screen.x + 180 * HP.screen.k;
HP.screen.y1 = HP.screen.y + 118 * HP.screen.k;

const HC = {
  wall: '#d8d2c6',
  slat: '#b8885c',
  tier: '#bf8f61',
  seat: '#3f62a3',
  deskTop: '#cda574',
};

function tiers() {
  let s = '';
  for (const [i, r] of HP.rows.entries()) {
    const top = shade(HC.tier, 0.035 * i);
    s += poly([[r.x0, 290 - r.h], [r.x1, 290 - r.h], [r.x1, 336 - r.h], [r.x0, 336 - r.h]], top);
    s += poly([[r.x0, 290 - r.h], [r.x0 + 34, 290 - r.h], [r.x0, 336 - r.h]], shade(top, 0.05));
    s += rect(r.x0, 312 - r.h, r.x1 - r.x0, 1.2, shade(top, -0.2), 'opacity=".6"');
    s += facets([[r.x0, 336 - r.h], [r.x1, 336 - r.h], [r.x1, 336], [r.x0, 336]], COL.cut, { k: 0.08 });
    s += rect(r.x1 - 2.5, 290 - r.h, 2.5, r.h + 46, shade(top, -0.3));
    s += rect(r.x1 - 2.5, 336 - r.h, 2.5, r.h, shade(COL.cut, -0.2));
  }
  return s;
}

const seatX = (r) => (r === HP.rows[4] ? r.x0 + 34 : r.x0 + 28);

// Fixed seat (back to the left) and a desk in front of it on every row.
function seatsAndDesks() {
  let back = '', front = '';
  for (const r of HP.rows) {
    const fl = HP.lane - r.h;
    const hy = fl - 40, sx = seatX(r);
    back += rect(sx - 2, hy + 8, 5, fl - hy - 8, '#3b3f52');
    back += facets([[sx - 16, hy + 6], [sx + 14, hy + 6], [sx + 15, hy + 12], [sx - 16, hy + 12]], HC.seat, { k: 0.1 });
    back += facets([[sx - 20, hy - 40], [sx - 13, hy - 42], [sx - 10, hy + 8], [sx - 17, hy + 9]], HC.seat, { k: 0.12 });
    const dx0 = r.x1 - 32, dx1 = r.x1 - 4, dy = fl - 66;
    back += poly([[dx0, dy - 4], [dx1, dy - 4], [dx1 + 1, dy], [dx0 - 1, dy]], shade(HC.deskTop, 0.1));
    back += rect(dx0 - 1, dy, dx1 - dx0 + 2, 3.5, HC.deskTop) + rect(dx0 - 1, dy + 3.5, dx1 - dx0 + 2, 1, shade(HC.deskTop, -0.3));
    front += rect(dx1 - 5, dy + 4, 4, fl - dy - 4, shade(HC.deskTop, -0.25));
  }
  return { back, front };
}

function slides() {
  const bar = (x, y, w, c = '#3d4256') => rect(x, y, w, 3, c);
  const title = (w) => bar(10, 10, w) + rect(10, 16, 34, 1.4, '#d9483b');
  const sl = [];
  sl.push(title(70) +
    facets([[40, 80], [44, 54], [64, 38], [92, 34], [116, 42], [126, 62], [120, 80], [98, 88], [70, 90]], '#ec9fb0', { k: 0.22 }) +
    poly([[104, 84], [114, 88], [112, 100], [104, 98]], '#e88fa3') +
    '<path d="M120 50H146M60 44L140 70" stroke="#3d4256" stroke-width=".8"/>' +
    bar(148, 48, 22, '#9aa0b4') + bar(148, 68, 18, '#9aa0b4'));
  sl.push(title(84) +
    '<path d="M16 100H168M16 100V26" stroke="#3d4256" stroke-width="1"/>' +
    '<path d="M18 84H60L66 78L74 32L82 92L92 88L104 84H166" fill="none" stroke="#3d6fd1" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M18 70H166" stroke="#d9483b" stroke-width=".8" stroke-dasharray="3 3"/>');
  sl.push(title(60) +
    '<path d="M10 66H40L44 60L48 66H56L60 72L64 28L68 80L72 66H86L94 56L102 66H122L126 60L130 66H138L142 72L146 28L150 80L154 66H170" fill="none" stroke="#d9483b" stroke-width="1.8" stroke-linejoin="round"/>' +
    bar(10, 92, 70, '#9aa0b4') + bar(10, 100, 50, '#9aa0b4'));
  {
    const L = [[30, [40, 64, 88]], [86, [30, 52, 74, 96]], [142, [52, 76]]];
    let net = '';
    for (let i = 0; i < L.length - 1; i++) for (const ya of L[i][1]) for (const yb of L[i + 1][1]) net += `<path d="M${L[i][0]} ${ya}L${L[i + 1][0]} ${yb}" stroke="#9aa0b4" stroke-width=".7"/>`;
    for (const [x, ys] of L) for (const y of ys) net += `<circle cx="${x}" cy="${y}" r="5" fill="${x === 86 ? '#3a9a8c' : '#3d6fd1'}"/>`;
    sl.push(title(78) + net);
  }
  sl.push(bar(60, 30, 60) +
    poly([[74, 56], [92, 56], [90, 92], [76, 92]], '#c4462f', 'opacity=".9"') +
    '<path d="M70 94H96" stroke="#3d4256" stroke-width="2"/>' +
    '<circle cx="124" cy="74" r="16" fill="none" stroke="#3d4256" stroke-width="2"/><path d="M124 74V64M124 74H132" stroke="#3d4256" stroke-width="2"/>');
  const { x, y, k } = HP.screen;
  return g(`transform="translate(${x} ${y}) scale(${k})"`, sl.map((v, i) => g(`id="sl${i}"`, v)).join(''));
}

function room() {
  let s = backWall({ x0: 38, x1: 922, y0: 34, y1: 290, color: HC.wall, seed: 'hall2', baseColor: null });
  for (let x = 40; x < 920; x += 9) s += rect(x, 196, 6, 94, shade(HC.slat, (x % 27) / 300 - 0.04));
  s += rect(38, 194, 884, 3, shade(HC.slat, -0.25));
  // Screen.
  const { x, y, x1, y1 } = HP.screen;
  s += rect(x - 5, y - 7, x1 - x + 10, 7, '#3d4256') + rect(x, y, x1 - x, y1 - y, '#f7f7f4') + rect(x, y1 - 2, x1 - x, 2, '#d9d9d3');
  s += slides();
  // Projector and its faint beam.
  s += facets([[388, 44], [414, 44], [414, 54], [388, 54]], '#3d4256', { k: 0.15 }) + rect(399, 34, 3, 10, '#2f3346');
  s += g('id="pjb"', `<path d="M414 47L${x} ${y}L${x} ${y1}Z" fill="#fff8d8" opacity=".07"/>`);
  s += clock(470, 96);
  for (const cx of [110, 270, 430, 620, 790]) s += rect(cx - 22, 34, 44, 4, '#c9ccd6') + g('class="cl-on"', rect(cx - 20, 38, 40, 2, '#fffbe8'));
  // The door to the corridor, at the front of the hall.
  s += backDoor(HP.door, { color: '#8f6440' });
  s += exitSign(HP.door, 102);
  s += floor({ x0: 470, x1: 922, seed: 'stage2' });
  s += tiers();
  // Lectern with a laptop.
  const [l0, l1] = HP.lectern;
  s += facets([[l0 + 4, 324], [l1 - 4, 324], [l1 - 6, 256], [l0 + 6, 256]], '#8a5a36', { k: 0.1 });
  s += poly([[l0, 249], [l1, 249], [l1, 256], [l0, 256]], shade('#8a5a36', 0.15)) + rect(l0, 255, l1 - l0, 1.5, shade('#8a5a36', -0.3));
  s += rect(l0 + 10, 270, 12, 30, shade('#8a5a36', -0.12));
  s += poly([[l0 + 6, 246], [l0 + 30, 246], [l0 + 31, 249], [l0 + 6, 249]], '#c5cbd5');
  s += poly([[l0 + 6, 247], [l0 + 1, 225], [l0 + 4, 224.5], [l0 + 9, 246.5]], '#8f97a6') + poly([[l0 + 9, 246.3], [l0 + 4.2, 225], [l0 + 5.6, 224.8], [l0 + 10.4, 246]], '#bfe6ff');
  return s;
}

// Background students; `who` lists who is in the hall right now.
function people(who) {
  let s = '';
  const at_ = (i, dx = 0) => [seatX(HP.rows[i]) + dx, HP.lane - HP.rows[i].h - 40];
  const desk = (i) => [HP.rows[i].x1 - 20, HP.lane - HP.rows[i].h - 66];
  const writing = (i) => ({ tr: 14, hd: 18, hands: { 2: [desk(i)[0] + 2, desk(i)[1] + 1], 1: [desk(i)[0] - 5, desk(i)[1] + 2] }, items: { hn: 1 }, cls: { fa2: 'write', hd: 'nod' } });
  const phone = (h) => ({ tr: 6, hd: 24, hands: { 2: [h[0] + 26, h[1] - 30], 1: [h[0] + 20, h[1] - 24] }, items: { hp: 1 }, cls: { hd: 'nod2' } });
  const chin = (h) => ({ tr: 4, hd: -4, hands: { 2: [h[0] + 18, h[1] - 52], 1: [h[0] + 40, h[1] - 26] }, cls: { hd: 'nod2' } });
  if (who.girl) { const h = at_(0); s += seated(PAL.girl, h, 1, { ...(who.girl === 'phone' ? phone(h) : writing(0)), hair: 'long', blink: 1.3 }); }
  if (who.boy) { const h = at_(2); s += seated(PAL.boy, h, 1, { ...(who.boy === 'phone' ? phone(h) : chin(h)), glasses: true, blink: 3.1 }); }
  if (who.girl2) { const h = at_(3); s += seated(PAL.girl2, h, 1, { ...(who.girl2 === 'phone' ? phone(h) : writing(3)), hair: 'bun', blink: 2.4 }); }
  if (who.boy2) { const h = at_(4); s += seated(PAL.boy2, h, 1, { ...(who.boy2 === 'phone' ? phone(h) : chin(h)), blink: 0.6 }); }
  return s;
}

export const HALL_STATE = {
  door: 0, lights: 1, dark: 0, pj: 1, sl0: 1, sl1: 0, sl2: 0, sl3: 0, sl4: 0,
  nbk: 0, wb: 0, bpS: 0,
};

export const HALL_ELEMENTS = [
  DOOR_ELEMENT,
  op('#dk', 'dark'),
  op('.cl-on,#lgl', 'lights'),
  op('#pjb', 'pj'),
  ...[0, 1, 2, 3, 4].map((i) => op(`#sl${i}`, `sl${i}`)),
  op('#nbk', 'nbk'),
  op('#wbd', 'wb'),
  op('#bpS', 'bpS'),
];

export function hallSVG(env, layers) {
  const sd = seatsAndDesks();
  const [nx, ny] = HP.notebook, [bx, by] = HP.bottle, [gx, gy] = HP.bag;
  const bag = g('id="bpS"',
    facets([[gx - 10, gy], [gx - 11, gy - 24], [gx - 6, gy - 31], [gx + 7, gy - 31], [gx + 11, gy - 24], [gx + 11, gy]], '#e2793e', { k: 0.16 }) +
    rect(gx - 7, gy - 16, 15, 11, shade('#e2793e', -0.15)));
  const notebook = g('id="nbk"', poly([[nx - 9, ny - 0.5], [nx + 8, ny - 0.5], [nx + 9, ny + 1.5], [nx - 10, ny + 1.5]], '#3d6fd1') + poly([[nx - 8, ny - 0.5], [nx - 0.5, ny - 2.2], [nx + 7, ny - 0.5]], '#f6f1e4'));
  const bottle = g('id="wbd"', rect(bx - 2.75, by - 7, 5.5, 14, '#7cc4e8', 'opacity=".85"') + rect(bx - 2.25, by - 10, 4.5, 3, '#2f6fb0'));
  return [
    `<ellipse cx="480" cy="364" rx="470" ry="11" fill="#000" opacity="${env.theme === 'dark' ? '.55' : '.12'}"/>`,
    shell(env.theme),
    g('clip-path="url(#room)"', [
      room(),
      sd.back,
      bag,
      notebook,
      bottle,
      layers.lecturer || '',
      people(layers.who),
      layers.sefa,
      sd.front,
      `<path id="dk" d="M38 34H922V336H38Z" fill="#0a1430"/>`,
      g('id="lgl"', `<ellipse cx="480" cy="170" rx="460" ry="160" fill="url(#warm)" opacity=".3"/>`),
      // The exit sign stays lit in the dark.
      g('opacity=".9"', exitSign(HP.door, 102)),
    ].join('\n')),
  ].join('\n');
}
