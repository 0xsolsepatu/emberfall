// The screenshot scenes behind ?shot=start|play|storm|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot (look ahead each way the keeper could move, keep clear of
// cinders, chase the lowest ember when that is safe), so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { FIELD, KEEPER, STEP } from './config.js';
import { EVENT_OVER, KIND_CINDER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const STORM_EXTRA_SECONDS = 6;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
const MARGIN = 12;

/** Seconds until moving in `direction` runs the keeper into a cinder; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - KEEPER.width, Math.max(0, state.keeperX + direction * KEEPER.speed * t));
    for (const item of state.items) {
      if (!item.active || item.kind !== KIND_CINDER) continue;
      const y = item.y + item.speed * t;
      if (y + item.radius > KEEPER.y && y - item.radius < KEEPER.y + KEEPER.height
        && item.x < x + KEEPER.width + MARGIN && item.x + item.radius > x - MARGIN) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the lowest ember (or the centre); else the one hit last. */
function autopilot(state, horizon) {
  let ember = null;
  for (const item of state.items) {
    if (item.active && item.kind !== KIND_CINDER && (ember === null || item.y > ember.y)) ember = item;
  }
  const target = ember === null ? FIELD.width / 2 : ember.x;
  const centre = state.keeperX + KEEPER.width / 2;
  const wanted = target > centre + 8 ? 1 : target < centre - 8 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const direction of DIRECTIONS) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return best;
}

function steerFor(state, horizon) {
  return { dir: autopilot(state, horizon), dash: false, mouseX: null };
}

/**
 * Set `world` to the named scene (start, play, storm or end) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'storm' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { dir: 0, dash: false, mouseX: null });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      if (world.step(STEP, steerFor(world.state, 0.7)) & EVENT_OVER) break;
    }
    // Keep playing a little longer when the frame caught a lull, so the
    // shot shows the game busy, not an empty stretch of sky.
    for (let i = 0; i < 8 / STEP && world.state.items.length < 5 && !world.state.over; i += 1) {
      world.step(STEP, steerFor(world.state, 0.7));
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'storm') {
    // Play honestly through waves 1-3, then catch wave 4 mid-storm.
    for (let i = 0; i < 40000; i += 1) {
      if (world.state.wave >= 4 && world.state.banner <= 0) break;
      if (world.step(STEP, steerFor(world.state, 0.7)) & EVENT_OVER) break;
    }
    for (let i = 0; i < STORM_EXTRA_SECONDS / STEP; i += 1) {
      if (world.step(STEP, steerFor(world.state, 0.7)) & EVENT_OVER) break;
    }
    for (let i = 0; i < 8 / STEP && world.state.items.length < 6 && !world.state.over; i += 1) {
      world.step(STEP, steerFor(world.state, 0.7));
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // End: a hurried pilot that barely looks ahead, so the cinders catch it.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    if (world.step(STEP, steerFor(world.state, 0.12)) & EVENT_OVER) break;
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
