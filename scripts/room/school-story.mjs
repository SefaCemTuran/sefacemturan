// What happens at the faculty: walking in at 09:20, the lecture, lunch in the
// cafeteria at 12:15, back to the hall at 13:30 and leaving at 16:45. As at
// home, a transition plays once and the settled state loops with small
// random events.

import { Timeline } from './engine.mjs';
import { Actor, rigState, solvePose, STAND } from './rig.mjs';
import { SP, SCHOOL_STATE } from './school.mjs';
import { ambient } from './story.mjs';

const Y0 = SP.lane - 75; // standing on the stage, foyer and cafeteria
const Y1 = Y0 - SP.rows[0].h; // row 1
const Y2 = Y0 - SP.rows[1].h; // row 2 (his row)
const NEEDS_LIGHT = 0.18;

// ---- poses ----------------------------------------------------------------------

const DESK = { near: [201, 227.5], far: [193, 228.5] };
function seatedHall(extra = {}) {
  const root = { x: SP.seat.x, y: SP.seat.y, f: 1 };
  return { ...solvePose(root, { tr: 14, feet: SP.seatFeet, hands: { 2: DESK.near, 1: DESK.far } }), hd: 16, s: 1, tilt: 0, bob: 0, ...extra };
}
function seatedLunch(extra = {}) {
  const root = { x: SP.lunchSeat.x, y: SP.lunchSeat.y, f: -1 };
  return { ...solvePose(root, { tr: 12, feet: SP.lunchFeet, hands: { 2: [751, 250], 1: [744, 252] } }), hd: 14, s: 1, tilt: 0, bob: 0, ...extra };
}
function lecturerAt(x, f = -1) {
  return { ...STAND, x, y: Y0, f, s: 1, tilt: 0 };
}
function lecturerLectern() {
  const root = { x: SP.lecturerHome, y: Y0, f: -1 };
  return { ...solvePose(root, { tr: 10, hands: { 2: [332, 245], 1: [326, 246] } }), hd: 14, s: 1, tilt: 0 };
}
const P = (p, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [p + k, v]));

// Who is around in each state (background figures are drawn in a fixed pose).
export function presence(phase) {
  const byIntro = {
    arrive: { girl: 'write', boy: 1, staff: 1 },
    toLunch: { girl: 'phone', boy: 1, friend: 1, staff: 1 },
    backToClass: { girl: 'write', boy: 1, friend: 1, staff: 1 },
    leave: { girl: 'phone', boy: 1, staff: 1 },
  };
  const byState = {
    closed: {},
    waiting: { girl: 'phone', boy: 1, staff: 1 },
    lecture: { girl: 'write', boy: 1, staff: 1 },
    lunch: { girl: 'phone', friend: 1, staff: 1 },
    after: { girl: 'phone', boy: 1, staff: 1 },
  };
  return phase.intro ? byIntro[phase.intro] : byState[phase.state];
}

export function schoolState(kind, env, phase) {
  const s = { ...rigState(''), ...rigState('L'), ...SCHOOL_STATE };
  const open = kind !== 'closed';
  const need = env.amb > NEEDS_LIGHT;
  Object.assign(s, {
    lights: open ? 1 : 0,
    dark: open ? (need ? env.amb * 0.14 : env.amb * 0.6) : env.amb,
    pj: open ? 1 : 0,
    sl0: kind === 'lecture' ? 1 : 0, sl1: 0, sl2: 0, sl3: 0, sl4: open && kind !== 'lecture' ? 1 : 0,
    trs: phase.afternoon || kind === 'lunch' ? 0 : 1,
    trr: phase.afternoon && kind !== 'lunch' ? 1 : 0,
    ftt: kind === 'lunch' || phase.intro === 'toLunch' || phase.intro === 'backToClass' ? 1 : 0,
  });
  // Him.
  if (kind === 'lecture') {
    Object.assign(s, seatedHall({ hn: 1 }), { nbk: 1, wb: 1, bpS: 1, vis: 1, pv: 1, fv: 0 });
  } else if (kind === 'lunch') {
    Object.assign(s, seatedLunch({ hsp: 1 }), { nbk: 1, wb: 1, bpS: 1, trt: 1, gls: 1, vis: 1, pv: 1, fv: 0 });
  } else {
    Object.assign(s, STAND, { x: SP.glass, y: SP.glassIn.y, s: SP.glassIn.s, f: 0, pv: 0, fv: 1, fsx: 1, back: 0, vis: 0, bp: 1 });
  }
  // The lecturer.
  if (kind === 'lecture') Object.assign(s, P('L', lecturerAt(456)), { Lhp: 1 });
  else if (open) Object.assign(s, P('L', lecturerLectern()));
  else s.Lvis = 0;
  return s;
}

// ---- moves ------------------------------------------------------------------------

function seatToStage(a) {
  a.walkTo(212, { y: Y2 });
  a.walkTo(228, { y: Y1, climb: 8 });
  a.walkTo(292, { y: Y1 });
  a.walkTo(308, { y: Y0, climb: 8 });
}
function stageToSeat(a) {
  a.walkTo(292, { y: Y1, climb: 10 });
  a.walkTo(228, { y: Y1 });
  a.walkTo(212, { y: Y2, climb: 10 });
  a.walkTo(SP.seatStand, { y: Y2 });
}
function standFromSeat(a) {
  a.go({ tr: 26, hd: 6, ua2: -30, fa2: -40, ua1: -24, fa1: -40, hn: 0 }, 0.4);
  const mid = { x: SP.seat.x + 8, y: SP.seat.y - 18, tr: 24, f: 1 };
  a.go({ ...mid, ...a.legsTo([SP.seatStand + 4, SP.lane - SP.rows[1].h], mid) }, 0.45);
  a.go({ x: SP.seatStand, y: Y2, ...STAND, tr: 4 }, 0.5);
  a.go({ tr: 0 }, 0.2);
}
function sitInSeat(a, extra = {}) {
  a.turn(1);
  const mid = { x: SP.seat.x + 10, y: SP.seat.y - 16, tr: 22, f: 1 };
  a.go({ ...mid, hd: 6, ...a.legsTo([SP.seatStand + 4, SP.lane - SP.rows[1].h], mid), ua2: -14, fa2: -30, ua1: -10, fa1: -30 }, 0.55);
  const sp = seatedHall(extra);
  a.go({ x: sp.x, y: sp.y, tr: 16, ...a.legsTo(SP.seatFeet, { x: sp.x, y: sp.y, f: 1 }) }, 0.5);
  a.go(sp, 0.45);
}
const bagBend = () => ({ x: SP.seatStand + 2, y: Y2 + 14, tr: 50, f: -1 });
// Both hands under the tray, forearms level, in front of the waist.
function carry(a, o = {}) {
  const x = o.x ?? a.cur('x'), f = Math.sign(o.f ?? a.cur('f')) || 1, y = o.y ?? a.cur('y');
  return { ...a.armIK(2, x + 17 * f, y - 19, { ...o, tr: 0 }), ...a.armIK(1, x + 14 * f, y - 18, { ...o, tr: 0 }) };
}

// ---- desk events in the hall --------------------------------------------------------

const HALL = {
  write(a, R, B) {
    const end = a.t + R.range(6, 11);
    let x = 194;
    const o = { tr: 16 };
    a.go({ tr: 16, hd: 20 }, 0.5);
    while (a.t < end) {
      x = x > 205 ? 194 : x + R.range(1.2, 3);
      a.go(a.armIK(2, x, 227.2 + R.range(-0.6, 0.6), o), R.range(0.18, 0.3), 'sine');
    }
    a.go(B, 0.6);
  },
  listen(a, R, B) {
    a.go({ tr: 8, hd: -8, ...a.armIK(2, 203, 228, { tr: 8 }), ...a.armIK(1, 196, 229, { tr: 8 }) }, 0.8);
    a.wait(R.range(3, 6));
    if (R.chance(0.6)) a.go({ hd: -2 }, 0.3).go({ hd: -9 }, 0.35).go({ hd: -3 }, 0.3).go({ hd: -8 }, 0.35);
    a.wait(R.range(2, 4));
    a.go(B, 0.8);
  },
  chin(a, R, B) {
    const o = { tr: 18 };
    a.go({ tr: 18, hd: -4, ...a.armIK(2, 186, 214, o) }, 0.9);
    a.wait(R.range(4, 7));
    a.go({ hd: 2 }, 1.2, 'sine').go({ hd: -4 }, 1.2, 'sine');
    a.go(B, 0.9);
  },
  sip(a, R, B) {
    a.go({ tr: 12, hd: 6, ...a.armIK(2, ...SP.bottle, { tr: 12 }) }, 0.6);
    a.snap({ wb: 0, hgl: 1, hn: 0 });
    a.go({ tr: 4, hd: -10, ...a.armIK(2, 191, 212, { tr: 4 }) }, 0.6);
    a.go({ hd: -16, fa2: a.cur('fa2') - 20 }, 0.5).wait(R.range(0.6, 1.2)).go({ hd: -8, fa2: a.cur('fa2') + 20 }, 0.5);
    a.go({ tr: 12, hd: 6, ...a.armIK(2, ...SP.bottle, { tr: 12 }) }, 0.6);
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
    const lap = [SP.seat.x + 22, SP.seat.y - 12];
    a.go({ tr: 14, hd: 10, ...a.armIK(2, SP.seat.x + 10, SP.seat.y + 4, { tr: 14 }) }, 0.6);
    a.snap({ hp: 1, hn: 0 });
    a.go({ tr: 20, hd: 34, ...a.armIK(2, ...lap, { tr: 20 }) }, 0.7);
    a.wait(R.range(3, 5));
    a.go({ hd: -6 }, 0.4).wait(0.8).go({ hd: 34 }, 0.4).wait(R.range(1, 2));
    a.go({ tr: 14, hd: 10, ...a.armIK(2, SP.seat.x + 10, SP.seat.y + 4, { tr: 14 }) }, 0.6);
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

function hallLoop(a, R, target, log) {
  const B = seatedHall({ hn: 1 });
  const start = a.t;
  HALL.write(a, R, B);
  let last = 'write', raised = false;
  const weights = [['write', 3], ['listen', 2.4], ['chin', 1.2], ['sip', 1], ['raise', 0.8], ['phone', 0.6], ['stretch', 0.6]];
  while (a.t - start < target) {
    let ev = R.weighted(weights);
    for (let k = 0; k < 6 && (ev === last || (ev === 'raise' && raised)); k++) ev = R.weighted(weights);
    if (ev === last || (ev === 'raise' && raised)) ev = last === 'write' ? 'listen' : 'write';
    if (ev === 'raise') raised = true;
    log.push(`${a.t.toFixed(1)}s ${ev}`);
    HALL[ev](a, R, B, log);
    last = ev;
  }
  a.go(B, 0.3);
}

// ---- the lecturer ---------------------------------------------------------------------

// Lectures from the stage: walks, gestures, turns to the screen and clicks to
// the next slide. Four slide changes per loop bring it back to the first.
function lecturerLoop(L, R, end, raiseAt) {
  const home = lecturerAt(456);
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
      // Turn to the screen, point at something, click to the next slide.
      L.turn(1);
      const px = R.range(SP.screen.x0 + 30, SP.screen.x1 - 30), py = R.range(SP.screen.y0 + 30, SP.screen.y1 - 30);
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
      L.walkTo(R.range(SP.stage[0], SP.stage[1]), { speed: 70 });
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

// ---- lunch events ------------------------------------------------------------------------

const MOUTH = [757, 233];
const LUNCH = {
  eat(a, R, B) {
    for (let i = 0; i < R.int(2, 4); i++) {
      a.go({ tr: 14, hd: 18, ...a.armIK(2, 749 + R.range(-3, 3), 249, { tr: 14 }) }, 0.5);
      a.go({ tr: 8, hd: 4, ...a.armIK(2, MOUTH[0], MOUTH[1] + 4, { tr: 8 }) }, 0.6);
      a.wait(0.3).go({ hd: 8 }, 0.5, 'sine').wait(R.range(0.4, 1));
    }
    a.go(B, 0.6);
  },
  drink(a, R, B) {
    a.go({ tr: 12, hd: 10, ...a.armIK(2, 760, 247, { tr: 12 }) }, 0.6);
    a.snap({ gls: 0, hgl: 1, hsp: 0 });
    a.go({ tr: 4, hd: -6, ...a.armIK(2, MOUTH[0] + 1, MOUTH[1] + 6, { tr: 4 }) }, 0.6);
    a.go({ hd: -14, fa2: a.cur('fa2') - 18 }, 0.5).wait(R.range(0.6, 1.2)).go({ hd: -4, fa2: a.cur('fa2') + 18 }, 0.5);
    a.go({ tr: 12, hd: 10, ...a.armIK(2, 760, 247, { tr: 12 }) }, 0.6);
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
};

function lunchLoop(a, R, target, log) {
  const B = seatedLunch({ hsp: 1 });
  const start = a.t;
  let last = '';
  while (a.t - start < target) {
    let ev = R.weighted([['eat', 4], ['drink', 1.2], ['chat', 2], ['window', 0.8]]);
    if (ev === last) ev = ev === 'eat' ? 'chat' : 'eat';
    log.push(`${a.t.toFixed(1)}s ${ev}`);
    LUNCH[ev](a, R, B);
    a.wait(R.range(0.5, 2));
    last = ev;
  }
  a.go(B, 0.3);
}

// ---- transitions ----------------------------------------------------------------------------

function introArrive(a, L, R) {
  a.wait(1.4);
  a.go({ gd: 1 }, 0.8);
  a.snap({ back: 0, x: SP.glass + 10 });
  a.also({ vis: 1 }, 0.5, 'out');
  a.go({ x: SP.glass }, 0.5, 'out');
  a.also({ gd: 0 }, 0.9, 'io', 1.2);
  a.frontSteps(3, { y: Y0, s: 1 });
  a.toProfile(-1);
  a.walkTo(308);
  stageToSeat(a);
  // Backpack down next to the seat, notebook out.
  const bend = bagBend();
  a.go({ ...bend, hd: 10, ...a.legsTo([SP.seatStand - 2, SP.lane - SP.rows[1].h], bend), ...a.armIK(2, SP.bag[0] + 2, SP.bag[1] - 22, bend) }, 0.7);
  a.snap({ bp: 0, bpS: 1, hbk: 1 });
  a.go({ x: SP.seatStand, y: Y2, ...STAND, ua2: -40, fa2: -50 }, 0.6);
  sitInSeat(a, { hbk: 1 });
  a.go({ tr: 18, ...a.armIK(2, ...SP.notebook, { tr: 18 }) }, 0.5);
  a.snap({ hbk: 0, nbk: 1, hn: 1 });
  a.go({ tr: 12, ...a.armIK(2, ...SP.bottle, { tr: 12 }) }, 0.45);
  a.snap({ wb: 1 });
  a.go(seatedHall({ hn: 1 }), 0.6);
  // Once he is seated the lecturer starts.
  L.t = Math.max(L.t, a.t - 6);
  L.wait(1);
  L.go({ sl4: 0, sl0: 1 }, 0.5);
  L.go({ ...STAND }, 0.5);
  L.walkTo(456, { speed: 80 });
  L.turn(-1);
  L.go({ ...lecturerAt(456), hp: 1 }, 0.4);
}

function introToLunch(a, L, R) {
  // The lecturer wraps up and goes back to the lectern.
  L.go({ ua2: -60, fa2: -50 }, 0.6).wait(1.2).go({ ...STAND }, 0.5);
  L.also({ sl0: 0 }, 0.5).go({ sl4: 1 }, 0.5);
  L.walkTo(SP.lecturerHome, { speed: 80 });
  L.turn(-1);
  L.go({ ...lecturerLectern(), hp: 0 }, 0.6);
  // He finishes his note, stretches and walks to the cafeteria.
  HALL.write(a, R, seatedHall({ hn: 1 }));
  a.go({ ...a.armIK(2, ...SP.notebook), hd: 10 }, 0.4);
  a.snap({ hn: 0 });
  a.go({ tr: -4, hd: -10, ua1: -160, fa1: -20, ua2: -164, fa2: -16 }, 0.8).go({ yawn: 1 }, 0.3).wait(0.7).go({ yawn: 0 }, 0.3);
  a.go(seatedHall(), 0.7);
  standFromSeat(a);
  seatToStage(a);
  a.walkTo(790);
  a.go({ tr: 14, hd: 10, ...a.armIK(2, SP.trays[0] - 2, SP.trays[1] + 1, { tr: 14 }) }, 0.6);
  a.snap({ trs: 0, htr: 1 });
  a.go({ tr: 0, hd: 0, ...carry(a) }, 0.5);
  a.walkTo(SP.counter, { keepArms: true });
  a.toFrontal(true);
  a.snap({ htr: 0, ftr: 1 });
  a.go({ fal: -8, far: 8 }, 0.4);
  a.wait(2.6);
  a.toProfile(-1);
  a.snap({ ftr: 0, htr: 1, fal: 3, far: -3 });
  a.go({ ...carry(a) }, 0.3);
  a.walkTo(SP.lunchStand, { keepArms: true });
  a.go({ tr: 30, hd: 16, ...a.armIK(2, SP.traySpot[0] + 30, SP.traySpot[1] - 6, { tr: 30 }), ...a.armIK(1, SP.traySpot[0] + 27, SP.traySpot[1] - 5, { tr: 30 }) }, 0.7);
  a.snap({ htr: 0, trt: 1, gls: 1 });
  a.go({ ...STAND }, 0.5);
  const mid = { x: SP.lunchSeat.x + 8, y: SP.lunchSeat.y - 16, tr: 22, f: -1 };
  a.go({ ...mid, hd: 6, ...a.legsTo([SP.lunchStand - 4, SP.lane], mid) }, 0.55);
  const sp = seatedLunch();
  a.go({ x: sp.x, y: sp.y, tr: 16, ...a.legsTo(SP.lunchFeet, { x: sp.x, y: sp.y, f: -1 }) }, 0.5);
  a.go(sp, 0.4);
  a.go({ ...a.armIK(2, 750, 251), hd: 16 }, 0.4);
  a.snap({ hsp: 1 });
  a.go(seatedLunch({ hsp: 1 }), 0.5);
}

function introBackToClass(a, L, R) {
  LUNCH.eat(a, R, seatedLunch({ hsp: 1 }));
  a.go({ ...a.armIK(2, 750, 251), hd: 14 }, 0.4);
  a.snap({ hsp: 0 });
  // Up, tray back to the return rack, then to the hall.
  a.go({ tr: 26, hd: 6 }, 0.4);
  const mid = { x: SP.lunchSeat.x + 8, y: SP.lunchSeat.y - 16, tr: 24, f: -1 };
  a.go({ ...mid, ...a.legsTo([SP.lunchStand - 4, SP.lane], mid) }, 0.45);
  a.go({ x: SP.lunchStand, y: Y0, ...STAND, tr: 4 }, 0.5);
  a.go({ tr: 30, hd: 16, ...a.armIK(2, SP.traySpot[0] + 30, SP.traySpot[1] - 6, { tr: 30 }), ...a.armIK(1, SP.traySpot[0] + 27, SP.traySpot[1] - 5, { tr: 30 }) }, 0.6);
  a.snap({ trt: 0, gls: 0, htr: 1 });
  a.go({ tr: 0, hd: 0, ...carry(a) }, 0.5);
  a.turn(1);
  a.go({ ...carry(a, { f: 1 }) }, 0.3);
  a.go({ tr: 10, hd: 8, ...a.armIK(2, SP.trays[0] - 12, SP.trays[1] - 4, { tr: 10 }), ...a.armIK(1, SP.trays[0] - 14, SP.trays[1] - 3, { tr: 10 }) }, 0.6);
  a.snap({ htr: 0, trr: 1 });
  a.go({ ...STAND }, 0.4);
  a.walkTo(308);
  stageToSeat(a);
  sitInSeat(a);
  a.go({ tr: 16, ...a.armIK(2, ...SP.notebook, { tr: 16 }) }, 0.4);
  a.snap({ hn: 1 });
  a.go(seatedHall({ hn: 1 }), 0.4);
  // The lecturer comes back to the stage once he sits down.
  L.t = Math.max(L.t, a.t - 5);
  L.go({ ...STAND }, 0.5);
  L.walkTo(456, { speed: 80 });
  L.turn(-1);
  L.also({ sl4: 0 }, 0.5).go({ sl0: 1 }, 0.5);
  L.go({ ...lecturerAt(456), hp: 1 }, 0.4);
}

function introLeave(a, L, R) {
  L.go({ ua2: -60, fa2: -50 }, 0.6).wait(1.2).go({ ...STAND }, 0.5);
  L.also({ sl0: 0 }, 0.5).go({ sl4: 1 }, 0.5);
  L.walkTo(SP.lecturerHome, { speed: 80 });
  L.turn(-1);
  L.go({ ...lecturerLectern(), hp: 0 }, 0.6);
  // Pack up: notebook and bottle into the bag, bag on, out of the hall.
  a.wait(1.5);
  a.go({ tr: 18, hd: 18, ...a.armIK(2, ...SP.notebook, { tr: 18 }) }, 0.5);
  a.snap({ hn: 0, nbk: 0, hbk: 1 });
  a.go({ tr: 12, ...a.armIK(2, ...SP.bottle, { tr: 12 }) }, 0.5);
  a.snap({ wb: 0 });
  a.go(seatedHall({ hbk: 1 }), 0.5);
  standFromSeat(a);
  a.turn(-1);
  const bend = bagBend();
  a.go({ ...bend, hd: 10, ...a.legsTo([SP.seatStand - 2, SP.lane - SP.rows[1].h], bend), ...a.armIK(2, SP.bag[0] + 2, SP.bag[1] - 22, bend) }, 0.7);
  a.snap({ bpS: 0, hbk: 0 });
  a.go({ x: SP.seatStand, y: Y2, ...STAND, ua2: 40, fa2: -30 }, 0.6);
  a.snap({ bp: 1 });
  a.go({ ua2: -4, fa2: -10 }, 0.4);
  seatToStage(a);
  a.walkTo(SP.glass);
  a.toFrontal(true);
  a.go({ gd: 1 }, 0.8);
  a.frontSteps(3, { y: SP.glassIn.y, s: SP.glassIn.s });
  a.also({ x: SP.glass + 14 }, 0.6, 'in');
  a.go({ vis: 0 }, 0.6, 'in');
  a.wait(0.4);
  a.go({ gd: 0 }, 0.9);
  a.wait(0.8);
}

// ---- entry ---------------------------------------------------------------------------------

export function buildSchool(phase, env, R) {
  const startKind = { arrive: 'waiting', toLunch: 'lecture', backToClass: 'lunch', leave: 'lecture' }[phase.intro] || phase.state;
  const log = [];
  let intro = null, introDur = 0;
  let loopStart = schoolState(phase.state, env, phase);
  if (phase.intro) {
    intro = new Timeline(schoolState(startKind, env, phase));
    const a = new Actor(intro, 0, ''), L = new Actor(intro, 0, 'L');
    ({ arrive: introArrive, toLunch: introToLunch, backToClass: introBackToClass, leave: introLeave })[phase.intro](a, L, R);
    introDur = Math.max(a.t, L.t, intro.lastTime()) + 0.3;
    loopStart = intro.stateAt(introDur);
  }
  const loop = new Timeline(loopStart);
  const a = new Actor(loop, 0, ''), L = new Actor(loop, 0, 'L');
  let target = R.range(80, 105);
  if (phase.state === 'lecture') {
    const raise = {};
    const evs = [];
    hallLoop(a, R, target, Object.assign(evs, raise));
    target = Math.max(target, a.t);
    lecturerLoop(L, R, target, evs.raise);
    log.push(...evs);
  } else if (phase.state === 'lunch') {
    lunchLoop(a, R, target, log);
    lecternLoop(L, R, Math.max(target, a.t));
  } else if (phase.state !== 'closed') {
    lecternLoop(L, R, target);
  }
  let loopDur = Math.max(a.t, L.t, loop.lastTime(), target) + 0.5;
  ambient(new Actor(loop), R, env, 'school', loopDur, log);
  loopDur = Math.max(loopDur, loop.lastTime() + 0.5);
  for (const [k, tr] of loop.tracks) {
    if (Math.abs(tr.at(0) - tr.at(loopDur)) > 1e-3) throw new Error(`school loop for ${phase.state} does not close on ${k}`);
  }
  return { intro, introDur, loop, loopDur, log };
}
