import type { HouseholdObject, HouseholdObjectId, ObjectState } from './types';

const STORY_STATE_KEY = 'wait-did-i-story-state-v1';

export interface PersistentStoryState {
  homeStates: Partial<Record<HouseholdObjectId, ObjectState>> | null;
  scootyAtWorkshop: boolean;
}

export function loadStoryState(): PersistentStoryState {
  try {
    const raw = localStorage.getItem(STORY_STATE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistentStoryState;
    }
  } catch {
    // ignore storage errors
  }
  return { homeStates: null, scootyAtWorkshop: false };
}

function saveStoryState(next: PersistentStoryState) {
  try {
    localStorage.setItem(STORY_STATE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function saveHomeDepartureStates(objects: HouseholdObject[]) {
  const cur = loadStoryState();
  const map: Partial<Record<HouseholdObjectId, ObjectState>> = {};
  for (const o of objects) {
    map[o.id] = o.state;
  }
  saveStoryState({ ...cur, homeStates: map });
}

export function saveScootyAtWorkshop(atWorkshop: boolean) {
  const cur = loadStoryState();
  saveStoryState({ ...cur, scootyAtWorkshop: atWorkshop });
}
