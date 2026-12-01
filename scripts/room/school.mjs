// The faculty: a cutaway of a tiered lecture hall (left), a small foyer with
// sliding glass doors (middle) and the cafeteria (right). Same 960x380 frame
// and low-poly style as the room.

import { poly, shade, f1 } from './engine.mjs';
import { facets, makeRig, solvePose } from './rig.mjs';
import { backWall, floor, shell, outside, plant, hexPts, COL, g, at, rect } from './scene.mjs';

// Places the school story walks between.
export const SP = {
  lane: 324,
  rows: [
    { x0: 218, x1: 300, h: 14 },
    { x0: 136, x1: 218, h: 28 },
    { x0: 38, x1: 136, h: 42 },
  ],
  seat: { x: 164, y: 256 }, // his hips when seated (row 2)
  seatFeet: [202, 296],
  seatStand: 180,
  notebook: [199, 227],
  bottle: [211, 220],
  bag: [150, 294],
  lecternTop: [328, 250],
  lecturerHome: 358,
  stage: [392, 520],
  screen: { x0: 350, x1: 530, y0: 58, y1: 176 },
  doorA: 554,
  glass: 600,
  glassIn: { y: 292 - 75 * 0.9, s: 0.9 },
  trays: [807, 243],
  counter: 860,
  lunchSeat: { x: 782, y: 284 },
  lunchFeet: [746, 324],
  lunchStand: 796,
  plate: [748, 252],
  traySpot: [736, 254],
};
const laneY = (h) => SP.lane - h - 75; // standing hip height on a level

const SC = {
  hall: '#d8d2c6',
  slat: '#b8885c',
  tier: '#bf8f61',
  seat: '#3f62a3',
  deskTop: '#cda574',
  foyer: '#e8e3d9',
  tile: '#eeece6',
  cafe: '#f1dfc4',
  steel: '#b9c1cd',
  chair: '#e0763c',
  table: '#d9b98b',
};

// ---- people -----------------------------------------------------------------

export const PAL = {
  lecturer: { skin: '#dfa883', hair: '#a7a29c', top: '#8fb1dc', coat: '#f6f6f3', pants: '#4b4f5d', shoe: '#3d332d', sole: '#2a2522', hoodie: false },
  girl: { skin: '#f0c4a0', hair: '#5a3220', top: '#9b6fc4', pants: '#2f3a55', shoe: '#ebe6de', hoodie: false },
  boy: { skin: '#c98f68', hair: '#1f1a17', top: '#e0a43a', pants: '#5b6b47', shoe: '#3a3a3a', sole: '#222', hoodie: false },
  friend: { skin: '#e7b590', hair: '#7a4a2a', top: '#d9554f', pants: '#3b4560', shoe: '#f0ece4' },
  staff: { skin: '#e2ad88', hair: '#f2f2f2', top: '#f4f4f2', pants: '#7a8290', shoe: '#f4f4f2', hoodie: false },
};

const seatedHip = (row, dx = 28) => ({ x: SP.rows[row].x0 + dx, y: SP.lane - SP.rows[row].h - 40 });

// Background figures in a fixed pose; `who` picks the people present.
// Returns the hall/cafeteria figures and the counter staff separately, since
// the staff stand behind the counter.
export function extras(who) {
  let s = '', staff = '';
  if (who.girl) {
    const hip = seatedHip(0);
    const root = { x: hip.x, y: hip.y, f: 1 };
    const deskY = SP.lane - SP.rows[0].h - 66;
    const pose = who.girl === 'phone'
      ? solvePose(root, { tr: 6, feet: [hip.x + 38, hip.y + 40], hands: { 2: [hip.x + 26, hip.y - 30], 1: [hip.x + 20, hip.y - 24] } })
      : solvePose(root, { tr: 14, feet: [hip.x + 38, hip.y + 40], hands: { 2: [hip.x + 46, deskY + 1], 1: [hip.x + 40, deskY + 2] } });
    pose.hd = who.girl === 'phone' ? 24 : 18;
    if (who.girl === 'phone') pose.hp = 1; else pose.hn = 1;
    s += makeRig({ c: PAL.girl, pose, hair: 'long', blink: 1.3, cls: who.girl === 'phone' ? { hd: 'nod2' } : { fa2: 'write', hd: 'nod' } });
  }
  if (who.boy) {
    const hip = seatedHip(2, 44);
    const root = { x: hip.x, y: hip.y, f: 1 };
    const pose = solvePose(root, { tr: 4, feet: [hip.x + 38, hip.y + 40], hands: { 2: [hip.x + 18, hip.y - 52], 1: [hip.x + 40, hip.y - 26] } });
    pose.hd = -4;
    s += makeRig({ c: PAL.boy, pose, hair: 'short', glasses: true, blink: 3.1, cls: { hd: 'nod2' } });
  }
  if (who.friend) {
    const hip = { x: 684, y: 284 };
    const root = { x: hip.x, y: hip.y, f: 1 };
    const pose = solvePose(root, { tr: 10, feet: [720, 324], hands: { 2: [718, 252], 1: [712, 256] } });
    pose.hd = 12;
    pose.hsp = 1;
    s += makeRig({ c: PAL.friend, pose, hair: 'bun', blink: 2.2, cls: { ua2: 'eatU', fa2: 'eatF', hd: 'eatH' } });
  }
  if (who.staff) {
    const root = { x: 892, y: 236, f: -1 };
    const pose = solvePose(root, { tr: 8, hands: { 2: [866, 228], 1: [872, 236] } });
    pose.hsp = 1;
    pose.hd = 10;
    staff = makeRig({ c: PAL.staff, pose, hair: 'bun', blink: 0.7, cls: { ua2: 'serve' } });
  }
  return { people: s, staff };
}

// ---- building ---------------------------------------------------------------

function tiers() {
  let s = '';
  for (const [i, r] of SP.rows.entries()) {
    const top = shade(SC.tier, 0.04 * i);
    // Top surface across the depth, then the cut through the platform.
    s += poly([[r.x0, 290 - r.h], [r.x1, 290 - r.h], [r.x1, 336 - r.h], [r.x0, 336 - r.h]], top);
    s += poly([[r.x0, 290 - r.h], [r.x0 + 34, 290 - r.h], [r.x0, 336 - r.h]], shade(top, 0.05));
    s += rect(r.x0, 312 - r.h, r.x1 - r.x0, 1.2, shade(top, -0.2), 'opacity=".6"');
    s += facets([[r.x0, 336 - r.h], [r.x1, 336 - r.h], [r.x1, 336], [r.x0, 336]], COL.cut, { k: 0.08 });
    // Riser edge facing the stage.
    s += rect(r.x1 - 2.5, 290 - r.h, 2.5, r.h + 46, shade(top, -0.3));
    // Aisle step halfway along the riser (front strip).
    s += rect(r.x1 - 2.5, 336 - r.h, 2.5, r.h, shade(COL.cut, -0.2));
  }
  return s;
}

// Fixed amphi seat (back to the left) and a desk in front of it, per row.
function seatsAndDesks() {
  let back = '', front = '';
  for (const r of SP.rows) {
    const fl = SP.lane - r.h; // soles on this level
    const hip = { x: r.x0 + (r === SP.rows[2] ? 44 : 28), y: fl - 40 };
    const sx = hip.x;
    back += rect(sx - 2, hip.y + 8, 5, fl - hip.y - 8, '#3b3f52');
    back += facets([[sx - 16, hip.y + 6], [sx + 14, hip.y + 6], [sx + 15, hip.y + 12], [sx - 16, hip.y + 12]], SC.seat, { k: 0.1 });
    back += facets([[sx - 20, hip.y - 40], [sx - 13, hip.y - 42], [sx - 10, hip.y + 8], [sx - 17, hip.y + 9]], SC.seat, { k: 0.12 });
    // Desk: top at writing height, a modesty panel down to the floor.
    const dx0 = r.x1 - 32, dx1 = r.x1 - 4, dy = fl - 66;
    back += poly([[dx0, dy - 4], [dx1, dy - 4], [dx1 + 1, dy], [dx0 - 1, dy]], shade(SC.deskTop, 0.1));
    back += rect(dx0 - 1, dy, dx1 - dx0 + 2, 3.5, SC.deskTop) + rect(dx0 - 1, dy + 3.5, dx1 - dx0 + 2, 1, shade(SC.deskTop, -0.3));
    front += rect(dx1 - 5, dy + 4, 4, fl - dy - 4, shade(SC.deskTop, -0.25));
  }
  return { back, front };
}

function amphi() {
  let s = backWall({ x0: 38, x1: 548, y0: 34, y1: 290, color: SC.hall, seed: 'hall', baseColor: null });
  // Acoustic wood slats on the lower wall.
  for (let x = 40; x < 546; x += 9) s += rect(x, 196, 6, 94, shade(SC.slat, (x % 27) / 300 - 0.04));
  s += rect(38, 194, 510, 3, shade(SC.slat, -0.25));
  // Projection screen with its frame and the slides.
  const { x0, x1, y0, y1 } = SP.screen;
  s += rect(x0 - 4, y0 - 6, x1 - x0 + 8, 6, '#3d4256') + rect(x0, y0, x1 - x0, y1 - y0, '#f7f7f4');
  s += rect(x0, y1 - 2, x1 - x0, 2, '#d9d9d3');
  s += slides();
  // Ceiling projector and its faint beam.
  s += facets([[188, 44], [214, 44], [214, 54], [188, 54]], '#3d4256', { k: 0.15 }) + rect(199, 34, 3, 10, '#2f3346');
  s += g('id="pjb"', `<path d="M214 47L${x0} ${y0}L${x0} ${y1}Z" fill="#fff8d8" opacity=".07"/>`);
  // Wall clock between the rows and the screen (hands follow real time).
  s += poly(hexPts(270, 96, 18), COL.slate) + `<circle cx="270" cy="96" r="14.8" fill="#fbf8f1"/>`;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r0 = i % 3 ? 12 : 10.5;
    s += `<path d="M${f1(270 + Math.sin(a) * r0)} ${f1(96 - Math.cos(a) * r0)}L${f1(270 + Math.sin(a) * 13.5)} ${f1(96 - Math.cos(a) * 13.5)}" stroke="${COL.slate}" stroke-width="${i % 3 ? 0.9 : 1.6}"/>`;
  }
  s += at(270, 96,
    `<g id="chh"><path d="M-1.5 2L0 -7.5L1.5 2Z" fill="${COL.slate}"/></g>` +
    `<g id="chm"><path d="M-1 2.4L0 -11L1 2.4Z" fill="${COL.slate}"/></g>` +
    `<g id="chs"><path d="M-.35 3L0 -12L.35 3Z" fill="#d9483b"/></g><circle r="1.5" fill="${COL.slate}"/>`);
  // Ceiling lights.
  for (const x of [90, 230, 380, 500]) s += rect(x - 20, 34, 40, 4, '#c9ccd6') + g('class="cl-on"', rect(x - 18, 38, 36, 2, '#fffbe8'));
  // Stage floor.
  s += floor({ x0: 300, x1: 548, seed: 'stage' });
  s += tiers();
  // Lectern with a laptop.
  s += facets([[310, 324], [342, 324], [340, 256], [312, 256]], '#8a5a36', { k: 0.1 });
  s += poly([[306, 249], [346, 249], [346, 256], [306, 256]], shade('#8a5a36', 0.15)) + rect(306, 255, 40, 1.5, shade('#8a5a36', -0.3));
  s += rect(320, 270, 12, 30, shade('#8a5a36', -0.12));
  s += poly([[312, 246], [336, 246], [337, 249], [312, 249]], '#c5cbd5');
  s += poly([[312, 247], [307, 225], [310, 224.5], [315, 246.5]], '#8f97a6') + poly([[315, 246.3], [310.2, 225], [311.6, 224.8], [316.4, 246]], '#bfe6ff');
  return s;
}

const SLIDES = 5;
function slides() {
  const { x0, y0 } = SP.screen;
  const bar = (x, y, w, c = '#3d4256', o = 1) => rect(x0 + x, y0 + y, w, 3, c, o < 1 ? `opacity="${o}"` : '');
  const title = (w) => bar(10, 10, w, '#3d4256') + rect(x0 + 10, y0 + 16, 34, 1.4, '#d9483b');
  const sl = [];
  // 0: neuroanatomy, a low-poly brain with labels.
  sl.push(title(70) +
    facets([[x0 + 40, y0 + 80], [x0 + 44, y0 + 54], [x0 + 64, y0 + 38], [x0 + 92, y0 + 34], [x0 + 116, y0 + 42], [x0 + 126, y0 + 62], [x0 + 120, y0 + 80], [x0 + 98, y0 + 88], [x0 + 70, y0 + 90]], '#ec9fb0', { k: 0.22 }) +
    poly([[x0 + 104, y0 + 84], [x0 + 114, y0 + 88], [x0 + 112, y0 + 100], [x0 + 104, y0 + 98]], '#e88fa3') +
    `<path d="M${x0 + 120} ${y0 + 50}H${x0 + 146}M${x0 + 60} ${y0 + 44}L${x0 + 140} ${y0 + 70}" stroke="#3d4256" stroke-width=".8"/>` +
    bar(148, 48, 22, '#9aa0b4') + bar(148, 68, 18, '#9aa0b4'));
  // 1: action potential.
  sl.push(title(84) +
    `<path d="M${x0 + 16} ${y0 + 100}H${x0 + 168}M${x0 + 16} ${y0 + 100}V${y0 + 26}" stroke="#3d4256" stroke-width="1"/>` +
    `<path d="M${x0 + 18} ${y0 + 84}H${x0 + 60}L${x0 + 66} ${y0 + 78}L${x0 + 74} ${y0 + 32}L${x0 + 82} ${y0 + 92}L${x0 + 92} ${y0 + 88}L${x0 + 104} ${y0 + 84}H${x0 + 166}" fill="none" stroke="#3d6fd1" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M${x0 + 18} ${y0 + 70}H${x0 + 166}" stroke="#d9483b" stroke-width=".8" stroke-dasharray="3 3"/>`);
  // 2: ECG.
  sl.push(title(60) +
    `<path d="M${x0 + 10} ${y0 + 66}H${x0 + 40}L${x0 + 44} ${y0 + 60}L${x0 + 48} ${y0 + 66}H${x0 + 56}L${x0 + 60} ${y0 + 72}L${x0 + 64} ${y0 + 28}L${x0 + 68} ${y0 + 80}L${x0 + 72} ${y0 + 66}H${x0 + 86}L${x0 + 94} ${y0 + 56}L${x0 + 102} ${y0 + 66}H${x0 + 122}L${x0 + 126} ${y0 + 60}L${x0 + 130} ${y0 + 66}H${x0 + 138}L${x0 + 142} ${y0 + 72}L${x0 + 146} ${y0 + 28}L${x0 + 150} ${y0 + 80}L${x0 + 154} ${y0 + 66}H${x0 + 170}" fill="none" stroke="#d9483b" stroke-width="1.8" stroke-linejoin="round"/>` +
    bar(10, 92, 70, '#9aa0b4') + bar(10, 100, 50, '#9aa0b4'));
  // 3: a small neural network.
  {
    const L = [[30, [40, 64, 88]], [86, [30, 52, 74, 96]], [142, [52, 76]]];
    let net = '';
    for (let i = 0; i < L.length - 1; i++) {
      for (const ya of L[i][1]) for (const yb of L[i + 1][1]) net += `<path d="M${x0 + L[i][0]} ${y0 + ya}L${x0 + L[i + 1][0]} ${y0 + yb}" stroke="#9aa0b4" stroke-width=".7"/>`;
    }
    for (const [x, ys] of L) for (const y of ys) net += `<circle cx="${x0 + x}" cy="${y0 + y}" r="5" fill="${x === 86 ? '#3a9a8c' : '#3d6fd1'}"/>`;
    sl.push(title(78) + net);
  }
  // 4: break slide (a tea glass and a clock).
  sl.push(bar(60, 30, 60) +
    poly([[x0 + 74, y0 + 56], [x0 + 92, y0 + 56], [x0 + 90, y0 + 92], [x0 + 76, y0 + 92]], '#c4462f', 'opacity=".9"') +
    `<path d="M${x0 + 70} ${y0 + 94}H${x0 + 96}" stroke="#3d4256" stroke-width="2"/>` +
    `<circle cx="${x0 + 124}" cy="${y0 + 74}" r="16" fill="none" stroke="#3d4256" stroke-width="2"/><path d="M${x0 + 124} ${y0 + 74}V${y0 + 64}M${x0 + 124} ${y0 + 74}H${x0 + 132}" stroke="#3d4256" stroke-width="2"/>`);
  return sl.map((x, i) => g(`id="sl${i}"`, x)).join('');
}

function foyer(env) {
  let s = backWall({ x0: 560, x1: 640, y0: 34, y1: 290, color: SC.foyer, seed: 'foyer' });
  // Sliding glass doors, with the outside behind them.
  s += rect(568, 136, 64, 154, 'url(#sky)');
  const ground = env.season === 'winter' ? '#e4ebf1' : env.season === 'autumn' ? '#b89a63' : '#86ad66';
  s += poly([[568, 250], [590, 244], [612, 248], [632, 242], [632, 290], [568, 290]], ground, `opacity="${env.dayLight > 0.4 ? 1 : 0.35}"`);
  s += poly([[606, 252], [612, 218], [618, 252]], '#3f7f4f', `opacity="${env.dayLight > 0.4 ? 1 : 0.35}"`);
  const leaf = (x) =>
    rect(x, 136, 32, 154, '#bfe3f5', 'opacity=".28"') +
    `<path d="M${x} 136h32v154h-32ZM${x + 3} 139v148h26V139Z" fill="#5d6477" fill-rule="evenodd"/>` +
    poly([[x + 6, 284], [x + 18, 150], [x + 22, 150], [x + 10, 284]], '#ffffff', 'opacity=".12"');
  s += at(0, 0, leaf(568), 'gdl') + at(0, 0, leaf(600), 'gdr');
  s += `<path d="M562 130H638V290H632V136H568V290H562Z" fill="#5d6477"/>`;
  // Exit sign.
  s += rect(588, 108, 24, 14, '#2f9d5c') + poly([[596, 112], [599, 111], [601, 115], [604, 118], [602, 119], [599, 116], [596, 119], [594, 118], [597, 114]], '#ffffff');
  s += floor({ x0: 560, x1: 640, colors: ['#cfc8bc', '#c7bfb2', '#d6d0c5'], seed: 'foyerf', plank: [30, 20] });
  return s;
}

function cafeteria() {
  let s = backWall({ x0: 652, x1: 922, y0: 34, y1: 290, color: SC.cafe, seed: 'cafe', baseColor: null });
  // Tiles on the lower wall.
  s += rect(652, 200, 270, 90, SC.tile);
  for (let x = 652; x < 922; x += 14) s += rect(x, 200, 0.8, 90, '#d9d6ce');
  for (let y = 214; y < 290; y += 14) s += rect(652, y, 270, 0.8, '#d9d6ce');
  s += rect(652, 198, 270, 3, '#cfc9bd');
  // Window with the outside view (drawn by scene.outside, moved into place).
  s += rect(668, 80, 136, 114, '#f4efe6');
  return s;
}

function cafeFront(env, out) {
  let s = '';
  s += g('transform="translate(372 -10)"', out);
  s += `<path d="M668 80H804V194H668ZM672 84V190H800V84Z" fill="#f4efe6" fill-rule="evenodd"/>` + rect(734, 84, 4, 106, '#f4efe6');
  s += poly([[664, 194], [808, 194], [810, 199], [662, 199]], '#e5dfd2');
  // Counter: steel top, sneeze guard, food pans, front panel.
  s += poly([[816, 244], [920, 244], [920, 252], [816, 252]], shade(SC.steel, 0.15));
  const pans = [['#f5f1e4', 822], ['#e08a3c', 846], ['#7fbf5a', 870], ['#c8763a', 894]];
  for (const [c, x] of pans) s += rect(x, 242, 20, 4, '#9aa3b1') + rect(x + 1.5, 241, 17, 2.5, c);
  s += rect(818, 212, 100, 24, '#dff2ff', 'opacity=".35"') + rect(818, 210, 100, 2.5, '#9aa3b1') + rect(820, 212, 2, 32, '#9aa3b1') + rect(914, 212, 2, 32, '#9aa3b1');
  s += facets([[816, 252], [920, 252], [920, 322], [816, 322]], '#8fa3b8', { k: 0.06 }) + rect(816, 252, 104, 3, shade(SC.steel, -0.1));
  for (let x = 824; x < 916; x += 22) s += rect(x, 262, 16, 50, shade('#8fa3b8', 0.08));
  // Tray stack and cutlery by the counter.
  s += rect(800, 252, 16, 70, '#6b7180') + rect(800, 252, 16, 2, '#868d9c');
  s += g('id="trr"', rect(800, 246.5, 16, 2.2, '#a8744d')) + rect(800, 248.6, 16, 1.6, '#7d5539') + rect(800, 250.2, 16, 1.8, '#a8744d');
  s += g('id="trs"', rect(800, 244.2, 16, 2.2, '#b5815a'));
  s += rect(803, 236, 10, 8, '#d9d6ce') + rect(805, 231, 1, 6, '#9aa3b1') + rect(808, 230, 1, 7, '#9aa3b1') + rect(811, 232, 1, 5, '#9aa3b1');
  return s;
}

function cafeFurniture() {
  let back = '', front = '';
  // Table.
  back += poly([[700, 250], [766, 250], [768, 258], [698, 258]], shade(SC.table, 0.1));
  back += rect(698, 258, 70, 4, SC.table) + rect(698, 262, 70, 1, shade(SC.table, -0.3));
  back += rect(705, 262, 4, 58, '#6b7180') + rect(757, 262, 4, 58, '#6b7180');
  // Chairs: friend on the left facing right, his on the right facing left.
  const chair = (x, dir) =>
    facets([[x - 12, 290], [x + 12, 290], [x + 13, 296], [x - 12, 296]], SC.chair, { k: 0.1 }) +
    poly([[x - 14 * dir, 250], [x - 9 * dir, 249], [x - 8 * dir, 292], [x - 13 * dir, 292]], shade(SC.chair, -0.1)) +
    rect(x - 10, 296, 2.5, 26, '#555b6b') + rect(x + 8, 296, 2.5, 26, '#555b6b');
  back += chair(682, 1) + chair(784, -1);
  // The friend's tray is always there at lunch; his appears when he puts it down.
  const tray = (x) =>
    `<path d="M${x} 252H${x + 30}L${x + 31} 255H${x - 1}Z" fill="#a8744d"/>` +
    `<path d="M${x + 5} 252H${x + 19}L${x + 17} 249H${x + 7}Z" fill="#f6f3ec"/><path d="M${x + 8} 249H${x + 16}L${x + 14.5} 246.5H${x + 9.5}Z" fill="#d6893f"/>` +
    '';
  const glass = (x) => `<path d="M${x} 252V243H${x + 5}V252Z" fill="#f4f1ea" opacity=".95"/><path d="M${x + 0.6} 251.4V246H${x + 4.4}V251.4Z" fill="#fbfbf6"/>`;
  back += g('id="ftt"', tray(704) + glass(726));
  back += g('id="trt"', tray(734));
  back += g('id="gls"', glass(756));
  front += rect(757, 262, 4, 58, '#6b7180');
  return { back, front };
}

function doorway(x) {
  // What is seen through the opening: the side of the wall and the threshold.
  return rect(x, 132, 12, 158, '#c9c2b4') + rect(x, 132, 12, 4, '#b5ad9e') + rect(x, 290, 12, 46, '#bfb6a6');
}

function divider(x) {
  // An inner wall seen in section, open below the lintel (a doorway).
  return facets([[x, 34], [x + 12, 34], [x + 12, 132], [x, 132]], COL.cut, { k: 0.1 }) +
    rect(x - 3, 132, 18, 4, shade(COL.cut, 0.15)) +
    rect(x - 3, 136, 2, 154, shade(COL.cut, 0.1), 'opacity=".5"') + rect(x + 13, 136, 2, 154, shade(COL.cut, 0.1), 'opacity=".5"');
}

// ---- assembly -----------------------------------------------------------------

export const SCHOOL_STATE = {
  gd: 0, lights: 1, dark: 0, pj: 1, sl0: 1, sl1: 0, sl2: 0, sl3: 0, sl4: 0,
  nbk: 0, wb: 0, bpS: 0, trt: 0, gls: 0, trs: 1, trr: 0, ftt: 0,
  bdx: -40, bdy: 150, bdf: 0, bdp: 0, plx: -60, ssx: 0, sso: 0, hlx: 0, hlo: 0, phg: 0,
};

const op = (sel, k) => ({ sel, prop: 'opacity', keys: [k], css: (v, r) => `${r(v[k])}` });
export const SCHOOL_ELEMENTS = [
  { sel: '#gdl', prop: 'transform', keys: ['gd'], css: (v, r) => `translate(${r(-28 * v.gd)}px,0)` },
  { sel: '#gdr', prop: 'transform', keys: ['gd'], css: (v, r) => `translate(${r(28 * v.gd)}px,0)` },
  op('#dk', 'dark'),
  op('.cl-on,#lgl', 'lights'),
  op('#pjb', 'pj'),
  ...[0, 1, 2, 3, 4].map((i) => op(`#sl${i}`, `sl${i}`)),
  op('#nbk', 'nbk'),
  op('#wbd', 'wb'),
  op('#bpS', 'bpS'),
  op('#trt', 'trt'),
  op('#gls', 'gls'),
  op('#ftt', 'ftt'),
  op('#trs', 'trs'),
  op('#trr', 'trr'),
  { sel: '#bd', prop: 'transform', keys: ['bdx', 'bdy'], css: (v, r) => `translate(${r(v.bdx)}px,${r(v.bdy)}px)` },
  op('#bdf', 'bdf'),
  op('#bdp', 'bdp'),
  { sel: '#pl', prop: 'transform', keys: ['plx'], css: (v, r) => `translate(${r(v.plx)}px,${r(-v.plx * 0.08)}px)` },
  { sel: '#ss', prop: 'transform', keys: ['ssx'], css: (v, r) => `translate(${r(v.ssx)}px,${r(v.ssx * 0.35)}px)` },
  op('#sso', 'sso'),
  { sel: '#hl', prop: 'transform', keys: ['hlx'], css: (v, r) => `translate(${r(v.hlx)}px,0)` },
  op('#hlo', 'hlo'),
];

// Idle loops for the background figures.
export const SCHOOL_CSS = [
  '.write{animation:wr 1.1s ease-in-out infinite alternate}@keyframes wr{from{transform:rotate(-4deg)}to{transform:rotate(5deg)}}',
  '.nod{animation:nd 6s ease-in-out infinite}@keyframes nd{0%,60%,100%{transform:rotate(0)}70%,85%{transform:rotate(-14deg)}}',
  '.nod2{animation:nd2 9s ease-in-out infinite}@keyframes nd2{0%,40%,100%{transform:rotate(0)}50%,70%{transform:rotate(6deg)}}',
  '.eatU{animation:eu 5s ease-in-out infinite}@keyframes eu{0%,55%,100%{transform:rotate(0)}70%,80%{transform:rotate(-38deg)}}',
  '.eatF{animation:ef 5s ease-in-out infinite}@keyframes ef{0%,55%,100%{transform:rotate(0)}70%,80%{transform:rotate(-46deg)}}',
  '.eatH{animation:eh 5s ease-in-out infinite}@keyframes eh{0%,55%,100%{transform:rotate(0)}70%,80%{transform:rotate(-8deg)}}',
  '.serve{animation:sv 3.4s ease-in-out infinite}@keyframes sv{0%,100%{transform:rotate(0)}30%{transform:rotate(-18deg)}60%{transform:rotate(6deg)}}',
].join('\n');

// layers: { sefa, lecturer, who } — the animated rigs and the people present.
export function schoolSVG(env, layers) {
  const out = outside(env);
  const sd = seatsAndDesks();
  const cf = cafeFurniture();
  const dark = '#0a1430';
  const zLight = g('id="lgl"',
    `<ellipse cx="290" cy="160" rx="270" ry="150" fill="url(#warm)" opacity=".35"/><ellipse cx="790" cy="170" rx="150" ry="130" fill="url(#warm)" opacity=".3"/>`);
  const bag = g('id="bpS"',
    facets([[140, 294], [139, 270], [144, 263], [157, 263], [161, 270], [161, 294]], '#e2793e', { k: 0.16 }) +
    rect(143, 278, 15, 11, shade('#e2793e', -0.15)));
  const notebook = g('id="nbk"', poly([[190, 226.5], [207, 226.5], [208, 228.5], [189, 228.5]], '#3d6fd1') + poly([[191, 226.5], [198.5, 224.8], [206, 226.5]], '#f6f1e4'));
  const bottle = g('id="wbd"', rect(208.5, 213, 5.5, 14, '#7cc4e8', 'opacity=".85"') + rect(209, 210, 4.5, 3, '#2f6fb0'));
  const ex = extras(layers.who);
  return [
    `<ellipse cx="480" cy="364" rx="470" ry="11" fill="#000" opacity="${env.theme === 'dark' ? '.55' : '.12'}"/>`,
    shell(env.theme),
    g('clip-path="url(#room)"', [
      amphi(),
      foyer(env),
      cafeteria(),
      floor({ x0: 652, x1: 922, colors: ['#ddd7ca', '#d3ccbd', '#e2ddd2'], seed: 'cafef', plank: [26, 14] }),
      doorway(548),
      doorway(640),
      plant(624, 322),
      ex.staff,
      cafeFront(env, out.svg),
      sd.back,
      bag,
      notebook,
      bottle,
      cf.back,
      layers.lecturer || '',
      ex.people,
      layers.sefa,
      sd.front,
      cf.front,
      divider(548),
      divider(640),
      `<path id="dk" d="M38 34H922V336H38ZM672 84V190H734V84ZM738 84V190H800V84Z" fill="${dark}" fill-rule="evenodd"/>`,
      g('id="hl"', g('id="hlo"', `<path d="M620 36H740L700 120H660Z" fill="url(#hlg)"/>`)),
      zLight,
    ].join('\n')),
  ].join('\n');
}
