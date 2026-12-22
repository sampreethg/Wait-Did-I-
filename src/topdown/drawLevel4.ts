import { drawTopDownPlayer, RENDER_SCALE, VH, VW } from './drawTopDown';
import type { CharacterMood, Direction, Rect } from './types';

export const BUS_MIN_X = 68;
export const BUS_MAX_X = 412;
export const BUS_AISLE_TOP = 122;
export const BUS_AISLE_BOT = 178;

export const BUS_WALLS: Rect[] = [
  // Bus outer interior boundaries
  { x: 0, y: 0, w: VW, h: 108 },
  { x: 0, y: 192, w: VW, h: 90 },
  { x: 0, y: 0, w: 62, h: VH },
  { x: 422, y: 0, w: 60, h: VH },
  // Driver cabin seat area (right side)
  { x: 382, y: 112, w: 32, h: 42 },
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

export function drawBusInterior(
  ctx: CanvasRenderingContext2D,
  playerX: number,
  playerY: number,
  playerDir: Direction,
  playerMood: CharacterMood,
  scrollDist: number,
  busStopped: boolean,
  luggageTaken: boolean,
  phoneTaken: boolean,
  walletTaken: boolean,
  t: number,
) {
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);

  // === Scrolling scenic view outside the bus windows ===
  const sky = ctx.createLinearGradient(0, 0, 0, 96);
  sky.addColorStop(0, busStopped ? '#f59e0b' : '#38bdf8');
  sky.addColorStop(1, '#fef08a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VW, 96);

  // Rolling hills & villages scrolling past
  const sc = busStopped ? scrollDist : scrollDist + t * 85;
  for (let hx = -(Math.round(sc * 0.25) % 180); hx < VW + 180; hx += 180) {
    r(ctx, hx, 58, 120, 42, '#6d944c');
    r(ctx, hx + 60, 48, 110, 52, '#5a803e');
  }
  // Passing trees & small village houses
  for (let vx = -(Math.round(sc * 0.65) % 140); vx < VW + 140; vx += 140) {
    // Little shop/house
    r(ctx, vx + 16, 62, 34, 24, '#f5e4be');
    r(ctx, vx + 12, 54, 42, 10, '#c85a42');
    r(ctx, vx + 26, 72, 10, 14, '#7d4926');
    // Roadside tree
    r(ctx, vx + 86, 64, 6, 22, '#6b4423');
    r(ctx, vx + 74, 44, 30, 24, '#3d7a36');
  }

  // Road strip visible underneath bus
  r(ctx, 0, 214, VW, VH - 214, '#3b3532');
  for (let rx = -(Math.round(sc * 1.4) % 48); rx < VW + 48; rx += 48) {
    r(ctx, rx, 242, 26, 4, '#f5d47a');
  }

  // === Cozy Bus Body Exterior Frame ===
  r(ctx, 44, 72, 392, 142, '#f59e0b');
  r(ctx, 44, 200, 392, 10, '#dc2626'); // classic red stripe

  // Top destination LED display
  r(ctx, 180, 76, 124, 14, '#0f172a');
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 7.5px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    busStopped ? 'HOMETOWN STOP' : '#42 → HOMETOWN',
    242,
    86,
  );

  // Bus interior floor & aisle
  r(ctx, 60, 96, 360, 98, '#3f3d42');
  r(ctx, 60, 132, 360, 28, '#525057'); // center aisle runner
  // Overhead luggage rack bar
  r(ctx, 64, 96, 290, 10, '#94a3b8');

  // Overhead luggage suitcase (removable when exiting!)
  if (!luggageTaken) {
    r(ctx, 182, 94, 30, 14, '#c85a42');
    r(ctx, 192, 91, 10, 4, '#3d2618');
  }

  // Passenger rows (top & bottom benches)
  const seatXs = [86, 144, 202, 260, 318];
  seatXs.forEach((sx, i) => {
    // Top seat
    r(ctx, sx, 108, 28, 20, '#1d4ed8');
    r(ctx, sx + 2, 108, 24, 5, '#3b82f6');
    // Bottom seat
    r(ctx, sx, 166, 28, 20, '#1d4ed8');
    r(ctx, sx + 2, 181, 24, 5, '#3b82f6');

    // Other cozy passengers seated
    if (i === 0 || i === 3) {
      r(ctx, sx + 8, 110, 12, 12, i === 0 ? '#0f766e' : '#9333ea');
      r(ctx, sx + 9, 102, 10, 9, '#f5c69c');
    }
    if (i === 1) {
      r(ctx, sx + 8, 166, 12, 12, '#be123c');
      r(ctx, sx + 9, 158, 10, 9, '#f5c69c');
    }
  });

  // Phone & Wallet resting on player's seat (index 2: x=202) until checked/collected
  if (!phoneTaken) {
    r(ctx, 208, 170, 7, 10, '#0f172a');
    r(ctx, 209, 172, 5, 6, '#38bdf8');
  }
  if (!walletTaken) {
    r(ctx, 220, 172, 9, 7, '#7c4322');
    r(ctx, 221, 173, 7, 2, '#f5b841');
  }

  // Ticket Conductor NPC standing near front aisle
  const cbob = Math.sin(t * 3) * 0.8;
  r(ctx, 326, 138 + cbob, 12, 14, '#334155');
  r(ctx, 327, 128 + cbob, 10, 10, '#f5c69c');
  r(ctx, 326, 125 + cbob, 12, 4, '#1e293b'); // cap

  // Driver & steering wheel
  r(ctx, 390, 122, 14, 16, '#1e3a8a');
  r(ctx, 391, 112, 12, 10, '#f5c69c');
  r(ctx, 404, 124, 6, 14, '#0f172a'); // steering wheel

  // Front exit door gap highlight
  r(ctx, 366, 192, 34, 10, busStopped ? '#22c55e' : '#334155');

  // Subtle bus vibration while moving
  const vib = busStopped ? 0 : Math.sin(t * 30) * 0.45;
  ctx.save();
  ctx.translate(0, vib);
  drawTopDownPlayer(ctx, playerX, playerY, playerDir, playerMood, t);
  ctx.restore();

  // Bus wheels underneath
  const spin = busStopped ? 0 : Math.floor(t * 16) % 2;
  r(ctx, 110, 208, 28, 16, '#111827');
  r(ctx, 118, 212, 12, 8, spin ? '#cbd5e1' : '#64748b');
  r(ctx, 336, 208, 28, 16, '#111827');
  r(ctx, 344, 212, 12, 8, spin ? '#cbd5e1' : '#64748b');

  ctx.restore();
}

export function drawHometownArrival(ctx: CanvasRenderingContext2D, t: number) {
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);

  const sky = ctx.createLinearGradient(0, 0, 0, 185);
  sky.addColorStop(0, '#f59e0b');
  sky.addColorStop(1, '#fff3cf');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VW, 185);

  r(ctx, 380, 32, 32, 32, '#fff4bd');
  r(ctx, 0, 152, VW, 44, '#7ba358');
  r(ctx, 0, 192, VW, VH - 192, '#47403c');

  // Cozy hometown welcome sign
  r(ctx, 112, 124, 12, 68, '#5c3a1f');
  r(ctx, 74, 108, 90, 26, '#fff4dc');
  ctx.fillStyle = '#3d2618';
  ctx.font = 'bold 7.5px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HOMETOWN', 119, 124);

  // Player walking toward home carrying luggage
  const px = 175 + Math.min(120, t * 22);
  r(ctx, px + 10, 182, 12, 14, '#c85a42');
  r(ctx, px + 13, 178, 6, 4, '#3d2618');
  drawTopDownPlayer(ctx, px, 196, 'right', 'celebrating', t);

  ctx.restore();
}
