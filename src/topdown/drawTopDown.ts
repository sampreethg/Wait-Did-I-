import { HOUSE_WALLS, WORLD_H, WORLD_W } from './houseMap';
import type {
  CharacterMood,
  Direction,
  HouseholdObject,
  PhysicalDoor,
} from './types';

export const VW = 480;
export const VH = 270;
export const RENDER_SCALE = 2; // 960x540 crisp internal supersampling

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

/** Draw subtle wood-plank floor texture with grain & nail dots */
function drawWoodFloor(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  fw: number,
  fh: number,
  palette: [string, string, string],
  seamColor: string,
  grainColor: string,
  plankH = 14,
) {
  for (let y = fy; y < fy + fh; y += plankH) {
    const h = Math.min(plankH, fy + fh - y);
    const row = Math.floor((y - fy) / plankH);
    const offset = (row % 2) * 28 + ((row * 13) % 16);
    for (let x = fx - offset; x < fx + fw; x += 56) {
      const bx = Math.max(fx, x);
      const bw = Math.min(fx + fw, x + 56) - bx;
      if (bw <= 0) continue;
      const tone = palette[(row + Math.abs(Math.floor(x / 56))) % palette.length];
      r(ctx, bx, y, bw, h, tone);
      // Subtle top bevel highlight
      r(ctx, bx, y, bw, 1, 'rgba(255,244,218,0.14)');
      // Fine wood-grain streaks
      r(ctx, bx + 4, y + Math.floor(h * 0.35), Math.max(0, bw - 14), 0.7, grainColor);
      r(ctx, bx + 10, y + Math.floor(h * 0.72), Math.max(0, bw - 22), 0.6, grainColor);
      // Bottom seam + vertical butt seam
      r(ctx, bx, y + h - 0.8, bw, 0.8, seamColor);
      if (x >= fx) {
        r(ctx, x, y, 0.8, h, seamColor);
        // Tiny nail dots
        r(ctx, x + 2, y + 2.5, 1, 1, 'rgba(43,26,16,0.32)');
        r(ctx, x + 2, y + h - 3.5, 1, 1, 'rgba(43,26,16,0.32)');
      }
    }
  }
}

function drawFloors(ctx: CanvasRenderingContext2D) {
  // Bedroom: honey oak planks
  drawWoodFloor(
    ctx,
    16,
    16,
    340,
    188,
    ['#cc9a64', '#c2905a', '#d3a36d'],
    'rgba(102,63,32,0.55)',
    'rgba(110,70,34,0.18)',
  );
  // Bedroom woven tassel rug
  r(ctx, 142, 54, 94, 62, '#6b3f2b');
  r(ctx, 146, 58, 86, 54, '#b85c42');
  r(ctx, 152, 64, 74, 42, '#f2d9aa');
  r(ctx, 158, 70, 62, 30, '#d9845b');
  r(ctx, 166, 76, 46, 18, '#f6e4bf');
  for (let rx = 148; rx < 232; rx += 6) {
    r(ctx, rx, 51, 3, 3, '#f2d9aa');
    r(ctx, rx, 116, 3, 3, '#f2d9aa');
  }

  // Bathroom: glazed pale-blue ceramic checkerboard with grout bevel
  for (let y = 16; y < 204; y += 16) {
    for (let x = 368; x < 704; x += 16) {
      const alt = ((x - 368) / 16 + (y - 16) / 16) % 2 === 0;
      r(ctx, x, y, 16, 16, alt ? '#cfe6ee' : '#b7d4df');
      r(ctx, x, y, 15.5, 1, 'rgba(255,255,255,0.42)');
      r(ctx, x, y, 1, 15.5, 'rgba(255,255,255,0.28)');
      r(ctx, x, y + 15.2, 16, 0.8, 'rgba(80,115,130,0.32)');
      r(ctx, x + 15.2, y, 0.8, 16, 'rgba(80,115,130,0.32)');
    }
  }
  // Striped bath mat
  r(ctx, 518, 48, 56, 28, '#c95c44');
  r(ctx, 522, 52, 48, 20, '#e88b72');
  r(ctx, 522, 58, 48, 3, '#f7c5b2');
  r(ctx, 522, 65, 48, 3, '#f7c5b2');

  // Kitchen: warm cream & terracotta checkerboard tiles
  for (let y = 216; y < 464; y += 16) {
    for (let x = 16; x < 268; x += 16) {
      const alt = ((x - 16) / 16 + (y - 216) / 16) % 2 === 0;
      r(ctx, x, y, 16, 16, alt ? '#f1e3c8' : '#dfc8a8');
      r(ctx, x, y, 15.5, 1, 'rgba(255,252,244,0.38)');
      r(ctx, x, y + 15.2, 16, 0.8, 'rgba(130,98,68,0.26)');
      r(ctx, x + 15.2, y, 0.8, 16, 'rgba(130,98,68,0.26)');
    }
  }

  // Living Room & Entrance: rich walnut wood planks
  drawWoodFloor(
    ctx,
    280,
    216,
    424,
    248,
    ['#b8824d', '#ad7742', '#bf8a55'],
    'rgba(82,48,24,0.58)',
    'rgba(84,48,24,0.18)',
  );

  // Ornate braided living room rug with fringe
  r(ctx, 320, 306, 156, 106, '#5e2e24');
  r(ctx, 324, 310, 148, 98, '#a64332');
  r(ctx, 332, 318, 132, 82, '#f3d696');
  r(ctx, 338, 324, 120, 70, '#c86a42');
  r(ctx, 346, 332, 104, 54, '#f5deaa');
  r(ctx, 360, 344, 76, 30, '#d98c58');
  for (let ry = 314; ry < 406; ry += 6) {
    r(ctx, 316, ry, 4, 3, '#ead099');
    r(ctx, 476, ry, 4, 3, '#ead099');
  }

  // Textured entrance doormat
  r(ctx, 606, 434, 52, 24, '#5a351b');
  r(ctx, 610, 437, 44, 18, '#b8763e');
  for (let dx = 612; dx < 652; dx += 6) {
    r(ctx, dx, 439, 3, 14, '#9a5f2d');
  }

  // Ambient occlusion shading beneath top interior walls
  const aoTop = ctx.createLinearGradient(0, 16, 0, 34);
  aoTop.addColorStop(0, 'rgba(28, 16, 8, 0.36)');
  aoTop.addColorStop(1, 'rgba(28, 16, 8, 0)');
  ctx.fillStyle = aoTop;
  ctx.fillRect(16, 16, 688, 18);

  const aoMid = ctx.createLinearGradient(0, 216, 0, 232);
  aoMid.addColorStop(0, 'rgba(28, 16, 8, 0.3)');
  aoMid.addColorStop(1, 'rgba(28, 16, 8, 0)');
  ctx.fillStyle = aoMid;
  ctx.fillRect(16, 216, 688, 16);

  // Subtle floor stencils (cozy, faint)
  ctx.save();
  ctx.font = 'bold 6.5px monospace';
  ctx.fillStyle = 'rgba(58, 34, 18, 0.25)';
  ctx.textAlign = 'center';
  ctx.fillText('BEDROOM', 180, 194);
  ctx.fillText('BATHROOM', 536, 194);
  ctx.fillText('KITCHEN', 132, 456);
  ctx.fillText('LIVING ROOM', 398, 422);
  ctx.restore();
}

function drawFurnitureAndWalls(ctx: CanvasRenderingContext2D) {
  for (const w of HOUSE_WALLS) {
    if (w.kind === 'wall') {
      // Soft grounded shadow
      ctx.fillStyle = 'rgba(25, 14, 7, 0.32)';
      ctx.fillRect(w.x + 2.5, w.y + 4, w.w, w.h);
      // Outer dark timber frame
      r(ctx, w.x, w.y, w.w, w.h, '#3e2515');
      // Warm carved inner wall cap
      r(ctx, w.x + 1, w.y + 1, Math.max(0, w.w - 2), Math.max(0, w.h - 4), '#7c5234');
      // Top highlight molding
      r(ctx, w.x + 1, w.y + 1, Math.max(0, w.w - 2), Math.min(2, w.h - 2), '#9c6c46');
      continue;
    }

    // Grounded soft furniture drop shadow
    ctx.fillStyle = 'rgba(28, 16, 8, 0.26)';
    ctx.fillRect(w.x + 3.5, w.y + 4.5, w.w, w.h);

    switch (w.label) {
      case 'bed':
        // Wooden frame + corner posts
        r(ctx, w.x, w.y, w.w, w.h, '#4f311a');
        r(ctx, w.x + 1, w.y + 1, 7, 7, '#6f4627');
        r(ctx, w.x + 1, w.y + w.h - 8, 7, 7, '#6f4627');
        // Crisp fitted sheet
        r(ctx, w.x + 5, w.y + 5, w.w - 10, w.h - 10, '#fff5e2');
        // Plump pillows with creases
        r(ctx, w.x + 7, w.y + 7, 26, 24, '#e5ecf2');
        r(ctx, w.x + 8, w.y + 8, 24, 21, '#ffffff');
        r(ctx, w.x + 14, w.y + 14, 12, 1.5, '#cbd5e1');
        r(ctx, w.x + 7, w.y + 39, 26, 24, '#e5ecf2');
        r(ctx, w.x + 8, w.y + 40, 24, 21, '#ffffff');
        r(ctx, w.x + 14, w.y + 46, 12, 1.5, '#cbd5e1');
        // Cozy layered quilt with stitching
        r(ctx, w.x + 36, w.y + 5, w.w - 41, w.h - 10, '#cf674c');
        r(ctx, w.x + 36, w.y + 5, 13, w.h - 10, '#f09f84');
        r(ctx, w.x + 49, w.y + 5, 2, w.h - 10, '#a64732');
        // Diagonal warm sunlight sheen
        r(ctx, w.x + 56, w.y + 12, 34, 8, 'rgba(255,232,196,0.22)');
        break;

      case 'wardrobe':
        r(ctx, w.x, w.y, w.w, w.h, '#4a2d18');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, w.h - 5, '#8c5a32');
        r(ctx, w.x + 5, w.y + 5, 22, w.h - 12, '#7a4c28');
        r(ctx, w.x + 31, w.y + 5, 22, w.h - 12, '#7a4c28');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, 2, '#ab7446');
        r(ctx, w.x + 24, w.y + 20, 2, 6, '#f5d47a');
        r(ctx, w.x + 32, w.y + 20, 2, 6, '#f5d47a');
        break;

      case 'iron_desk':
        r(ctx, w.x, w.y, w.w, w.h, '#5a381f');
        r(ctx, w.x + 2.5, w.y + 2.5, w.w - 5, w.h - 6, '#a97446');
        r(ctx, w.x + 3, w.y + 3, w.w - 6, 2, '#c89260');
        // Recessed outlet strip on desk edge
        r(ctx, w.x + 5, w.y + 6, 13, 9, '#fff5e0');
        r(ctx, w.x + 7, w.y + 8, 2.5, 3, '#334155');
        r(ctx, w.x + 12, w.y + 8, 2.5, 3, '#334155');
        // Folded cloth beside iron
        r(ctx, w.x + 56, w.y + 8, 20, 18, '#e0f2fe');
        r(ctx, w.x + 56, w.y + 15, 20, 2, '#bae6fd');
        break;

      case 'tub':
        r(ctx, w.x, w.y, w.w, w.h, '#b8c6cf');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, w.h - 5, '#edf4f7');
        // Water depth gradient
        const water = ctx.createLinearGradient(w.x, w.y + 7, w.x, w.y + w.h - 7);
        water.addColorStop(0, '#9ddbf2');
        water.addColorStop(1, '#58a8cf');
        ctx.fillStyle = water;
        ctx.fillRect(w.x + 7, w.y + 7, w.w - 14, w.h - 14);
        // Glossy ripples & brass drain
        r(ctx, w.x + 14, w.y + 12, 22, 2, 'rgba(255,255,255,0.65)');
        r(ctx, w.x + 48, w.y + 24, 18, 2, 'rgba(255,255,255,0.48)');
        r(ctx, w.x + w.w - 16, w.y + w.h / 2 - 2, 4, 4, '#64748b');
        break;

      case 'toilet':
        r(ctx, w.x + 5, w.y, w.w - 10, 13, '#cbd5e1');
        r(ctx, w.x + 7, w.y + 2, w.w - 14, 9, '#f8fafc');
        r(ctx, w.x + 4, w.y + 11, w.w - 8, w.h - 11, '#d6e1e8');
        r(ctx, w.x + 6, w.y + 13, w.w - 12, w.h - 15, '#ffffff');
        r(ctx, w.x + 10, w.y + 16, w.w - 20, w.h - 21, '#8ecae6');
        break;

      case 'bath_sink':
        r(ctx, w.x, w.y, w.w, w.h, '#8da4b0');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, w.h - 5, '#e6eef2');
        r(ctx, w.x + 14, w.y + 7, w.w - 28, w.h - 13, '#cbdbe3');
        r(ctx, w.x + 16, w.y + 9, w.w - 32, w.h - 17, '#f8fbfc');
        break;

      case 'kitchen_counter':
        r(ctx, w.x, w.y, w.w, w.h, '#5e3c22');
        // Warm speckled stone countertop
        r(ctx, w.x + 2, w.y + 2, w.w - 4, w.h - 6, '#e8dcc7');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, 2, '#fff7e8');
        // Stainless sink basin on left
        r(ctx, w.x + 16, w.y + 7, 44, 24, '#6b7e8c');
        r(ctx, w.x + 19, w.y + 10, 38, 18, '#95a7b5');
        r(ctx, w.x + 36, w.y + 17, 4, 4, '#475569');
        // Built-in stove chassis
        r(ctx, w.x + 104, w.y + 6, 56, 28, '#2b2725');
        r(ctx, w.x + 106, w.y + 8, 52, 24, '#3d3835');
        // Tiny spice jars on right
        r(ctx, w.x + 184, w.y + 10, 8, 10, '#e07a5f');
        r(ctx, w.x + 196, w.y + 12, 8, 8, '#f5b841');
        break;

      case 'fridge':
        r(ctx, w.x, w.y, w.w, w.h, '#94a3b8');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, w.h - 6, '#f1f5f9');
        r(ctx, w.x + 4, w.y + 4, w.w - 8, 4, '#ffffff');
        r(ctx, w.x + w.w - 9, w.y + 14, 3.5, 22, '#64748b');
        // Cute magnets
        r(ctx, w.x + 8, w.y + 16, 5, 5, '#e05a47');
        r(ctx, w.x + 16, w.y + 24, 4, 4, '#f5b841');
        break;

      case 'prep_counter':
        r(ctx, w.x, w.y, w.w, w.h, '#5e3c22');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, w.h - 6, '#e8dcc7');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, 2, '#fff7e8');
        // Wooden chopping board + knife
        r(ctx, w.x + 22, w.y + 9, 36, 22, '#b87d48');
        r(ctx, w.x + 24, w.y + 11, 32, 18, '#cf945d');
        r(ctx, w.x + 46, w.y + 14, 3, 12, '#cbd5e1');
        // Fruit bowl
        r(ctx, w.x + 92, w.y + 9, 26, 22, '#c4653b');
        r(ctx, w.x + 95, w.y + 12, 20, 16, '#8f4022');
        r(ctx, w.x + 97, w.y + 14, 7, 7, '#ef4444');
        r(ctx, w.x + 106, w.y + 16, 7, 7, '#facc15');
        break;

      case 'sofa':
        r(ctx, w.x, w.y, w.w, w.h, '#4a3226');
        r(ctx, w.x + 3, w.y + 3, w.w - 6, w.h - 6, '#bf5f38');
        // 3 plump cushions with highlight
        [10, 47, 84].forEach((ox) => {
          r(ctx, w.x + ox, w.y + 9, 32, w.h - 16, '#e07b4e');
          r(ctx, w.x + ox + 2, w.y + 11, 28, 4, '#f09e75');
        });
        // Rolled armrests
        r(ctx, w.x + 2, w.y + 5, 7, w.h - 10, '#a34d2c');
        r(ctx, w.x + w.w - 9, w.y + 5, 7, w.h - 10, '#a34d2c');
        // Accent mustard pillow
        r(ctx, w.x + 14, w.y + 12, 14, 14, '#f5b841');
        break;

      case 'coffee_table':
        r(ctx, w.x, w.y, w.w, w.h, '#4d2f18');
        r(ctx, w.x + 3, w.y + 3, w.w - 6, w.h - 7, '#9e683a');
        r(ctx, w.x + 5, w.y + 5, w.w - 10, 3, '#c48d5a');
        // Coaster + ceramic mug
        r(ctx, w.x + 14, w.y + 10, 12, 12, '#6b4226');
        r(ctx, w.x + 16, w.y + 12, 8, 8, '#fff5e0');
        r(ctx, w.x + 18, w.y + 14, 4, 4, '#5c341d');
        // Open magazine
        r(ctx, w.x + 36, w.y + 11, 24, 15, '#e2e8f0');
        r(ctx, w.x + 47, w.y + 11, 2, 15, '#94a3b8');
        break;

      case 'tv_unit':
        r(ctx, w.x, w.y, w.w, w.h, '#362014');
        r(ctx, w.x + 2, w.y + 2, w.w - 4, w.h - 4, '#593723');
        r(ctx, w.x + 16, w.y + 4, 64, 11, '#0f172a');
        r(ctx, w.x + 18, w.y + 5, 60, 2, 'rgba(125,211,252,0.28)');
        r(ctx, w.x + 84, w.y + 9, 3, 3, '#22c55e');
        break;

      case 'bookshelf':
        r(ctx, w.x, w.y, w.w, w.h, '#4a2d18');
        r(ctx, w.x + 3, w.y + 3, w.w - 6, w.h - 6, '#87542e');
        ['#e05a47', '#f5b841', '#4d9a5a', '#4f81bd', '#c4653b', '#9b59b6'].forEach(
          (c, i) => {
            const bh = i % 2 === 0 ? 12 : 10;
            r(ctx, w.x + 8 + i * 16, w.y + 7, 11, bh, c);
            r(ctx, w.x + 9 + i * 16, w.y + 9, 9, 1.5, 'rgba(255,255,255,0.45)');
          },
        );
        break;

      default:
        r(ctx, w.x, w.y, w.w, w.h, '#8d5b34');
    }
  }

  // Lush potted plants with layered leaves & terracotta rims
  [
    { x: 300, y: 422 },
    { x: 676, y: 292 },
    { x: 54, y: 162 },
  ].forEach((p) => {
    ctx.fillStyle = 'rgba(28,16,8,0.26)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 3, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    r(ctx, p.x - 6, p.y - 6, 12, 11, '#b85c36');
    r(ctx, p.x - 7, p.y - 8, 14, 3, '#d97b4a');
    r(ctx, p.x - 10, p.y - 10, 9, 7, '#3d7a36');
    r(ctx, p.x + 1, p.y - 10, 9, 7, '#4d9645');
    r(ctx, p.x - 5, p.y - 14, 10, 8, '#68b55d');
    r(ctx, p.x - 2, p.y - 12, 4, 3, '#8dd47f');
  });
}

function drawDoor(ctx: CanvasRenderingContext2D, d: PhysicalDoor) {
  ctx.save();
  const angle = d.openProgress * (Math.PI / 2) * (d.isMainExit ? 1 : -1);

  if (d.orientation === 'horizontal') {
    ctx.translate(d.x, d.y + d.h / 2);
    ctx.rotate(angle);
    r(ctx, 0, -4.5, d.w, 9, '#4a2d18');
    r(ctx, 1, -3.5, d.w - 2, 7, d.isMainExit ? '#a85a30' : '#8f5f37');
    r(ctx, 2, -2, d.w - 4, 2, d.isMainExit ? '#d47f4b' : '#bf8b5a');
    // Brass handle highlight
    r(ctx, d.w - 11, -2.5, 6, 5, '#c89b3b');
    r(ctx, d.w - 10, -2, 4, 3, '#f7dc88');
    if (d.isMainExit) {
      r(ctx, d.w - 19, -2, 4.5, 4.5, d.locked ? '#22c55e' : '#ef4444');
    }
  } else {
    ctx.translate(d.x + d.w / 2, d.y);
    ctx.rotate(angle);
    r(ctx, -4.5, 0, 9, d.h, '#4a2d18');
    r(ctx, -3.5, 1, 7, d.h - 2, '#8f5f37');
    r(ctx, -2, 2, 2, d.h - 4, '#bf8b5a');
    r(ctx, -2.5, d.h - 11, 5, 6, '#f7dc88');
  }

  ctx.restore();
}

function drawHouseholdClues(
  ctx: CanvasRenderingContext2D,
  objects: HouseholdObject[],
  t: number,
) {
  for (const obj of objects) {
    const unsafe = obj.state === 'UNSAFE';

    if (obj.id === 'stove') {
      // Cast-iron grates & brass rings
      r(ctx, 132, 234, 22, 20, '#201e1d');
      r(ctx, 160, 234, 22, 20, '#201e1d');
      ctx.strokeStyle = '#524b47';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(134, 236, 18, 16);
      ctx.strokeRect(162, 236, 18, 16);
      // Front control dials
      r(ctx, 137, 258, 6, 4.5, unsafe ? '#ef4444' : '#cbd5e1');
      r(ctx, 152, 258, 6, 4.5, '#94a3b8');
      r(ctx, 168, 258, 6, 4.5, '#94a3b8');
      if (unsafe) {
        const f = Math.sin(t * 18) * 1.6;
        // Soft warm radial glow cast onto counter
        const glow = ctx.createRadialGradient(143, 244, 2, 143, 244, 28);
        glow.addColorStop(0, 'rgba(255, 155, 45, 0.52)');
        glow.addColorStop(1, 'rgba(255, 120, 25, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(114, 218, 58, 52);
        // Layered pixel flame
        r(ctx, 136, 239 - f * 0.5, 14, 10 + f * 0.5, '#f06424');
        r(ctx, 139, 240 - f * 0.3, 8, 8, '#ffbe3d');
        r(ctx, 141, 242, 4, 5, '#fff6cc');
      }
    }

    if (obj.id === 'window') {
      r(ctx, 210, 203, 50, 14, '#54331a');
      r(ctx, 214, 206, 42, 8, unsafe ? '#7dd3fc' : '#a8c6d4');
      if (unsafe) {
        const sway = Math.sin(t * 5) * 4;
        r(ctx, 215, 214, 11, 15 + Math.abs(sway) * 0.6, '#fff5e0');
        r(ctx, 243 + sway, 214, 11, 13, '#fff5e0');
        // Soft sunlight patch inside room
        ctx.fillStyle = 'rgba(255, 247, 204, 0.18)';
        ctx.fillRect(216, 216, 38, 22);
        const w = (t * 16) % 10;
        r(ctx, 227, 218 + w, 12, 1.5, 'rgba(255,255,255,0.85)');
      } else {
        r(ctx, 234, 206, 2, 8, '#54331a');
        r(ctx, 231, 209, 8, 3, '#f7dc88');
      }
    }

    if (obj.id === 'tap') {
      // Polished chrome dual-handle faucet
      r(ctx, 417, 30, 22, 13, '#7e93a3');
      r(ctx, 424, 28, 8, 17, '#cbd5e1');
      r(ctx, 426, 28, 3, 16, '#f8fafc');
      r(ctx, 413, 32, 7, 4, unsafe ? '#ef4444' : '#475569');
      r(ctx, 436, 32, 7, 4, '#475569');
      if (unsafe) {
        const s = (t * 22) % 6;
        r(ctx, 426, 44, 4, 16, '#38bdf8');
        r(ctx, 427, 44 + s, 2, 5, '#e0f7ff');
        // Concentric water ripple in sink
        ctx.strokeStyle = 'rgba(224,247,255,0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(428, 56, 7 + (s % 4) * 1.6, 3 + (s % 3) * 0.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (obj.id === 'iron') {
      r(ctx, 254, 146, 22, 2.5, '#334155');
      if (unsafe) {
        // Warm glow around active iron
        const ig = ctx.createRadialGradient(286, 146, 2, 286, 146, 24);
        ig.addColorStop(0, 'rgba(239,68,68,0.45)');
        ig.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = ig;
        ctx.fillRect(262, 122, 48, 48);
        r(ctx, 272, 138, 28, 18, '#b91c1c');
        r(ctx, 275, 141, 20, 11, '#ef4444');
        r(ctx, 291, 143, 5, 5, '#fef08a');
        const w = (t * 10) % 7;
        r(ctx, 278, 129 - w, 4, 4, 'rgba(255,245,220,0.75)');
      } else {
        r(ctx, 274, 139, 22, 16, '#1d4ed8');
        r(ctx, 277, 142, 15, 10, '#60a5fa');
        r(ctx, 290, 144, 4, 4, '#94a3b8');
      }
    }

    if (obj.id === 'light') {
      r(ctx, 114, 195, 16, 12, '#fff5e0');
      r(ctx, 116, 197, 12, 8, '#cbd5e1');
      r(ctx, 119, unsafe ? 197 : 201, 6, 4, unsafe ? '#ef4444' : '#334155');
    }
  }
}

export function drawTopDownPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: Direction,
  mood: CharacterMood,
  t: number,
) {
  ctx.save();
  ctx.translate(x, y);

  // Soft oval contact shadow
  ctx.fillStyle = 'rgba(28, 16, 8, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 7.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  const step = mood === 'walking' ? Math.sin(t * 14) * 3 : 0;
  const bob = mood === 'walking' ? Math.abs(Math.sin(t * 14)) * -2 : 0;
  ctx.translate(0, bob);

  // Denim legs & sneakers with white sole highlight
  r(ctx, -5, -6 + step, 4, 5.5, '#35567a');
  r(ctx, 1, -6 - step, 4, 5.5, '#2b4766');
  r(ctx, -5, -1.5 + step, 4.5, 2, '#fff5e0');
  r(ctx, 1, -1.5 - step, 4.5, 2, '#e6dcc8');

  // Backpack straps / body by direction
  if (dir === 'down') {
    r(ctx, -8.5, -18, 3, 10, '#804422');
    r(ctx, 5.5, -18, 3, 10, '#804422');
  } else if (dir === 'left') {
    r(ctx, 4, -18, 6.5, 11.5, '#804422');
    r(ctx, 6, -14, 3.5, 4, '#c7773e');
  } else if (dir === 'right') {
    r(ctx, -10.5, -18, 6.5, 11.5, '#804422');
    r(ctx, -9.5, -14, 3.5, 4, '#c7773e');
  }

  // Shaded mustard hoodie torso with collar & drawstring
  r(ctx, -6, -19, 12, 13, '#d98b24');
  r(ctx, -5, -18, 10, 10, '#f0a63a');
  r(ctx, -2.5, -18, 5, 2, '#b86e18');
  if (dir === 'down') {
    r(ctx, -1.5, -16, 1, 5, '#fff4dc');
    r(ctx, 1, -16, 1, 5, '#fff4dc');
  }

  if (mood === 'opening') {
    if (dir === 'up') r(ctx, -2, -26, 4, 8, '#f5c69c');
    else if (dir === 'down') r(ctx, -2, -8, 4, 8, '#f5c69c');
    else if (dir === 'left') r(ctx, -12, -16, 7, 4, '#f5c69c');
    else r(ctx, 5, -16, 7, 4, '#f5c69c');
  }

  if (dir === 'up') {
    r(ctx, -5.5, -18, 11, 11.5, '#804422');
    r(ctx, -3.5, -15, 7, 4.5, '#c7773e');
    r(ctx, -1, -15, 2, 1.5, '#f5d47a'); // buckle
  }

  // Head + warm fluffy hair crown highlight
  r(ctx, -6, -30, 12, 12, '#f5c69c');
  r(ctx, -7, -33, 14, 6, '#3d2316');
  r(ctx, -5, -34, 10, 2, '#593624');
  r(ctx, -3, -33, 6, 1.5, '#734a33');

  if (dir === 'up') {
    r(ctx, -6, -30, 12, 9, '#3d2316');
  } else if (dir === 'down') {
    // Rosy cheeks + crisp expressive eyes
    r(ctx, -4.5, -21.5, 2, 1.5, 'rgba(224,90,71,0.38)');
    r(ctx, 2.5, -21.5, 2, 1.5, 'rgba(224,90,71,0.38)');
    r(ctx, -3.5, -24.5, 2, 2.5, '#1f120b');
    r(ctx, 1.8, -24.5, 2, 2.5, '#1f120b');
    if (mood === 'panicking' || mood === 'worried' || mood === 'sweating') {
      r(ctx, -1.5, -20.5, 3, 2, '#3d2618');
    } else {
      r(ctx, -1.5, -20.5, 3, 1.2, '#7d4b31');
    }
  } else if (dir === 'left') {
    r(ctx, -5, -24.5, 2, 2.5, '#1f120b');
    r(ctx, -1, -30, 7, 5, '#3d2316');
  } else {
    r(ctx, 3, -24.5, 2, 2.5, '#1f120b');
    r(ctx, -6, -30, 7, 5, '#3d2316');
  }

  if (mood === 'sweating' || mood === 'panicking' || mood === 'worried') {
    const sy = (t * 8) % 3;
    r(ctx, 7, -28 + sy, 3, 4.5, '#67d4ff');
    r(ctx, 7.6, -27 + sy, 1, 1.8, '#ffffff');
  }

  ctx.restore();
}

export function drawTopDownHouse(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  objects: HouseholdObject[],
  doors: PhysicalDoor[],
  playerX: number,
  playerY: number,
  playerDir: Direction,
  playerMood: CharacterMood,
  t: number,
) {
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  ctx.translate(-Math.round(camX * 2) / 2, -Math.round(camY * 2) / 2);

  r(ctx, 0, 0, WORLD_W, WORLD_H, '#26170e');
  drawFloors(ctx);
  drawFurnitureAndWalls(ctx);
  drawHouseholdClues(ctx, objects, t);

  // Dynamic Bedroom lighting controlled LIVE by the light switch
  const bedroomLight = objects.find((o) => o.id === 'light');
  if (bedroomLight && bedroomLight.state === 'SAFE') {
    ctx.fillStyle = 'rgba(22, 18, 36, 0.38)';
    ctx.fillRect(16, 16, 340, 188);
  } else {
    const lg = ctx.createRadialGradient(180, 108, 18, 180, 108, 195);
    lg.addColorStop(0, 'rgba(255, 232, 152, 0.28)');
    lg.addColorStop(1, 'rgba(255, 224, 130, 0.04)');
    ctx.fillStyle = lg;
    ctx.fillRect(16, 16, 340, 188);
  }

  for (const d of doors) {
    drawDoor(ctx, d);
  }

  drawTopDownPlayer(ctx, playerX, playerY, playerDir, playerMood, t);

  ctx.restore();
}

export function drawScooterOutdoor(
  ctx: CanvasRenderingContext2D,
  scooterX: number,
  scooterFacing: 1 | -1,
  playerMood: CharacterMood,
  hasHazard: boolean,
  roadScroll: number,
  isUTurning: boolean,
  t: number,
) {
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);

  // Multi-band golden-hour sky
  const sky = ctx.createLinearGradient(0, 0, 0, 185);
  sky.addColorStop(0, '#eb9f48');
  sky.addColorStop(0.5, '#f9d48c');
  sky.addColorStop(1, '#fff3cf');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VW, 185);

  // Glowing morning sun
  const sunGlow = ctx.createRadialGradient(392, 50, 6, 392, 50, 56);
  sunGlow.addColorStop(0, 'rgba(255,248,200,0.95)');
  sunGlow.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(330, 0, 130, 120);
  r(ctx, 376, 34, 32, 32, '#fff4bd');

  // Layered drifting clouds
  const cx1 = ((40 + t * 8) % (VW + 80)) - 40;
  const cx2 = ((250 + t * 5) % (VW + 80)) - 40;
  [cx1, cx2].forEach((cx, i) => {
    const cy = i === 0 ? 48 : 66;
    r(ctx, cx, cy, 46, 12, '#fffaf0');
    r(ctx, cx + 8, cy - 8, 26, 10, '#fffaf0');
    r(ctx, cx + 4, cy + 9, 38, 3, '#f2d9b8');
  });

  // Layered rolling hills
  r(ctx, 0, 152, VW, 44, '#7ba358');
  r(ctx, 160, 136, 180, 22, '#6d944c');
  r(ctx, 320, 145, 160, 18, '#84ad61');

  // Cozy house behind the scooter
  const hx = Math.round(36 - (roadScroll % 900) * 0.25);
  if (hx > -160) {
    r(ctx, hx - 8, 102, 118, 18, '#a6422e');
    r(ctx, hx, 90, 102, 14, '#c75942');
    r(ctx, hx + 4, 120, 94, 68, '#f5e4be');
    r(ctx, hx + 42, 144, 22, 44, '#7d4926');
    r(ctx, hx + 14, 136, 20, 18, '#9cd2e8');
    r(ctx, hx + 72, 136, 20, 18, '#9cd2e8');
    if (hasHazard) {
      r(ctx, hx + 78, 72, 14, 22, '#7d4c3b');
      const s = (t * 10) % 16;
      r(ctx, hx + 80 + (s % 4), 60 - s, 10, 8, 'rgba(90,75,65,0.52)');
    }
  }

  // Picket fence with post caps
  for (let fx = -(Math.round(roadScroll) % 24); fx < VW + 24; fx += 24) {
    r(ctx, fx, 174, 6, 20, '#fff4dc');
    r(ctx, fx + 1, 171, 4, 3, '#fff4dc');
    r(ctx, fx - 4, 180, 24, 4, '#e6ceaa');
  }

  // Detailed paved road with curbs
  r(ctx, 0, 192, VW, VH - 192, '#47403c');
  r(ctx, 0, 192, VW, 4, '#736a64');
  for (let rx = -(Math.round(roadScroll * 2) % 48); rx < VW + 48; rx += 48) {
    r(ctx, rx, 226, 26, 4, '#f5d47a');
  }

  ctx.save();
  const vib = Math.sin(t * 36) * 0.6;
  ctx.translate(scooterX, 214 + vib);
  ctx.scale(scooterFacing, 1);

  const ep = (t * 12) % 10;
  r(ctx, -38 - ep * 2, -6, 7, 5, 'rgba(255,248,230,0.68)');
  if (isUTurning) {
    r(ctx, -50, 2, 34, 3, '#2b2623');
    r(ctx, -18, 0, 10, 3, '#ffe07a');
  }

  // Detailed scooter wheels & coral-cream body
  const spin = Math.floor(t * 18) % 2;
  r(ctx, -26, -10, 16, 16, '#1f1a18');
  r(ctx, -22, -6, 8, 8, spin ? '#e2e8f0' : '#94a3b8');
  r(ctx, 14, -10, 16, 16, '#1f1a18');
  r(ctx, 18, -6, 8, 8, spin ? '#e2e8f0' : '#94a3b8');

  r(ctx, -28, -22, 36, 14, '#d94f3d');
  r(ctx, -26, -20, 32, 4, '#eb6e5b');
  r(ctx, -24, -26, 20, 6, '#3d2618');
  r(ctx, -4, -12, 24, 6, '#fff4dc');
  r(ctx, 12, -38, 12, 28, '#d94f3d');
  r(ctx, 18, -36, 8, 8, '#fff2b2');
  r(ctx, 8, -42, 12, 4, '#3d2618');

  // Subtle headlight beam cone
  const beam = ctx.createLinearGradient(26, -32, 92, -32);
  beam.addColorStop(0, 'rgba(255,244,184,0.42)');
  beam.addColorStop(1, 'rgba(255,244,184,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(26, -36);
  ctx.lineTo(94, -48);
  ctx.lineTo(94, -14);
  ctx.lineTo(26, -28);
  ctx.closePath();
  ctx.fill();

  drawTopDownPlayer(ctx, -8, -14, 'right', playerMood, t);
  ctx.restore();

  ctx.restore();
}
