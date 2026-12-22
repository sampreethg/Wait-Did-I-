import type { PhysicalDoor, Rect } from './types';

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Returns dynamic collision box for a door: solid when mostly closed,
 * passable once openProgress >= 0.65.
 */
export function getDoorCollision(door: PhysicalDoor): Rect | null {
  if (door.openProgress >= 0.65) return null;
  return { x: door.x, y: door.y, w: door.w, h: door.h };
}

export function buildActiveColliders(
  staticWalls: Rect[],
  doors: PhysicalDoor[],
): Rect[] {
  const result = [...staticWalls];
  for (const d of doors) {
    const c = getDoorCollision(d);
    if (c) result.push(c);
  }
  return result;
}

/**
 * Moves player bounding box with separate X and Y axis resolution
 * so sliding cleanly along walls, counters, and doorways feels natural.
 */
export function moveWithCollisions(
  curX: number,
  curY: number,
  dx: number,
  dy: number,
  halfW: number,
  halfH: number,
  colliders: Rect[],
  worldW: number,
  worldH: number,
): { x: number; y: number } {
  let nextX = Math.max(halfW + 4, Math.min(worldW - halfW - 4, curX + dx));
  const boxX: Rect = {
    x: nextX - halfW,
    y: curY - halfH,
    w: halfW * 2,
    h: halfH * 2,
  };
  for (const c of colliders) {
    if (rectsOverlap(boxX, c)) {
      if (dx > 0) nextX = c.x - halfW;
      else if (dx < 0) nextX = c.x + c.w + halfW;
      boxX.x = nextX - halfW;
    }
  }

  let nextY = Math.max(halfH + 4, Math.min(worldH - halfH - 4, curY + dy));
  const boxY: Rect = {
    x: nextX - halfW,
    y: nextY - halfH,
    w: halfW * 2,
    h: halfH * 2,
  };
  for (const c of colliders) {
    if (rectsOverlap(boxY, c)) {
      if (dy > 0) nextY = c.y - halfH;
      else if (dy < 0) nextY = c.y + c.h + halfH;
      boxY.y = nextY - halfH;
    }
  }

  return { x: nextX, y: nextY };
}
