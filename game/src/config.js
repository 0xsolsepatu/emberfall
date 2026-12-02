// EMBERFALL tuning: one screen of numbers the rest of the game reads.
// The playfield is a fixed 1280x720 stage; the renderer scales it to the window.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const GROUND_Y = 648;
export const LIVES = 3;
export const BEST_KEY = 'emberfall-best-score';

// The keeper's lantern basket that slides along the ground line.
export const KEEPER = {
  width: 116,
  height: 46,
  y: GROUND_Y - 46,
  speed: 640,
  dashSpeed: 1500,
  dashSeconds: 0.16,
  dashCooldownSeconds: 0.9,
};

// What falls from the night sky.
export const EMBER = {
  radius: 13,
  basePoints: 10,
  fallMin: 150,
  fallMax: 210,
  colours: ['amber', 'teal', 'violet'],
};
export const FLARE = {
  radius: 16,
  points: 50,
  fall: 430,
  // A flare appears about this often, in seconds of play.
  everySeconds: 9,
};
export const WISP = {
  radius: 15,
  points: 25,
  fall: 120,
  drift: 90,
  everySeconds: 14,
};
export const CINDER = {
  radius: 14,
  fallMin: 190,
  fallMax: 260,
};

// A catch chain pays more the longer one colour keeps coming: x1 up to x8.
export const CHAIN_MAX = 8;
export const CHAIN_POINTS = { amber: 10, teal: 10, violet: 10 };

// How a wave is built: each wave is a list of spawn patterns, then a breather.
export const WAVE = {
  breatherSeconds: 2.2,
  // Base fall speed grows this much per wave; density grows this much per wave.
  speedPerWave: 16,
  densityPerWave: 0.12,
  emberGapSeconds: 0.6,
};

export const PALETTE = {
  skyTop: '#0b1026',
  skyMid: '#1b1440',
  skyLow: '#3a1c4d',
  ground: '#171029',
  groundLine: '#4a2b5e',
  moon: '#f5e9c8',
  star: '#dfe8ff',
  pine: '#0d1a24',
  pineFar: '#14283a',
  keeperBrass: '#e8a33d',
  keeperGlow: '#ffb84d',
  keeperDark: '#7a4d16',
  amber: '#ffb02e',
  teal: '#2ee6c8',
  violet: '#b678ff',
  flare: '#ffe066',
  wisp: '#a8d8ff',
  cinder: '#3a3230',
  cinderRim: '#ff5a3c',
  text: '#f7f2e6',
  textDim: '#b9aed6',
  danger: '#ff5a3c',
  panel: 'rgba(12, 8, 28, 0.82)',
  panelEdge: '#6b4fa1',
};

export const FONT = {
  hud: '700 34px Georgia, "Times New Roman", serif',
  hudSmall: '700 22px Georgia, "Times New Roman", serif',
  big: '900 84px Georgia, "Times New Roman", serif',
  title: '900 96px Georgia, "Times New Roman", serif',
  panel: '700 30px Georgia, "Times New Roman", serif',
  body: '400 24px Georgia, "Times New Roman", serif',
  floater: '700 26px Georgia, "Times New Roman", serif',
};
