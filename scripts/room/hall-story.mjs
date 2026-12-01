// The lecture hall: he walks in at 09:20, follows the lecture, leaves for
// lunch at 12:15, comes back at 13:30 and leaves at 16:45. The lecturer runs
// the slides; a transition plays once, then the settled state loops.

import { Timeline } from './engine.mjs';
import { Actor, rigState, solvePose, STAND } from './rig.mjs';
import { HP, HALL_STATE } from './hall.mjs';

const Y0 = HP.lane - 75;
const Y1 = Y0 - HP.rows[0].h;
const Y2 = Y0 - HP.rows[1].h;
const S = HP.seat;
const rel = (dx, dy) => [S.x + dx, S.y + dy];

// ---- poses ------------------------------------------------------------------------

function seated(extra = {}) {
  const root = { x: S.x, y: S.y, f: 1 };
  return { ...solvePose(root, { tr: 14, feet: HP.seatFeet, hands: { 2: rel(37, -28.5), 1: rel(29, -27.5) } }), hd: 16, s: 1, tilt: 0, bob: 0, ...extra };
}
const lecturerAt = (x, f = -1) => ({ ...STAND, x, y: Y0, f, s: 1, tilt: 0 });
function lecturerLectern() {
  const l0 = HP.lectern[0];
  const root = { x: HP.lecturerHome, y: Y0, f: -1 };
  return { ...solvePose(root, { tr: 10, hands: { 2: [l0 + 16, 245], 1: [l0 + 10, 246] } }), hd: 14, s: 1, tilt: 0 };
}
const P = (p, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [p + k, v]));
const STAGE_X = (HP.stage[0] + HP.stage[1]) / 2;

// Classmates in the hall (posed figures) for each state or transition.
export function hallPresence(phase) {
  const s = phase.intro ? { arrive: 'lecture', toLunch: 'lecture', back: 'lecture', leave: 'after' }[phase.intro] : phase.state;
  return {
    closed: {},
    waiting: { girl: 'phone', boy: 'phone', girl2: 'write', boy2: 1 },
    lecture: { girl: 'write', boy: 1, girl2: 'write', boy2: 1 },
    break: { girl: 'phone', girl2: 'phone' },
    after: { girl: 'phone', boy: 1, girl2: 'phone' },
  }[s];
}

export function hallState(kind, env) {
  const s = { ...rigState(''), ...rigState('L'), ...HALL_STATE };
  const open = kind !== 'closed';
  Object.assign(s, {
    lights: open ? 1 : 0,
    dark: open ? env.amb * 0.12 : Math.max(0.55, env.amb),
    pj: open ? 1 : 0,
    sl0: kind === 'lecture' ? 1 : 0, sl4: open && kind !== 'lecture' ? 1 : 0,
  });
  if (kind === 'lecture') Object.assign(s, seated({ hn: 1 }), { nbk: 1, wb: 1, bpS: 1, vis: 1, pv: 1, fv: 0 });
  else if (kind === 'break') Object.assign(s, outside(), { nbk: 1, wb: 1, bpS: 1, bp: 0 });
  else Object.assign(s, outside());
  if (kind === 'lecture') Object.assign(s, P('L', lecturerAt(STAGE_X)), { Lhp: 1 });
  else if (open) Object.assign(s, P('L', lecturerLectern()));
  else s.Lvis = 0;
  return s;
}
// Waiting just outside the door, out of sight.
const outside = () => ({ ...STAND, x: HP.door, y: HP.doorIn.y, s: HP.doorIn.s, f: 0, pv: 0, fv: 1, fsx: 1, back: 0, vis: 0, bp: 1 });

// ---- moves ----------------------------------------------------------------------------

function stageToSeat(a) {
  a.walkTo(460, { y: Y1, climb: 10 });
  a.walkTo(396, { y: Y1 });
  a.walkTo(374, { y: Y2, climb: 10 });
}
function seatToStage(a) {
  a.walkTo(376, { y: Y2 });
  a.walkTo(394, { y: Y1, climb: 8 });
  a.walkTo(462, { y: Y1 });
  a.walkTo(480, { y: Y0, climb: 8 });
}
function standUp(a) {
  a.go({ tr: 26, hd: 6, ua2: -30, fa2: -40, ua1: -24, fa1: -40, hn: 0 }, 0.4);
  const mid = { x: S.x + 8, y: S.y - 18, tr: 24, f: 1 };
  a.go({ ...mid, ...a.legsTo([HP.seatStand + 4, HP.lane - HP.rows[1].h], mid) }, 0.45);
  a.go({ x: HP.seatStand, y: Y2, ...STAND, tr: 4 }, 0.5);
  a.go({ tr: 0 }, 0.2);
}
function sitDown(a, extra = {}) {
  a.turn(1);
  const mid = { x: S.x + 10, y: S.y - 16, tr: 22, f: 1 };
  a.go({ ...mid, hd: 6, ...a.legsTo([HP.seatStand + 4, HP.lane - HP.rows[1].h], mid), ua2: -14, fa2: -30, ua1: -10, fa1: -30 }, 0.55);
  const sp = seated(extra);
  a.go({ x: sp.x, y: sp.y, tr: 16, ...a.legsTo(HP.seatFeet, { x: sp.x, y: sp.y, f: 1 }) }, 0.5);
  a.go(sp, 0.45);
}
// Bend down to the bag spot while facing left from just right of it.
function bendToBag(a) {
  const bend = { x: HP.bag[0] + 14, y: Y2 + 14, tr: 50, f: -1 };
  a.go({ ...bend, hd: 10, ...a.legsTo([HP.bag[0] + 10, HP.lane - HP.rows[1].h], bend), ...a.armIK(2, HP.bag[0] + 2, HP.bag[1] - 24, bend) }, 0.7);
}
function walkInThroughDoor(a, delay) {
  a.wait(delay);
  a.go({ door: 1 }, 1.0);
  a.snap({ back: 0, x: HP.door + 14 });
  a.also({ vis: 1 }, 0.5, 'out');
  a.go({ x: HP.door }, 0.5, 'out');
  a.frontSteps(3, { y: Y0, s: 1 });
  a.frontTurn(true);
  a.go({ fal: 32 }, 0.4);
  a.also({ fal: 10 }, 0.9, 'io');
  a.go({ door: 0 }, 0.9);
  a.go({ fal: 3 }, 0.3);
  a.toProfile(-1);
}
function walkOutThroughDoor(a) {
  a.walkTo(HP.door);
  a.toFrontal(true);
  a.go({ far: -48 }, 0.4);
  a.also({ far: -24 }, 0.9, 'io');
  a.go({ door: 1 }, 0.9);
  a.go({ far: -3 }, 0.3);
  a.frontSteps(3, { y: HP.doorIn.y, s: HP.doorIn.s });
  a.also({ x: HP.door + 16 }, 0.6, 'in');
  a.go({ vis: 0 }, 0.6, 'in');
  const gone = a.t;
  a.wait(0.3);
  a.go({ door: 0 }, 1.0);
  a.wait(0.6);
  return gone;
}

// ---- events at the desk ------------------------------------------------------------------

const DESK = {
  write(a, R, B) {
    const end = a.t + R.range(6, 11);
    let x = 30;
    const o = { tr: 16 };
    a.go({ tr: 16, hd: 20 }, 0.5);
    while (a.t < end) {
      x = x > 41 ? 30 : x + R.range(1.2, 3);
      a.go(a.armIK(2, ...rel(x, -28.8 + R.range(-0.6, 0.6)), o), R.range(0.18, 0.3), 'sine');
    }
    a.go(B, 0.6);
  },
  listen(a, R, B) {
    a.go({ tr: 8, hd: -8, ...a.armIK(2, ...rel(39, -28), { tr: 8 }), ...a.armIK(1, ...rel(32, -27), { tr: 8 }) }, 0.8);
    a.wait(R.range(3, 6));
    if (R.chance(0.6)) a.go({ hd: -2 }, 0.3).go({ hd: -9 }, 0.35).go({ hd: -3 }, 0.3).go({ hd: -8 }, 0.35);
    a.wait(R.range(2, 4));
    a.go(B, 0.8);
  },
  chin(a, R, B) {
    const o = { tr: 18 };
    a.go({ tr: 18, hd: -4, ...a.armIK(2, ...rel(22, -42), o) }, 0.9);
    a.wait(R.range(4, 7));
    a.go({ hd: 2 }, 1.2, 'sine').go({ hd: -4 }, 1.2, 'sine');
    a.go(B, 0.9);
  },
  sip(a, R, B) {
    a.go({ tr: 12, hd: 6, ...a.armIK(2, ...HP.bottle, { tr: 12 }) }, 0.6);
    a.snap({ wb: 0, hgl: 1, hn: 0 });
    a.go({ tr: 4, hd: -10, ...a.armIK(2, ...rel(27, -44), { tr: 4 }) }, 0.6);
    a.go({ hd: -16, fa2: a.cur('fa2') - 20 }, 0.5).wait(R.range(0.6, 1.2)).go({ hd: -8, fa2: a.cur('fa2') + 20 }, 0.5);
    a.go({ tr: 12, hd: 6, ...a.armIK(2, ...HP.bottle, { tr: 12 }) }, 0.6);
    a.snap({ wb: 1, hgl: 0, hn: 1 });
    a.go(B, 0.6);
  },
  raise(a, R, B, log) {
    a.go({ tr: 10, hd: -6, ua2: -168, fa2: -14 }, 0.7);
    log.raise = a.t;
    a.wait(3.2);
    a.go({ hd: -10 }, 0.3).go({ hd: -2 }, 0.3).go({ hd: -8 }, 0.3);
    a.go(B, 0.9);
  },
  phone(a, R, B) {
    a.go({ tr: 14, hd: 10, ...a.armIK(2, ...rel(10, 4), { tr: 14 }) }, 0.6);
    a.snap({ hp: 1, hn: 0 });
    a.go({ tr: 20, hd: 34, ...a.armIK(2, ...rel(22, -12), { tr: 20 }) }, 0.7);
    a.wait(R.range(3, 5));
    a.go({ hd: -6 }, 0.4).wait(0.8).go({ hd: 34 }, 0.4).wait(R.range(1, 2));
    a.go({ tr: 14, hd: 10, ...a.armIK(2, ...rel(10, 4), { tr: 14 }) }, 0.6);
    a.snap({ hp: 0, hn: 1 });
    a.go(B, 0.7);
  },
  stretch(a, R, B) {
    a.go({ tr: -4, hd: -10, ua1: -160, fa1: -20, ua2: -164, fa2: -16, hn: 0 }, 0.9);
    a.go({ yawn: 1 }, 0.3).wait(R.range(0.8, 1.3)).go({ yawn: 0 }, 0.3);
    a.go({ ...B, hn: 0 }, 1.0);
    a.snap({ hn: 1 });
  },
};

function lectureLoop(a, R, target, log) {
  const B = seated({ hn: 1 });
  const start = a.t;
  DESK.write(a, R, B);
  let last = 'write', raised = false;
  const weights = [['write', 3], ['listen', 2.4], ['chin', 1.2], ['sip', 1], ['raise', 0.8], ['phone', 0.6], ['stretch', 0.6]];
  while (a.t - start < target) {
    let ev = R.weighted(weights);
    for (let k = 0; k < 6 && (ev === last || (ev === 'raise' && raised)); k++) ev = R.weighted(weights);
    if (ev === last || (ev === 'raise' && raised)) ev = last === 'write' ? 'listen' : 'write';
    if (ev === 'raise') raised = true;
    log.push(`${a.t.toFixed(1)}s ${ev}`);
    DESK[ev](a, R, B, log);
    last = ev;
  }
  a.go(B, 0.3);
}

// ---- the lecturer ----------------------------------------------------------------------

function lecturerLoop(L, R, end, raiseAt) {
  const home = lecturerAt(STAGE_X);
  const sc = HP.screen;
  let slide = 0, clicks = 0;
  const click = () => {
    const next = (slide + 1) % 4;
    L.snap({ [`sl${next}`]: 0 });
    L.also({ [`sl${slide}`]: 0 }, 0.35, 'io').go({ [`sl${next}`]: 1 }, 0.35, 'io');
    slide = next;
    clicks++;
  };
  const gap = (end - 8) / 4;
  let nextClick = gap * 0.8;
  let answered = raiseAt === undefined;
  while (L.t < end - 6 || clicks < 4) {
    if (!answered && L.t > raiseAt - 3) {
      L.wait(Math.max(0, raiseAt - L.t + 0.3));
      L.turn(-1);
      L.go({ hd: -8, ua2: -70, fa2: -30 }, 0.6).wait(1.6).go({ hd: 0, ua2: -40, fa2: -50 }, 0.5).wait(1.2);
      L.go({ ...STAND }, 0.6);
      answered = true;
      continue;
    }
    if (clicks < 4 && L.t >= nextClick) {
      L.turn(1);
      const px = R.range(sc.x + 40, sc.x1 - 40), py = R.range(sc.y + 40, sc.y1 - 40);
      L.go({ tr: -4, hd: -12, ...L.armIK(2, px, py, { tr: -4 }) }, 0.7);
      L.wait(R.range(1.2, 2.2));
      L.go({ ...STAND, ua2: -20, fa2: -50, hd: -4 }, 0.5);
      click();
      L.wait(0.5);
      L.turn(-1);
      L.go({ ...STAND }, 0.4);
      nextClick = L.t + gap * R.range(0.8, 1.1);
      continue;
    }
    const ev = R.weighted([['walk', 2], ['gesture', 2], ['still', 1]]);
    if (ev === 'walk') {
      L.walkTo(R.range(HP.stage[0], HP.stage[1]), { speed: 70 });
      L.turn(-1);
      L.wait(R.range(1, 2.5));
    } else if (ev === 'gesture') {
      L.go({ ua2: -60, fa2: -50, hd: -3, tr: 4 }, 0.6).wait(R.range(0.8, 1.5));
      L.go({ ua2: -30, fa2: -70, ua1: -20, fa1: -40 }, 0.6).wait(R.range(0.6, 1.2));
      L.go({ ...STAND }, 0.6).wait(R.range(1, 2));
    } else {
      L.go({ hd: R.range(-6, 6) }, 0.6).wait(R.range(2, 4)).go({ hd: 0 }, 0.6);
    }
  }
  if (Math.abs(L.cur('x') - home.x) > 3) L.walkTo(home.x, { speed: 70 });
  L.turn(-1);
  L.go(home, 0.5);
}

function lecternLoop(L, R, end) {
  const B = lecturerLectern();
  while (L.t < end - 3) {
    if (R.chance(0.25)) {
      L.go({ hd: 2, tr: 4 }, 0.8).wait(R.range(2, 4)).go(B, 0.8);
      continue;
    }
    const until = L.t + R.range(3, 6);
    while (L.t < until) L.go({ fa2: B.fa2 + R.range(-6, 3), fa1: B.fa1 + R.range(-5, 3) }, R.range(0.15, 0.25), 'sine');
    L.go(B, 0.4).wait(R.range(1, 3));
  }
  L.go(B, 0.4);
}
function lecturerToStage(L) {
  L.go({ ...STAND }, 0.5);
  L.walkTo(STAGE_X, { speed: 80 });
  L.turn(-1);
  L.also({ sl4: 0 }, 0.5).go({ sl0: 1 }, 0.5);
  L.go({ ...lecturerAt(STAGE_X), hp: 1 }, 0.4);
}
function lecturerToLectern(L) {
  L.go({ ua2: -60, fa2: -50 }, 0.6).wait(1.2).go({ ...STAND }, 0.5);
  L.also({ sl0: 0, sl1: 0, sl2: 0, sl3: 0 }, 0.5).go({ sl4: 1 }, 0.5);
  L.walkTo(HP.lecturerHome, { speed: 80 });
  L.turn(-1);
  L.go({ ...lecturerLectern(), hp: 0 }, 0.6);
}

// ---- transitions ----------------------------------------------------------------------------

// 09:20 (and 13:30 after lunch): in through the door, up to his row, seated.
function introArrive(a, L, R, o) {
  const first = !o.back;
  walkInThroughDoor(a, o.delay || 1.4);
  a.walkTo(480);
  stageToSeat(a);
  a.walkTo(HP.bag[0] + 14, { y: Y2 });
  if (first) {
    bendToBag(a);
    a.snap({ bp: 0, bpS: 1, hbk: 1 });
    a.go({ x: HP.bag[0] + 14, y: Y2, ...STAND, ua2: -40, fa2: -50 }, 0.6);
  }
  a.walkTo(HP.seatStand, { y: Y2 });
  sitDown(a, first ? { hbk: 1 } : {});
  if (first) {
    a.go({ tr: 18, ...a.armIK(2, ...HP.notebook, { tr: 18 }) }, 0.5);
    a.snap({ hbk: 0, nbk: 1 });
    a.go({ tr: 12, ...a.armIK(2, ...HP.bottle, { tr: 12 }) }, 0.45);
    a.snap({ wb: 1 });
  }
  a.go({ tr: 16, ...a.armIK(2, ...HP.notebook, { tr: 16 }) }, 0.4);
  a.snap({ hn: 1 });
  a.go(seated({ hn: 1 }), 0.5);
  L.t = Math.max(L.t, a.t - 6);
  lecturerToStage(L);
}

// 12:15: the lecture breaks; he leaves his things and walks out for lunch.
function introToLunch(a, L, R) {
  lecturerToLectern(L);
  a.wait(1.2);
  a.go({ ...a.armIK(2, ...HP.notebook), hd: 10 }, 0.4);
  a.snap({ hn: 0 });
  a.go({ tr: -4, hd: -10, ua1: -160, fa1: -20, ua2: -164, fa2: -16 }, 0.8).go({ yawn: 1 }, 0.3).wait(0.7).go({ yawn: 0 }, 0.3);
  a.go(seated(), 0.7);
  standUp(a);
  seatToStage(a);
  return walkOutThroughDoor(a);
}

// 16:45: packs up and leaves.
function introLeave(a, L, R) {
  lecturerToLectern(L);
  a.wait(1.5);
  a.go({ tr: 18, hd: 18, ...a.armIK(2, ...HP.notebook, { tr: 18 }) }, 0.5);
  a.snap({ hn: 0, nbk: 0, hbk: 1 });
  a.go({ tr: 12, ...a.armIK(2, ...HP.bottle, { tr: 12 }) }, 0.5);
  a.snap({ wb: 0 });
  a.go(seated({ hbk: 1 }), 0.5);
  standUp(a);
  a.walkTo(HP.bag[0] + 14, { y: Y2 });
  a.turn(-1);
  bendToBag(a);
  a.snap({ bpS: 0, hbk: 0 });
  a.go({ x: HP.bag[0] + 14, y: Y2, ...STAND, ua2: 40, fa2: -30 }, 0.6);
  a.snap({ bp: 1 });
  a.go({ ua2: -4, fa2: -10 }, 0.4);
  seatToStage(a);
  return walkOutThroughDoor(a);
}

// ---- entry ------------------------------------------------------------------------------------

// o.delay: seconds before he walks in (used to follow him from the cafeteria).
export function buildHall(phase, env, R, o = {}) {
  const startKind = { arrive: 'waiting', toLunch: 'lecture', back: 'break', leave: 'lecture' }[phase.intro] || phase.state;
  const log = [];
  let intro = null, introDur = 0, gone = null;
  let loopStart = hallState(phase.state, env);
  if (phase.intro) {
    intro = new Timeline(hallState(startKind, env));
    const a = new Actor(intro, 0, ''), L = new Actor(intro, 0, 'L');
    if (phase.intro === 'arrive') introArrive(a, L, R, {});
    if (phase.intro === 'back') introArrive(a, L, R, { back: true, delay: o.delay });
    if (phase.intro === 'toLunch') gone = introToLunch(a, L, R);
    if (phase.intro === 'leave') gone = introLeave(a, L, R);
    introDur = Math.max(a.t, L.t, intro.lastTime()) + 0.3;
    loopStart = intro.stateAt(introDur);
  }
  const loop = new Timeline(loopStart);
  const a = new Actor(loop, 0, ''), L = new Actor(loop, 0, 'L');
  let target = R.range(80, 105);
  if (phase.state === 'lecture') {
    const evs = [];
    lectureLoop(a, R, target, evs);
    target = Math.max(target, a.t);
    lecturerLoop(L, R, target, evs.raise);
    log.push(...evs);
  } else if (phase.state !== 'closed') {
    lecternLoop(L, R, target);
  }
  const loopDur = Math.max(a.t, L.t, loop.lastTime(), target) + 0.5;
  for (const [k, tr] of loop.tracks) {
    if (Math.abs(tr.at(0) - tr.at(loopDur)) > 1e-3) throw new Error(`hall loop for ${phase.state} does not close on ${k}`);
  }
  return { intro, introDur, loop, loopDur, log, gone };
}
