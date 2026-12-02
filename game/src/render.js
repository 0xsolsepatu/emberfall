// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 stage is scaled to fit the window and centred, the margin
// filled with the night colour. All art is drawn shapes — no image files.
import { FIELD, FONT, GROUND_Y, KEEPER, LIVES, PALETTE } from './config.js';
import { KIND_CINDER, KIND_EMBER, KIND_FLARE, KIND_WISP } from './world.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const COLOUR_OF = {
  amber: PALETTE.amber,
  teal: PALETTE.teal,
  violet: PALETTE.violet,
};

function makeStars() {
  const random = createRandom(20261201);
  const stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({
      x: random.range(0, FIELD.width),
      y: random.range(0, 430),
      size: random.range(0.8, 2.4),
      twinkle: random.range(0, Math.PI * 2),
      speed: random.range(0.6, 2.2),
    });
  }
  return stars;
}

function makePines() {
  const random = createRandom(77);
  const trees = [];
  for (let i = 0; i < 14; i += 1) {
    trees.push({
      x: random.range(0, FIELD.width),
      height: random.range(60, 150),
      width: random.range(46, 80),
      far: i % 2 === 0,
    });
  }
  return trees;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = makeStars();
  const pines = makePines();
  let view = { scale: 1, ox: 0, oy: 0, w: FIELD.width, h: FIELD.height };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth || window.innerWidth;
    const ch = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    const scale = Math.min(cw / FIELD.width, ch / FIELD.height);
    view = {
      scale: scale * dpr,
      ox: (cw * dpr - FIELD.width * scale * dpr) / 2,
      oy: (ch * dpr - FIELD.height * scale * dpr) / 2,
      w: cw * dpr,
      h: ch * dpr,
    };
  }

  function drawPine(x, baseY, height, width, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x, baseY - height);
    ctx.lineTo(x - width / 2, baseY);
    ctx.lineTo(x + width / 2, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, baseY - height * 0.72);
    ctx.lineTo(x - width * 0.36, baseY - height * 0.28);
    ctx.lineTo(x + width * 0.36, baseY - height * 0.28);
    ctx.closePath();
    ctx.fill();
  }

  function drawSky(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const alpha = 0.45 + 0.55 * Math.abs(Math.sin(time * star.speed + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.shadowColor = PALETTE.moon;
    ctx.shadowBlur = 60;
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(930, 100, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(11, 16, 38, 0.55)';
    ctx.beginPath();
    ctx.arc(912, 86, 44, 0, Math.PI * 2);
    ctx.fill();
    for (const pine of pines) {
      drawPine(pine.x, GROUND_Y + 72, pine.height, pine.width, pine.far ? PALETTE.pineFar : PALETTE.pine);
    }
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, GROUND_Y, FIELD.width, FIELD.height - GROUND_Y);
    ctx.fillStyle = PALETTE.groundLine;
    ctx.fillRect(0, GROUND_Y, FIELD.width, 3);
  }

  function drawEmber(item, time) {
    const colour = COLOUR_OF[item.colour] || PALETTE.amber;
    const flicker = 1 + 0.12 * Math.sin(item.phase * 2 + time * 6);
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.shadowColor = colour;
    ctx.shadowBlur = 22;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, -item.radius * 1.25 * flicker);
    ctx.bezierCurveTo(item.radius * 0.95, -item.radius * 0.2, item.radius * 0.8, item.radius * 0.75, 0, item.radius * 0.9);
    ctx.bezierCurveTo(-item.radius * 0.8, item.radius * 0.75, -item.radius * 0.95, -item.radius * 0.2, 0, -item.radius * 1.25 * flicker);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-item.radius * 0.22, -item.radius * 0.1, item.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFlare(item, time) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(Math.sin(time * 2 + item.phase) * 0.2);
    ctx.shadowColor = PALETTE.flare;
    ctx.shadowBlur = 30;
    ctx.fillStyle = PALETTE.flare;
    const r = item.radius * (1 + 0.15 * Math.sin(time * 8));
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r * 1.5 : r * 0.45;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(angle) * rad, Math.sin(angle) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff8d6';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWisp(item, time) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.shadowColor = PALETTE.wisp;
    ctx.shadowBlur = 26;
    ctx.fillStyle = PALETTE.wisp;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * (1 + 0.1 * Math.sin(time * 5 + item.phase)), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius + 7 + 3 * Math.sin(time * 3), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCinder(item, time) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(Math.sin(item.phase) * 0.25);
    ctx.shadowColor = PALETTE.cinderRim;
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.cinder;
    ctx.beginPath();
    const r = item.radius;
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.85, -r * 0.3);
    ctx.lineTo(r * 0.6, r * 0.8);
    ctx.lineTo(-r * 0.5, r * 0.9);
    ctx.lineTo(-r * 0.9, -r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = PALETTE.cinderRim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.2);
    ctx.lineTo(0, r * 0.25);
    ctx.lineTo(r * 0.45, -r * 0.35);
    ctx.stroke();
    ctx.fillStyle = PALETTE.cinderRim;
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.35, 2.4, 0, Math.PI * 2);
    ctx.arc(r * 0.3, r * 0.1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawKeeper(x, time) {
    const cx = x + KEEPER.width / 2;
    const top = KEEPER.y;
    ctx.save();
    ctx.shadowColor = PALETTE.keeperGlow;
    ctx.shadowBlur = 34;
    ctx.fillStyle = PALETTE.keeperGlow;
    ctx.beginPath();
    ctx.ellipse(cx, top + 16, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = PALETTE.keeperBrass;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, top + 18, 34, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = PALETTE.keeperBrass;
    ctx.beginPath();
    ctx.moveTo(x + 6, top + 14);
    ctx.lineTo(x + KEEPER.width - 6, top + 14);
    ctx.lineTo(x + KEEPER.width - 14, top + KEEPER.height);
    ctx.lineTo(x + 14, top + KEEPER.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.keeperDark;
    ctx.fillRect(x + 14, top + 22, KEEPER.width - 28, 4);
    ctx.fillRect(x + 18, top + 32, KEEPER.width - 36, 4);
    ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
    ctx.beginPath();
    ctx.ellipse(cx, top + 8, 8 + 2 * Math.sin(time * 7), 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLanternIcon(x, y, lit) {
    ctx.save();
    ctx.translate(x, y);
    if (lit) {
      ctx.shadowColor = PALETTE.keeperGlow;
      ctx.shadowBlur = 10;
      ctx.fillStyle = PALETTE.keeperGlow;
    } else {
      ctx.fillStyle = '#3a3348';
    }
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = PALETTE.keeperBrass;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -2, 12, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(state, best) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.text;
    ctx.font = FONT.hudSmall;
    ctx.fillText(`WAVE ${state.wave}`, 28, 44);
    ctx.font = FONT.body;
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(`BEST ${best.toLocaleString('en-US')}`, 28, 74);

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = FONT.hud;
    ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 46);
    if (state.chain > 1) {
      const colour = COLOUR_OF[state.chainColour] || PALETTE.text;
      ctx.font = FONT.hudSmall;
      ctx.fillStyle = colour;
      ctx.fillText(`CHAIN x${state.chain} ${state.chainColour.toUpperCase()}`, FIELD.width / 2, 76);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(FIELD.width / 2 - 90, 86, 180, 7);
      ctx.fillStyle = colour;
      ctx.fillRect(FIELD.width / 2 - 90, 86, (180 * state.chain) / 8, 7);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = FONT.hudSmall;
    ctx.fillText('LIVES', FIELD.width - 28, 30);
    for (let i = 0; i < LIVES; i += 1) {
      drawLanternIcon(FIELD.width - 40 - i * 34, 52, i < state.lives);
    }
  }

  function drawFloaters(state) {
    ctx.textAlign = 'center';
    ctx.font = FONT.floater;
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawPanel(lines, title) {
    const width = 640;
    const height = 120 + lines.length * 38;
    const x = (FIELD.width - width) / 2;
    const y = 150;
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 18);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = FONT.big;
    ctx.fillText(title, FIELD.width / 2, y + 96);
    ctx.font = FONT.panel;
    lines.forEach((line, i) => {
      ctx.fillStyle = i === 0 ? PALETTE.keeperGlow : PALETTE.text;
      ctx.fillText(line, FIELD.width / 2, y + 150 + i * 38);
    });
  }

  function drawTitle(state, best) {
    // The sky and the drifting embers are already painted; the title text goes over them.
    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = PALETTE.keeperGlow;
    ctx.shadowBlur = 46;
    ctx.fillStyle = PALETTE.keeperGlow;
    ctx.font = FONT.title;
    ctx.fillText('EMBERFALL', FIELD.width / 2, 250);
    ctx.restore();
    ctx.fillStyle = PALETTE.text;
    ctx.font = FONT.body;
    ctx.fillText('Catch the falling embers. Dodge the cinders. Chain one colour to multiply.', FIELD.width / 2, 300);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = FONT.panel;
    ctx.fillText('← → or mouse to move · SHIFT to dash · golden flares are worth 50', FIELD.width / 2, 360);
    ctx.fillStyle = PALETTE.text;
    ctx.font = FONT.hud;
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 440);
    if (best > 0) {
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = FONT.body;
      ctx.fillText(`BEST SCORE ${best.toLocaleString('en-US')}`, FIELD.width / 2, 490);
    }
  }

  return {
    resize,
    draw(state, screen, best, time) {
      resize();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#070a18';
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
      if (state.shake > 0) {
        const mag = state.shake * 22;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      drawSky(time);
      for (const item of state.items) {
        if (!item.active) continue;
        if (item.kind === KIND_EMBER) drawEmber(item, time);
        else if (item.kind === KIND_FLARE) drawFlare(item, time);
        else if (item.kind === KIND_WISP) drawWisp(item, time);
        else drawCinder(item, time);
      }
      for (const p of state.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawKeeper(state.keeperX, time);
      drawFloaters(state);

      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
        return;
      }
      drawHud(state, best);
      if (state.banner > 0 && screen === SCREEN_PLAY) {
        ctx.textAlign = 'center';
        ctx.save();
        ctx.shadowColor = PALETTE.keeperGlow;
        ctx.shadowBlur = 30;
        ctx.fillStyle = PALETTE.text;
        ctx.font = FONT.big;
        ctx.fillText(state.bannerText, FIELD.width / 2, 330);
        ctx.restore();
        ctx.fillStyle = PALETTE.textDim;
        ctx.font = FONT.body;
        ctx.fillText('catch embers · dodge cinders', FIELD.width / 2, 380);
      }
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(7, 10, 24, 0.55)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        drawPanel(['Press P or SPACE to keep playing'], 'PAUSED');
      }
      if (screen === SCREEN_OVER) {
        ctx.fillStyle = 'rgba(7, 10, 24, 0.55)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        drawPanel([
          `FINAL SCORE  ${state.score.toLocaleString('en-US')}`,
          `Best  ${Math.max(best, state.score).toLocaleString('en-US')}   ·   Wave ${state.wave}   ·   ${state.caught} embers caught`,
          `Longest chain x${state.maxChain}   ·   ${state.flares} flares`,
          'Press SPACE for instant restart',
        ], 'GAME OVER');
      }
    },
  };
}
