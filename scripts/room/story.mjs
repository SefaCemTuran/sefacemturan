// What happens in the room: one transition (when the render falls inside a
// transition window) followed by an endless loop of the settled state with
// randomly chosen small events.

import { Timeline } from './engine.mjs';
import { Actor, RIG_STATE, STAND, STAND_Y } from './rig.mjs';
import { P, SCENE_STATE } from './scene.mjs';

const Y0 = P.lane - STAND_Y; // hip height while standing on the walking lane

// ---- poses that need IK ---------------------------------------------------------

function seatedPose(extra = {}) {
  const base = { ...RIG_STATE, x: P.deskSeat.x, y: P.deskSeat.y, f: -1, tr: 12, s: 1, tilt: 0 };
  const a = new Actor(new Timeline(base));
  return {
    x: P.deskSeat.x, y: P.deskSeat.y, f: -1, s: 1, tilt: 0, bob: 0, tr: 12, hd: 10,
    ...a.armIK(2, ...P.keyboard[1]),
    ...a.armIK(1, ...P.keyboard[0]),
    ...a.legsTo(P.deskFeet),
    ...extra,
  };
}

const LYING = {
  x: P.bedLie.x, y: P.bedLie.y, f: 1, s: 1, tilt: -90, bob: 0, tr: 0, hd: 6,
  ua1: 2, fa1: -6, ua2: 0, fa2: -8, th1: 0, sh1: 0, th2: 0, sh2: 0,
};

// ---- settled states -----------------------------------------------------------

export const NEEDS_LIGHT = 0.18;

function lightLevels(env) {
  const need = env.amb > NEEDS_LIGHT;
  return { need, lit: need ? env.amb * 0.14 : env.amb };
}

export function baseState(kind, env) {
  const L = lightLevels(env);
  const s = { ...RIG_STATE, ...SCENE_STATE, beam: 1 };
  const off = { ceil: 0, sw: 0, lamp: 0, dark: env.amb };
  if (kind === 'study') {
    Object.assign(s, seatedPose(), {
      pv: 1, fv: 0, vis: 1, bp: 0, lid: 1, scr: 1, chx: 0, bko: 0, zz: 0, phn: 0, bpf: 1, eye: 1,
      ceil: L.need ? 1 : 0, sw: L.need ? 1 : 0, lamp: L.need ? 1 : 0, dark: L.lit,
    });
  } else if (kind === 'sleep') {
    Object.assign(s, LYING, off, {
      pv: 1, fv: 0, vis: 1, bp: 0, lid: 0, scr: 0, chx: 10, bko: 1, zz: 1, phn: 1, bpf: 1, eye: 0,
    });
  } else {
    Object.assign(s, STAND, off, {
      x: P.door, y: P.doorIn.y, s: P.doorIn.s, f: 0, pv: 0, fv: 1, fsx: 1, back: 1, vis: 0, bp: 1,
      lid: 0, scr: 0, chx: 10, bko: 0, zz: 0, phn: 0, bpf: 0, eye: 1,
    });
  }
  return s;
}

// ---- shared moves -------------------------------------------------------------

function standFromDesk(a) {
  const seat = P.deskSeat;
  a.go({ tr: 28, hd: 4, ua2: -20, fa2: -40, ua1: -16, fa1: -40 }, 0.4);
  a.also({ chx: 10 }, 0.9, 'io', 0.15);
  const mid = { x: seat.x + 8, y: seat.y - 18, tr: 26 };
  a.go({ ...mid, ...a.legsTo([P.deskStand - 8, P.lane], { ...mid, f: -1 }) }, 0.45);
  a.go({ x: P.deskStand, y: Y0, ...STAND, tr: 4 }, 0.5);
  a.go({ tr: 0 }, 0.2);
}

function sitAtDesk(a, extra = {}) {
  const seat = P.deskSeat;
  a.walkTo(P.deskStand);
  a.turn(-1);
  const mid = { x: seat.x + 8, y: seat.y - 16, tr: 24 };
  a.go({ ...mid, hd: 6, ...a.legsTo([P.deskStand - 6, P.lane], { ...mid, f: -1 }), ua2: -14, fa2: -30, ua1: -10, fa1: -30 }, 0.55);
  a.also({ chx: 0 }, 0.7, 'io');
  const sp = seatedPose(extra);
  a.go({ x: sp.x, y: sp.y, tr: 16, ...a.legsTo(P.deskFeet, { x: sp.x, y: sp.y, f: -1 }) }, 0.5);
  a.go(sp, 0.45);
}

function typeFor(a, R, d, B) {
  const end = a.t + d;
  while (a.t < end - 0.5) {
    if (R.chance(0.1)) {
      a.go({ fa1: B.fa1, fa2: B.fa2, hd: B.hd + R.range(-5, 4), tr: B.tr + R.range(-2, 2) }, R.range(0.7, 1.4), 'sine');
      continue;
    }
    a.go({ fa2: B.fa2 + R.range(-7, 3), fa1: B.fa1 + R.range(-6, 3) }, R.range(0.13, 0.22), 'sine');
  }
  a.go({ fa1: B.fa1, fa2: B.fa2, hd: B.hd, tr: B.tr }, Math.max(0.2, end - a.t), 'sine');
}

const pocket = (a) => [a.cur('x') + 9 * a.cur('f'), a.cur('y') + 6];

// ---- events at the desk --------------------------------------------------------

const DESK = {
  type(a, R, B) {
    typeFor(a, R, R.range(9, 16), B);
  },
  read(a, R, B) {
    const o = { tr: 20 };
    a.go({ tr: 20, hd: 26, ...a.armIK(2, 174, 249.5, o), ...a.armIK(1, 158, 250.5, o) }, 0.8);
    const n = R.int(2, 3);
    for (let i = 0; i < n; i++) {
      a.wait(R.range(2.4, 3.6));
      a.go({ hd: 24 + R.range(-3, 3) }, 0.4, 'sine');
      // Turn a page: the hand sweeps right to left with it.
      a.go(a.armIK(2, 178, 249, o), 0.25);
      a.also({ pg: 1 }, 0.6, 'io');
      a.go(a.armIK(2, 161, 248.5, o), 0.6);
      a.snap({ pg: 0 });
      a.go(a.armIK(2, 174, 249.5, o), 0.4);
    }
    a.wait(R.range(1.5, 2.5));
    a.go(B, 0.8);
  },
  write(a, R, B) {
    const o = { tr: 22 };
    a.go({ tr: 22, hd: 28, ...a.armIK(2, 160, 249, o), ...a.armIK(1, 152, 250.5, o) }, 0.8);
    a.snap({ hn: 1 });
    const end = a.t + R.range(6, 10);
    let x = 156;
    while (a.t < end) {
      x = x > 174 ? 156 : x + R.range(1.5, 3.5);
      a.go(a.armIK(2, x, 249 + R.range(-0.8, 0.8), o), R.range(0.18, 0.3), 'sine');
      if (R.chance(0.08)) a.go({ hd: 24 }, 0.6).go({ hd: 28 }, 0.5);
    }
    a.snap({ hn: 0 });
    a.go(B, 0.8);
  },
  sip(a, R, B) {
    const o = { tr: 8 };
    a.go({ tr: 8, hd: 4, ...a.armIK(2, 191, 242, o) }, 0.7);
    a.snap({ mugd: 0, hm: 1 });
    a.go({ tr: 2, hd: -6, ...a.armIK(2, 188, 226, { tr: 2 }) }, 0.7);
    a.go({ hd: -14, fa2: a.cur('fa2') - 22 }, 0.5);
    a.wait(R.range(0.8, 1.4));
    a.go({ hd: -4, fa2: a.cur('fa2') + 22 }, 0.5);
    a.wait(R.range(0.4, 1.2));
    a.go({ tr: 8, hd: 4, ...a.armIK(2, 191, 242, o) }, 0.7);
    a.snap({ mugd: 1, hm: 0 });
    a.go(B, 0.7);
  },
  stretch(a, R, B) {
    a.go({ tr: -8, hd: -12, ua1: -168, fa1: -12, ua2: -172, fa2: -8 }, 1.0);
    a.go({ yawn: 1 }, 0.3);
    a.wait(R.range(1.0, 1.6));
    a.go({ yawn: 0, tr: -4, ua1: -160, ua2: -164 }, 0.4);
    a.go(B, 1.0);
  },
  think(a, R, B) {
    const o = { tr: -2 };
    a.go({ tr: -2, hd: -6, ...a.armIK(2, 191, 222, o), ua1: 10, fa1: -70 }, 1.0);
    a.wait(R.range(2, 3.5));
    a.go({ hd: -10 }, 0.8, 'sine').go({ hd: -4 }, 0.8, 'sine');
    a.go(B, 0.9);
  },
  phone(a, R, B) {
    a.go({ tr: 8, ...a.armIK(2, ...pocket(a), { tr: 8 }) }, 0.6);
    a.snap({ hp: 1 });
    const o = { tr: 10 };
    a.go({ tr: 10, hd: 26, ...a.armIK(2, 175, 241, o), ua1: 6, fa1: -60 }, 0.8);
    const end = a.t + R.range(4, 7);
    while (a.t < end) {
      a.go({ fa2: a.cur('fa2') + R.range(-3, 3), hd: 26 + R.range(-2, 2) }, R.range(0.5, 1.1), 'sine');
    }
    a.go({ tr: 8, ...a.armIK(2, ...pocket(a), { tr: 8 }) }, 0.7);
    a.snap({ hp: 0 });
    a.go(B, 0.8);
  },
  scratch(a, R, B) {
    const o = { tr: 4 };
    a.go({ tr: 4, hd: 2, ...a.armIK(2, 207, 207, o) }, 0.7);
    for (let i = 0; i < 6; i++) a.go(a.armIK(2, 207 + (i % 2 ? 2.5 : -1), 207 + (i % 2 ? 1.5 : -1), o), 0.18, 'sine');
    if (R.chance(0.5)) a.go({ yawn: 1, hd: -6 }, 0.4).wait(0.8).go({ yawn: 0, hd: 2 }, 0.4);
    a.go(B, 0.7);
  },
  window(a, R, B) {
    standFromDesk(a);
    a.walkTo(P.window + R.range(-10, 10));
    a.toFrontal(true);
    a.wait(R.range(1.2, 2));
    a.go({ fal: 160, far: -160 }, 0.9);
    a.wait(R.range(0.8, 1.4));
    a.go({ fal: 3, far: -3 }, 0.8);
    a.wait(R.range(1, 2.5));
    a.toProfile(-1);
    sitAtDesk(a);
    a.go(B, 0.3);
  },
};

function studyLoop(a, R, B, target, log) {
  const weights = [
    ['type', 1.6], ['read', 2.4], ['write', 2.2], ['sip', 1.4], ['stretch', 1], ['think', 1],
    ['phone', 1], ['scratch', 0.7], ['window', 1],
  ];
  const start = a.t;
  let last = 'type';
  typeFor(a, R, R.range(5, 8), B);
  let walked = false;
  while (a.t - start < target) {
    let ev = R.weighted(weights);
    for (let k = 0; k < 6 && (ev === last || (ev === 'window' && walked)); k++) ev = R.weighted(weights);
    if (ev === last || (ev === 'window' && walked)) ev = last === 'type' ? 'read' : 'type';
    if (ev === 'window') walked = true;
    log.push(`${a.t.toFixed(1)}s ${ev}`);
    DESK[ev](a, R, B);
    if (ev !== 'type') typeFor(a, R, R.range(3, 6), B);
    last = ev;
  }
  a.go(B, 0.3);
}

// ---- sleep ----------------------------------------------------------------------

function sleepLoop(a, R, target, log) {
  const start = a.t;
  a.wait(R.range(6, 10));
  while (a.t - start < target) {
    const ev = R.weighted([['head', 2], ['arm', 2], ['still', 1.5]]);
    log.push(`${a.t.toFixed(1)}s ${ev}`);
    if (ev === 'head') {
      a.go({ zz: 0 }, 0.6);
      a.go({ hd: R.pick([-6, 14]) }, 1.4);
      a.go({ zz: 1 }, 0.8);
      a.wait(R.range(6, 10));
      a.go({ hd: 6 }, 1.6);
    } else if (ev === 'arm') {
      a.go({ zz: 0 }, 0.6);
      a.go({ ua2: -150, fa2: -50, hd: 10 }, 1.6);
      a.go({ zz: 1 }, 0.8);
      a.wait(R.range(7, 12));
      a.go({ zz: 0 }, 0.5);
      a.go({ ua2: 0, fa2: -8, hd: 6 }, 1.5);
      a.go({ zz: 1 }, 0.8);
    }
    a.wait(R.range(5, 9));
  }
}

// ---- background events (outside, phone, headlights) -----------------------------

export function ambient(a, R, env, kind, dur, log) {
  const night = env.elev < -8;
  const day = env.elev > 2;
  const slots = [];
  const place = (len) => {
    for (let k = 0; k < 20; k++) {
      const t = R.range(2, Math.max(2.5, dur - len - 2));
      if (slots.every(([s, e]) => t + len < s || t > e)) {
        slots.push([t, t + len]);
        return t;
      }
    }
    return null;
  };
  const at = (t, what) => {
    log.push(`${t.toFixed(1)}s ${what}`);
    a.t = t;
    return a;
  };
  if (day && R.chance(kind === 'away' ? 0.95 : 0.55)) {
    const t = place(14);
    if (t !== null) {
      const x = R.range(320, 404);
      at(t, 'bird').snap({ bdx: 288, bdy: R.range(110, 140), bdf: 1 });
      a.go({ bdx: x, bdy: 194 }, 2.2, 'out');
      a.snap({ bdf: 0, bdp: 1 });
      for (let i = 0; i < R.int(3, 6); i++) {
        a.wait(R.range(0.5, 1.4));
        a.go({ bdy: 196 }, 0.12).go({ bdy: 194 }, 0.15);
        if (R.chance(0.3)) a.go({ bdx: a.cur('bdx') + R.range(-6, 6) }, 0.25);
      }
      a.wait(R.range(0.5, 1.2));
      a.snap({ bdf: 1, bdp: 0 });
      a.go({ bdx: 450, bdy: R.range(90, 120) }, 1.8, 'in');
      a.snap({ bdf: 0, bdx: -40, bdy: 150 });
    }
  }
  if (env.elev > 0 && R.chance(0.6)) {
    const t = place(16);
    if (t !== null) {
      at(t, 'plane').go({ plx: 190 }, 16, 'lin');
      a.snap({ plx: -60 });
    }
  }
  if (night && R.chance(0.45)) {
    const t = place(2);
    if (t !== null) {
      at(t, 'shooting star').also({ ssx: 70 }, 0.9, 'lin');
      a.go({ sso: 1 }, 0.15).go({ sso: 0 }, 0.75, 'in');
      a.snap({ ssx: 0 });
    }
  }
  if (env.elev < -4 && R.chance(kind === 'sleep' ? 0.7 : 0.4)) {
    const t = place(4.5);
    if (t !== null) {
      at(t, 'headlights').also({ hlx: 760 }, 4, 'sine');
      a.go({ hlo: 1 }, 1).wait(2).go({ hlo: 0 }, 1);
      a.snap({ hlx: 0 });
    }
  }
  if (kind === 'sleep' && R.chance(0.6)) {
    const t = place(4);
    if (t !== null) {
      at(t, 'phone buzz');
      for (let i = 0; i < 2; i++) a.go({ phg: 1 }, 0.15).wait(0.6).go({ phg: 0 }, 0.4).wait(0.3);
    }
  }
}

// ---- transitions -----------------------------------------------------------------

function introLeave(a) {
  // Asleep; the alarm goes off at 09:00.
  a.wait(1.2);
  a.go({ zz: 0 }, 0.4);
  const ring = a.t;
  for (let i = 0; i < 30; i++) a.go({ al: i % 2 ? -9 : 9, alr: 1 }, 0.08, 'lin');
  a.t = ring + 0.5;
  a.go({ eye: 1 }, 0.15);
  a.go({ hd: 0 }, 0.4);
  a.go(a.armIK(2, ...P.alarm), 1.0);
  a.t = Math.max(a.t, ring + 2.42);
  a.go({ al: 0, alr: 0 }, 0.15);
  a.wait(0.5);
  a.go({ ua2: 0, fa2: -8 }, 0.8);
  a.wait(0.8);
  // Blanket off, sit up, legs over the edge.
  a.also({ bko: 0 }, 0.7, 'io', 0.2);
  a.go({ tilt: 0, th1: -90, th2: -90, sh1: 0, sh2: 0, tr: 6, hd: 4, x: P.bedLong.x, y: P.bedLong.y, ua1: 6, ua2: 4 }, 1.4);
  const edge = { x: P.bedSit.x, y: P.bedSit.y, f: 1, tilt: 0 };
  a.go({ x: edge.x, y: edge.y, tr: 4, ...a.legsTo(P.bedFeet, edge) }, 1.1);
  a.wait(0.4);
  a.go({ tr: -6, hd: -12, ua1: -168, fa1: -10, ua2: -172, fa2: -8 }, 0.9);
  a.go({ yawn: 1 }, 0.3).wait(1.0).go({ yawn: 0 }, 0.3);
  a.go({ tr: 4, hd: 2, ua1: 6, fa1: -12, ua2: 2, fa2: -12 }, 0.8);
  a.wait(0.4);
  // Up.
  a.go({ tr: 26, hd: 6 }, 0.4);
  const up = { x: P.bedStand - 6, y: P.bedSit.y - 14, tr: 24, f: 1 };
  a.go({ ...up, ...a.legsTo([P.bedStand + 2, P.lane - 4], up) }, 0.5);
  a.go({ x: P.bedStand, y: Y0, ...STAND }, 0.5);
  // Phone from the nightstand.
  a.walkTo(P.nightStand);
  a.go({ tr: 22, hd: 14, ...a.armIK(2, ...P.phoneSpot, { tr: 22 }) }, 0.6);
  a.snap({ phn: 0, hp: 1 });
  a.go({ tr: 2, hd: 0, ...a.armIK(2, ...pocket(a), { tr: 2 }) }, 0.5);
  a.snap({ hp: 0 });
  a.go(STAND, 0.3);
  // Backpack.
  a.walkTo(P.packStand);
  const bend = { x: P.packStand + 4, y: Y0 + 14, tr: 52, f: -1 };
  a.go({ ...bend, hd: 10, ...a.legsTo([P.packStand - 2, P.lane], bend), ...a.armIK(2, P.pack[0], P.pack[1] - 14, bend) }, 0.7);
  a.snap({ bpf: 0 });
  a.go({ x: P.packStand, y: Y0, tr: 0, hd: 0, th1: 0, sh1: 0, th2: 0, sh2: 0, ua2: 40, fa2: -30 }, 0.6);
  a.snap({ bp: 1 });
  a.go({ ua2: -4, fa2: -10 }, 0.4);
  // Out of the door.
  a.walkTo(P.door);
  a.toFrontal(true);
  a.go({ far: -48 }, 0.4);
  a.also({ far: -24 }, 0.9, 'io');
  a.go({ door: 1 }, 0.9);
  a.go({ far: -3 }, 0.3);
  a.frontSteps(3, { y: P.doorIn.y, s: P.doorIn.s });
  a.also({ x: P.door + 16 }, 0.6, 'in');
  a.go({ vis: 0 }, 0.6, 'in');
  a.wait(0.3);
  a.go({ door: 0 }, 1.0);
  a.wait(1.0);
}

function introArrive(a, env, B) {
  const L = lightLevels(env);
  a.wait(1.6);
  a.go({ door: 1 }, 1.0);
  a.snap({ x: P.door + 14, back: 0 });
  a.also({ vis: 1 }, 0.5, 'out');
  a.go({ x: P.door }, 0.6, 'out');
  a.frontSteps(3, { y: Y0, s: 1 });
  a.frontTurn(true);
  a.go({ fal: 32 }, 0.4);
  a.also({ fal: 10 }, 0.9, 'io');
  a.go({ door: 0 }, 0.9);
  a.go({ fal: 3 }, 0.3);
  if (L.need) {
    a.go({ far: -86 }, 0.5);
    a.snap({ sw: 1 });
    a.go({ ceil: 1, dark: L.lit }, 0.25, 'out');
    a.go({ far: -3 }, 0.4);
  }
  a.toProfile(-1);
  // Backpack goes down next to the desk.
  a.walkTo(P.packStand);
  a.go({ ua2: 36, fa2: -40 }, 0.4);
  a.snap({ bp: 0 });
  const bend = { x: P.packStand + 4, y: Y0 + 14, tr: 50, f: -1 };
  a.go({ ...bend, hd: 10, ...a.legsTo([P.packStand - 2, P.lane], bend), ...a.armIK(2, P.pack[0], P.pack[1] - 14, bend) }, 0.7);
  a.snap({ bpf: 1 });
  a.go({ x: P.packStand, y: Y0, ...STAND }, 0.6);
  sitAtDesk(a);
  if (L.need) {
    a.go({ tr: 10, ...a.armIK(2, ...P.lampSwitch, { tr: 10 }) }, 0.6);
    a.go({ lamp: 1 }, 0.2, 'out');
  }
  a.go({ tr: 16, hd: 14, ...a.armIK(2, 176, 243.5, { tr: 16 }) }, 0.6);
  a.also({ lid: 1 }, 1.1, 'io');
  a.go(a.armIK(2, 152, 226, { tr: 16 }), 0.6);
  a.also({ scr: 1 }, 0.6, 'io', 0.2);
  a.go(B, 0.7);
}

// It got dark while he was studying: up, ceiling light on, back to the desk.
function introLights(a, env, R, B) {
  const L = lightLevels(env);
  typeFor(a, R, 3, B);
  a.go({ hd: -6, tr: 6 }, 0.6).wait(0.6);
  standFromDesk(a);
  a.walkTo(P.switchStand);
  a.go(a.armIK(2, ...P.switchAt), 0.5);
  a.snap({ sw: 1 });
  a.go({ ceil: 1, dark: L.lit }, 0.25, 'out');
  a.go(STAND, 0.4);
  sitAtDesk(a);
  a.go({ tr: 10, ...a.armIK(2, ...P.lampSwitch, { tr: 10 }) }, 0.6);
  a.go({ lamp: 1 }, 0.2, 'out');
  a.go(B, 0.7);
}

function introBed(a, env, R, B) {
  typeFor(a, R, 2.5, B);
  DESK.stretch(a, R, B);
  // Close the laptop, lamp off.
  const o = { tr: 18 };
  a.go({ tr: 18, hd: 14, ...a.armIK(2, 141, 224, o) }, 0.6);
  a.also({ scr: 0 }, 0.3, 'io');
  a.also({ lid: 0 }, 0.8, 'in');
  a.go(a.armIK(2, 173, 243.5, o), 0.8);
  if (a.cur('lamp') > 0) {
    a.go({ tr: 10, ...a.armIK(2, ...P.lampSwitch, { tr: 10 }) }, 0.5);
    a.go({ lamp: 0 }, 0.15);
  }
  standFromDesk(a);
  // Ceiling light off by the door.
  if (a.cur('ceil') > 0) {
    a.walkTo(P.switchStand);
    a.go(a.armIK(2, ...P.switchAt), 0.5);
    a.snap({ sw: 0 });
    a.go({ ceil: 0, dark: env.amb }, 0.3, 'in');
    a.go(STAND, 0.4);
  }
  // Phone onto the nightstand.
  a.walkTo(P.nightStand);
  a.go({ ...a.armIK(2, ...pocket(a)) }, 0.4);
  a.snap({ hp: 1 });
  a.go({ tr: 22, hd: 14, ...a.armIK(2, ...P.phoneSpot, { tr: 22 }) }, 0.6);
  a.snap({ phn: 1, hp: 0 });
  a.go(STAND, 0.5);
  // Into bed.
  a.walkTo(P.bedStand);
  const mid = { x: P.bedStand - 8, y: P.bedSit.y - 10, tr: 22, f: 1 };
  a.go({ ...mid, hd: 4, ...a.legsTo([P.bedStand + 4, P.lane - 6], mid) }, 0.5);
  const edge = { x: P.bedSit.x, y: P.bedSit.y, f: 1, tilt: 0 };
  a.go({ x: edge.x, y: edge.y, tr: 6, ...a.legsTo(P.bedFeet, edge) }, 0.6);
  a.wait(0.6);
  a.go({ x: P.bedLong.x, y: P.bedLong.y, th1: -90, th2: -90, sh1: 0, sh2: 0, tr: 4 }, 1.0);
  a.go({ ...LYING, eye: 1 }, 1.4);
  a.go({ bko: 1 }, 0.8);
  a.wait(1.0);
  a.go({ eye: 0 }, 0.4);
  a.wait(0.8);
  a.go({ zz: 1 }, 0.8);
}

// ---- entry -------------------------------------------------------------------------

export function buildStory(phase, env, R) {
  const startKind = { leave: 'sleep', arrive: 'away', bed: 'study', lights: 'study' }[phase.intro] || phase.state;
  let intro = null, introDur = 0;
  let loopStart = baseState(phase.state, env);
  const B = seatedPose();
  if (phase.intro) {
    const s0 = baseState(startKind, env);
    if (phase.intro === 'lights') Object.assign(s0, { ceil: 0, sw: 0, lamp: 0, dark: env.amb });
    intro = new Timeline(s0);
    const a = new Actor(intro);
    if (phase.intro === 'leave') introLeave(a);
    if (phase.intro === 'arrive') introArrive(a, env, B);
    if (phase.intro === 'bed') introBed(a, env, R, B);
    if (phase.intro === 'lights') introLights(a, env, R, B);
    introDur = Math.max(a.t, intro.lastTime()) + 0.3;
    loopStart = intro.stateAt(introDur);
  }
  const loop = new Timeline(loopStart);
  const a = new Actor(loop);
  const log = [];
  let target;
  if (phase.state === 'study') {
    target = R.range(80, 110);
    studyLoop(a, R, B, target, log);
  } else if (phase.state === 'sleep') {
    target = R.range(50, 70);
    sleepLoop(a, R, target, log);
  } else {
    target = R.range(50, 70);
  }
  let loopDur = Math.max(a.t, loop.lastTime(), target) + 0.5;
  ambient(new Actor(loop), R, env, phase.state, loopDur, log);
  loopDur = Math.max(loopDur, loop.lastTime() + 0.5);
  // The loop must end exactly where it started, or it would jump on repeat.
  for (const [k, tr] of loop.tracks) {
    if (Math.abs(tr.at(0) - tr.at(loopDur)) > 1e-3) throw new Error(`loop for ${phase.state} does not close on ${k}`);
  }
  return { intro, introDur, loop, loopDur, log };
}
