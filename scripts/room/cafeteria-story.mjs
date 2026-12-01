// The cafeteria: he comes in a few seconds after leaving the lecture hall at
// 12:15, takes a tray, gets served and eats with a friend; at 13:30 he
// finishes, returns the tray by the door and leaves for the hall.

import { Timeline } from './engine.mjs';
import { Actor, rigState, solvePose, STAND } from './rig.mjs';
import { CP, CAFE_STATE } from './cafeteria.mjs';
import { ambient } from './story.mjs';

const Y0 = CP.lane - 75;
const S = CP.seat;
const rel = (dx, dy) => [S.x + dx, S.y + dy];

function seated(extra = {}) {
  const root = { x: S.x, y: S.y, f: -1 };
  return { ...solvePose(root, { tr: 12, feet: CP.seatFeet, hands: { 2: rel(-31, -34), 1: rel(-38, -32) } }), hd: 14, s: 1, tilt: 0, bob: 0, ...extra };
}
const outside = () => ({ ...STAND, x: CP.door, y: CP.doorIn.y, s: CP.doorIn.s, f: 0, pv: 0, fv: 1, fsx: 1, back: 0, vis: 0, bp: 0 });

// Who else is in the cafeteria.
export function cafePresence(phase) {
  const s = phase.intro ? 'lunch' : phase.state;
  return {
    closed: {},
    quiet: { staff: 1, tea: 1 },
    open: { staff: 1, staff2: 1, diners: 1, tea: 1 },
    lunch: { staff: 1, staff2: 1, diners: 1, tea: 1, friend: 1 },
  }[s];
}

export function cafeState(kind, env) {
  const s = { ...rigState(''), ...CAFE_STATE };
  const open = kind !== 'closed';
  Object.assign(s, {
    lights: open ? 1 : 0,
    dark: open ? env.amb * 0.12 : env.amb,
  });
  if (kind === 'lunch') Object.assign(s, seated({ hsp: 1 }), { trt: 1, gls: 1, trs: 0, vis: 1, pv: 1, fv: 0 });
  else Object.assign(s, outside());
  return s;
}

// Both hands under the tray, forearms level, in front of the waist.
function carry(a, o = {}) {
  const x = o.x ?? a.cur('x'), f = Math.sign(o.f ?? a.cur('f')) || 1, y = o.y ?? a.cur('y');
  return { ...a.armIK(2, x + 17 * f, y - 19, { ...o, tr: 0 }), ...a.armIK(1, x + 14 * f, y - 18, { ...o, tr: 0 }) };
}
const reachTable = (a) => ({
  tr: 30, hd: 16,
  ...a.armIK(2, CP.traySpot[0] + 30, CP.traySpot[1] - 6, { tr: 30 }),
  ...a.armIK(1, CP.traySpot[0] + 27, CP.traySpot[1] - 5, { tr: 30 }),
});

// ---- eating ------------------------------------------------------------------------------

const MEAL = {
  eat(a, R, B) {
    for (let i = 0; i < R.int(2, 4); i++) {
      a.go({ tr: 14, hd: 18, ...a.armIK(2, CP.plate[0] + R.range(-3, 3), 249, { tr: 14 }) }, 0.5);
      a.go({ tr: 8, hd: 4, ...a.armIK(2, CP.mouth[0], CP.mouth[1] + 4, { tr: 8 }) }, 0.6);
      a.wait(0.3).go({ hd: 8 }, 0.5, 'sine').wait(R.range(0.4, 1));
    }
    a.go(B, 0.6);
  },
  drink(a, R, B) {
    a.go({ tr: 12, hd: 10, ...a.armIK(2, ...CP.glass, { tr: 12 }) }, 0.6);
    a.snap({ gls: 0, hgl: 1, hsp: 0 });
    a.go({ tr: 4, hd: -6, ...a.armIK(2, CP.mouth[0] + 1, CP.mouth[1] + 6, { tr: 4 }) }, 0.6);
    a.go({ hd: -14, fa2: a.cur('fa2') - 18 }, 0.5).wait(R.range(0.6, 1.2)).go({ hd: -4, fa2: a.cur('fa2') + 18 }, 0.5);
    a.go({ tr: 12, hd: 10, ...a.armIK(2, ...CP.glass, { tr: 12 }) }, 0.6);
    a.snap({ gls: 1, hgl: 0, hsp: 1 });
    a.go(B, 0.6);
  },
  chat(a, R, B) {
    a.go({ tr: 4, hd: -8 }, 0.6);
    for (let i = 0; i < R.int(2, 4); i++) {
      a.go({ ua2: -50, fa2: -60 }, 0.4).go({ yawn: 0.8 }, 0.15).go({ yawn: 0 }, 0.15).go({ ua2: -36, fa2: -70 }, 0.5);
      a.wait(R.range(0.6, 1.4));
    }
    if (R.chance(0.5)) a.go({ hd: -14, yawn: 1 }, 0.3).wait(0.6).go({ hd: -8, yawn: 0 }, 0.4);
    a.go(B, 0.7);
  },
  window(a, R, B) {
    a.go({ tr: 0, hd: -16 }, 0.9).wait(R.range(2, 4)).go(B, 0.9);
  },
  phone(a, R, B) {
    a.go({ tr: 10, hd: 10, ...a.armIK(2, S.x - 8, S.y + 4, { tr: 10 }) }, 0.6);
    a.snap({ hp: 1, hsp: 0 });
    a.go({ tr: 12, hd: 30, ...a.armIK(2, S.x - 24, S.y - 22, { tr: 12 }) }, 0.6);
    a.wait(R.range(2.5, 4.5));
    a.go({ tr: 10, hd: 10, ...a.armIK(2, S.x - 8, S.y + 4, { tr: 10 }) }, 0.6);
    a.snap({ hp: 0, hsp: 1 });
    a.go(B, 0.6);
  },
};

function lunchLoop(a, R, target, log) {
  const B = seated({ hsp: 1 });
  const start = a.t;
  let last = '';
  while (a.t - start < target) {
    let ev = R.weighted([['eat', 4], ['drink', 1.2], ['chat', 2], ['window', 0.8], ['phone', 0.6]]);
    if (ev === last) ev = ev === 'eat' ? 'chat' : 'eat';
    log.push(`${a.t.toFixed(1)}s ${ev}`);
    MEAL[ev](a, R, B);
    a.wait(R.range(0.5, 2));
    last = ev;
  }
  a.go(B, 0.3);
}

// ---- transitions -----------------------------------------------------------------------------

function introEnter(a, R, delay) {
  a.wait(delay);
  a.go({ door: 1 }, 1.0);
  a.snap({ back: 0, x: CP.door + 14 });
  a.also({ vis: 1 }, 0.5, 'out');
  a.go({ x: CP.door }, 0.5, 'out');
  a.frontSteps(3, { y: Y0, s: 1 });
  a.frontTurn(true);
  a.go({ fal: 32 }, 0.4);
  a.also({ fal: 10 }, 0.9, 'io');
  a.go({ door: 0 }, 0.9);
  a.go({ fal: 3 }, 0.3);
  a.toProfile(1);
  // Tray, then along the counter to be served.
  a.walkTo(CP.trayStand);
  a.go({ tr: 14, hd: 10, ...a.armIK(2, CP.trays[0] - 2, CP.trays[1] + 1, { tr: 14 }) }, 0.6);
  a.snap({ trs: 0, htr: 1 });
  a.go({ tr: 0, hd: 0, ...carry(a) }, 0.5);
  a.walkTo(CP.counter, { keepArms: true });
  a.toFrontal(true);
  a.snap({ htr: 0, ftr: 1 });
  a.go({ fal: -8, far: 8 }, 0.4);
  a.wait(2.8);
  a.toProfile(-1);
  a.snap({ ftr: 0, htr: 1, fal: 3, far: -3 });
  a.go({ ...carry(a) }, 0.3);
  a.walkTo(CP.seatStand, { keepArms: true });
  a.go(reachTable(a), 0.7);
  a.snap({ htr: 0, trt: 1, gls: 1 });
  a.go({ ...STAND }, 0.5);
  const mid = { x: S.x + 8, y: S.y - 16, tr: 22, f: -1 };
  a.go({ ...mid, hd: 6, ...a.legsTo([CP.seatStand - 4, CP.lane], mid) }, 0.55);
  const sp = seated();
  a.go({ x: sp.x, y: sp.y, tr: 16, ...a.legsTo(CP.seatFeet, { x: sp.x, y: sp.y, f: -1 }) }, 0.5);
  a.go(sp, 0.4);
  a.go({ ...a.armIK(2, ...CP.plate), hd: 16 }, 0.4);
  a.snap({ hsp: 1 });
  a.go(seated({ hsp: 1 }), 0.5);
}

function introExit(a, R) {
  MEAL.eat(a, R, seated({ hsp: 1 }));
  a.go({ ...a.armIK(2, ...CP.plate), hd: 14 }, 0.4);
  a.snap({ hsp: 0 });
  a.go({ tr: 26, hd: 6 }, 0.4);
  const mid = { x: S.x + 8, y: S.y - 16, tr: 24, f: -1 };
  a.go({ ...mid, ...a.legsTo([CP.seatStand - 4, CP.lane], mid) }, 0.45);
  a.go({ x: CP.seatStand, y: Y0, ...STAND, tr: 4 }, 0.5);
  a.go(reachTable(a), 0.6);
  a.snap({ trt: 0, gls: 0, htr: 1 });
  a.go({ tr: 0, hd: 0, ...carry(a) }, 0.5);
  // Tray onto the trolley by the door, then out.
  a.walkTo(CP.returnStand, { keepArms: true });
  a.go({ tr: 10, hd: 8, ...a.armIK(2, CP.returnRack[0] + 12, CP.returnRack[1] - 8, { tr: 10 }), ...a.armIK(1, CP.returnRack[0] + 14, CP.returnRack[1] - 7, { tr: 10 }) }, 0.6);
  a.snap({ htr: 0, trr: 1 });
  a.go({ ...STAND }, 0.4);
  a.walkTo(CP.door);
  a.toFrontal(true);
  a.go({ far: -48 }, 0.4);
  a.also({ far: -24 }, 0.9, 'io');
  a.go({ door: 1 }, 0.9);
  a.go({ far: -3 }, 0.3);
  a.frontSteps(3, { y: CP.doorIn.y, s: CP.doorIn.s });
  a.also({ x: CP.door + 16 }, 0.6, 'in');
  a.go({ vis: 0 }, 0.6, 'in');
  const gone = a.t;
  a.wait(0.3);
  a.go({ door: 0 }, 1.0);
  a.wait(0.6);
  return gone;
}

// ---- entry -----------------------------------------------------------------------------------

// o.delay: seconds before he walks in (he is on his way from the hall).
export function buildCafe(phase, env, R, o = {}) {
  const startKind = { enter: 'open', exit: 'lunch' }[phase.intro] || phase.state;
  const log = [];
  let intro = null, introDur = 0, gone = null;
  let loopStart = cafeState(phase.state, env);
  if (phase.intro) {
    intro = new Timeline(cafeState(startKind, env));
    const a = new Actor(intro, 0, '');
    if (phase.intro === 'enter') introEnter(a, R, o.delay ?? 2);
    if (phase.intro === 'exit') gone = introExit(a, R);
    introDur = Math.max(a.t, intro.lastTime()) + 0.3;
    loopStart = intro.stateAt(introDur);
  }
  const loop = new Timeline(loopStart);
  const a = new Actor(loop, 0, '');
  let target = R.range(80, 105);
  if (phase.state === 'lunch') {
    lunchLoop(a, R, target, log);
    target = Math.max(target, a.t);
  }
  let loopDur = Math.max(a.t, loop.lastTime(), target) + 0.5;
  ambient(new Actor(loop), R, env, phase.state === 'lunch' ? 'school' : 'away', loopDur, log);
  loopDur = Math.max(loopDur, loop.lastTime() + 0.5);
  for (const [k, tr] of loop.tracks) {
    if (Math.abs(tr.at(0) - tr.at(loopDur)) > 1e-3) throw new Error(`cafeteria loop for ${phase.state} does not close on ${k}`);
  }
  return { intro, introDur, loop, loopDur, log, gone };
}
