import { drawTopDownPlayer, RENDER_SCALE, VH, VW } from './drawTopDown';
import {
  HOTEL_WALLS,
  HOTEL_WORLD_H,
  HOTEL_WORLD_W,
  type BelongingItem,
  type HotelHazardObject,
} from './hotelMap';
import type { CharacterMood, Direction, PhysicalDoor } from './types';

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

/**
 * Short cozy pixel-art vacation montage (slide 0..3):
 * 0: Scenic travel road & mountains
 * 1: Sightseeing & snapping photos
 * 2: Local food cafe night
 * 3: Checking into the cozy hotel
 */
export function drawVacationMontage(
  ctx: CanvasRenderingContext2D,
  slideIndex: number,
  t: number,
) {
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);

  if (slideIndex === 0) {
    // Scenic coastal mountain highway
    const sky = ctx.createLinearGradient(0, 0, 0, 190);
    sky.addColorStop(0, '#38bdf8');
    sky.addColorStop(1, '#fef08a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VW, 190);
    r(ctx, 360, 32, 34, 34, '#fff8c5');
    r(ctx, 0, 128, VW, 62, '#2d6a4f');
    r(ctx, 80, 96, 150, 94, '#40916c');
    r(ctx, 250, 108, 170, 82, '#52b788');
    r(ctx, 0, 190, VW, 80, '#47403c');
    for (let rx = -((Math.round(t * 90) % 48)); rx < VW + 48; rx += 48) {
      r(ctx, rx, 228, 28, 4, '#f5d47a');
    }
    // Scooter cruising
    r(ctx, 210, 198, 44, 16, '#d94f3d');
    r(ctx, 206, 208, 14, 14, '#1f1a18');
    r(ctx, 246, 208, 14, 14, '#1f1a18');
    drawTopDownPlayer(ctx, 230, 198, 'right', 'celebrating', t);
  } else if (slideIndex === 1) {
    // Tourist viewpoint & camera flash
    const sky = ctx.createLinearGradient(0, 0, 0, 190);
    sky.addColorStop(0, '#60a5fa');
    sky.addColorStop(1, '#dbeafe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VW, 190);
    // Iconic lighthouse/tower silhouette
    r(ctx, 310, 62, 40, 120, '#f8fafc');
    r(ctx, 306, 52, 48, 14, '#e05a47');
    r(ctx, 322, 68, 16, 14, '#fef08a');
    r(ctx, 0, 178, VW, 92, '#74a57f');
    r(ctx, 0, 198, VW, 72, '#3b82f6');
    drawTopDownPlayer(ctx, 180, 184, 'right', 'celebrating', t);
    // Camera flash pulse
    if (Math.sin(t * 8) > 0.72) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(0, 0, VW, VH);
    }
  } else if (slideIndex === 2) {
    // Local evening food stall
    r(ctx, 0, 0, VW, VH, '#2a1b24');
    r(ctx, 80, 74, 320, 118, '#5c3424');
    r(ctx, 72, 62, 336, 18, '#e05a47');
    [130, 210, 290, 370].forEach((x) => {
      r(ctx, x, 80, 10, 14, '#fde047');
      const g = ctx.createRadialGradient(x + 5, 88, 2, x + 5, 88, 28);
      g.addColorStop(0, 'rgba(254,240,138,0.42)');
      g.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 24, 60, 58, 56);
    });
    // Table & food bowls
    r(ctx, 150, 186, 180, 24, '#8d5b34');
    r(ctx, 196, 176, 26, 12, '#fff4dc');
    r(ctx, 246, 176, 26, 12, '#f5b841');
    drawTopDownPlayer(ctx, 232, 182, 'down', 'relieved', t);
  } else {
    // Cozy hotel room arrival at night
    r(ctx, 0, 0, VW, VH, '#1e2235');
    r(ctx, 90, 86, 300, 112, '#4a3228');
    r(ctx, 110, 110, 140, 68, '#fff4dc');
    r(ctx, 148, 114, 98, 60, '#6366f1');
    r(ctx, 278, 100, 62, 34, '#1e293b');
    drawTopDownPlayer(ctx, 172, 136, 'down', 'relieved', t);
    // Warm bedside lamp glow
    const lg = ctx.createRadialGradient(96, 112, 4, 96, 112, 84);
    lg.addColorStop(0, 'rgba(253,224,71,0.45)');
    lg.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(10, 28, 176, 172);
  }

  ctx.restore();
}

function drawHotelFloors(ctx: CanvasRenderingContext2D) {
  // Bedroom plush warm carpet + timber border
  r(ctx, 16, 16, 404, 324, '#b8834d');
  r(ctx, 32, 32, 372, 292, '#dfd0b8');
  // Subtle geometric diamond carpet texture
  for (let y = 36; y < 320; y += 24) {
    for (let x = 36; x < 400; x += 24) {
      r(ctx, x, y, 22, 22, (x + y) % 48 === 0 ? '#d8c5a8' : '#e5d8c2');
    }
  }

  // Bathroom gleaming marble/aqua tiles
  for (let y = 16; y < 236; y += 16) {
    for (let x = 432; x < 744; x += 16) {
      const alt = ((x - 432) / 16 + (y - 16) / 16) % 2 === 0;
      r(ctx, x, y, 16, 16, alt ? '#d2e8f0' : '#bdd8e3');
      r(ctx, x, y, 15, 1, 'rgba(255,255,255,0.4)');
    }
  }

  // Corridor & Reception marble runner
  r(ctx, 16, 352, 728, 112, '#8d5b34');
  r(ctx, 24, 382, 560, 48, '#a64332');
  r(ctx, 24, 388, 560, 36, '#f2d394');
  r(ctx, 24, 396, 560, 20, '#c86a42');

  // Subtle floor room labels
  ctx.save();
  ctx.font = 'bold 6.5px monospace';
  ctx.fillStyle = 'rgba(58, 34, 18, 0.25)';
  ctx.textAlign = 'center';
  ctx.fillText('HOTEL SUITE', 220, 200);
  ctx.fillText('BATHROOM', 580, 212);
  ctx.fillText('CORRIDOR', 310, 448);
  ctx.fillText('RECEPTION', 654, 448);
  ctx.restore();
}

function drawHotelFurniture(ctx: CanvasRenderingContext2D) {
  for (const w of HOTEL_WALLS) {
    if (w.kind === 'wall') {
      ctx.fillStyle = 'rgba(25,14,7,0.3)';
      ctx.fillRect(w.x + 2, w.y + 4, w.w, w.h);
      r(ctx, w.x, w.y, w.w, w.h, '#3d2515');
      r(ctx, w.x + 1, w.y + 1, Math.max(0, w.w - 2), Math.max(0, w.h - 4), '#7a5234');
      continue;
    }

    ctx.fillStyle = 'rgba(28,16,8,0.24)';
    ctx.fillRect(w.x + 3, w.y + 4, w.w, w.h);

    switch (w.label) {
      case 'hotel_bed':
        r(ctx, w.x, w.y, w.w, w.h, '#4f311a');
        r(ctx, w.x + 5, w.y + 5, w.w - 10, w.h - 10, '#ffffff');
        // Crisp twin pillows
        r(ctx, w.x + 12, w.y + 10, 50, 24, '#e2e8f0');
        r(ctx, w.x + 14, w.y + 12, 46, 20, '#ffffff');
        r(ctx, w.x + 76, w.y + 10, 50, 24, '#e2e8f0');
        r(ctx, w.x + 78, w.y + 12, 46, 20, '#ffffff');
        // Royal teal hotel duvet & folded runner
        r(ctx, w.x + 6, w.y + 40, w.w - 12, w.h - 46, '#2a6f7f');
        r(ctx, w.x + 6, w.y + 40, w.w - 12, 12, '#53a2b5');
        r(ctx, w.x + 6, w.y + w.h - 20, w.w - 12, 12, '#e89d33');
        break;
      case 'nightstand_l':
      case 'nightstand_r':
        r(ctx, w.x, w.y, w.w, w.h, '#4a2d18');
        r(ctx, w.x + 3, w.y + 3, w.w - 6, w.h - 6, '#9c683a');
        r(ctx, w.x + 10, w.y + 6, 14, 14, '#fef08a'); // warm lamp shade
        break;
      case 'wardrobe':
        r(ctx, w.x, w.y, w.w, w.h, '#4a2d18');
        r(ctx, w.x + 3, w.y + 3, w.w - 6, w.h - 6, '#8c5a32');
        r(ctx, w.x + w.w / 2 - 1, w.y + 4, 2, w.h - 8, '#4a2d18');
        break;
      case 'study_table':
        r(ctx, w.x, w.y, w.w, w.h, '#5a381f');
        r(ctx, w.x + 3, w.y + 3, w.w - 6, w.h - 6, '#b07b4d');
        r(ctx, w.x + 4, w.y + 4, w.w - 8, 2, '#d49f6c');
        break;
      case 'hotel_tv':
        r(ctx, w.x, w.y, w.w, w.h, '#3d2618');
        r(ctx, w.x + 16, w.y + 4, 64, 12, '#0f172a');
        break;
      case 'suitcase':
        // Open travel suitcase on wooden rack
        r(ctx, w.x, w.y, w.w, w.h, '#5e3c22');
        r(ctx, w.x + 3, w.y + 3, w.w - 6, w.h - 6, '#c85a42');
        r(ctx, w.x + 7, w.y + 7, w.w - 14, w.h - 14, '#fff4dc');
        r(ctx, w.x + w.w / 2 - 6, w.y - 3, 12, 4, '#3d2618');
        break;
      case 'hotel_basin':
        r(ctx, w.x, w.y, w.w, w.h, '#8da4b0');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, w.h - 5, '#edf4f7');
        // Mirror bar along top wall
        r(ctx, w.x + 10, w.y - 6, w.w - 20, 6, '#9cd2e8');
        r(ctx, w.x + 20, w.y + 8, w.w - 40, w.h - 16, '#cbdbe3');
        break;
      case 'shower_stall':
        r(ctx, w.x, w.y, w.w, w.h, '#9eb5bf');
        r(ctx, w.x + 6, w.y + 6, w.w - 12, w.h - 12, '#bde0ec');
        // Glass partition edge
        r(ctx, w.x, w.y, 4, w.h, '#e0f2fe');
        r(ctx, w.x + w.w - 18, w.y + w.h / 2 - 4, 8, 8, '#64748b'); // drain
        break;
      case 'toilet':
        r(ctx, w.x + 5, w.y, w.w - 10, 12, '#cbd5e1');
        r(ctx, w.x + 4, w.y + 10, w.w - 8, w.h - 10, '#ffffff');
        r(ctx, w.x + 10, w.y + 15, w.w - 20, w.h - 20, '#8ecae6');
        break;
      case 'reception_desk':
        r(ctx, w.x, w.y, w.w, w.h, '#3d2618');
        r(ctx, w.x + 3, w.y + 3, w.w - 6, w.h - 6, '#9e6237');
        r(ctx, w.x + 18, w.y + 8, 18, 12, '#f5d47a'); // brass bell
        r(ctx, w.x + 62, w.y + 8, 38, 16, '#0f172a'); // computer monitor
        // Receptionist pixel sprite behind desk
        r(ctx, w.x + 86, w.y - 16, 14, 14, '#2a6f7f');
        r(ctx, w.x + 87, w.y - 26, 12, 10, '#f5c69c');
        r(ctx, w.x + 86, w.y - 29, 14, 4, '#3d2316');
        break;
    }
  }
}

function drawHotelBelongings(ctx: CanvasRenderingContext2D, items: BelongingItem[], t: number) {
  for (const b of items) {
    if (b.collected) continue;
    const bob = Math.sin(t * 4 + b.x) * 1.2;
    ctx.save();
    ctx.translate(b.x, b.y + bob);

    ctx.fillStyle = 'rgba(28,16,8,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    switch (b.id) {
      case 'phone':
        r(ctx, -4, -6, 8, 12, '#1e293b');
        r(ctx, -3, -4, 6, 8, '#38bdf8');
        break;
      case 'wallet':
        r(ctx, -6, -4, 12, 8, '#7c4322');
        r(ctx, -5, -3, 10, 2, '#f5b841');
        break;
      case 'laptop':
        r(ctx, -8, -5, 16, 10, '#64748b');
        r(ctx, -6, -3, 12, 6, '#bae6fd');
        break;
      case 'charger':
        r(ctx, -5, -4, 10, 8, '#fff4dc');
        r(ctx, -2, -7, 4, 3, '#94a3b8');
        break;
      case 'camera':
        r(ctx, -7, -5, 14, 10, '#1e293b');
        r(ctx, -3, -3, 6, 6, '#94a3b8');
        r(ctx, -1, -1, 2, 2, '#0f172a');
        break;
      case 'documents':
        r(ctx, -6, -6, 12, 12, '#f5b841');
        r(ctx, -4, -3, 8, 2, '#3d2618');
        r(ctx, -4, 1, 6, 2, '#3d2618');
        break;
      case 'clothes':
        r(ctx, -8, -5, 16, 10, '#3b82f6');
        r(ctx, -6, -3, 12, 3, '#93c5fd');
        break;
    }

    ctx.restore();
  }
}

function drawHotelClues(
  ctx: CanvasRenderingContext2D,
  hazards: HotelHazardObject[],
  t: number,
) {
  for (const h of hazards) {
    const unsafe = h.state === 'UNSAFE';

    if (h.id === 'bath_tap') {
      r(ctx, 486, 30, 12, 12, '#cbd5e1');
      if (unsafe) {
        const s = (t * 22) % 6;
        r(ctx, 490, 42, 4, 14, '#38bdf8');
        r(ctx, 491, 42 + s, 2, 5, '#e0f7ff');
      }
    }

    if (h.id === 'shower' && unsafe) {
      for (let i = 0; i < 6; i++) {
        const sx = 638 + i * 10;
        const sy = 44 + ((t * 50 + i * 14) % 44);
        r(ctx, sx, sy, 2, 7, '#38bdf8');
      }
    }

    if (h.id === 'ac') {
      // Wall-mounted white AC unit above bedroom right
      r(ctx, 314, 16, 62, 18, '#f8fafc');
      r(ctx, 318, 28, 54, 4, '#64748b');
      r(ctx, 366, 20, 6, 4, unsafe ? '#22c55e' : '#94a3b8');
      if (unsafe) {
        const w = (t * 28) % 16;
        r(ctx, 326, 36 + w, 12, 2, 'rgba(186,230,253,0.8)');
        r(ctx, 348, 40 + w, 14, 2, 'rgba(186,230,253,0.7)');
      }
    }

    if (h.id === 'tv' && unsafe) {
      r(ctx, 164, 310, 64, 12, '#38bdf8');
      const g = ctx.createRadialGradient(196, 310, 4, 196, 310, 38);
      g.addColorStop(0, 'rgba(56,189,248,0.35)');
      g.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = g;
      ctx.fillRect(156, 274, 80, 64);
    }

    if (h.id === 'hotel_light') {
      r(ctx, 236, 324, 14, 10, '#fff5e0');
      r(ctx, 240, unsafe ? 326 : 329, 6, 4, unsafe ? '#ef4444' : '#334155');
    }

    if (h.id === 'balcony') {
      r(ctx, 16, 86, 12, 68, '#5c3a1f');
      r(ctx, 18, 90, 8, 60, unsafe ? '#7dd3fc' : '#a8c6d4');
      if (unsafe) {
        const sway = Math.sin(t * 5) * 4;
        r(ctx, 26, 88, 12 + Math.abs(sway), 18, '#fff4dc');
        r(ctx, 26, 134, 12 + sway * 0.5, 18, '#fff4dc');
      }
    }
  }
}

function drawHotelDoor(ctx: CanvasRenderingContext2D, d: PhysicalDoor) {
  ctx.save();
  const angle = d.openProgress * (Math.PI / 2) * (d.isMainExit ? 1 : -1);
  if (d.orientation === 'horizontal') {
    ctx.translate(d.x, d.y + d.h / 2);
    ctx.rotate(angle);
    r(ctx, 0, -4.5, d.w, 9, '#4a2d18');
    r(ctx, 1, -3.5, d.w - 2, 7, d.isMainExit ? '#a85a30' : '#8f5f37');
    r(ctx, d.w - 11, -2.5, 6, 5, '#f5d47a');
  } else {
    ctx.translate(d.x + d.w / 2, d.y);
    ctx.rotate(angle);
    r(ctx, -4.5, 0, 9, d.h, '#4a2d18');
    r(ctx, -3.5, 1, 7, d.h - 2, '#8f5f37');
    r(ctx, -2.5, d.h - 11, 5, 6, '#f5d47a');
  }
  ctx.restore();
}

export function drawHotelSuite(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  belongings: BelongingItem[],
  hazards: HotelHazardObject[],
  doors: PhysicalDoor[],
  playerX: number,
  playerY: number,
  playerDir: Direction,
  playerMood: CharacterMood,
  carryingSuitcase: boolean,
  t: number,
) {
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  ctx.translate(-Math.round(camX * 2) / 2, -Math.round(camY * 2) / 2);

  r(ctx, 0, 0, HOTEL_WORLD_W, HOTEL_WORLD_H, '#26170e');
  drawHotelFloors(ctx);
  drawHotelFurniture(ctx);
  drawHotelBelongings(ctx, belongings, t);
  drawHotelClues(ctx, hazards, t);

  // Dynamic bedroom lighting controlled by hotel_light
  const lightObj = hazards.find((h) => h.id === 'hotel_light');
  if (lightObj && lightObj.state === 'SAFE') {
    ctx.fillStyle = 'rgba(22, 18, 36, 0.34)';
    ctx.fillRect(16, 16, 404, 324);
  } else {
    const lg = ctx.createRadialGradient(210, 175, 24, 210, 175, 220);
    lg.addColorStop(0, 'rgba(255,232,152,0.26)');
    lg.addColorStop(1, 'rgba(255,224,130,0.03)');
    ctx.fillStyle = lg;
    ctx.fillRect(16, 16, 404, 324);
  }

  for (const d of doors) {
    drawHotelDoor(ctx, d);
  }

  if (carryingSuitcase) {
    // Trailing rolling coral suitcase beside player
    r(ctx, playerX + 7, playerY - 12, 11, 14, '#c85a42');
    r(ctx, playerX + 10, playerY - 16, 5, 4, '#3d2618');
  }

  drawTopDownPlayer(ctx, playerX, playerY, playerDir, playerMood, t);

  ctx.restore();
}
