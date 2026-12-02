// A wave is a list of spawn events: { at, kind, x, drift }.
// Patterns are the readable shapes the night throws at the keeper; later
// waves mix more of them, faster, with more cinders hidden in the rain.
import { CINDER, EMBER, FIELD, FLARE, WAVE, WISP } from './config.js';

const PATTERNS = ['rain', 'zigzag', 'columns', 'spiral', 'storm', 'meteor'];

/** The patterns a wave may draw from: the first wave is gentle rain only. */
export function patternsForWave(wave) {
  if (wave <= 1) return ['rain'];
  if (wave === 2) return ['rain', 'zigzag'];
  if (wave === 3) return ['rain', 'zigzag', 'columns'];
  if (wave === 4) return ['rain', 'zigzag', 'columns', 'spiral'];
  return PATTERNS;
}

function emberEvent(at, x, random, fallBoost) {
  return { at, kind: 'ember', colour: random.pick(EMBER.colours), x, fallBoost };
}

function cinderEvent(at, x, fallBoost) {
  return { at, kind: 'cinder', x, fallBoost };
}

function rain(random, startAt, seconds, wave) {
  const events = [];
  const gap = WAVE.emberGapSeconds / (1 + WAVE.densityPerWave * (wave - 1));
  const cinderShare = Math.min(0.1 + wave * 0.03, 0.32);
  let t = startAt;
  while (t < startAt + seconds) {
    const x = random.range(40, FIELD.width - 40);
    if (random.chance(cinderShare)) events.push(cinderEvent(t, x, 0));
    else events.push(emberEvent(t, x, random, 0));
    t += gap * random.range(0.7, 1.3);
  }
  return events;
}

function zigzag(random, startAt, seconds, wave) {
  const events = [];
  const lanes = 5 + Math.min(wave, 3);
  const step = (FIELD.width - 160) / (lanes - 1);
  let direction = random.chance(0.5) ? 1 : -1;
  let lane = direction > 0 ? 0 : lanes - 1;
  let t = startAt;
  while (t < startAt + seconds) {
    const x = 80 + lane * step;
    if (random.chance(0.22)) events.push(cinderEvent(t, x, 0));
    else events.push(emberEvent(t, x, random, 0));
    lane += direction;
    if (lane >= lanes || lane < 0) {
      direction *= -1;
      lane += direction * 2;
    }
    t += 0.42;
  }
  return events;
}

function columns(random, startAt, seconds, wave) {
  const events = [];
  const count = 3 + Math.min(wave, 4);
  const xs = [];
  for (let i = 0; i < count; i += 1) xs.push(random.range(60, FIELD.width - 60));
  let t = startAt;
  let round = 0;
  while (t < startAt + seconds) {
    for (const x of xs) {
      const isCinder = random.chance(0.18);
      events.push(isCinder ? cinderEvent(t, x, 0) : emberEvent(t, x, random, 0));
    }
    round += 1;
    t += 0.9;
  }
  return events;
}

function spiral(random, startAt, seconds, wave) {
  const events = [];
  const centre = FIELD.width / 2;
  const radius = 200 + wave * 20;
  let angle = random.range(0, Math.PI * 2);
  let t = startAt;
  while (t < startAt + seconds) {
    const x = centre + Math.cos(angle) * radius;
    if (x > 40 && x < FIELD.width - 40) {
      events.push(random.chance(0.2) ? cinderEvent(t, x, 0) : emberEvent(t, x, random, 0));
    }
    angle += 0.55;
    t += 0.3;
  }
  return events;
}

function storm(random, startAt, seconds, wave) {
  const events = rain(random, startAt, seconds, wave);
  // A storm throws a fast burst down one lane: grab it or get out of the way.
  const burstAt = startAt + seconds * random.range(0.3, 0.7);
  const laneX = random.range(120, FIELD.width - 120);
  for (let i = 0; i < 5; i += 1) {
    events.push(emberEvent(burstAt + i * 0.14, laneX + random.range(-30, 30), random, 120));
  }
  events.push(cinderEvent(burstAt + 0.4, laneX, 140));
  return events;
}

function meteor(random, startAt, seconds, wave) {
  const events = [];
  let t = startAt;
  while (t < startAt + seconds) {
    const x = random.range(60, FIELD.width - 60);
    events.push(emberEvent(t, x, random, 160 + wave * 10));
    if (random.chance(0.3)) events.push(cinderEvent(t + 0.2, x + random.range(-70, 70), 160));
    t += 0.55;
  }
  return events;
}

const BUILDERS = { rain, zigzag, columns, spiral, storm, meteor };

/** Build one wave's spawn list, plus its rare specials (a flare, a wisp). */
export function buildWave(wave, random) {
  const names = patternsForWave(wave);
  const lengthSeconds = 14 + wave * 2;
  const events = [];
  let at = 0;
  while (at < lengthSeconds) {
    const name = random.pick(names);
    const chunk = random.range(4, 7);
    events.push(...BUILDERS[name](random, at, chunk, wave));
    at += chunk + random.range(0.2, 0.6);
  }
  const flareAt = random.range(3, lengthSeconds - 2);
  events.push({ at: flareAt, kind: 'flare', x: random.range(80, FIELD.width - 80), fallBoost: 0 });
  const wispAt = random.range(5, lengthSeconds - 2);
  events.push({ at: wispAt, kind: 'wisp', x: random.range(80, FIELD.width - 80), fallBoost: 0 });
  events.sort((a, b) => a.at - b.at);
  // Embers fall in runs of one colour, so a keeper who follows the run
  // builds a chain instead of the colours scattering it every catch.
  let runColour = random.pick(EMBER.colours);
  for (const event of events) {
    if (event.kind !== 'ember') continue;
    if (random.chance(0.3)) runColour = random.pick(EMBER.colours);
    event.colour = runColour;
  }
  return { events, lengthSeconds };
}

/** The banner name a wave shows when it begins. */
export function waveTitle(wave) {
  const names = patternsForWave(wave);
  const headline = names.length === 1 ? 'GENTLE RAIN' : names[names.length - 1].toUpperCase() + ' NIGHT';
  return { headline, sub: `Wave ${wave} — the embers fall faster now` };
}

export { FLARE, WISP, CINDER };
