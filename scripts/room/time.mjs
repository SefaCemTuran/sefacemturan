// Local time, sun position and the daily schedule the scene follows.

export const TZ = 'Europe/Istanbul';
export const PLACE = { lat: 39.93, lon: 32.86 }; // Ankara

// The routine. Times are local (Europe/Istanbul).
export const SCHEDULE = {
  leave: '09:00', // wakes up, takes the backpack and walks out of the door
  arrive: '17:00', // comes home and settles at the desk
  bed: '22:00', // closes the laptop, switches the light off, goes to bed
  // A transition only plays when the image was rendered within this many
  // minutes after its start time; later renders show the settled state.
  introWindow: 20,
};

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export function localParts(date, tz = TZ) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

// Where the routine is at a given minute of the day.
// state: what the room settles into; intro: the transition that plays first.
export function phaseAt(minuteOfDay, sched = SCHEDULE) {
  const L = toMin(sched.leave), A = toMin(sched.arrive), B = toMin(sched.bed);
  const W = sched.introWindow;
  const m = minuteOfDay;
  if (m >= L && m < L + W) return { state: 'away', intro: 'leave', into: m - L };
  if (m >= L && m < A) return { state: 'away', intro: null };
  if (m >= A && m < A + W) return { state: 'study', intro: 'arrive', into: m - A };
  if (m >= A && m < B) return { state: 'study', intro: null };
  if (m >= B && m < B + W) return { state: 'sleep', intro: 'bed', into: m - B };
  return { state: 'sleep', intro: null };
}

const rad = Math.PI / 180;

// Low-precision solar position (good to a fraction of a degree), enough to
// decide whether the sky is day, dusk or night and where the sun sits.
export function sunPosition(date, { lat, lon } = PLACE) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const g = (357.529 + 0.98560028 * d) * rad;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  const ha = (gmst * 15 + lon) * rad - ra;
  const la = lat * rad;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return { elevation: el / rad, azimuth: ((az / rad) + 360) % 360 };
}

// 0 = new moon, 0.5 = full moon.
export function moonPhase(date) {
  const synodic = 29.530588853;
  const ref = Date.UTC(2000, 0, 6, 18, 14) / 86400000;
  const days = date.getTime() / 86400000 - ref;
  return (((days % synodic) + synodic) % synodic) / synodic;
}

export function season(month) {
  if (month === 12 || month <= 2) return 'winter';
  if (month <= 5) return 'spring';
  if (month <= 8) return 'summer';
  return 'autumn';
}

// The faculty day. Times are local (Europe/Istanbul).
export const SCHOOL = {
  open: '08:30', // the lecturer and classmates are in the hall, lights on
  arrive: '09:20', // walks into the lecture hall and takes his seat
  lunch: '12:15', // leaves the hall for the cafeteria
  back: '13:30', // leaves the cafeteria and returns to the hall
  leave: '16:45', // packs up and leaves the hall
  close: '17:30', // the hall is empty and dark
};
// Cafeteria hours: staff from `prep`, lunch service from `open` to `close`.
export const CAFE = { prep: '07:30', open: '11:30', close: '14:30', shut: '17:00' };

const minutes = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toMin(v)]));

// The lecture hall.
export function hallPhaseAt(m, s = SCHOOL, W = SCHEDULE.introWindow) {
  const t = minutes(s);
  if (m < t.open || m >= t.close) return { state: 'closed', intro: null };
  if (m < t.arrive) return { state: 'waiting', intro: null };
  if (m < t.arrive + W) return { state: 'lecture', intro: 'arrive' };
  if (m < t.lunch) return { state: 'lecture', intro: null };
  if (m < t.lunch + W) return { state: 'break', intro: 'toLunch' };
  if (m < t.back) return { state: 'break', intro: null };
  if (m < t.back + W) return { state: 'lecture', intro: 'back' };
  if (m < t.leave) return { state: 'lecture', intro: null };
  if (m < t.leave + W) return { state: 'after', intro: 'leave' };
  return { state: 'after', intro: null };
}

// The cafeteria.
export function cafePhaseAt(m, s = SCHOOL, c = CAFE, W = SCHEDULE.introWindow) {
  const t = minutes(s), k = minutes(c);
  if (m < k.prep || m >= k.shut) return { state: 'closed', intro: null };
  if (m >= t.lunch && m < t.lunch + W) return { state: 'lunch', intro: 'enter' };
  if (m >= t.lunch && m < t.back) return { state: 'lunch', intro: null };
  if (m >= t.back && m < t.back + W) return { state: 'open', intro: 'exit' };
  if (m >= k.open && m < k.close) return { state: 'open', intro: null };
  return { state: 'quiet', intro: null };
}
