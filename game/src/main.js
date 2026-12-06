// The Last Lighthouse Keeper — boot and game loop.
// One job: read ?shot=, build the state (staged or fresh), run the frame
// loop, drain the dusk meter in real play, and restart on R.

import { CANVAS_W, CANVAS_H, DUSK_SECONDS } from './config.js';
import { createState, tickDusk } from './puzzle.js';
import { stateForShot } from './shots.js';
import { drawFrame } from './render.js';
import { createInput } from './input.js';
import { startLampHum } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

let state;
let shotMode = false;
if (shot) {
  const staged = stateForShot(shot);
  if (staged) {
    state = staged;
    shotMode = true;
  }
}
if (!state) state = createState();

const input = createInput(state, canvas, () => {
  render(performance.now() / 1000);
  announce();
});

window.addEventListener('keeper-restart', () => {
  state = createState();
  state.started = true;
  render(performance.now() / 1000);
  announce();
});

function announce() {
  if (!statusEl) return;
  const scene = state.scene;
  const items = state.inventory.items.join(', ') || 'nothing';
  statusEl.textContent = `The Last Lighthouse Keeper. Scene: ${scene}. ` +
    `Satchel: ${items}. Dusk ${Math.round(state.dusk)} percent. ${state.toast || ''}`;
}

// Fixed time in shot mode so a screenshot is deterministic; live time in play.
function frameTime() {
  if (shotMode) return 2.5;
  return performance.now() / 1000;
}

let last = performance.now();
let humStarted = false;

function render(t) {
  drawFrame(ctx, state, t, {
    seed,
    hoveredId: input.hoveredId,
    showLabels: shotMode,
  });
}

function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotMode && state.started && !state.flags.won) {
    tickDusk(state, dt);
  }
  if (state.flags.lampLit && !humStarted) {
    humStarted = true;
    startLampHum();
  }
  render(frameTime());
  requestAnimationFrame(loop);
}

render(frameTime());
announce();
requestAnimationFrame(loop);
