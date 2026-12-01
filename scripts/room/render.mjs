#!/usr/bin/env node
// Renders the room for the current time in Ankara (or --at) to
// <out>/room-light.svg and <out>/room-dark.svg.
//
//   node scripts/room/render.mjs --out dist
//   node scripts/room/render.mjs --out /tmp/x --at 2026-12-01T17:05

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compile, rng } from './engine.mjs';
import { RIG_ELEMENTS, RIG_CSS, rigSVG } from './rig.mjs';
import { W, H, SCENE_ELEMENTS, sceneCSS, sceneSVG, defs, ambientDark } from './scene.mjs';
import { buildStory, NEEDS_LIGHT } from './story.mjs';
import { localParts, phaseAt, sunPosition, moonPhase, season, SCHEDULE } from './time.mjs';

function args(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const next = argv[i + 1];
    o[argv[i].slice(2)] = next === undefined || next.startsWith('--') ? true : argv[++i];
  }
  return o;
}

const opt = args(process.argv.slice(2));
const out = opt.out || 'dist';
// --at is local Ankara time (UTC+3 all year).
const now = opt.at ? new Date(`${opt.at}${/[zZ]|[+-]\d\d:?\d\d$/.test(opt.at) ? '' : '+03:00'}`) : new Date();
if (Number.isNaN(now.getTime())) throw new Error(`bad --at value: ${opt.at}`);

const local = localParts(now);
const minute = local.hour * 60 + local.minute;
const phase = phaseAt(minute);
const sun = sunPosition(now);

// If it got dark while he was at the desk, the first renders after dusk show
// him getting up to switch the light on.
if (phase.state === 'study' && !phase.intro) {
  const toMin = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  const midnight = now.getTime() - (minute * 60 + local.second) * 1000;
  for (let m = toMin(SCHEDULE.arrive); m <= minute; m++) {
    if (ambientDark(sunPosition(new Date(midnight + m * 60000)).elevation) > NEEDS_LIGHT) {
      if (minute - m < SCHEDULE.introWindow && m > toMin(SCHEDULE.arrive)) phase.intro = 'lights';
      break;
    }
  }
}
const moon = moonPhase(now);
const hhmm = `${String(local.hour).padStart(2, '0')}:${String(local.minute).padStart(2, '0')}`;

const baseEnv = {
  local,
  elev: sun.elevation,
  az: sun.azimuth,
  moon,
  moonLit: 1 - Math.abs(moon - 0.5) * 2,
  season: season(local.month),
  amb: ambientDark(sun.elevation),
  tint: sun.elevation > -4 && sun.elevation < 7 ? { color: '#ff9a5a', op: 0.07 } : null,
};

// A new set of small events every ten minutes, reproducible from the time.
const slot = `${local.year}-${local.month}-${local.day}T${local.hour}:${Math.floor(local.minute / 10)}`;
const R = rng(opt.seed || slot);
const story = buildStory(phase, baseEnv, R);
const css = compile([...RIG_ELEMENTS, ...SCENE_ELEMENTS], story.intro, story.introDur, story.loop, story.loopDur);

const DOING = {
  study: 'Sefa is at the desk, studying and working on the laptop',
  sleep: 'Sefa is asleep',
  away: 'Sefa is at school and the room is empty',
};
const INTRO = {
  leave: 'Sefa wakes up to the alarm, takes the phone and backpack and walks out of the door',
  arrive: 'Sefa comes home, puts the backpack down and sits at the desk',
  bed: 'Sefa closes the laptop, switches off the light and goes to bed',
  lights: 'It is getting dark and Sefa gets up to switch the light on',
};
const label = `A low-poly room at ${hhmm} in Ankara. ${phase.intro ? INTRO[phase.intro] + ', then ' + DOING[phase.state].replace(/^Sefa /, '') : DOING[phase.state]}.`;

mkdirSync(out, { recursive: true });
for (const theme of ['light', 'dark']) {
  const env = { ...baseEnv, theme };
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">` +
    `<title>${label}</title>${defs(env)}<style>${RIG_CSS}\n${sceneCSS(env)}\n${css}</style>\n${sceneSVG(env, rigSVG())}</svg>\n`;
  writeFileSync(join(out, `room-${theme}.svg`), svg);
}

console.log(
  `${hhmm} Ankara | ${phase.intro ? `intro ${phase.intro} (${story.introDur.toFixed(1)}s) -> ` : ''}${phase.state} loop ${story.loopDur.toFixed(1)}s | ` +
  `sun ${sun.elevation.toFixed(1)}deg | ${(Buffer.byteLength(css) / 1024).toFixed(1)} KB of keyframes`,
);
if (opt.verbose) console.log(`loop events: ${story.log.join(', ')}`);
