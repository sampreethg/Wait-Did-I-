import { drawTopDownPlayer, RENDER_SCALE, VH, VW } from './drawTopDown';
import type { CharacterMood, Direction, Rect } from './types';

export const L3_WORLD_W = 860;
export const L3_WORLD_H = 380;

export const L3_WALLS: Rect[] = [
  // Outer bounds
  { x: 0, y: 0, w: L3_WORLD_W, h: 16 },
  { x: 0, y: L3_WORLD_H - 16, w: L3_WORLD_W, h: 16 },
  { x: 0, y: 0, w: 16, h: L3_WORLD_H },
  { x: L3_WORLD_W - 16, y: 0, w: 16, h: L3_WORLD_H },
  // Repair shop garage walls (x: 240..490, y: 20..190) with open front bay at bottom
  { x: 240, y: 20, w: 250, h: 16 },
  { x: 240, y: 20, w: 14, h: 170 },
  { x: 476, y: 20, w: 14, h: 170 },
  // Workbench inside garage
  { x: 266, y: 46, w: 96, h: 30 },
  // Air compressor
  { x: 440, y: 50, w: 26, h: 34 },
  // Spare tyres stack
  { x: 266, y: 120, w: 30, h: 42 },
  // Bus stop shelter back wall (x: 610..790, y: 78..146)
  { x: 610, y: 78, w: 180, h: 14 },
  // Bench inside bus stop
  { x: 632, y: 112, w: 92, h: 20 },
  // Destination board post
  { x: 752, y: 116, w: 24, h: 24 },
];

function r(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}

/** Intro ride & scooty sputtering breakdown cutscene */
export function drawIntroRideScene(
  ctx: CanvasRenderingContext2D,
  sputtering: boolean,
  t: number,
) {
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);

  const sky = ctx.createLinearGradient(0, 0, 0, 185);
  sky.addColorStop(0, '#56ccf2');
  sky.addColorStop(1, '#fef08a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VW, 185);

  r(ctx, 378, 28, 34, 34, '#fff8c5');
  r(ctx, 0, 134, VW, 58, '#6d944c');
  r(ctx, 60, 108, 160, 32, '#5a803e');
  r(ctx, 290, 114, 150, 26, '#7ba358');

  const scroll = sputtering ? 0 : t * 120;
  // Road
  r(ctx, 0, 190, VW, VH - 190, '#47403c');
  r(ctx, 0, 190, VW, 4, '#736a64');
  for (let rx = -(Math.round(scroll) % 48); rx < VW + 48; rx += 48) {
    r(ctx, rx, 228, 28, 4, '#f5d47a');
  }

  // Passing roadside trees
  for (let tx = -(Math.round(scroll * 0.65) % 130); tx < VW + 130; tx += 130) {
    r(ctx, tx + 24, 154, 8, 34, '#6b4423');
    r(ctx, tx + 10, 132, 36, 26, '#3d7a36');
    r(ctx, tx + 16, 122, 24, 16, '#569c4d');
  }

  // Scooty
  const vib = sputtering ? Math.sin(t * 42) * 1.8 : Math.sin(t * 24) * 0.5;
  ctx.save();
  ctx.translate(215, 214 + vib);
  r(ctx, -26, -10, 16, 16, '#1f1a18');
  r(ctx, 14, -10, 16, 16, '#1f1a18');
  r(ctx, -28, -22, 36, 14, '#d94f3d');
  r(ctx, -24, -26, 20, 6, '#3d2618');
  r(ctx, -4, -12, 24, 6, '#fff4dc');
  r(ctx, 12, -38, 12, 28, '#d94f3d');
  r(ctx, 18, -36, 8, 8, '#fff2b2');
  r(ctx, 8, -42, 12, 4, '#3d2618');

  if (sputtering) {
    // Dark smoke puffs from engine
    const s = (t * 14) % 18;
    r(ctx, -44 - s, -12 - s * 0.5, 12, 9, 'rgba(70,65,62,0.75)');
    r(ctx, -34 - s * 0.6, -22 - s * 0.6, 10, 8, 'rgba(95,88,82,0.65)');
  }

  drawTopDownPlayer(ctx, -8, -14, 'right', sputtering ? 'panicking' : 'relieved', t);
  ctx.restore();

  ctx.restore();
}

export function drawLevel3World(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  playerX: number,
  playerY: number,
  playerDir: Direction,
  playerMood: CharacterMood,
  scootyX: number,
  scootyY: number,
  scootyParkedAtShop: boolean,
  pushingScooty: boolean,
  bagCollected: boolean,
  busX: number,
  busVisible: boolean,
  t: number,
) {
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  ctx.translate(-Math.round(camX * 2) / 2, -Math.round(camY * 2) / 2);

  // Countryside grass ground
  r(ctx, 0, 0, L3_WORLD_W, L3_WORLD_H, '#7ba358');
  for (let y = 24; y < L3_WORLD_H; y += 36) {
    for (let x = 24; x < L3_WORLD_W; x += 52) {
      r(ctx, x, y, 6, 2, '#698f49');
    }
  }

  // Main town road running across lower half
  r(ctx, 0, 210, L3_WORLD_W, 130, '#47403c');
  r(ctx, 0, 204, L3_WORLD_W, 6, '#d4c8b4'); // sidewalk curb
  r(ctx, 0, 340, L3_WORLD_W, 6, '#d4c8b4');
  for (let rx = 0; rx < L3_WORLD_W; rx += 46) {
    r(ctx, rx, 272, 26, 4, '#f5d47a');
  }

  // Ambient moving passing car far in bottom lane
  const carX = ((t * 95) % (L3_WORLD_W + 140)) - 70;
  r(ctx, carX, 300, 46, 20, '#3b82f6');
  r(ctx, carX + 10, 294, 24, 10, '#bae6fd');
  r(ctx, carX + 6, 318, 9, 6, '#1e293b');
  r(ctx, carX + 31, 318, 9, 6, '#1e293b');

  // === ZONE 1: Roadside breakdown sign & trees ===
  r(ctx, 50, 96, 12, 34, '#6b4423');
  r(ctx, 34, 68, 44, 34, '#3d7a36');
  r(ctx, 42, 58, 28, 16, '#569c4d');

  // Scooty rendered at its ACTUAL live world position (pushed physically by player!)
  const sx = scootyX;
  const sy = scootyY;
  ctx.fillStyle = 'rgba(20,12,8,0.28)';
  ctx.fillRect(sx - 20, sy + 2, 42, 8);
  r(ctx, sx - 18, sy - 10, 36, 14, '#d94f3d');
  r(ctx, sx - 12, sy - 14, 18, 5, '#3d2618');
  r(ctx, sx + 10, sy - 20, 8, 18, '#d94f3d');
  r(ctx, sx + 16, sy - 18, 5, 5, '#fff2b2');
  if (!scootyParkedAtShop && !pushingScooty) {
    // Little smoke wisp showing breakdown on roadside
    const sp = (t * 10) % 12;
    r(ctx, sx - 24 - sp, sy - 12 - sp * 0.4, 8, 6, 'rgba(80,75,70,0.65)');
  }

  // === ZONE 2: Two-Wheeler Repair Shop Garage (x:240..490, y:20..190) ===
  r(ctx, 252, 34, 226, 156, '#cfc7bc'); // concrete garage floor
  r(ctx, 240, 20, 250, 16, '#b84c35'); // roof sign band
  r(ctx, 240, 20, 14, 170, '#5c3a1f');
  r(ctx, 476, 20, 14, 170, '#5c3a1f');
  ctx.fillStyle = '#fff4dc';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TWO-WHEELER REPAIR SHOP', 365, 31);

  // Workbench & red toolbox
  r(ctx, 266, 46, 96, 30, '#6e492c');
  r(ctx, 268, 48, 92, 24, '#9c6c3b');
  r(ctx, 276, 52, 24, 14, '#dc2626');
  r(ctx, 314, 54, 18, 8, '#cbd5e1'); // wrench tray

  // Air compressor
  r(ctx, 440, 50, 26, 34, '#1d4ed8');
  r(ctx, 446, 56, 14, 12, '#60a5fa');

  // Spare tyres stack
  r(ctx, 266, 120, 26, 26, '#1f2937');
  r(ctx, 272, 126, 14, 14, '#475569');
  r(ctx, 266, 142, 26, 26, '#1f2937');
  r(ctx, 272, 148, 14, 14, '#475569');

  // Mechanic NPC (clearly visible, grounded, holding a wrench in the repair bay)
  const mechX = 355;
  const mechY = 126;
  const mechBob = Math.sin(t * 4) * 1.1;
  ctx.fillStyle = 'rgba(20, 12, 8, 0.34)';
  ctx.beginPath();
  ctx.ellipse(mechX, mechY + 2, 9, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots & legs
  r(ctx, mechX - 6, mechY - 6 + mechBob, 5, 6, '#1f2937');
  r(ctx, mechX + 1, mechY - 6 + mechBob, 5, 6, '#1f2937');
  // Blue denim overalls + white shirt arms
  r(ctx, mechX - 7, mechY - 19 + mechBob, 14, 14, '#1d4ed8');
  r(ctx, mechX - 10, mechY - 17 + mechBob, 4, 8, '#f8fafc');
  r(ctx, mechX + 6, mechY - 17 + mechBob, 4, 8, '#f8fafc');
  // Wrench in right hand
  r(ctx, mechX + 9, mechY - 16 + mechBob, 3, 10, '#cbd5e1');
  r(ctx, mechX + 8, mechY - 18 + mechBob, 5, 3, '#94a3b8');
  // Head, eyes & red mechanic cap
  r(ctx, mechX - 6, mechY - 30 + mechBob, 12, 11, '#f5c69c');
  r(ctx, mechX - 3, mechY - 25 + mechBob, 2, 2, '#1f120b');
  r(ctx, mechX + 2, mechY - 25 + mechBob, 2, 2, '#1f120b');
  r(ctx, mechX - 7, mechY - 34 + mechBob, 14, 5, '#dc2626');
  r(ctx, mechX - 2, mechY - 31 + mechBob, 10, 2, '#991b1b');

  // Travel pouch / helmet bag sitting on repair bench edge until collected
  if (!bagCollected) {
    r(ctx, 314, 162, 18, 14, '#e89d33');
    r(ctx, 318, 159, 10, 4, '#3d2618');
  }

  // === ZONE 3: Bus Stop Shelter (x:610..790, y:78..146) ===
  r(ctx, 606, 146, 190, 56, '#d6cec2'); // bus stop paving
  r(ctx, 610, 78, 180, 14, '#1d4ed8'); // blue shelter roof
  r(ctx, 614, 92, 6, 54, '#64748b');
  r(ctx, 780, 92, 6, 54, '#64748b');
  // Bench
  r(ctx, 632, 112, 92, 20, '#8d5b34');
  r(ctx, 634, 114, 88, 10, '#b8824d');
  // Destination route board
  r(ctx, 752, 104, 26, 36, '#0f172a');
  r(ctx, 755, 108, 20, 12, '#f5b841');
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('42', 765, 117);
  ctx.fillStyle = '#fff4dc';
  ctx.font = 'bold 6px monospace';
  ctx.fillText('BUS STOP', 700, 88);

  // Waiting passenger sprite
  r(ctx, 648, 98, 12, 14, '#0f766e');
  r(ctx, 649, 89, 10, 9, '#f5c69c');
  r(ctx, 648, 86, 12, 4, '#1f2937');

  // === Arriving / Departing Bus (#42 Hometown Express) ===
  if (busVisible) {
    r(ctx, busX, 206, 134, 52, '#f59e0b');
    r(ctx, busX + 4, 212, 126, 22, '#0f172a'); // tinted windows
    for (let wx = 10; wx < 118; wx += 26) {
      r(ctx, busX + wx, 215, 18, 16, '#bae6fd');
    }
    r(ctx, busX + 18, 254, 20, 12, '#1e293b');
    r(ctx, busX + 94, 254, 20, 12, '#1e293b');
    r(ctx, busX + 4, 238, 126, 6, '#dc2626');
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('#42 HOMETOWN', busX + 67, 252);
  }

  // Player character (always depth-rendered cleanly)
  drawTopDownPlayer(ctx, playerX, playerY, playerDir, playerMood, t);

  ctx.restore();
}
