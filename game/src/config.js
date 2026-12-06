// The Last Lighthouse Keeper — configuration and shared constants.
// One job: every number, colour and timing the game agrees on lives here.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Layout of the 1280x720 frame.
export const SCENE_W = 960; // painted scene, left
export const SCENE_H = 628; // scene height; inventory strip sits below it
export const INV_Y = 628;
export const INV_H = 92;
export const PANEL_X = 960; // right-hand HUD panel
export const PANEL_W = 320;

// Dusk / storm countdown. 100 is full daylight-dusk, 0 is the storm in darkness.
export const DUSK_START = 100;
export const DUSK_SECONDS = 360; // six minutes of play to light the lamp
export const DUSK_CHECKPOINT = 62; // dusk restored to this after a storm retry
export const DUSK_WARN_AT = 30; // meter turns red below this

// Scene ids.
export const SCENE_COTTAGE = 'cottage';
export const SCENE_STOREROOM = 'storeroom';
export const SCENE_LAMP = 'lamp';

// Item ids.
export const ITEM_KEY = 'key';
export const ITEM_LANTERN = 'lantern';
export const ITEM_OILCAN = 'oilcan';
export const ITEM_ROPE = 'rope';
export const ITEM_MATCHES = 'matches';

// Palette: a painted dusk on Gull Rock.
export const PALETTE = {
  skyTop: '#2b2350',
  skyMid: '#7a4a6e',
  skyLow: '#e08a4e',
  horizonGlow: '#f7c873',
  seaDeep: '#1d3557',
  seaLight: '#457b9d',
  cliff: '#3a2f45',
  cliffFar: '#4c3a5e',
  cottageStone: '#8d7d6b',
  cottageStoneDark: '#6b5d4f',
  thatch: '#a8763e',
  thatchDark: '#7d5627',
  wood: '#5d4127',
  woodDark: '#422c18',
  windowWarm: '#ffd27a',
  brass: '#d9a441',
  brassBright: '#f7c873',
  lampGlow: '#ffdf8a',
  panelBg: '#241d33',
  panelBg2: '#2e2544',
  panelLine: '#4a3d66',
  panelText: '#f2e9d8',
  panelMuted: '#b8a98f',
  ink: '#241d33',
  paper: '#f6ead2',
  danger: '#d64545',
  ok: '#7fb069',
};

// Deterministic random: mulberry32, so a seeded run paints the same frame.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Small helpers shared by the painters.
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}
