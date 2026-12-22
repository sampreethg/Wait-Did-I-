export type GamePhase =
  | 'MENU'
  | 'OBSERVE'
  | 'LEAVE_HOME'
  | 'INTERROGATE'
  | 'DECIDE'
  | 'U_TURN'
  | 'RETURN_HOME'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER_TIME';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type ObjectState = 'SAFE' | 'UNSAFE';

export type HouseholdObjectId =
  | 'stove'
  | 'window'
  | 'tap'
  | 'iron'
  | 'light'
  | 'door_main';

export type DoorId = 'door_bedroom' | 'door_bathroom' | 'door_kitchen' | 'door_main';

export type CharacterMood =
  | 'idle'
  | 'walking'
  | 'opening'
  | 'inspecting'
  | 'thinking'
  | 'confused'
  | 'worried'
  | 'sweating'
  | 'panicking'
  | 'relieved'
  | 'celebrating';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WallRect extends Rect {
  color?: string;
  topColor?: string;
  kind?: 'wall' | 'furniture' | 'counter';
  label?: string;
}

export interface PhysicalDoor {
  id: DoorId;
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'horizontal' | 'vertical';
  hinge: 'start' | 'end';
  open: boolean;
  openProgress: number; // 0 = closed, 1 = fully swung open
  locked?: boolean;
  isMainExit?: boolean;
}

export interface HouseholdObject {
  id: HouseholdObjectId;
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

export interface AnswerRecord {
  objectId: HouseholdObjectId;
  name: string;
  actualState: ObjectState;
  playerChoice: ObjectState;
  correct: boolean;
}
