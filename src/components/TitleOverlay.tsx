import {
  Award,
  CalendarDays,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  Play,
  Shield,
  SlidersHorizontal,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { ACHIEVEMENTS } from '../data/achievements';
import type { ProgressMap } from '../hooks/useGameFSM';
import type { AchievementDef, GameSettings, LevelConfig, PlayerStats } from '../types/game';

interface TitleOverlayProps {
  levels: LevelConfig[];
  selectedLevelIndex: number;
  progress: ProgressMap;
  stats: PlayerStats;
  dailySeedLabel: string;
  settings: GameSettings;
  isUnlocked: (idx: number) => boolean;
  onSelectLevel: (idx: number) => void;
  onStartStory: (idx: number) => void;
  onStartEndless: () => void;
  onStartDaily: () => void;
  onToggleSetting: (key: keyof GameSettings) => void;
}

const THEME_BADGES: Record<LevelConfig['visualTheme'], string> = {
  apartment: 'Apartment',
  street_glare: 'Driveway',
  cafe: 'Café',
};

function TrophyIcon({ icon, className }: { icon: AchievementDef['icon']; className?: string }) {
  switch (icon) {
    case 'eye':
      return <Eye className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'crown':
      return <Crown className={className} />;
    default:
      return <Award className={className} />;
  }
}

export function TitleOverlay({
  levels,
  selectedLevelIndex,
  progress,
  stats,
  dailySeedLabel,
  settings,
  isUnlocked,
  onSelectLevel,
  onStartStory,
  onStartEndless,
  onStartDaily,
  onToggleSetting,
}: TitleOverlayProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [trophiesOpen, setTrophiesOpen] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [activeChapter, setActiveChapter] = useState(() => Math.floor(selectedLevelIndex / 10));
  const selectedLevel = levels[selectedLevelIndex] ?? levels[0];
  const canStart = isUnlocked(selectedLevelIndex);
  const unlockedSet = new Set(stats.unlockedAchievements);

  const CHAPTERS = [
    { label: 'Ch. 1 · Morning & Hostel', start: 0, end: 10 },
    { label: 'Ch. 2 · Commute & Campus', start: 10, end: 20 },
    { label: 'Ch. 3 · Hangouts & Hobbies', start: 20, end: 30 },
    { label: 'Ch. 4 · Office & Errands', start: 30, end: 40 },
    { label: 'Ch. 5 · Travel & Night', start: 40, end: 50 },
  ];
  const visibleSlice = levels.slice(
    CHAPTERS[activeChapter]?.start ?? 0,
    CHAPTERS[activeChapter]?.end ?? 10,
  );
  const previewStart = Math.max(0, Math.min(levels.length - 3, selectedLevelIndex));
  const previewLevels = levels.slice(previewStart, previewStart + 3);
  const completedCount = levels.filter((l) => progress[l.id]?.completed).length;

  return (
    <div className="relative z-20 flex flex-col justify-between min-h-full p-5 sm:p-8 pointer-events-none">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full glass-panel">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-300">
              2D Photographic Memory
            </span>
          </div>

          {stats.totalRuns > 0 && (
            <div className="hidden sm:inline-flex items-center gap-3 px-3.5 py-2 rounded-full glass-panel text-[11px] font-mono text-slate-300">
              <span>
                BEST <strong className="text-amber-300">{stats.bestScore}</strong>
              </span>
              {stats.bestEndlessShift > 0 && (
                <span>
                  SHIFT <strong className="text-rose-300">#{stats.bestEndlessShift}</strong>
                </span>
              )}
              {stats.dailyStreak > 0 && (
                <span className="inline-flex items-center gap-1 text-orange-300">
                  <Flame className="w-3 h-3" /> {stats.dailyStreak}d
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 relative">
          <button
            type="button"
            onClick={() => setTrophiesOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full glass-panel text-slate-200 hover:text-amber-300 hover:border-amber-400/40 transition-colors text-xs font-mono"
            title="Career Stats & Trophies"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>
              {stats.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSetting('audioMuted')}
            className="p-2.5 rounded-full glass-panel text-slate-200 hover:text-amber-300 hover:border-amber-400/40 transition-colors"
            aria-label={settings.audioMuted ? 'Unmute audio' : 'Mute audio'}
            title={settings.audioMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {settings.audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            className="p-2.5 rounded-full glass-panel text-slate-200 hover:text-amber-300 hover:border-amber-400/40 transition-colors"
            aria-label="Game settings"
            title="Game settings"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          {settingsOpen && (
            <div className="absolute right-0 top-13 w-72 rounded-2xl glass-panel p-4 animate-card-in z-40">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400 mb-3">
                Run Settings
              </p>
              <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-slate-100">Strict Critical Fail</p>
                  <p className="text-xs text-slate-400">End run immediately on missed hazard</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.strictCriticalFail}
                  onChange={() => onToggleSetting('strictCriticalFail')}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
              <label className="flex items-center justify-between gap-3 py-2 cursor-pointer border-t border-slate-700/50">
                <div>
                  <p className="text-sm font-medium text-slate-100">Reduced Motion</p>
                  <p className="text-xs text-slate-400">Calmer camera pan & transitions</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.reducedMotion}
                  onChange={() => onToggleSetting('reducedMotion')}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Docked Title, Modes & Sequential Level Picker */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pointer-events-auto max-w-6xl w-full mx-auto">
        <div className="max-w-xl">
          <h1
            className="text-5xl sm:text-6xl font-bold tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Wait, <span className="text-amber-400">Did I?</span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-200/90 leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Scan the room before you leave. Double down on your memory for{' '}
            <span className="font-mono text-amber-300">2× PTS</span>—or burn{' '}
            <span className="font-mono text-amber-300">15s</span> sprinting back.
          </p>

          {/* Primary Action + High-Replayability Mode Buttons */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!canStart}
              onClick={() => onStartStory(selectedLevelIndex)}
              className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-bold text-base shadow-[0_12px_34px_-8px_rgba(251,191,36,0.65)] transition-all disabled:opacity-45 disabled:pointer-events-none"
            >
              <Play className="w-5 h-5 fill-slate-950 transition-transform group-hover:translate-x-0.5" />
              <span>Play Level {selectedLevelIndex + 1}</span>
            </button>

            <button
              type="button"
              onClick={onStartEndless}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-rose-600/90 hover:bg-rose-500 border border-rose-300/40 text-white font-bold text-sm shadow-[0_10px_24px_-8px_rgba(225,29,72,0.55)] transition-all active:scale-[0.98]"
            >
              <InfinityIcon className="w-4 h-4 text-rose-100" />
              Endless Panic
            </button>

            <button
              type="button"
              onClick={onStartDaily}
              className="inline-flex items-center gap-2 px-4 py-3.5 rounded-2xl glass-panel hover:border-sky-400/50 text-sky-200 font-semibold text-sm transition-all active:scale-[0.98]"
            >
              <CalendarDays className="w-4 h-4 text-sky-400" />
              Daily #{dailySeedLabel}
            </button>
          </div>

          <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-panel text-[11px] text-slate-300">
            <Eye className="w-3.5 h-3.5 text-sky-400" />
            <span>
              <strong className="text-white font-mono">{selectedLevel.observeSeconds}s</strong>{' '}
              observe ·{' '}
              <strong className="text-white font-mono">{selectedLevel.departureSeconds}s</strong>{' '}
              depart · Keys: <kbd className="font-mono text-amber-300">A/D</kbd> answer,{' '}
              <kbd className="font-mono text-amber-300">B</kbd> 2× bet,{' '}
              <kbd className="font-mono text-amber-300">S</kbd> sprint
            </span>
          </div>
        </div>

        {/* Sequential 50-Level Preview + All Chapters Trigger */}
        <div className="flex flex-col gap-2.5 w-full lg:w-[540px]">
          <div className="flex items-center justify-between px-3.5 py-2 rounded-full glass-panel">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-200">
              Story Progress: <strong className="text-amber-300">{completedCount}</strong> /{' '}
              {levels.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveChapter(Math.floor(selectedLevelIndex / 10));
                setChaptersOpen(true);
              }}
              className="font-mono text-[11px] uppercase tracking-wider text-amber-300 hover:text-amber-200 underline underline-offset-4"
            >
              Browse All 50 Levels
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {previewLevels.map((lvl) => {
              const idx = levels.findIndex((x) => x.id === lvl.id);
              const unlocked = isUnlocked(idx);
              const rec = progress[lvl.id];
              const isSelected = idx === selectedLevelIndex;
              const prevTitle = idx > 0 ? levels[idx - 1].title : '';

              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectLevel(idx)}
                  className={`relative text-left rounded-2xl p-4 transition-all glass-panel ${
                    isSelected
                      ? 'ring-2 ring-amber-400 border-amber-400/50 -translate-y-0.5'
                      : unlocked
                        ? 'hover:border-slate-500/50 hover:-translate-y-0.5'
                        : 'opacity-60 grayscale-[0.4] cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/90">
                      LVL {idx + 1}
                    </span>
                    {unlocked ? (
                      rec?.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300">
                          {THEME_BADGES[lvl.visualTheme]}
                        </span>
                      )
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400" />
                    )}
                  </div>

                  <p
                    className="text-sm font-bold text-white leading-snug"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {lvl.title}
                  </p>

                  {unlocked ? (
                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              (rec?.bestStars ?? 0) >= s
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-mono uppercase text-slate-400">
                        {lvl.clutterLevel}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] leading-snug text-slate-400">
                      Complete {prevTitle} to unlock
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* All 50 Levels Chapter Modal */}
      {chaptersOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/78 backdrop-blur-md pointer-events-auto">
          <div className="w-full max-w-4xl rounded-3xl glass-panel p-6 sm:p-7 animate-card-in max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2
                  className="text-xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  All 50 Everyday Scenarios
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Complete each level in order to unlock the next one ({completedCount}/{levels.length} cleared).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChaptersOpen(false)}
                className="p-2 rounded-full hover:bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
              {CHAPTERS.map((ch, cIdx) => (
                <button
                  key={ch.label}
                  type="button"
                  onClick={() => setActiveChapter(cIdx)}
                  className={`px-3 py-1.5 rounded-full text-xs font-mono transition-colors ${
                    activeChapter === cIdx
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleSlice.map((lvl) => {
                const idx = levels.findIndex((x) => x.id === lvl.id);
                const unlocked = isUnlocked(idx);
                const rec = progress[lvl.id];

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      onSelectLevel(idx);
                      setChaptersOpen(false);
                    }}
                    className={`text-left rounded-2xl p-4 border transition-all ${
                      unlocked
                        ? 'bg-slate-900/75 border-slate-700/70 hover:border-amber-400/60'
                        : 'bg-slate-950/60 border-slate-800 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase text-amber-300">
                        LVL {idx + 1} · {lvl.objects.length} items
                      </span>
                      {unlocked ? (
                        rec?.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <span className="text-[10px] font-mono text-slate-400">
                            {lvl.observeSeconds}s obs
                          </span>
                        )
                      ) : (
                        <Lock className="w-4 h-4 text-slate-500" />
                      )}
                    </div>
                    <p className="text-sm font-bold text-white mt-1">{lvl.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{lvl.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Career Stats & Trophies Modal */}
      {trophiesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md pointer-events-auto">
          <div className="w-full max-w-2xl rounded-3xl glass-panel p-6 sm:p-7 animate-card-in max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-5 h-5 text-amber-400" />
                <h2
                  className="text-xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Career Stats & Trophies
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTrophiesOpen(false)}
                className="p-2 rounded-full hover:bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
              <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3">
                <p className="font-mono text-[10px] uppercase text-slate-400">Runs</p>
                <p className="font-mono text-lg font-bold text-white mt-0.5">{stats.totalRuns}</p>
              </div>
              <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3">
                <p className="font-mono text-[10px] uppercase text-slate-400">Accuracy</p>
                <p className="font-mono text-lg font-bold text-emerald-300 mt-0.5">
                  {stats.totalAnswered > 0
                    ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
                    : 0}
                  %
                </p>
              </div>
              <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3">
                <p className="font-mono text-[10px] uppercase text-slate-400">Best Score</p>
                <p className="font-mono text-lg font-bold text-amber-300 mt-0.5">
                  {stats.bestScore}
                </p>
              </div>
              <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3">
                <p className="font-mono text-[10px] uppercase text-slate-400">Best Shift</p>
                <p className="font-mono text-lg font-bold text-rose-300 mt-0.5">
                  #{stats.bestEndlessShift}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((ach) => {
                const earned = unlockedSet.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-2xl p-3.5 border flex items-start gap-3 ${
                      earned
                        ? 'bg-amber-400/12 border-amber-400/40'
                        : 'bg-slate-900/50 border-slate-800 opacity-55'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        earned
                          ? 'bg-amber-400/20 text-amber-300'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      <TrophyIcon icon={ach.icon} className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white leading-tight">{ach.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{ach.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
