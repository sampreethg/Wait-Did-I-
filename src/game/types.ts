export type GamePhase =
  | 'MENU'
  | 'OBSERVE'
  | 'LEAVE_HOME'
  | 'INTERROGATE'
  | 'DECIDE'
  | 'U_TURN'
  | 'FIX_HAZARD'
  | 'RETURN_LOCK'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER_TIME';

export type HouseholdObjectId =
  | 'tap'
  | 'stove'
  | 'window'
  | 'iron'
  | 'light'
  | 'door';

export type ObjectState = 'SAFE' | 'UNSAFE';

export type CharacterMood =
  | 'idle'
  | 'walking'
  | 'inspecting'
  | 'thinking'
  | 'confused'
  | 'worried'
  | 'sweating'
  | 'panicking'
  | 'relieved'
  | 'riding'
  | 'celebrating';

export interface HouseholdObject {
  id: HouseholdObjectId;
  name: string;
  x: number; // world X coordinate inside the house (0..760)
  interactRadius: number;
  state: ObjectState;
  observed: boolean;
  safeLabel: string;
  unsafeLabel: string;
  safeDesc: string;
  unsafeDesc: string;
  question: string;
  safeOption: string;
  unsafeOption: string;
  fixAction: string;
}

export interface AnswerRecord {
  objectId: HouseholdObjectId;
  objectName: string;
  actualState: ObjectState;
  playerChoice: ObjectState;
  correct: boolean;
}

export interface UTReason {
  kind: 'WRONG_ANSWER' | 'HAZARD_FIX' | 'VOLUNTARY';
  targetId: HouseholdObjectId;
  message: string;
  penaltySec: number;
}
