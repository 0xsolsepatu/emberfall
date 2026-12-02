// The world: the keeper, what falls, the score, the chain and the waves.
// One fixed step at a time; the same seed and the same steering always
// play out the same way, which is what the screenshot scenes rely on.
import { CHAIN_MAX, CINDER, EMBER, FIELD, FLARE, GROUND_Y, KEEPER, LIVES, STEP, WAVE, WISP } from './config.js';
import { buildWave } from './patterns.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_CHAIN_LOST = 8;
export const KIND_EMBER = 'ember';
export const KIND_CINDER = 'cinder';
export const KIND_FLARE = 'flare';
export const KIND_WISP = 'wisp';

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      keeperX: FIELD.width / 2 - KEEPER.width / 2,
      dashTime: 0,
      dashCooldown: 0,
      items: [],
      particles: [],
      floaters: [],
      score: 0,
      chain: 0,
      chainColour: null,
      maxChain: 0,
      lives: LIVES,
      wave: 1,
      waveTime: 0,
      waveEvents: [],
      waveIndex: 0,
      waveLength: 0,
      banner: 0,
      bannerText: '',
      shake: 0,
      caught: 0,
      missed: 0,
      flares: 0,
      over: false,
      elapsed: 0,
    };
  }

  function startWave(wave) {
    const built = buildWave(wave, random);
    state.wave = wave;
    state.waveEvents = built.events;
    state.waveIndex = 0;
    state.waveLength = built.lengthSeconds;
    state.waveTime = 0;
    state.banner = WAVE.breatherSeconds;
    state.bannerText = `WAVE ${wave}`;
  }

  function fallSpeed(kind, boost) {
    const waveBoost = WAVE.speedPerWave * (state.wave - 1);
    if (kind === KIND_FLARE) return FLARE.fall + waveBoost;
    if (kind === KIND_WISP) return WISP.fall + waveBoost * 0.5;
    if (kind === KIND_CINDER) return random.range(CINDER.fallMin, CINDER.fallMax) + waveBoost;
    return random.range(EMBER.fallMin, EMBER.fallMax) + waveBoost + (boost || 0);
  }

  function spawn(event) {
    const speed = fallSpeed(event.kind, event.fallBoost);
    const radius = event.kind === KIND_FLARE ? FLARE.radius : event.kind === KIND_WISP ? WISP.radius : event.kind === KIND_CINDER ? CINDER.radius : EMBER.radius;
    state.items.push({
      kind: event.kind,
      colour: event.colour || null,
      x: event.x,
      y: -30,
      speed,
      radius,
      drift: event.kind === KIND_WISP ? random.range(-WISP.drift, WISP.drift) : 0,
      phase: random.range(0, Math.PI * 2),
      active: true,
      spin: random.range(0, Math.PI * 2),
    });
  }

  function burst(x, y, colour, count, power) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const speed = random.range(40, power);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: random.range(0.4, 0.9),
        maxLife: 0.9,
        colour,
        size: random.range(2, 5),
      });
    }
  }

  function floater(x, y, text, colour) {
    state.floaters.push({ x, y, text, colour, life: 1.1 });
  }

  function catchItem(item) {
    item.active = false;
    state.caught += 1;
    if (item.kind === KIND_CINDER) {
      state.lives -= 1;
      state.chain = 0;
      state.chainColour = null;
      state.shake = 0.35;
      burst(item.x, item.y, '#ff5a3c', 26, 260);
      floater(item.x, item.y - 20, 'CINDER!', '#ff5a3c');
      return EVENT_HIT | (state.lives <= 0 ? EVENT_OVER : 0);
    }
    let points = 0;
    let label = '';
    if (item.kind === KIND_EMBER) {
      if (state.chainColour === item.colour) state.chain = Math.min(state.chain + 1, CHAIN_MAX);
      else {
        state.chain = 1;
        state.chainColour = item.colour;
      }
      state.maxChain = Math.max(state.maxChain, state.chain);
      points = EMBER.basePoints * state.chain;
      label = `+${points}`;
      burst(item.x, item.y, item.colour, 12, 180);
    } else if (item.kind === KIND_FLARE) {
      state.flares += 1;
      points = FLARE.points * Math.max(state.chain, 1);
      label = `FLARE +${points}`;
      burst(item.x, item.y, '#ffe066', 30, 320);
    } else {
      points = WISP.points * Math.max(state.chain, 1);
      label = `WISP +${points}`;
      burst(item.x, item.y, '#a8d8ff', 18, 220);
    }
    state.score += points;
    floater(item.x, item.y - 16, label, '#f7f2e6');
    return 0;
  }

  function missItem(item) {
    item.active = false;
    if (item.kind === KIND_EMBER) {
      state.missed += 1;
      if (state.chain > 1) {
        floater(item.x, GROUND_Y - 30, 'CHAIN LOST', '#b9aed6');
        state.chain = 0;
        state.chainColour = null;
        return EVENT_CHAIN_LOST;
      }
      state.chain = 0;
      state.chainColour = null;
    }
    return 0;
  }

  function moveKeeper(dt, steer) {
    if (state.dashCooldown > 0) state.dashCooldown -= dt;
    if (state.dashTime > 0) state.dashTime -= dt;
    let speed = KEEPER.speed;
    if (steer.dash && state.dashCooldown <= 0 && state.dashTime <= 0) {
      state.dashTime = KEEPER.dashSeconds;
      state.dashCooldown = KEEPER.dashCooldownSeconds;
    }
    if (state.dashTime > 0) speed = KEEPER.dashSpeed;
    if (steer.mouseX !== null && steer.mouseX !== undefined) {
      const target = steer.mouseX - KEEPER.width / 2;
      const diff = target - state.keeperX;
      const step = speed * dt * 1.6;
      state.keeperX += Math.max(-step, Math.min(step, diff));
    } else if (steer.dir) {
      state.keeperX += steer.dir * speed * dt;
    }
    state.keeperX = Math.max(0, Math.min(FIELD.width - KEEPER.width, state.keeperX));
  }

  return {
    state,
    reset() {
      const fresh = freshState();
      for (const key of Object.keys(fresh)) state[key] = fresh[key];
      startWave(1);
    },
    startWave,
    /** Advance one fixed step. `steer` is { dir, dash, mouseX }. Returns event bits. */
    step(dt, steer) {
      if (state.over) return 0;
      state.elapsed += dt;
      let events = 0;
      moveKeeper(dt, steer || { dir: 0, dash: false, mouseX: null });

      if (state.banner > 0) {
        state.banner -= dt;
        if (state.banner <= 0) events |= EVENT_WAVE;
      } else {
        state.waveTime += dt;
        while (state.waveIndex < state.waveEvents.length && state.waveEvents[state.waveIndex].at <= state.waveTime) {
          spawn(state.waveEvents[state.waveIndex]);
          state.waveIndex += 1;
        }
      }

      const keeperTop = KEEPER.y;
      const keeperBottom = KEEPER.y + KEEPER.height;
      for (const item of state.items) {
        if (!item.active) continue;
        item.y += item.speed * dt;
        item.phase += dt * 3;
        if (item.kind === KIND_WISP) item.x += Math.sin(item.phase) * item.drift * dt;
        item.x = Math.max(item.radius, Math.min(FIELD.width - item.radius, item.x));
        const caught = item.y + item.radius > keeperTop && item.y - item.radius < keeperBottom
          && item.x > state.keeperX - 6 && item.x < state.keeperX + KEEPER.width + 6;
        if (caught) {
          events |= catchItem(item);
          if (events & EVENT_OVER) break;
        } else if (item.y - item.radius > GROUND_Y + 4) {
          events |= missItem(item);
        }
      }
      state.items = state.items.filter((item) => item.active);

      for (const p of state.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.life -= dt;
      }
      state.particles = state.particles.filter((p) => p.life > 0);
      for (const f of state.floaters) {
        f.y -= 42 * dt;
        f.life -= dt;
      }
      state.floaters = state.floaters.filter((f) => f.life > 0);
      if (state.shake > 0) state.shake -= dt;

      if (state.lives <= 0) {
        state.over = true;
        return events | EVENT_OVER;
      }
      if (state.banner <= 0 && state.waveIndex >= state.waveEvents.length && state.items.length === 0) {
        startWave(state.wave + 1);
        events |= EVENT_WAVE;
      }
      return events;
    },
  };
}
