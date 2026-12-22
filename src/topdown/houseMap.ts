import type {
  HouseholdObject,
  HouseholdObjectId,
  ObjectState,
  PhysicalDoor,
  WallRect,
} from './types';

export const WORLD_W = 720;
export const WORLD_H = 480;

/**
 * Connected 5-room top-down house layout:
 * - Bedroom   (x: 16..356,  y: 16..204)
 * - Bathroom  (x: 368..704, y: 16..204)
 * - Kitchen   (x: 16..270,  y: 216..464)
 * - Living    (x: 282..556, y: 216..464)
 * - Entrance  (x: 556..704, y: 216..464) -> Main Door bottom-right
 */
export const HOUSE_WALLS: WallRect[] = [
  // Outer walls
  { x: 0, y: 0, w: WORLD_W, h: 16, kind: 'wall' },
  { x: 0, y: 0, w: 16, h: WORLD_H, kind: 'wall' },
  { x: WORLD_W - 16, y: 0, w: 16, h: WORLD_H, kind: 'wall' },
  // Bottom wall with Main Door gap at x: 604..660
  { x: 0, y: WORLD_H - 16, w: 604, h: 16, kind: 'wall' },
  { x: 660, y: WORLD_H - 16, w: WORLD_W - 660, h: 16, kind: 'wall' },

  // Vertical divider between Bedroom & Bathroom (x: 356..368, y: 16..216)
  { x: 356, y: 16, w: 12, h: 196, kind: 'wall' },

  // Horizontal divider between Top Rooms & Living/Kitchen (y: 204..216)
  // Bedroom Door gap: x: 160..212
  // Bathroom Door gap: x: 472..524
  { x: 16, y: 204, w: 144, h: 12, kind: 'wall' },
  { x: 212, y: 204, w: 260, h: 12, kind: 'wall' },
  { x: 524, y: 204, w: 180, h: 12, kind: 'wall' },

  // Vertical divider between Kitchen & Living Room (x: 268..280, y: 216..464)
  // Kitchen Door gap: y: 312..364
  { x: 268, y: 216, w: 12, h: 96, kind: 'wall' },
  { x: 268, y: 364, w: 12, h: 100, kind: 'wall' },

  // Solid furniture collision boxes
  // Bedroom: bed, wardrobe, iron desk
  { x: 34, y: 36, w: 104, h: 72, kind: 'furniture', label: 'bed' },
  { x: 288, y: 28, w: 58, h: 42, kind: 'furniture', label: 'wardrobe' },
  { x: 244, y: 132, w: 84, h: 36, kind: 'furniture', label: 'iron_desk' },

  // Bathroom: bathtub, toilet, vanity sink
  { x: 590, y: 28, w: 100, h: 52, kind: 'furniture', label: 'tub' },
  { x: 642, y: 112, w: 42, h: 34, kind: 'furniture', label: 'toilet' },
  { x: 392, y: 28, w: 72, h: 34, kind: 'counter', label: 'bath_sink' },

  // Kitchen: top counter + stove, left fridge, bottom prep counter
  { x: 26, y: 226, w: 230, h: 40, kind: 'counter', label: 'kitchen_counter' },
  { x: 26, y: 286, w: 42, h: 56, kind: 'furniture', label: 'fridge' },
  { x: 26, y: 404, w: 160, h: 44, kind: 'counter', label: 'prep_counter' },

  // Living room: sofa, coffee table, TV console, bookshelf
  { x: 332, y: 256, w: 126, h: 42, kind: 'furniture', label: 'sofa' },
  { x: 360, y: 326, w: 72, h: 36, kind: 'furniture', label: 'coffee_table' },
  { x: 356, y: 432, w: 96, h: 24, kind: 'furniture', label: 'tv_unit' },
  { x: 566, y: 226, w: 112, h: 28, kind: 'furniture', label: 'bookshelf' },
];

export function createInitialDoors(): PhysicalDoor[] {
  return [
    {
      id: 'door_bedroom',
      x: 160,
      y: 204,
      w: 52,
      h: 12,
      orientation: 'horizontal',
      hinge: 'start',
      open: false,
      openProgress: 0,
    },
    {
      id: 'door_bathroom',
      x: 472,
      y: 204,
      w: 52,
      h: 12,
      orientation: 'horizontal',
      hinge: 'start',
      open: false,
      openProgress: 0,
    },
    {
      id: 'door_kitchen',
      x: 268,
      y: 312,
      w: 12,
      h: 52,
      orientation: 'vertical',
      hinge: 'start',
      open: false,
      openProgress: 0,
    },
    {
      id: 'door_main',
      x: 604,
      y: WORLD_H - 16,
      w: 56,
      h: 16,
      orientation: 'horizontal',
      hinge: 'start',
      open: false,
      openProgress: 0,
      locked: false,
      isMainExit: true,
    },
  ];
}

export function createHouseholdObjects(): HouseholdObject[] {
  const defs: Omit<HouseholdObject, 'state' | 'observed'>[] = [
    {
      id: 'stove',
      name: 'Gas Stove',
      room: 'Kitchen',
      x: 158,
      y: 274,
      interactRadius: 42,
      safeLabel: 'OFF',
      unsafeLabel: 'ON',
      safeDesc: 'Burners are cold and turned off.',
      unsafeDesc: 'A flame is actively burning!',
      question: 'Was the gas stove switched off?',
      fixVerb: 'Turn off stove',
    },
    {
      id: 'window',
      name: 'Living Window',
      room: 'Kitchen / Living',
      x: 224,
      y: 268,
      interactRadius: 46,
      safeLabel: 'CLOSED',
      unsafeLabel: 'OPEN',
      safeDesc: 'Window latch is shut tight.',
      unsafeDesc: 'Window is open and breeze is blowing in!',
      question: 'Was the window closed securely?',
      fixVerb: 'Close window',
    },
    {
      id: 'tap',
      name: 'Water Tap',
      room: 'Bathroom',
      x: 428,
      y: 72,
      interactRadius: 42,
      safeLabel: 'CLOSED',
      unsafeLabel: 'OPEN',
      safeDesc: 'Faucet is dry and closed.',
      unsafeDesc: 'Water is running out of the tap!',
      question: 'Was the bathroom water tap turned off?',
      fixVerb: 'Close tap',
    },
    {
      id: 'iron',
      name: 'Clothes Iron',
      room: 'Bedroom',
      x: 286,
      y: 176,
      interactRadius: 42,
      safeLabel: 'OFF',
      unsafeLabel: 'ON',
      safeDesc: 'Iron is unplugged and cool.',
      unsafeDesc: 'Iron power indicator is glowing ON!',
      question: 'Was the bedroom iron switched off?',
      fixVerb: 'Switch off iron',
    },
    {
      id: 'light',
      name: 'Bedroom Light',
      room: 'Bedroom',
      x: 122,
      y: 196,
      interactRadius: 38,
      safeLabel: 'OFF',
      unsafeLabel: 'ON',
      safeDesc: 'Bedroom light switch is OFF.',
      unsafeDesc: 'Bedroom light is visibly switched ON!',
      question: 'Was the bedroom light switched off?',
      fixVerb: 'Switch off light',
    },
    {
      id: 'door_main',
      name: 'Main Entrance',
      room: 'Entrance',
      x: 632,
      y: WORLD_H - 34,
      interactRadius: 46,
      safeLabel: 'LOCKED',
      unsafeLabel: 'UNLOCKED',
      safeDesc: 'Main door is securely locked.',
      unsafeDesc: 'Main door bolt is left unlocked!',
      question: 'Was the main entrance door locked?',
      fixVerb: 'Lock main door',
    },
  ];

  // Randomize 2 to 3 genuine hazards every run
  const ids: HouseholdObjectId[] = defs.map((d) => d.id);
  const shuffled = [...ids].sort(() => Math.random() - 0.5);
  const hazardCount = 2 + Math.floor(Math.random() * 2);
  const unsafeSet = new Set<HouseholdObjectId>(shuffled.slice(0, hazardCount));

  return defs.map((d) => ({
    ...d,
    state: (unsafeSet.has(d.id) ? 'UNSAFE' : 'SAFE') as ObjectState,
    observed: false,
  }));
}
