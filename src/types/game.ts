export type ObjectState = "SAFE" | "UNSAFE";

export interface StatefulObject {
  id: string;
  label: string;
  critical: boolean;
  safeVisualKey: string;
  unsafeVisualKey: string;
  safeLabel: string;
  unsafeLabel: string;
  promptSafeOrUnsafe: string;
  hintText: string;
  bounds: { x: number; y: number; w: number; h: number };
}

export interface DecoyItem {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface LevelConfig {
  id: string;
  title: string;
  subtitle: string;
  observeSeconds: number;
  departureSeconds: number;
  questionCount: number;
  clutterLevel: "low" | "medium" | "high";
  visualTheme: "apartment" | "street_glare" | "cafe";
  objects: StatefulObject[]; // 4-6 items
  decoys: DecoyItem[];
}

export interface LevelsSchema {
  version: string;
  levels: LevelConfig[];
}

export type GameMode = "STORY" | "ENDLESS" | "DAILY";

export type GamePhase =
  | "TITLE"
  | "OBSERVE"
  | "INTERROGATE"
  | "DECIDE"
  | "DEBRIEF"
  | "GAME_OVER_TIME";

export type DecisionKind = "SAFE" | "UNSAFE" | "SPRINT_BACK";

export interface QuestionRecord {
  objectId: string;
  label: string;
  critical: boolean;
  actualState: ObjectState;
  playerDecision: DecisionKind;
  wasCorrect: boolean;
  usedSprint: boolean;
  isCriticalFailure: boolean;
  isParanoiaPenalty: boolean;
  usedDoubleDown: boolean;
  quickBonus: number;
  pointsEarned: number;
  stressDelta: number;
  safeLabel: string;
  unsafeLabel: string;
  snapshotDataUrl?: string;
}

export interface RunSnapshot {
  levelId: string;
  states: Record<string, ObjectState>;
  overviewDataUrl: string | null;
  objectDataUrls: Record<string, string>;
  capturedAt: number;
}

export interface LevelProgressRecord {
  completed: boolean;
  bestStars: number;
  bestScore: number;
  completions: number;
}

export interface PlayerStats {
  totalRuns: number;
  totalCorrect: number;
  totalAnswered: number;
  bestScore: number;
  bestStreak: number;
  bestEndlessShift: number;
  zeroParanoiaClears: number;
  doubleDownWins: number;
  dailyLastCompleted: string | null;
  dailyStreak: number;
  unlockedAchievements: string[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: "eye" | "shield" | "zap" | "flame" | "clock" | "star" | "crown" | "award";
}

export interface GameSettings {
  audioMuted: boolean;
  strictCriticalFail: boolean;
  reducedMotion: boolean;
}

export interface FeedbackBanner {
  id: number;
  tone: "good" | "bad" | "warn" | "critical" | "sprint";
  title: string;
  detail: string;
}
