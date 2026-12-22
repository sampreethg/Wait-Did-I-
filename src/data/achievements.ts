import type { AchievementDef, PlayerStats, QuestionRecord } from '../types/game';
import type { ProgressMap } from '../hooks/useGameFSM';
import { LEVELS } from './validateLevels';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'eagle_eye',
    title: 'Eagle Eye',
    description: 'Finish a run with 100% recall accuracy.',
    icon: 'eye',
  },
  {
    id: 'cool_under_pressure',
    title: 'Cool Under Pressure',
    description: 'Clear a run with stress under 45%.',
    icon: 'shield',
  },
  {
    id: 'zero_paranoia',
    title: 'Zero Paranoia',
    description: 'Complete a level with 0 unnecessary sprint-backs.',
    icon: 'zap',
  },
  {
    id: 'high_roller',
    title: 'High Roller',
    description: 'Win a Double Down (2×) memory bet.',
    icon: 'flame',
  },
  {
    id: 'speedrunner',
    title: 'Speedrunner',
    description: 'Finish with 25s+ left on the departure timer.',
    icon: 'clock',
  },
  {
    id: 'perfectionist',
    title: 'Perfectionist',
    description: 'Earn a 3-star rating on any level.',
    icon: 'star',
  },
  {
    id: 'story_master',
    title: 'Keymaster',
    description: 'Complete 10 Story levels.',
    icon: 'crown',
  },
  {
    id: 'nightmare_survivor',
    title: 'Shift Survivor',
    description: 'Reach Shift 3+ in Endless Panic mode.',
    icon: 'award',
  },
];

export interface AchievementEvalContext {
  passedLevel: boolean;
  accuracyPct: number;
  stressMeter: number;
  unnecessarySprints: number;
  departureRemaining: number;
  stars: number;
  records: QuestionRecord[];
  endlessShift: number;
  mode: 'STORY' | 'ENDLESS' | 'DAILY';
  progress: ProgressMap;
  stats: PlayerStats;
}

export function evaluateNewAchievements(ctx: AchievementEvalContext): string[] {
  const existing = new Set(ctx.stats.unlockedAchievements);
  const newly: string[] = [];

  const grant = (id: string, cond: boolean) => {
    if (cond && !existing.has(id)) {
      newly.push(id);
      existing.add(id);
    }
  };

  grant('eagle_eye', ctx.passedLevel && ctx.accuracyPct === 100);
  grant('cool_under_pressure', ctx.passedLevel && ctx.stressMeter < 45);
  grant('zero_paranoia', ctx.passedLevel && ctx.unnecessarySprints === 0);
  grant('high_roller', ctx.records.some((r) => r.usedDoubleDown && r.wasCorrect));
  grant('speedrunner', ctx.passedLevel && ctx.departureRemaining >= 25);
  grant('perfectionist', ctx.stars === 3);
  grant('story_master', LEVELS.filter((l) => ctx.progress[l.id]?.completed).length >= 10);
  grant('nightmare_survivor', ctx.mode === 'ENDLESS' && ctx.endlessShift >= 3);

  return newly;
}
