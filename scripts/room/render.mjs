#!/usr/bin/env node
// Renders the two scenes for the current time in Ankara (or --at):
//   <out>/room-light.svg, <out>/room-dark.svg     his room at home
//   <out>/hall-light.svg, <out>/hall-dark.svg     the lecture hall
//   <out>/cafeteria-light.svg, ...-dark.svg       the faculty cafeteria
//
//   node scripts/room/render.mjs --out dist
//   node scripts/room/render.mjs --out /tmp/x --at 2026-12-01T12:20 --scene hall --verbose

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compile, rng } from './engine.mjs';
import { RIG_ELEMENTS, RIG_CSS, rigSVG, rigElements, makeRig } from './rig.mjs';
import { W, H, SCENE_ELEMENTS, sceneCSS, sceneSVG, defs, ambientDark } from './scene.mjs';
import { buildStory, NEEDS_LIGHT } from './story.mjs';
import { PAL, PEOPLE_CSS } from './campus.mjs';
import { HALL_ELEMENTS, hallSVG } from './hall.mjs';
import { buildHall, hallPresence } from './hall-story.mjs';
import { CAFE_ELEMENTS, cafeSVG } from './cafeteria.mjs';
import { buildCafe, cafePresence } from './cafeteria-story.mjs';
import { localParts, phaseAt, hallPhaseAt, cafePhaseAt, sunPosition, moonPhase, season, SCHEDULE } from './time.mjs';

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
const scenes = opt.scene && opt.scene !== 'all' ? [opt.scene] : ['home', 'hall', 'cafeteria'];
// --at is local Ankara time (UTC+3 all year).
const now = opt.at ? new Date(`${opt.at}${/[zZ]|[+-]\d\d:?\d\d$/.test(opt.at) ? '' : '+03:00'}`) : new Date();
if (Number.isNaN(now.getTime())) throw new Error(`bad --at value: ${opt.at}`);

const local = localParts(now);
const minute = local.hour * 60 + local.minute;
const sun = sunPosition(now);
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
  dayLight: Math.min(1, Math.max(0, (sun.elevation + 7) / 14)),
  tint: sun.elevation > -4 && sun.elevation < 7 ? { color: '#ff9a5a', op: 0.07 } : null,
};

// A new set of small events every ten minutes, reproducible from the time.
const slot = `${local.year}-${local.month}-${local.day}T${local.hour}:${Math.floor(local.minute / 10)}`;
mkdirSync(out, { recursive: true });

function write(name, label, defsAndStyle, body) {
  for (const theme of ['light', 'dark']) {
    const env = { ...baseEnv, theme };
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">` +
      `<title>${label}</title>${defsAndStyle(env)}\n${body(env)}</svg>\n`;
    writeFileSync(join(out, `${name}-${theme}.svg`), svg);
  }
}

function report(name, phase, story, css) {
  console.log(
    `${name} ${hhmm} Ankara | ${phase.intro ? `intro ${phase.intro} (${story.introDur.toFixed(1)}s) -> ` : ''}${phase.state} loop ${story.loopDur.toFixed(1)}s | ` +
    `sun ${sun.elevation.toFixed(1)}deg | ${(Buffer.byteLength(css) / 1024).toFixed(1)} KB of keyframes`,
  );
  if (opt.verbose) console.log(`  loop events: ${story.log.join(', ')}`);
}

// ---- home ------------------------------------------------------------------------------

if (scenes.includes('home')) {
  const phase = phaseAt(minute);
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
  const story = buildStory(phase, baseEnv, rng(opt.seed || slot));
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
  write('room', label,
    (env) => `${defs(env)}<style>${RIG_CSS}\n${sceneCSS(env)}\n${css}</style>`,
    (env) => sceneSVG(env, rigSVG()));
  report('room  ', phase, story, css);
}

// ---- faculty: lecture hall and cafeteria ------------------------------------------------

// He walks between the two scenes; the one he arrives in waits until he has
// left the other, plus a few seconds for the corridor.
const CORRIDOR = 5;
const hallPhase = hallPhaseAt(minute), cafePhase = cafePhaseAt(minute);
const seed = (name) => rng(`${opt.seed || slot}-${name}`);
let hall = null, cafe = null;
if (hallPhase.intro === 'back') {
  cafe = buildCafe(cafePhase, baseEnv, seed('cafeteria'));
  hall = buildHall(hallPhase, baseEnv, seed('hall'), { delay: (cafe.gone ?? 0) + CORRIDOR });
} else {
  hall = buildHall(hallPhase, baseEnv, seed('hall'));
  cafe = buildCafe(cafePhase, baseEnv, seed('cafeteria'), { delay: (hall.gone ?? 0) + CORRIDOR });
}

if (scenes.includes('hall')) {
  const els = [...rigElements(''), ...rigElements('L', { frontal: false, pack: false }), ...HALL_ELEMENTS];
  const css = compile(els, hall.intro, hall.introDur, hall.loop, hall.loopDur);
  const DOING = {
    closed: 'The lecture hall is empty and dark',
    waiting: 'The lecturer is getting ready before Sefa arrives',
    lecture: 'Sefa is in the lecture, listening and taking notes',
    break: 'Lunch break; Sefa has gone to the cafeteria and left his things at his seat',
    after: 'Sefa has left for home',
  };
  const INTRO = {
    arrive: 'Sefa walks into the lecture hall and takes his seat',
    toLunch: 'The lecture breaks for lunch and Sefa walks out to the cafeteria',
    back: 'Sefa comes back from lunch and sits down for the afternoon lecture',
    leave: 'The lecture ends and Sefa packs up and leaves',
  };
  const label = `A low-poly lecture hall at ${hhmm} in Ankara. ${hallPhase.intro ? INTRO[hallPhase.intro] : DOING[hallPhase.state]}.`;
  const lecturer = makeRig({ p: 'L', c: PAL.lecturer, frontal: false, hair: 'bald', glasses: true });
  write('hall', label,
    (env) => `${defs(env)}<style>${RIG_CSS}\n${sceneCSS(env)}\n${PEOPLE_CSS}\n${css}</style>`,
    (env) => hallSVG(env, { sefa: rigSVG(), lecturer, who: hallPresence(hallPhase) }));
  report('hall  ', hallPhase, hall, css);
}

if (scenes.includes('cafeteria')) {
  const css = compile([...rigElements(''), ...CAFE_ELEMENTS], cafe.intro, cafe.introDur, cafe.loop, cafe.loopDur);
  const DOING = {
    closed: 'The cafeteria is closed',
    quiet: 'The cafeteria is quiet between meals',
    open: 'Lunch is being served; Sefa is not here',
    lunch: 'Sefa is having lunch with a friend',
  };
  const INTRO = {
    enter: 'Sefa comes in from the lecture, takes a tray, gets served and sits down to eat',
    exit: 'Sefa finishes lunch, returns his tray and heads back to the lecture hall',
  };
  const label = `A low-poly faculty cafeteria at ${hhmm} in Ankara. ${cafePhase.intro ? INTRO[cafePhase.intro] : DOING[cafePhase.state]}.`;
  write('cafeteria', label,
    (env) => `${defs(env)}<style>${RIG_CSS}\n${sceneCSS(env)}\n${PEOPLE_CSS}\n${css}</style>`,
    (env) => cafeSVG(env, { sefa: rigSVG(), who: cafePresence(cafePhase) }));
  report('cafe  ', cafePhase, cafe, css);
}
