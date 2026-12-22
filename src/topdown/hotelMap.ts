import type { ObjectState, PhysicalDoor, WallRect } from './types';

export const HOTEL_WORLD_W = 760;
export const HOTEL_WORLD_H = 480;

export type BelongingId =
  | 'phone'
  | 'wallet'
  | 'laptop'
  | 'charger'
  | 'camera'
  | 'documents'
  | 'clothes';

export type HotelHazardId =
  | 'bath_tap'
  | 'shower'
  | 'ac'
  | 'tv'
  | 'hotel_light'
  | 'balcony';

export interface BelongingItem {
  id: BelongingId;
  name: string;
  room: string;
  x: number;
  y: number;
  collected: boolean;
  desc: string;
}

export interface HotelHazardObject {
  id: HotelHazardId;
  name: string;
  room: string;
  x: number;
  y: number;
  interactRadius: number;
  state: ObjectState;
  observed: boolean;
  safeLabel: string;
  unsafeLabel: string;
  safeDesc: string;
  unsafeDesc: string;
  question: string;
  fixVerb: string;
}

/**
 * Connected Hotel Suite Layout (continuous top-down world):
 * - Bedroom     (x: 16..420,  y: 16..340)
 * - Bathroom    (x: 432..744, y: 16..240)
 * - Corridor    (x: 16..744,  y: 352..464)
 * - Reception   (right end of corridor, x: 590..720, y: 365..450)
 */
export const HOTEL_WALLS: WallRect[] = [
  // Outer walls
  { x: 0, y: 0, w: HOTEL_WORLD_W, h: 16, kind: 'wall' },
  { x: 0, y: 0, w: 16, h: HOTEL_WORLD_H, kind: 'wall' },
  { x: HOTEL_WORLD_W - 16, y: 0, w: 16, h: HOTEL_WORLD_H, kind: 'wall' },
  { x: 0, y: HOTEL_WORLD_H - 16, w: HOTEL_WORLD_W, h: 16, kind: 'wall' },

  // Vertical divider between Bedroom & Bathroom (x: 420..432, y: 16..240)
  // Bathroom doorway gap: y: 120..176
  { x: 420, y: 16, w: 12, h: 104, kind: 'wall' },
  { x: 420, y: 176, w: 12, h: 164, kind: 'wall' },

  // Horizontal divider between Rooms & Corridor (y: 340..352)
  // Hotel Entrance Door gap: x: 260..316
  { x: 16, y: 340, w: 244, h: 12, kind: 'wall' },
  { x: 316, y: 340, w: 428, h: 12, kind: 'wall' },

  // Bedroom furniture
  // Large Hotel Bed
  { x: 120, y: 40, w: 140, h: 96, kind: 'furniture', label: 'hotel_bed' },
  // Bedside tables
  { x: 82, y: 42, w: 34, h: 34, kind: 'furniture', label: 'nightstand_l' },
  { x: 264, y: 42, w: 34, h: 34, kind: 'furniture', label: 'nightstand_r' },
  // Wardrobe
  { x: 28, y: 210, w: 54, h: 96, kind: 'furniture', label: 'wardrobe' },
  // Study Table
  { x: 326, y: 212, w: 82, h: 46, kind: 'counter', label: 'study_table' },
  // TV Console (south bedroom wall)
  { x: 148, y: 306, w: 96, h: 28, kind: 'furniture', label: 'hotel_tv' },
  // Open Suitcase resting on luggage rack
  { x: 112, y: 222, w: 52, h: 36, kind: 'furniture', label: 'suitcase' },

  // Bathroom furniture
  { x: 446, y: 28, w: 92, h: 38, kind: 'counter', label: 'hotel_basin' },
  { x: 616, y: 28, w: 112, h: 86, kind: 'furniture', label: 'shower_stall' },
  { x: 660, y: 184, w: 46, h: 38, kind: 'furniture', label: 'toilet' },
  // Small bathroom dividing wall for corridor alignment
  { x: 432, y: 236, w: 312, h: 12, kind: 'wall' },

  // Reception Desk in Corridor (bottom right)
  { x: 590, y: 384, w: 126, h: 36, kind: 'counter', label: 'reception_desk' },
];

export function createHotelDoors(): PhysicalDoor[] {
  return [
    {
      id: 'door_bathroom',
      x: 420,
      y: 120,
      w: 12,
      h: 56,
      orientation: 'vertical',
      hinge: 'start',
      open: false,
      openProgress: 0,
    },
    {
      id: 'door_main',
      x: 260,
      y: 340,
      w: 56,
      h: 12,
      orientation: 'horizontal',
      hinge: 'start',
      open: false,
      openProgress: 0,
      locked: false,
      isMainExit: true,
    },
  ];
}

export function createHotelBelongings(): BelongingItem[] {
  return [
    {
      id: 'phone',
      name: 'Mobile Phone',
      room: 'Bedroom',
      x: 99,
      y: 84,
      collected: false,
      desc: 'Sitting on the left bedside table.',
    },
    {
      id: 'wallet',
      name: 'Wallet',
      room: 'Bedroom',
      x: 281,
      y: 84,
      collected: false,
      desc: 'Resting by the right bedside lamp.',
    },
    {
      id: 'laptop',
      name: 'Laptop',
      room: 'Bedroom',
      x: 356,
      y: 268,
      collected: false,
      desc: 'On the study table beside the chair.',
    },
    {
      id: 'charger',
      name: 'Laptop Charger',
      room: 'Bedroom',
      x: 396,
      y: 268,
      collected: false,
      desc: 'Coiled beside the study outlet.',
    },
    {
      id: 'camera',
      name: 'Camera',
      room: 'Bedroom',
      x: 190,
      y: 148,
      collected: false,
      desc: 'Vacation DSLR resting at the foot of the bed.',
    },
    {
      id: 'documents',
      name: 'Travel Documents',
      room: 'Bedroom',
      x: 142,
      y: 268,
      collected: false,
      desc: 'Tickets & ID folder near the suitcase.',
    },
    {
      id: 'clothes',
      name: 'Clothes & Items',
      room: 'Bedroom',
      x: 94,
      y: 256,
      collected: false,
      desc: 'Folded outfits next to the wardrobe.',
    },
  ];
}

export function createHotelHazards(): HotelHazardObject[] {
  const base: Omit<HotelHazardObject, 'state' | 'observed'>[] = [
    {
      id: 'bath_tap',
      name: 'Bathroom Tap',
      room: 'Bathroom',
      x: 492,
      y: 78,
      interactRadius: 42,
      safeLabel: 'CLOSED',
      unsafeLabel: 'OPEN',
      safeDesc: 'Washbasin tap is shut tight.',
      unsafeDesc: 'Water is running from the basin tap!',
      question: 'Did you close the bathroom tap?',
      fixVerb: 'Close tap',
    },
    {
      id: 'shower',
      name: 'Shower',
      room: 'Bathroom',
      x: 612,
      y: 94,
      interactRadius: 46,
      safeLabel: 'STOPPED',
      unsafeLabel: 'RUNNING',
      safeDesc: 'Shower valve is shut off.',
      unsafeDesc: 'Shower is still spraying warm water!',
      question: 'Did you turn off the shower?',
      fixVerb: 'Stop shower',
    },
    {
      id: 'ac',
      name: 'Air Conditioner',
      room: 'Bedroom',
      x: 344,
      y: 44,
      interactRadius: 46,
      safeLabel: 'OFF',
      unsafeLabel: 'ON',
      safeDesc: 'AC unit is powered OFF.',
      unsafeDesc: 'AC is blowing cold air with green LED ON!',
      question: 'Did you turn off the AC?',
      fixVerb: 'Turn off AC',
    },
    {
      id: 'tv',
      name: 'Television',
      room: 'Bedroom',
      x: 196,
      y: 294,
      interactRadius: 44,
      safeLabel: 'OFF',
      unsafeLabel: 'ON',
      safeDesc: 'TV screen is dark and powered off.',
      unsafeDesc: 'TV is still playing with glowing screen!',
      question: 'Did you switch off the television?',
      fixVerb: 'Turn off TV',
    },
    {
      id: 'hotel_light',
      name: 'Bedroom Lights',
      room: 'Bedroom',
      x: 244,
      y: 326,
      interactRadius: 40,
      safeLabel: 'OFF',
      unsafeLabel: 'ON',
      safeDesc: 'Room light switch is OFF.',
      unsafeDesc: 'Bedroom lights are still illuminating the room!',
      question: 'Did you switch off the bedroom lights?',
      fixVerb: 'Switch off lights',
    },
    {
      id: 'balcony',
      name: 'Balcony Window',
      room: 'Bedroom',
      x: 34,
      y: 120,
      interactRadius: 46,
      safeLabel: 'CLOSED',
      unsafeLabel: 'OPEN',
      safeDesc: 'Balcony sliding window is shut.',
      unsafeDesc: 'Balcony window is open with swaying curtains!',
      question: 'Did you close the balcony window?',
      fixVerb: 'Close window',
    },
  ];

  const ids = base.map((b) => b.id);
  const shuffled = [...ids].sort(() => Math.random() - 0.5);
  const unsafeCount = 2 + Math.floor(Math.random() * 2);
  const unsafeSet = new Set<HotelHazardId>(shuffled.slice(0, unsafeCount));

  return base.map((item) => ({
    ...item,
    state: (unsafeSet.has(item.id) ? 'UNSAFE' : 'SAFE') as ObjectState,
    observed: false,
  }));
}
