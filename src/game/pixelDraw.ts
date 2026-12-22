import { FLOOR_Y, WORLD_WIDTH } from './objects';
import type { CharacterMood, HouseholdObject, HouseholdObjectId } from './types';

export const VW = 480;
export const VH = 270;

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawPlant(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Terracotta pot
  px(ctx, x - 6, y - 10, 12, 10, '#c4653b');
  px(ctx, x - 8, y - 13, 16, 4, '#d97b4a');
  px(ctx, x - 5, y - 10, 10, 2, '#9a4726');
  // Leaves
  px(ctx, x - 3, y - 24, 6, 11, '#588c48');
  px(ctx, x - 10, y - 20, 7, 5, '#477639');
  px(ctx, x + 3, y - 21, 8, 5, '#68a355');
  px(ctx, x - 8, y - 27, 5, 5, '#68a355');
  px(ctx, x + 3, y - 26, 5, 5, '#477639');
}

function drawClock(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  px(ctx, x - 10, y - 10, 20, 20, '#5a3a22');
  px(ctx, x - 8, y - 8, 16, 16, '#fff6e0');
  px(ctx, x - 1, y - 1, 2, 2, '#3d2618');
  // Hands
  px(ctx, x, y - 6, 1, 6, '#3d2618');
  const mx = Math.round(Math.sin(t * 0.4) * 5);
  const my = Math.round(-Math.cos(t * 0.4) * 5);
  px(ctx, x, y, mx || 1, 1, '#c4653b');
  void my;
}

function drawHouseObject(
  ctx: CanvasRenderingContext2D,
  obj: HouseholdObject,
  t: number,
  isNearby: boolean,
  highlightFix: boolean,
) {
  const x = obj.x;
  const unsafe = obj.state === 'UNSAFE';

  // Soft warm highlight behind nearby interactable object
  if (isNearby || highlightFix) {
    const pulse = 0.25 + Math.abs(Math.sin(t * 6)) * 0.22;
    ctx.fillStyle = highlightFix
      ? `rgba(239, 68, 68, ${pulse})`
      : `rgba(255, 224, 130, ${pulse})`;
    ctx.fillRect(x - 28, FLOOR_Y - 110, 56, 112);
  }

  switch (obj.id) {
    case 'tap': {
      // Kitchen counter + sink
      px(ctx, x - 34, FLOOR_Y - 40, 68, 40, '#8d5d38');
      px(ctx, x - 36, FLOOR_Y - 44, 72, 6, '#e8d7bc');
      px(ctx, x - 20, FLOOR_Y - 44, 40, 4, '#6b7e8c');
      // Cabinet doors
      px(ctx, x - 28, FLOOR_Y - 32, 24, 26, '#754b2c');
      px(ctx, x + 4, FLOOR_Y - 32, 24, 26, '#754b2c');
      px(ctx, x - 8, FLOOR_Y - 22, 3, 6, '#e5b864');
      px(ctx, x + 5, FLOOR_Y - 22, 3, 6, '#e5b864');
      // Faucet pipe
      px(ctx, x - 3, FLOOR_Y - 64, 6, 20, '#9fb0bd');
      px(ctx, x - 3, FLOOR_Y - 64, 16, 5, '#b8c7d4');
      px(ctx, x + 10, FLOOR_Y - 60, 4, 7, '#899aa8');
      // Handle
      px(ctx, x - 12, FLOOR_Y - 60, 8, 3, unsafe ? '#e0533c' : '#53626e');
      if (unsafe) {
        // Running water stream + splash!
        const shift = Math.floor(t * 24) % 4;
        px(ctx, x + 10, FLOOR_Y - 53, 4, 11, '#4db8f0');
        px(ctx, x + 11, FLOOR_Y - 53 + shift, 2, 4, '#c4eeff');
        px(ctx, x + 4, FLOOR_Y - 46, 16, 3, '#7cd1fa');
        // Droplet particles
        px(ctx, x + 2 + (shift % 2), FLOOR_Y - 50, 2, 2, '#c4eeff');
        px(ctx, x + 19, FLOOR_Y - 49 - (shift % 2), 2, 2, '#c4eeff');
      }
      break;
    }

    case 'stove': {
      // Stove body
      px(ctx, x - 30, FLOOR_Y - 44, 60, 44, '#e6dcc8');
      px(ctx, x - 32, FLOOR_Y - 47, 64, 5, '#474340');
      // Oven door
      px(ctx, x - 24, FLOOR_Y - 30, 48, 24, '#3b3734');
      px(ctx, x - 18, FLOOR_Y - 24, 36, 12, '#61564f');
      px(ctx, x - 20, FLOOR_Y - 34, 40, 3, '#b8a995');
      // Knobs
      for (let i = -2; i <= 1; i++) {
        const kx = x + i * 12 + 4;
        px(ctx, kx, FLOOR_Y - 41, 6, 5, i === 0 && unsafe ? '#e0533c' : '#4a3d33');
      }
      // Range hood above
      px(ctx, x - 14, FLOOR_Y - 142, 28, 30, '#8f8479');
      px(ctx, x - 34, FLOOR_Y - 114, 68, 12, '#a89c8f');
      px(ctx, x - 34, FLOOR_Y - 104, 68, 3, '#635951');
      // Grates
      px(ctx, x - 22, FLOOR_Y - 50, 18, 4, '#2b2623');
      px(ctx, x + 4, FLOOR_Y - 50, 18, 4, '#2b2623');
      // Small pot on left burner
      px(ctx, x - 20, FLOOR_Y - 62, 16, 12, '#c4653b');
      px(ctx, x - 22, FLOOR_Y - 65, 20, 3, '#a04d28');
      if (unsafe) {
        // Warm flickering flame halo
        const f = Math.floor(t * 14) % 3;
        ctx.fillStyle = 'rgba(255, 145, 45, 0.24)';
        ctx.fillRect(x - 2, FLOOR_Y - 78, 30, 30);
        // Orange + yellow pixel flame on right burner
        px(ctx, x + 5, FLOOR_Y - 58 - f, 16, 9 + f, '#f07427');
        px(ctx, x + 8, FLOOR_Y - 63 - (f % 2), 10, 10, '#f5b841');
        px(ctx, x + 11, FLOOR_Y - 57, 4, 6, '#fff4b8');
        // Smoke wisps
        px(ctx, x + 10 + (f - 1) * 2, FLOOR_Y - 78 - f * 2, 4, 3, 'rgba(255,245,220,0.65)');
      }
      break;
    }

    case 'window': {
      // Wooden window frame
      px(ctx, x - 38, FLOOR_Y - 122, 76, 68, '#7a4f2c');
      px(ctx, x - 42, FLOOR_Y - 54, 84, 6, '#5c3a1f');
      if (unsafe) {
        // OPEN: bright morning sky + breeze lines + swinging curtain
        px(ctx, x - 32, FLOOR_Y - 116, 64, 56, '#7dd3fc');
        px(ctx, x - 24, FLOOR_Y - 104, 16, 6, '#fff9eb');
        px(ctx, x - 20, FLOOR_Y - 108, 10, 4, '#fff9eb');
        px(ctx, x + 8, FLOOR_Y - 94, 14, 5, '#fff9eb');
        // Slid-open glass pane on left half only
        px(ctx, x - 32, FLOOR_Y - 116, 28, 56, 'rgba(255,255,255,0.3)');
        px(ctx, x - 4, FLOOR_Y - 116, 3, 56, '#7a4f2c');
        // Wind lines blowing inside
        const w = (Math.floor(t * 20) % 14);
        px(ctx, x + 6 - w, FLOOR_Y - 96, 12, 2, 'rgba(255,255,255,0.85)');
        px(ctx, x + 14 - w, FLOOR_Y - 78, 10, 2, 'rgba(255,255,255,0.75)');
      } else {
        // CLOSED: fully shut glass panes with cross muntins + latch
        px(ctx, x - 32, FLOOR_Y - 116, 64, 56, '#9cd2e8');
        px(ctx, x - 32, FLOOR_Y - 116, 64, 56, 'rgba(255,248,225,0.18)');
        px(ctx, x - 2, FLOOR_Y - 116, 4, 56, '#7a4f2c');
        px(ctx, x - 32, FLOOR_Y - 90, 64, 4, '#7a4f2c');
        // Diagonal reflection
        px(ctx, x - 24, FLOOR_Y - 108, 8, 3, '#e8f7fc');
        px(ctx, x - 20, FLOOR_Y - 104, 6, 3, '#e8f7fc');
        // Closed latch
        px(ctx, x - 5, FLOOR_Y - 92, 10, 4, '#d9a441');
      }
      // Curtains on sides
      const sway = unsafe ? Math.round(Math.sin(t * 6) * 5) : 0;
      px(ctx, x - 40, FLOOR_Y - 120, 11, 66, '#f5d293');
      px(ctx, x + 29 + sway, FLOOR_Y - 120, 11, 66, '#f5d293');
      break;
    }

    case 'iron': {
      // Wall outlet on left
      const ox = x - 28;
      const oy = FLOOR_Y - 62;
      px(ctx, ox - 8, oy - 10, 16, 20, '#fff4dc');
      px(ctx, ox - 4, oy - 5, 3, 4, '#3d2618');
      px(ctx, ox + 2, oy - 5, 3, 4, '#3d2618');
      // Ironing board
      px(ctx, x - 14, FLOOR_Y - 38, 4, 38, '#7d6e62');
      px(ctx, x + 24, FLOOR_Y - 38, 4, 38, '#7d6e62');
      px(ctx, x - 22, FLOOR_Y - 42, 60, 7, '#f2d9b6');
      px(ctx, x - 22, FLOOR_Y - 42, 60, 3, '#fff6e5');
      // Cord
      if (unsafe) {
        // Connected plug glowing!
        ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.fillRect(ox - 12, oy - 14, 24, 28);
        px(ctx, ox - 5, oy - 4, 12, 9, '#e0533c');
        px(ctx, ox + 6, oy + 1, 14, 3, '#e0533c');
        px(ctx, ox + 16, oy + 4, 3, 16, '#e0533c');
        // Flat glowing hot iron on board
        px(ctx, x - 6, FLOOR_Y - 47, 26, 5, '#e89d54');
        px(ctx, x - 4, FLOOR_Y - 56, 22, 9, '#d9534f');
        px(ctx, x, FLOOR_Y - 61, 14, 5, '#3d2618');
        // Animated heat wisps
        const h = Math.floor(t * 10) % 6;
        px(ctx, x + 1, FLOOR_Y - 68 - h, 3, 4, '#f59e0b');
        px(ctx, x + 11, FLOOR_Y - 72 - ((h + 3) % 6), 3, 4, '#ef4444');
      } else {
        // Unplugged hanging cord
        px(ctx, ox + 14, oy + 6, 8, 9, '#5c6670');
        px(ctx, ox + 15, oy + 1, 2, 5, '#cbd5e1');
        px(ctx, ox + 19, oy + 1, 2, 5, '#cbd5e1');
        px(ctx, ox + 17, oy + 15, 3, 14, '#475569');
        // Upright cool iron
        px(ctx, x + 8, FLOOR_Y - 66, 8, 24, '#4f81bd');
        px(ctx, x + 16, FLOOR_Y - 66, 4, 24, '#9fb0bd');
        px(ctx, x + 4, FLOOR_Y - 60, 4, 14, '#3d2618');
      }
      break;
    }

    case 'light': {
      // Overhead warm wall sconce lamp
      px(ctx, x - 4, FLOOR_Y - 122, 8, 12, '#6b492b');
      px(ctx, x - 12, FLOOR_Y - 110, 24, 10, unsafe ? '#ffe07a' : '#8a8275');
      if (unsafe) {
        ctx.fillStyle = 'rgba(255, 224, 120, 0.28)';
        ctx.fillRect(x - 42, FLOOR_Y - 110, 84, 72);
        px(ctx, x - 6, FLOOR_Y - 102, 12, 4, '#fff8d6');
      }
      // Switch plate on wall
      px(ctx, x - 8, FLOOR_Y - 72, 16, 22, '#fff5e0');
      px(ctx, x - 4, FLOOR_Y - 67, 8, 12, '#d1c2a5');
      if (unsafe) {
        px(ctx, x - 3, FLOOR_Y - 66, 6, 6, '#e0533c');
        px(ctx, x - 2, FLOOR_Y - 64, 4, 2, '#ffe07a');
      } else {
        px(ctx, x - 3, FLOOR_Y - 61, 6, 6, '#4a5568');
      }
      break;
    }

    case 'door': {
      // Entry door frame
      px(ctx, x - 28, FLOOR_Y - 114, 56, 114, '#5e3c22');
      // Dark interior crack when unlocked
      if (unsafe) {
        px(ctx, x - 22, FLOOR_Y - 108, 44, 108, '#1e140d');
      }
      const dx = unsafe ? -4 : 0;
      px(ctx, x - 22 + dx, FLOOR_Y - 108, 44, 108, '#9e6237');
      // Panels
      px(ctx, x - 16 + dx, FLOOR_Y - 96, 32, 36, '#824d28');
      px(ctx, x - 16 + dx, FLOOR_Y - 48, 32, 36, '#824d28');
      // Knob
      px(ctx, x + 10 + dx, FLOOR_Y - 56, 6, 6, '#f0c451');
      // Deadbolt indicator light
      px(ctx, x + 10 + dx, FLOOR_Y - 69, 6, 6, unsafe ? '#ef4444' : '#22c55e');
      if (!unsafe) {
        // Horizontal locked bolt bar
        px(ctx, x + 16, FLOOR_Y - 68, 8, 4, '#cbd5e1');
      }
      // Doormat
      px(ctx, x - 22, FLOOR_Y - 2, 44, 5, '#b8763e');
      break;
    }
  }

  // Subtle indicator arrow above nearby / target object
  if (highlightFix) {
    const bob = Math.round(Math.sin(t * 8) * 3);
    px(ctx, x - 5, FLOOR_Y - 128 + bob, 10, 6, '#ef4444');
    px(ctx, x - 3, FLOOR_Y - 122 + bob, 6, 4, '#ef4444');
    px(ctx, x - 1, FLOOR_Y - 118 + bob, 2, 2, '#ef4444');
  } else if (isNearby) {
    const bob = Math.round(Math.sin(t * 6) * 2);
    px(ctx, x - 12, FLOOR_Y - 134 + bob, 24, 13, '#3d2618');
    px(ctx, x - 11, FLOOR_Y - 133 + bob, 22, 11, '#f5b841');
    ctx.fillStyle = '#2b1a10';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('[E]', x, FLOOR_Y - 125 + bob);
  }
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  mood: CharacterMood,
  t: number,
  hasBackpack = true,
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Subtle shadow on floor
  ctx.fillStyle = 'rgba(43, 26, 16, 0.28)';
  ctx.fillRect(-10, -2, 20, 4);

  const bob =
    mood === 'walking'
      ? Math.round(Math.abs(Math.sin(t * 14)) * -3)
      : mood === 'celebrating'
        ? Math.round(Math.abs(Math.sin(t * 10)) * -6)
        : Math.round(Math.sin(t * 3) * -1);

  const shakeX =
    mood === 'panicking' ? Math.round(Math.sin(t * 48) * 1.5) : 0;

  ctx.translate(shakeX, bob);
  ctx.scale(facing, 1);

  // Legs (walking swing)
  const stride = mood === 'walking' ? Math.round(Math.sin(t * 14) * 5) : 0;
  px(ctx, -6 + stride, -14, 5, 11, '#395b80');
  px(ctx, 1 - stride, -14, 5, 11, '#2f4b6b');
  // Sneakers
  px(ctx, -7 + stride, -4, 7, 4, '#fff4dc');
  px(ctx, 1 - stride, -4, 7, 4, '#e6dcc8');

  // Backpack behind torso
  if (hasBackpack) {
    px(ctx, -13, -30, 8, 15, '#8f4f28');
    px(ctx, -11, -26, 5, 5, '#c4753d');
  }

  // Cozy mustard-orange hoodie torso
  px(ctx, -8, -32, 16, 18, '#e89d33');
  px(ctx, -8, -17, 16, 3, '#c77f1e');
  // Arms
  if (mood === 'celebrating') {
    px(ctx, -12, -40, 4, 14, '#e89d33');
    px(ctx, 8, -40, 4, 14, '#e89d33');
  } else if (mood === 'inspecting' || mood === 'thinking') {
    px(ctx, -10, -29, 4, 11, '#c77f1e');
    px(ctx, 6, -34, 5, 9, '#f5c69c');
  } else {
    px(ctx, -10, -29 - Math.round(stride * 0.4), 4, 12, '#c77f1e');
    px(ctx, 6, -29 + Math.round(stride * 0.4), 4, 12, '#e89d33');
  }

  // Head
  px(ctx, -9, -50, 18, 18, '#f5c69c');
  // Warm dark brown fluffy hair
  px(ctx, -10, -54, 20, 7, '#42281a');
  px(ctx, -10, -49, 4, 8, '#42281a');
  px(ctx, -6, -56, 12, 3, '#573624');

  // Expressive Eyes & Mouth based on mood
  if (mood === 'panicking' || mood === 'worried' || mood === 'sweating') {
    // Wide startled eyes
    px(ctx, -4, -44, 4, 4, '#fff8e8');
    px(ctx, 3, -44, 4, 4, '#fff8e8');
    px(ctx, -2, -43, 2, 2, '#1f120b');
    px(ctx, 5, -43, 2, 2, '#1f120b');
    // Wavy panicked mouth
    px(ctx, -1, -36, 5, 3, '#3d2618');
  } else if (mood === 'relieved' || mood === 'celebrating') {
    // Happy curved closed eyes
    px(ctx, -4, -43, 4, 2, '#2b1a10');
    px(ctx, 3, -43, 4, 2, '#2b1a10');
    // Big smile
    px(ctx, -2, -37, 6, 2, '#3d2618');
    px(ctx, -3, -38, 1, 1, '#3d2618');
    px(ctx, 4, -38, 1, 1, '#3d2618');
  } else {
    // Friendly crisp dot eyes
    px(ctx, -3, -43, 2, 3, '#2b1a10');
    px(ctx, 4, -43, 2, 3, '#2b1a10');
    if (mood === 'thinking' || mood === 'confused') {
      px(ctx, 0, -37, 4, 2, '#3d2618');
    } else {
      px(ctx, -1, -37, 5, 2, '#3d2618');
    }
  }

  // Sweat drop
  if (mood === 'sweating' || mood === 'panicking' || mood === 'worried') {
    const sy = Math.floor(t * 8) % 4;
    px(ctx, 9, -49 + sy, 3, 5, '#67d4ff');
    px(ctx, 10, -47 + sy, 1, 2, '#e0f7ff');
  }

  ctx.restore();
}

export function drawHouseScene(
  ctx: CanvasRenderingContext2D,
  camX: number,
  objects: HouseholdObject[],
  playerX: number,
  playerFacing: 1 | -1,
  playerMood: CharacterMood,
  nearbyId: HouseholdObjectId | null,
  fixTargetId: HouseholdObjectId | null,
  t: number,
) {
  ctx.save();
  ctx.translate(-Math.round(camX), 0);

  // Outer warm dark wood border
  px(ctx, 0, 0, WORLD_WIDTH, VH, '#2b1a10');

  // Ceiling
  px(ctx, 0, 0, WORLD_WIDTH, 42, '#5c3c24');
  px(ctx, 0, 38, WORLD_WIDTH, 6, '#3d2618');

  // Butter-yellow / warm cream interior walls
  px(ctx, 16, 44, WORLD_WIDTH - 32, FLOOR_Y - 44, '#f5e4be');

  // Kitchen backsplash tiles (left zone: x 30..280)
  for (let ty = 132; ty < FLOOR_Y - 40; ty += 12) {
    for (let tx = 40; tx < 276; tx += 16) {
      px(ctx, tx, ty, 15, 11, (tx + ty) % 32 === 0 ? '#ebe0cb' : '#dfd2ba');
    }
  }

  // Warm brown wood wainscoting across lower wall
  px(ctx, 16, FLOOR_Y - 38, WORLD_WIDTH - 32, 38, '#b8834d');
  px(ctx, 16, FLOOR_Y - 40, WORLD_WIDTH - 32, 4, '#8c5d30');
  for (let wx = 32; wx < WORLD_WIDTH - 32; wx += 48) {
    px(ctx, wx, FLOOR_Y - 32, 2, 28, '#9c6b3b');
  }

  // Warm oak plank floor
  px(ctx, 0, FLOOR_Y, WORLD_WIDTH, VH - FLOOR_Y, '#7d4e29');
  px(ctx, 0, FLOOR_Y, WORLD_WIDTH, 3, '#a66f3f');
  for (let fx = 0; fx < WORLD_WIDTH; fx += 44) {
    px(ctx, fx, FLOOR_Y + 6, 2, VH - FLOOR_Y, '#663f20');
  }
  px(ctx, 0, FLOOR_Y + 26, WORLD_WIDTH, 2, '#5c371b');

  // Cozy braided rug in living area
  px(ctx, 300, FLOOR_Y + 4, 130, 12, '#c4653b');
  px(ctx, 310, FLOOR_Y + 6, 110, 8, '#f0be67');

  // Cozy wall decorations
  drawClock(ctx, 290, 92, t);
  drawPlant(ctx, 48, FLOOR_Y);
  drawPlant(ctx, 642, FLOOR_Y);

  // Framed cozy landscape picture above ironing area
  px(ctx, 434, 72, 46, 34, '#6b4423');
  px(ctx, 438, 76, 38, 26, '#8ecae6');
  px(ctx, 438, 92, 38, 10, '#588c48');
  px(ctx, 458, 82, 8, 8, '#ffe07a');

  // Left & Right side walls
  px(ctx, 0, 0, 18, VH, '#3d2618');
  px(ctx, WORLD_WIDTH - 18, 0, 18, VH, '#3d2618');

  // Draw all 6 interactive household objects
  for (const obj of objects) {
    drawHouseObject(
      ctx,
      obj,
      t,
      nearbyId === obj.id,
      fixTargetId === obj.id,
    );
  }

  // Draw the expressive 2D pixel-art character
  drawPlayer(ctx, playerX, FLOOR_Y, playerFacing, playerMood, t, true);

  ctx.restore();
}

/**
 * Outdoor road + cozy house + idling retro scooter scene
 * used for INTERROGATE, DECIDE, U_TURN, and LEVEL_COMPLETE.
 */
export function drawScooterScene(
  ctx: CanvasRenderingContext2D,
  scooterX: number,
  scooterFacing: 1 | -1,
  playerMood: CharacterMood,
  hasActiveHazard: boolean,
  roadScroll: number,
  isUTurning: boolean,
  t: number,
) {
  // Golden warm morning sky
  const sky = ctx.createLinearGradient(0, 0, 0, 185);
  sky.addColorStop(0, '#f5b864');
  sky.addColorStop(0.55, '#fce0a2');
  sky.addColorStop(1, '#fff4d4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VW, 185);

  // Soft pixel sun
  px(ctx, 378, 34, 34, 34, '#fff2b2');
  px(ctx, 382, 30, 26, 42, '#fff2b2');
  px(ctx, 374, 38, 42, 26, '#fff2b2');

  // Drifting clouds
  const cx1 = (40 + t * 8) % (VW + 80) - 40;
  const cx2 = (260 + t * 5) % (VW + 80) - 40;
  [cx1, cx2].forEach((cx, idx) => {
    const cy = idx === 0 ? 48 : 66;
    px(ctx, cx, cy, 44, 12, '#fff9eb');
    px(ctx, cx + 8, cy - 8, 26, 10, '#fff9eb');
  });

  // Rolling warm green/gold hills
  px(ctx, 0, 152, VW, 44, '#8db368');
  px(ctx, 180, 138, 160, 20, '#7ca358');
  px(ctx, 340, 146, 140, 18, '#8db368');

  // Cozy house left behind in background
  const hx = Math.round(36 - (roadScroll % 900) * 0.25);
  if (hx > -160) {
    // Roof
    px(ctx, hx - 8, 102, 118, 18, '#b84c35');
    px(ctx, hx, 90, 102, 14, '#c95a42');
    // Body
    px(ctx, hx + 4, 120, 94, 68, '#f5e4be');
    // Door
    px(ctx, hx + 42, 144, 22, 44, '#8c532b');
    // Windows
    px(ctx, hx + 14, 136, 20, 18, '#9cd2e8');
    px(ctx, hx + 72, 136, 20, 18, '#9cd2e8');
    // Subtle smoke puff from chimney if an unsafe hazard remains!
    if (hasActiveHazard) {
      px(ctx, hx + 78, 72, 14, 22, '#7d4c3b');
      const s = Math.floor(t * 10) % 16;
      px(ctx, hx + 80 + (s % 4), 60 - s, 10, 8, 'rgba(90,75,65,0.5)');
    }
  }

  // Picket fence along road
  for (let fx = -((Math.round(roadScroll) % 24)); fx < VW + 24; fx += 24) {
    px(ctx, fx, 174, 6, 20, '#fff4dc');
    px(ctx, fx - 4, 180, 24, 4, '#ead4b0');
  }

  // Paved cozy road
  px(ctx, 0, 192, VW, VH - 192, '#4d4642');
  px(ctx, 0, 192, VW, 4, '#6e655f');
  // Dashed lane divider
  for (let rx = -((Math.round(roadScroll * 2) % 48)); rx < VW + 48; rx += 48) {
    px(ctx, rx, 226, 26, 4, '#f5d47a');
  }

  // Retro scooter + riding pixel guy
  ctx.save();
  const engineVib = Math.round(Math.sin(t * 36) * 0.9);
  ctx.translate(Math.round(scooterX), 214 + engineVib);
  ctx.scale(scooterFacing, 1);

  // Exhaust puff behind scooter
  const ep = Math.floor(t * 12) % 10;
  px(ctx, -38 - ep * 2, -6 - Math.floor(ep * 0.5), 7, 5, 'rgba(255,248,230,0.65)');

  // Skid marks during U-turn!
  if (isUTurning) {
    px(ctx, -50, 2, 34, 3, '#2b2623');
    px(ctx, -18, 0, 10, 3, '#ffe07a');
  }

  // Wheels
  const spin = Math.floor(t * 18) % 2;
  px(ctx, -26, -10, 16, 16, '#1f1a18');
  px(ctx, -22, -6, 8, 8, spin ? '#cbd5e1' : '#94a3b8');
  px(ctx, 14, -10, 16, 16, '#1f1a18');
  px(ctx, 18, -6, 8, 8, spin ? '#cbd5e1' : '#94a3b8');

  // Cream & coral scooter body
  px(ctx, -28, -22, 36, 14, '#e05a47');
  px(ctx, -24, -26, 20, 6, '#3d2618'); // seat
  px(ctx, -4, -12, 24, 6, '#fff4dc'); // floorboard
  px(ctx, 12, -38, 12, 28, '#e05a47'); // front column
  px(ctx, 18, -36, 8, 8, '#fff2b2'); // headlight
  px(ctx, 8, -42, 12, 4, '#3d2618'); // handlebar

  // Character seated on scooter
  drawPlayer(ctx, -10, -14, 1, playerMood, t, true);

  ctx.restore();
}
