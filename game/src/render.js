// The Last Lighthouse Keeper — rendering.
// One job: paint everything on the 1280x720 canvas with procedural art
// only (gradients, layered silhouettes, rain, lamp glow). No images, no
// fonts fetched, no text baked into the art except in-game dialogue and
// UI labels. Every scene, character, hotspot, HUD panel and overlay.

import {
  CANVAS_W, CANVAS_H, SCENE_W, SCENE_H, INV_Y, INV_H, PANEL_X, PANEL_W,
  PALETTE, clamp, lerp, mulberry32, formatTime,
} from './config.js';
import { sceneData, visibleHotspots } from './scenes.js';
import { objectives, journalLines, cluesFound } from './puzzle.js';
import { displayName, ITEM_DEFS } from './inventory.js';
import { ITEM_KEY, ITEM_LANTERN, ITEM_OILCAN, ITEM_ROPE, ITEM_MATCHES } from './config.js';

// --- Small drawing helpers -------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pill(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function speckles(ctx, rng, x, y, w, h, n, color, alpha) {
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const px = x + rng() * w;
    const py = y + rng() * h;
    const s = 1 + rng() * 2.5;
    ctx.fillRect(px, py, s, s);
  }
  ctx.globalAlpha = 1;
}

// --- Characters ------------------------------------------------------------
// Maren: 68, grey bun, rust-red shawl over a dark teal cloak. Bram: old
// sailor, white beard, navy coat, flat cap. Both read by silhouette.

export function drawMaren(ctx, x, y, s, opts = {}) {
  const lit = opts.lantern === true;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // cloak
  ctx.fillStyle = '#274b52';
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.quadraticCurveTo(-34, -70, -18, -96);
  ctx.lineTo(18, -96);
  ctx.quadraticCurveTo(34, -70, 26, 0);
  ctx.closePath();
  ctx.fill();
  // shawl
  ctx.fillStyle = '#a34a2e';
  ctx.beginPath();
  ctx.moveTo(-22, -92);
  ctx.quadraticCurveTo(0, -104, 22, -92);
  ctx.lineTo(16, -66);
  ctx.quadraticCurveTo(0, -74, -16, -66);
  ctx.closePath();
  ctx.fill();
  // head + bun
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -112, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfc8bd';
  ctx.beginPath();
  ctx.arc(0, -124, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -128, 7, 0, Math.PI * 2);
  ctx.fill();
  // face: eyes, kind lines
  ctx.fillStyle = '#241d33';
  ctx.fillRect(-7, -114, 3, 3);
  ctx.fillRect(4, -114, 3, 3);
  ctx.strokeStyle = 'rgba(36,29,51,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -106, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // arm holding the lantern out, when she carries it
  if (lit) {
    ctx.strokeStyle = '#274b52';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(16, -80);
    ctx.lineTo(40, -62);
    ctx.stroke();
    drawLanternIcon(ctx, 48, -58, 26, true);
  }
  ctx.restore();
}

export function drawBram(ctx, x, y, s, opts = {}) {
  const waving = opts.waving === true;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 36, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // navy coat
  ctx.fillStyle = '#26355e';
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.quadraticCurveTo(-36, -72, -20, -100);
  ctx.lineTo(20, -100);
  ctx.quadraticCurveTo(36, -72, 28, 0);
  ctx.closePath();
  ctx.fill();
  // coat buttons + collar
  ctx.fillStyle = PALETTE.brassBright;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, -84 + i * 18, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath();
  ctx.moveTo(-14, -98);
  ctx.lineTo(0, -88);
  ctx.lineTo(14, -98);
  ctx.lineTo(10, -104);
  ctx.lineTo(-10, -104);
  ctx.closePath();
  ctx.fill();
  // head, beard, cap
  ctx.fillStyle = '#d9a986';
  ctx.beginPath();
  ctx.arc(0, -116, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e4da';
  ctx.beginPath();
  ctx.arc(0, -104, 13, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#26355e';
  ctx.beginPath();
  ctx.arc(0, -126, 15, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-17, -128, 34, 5);
  // eyes
  ctx.fillStyle = '#241d33';
  ctx.fillRect(-7, -118, 3, 3);
  ctx.fillRect(4, -118, 3, 3);
  // arms: one raised in a wave, or both at his sides
  ctx.strokeStyle = '#26355e';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  if (waving) {
    ctx.beginPath();
    ctx.moveTo(18, -88);
    ctx.quadraticCurveTo(44, -108, 46, -138);
    ctx.stroke();
    ctx.fillStyle = '#d9a986';
    ctx.beginPath();
    ctx.arc(46, -142, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-18, -88);
    ctx.lineTo(-30, -58);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, -88);
    ctx.lineTo(30, -58);
    ctx.stroke();
  }
  ctx.restore();
}

// --- Item icons (procedural, drawn in the inventory strip) ------------------

export function drawItemIcon(ctx, itemId, cx, cy, size, flags) {
  const s = size / 64;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineWidth = 2;
  if (itemId === ITEM_KEY) {
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(-10, -8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-10, -8, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#241d33';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, -8);
    ctx.lineTo(20, -8);
    ctx.lineTo(20, -2);
    ctx.lineTo(14, -2);
    ctx.lineTo(14, 2);
    ctx.lineTo(20, 2);
    ctx.lineTo(20, 8);
    ctx.lineTo(14, 8);
    ctx.lineTo(14, -8);
    ctx.stroke();
  } else if (itemId === ITEM_LANTERN) {
    drawLanternIcon(ctx, 0, 0, 40, flags.lanternFilled);
  } else if (itemId === ITEM_OILCAN) {
    ctx.fillStyle = '#8c3b2e';
    roundRect(ctx, -18, -12, 36, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#6e2c22';
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(26, -20);
    ctx.lineTo(30, -16);
    ctx.lineTo(18, -2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(-6, -12, 10, Math.PI, 0);
    ctx.stroke();
  } else if (itemId === ITEM_ROPE) {
    ctx.strokeStyle = '#b98d4f';
    ctx.lineWidth = 5;
    for (const r of [18, 12, 6]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a6a35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.quadraticCurveTo(28, -14, 22, -24);
    ctx.stroke();
  } else if (itemId === ITEM_MATCHES) {
    ctx.fillStyle = '#3d6b4f';
    roundRect(ctx, -16, -12, 32, 26, 3);
    ctx.fill();
    ctx.fillStyle = '#f6ead2';
    roundRect(ctx, -16, -12, 32, 9, 3);
    ctx.fill();
    ctx.fillStyle = '#241d33';
    ctx.font = 'bold 8px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('STORM', 0, -5);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 18);
    ctx.lineTo(-8, 4);
    ctx.moveTo(8, 18);
    ctx.lineTo(8, 4);
    ctx.stroke();
    ctx.fillStyle = '#d64545';
    ctx.beginPath();
    ctx.arc(-8, 2, 3, 0, Math.PI * 2);
    ctx.arc(8, 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLanternIcon(ctx, cx, cy, size, filled) {
  const s = size / 40;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (filled) glow(ctx, 0, 2, 26, 'rgba(255,210,122,0.9)', 0.9);
  ctx.strokeStyle = '#3a2f1d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -12, 8, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#2e2620';
  roundRect(ctx, -12, -10, 24, 6, 2);
  ctx.fill();
  roundRect(ctx, -12, 12, 24, 5, 2);
  ctx.fill();
  ctx.fillStyle = filled ? '#ffd27a' : '#7a6a55';
  roundRect(ctx, -10, -4, 20, 16, 3);
  ctx.fill();
  ctx.strokeStyle = '#2e2620';
  ctx.strokeRect(-10, -4, 20, 16);
  if (filled) {
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(0, 4, 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- Skies, sea, rain ---------------------------------------------------------

function drawSky(ctx, rng, t, dusk) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(0.85, PALETTE.skyLow);
  g.addColorStop(1, PALETTE.horizonGlow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  // early stars
  ctx.fillStyle = '#f2e9d8';
  for (let i = 0; i < 40; i++) {
    const x = rng() * SCENE_W;
    const y = rng() * 170;
    ctx.globalAlpha = 0.25 + rng() * 0.5;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // low sun sinking into the sea, clear of Bram's head and the cottage
  const sunY = lerp(300, 380, 1 - dusk / 100);
  glow(ctx, 870, sunY, 150, 'rgba(247,200,115,0.55)', 0.8);
  ctx.fillStyle = '#f7c873';
  ctx.beginPath();
  ctx.arc(870, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  // the fleet out on the grey water, waiting for the light
  for (const [bx, by, s] of [[130, 372, 1], [195, 384, 0.8], [255, 368, 0.65]]) {
    ctx.fillStyle = '#241d33';
    ctx.beginPath();
    ctx.moveTo(bx - 18 * s, by);
    ctx.lineTo(bx + 18 * s, by);
    ctx.lineTo(bx + 10 * s, by + 7 * s);
    ctx.lineTo(bx - 10 * s, by + 7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(bx, by - 2);
    ctx.lineTo(bx, by - 22 * s);
    ctx.lineTo(bx + 12 * s, by - 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSea(ctx, y, w, rng) {
  const g = ctx.createLinearGradient(0, y, 0, y + 90);
  g.addColorStop(0, PALETTE.seaLight);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, y, w, 90);
  ctx.strokeStyle = 'rgba(247,200,115,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const wy = y + 12 + i * 11;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const yy = wy + Math.sin(x / 40 + i * 2) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawRain(ctx, rng, t, count, area) {
  ctx.strokeStyle = 'rgba(200,220,255,0.5)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < count; i++) {
    const x = rng() * area.w + area.x;
    const speed = 420 + rng() * 160;
    const y = area.y + ((rng() * area.h + t * speed) % area.h);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 18);
    ctx.stroke();
  }
}

// --- Scenes ------------------------------------------------------------------

function drawCottage(ctx, state, t, rng) {
  drawSky(ctx, rng, t, state.dusk);
  drawSea(ctx, 330, SCENE_W, rng);
  // far cliff + lighthouse silhouette across the bay
  ctx.fillStyle = PALETTE.cliffFar;
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.quadraticCurveTo(120, 280, 260, 350);
  ctx.lineTo(260, 380);
  ctx.lineTo(0, 380);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241d33';
  ctx.fillRect(196, 218, 16, 132);
  ctx.fillRect(188, 200, 32, 20);
  glow(ctx, 204, 210, 26, 'rgba(255,210,122,0.9)', 0.9);
  ctx.fillStyle = PALETTE.windowWarm;
  ctx.fillRect(198, 206, 12, 8);
  // ground hill
  ctx.fillStyle = '#4a3a2e';
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.quadraticCurveTo(480, 360, SCENE_W, 430);
  ctx.lineTo(SCENE_W, SCENE_H);
  ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d4a38';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(480, 420, SCENE_W, 480);
  ctx.lineTo(SCENE_W, SCENE_H);
  ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  ctx.fill();
  speckles(ctx, rng, 0, 430, SCENE_W, 190, 260, '#2e241a', 0.25);
  // winding path
  ctx.fillStyle = '#8d7d6b';
  ctx.beginPath();
  ctx.moveTo(430, SCENE_H);
  ctx.quadraticCurveTo(520, 520, 560, 470);
  ctx.quadraticCurveTo(590, 440, 610, 430);
  ctx.lineTo(650, 430);
  ctx.quadraticCurveTo(620, 470, 600, 540);
  ctx.quadraticCurveTo(580, 600, 620, SCENE_H);
  ctx.closePath();
  ctx.fill();
  // the cottage
  const cx = 520;
  const cy = 300;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx + 60, 468, 190, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // stone walls (wide enough for two windows and the door side by side)
  ctx.fillStyle = PALETTE.cottageStone;
  ctx.fillRect(cx - 165, cy + 40, 330, 128);
  ctx.fillStyle = PALETTE.cottageStoneDark;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 0) ctx.fillRect(cx - 165 + c * 41, cy + 44 + r * 32, 37, 3);
    }
  }
  // thatch roof: a full gable, not a thin arch
  ctx.fillStyle = PALETTE.thatch;
  ctx.beginPath();
  ctx.moveTo(cx - 185, cy + 56);
  ctx.lineTo(cx, cy - 78);
  ctx.lineTo(cx + 185, cy + 56);
  ctx.lineTo(cx + 150, cy + 56);
  ctx.lineTo(cx, cy - 42);
  ctx.lineTo(cx - 150, cy + 56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.thatchDark;
  ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i++) {
    const t0 = i / 4;
    const edgeX = cx + t0 * 175;
    const edgeY = cy + 56 - (1 - Math.abs(t0)) * 134;
    ctx.beginPath();
    ctx.moveTo(edgeX, edgeY);
    ctx.lineTo(cx + i * 36, cy + 54);
    ctx.stroke();
  }
  // chimney + smoke
  ctx.fillStyle = '#6b5d4f';
  ctx.fillRect(cx + 105, cy - 46, 26, 70);
  ctx.fillStyle = 'rgba(240,235,220,0.5)';
  for (let i = 0; i < 4; i++) {
    const sy = cy - 60 - i * 16 - ((t * 12 + i * 30) % 30);
    ctx.beginPath();
    ctx.arc(cx + 118 + Math.sin(i * 2 + t) * 8, sy, 7 + i * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // warm windows (left of the door, right of the door — never on it)
  for (const wx of [cx - 118, cx + 122]) {
    ctx.fillStyle = '#3a2f1d';
    ctx.fillRect(wx - 4, cy + 78, 52, 56);
    ctx.fillStyle = PALETTE.windowWarm;
    ctx.fillRect(wx, cy + 82, 44, 48);
    ctx.fillStyle = '#3a2f1d';
    ctx.fillRect(wx + 20, cy + 82, 4, 48);
    ctx.fillRect(wx, cy + 104, 44, 4);
    glow(ctx, wx + 22, cy + 106, 46, 'rgba(255,210,122,0.5)', 0.6);
  }
  // door (the storeroom door, under the cottage eave)
  const doorOpen = state.flags.storeroomUnlocked;
  ctx.fillStyle = '#3a2f1d';
  ctx.fillRect(cx + 42, cy + 66, 62, 102);
  ctx.fillStyle = doorOpen ? '#1d1420' : PALETTE.wood;
  ctx.fillRect(cx + 46, cy + 70, 54, 98);
  ctx.fillStyle = PALETTE.woodDark;
  for (let i = 0; i < 3; i++) ctx.fillRect(cx + 46, cy + 92 + i * 28, 54, 3);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(cx + 92, cy + 122, 4, 0, Math.PI * 2);
  ctx.fill();
  if (doorOpen) {
    ctx.fillStyle = 'rgba(255,210,122,0.35)';
    ctx.beginPath();
    ctx.moveTo(cx + 46, cy + 168);
    ctx.lineTo(cx + 100, cy + 168);
    ctx.lineTo(cx + 128, cy + 210);
    ctx.lineTo(cx + 18, cy + 210);
    ctx.closePath();
    ctx.fill();
  }
  // key hook on the wall beside the door (when the key is still there)
  if (!state.flags.keyTaken) {
    ctx.strokeStyle = '#2e2620';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 128, cy + 62);
    ctx.lineTo(cx + 128, cy + 76);
    ctx.stroke();
    glow(ctx, cx + 128, cy + 84, 22, 'rgba(247,200,115,0.7)', 0.7);
    drawItemIcon(ctx, ITEM_KEY, cx + 128, cy + 86, 30, state.flags);
  }
  // table with the oil lantern
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(238, 452, 120, 10);
  ctx.fillRect(248, 462, 8, 46);
  ctx.fillRect(340, 462, 8, 46);
  if (!state.flags.lanternTaken) {
    glow(ctx, 298, 432, 34, 'rgba(255,210,122,0.45)', 0.5);
    drawLanternIcon(ctx, 298, 430, 44, false);
  }
  // grass tufts
  ctx.strokeStyle = '#3a2f22';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const gx = rng() * SCENE_W;
    const gy = 500 + rng() * 120;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 3, gy - 10);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 3, gy - 12);
    ctx.stroke();
  }
  // characters
  const maren = state.marenAt ?? sceneData(state.scene).marenAt;
  drawMaren(ctx, maren.x, maren.y, 1.05, { lantern: state.flags.lanternTaken });
  const bram = sceneData(state.scene).bramAt;
  if (bram) drawBram(ctx, bram.x, bram.y, 1.1, { waving: state.flags.lampLit });
}

function drawStoreroom(ctx, state, t, rng) {
  // dark stone interior, warmed by the hanging lamp
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, '#241a33');
  g.addColorStop(0.6, '#38304a');
  g.addColorStop(1, '#2c2338');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  // arched ceiling beams
  ctx.fillStyle = '#1c1429';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(480, 120, SCENE_W, 0);
  ctx.lineTo(SCENE_W, 90);
  ctx.quadraticCurveTo(480, 210, 0, 90);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,200,115,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 92);
  ctx.quadraticCurveTo(480, 212, SCENE_W, 92);
  ctx.stroke();
  ctx.fillStyle = '#4a3a28';
  for (const bx of [140, 480, 820]) {
    ctx.fillRect(bx - 12, 60, 24, 130);
  }
  // stone wall courses
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 6; r++) {
    ctx.beginPath();
    ctx.moveTo(0, 200 + r * 52);
    ctx.lineTo(SCENE_W, 200 + r * 52);
    ctx.stroke();
  }
  speckles(ctx, rng, 0, 180, SCENE_W, 300, 300, '#0e0a16', 0.4);
  // floor
  ctx.fillStyle = '#33291f';
  ctx.fillRect(0, 500, SCENE_W, SCENE_H - 500);
  ctx.fillStyle = '#2a2118';
  for (let i = 0; i < 8; i++) ctx.fillRect(0, 510 + i * 15, SCENE_W, 3);
  // hanging lamp glow + a pool of warm light on the floor
  glow(ctx, 480, 165, 200, 'rgba(255,210,122,0.4)', 0.75);
  glow(ctx, 480, 520, 180, 'rgba(255,210,122,0.22)', 0.6);
  ctx.strokeStyle = '#171022';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(480, 60);
  ctx.lineTo(480, 142);
  ctx.stroke();
  drawLanternIcon(ctx, 480, 162, 40, true);
  // wall shelf with jars and a coiled spare line, right wall
  ctx.fillStyle = '#4a3a28';
  ctx.fillRect(700, 268, 150, 10);
  ctx.fillStyle = '#5d4a38';
  for (const [jx, jw, jh, jc] of [[716, 26, 34, '#7a4a6e'], [752, 22, 28, '#457b9d'], [786, 26, 36, '#8c5a2e']]) {
    ctx.fillStyle = jc;
    roundRect(ctx, jx, 268 - jh, jw, jh, 5);
    ctx.fill();
  }
  // stairs up (left) to the lamp room
  ctx.fillStyle = '#4a3d2c';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(60 + i * 4, 430 - i * 26, 110 - i * 6, 24);
  }
  ctx.fillStyle = '#1d1420';
  ctx.fillRect(60, 290, 110, 16);
  // oil barrel
  ctx.fillStyle = '#5d3a24';
  ctx.beginPath();
  ctx.ellipse(300, 470, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(248, 380, 104, 90);
  ctx.beginPath();
  ctx.ellipse(300, 380, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e1c10';
  ctx.fillRect(248, 402, 104, 8);
  ctx.fillRect(248, 440, 104, 8);
  ctx.fillStyle = '#1d3557';
  ctx.beginPath();
  ctx.ellipse(300, 380, 40, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!state.flags.oilTaken) {
    glow(ctx, 300, 380, 44, 'rgba(255,210,122,0.6)', 0.6);
    drawItemIcon(ctx, ITEM_OILCAN, 300, 350, 44, state.flags);
  }
  // rope coil on a hook
  ctx.strokeStyle = '#2e2620';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(640, 300);
  ctx.lineTo(640, 330);
  ctx.stroke();
  if (!state.flags.ropeTaken) {
    glow(ctx, 640, 430, 40, 'rgba(255,210,122,0.5)', 0.5);
    drawItemIcon(ctx, ITEM_ROPE, 640, 430, 56, state.flags);
  } else {
    ctx.strokeStyle = '#3a2f1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(640, 330);
    ctx.lineTo(640, 380);
    ctx.stroke();
  }
  // rusted chest
  ctx.fillStyle = '#4a2c1a';
  roundRect(ctx, 740, 420, 130, 70, 8);
  ctx.fill();
  ctx.fillStyle = '#5d3a24';
  roundRect(ctx, 740, 420, 130, 26, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(798, 430, 14, 34);
  ctx.beginPath();
  ctx.arc(805, 430, 8, 0, Math.PI * 2);
  ctx.fill();
  if (state.flags.chestOpened) {
    ctx.fillStyle = '#f6ead2';
    ctx.save();
    ctx.translate(805, 400);
    ctx.rotate(-0.25);
    ctx.fillRect(-22, -14, 44, 28);
    ctx.restore();
  }
  // back door to the cottage (right)
  ctx.fillStyle = '#3a2f1d';
  ctx.fillRect(868, 300, 60, 110);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(874, 306, 48, 104);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(912, 360, 4, 0, Math.PI * 2);
  ctx.fill();
  // barrels and crates, background
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(880, 430, 60, 60);
  ctx.fillRect(120, 440, 70, 50);
  // a small spare barrel below the stairs, and straw on the floor
  ctx.fillStyle = '#5d3a24';
  ctx.beginPath();
  ctx.ellipse(120, 470, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(94, 430, 52, 40);
  ctx.beginPath();
  ctx.ellipse(120, 430, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  speckles(ctx, rng, 0, 505, SCENE_W, 110, 180, '#c9a86a', 0.2);
  // braided rug where Maren stands
  ctx.strokeStyle = '#6b4a2e';
  ctx.lineWidth = 4;
  for (const r of [64, 48, 32]) {
    ctx.beginPath();
    ctx.ellipse(330, 545, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Maren at the barrel
  const maren = state.marenAt ?? sceneData(state.scene).marenAt;
  drawMaren(ctx, maren.x, maren.y, 1.05, { lantern: state.flags.lanternTaken });
}

function drawLampRoom(ctx, state, t, rng) {
  const lit = state.flags.lampLit;
  // round tower room
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, lit ? '#3a2a4a' : '#1c1626');
  g.addColorStop(1, lit ? '#5d3a4a' : '#241c2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  // curved wall ribs
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 6;
  for (const rx of [120, 300, 660, 840]) {
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.quadraticCurveTo(rx + (rx < 480 ? -30 : 30), 300, rx, SCENE_H);
    ctx.stroke();
  }
  // floor
  ctx.fillStyle = '#3d3125';
  ctx.beginPath();
  ctx.ellipse(480, 560, 400, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33291f';
  ctx.beginPath();
  ctx.ellipse(480, 560, 360, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  // storm window: rain-lashed glass over the sea
  ctx.fillStyle = '#0e1626';
  roundRect(ctx, 690, 150, 220, 260, 12);
  ctx.fill();
  const wg = ctx.createLinearGradient(690, 150, 910, 410);
  wg.addColorStop(0, '#2b3a55');
  wg.addColorStop(0.6, '#1d3557');
  wg.addColorStop(1, '#e08a4e');
  ctx.fillStyle = wg;
  roundRect(ctx, 698, 158, 204, 244, 10);
  ctx.fill();
  ctx.fillStyle = '#457b9d';
  ctx.fillRect(698, 330, 204, 72);
  ctx.strokeStyle = 'rgba(247,200,115,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(700, 350 + i * 14);
    ctx.quadraticCurveTo(800, 344 + i * 14, 900, 352 + i * 14);
    ctx.stroke();
  }
  // window mullions
  ctx.fillStyle = '#171022';
  ctx.fillRect(794, 158, 12, 244);
  ctx.fillRect(698, 272, 204, 12);
  drawRain(ctx, rng, t, 60, { x: 698, y: 158, w: 204, h: 244 });
  // the great lamp: pedestal, brass body, lens above
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(440, 470, 80, 60);
  ctx.fillStyle = '#5d4a38';
  ctx.fillRect(420, 460, 120, 14);
  // brass lens rings
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(480, 200, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(480, 200, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(480, 200, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = lit ? '#fff3c4' : '#8fa3b8';
  ctx.beginPath();
  ctx.arc(480, 200, 28, 0, Math.PI * 2);
  ctx.fill();
  // lamp glass housing: a brass-framed dome with a wick inside
  ctx.fillStyle = '#2e2620';
  ctx.beginPath();
  ctx.moveTo(428, 392);
  ctx.lineTo(428, 340);
  ctx.quadraticCurveTo(428, 300, 480, 300);
  ctx.quadraticCurveTo(532, 300, 532, 340);
  ctx.lineTo(532, 392);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = lit ? '#ffe9a8' : '#6a7d8c';
  ctx.beginPath();
  ctx.moveTo(440, 388);
  ctx.lineTo(440, 344);
  ctx.quadraticCurveTo(440, 312, 480, 312);
  ctx.quadraticCurveTo(520, 312, 520, 344);
  ctx.lineTo(520, 388);
  ctx.closePath();
  ctx.fill();
  // wick + burner
  ctx.fillStyle = '#2e2620';
  ctx.fillRect(472, 368, 16, 24);
  if (!lit) {
    ctx.fillStyle = '#e8e0cc';
    ctx.fillRect(476, 352, 8, 18);
  }
  if (lit) {
    glow(ctx, 480, 345, 260, 'rgba(255,210,122,0.85)', 0.9);
    glow(ctx, 480, 345, 120, 'rgba(255,240,190,0.9)', 1);
    // flame
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(480, 318);
    ctx.quadraticCurveTo(496, 340, 480, 362);
    ctx.quadraticCurveTo(464, 340, 480, 318);
    ctx.fill();
    // beam sweeping out over the sea
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(480, 345);
    ctx.lineTo(960, 210 + Math.sin(t * 0.4) * 40);
    ctx.lineTo(960, 330 + Math.sin(t * 0.4) * 40);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // stairs down (left)
  ctx.fillStyle = '#4a3d2c';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(70 + i * 4, 520 - i * 22, 90 - i * 6, 20);
  }
  // Maren at the lamp
  const maren = state.marenAt ?? sceneData(state.scene).marenAt;
  drawMaren(ctx, maren.x, maren.y, 1.05, { lantern: state.flags.lanternTaken });
}

// --- Hotspots ----------------------------------------------------------------

function drawHotspots(ctx, state, t, hoveredId, showLabels) {
  const hotspots = visibleHotspots(state.scene, state.flags);
  const pulse = 0.55 + 0.45 * Math.sin(t * 3);
  for (const h of hotspots) {
    const hovered = h.id === hoveredId;
    const r = h.r;
    // pulsing golden ring
    ctx.strokeStyle = hovered ? '#ffe9a8' : `rgba(247,200,115,${0.55 + pulse * 0.45})`;
    ctx.lineWidth = hovered ? 4 : 3;
    ctx.beginPath();
    ctx.arc(h.x, h.y, r * (0.82 + pulse * 0.08), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = hovered ? '#ffe9a8' : `rgba(247,200,115,${0.5 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.arc(h.x, h.y - r * 0.55, 4, 0, Math.PI * 2);
    ctx.fill();
    // label pill, always on in staged shots, on hover in play
    if (showLabels || hovered) {
      const text = hovered ? h.verb : h.label;
      ctx.font = 'bold 15px Georgia, serif';
      const w = ctx.measureText(text).width + 26;
      const lx = clamp(h.x - w / 2, 8, SCENE_W - w - 8);
      const ly = h.y - r - 34;
      pill(ctx, lx, ly, w, 26, hovered ? 'rgba(36,29,51,0.92)' : 'rgba(36,29,51,0.78)', PALETTE.brass);
      ctx.fillStyle = hovered ? '#ffe9a8' : PALETTE.paper;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, lx + w / 2, ly + 14);
    }
  }
}

// --- Dialogue bubble -----------------------------------------------------------

function drawDialogue(ctx, state) {
  const d = state.dialogue;
  if (!d) return;
  // The bubble rides at the TOP of the scene, under the chapter banner, so
  // it never hides the characters, the door, or a hotspot ring below.
  const bx = 90;
  const bw = SCENE_W - 180;
  ctx.font = '16px Georgia, serif';
  const lines = wrapText(ctx, d.text, bw - 110);
  const bh = 34 + lines.length * 22 + 12;
  const by = 56;
  ctx.fillStyle = 'rgba(246,234,210,0.97)';
  roundRect(ctx, bx, by, bw, bh, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  // tail pointing down toward whoever is speaking
  const tailX = d.speaker.startsWith('Bram')
    ? 790
    : (state.marenAt?.x ?? sceneData(state.scene).marenAt.x);
  ctx.beginPath();
  ctx.moveTo(tailX - 14, by + bh - 2);
  ctx.lineTo(tailX, by + bh + 16);
  ctx.lineTo(tailX + 14, by + bh - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8c3b2e';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(d.speaker.toUpperCase(), bx + 20, by + 24);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '16px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, bx + 20, by + 50 + i * 22));
}

// --- HUD: right panel -----------------------------------------------------------

function drawPanel(ctx, state) {
  ctx.fillStyle = PALETTE.panelBg;
  ctx.fillRect(PANEL_X, 0, PANEL_W, CANVAS_H);
  ctx.fillStyle = PALETTE.panelBg2;
  ctx.fillRect(PANEL_X, 0, PANEL_W, 118);
  ctx.fillStyle = PALETTE.panelLine;
  ctx.fillRect(PANEL_X, 118, PANEL_W, 2);
  // keeper portrait: painted bust in a brass ring
  const px = PANEL_X + 52;
  const py = 60;
  ctx.fillStyle = '#7a4a6e';
  ctx.beginPath();
  ctx.arc(px, py, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, 36, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(px, py + 8);
  ctx.scale(0.42, 0.42);
  drawMaren(ctx, 0, 30, 1, { lantern: false });
  ctx.restore();
  ctx.fillStyle = PALETTE.panelText;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAREN', PANEL_X + 104, 52);
  ctx.fillStyle = PALETTE.panelMuted;
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Keeper of Gull Rock', PANEL_X + 104, 74);
  ctx.fillText('Age 68 · Last keeper', PANEL_X + 104, 94);
  // dusk meter
  const my = 150;
  ctx.fillStyle = PALETTE.panelText;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('DUSK', PANEL_X + 20, my);
  ctx.fillStyle = state.dusk < 30 ? PALETTE.danger : PALETTE.panelMuted;
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.dusk < 30 ? 'THE STORM IS HERE' : 'Light the lamp before dark', PANEL_X + PANEL_W - 20, my);
  ctx.textAlign = 'left';
  const barX = PANEL_X + 20;
  const barW = PANEL_W - 40;
  ctx.fillStyle = '#171022';
  roundRect(ctx, barX, my + 10, barW, 16, 8);
  ctx.fill();
  const dg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  dg.addColorStop(0, '#e08a4e');
  dg.addColorStop(0.5, '#f7c873');
  dg.addColorStop(1, '#7a4a6e');
  ctx.fillStyle = dg;
  const dw = Math.max(0, (state.dusk / 100) * barW);
  if (dw > 4) {
    roundRect(ctx, barX, my + 10, dw, 16, 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.panelMuted;
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`Dusk ${Math.round(state.dusk)}% · ${formatTime(state.elapsed)} played`, barX, my + 44);
  // objectives
  let y = my + 78;
  ctx.fillStyle = PALETTE.panelText;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('KEEPER\u2019S TASKS', PANEL_X + 20, y);
  y += 22;
  ctx.font = '13px Georgia, serif';
  for (const o of objectives(state)) {
    ctx.fillStyle = o.done ? PALETTE.ok : PALETTE.brassBright;
    ctx.beginPath();
    ctx.arc(PANEL_X + 28, y - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241d33';
    ctx.font = 'bold 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(o.done ? '\u2713' : '\u2022', PANEL_X + 28, y - 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = o.done ? PALETTE.panelMuted : PALETTE.panelText;
    ctx.font = '13px Georgia, serif';
    const lines = wrapText(ctx, o.text, PANEL_W - 64);
    lines.forEach((line, i) => {
      ctx.fillText(line, PANEL_X + 44, y + i * 16);
    });
    y += lines.length * 16 + 6;
  }
  // journal
  y += 8;
  ctx.fillStyle = PALETTE.panelLine;
  ctx.fillRect(PANEL_X + 20, y, PANEL_W - 40, 1);
  y += 24;
  ctx.fillStyle = PALETTE.panelText;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('JOURNAL', PANEL_X + 20, y);
  y += 20;
  const lines = journalLines(state);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = PALETTE.panelMuted;
  if (lines.length === 0) {
    ctx.fillText('Nothing yet. Talk to Bram.', PANEL_X + 20, y);
  } else {
    for (const line of lines.slice(-3)) {
      const wrapped = wrapText(ctx, line, PANEL_W - 40);
      for (const wline of wrapped) {
        ctx.fillText(wline, PANEL_X + 20, y);
        y += 16;
      }
      y += 4;
    }
  }
  // controls footer
  ctx.fillStyle = PALETTE.panelMuted;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Click · Tab cycle · 1\u20139 satchel', PANEL_X + 20, CANVAS_H - 34);
  ctx.fillText('U use · Esc close · M mute', PANEL_X + 20, CANVAS_H - 16);
}

// --- Inventory strip -------------------------------------------------------------

function drawInventory(ctx, state) {
  ctx.fillStyle = '#1d1420';
  ctx.fillRect(0, INV_Y, SCENE_W, INV_H);
  ctx.fillStyle = PALETTE.panelLine;
  ctx.fillRect(0, INV_Y, SCENE_W, 2);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('SATCHEL', 18, INV_Y + 22);
  ctx.fillStyle = PALETTE.panelMuted;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('click an item, then click where it belongs', 96, INV_Y + 22);
  const items = state.inventory.items;
  let x = 24;
  items.forEach((itemId, i) => {
    const selected = state.inventory.selected === itemId;
    const slot = 66;
    ctx.fillStyle = selected ? '#4a3a1e' : '#2e2544';
    roundRect(ctx, x, INV_Y + 30, slot, 52, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.brassBright : PALETTE.panelLine;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    drawItemIcon(ctx, itemId, x + slot / 2, INV_Y + 52, 40, state.flags);
    ctx.fillStyle = selected ? '#ffe9a8' : PALETTE.panelText;
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(displayName(itemId, state.flags), x + slot / 2, INV_Y + 76);
    ctx.fillStyle = PALETTE.panelMuted;
    ctx.font = '10px Georgia, serif';
    ctx.fillText(String(i + 1), x + slot - 8, INV_Y + 42);
    x += slot + 12;
  });
  if (items.length === 0) {
    ctx.fillStyle = PALETTE.panelMuted;
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Empty \u2014 the key hangs by the cottage door.', 24, INV_Y + 58);
  }
  // toast line, right side of the strip
  if (state.toast) {
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillStyle = PALETTE.panelMuted;
    ctx.textAlign = 'right';
    const lines = wrapText(ctx, state.toast, 420);
    ctx.fillText(lines[0] ?? '', SCENE_W - 18, INV_Y + 58);
    ctx.textAlign = 'left';
  }
}

// --- Overlays: chapter banner, title, win ----------------------------------------

function drawChapterBanner(ctx, state) {
  const scene = sceneData(state.scene);
  ctx.fillStyle = 'rgba(36,29,51,0.82)';
  const text = `${scene.chapter} \u2014 ${scene.title}`;
  ctx.font = 'bold 16px Georgia, serif';
  const w = ctx.measureText(text).width + 36;
  pill(ctx, 16, 14, w, 30, 'rgba(36,29,51,0.82)', PALETTE.brass);
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 34, 30);
  ctx.textBaseline = 'alphabetic';
}

function drawTitleOverlay(ctx, state, t) {
  ctx.fillStyle = 'rgba(20,14,32,0.72)';
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GULL ROCK \u00b7 A POINT-AND-CLICK TALE', SCENE_W / 2, 170);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('The Last Lighthouse Keeper', SCENE_W / 2, 232);
  ctx.fillStyle = PALETTE.panelMuted;
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('Maren, 68, must light the great lamp before the storm takes the rock.', SCENE_W / 2, 272);
  ctx.fillText('Bram the sailor remembers everything you do.', SCENE_W / 2, 300);
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.fillStyle = `rgba(255,233,168,${pulse})`;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('CLICK TO BEGIN', SCENE_W / 2, 380);
  ctx.fillStyle = PALETTE.panelMuted;
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Click hotspots · Tab to cycle · 1\u20139 satchel · U use · Esc close · M mute', SCENE_W / 2, 430);
}

function drawWinOverlay(ctx, state, t) {
  ctx.fillStyle = 'rgba(20,14,32,0.55)';
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  // Bram waving below, in the beam's light
  drawBram(ctx, 830, 560, 1.15, { waving: true });
  glow(ctx, 480, 345, 200, 'rgba(255,210,122,0.6)', 0.8);
  ctx.fillStyle = 'rgba(246,234,210,0.97)';
  const bw = 620;
  const bh = 210;
  const bx = (SCENE_W - bw) / 2;
  const by = 150;
  roundRect(ctx, bx, by, bw, bh, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#8c3b2e';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE LAMP IS LIT', SCENE_W / 2, by + 38);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('Gull Rock shines again.', SCENE_W / 2, by + 84);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Time ${formatTime(state.elapsed)}  ·  Clues ${cluesFound(state)} of 6  ·  Storms weathered ${state.storms}`, SCENE_W / 2, by + 118);
  ctx.fillStyle = PALETTE.panelMuted;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Bram waves from below. The fleet is safe tonight.', SCENE_W / 2, by + 148);
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.fillStyle = `rgba(140,59,46,${pulse})`;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('PRESS R TO PLAY AGAIN', SCENE_W / 2, by + 182);
}

// --- The frame -------------------------------------------------------------------

export function drawFrame(ctx, state, t, opts = {}) {
  const rng = mulberry32(opts.seed ?? 1);
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#171022';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // painted scene
  if (state.scene === 'cottage') drawCottage(ctx, state, t, rng);
  else if (state.scene === 'storeroom') drawStoreroom(ctx, state, t, rng);
  else drawLampRoom(ctx, state, t, rng);
  // rain over the lamp room window is drawn inside the scene; add a light
  // storm rain over the cottage scene too when dusk is low
  if (state.scene === 'cottage' && state.dusk < 45) {
    drawRain(ctx, mulberry32(7), t, 50, { x: 0, y: 0, w: SCENE_W, h: SCENE_H });
  }
  drawChapterBanner(ctx, state);
  drawHotspots(ctx, state, t, opts.hoveredId ?? null, opts.showLabels ?? false);
  // Once the lamp is lit the win banner carries the message; the bubble
  // would only crowd it.
  if (!state.flags.won) drawDialogue(ctx, state);
  drawInventory(ctx, state);
  drawPanel(ctx, state);
  if (state.flags.won) drawWinOverlay(ctx, state, t);
  else if (!state.started && !opts.shot) drawTitleOverlay(ctx, state, t);
}
