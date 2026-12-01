// The cafeteria: the door from the corridor on the left with the tray return
// next to it, windows, three tables, and the serving counter on the right.

import { poly, shade } from './engine.mjs';
import { facets } from './rig.mjs';
import { backWall, floor, shell, outside, plant, skyColors } from './scene.mjs';
import { PAL, seated, standing, backDoor, exitSign, clock, DOOR_ELEMENT, doorIn, AMBIENT_STATE, ambientElements, op, g, rect } from './campus.mjs';

export const CP = {
  lane: 324,
  door: 96,
  doorIn,
  returnRack: [176, 252], // where the tray goes back
  returnStand: 204,
  trays: [626, 243],
  trayStand: 606,
  counter: 704, // where he stands to be served
  tables: [[198, 264], [340, 406], [482, 548]],
  seat: { x: 422, y: 284 }, // his chair, facing left, at the middle table
  seatFeet: [386, 324],
  seatStand: 436,
  traySpot: [374, 254],
  plate: [389, 250],
  glass: [398, 247],
  mouth: [397, 233],
};

const CC = { wall: '#f1dfc4', tile: '#eeece6', steel: '#b9c1cd', chair: '#e0763c', table: '#d9b98b' };

const trayArt = (x, withGlass = false) =>
  `<path d="M${x} 252H${x + 30}L${x + 31} 255H${x - 1}Z" fill="#a8744d"/>` +
  `<path d="M${x + 5} 252H${x + 19}L${x + 17} 249H${x + 7}Z" fill="#f6f3ec"/><path d="M${x + 8} 249H${x + 16}L${x + 14.5} 246.5H${x + 9.5}Z" fill="#d6893f"/>` +
  (withGlass ? glassArt(x + 22) : '');
const glassArt = (x) => `<path d="M${x} 252V243H${x + 5}V252Z" fill="#f4f1ea" opacity=".95"/><path d="M${x + 0.6} 251.4V246H${x + 4.4}V251.4Z" fill="#fbfbf6"/>`;

function room(env, out) {
  let s = backWall({ x0: 38, x1: 922, y0: 34, y1: 290, color: CC.wall, seed: 'cafe2', baseColor: null });
  s += rect(38, 200, 884, 90, CC.tile);
  for (let x = 38; x < 922; x += 14) s += rect(x, 200, 0.8, 90, '#d9d6ce');
  for (let y = 214; y < 290; y += 14) s += rect(38, y, 884, 0.8, '#d9d6ce');
  s += rect(38, 198, 884, 3, '#cfc9bd');
  // Windows: the first shows the live outside, the second the same sky.
  s += out.svg;
  const [top, bot] = skyColors(env.elev);
  s += `<linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`;
  s += rect(452, 94, 128, 106, 'url(#sky2)');
  const day = env.dayLight;
  const hill = day > 0.4 ? { winter: '#e2e9f0', spring: '#7fb071', summer: '#86ab5e', autumn: '#c19a5c' }[env.season] : '#1f2a4a';
  s += poly([[452, 176], [480, 160], [508, 168], [540, 154], [580, 166], [580, 200], [452, 200]], hill);
  s += poly([[470, 200], [470, 176], [486, 176], [486, 200]], day > 0.4 ? '#cbbcaa' : '#2c3557') + poly([[540, 200], [540, 170], [556, 170], [556, 200]], day > 0.4 ? '#d6c7b4' : '#2c3557');
  for (const [x0, x1] of [[300, 428], [452, 580]]) {
    s += `<path d="M${x0 - 8} 86H${x1 + 8}V208H${x0 - 8}ZM${x0} 94V200H${x1}V94Z" fill="#f6f2ea" fill-rule="evenodd"/>`;
    s += rect((x0 + x1) / 2 - 2, 94, 4, 106, '#f6f2ea') + rect(x0, 128, x1 - x0, 4, '#f6f2ea');
    s += poly([[x0 - 12, 206], [x1 + 12, 206], [x1 + 16, 212], [x0 - 16, 212]], '#e5dfd2');
  }
  // Menu board above the counter.
  s += rect(660, 66, 240, 62, '#2f3a36') + rect(662, 68, 236, 58, '#3a4741');
  const icons = [
    poly([[676, 104], [700, 104], [696, 114], [680, 114]], '#e08a3c') + poly([[674, 104], [702, 104], [702, 106], [674, 106]], '#f4f1ea'),
    poly([[734, 108], [760, 108], [756, 114], [738, 114]], '#f4f1ea') + poly([[738, 108], [756, 108], [752, 102], [742, 102]], '#c8763a'),
    poly([[792, 112], [800, 98], [812, 96], [818, 110]], '#e2b56a'),
    poly([[850, 96], [858, 96], [857, 114], [851, 114]], '#f4f1ea'),
  ];
  icons.forEach((ic, i) => { s += ic + rect(672 + i * 58, 80, 34, 2.5, '#e9e4d6') + rect(672 + i * 58, 118, 18, 2, '#f2c14e'); });
  s += clock(220, 112);
  for (const cx of [140, 330, 520, 720, 860]) s += rect(cx - 22, 34, 44, 4, '#c9ccd6') + g('class="cl-on"', rect(cx - 20, 38, 40, 2, '#fffbe8'));
  s += backDoor(CP.door, { color: '#8f6440' });
  s += exitSign(CP.door, 102);
  s += floor({ x0: 38, x1: 922, colors: ['#ddd7ca', '#d3ccbd', '#e2ddd2'], seed: 'cafef2', plank: [26, 14] });
  return s;
}

function counter() {
  let s = '';
  s += poly([[640, 244], [916, 244], [916, 252], [640, 252]], shade(CC.steel, 0.15));
  const pans = ['#f5f1e4', '#e08a3c', '#7fbf5a', '#c8763a', '#f0d27a', '#9a5b3a', '#e7e2d3', '#d9553f'];
  pans.forEach((c, i) => { const x = 648 + i * 33; s += rect(x, 242, 26, 4, '#9aa3b1') + rect(x + 1.5, 241, 23, 2.5, c); });
  s += rect(642, 212, 272, 24, '#dff2ff', 'opacity=".35"') + rect(642, 210, 272, 2.5, '#9aa3b1');
  for (const x of [644, 776, 908]) s += rect(x, 212, 2, 32, '#9aa3b1');
  s += facets([[640, 252], [916, 252], [916, 322], [640, 322]], '#8fa3b8', { k: 0.06 }) + rect(640, 252, 276, 3, shade(CC.steel, -0.1));
  for (let x = 648; x < 910; x += 22) s += rect(x, 262, 16, 50, shade('#8fa3b8', 0.08));
  // Tray stack and cutlery at the start of the line.
  s += rect(616, 252, 20, 70, '#6b7180') + rect(616, 252, 20, 2, '#868d9c');
  s += rect(616, 246.5, 20, 2.2, '#a8744d') + rect(616, 248.6, 20, 1.6, '#7d5539') + rect(616, 250.2, 20, 1.8, '#a8744d');
  s += g('id="trs"', rect(616, 244.2, 20, 2.2, '#b5815a'));
  s += rect(620, 236, 12, 8, '#d9d6ce') + rect(622, 231, 1, 6, '#9aa3b1') + rect(625.5, 230, 1, 7, '#9aa3b1') + rect(629, 232, 1, 5, '#9aa3b1');
  return s;
}

function returnRack() {
  // A tray trolley by the door, where diners leave their trays.
  let s = rect(158, 232, 3, 90, '#6b7180') + rect(193, 232, 3, 90, '#6b7180');
  for (const y of [254, 282, 310]) s += rect(156, y, 42, 3, '#868d9c');
  s += rect(162, 279, 31, 3, '#a8744d') + rect(168, 276.5, 14, 2.5, '#f6f3ec') + rect(162, 307, 31, 3, '#a8744d');
  s += g('id="trr"', rect(162, 249, 31, 3, '#a8744d') + rect(162, 252, 31, 1.4, '#7d5539'));
  return s;
}

function furniture() {
  let back = '', front = '';
  const chair = (x, dir) =>
    facets([[x - 12, 290], [x + 12, 290], [x + 13, 296], [x - 12, 296]], CC.chair, { k: 0.1 }) +
    poly([[x - 14 * dir, 250], [x - 9 * dir, 249], [x - 8 * dir, 292], [x - 13 * dir, 292]], shade(CC.chair, -0.1)) +
    rect(x - 10, 296, 2.5, 26, '#555b6b') + rect(x + 8, 296, 2.5, 26, '#555b6b');
  for (const [x0, x1] of CP.tables) {
    back += poly([[x0, 250], [x1, 250], [x1 + 2, 258], [x0 - 2, 258]], shade(CC.table, 0.1));
    back += rect(x0 - 2, 258, x1 - x0 + 4, 4, CC.table) + rect(x0 - 2, 262, x1 - x0 + 4, 1, shade(CC.table, -0.3));
    back += rect(x0 + 5, 262, 4, 58, '#6b7180');
    back += chair(x0 - 16, 1) + chair(x1 + 16, -1);
    front += rect(x1 - 9, 262, 4, 58, '#6b7180');
  }
  return { back, front };
}

// Background diners and staff; `who` lists who is around right now.
function people(who) {
  let diners = '', staff = '';
  const [t1, t2, t3] = CP.tables;
  const eat = (x, f, tableX, c, cls, o = {}) =>
    seated(c, [x, 284], f, { tr: 10, hd: 12, feet: [x + 36 * f, 324], hands: { 2: [tableX, 252], 1: [tableX - 6 * f, 256] }, items: { hsp: 1 }, cls: { ua2: `eatU ${cls}`, fa2: `eatF ${cls}`, hd: `eatH ${cls}` }, ...o });
  if (who.diners) {
    diners += trayArt(t1[0] + 4, true) + trayArt(t1[1] - 34, true);
    diners += eat(t1[0] - 16, 1, t1[0] + 16, PAL.diner, 'e2', { blink: 1.7 });
    diners += seated(PAL.diner2, [t1[1] + 16, 284], -1, { tr: 6, hd: -2, feet: [t1[1] - 20, 324], hands: { 2: [t1[1] - 14, 246], 1: [t1[1] - 10, 254] }, hair: 'long', cls: { ua2: 'talk' }, blink: 2.9 });
  }
  if (who.tea) {
    diners += glassArt(t3[0] + 20);
    diners += seated(PAL.girl2, [t3[0] - 16, 284], 1, { tr: 8, hd: 22, feet: [t3[0] + 20, 324], hands: { 2: [t3[0] + 6, 246], 1: [t3[0] + 2, 252] }, items: { hp: 1 }, hair: 'bun', cls: { hd: 'nod2' }, blink: 0.9 });
  }
  if (who.friend) {
    diners += trayArt(t2[0] + 4, true);
    diners += eat(t2[0] - 16, 1, t2[0] + 16, PAL.friend, 'e3', { hair: 'bun', blink: 2.2 });
  }
  if (who.staff) staff += standing(PAL.staff, [724, 236], -1, { tr: 8, hd: 10, hands: { 2: [698, 228], 1: [704, 236] }, items: { hsp: 1 }, hair: 'bun', cls: { ua2: 'serve' }, blink: 0.7 });
  if (who.staff2) staff += standing(PAL.staff2, [856, 236], -1, { tr: 8, hd: 12, hands: { 2: [830, 230], 1: [836, 236] }, items: { hsp: 1 }, hair: 'bun', cls: { ua2: 'serve sv2' }, blink: 2.6 });
  return { diners, staff };
}

export const CAFE_STATE = { door: 0, lights: 1, dark: 0, trt: 0, gls: 0, trs: 1, trr: 0, ...AMBIENT_STATE };

export const CAFE_ELEMENTS = [
  DOOR_ELEMENT,
  op('#dk', 'dark'),
  op('.cl-on,#lgl', 'lights'),
  op('#trt', 'trt'),
  op('#gls', 'gls'),
  op('#trs', 'trs'),
  op('#trr', 'trr'),
  ...ambientElements(op),
];

export function cafeSVG(env, layers) {
  const out = outside(env);
  const fu = furniture();
  const pp = people(layers.who);
  return [
    `<ellipse cx="480" cy="364" rx="470" ry="11" fill="#000" opacity="${env.theme === 'dark' ? '.55' : '.12'}"/>`,
    shell(env.theme),
    g('clip-path="url(#room)"', [
      room(env, out),
      pp.staff,
      counter(),
      returnRack(),
      plant(586, 322),
      fu.back,
      g('id="trt"', trayArt(CP.traySpot[0])),
      g('id="gls"', glassArt(CP.glass[0] - 2)),
      pp.diners,
      layers.sefa,
      fu.front,
      `<path id="dk" d="M38 34H922V336H38ZM300 94V128H362V94ZM366 94V128H428V94ZM300 132V200H362V132ZM366 132V200H428V132ZM452 94V200H580V94Z" fill="#0a1430" fill-rule="evenodd"/>`,
      g('id="hl"', g('id="hlo"', `<path d="M300 36H420L380 120H340Z" fill="url(#hlg)"/>`)),
      g('id="lgl"', `<ellipse cx="480" cy="170" rx="460" ry="160" fill="url(#warm)" opacity=".28"/>`),
      g('opacity=".9"', exitSign(CP.door, 102)),
    ].join('\n')),
  ].join('\n');
}
