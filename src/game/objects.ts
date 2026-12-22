import type { HouseholdObject, HouseholdObjectId, ObjectState } from './types';

export const WORLD_WIDTH = 760;
export const FLOOR_Y = 212;

export function createInitialObjects(): HouseholdObject[] {
  // Randomly assign states so every run feels fresh,
  // guaranteeing 2 to 4 UNSAFE hazards so the trip always has real stakes!
  const base: Omit<HouseholdObject, 'state' | 'observed'>[] = [
    {
      id: 'tap',
      name: 'Water Tap',
      x: 108,
      interactRadius: 42,
      safeLabel: 'CLOSED',
      unsafeLabel: 'OPEN',
      safeDesc: 'Tap handle shut tight — sink is dry.',
      unsafeDesc: 'Water is running from the tap!',
      question: 'Is the water tap turned off?',
      safeOption: 'YES · Closed',
      unsafeOption: 'NO · Running',
      fixAction: 'Turn off tap',
    },
    {
      id: 'stove',
      name: 'Gas Stove',
      x: 222,
      interactRadius: 46,
      safeLabel: 'OFF',
      unsafeLabel: 'ON',
      safeDesc: 'Burner dark — gas stove is OFF.',
      unsafeDesc: 'Stove flame is burning right now!',
      question: 'Is the gas stove switched off?',
      safeOption: 'YES · Off',
      unsafeOption: 'NO · Flame ON',
      fixAction: 'Turn off stove',
    },
    {
      id: 'window',
      name: 'Window',
      x: 356,
      interactRadius: 48,
      safeLabel: 'CLOSED',
      unsafeLabel: 'OPEN',
      safeDesc: 'Window latch is shut completely.',
      unsafeDesc: 'Window is wide open to the breeze!',
      question: 'Did you close the window?',
      safeOption: 'YES · Closed',
      unsafeOption: 'NO · Wide Open',
      fixAction: 'Close window',
    },
    {
      id: 'iron',
      name: 'Iron / Plug',
      x: 478,
      interactRadius: 46,
      safeLabel: 'UNPLUGGED',
      unsafeLabel: 'PLUGGED IN',
      safeDesc: 'Iron is upright and unplugged.',
      unsafeDesc: 'Iron is plugged in and heating up!',
      question: 'Did you disconnect the iron?',
      safeOption: 'YES · Unplugged',
      unsafeOption: 'NO · Plugged In',
      fixAction: 'Unplug iron',
    },
    {
      id: 'light',
      name: 'Light Switch',
      x: 590,
      interactRadius: 40,
      safeLabel: 'OFF',
      unsafeLabel: 'ON',
      safeDesc: 'Hallway switch is OFF — lamp dark.',
      unsafeDesc: 'Light switch is ON — lamp glowing!',
      question: 'Did you switch off the lights?',
      safeOption: 'YES · Off',
      unsafeOption: 'NO · Light ON',
      fixAction: 'Switch off light',
    },
    {
      id: 'door',
      name: 'Main Door',
      x: 696,
      interactRadius: 46,
      safeLabel: 'LOCKED',
      unsafeLabel: 'UNLOCKED',
      safeDesc: 'Deadbolt is latched and LOCKED.',
      unsafeDesc: 'Main door is UNLOCKED right now!',
      question: 'Did you lock the main door?',
      safeOption: 'YES · Locked',
      unsafeOption: 'NO · Unlocked',
      fixAction: 'Lock main door',
    },
  ];

  // Choose 2 or 3 random hazards
  const hazardCount = 2 + Math.floor(Math.random() * 2); // 2 or 3 unsafe objects
  const ids: HouseholdObjectId[] = base.map((b) => b.id);
  const shuffled = [...ids].sort(() => Math.random() - 0.5);
  const unsafeSet = new Set<HouseholdObjectId>(shuffled.slice(0, hazardCount));

  return base.map((item) => ({
    ...item,
    state: (unsafeSet.has(item.id) ? 'UNSAFE' : 'SAFE') as ObjectState,
    observed: false,
  }));
}

export function buildQuestionOrder(objects: HouseholdObject[]): HouseholdObjectId[] {
  return [...objects]
    .map((o) => o.id)
    .sort(() => Math.random() - 0.5);
}
