import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Footprints,
  Heart,
  Home,
  Lock,
  RotateCcw,
  Star,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import type { ComputedDebrief } from '../hooks/useGameFSM';
import type { GameMode, LevelConfig, QuestionRecord, RunSnapshot } from '../types/game';

interface DebriefOverlayProps {
  mode: GameMode;
  level: LevelConfig;
  levelIndex: number;
  totalLevels: number;
  endlessShift: number;
  endlessLives: number;
  cumulativeEndlessScore: number;
  debrief: ComputedDebrief;
  score: number;
  departureRemaining: number;
  records: QuestionRecord[];
  snapshot: RunSnapshot | null;
  hasNextLevel: boolean;
  nextLevelUnlocked: boolean;
  onReplay: () => void;
  onNextLevel: () => void;
  onReturnTitle: () => void;
}

export function DebriefOverlay({
  mode,
  level,
  levelIndex,
  totalLevels,
  endlessShift,
  endlessLives,
  cumulativeEndlessScore,
  debrief,
  score,
  departureRemaining,
  records,
  snapshot,
  hasNextLevel,
  nextLevelUnlocked,
  onReplay,
  onNextLevel,
  onReturnTitle,
}: DebriefOverlayProps) {
  const displayScore = mode === 'ENDLESS' ? cumulativeEndlessScore : score;
  const newBadges = ACHIEVEMENTS.filter((a) =>
    debrief.newlyUnlockedAchievements.includes(a.id),
  );
  const canContinueEndless = mode === 'ENDLESS' && endlessLives > 0;

  return (
    <div className="relative z-30 min-h-full w-full overflow-y-auto px-4 py-6 sm:px-8 sm:py-10 bg-slate-950/78 backdrop-blur-md">
      <div className="max-w-5xl mx-auto space-y-6 animate-card-in">
        {/* Top Summary Card */}
        <div className="rounded-3xl glass-panel p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber-300">
                  {mode === 'ENDLESS'
                    ? `Endless Panic · Shift #${endlessShift} · ${level.title}`
                    : mode === 'DAILY'
                      ? `Daily Challenge · ${level.title}`
                      : `Level ${levelIndex + 1} / ${totalLevels} · ${level.title}`}
                </span>
                {debrief.newHighScore && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/45 font-mono text-[11px] uppercase font-bold">
                    <Trophy className="w-3 h-3" /> New Best!
                  </span>
                )}
                {debrief.timedOut && (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 font-mono text-[11px] uppercase">
                    Time Expired
                  </span>
                )}
                {debrief.criticalFailures > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 font-mono text-[11px] uppercase">
                    {debrief.criticalFailures} Critical Failure
                    {debrief.criticalFailures > 1 ? 's' : ''}
                  </span>
                )}
                {debrief.passedLevel && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono text-[11px] uppercase">
                    Shift Cleared
                  </span>
                )}
              </div>

              <h1
                className="text-3xl sm:text-4xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {mode === 'ENDLESS' && endlessLives <= 0
                  ? `Run ended at Shift #${endlessShift}.`
                  : debrief.timedOut
                    ? 'You missed your departure.'
                    : debrief.criticalFailures > 0
                      ? 'A hazard stayed unguarded.'
                      : debrief.stars === 3
                        ? 'Photographic composure!'
                        : 'Safe departure confirmed.'}
              </h1>

              {/* Story Sequential Unlock Status */}
              {mode === 'STORY' && hasNextLevel && (
                <div
                  className={`mt-3 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border ${
                    nextLevelUnlocked
                      ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/35'
                      : 'bg-amber-500/15 text-amber-200 border-amber-500/35'
                  }`}
                >
                  {nextLevelUnlocked ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Next level unlocked! You can proceed to Level {levelIndex + 2}.</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>
                        Complete Level {levelIndex + 1} with zero Critical Failures and time left to
                        unlock Level {levelIndex + 2}.
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Newly Unlocked Achievements */}
              {newBadges.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {newBadges.map((b) => (
                    <span
                      key={b.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-200 text-xs font-semibold"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      Trophy Unlocked: {b.title}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Star Rating & Hearts */}
            <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
              {mode === 'ENDLESS' ? (
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((h) => (
                    <Heart
                      key={h}
                      className={`w-7 h-7 ${
                        endlessLives >= h ? 'text-rose-400 fill-rose-400' : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-10 h-10 transition-all ${
                        debrief.stars >= s
                          ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                          : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              )}
              <p className="font-mono text-2xl font-bold text-white">
                {displayScore.toLocaleString()} <span className="text-xs text-slate-400">PTS</span>
              </p>
            </div>
          </div>

          {/* Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-700/60">
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3.5">
              <p className="text-[11px] font-mono uppercase text-slate-400">Recall Accuracy</p>
              <p className="text-xl font-bold text-white mt-1">
                {debrief.accuracyPct}%{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({debrief.correctCount}/{debrief.totalQuestions})
                </span>
              </p>
            </div>
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3.5">
              <p className="text-[11px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-sky-400" /> Time Left
              </p>
              <p className="text-xl font-bold text-white mt-1 font-mono">
                {Math.ceil(departureRemaining)}s
              </p>
            </div>
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3.5">
              <p className="text-[11px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <Footprints className="w-3.5 h-3.5 text-amber-400" /> Paranoia Sprints
              </p>
              <p
                className={`text-xl font-bold mt-1 font-mono ${
                  debrief.unnecessarySprints === 0 ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {debrief.unnecessarySprints}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3.5">
              <p className="text-[11px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Critical Fails
              </p>
              <p
                className={`text-xl font-bold mt-1 font-mono ${
                  debrief.criticalFailures === 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {debrief.criticalFailures}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-white font-semibold text-sm transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {mode === 'ENDLESS' ? 'Restart Endless' : 'Replay Run'}
            </button>

            {canContinueEndless && (
              <button
                type="button"
                onClick={onNextLevel}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors"
              >
                Next Shift (#{endlessShift + 1})
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {mode === 'STORY' && hasNextLevel && (
              <button
                type="button"
                disabled={!nextLevelUnlocked}
                onClick={onNextLevel}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors disabled:opacity-40 disabled:bg-slate-700 disabled:text-slate-300 disabled:cursor-not-allowed"
              >
                {nextLevelUnlocked ? (
                  <>
                    Next Level
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    Next Level Locked
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onReturnTitle}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/70 text-sm font-medium transition-colors ml-auto"
            >
              <Home className="w-4 h-4" />
              Level Select
            </button>
          </div>
        </div>

        {/* Original Full-Scene Snapshot */}
        {snapshot?.overviewDataUrl && (
          <div className="rounded-3xl glass-panel p-5 flex flex-col sm:flex-row gap-5 items-center">
            <img
              src={snapshot.overviewDataUrl}
              alt="Original snapshot"
              className="w-full sm:w-64 h-40 object-cover rounded-2xl border border-slate-700/70"
            />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-sky-400">
                Immutable Run Snapshot
              </p>
              <h2
                className="text-lg font-bold text-white mt-1"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                What your room actually looked like
              </h2>
              <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                Captured the instant you entered OBSERVE. Every close-up card below shows the
                exact rendered state of each questioned object compared against your decision.
              </p>
            </div>
          </div>
        )}

        {/* Per-Object Side-by-Side Snapshot Reveal */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {records.length === 0 ? (
            <div className="col-span-full rounded-2xl glass-panel p-6 text-center text-slate-400 text-sm">
              Departure timer expired before any intrusive thoughts were answered.
            </div>
          ) : (
            records.map((rec, idx) => {
              const isSafeActual = rec.actualState === 'SAFE';
              const snapUrl = rec.snapshotDataUrl ?? snapshot?.objectDataUrls[rec.objectId];

              return (
                <div
                  key={`${rec.objectId}-${idx}`}
                  className={`rounded-2xl glass-panel overflow-hidden border ${
                    rec.isCriticalFailure
                      ? 'border-rose-500/50'
                      : rec.wasCorrect
                        ? 'border-emerald-500/35'
                        : 'border-amber-500/35'
                  }`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[170px_1fr]">
                    <div className="relative bg-slate-900 h-40 sm:h-full">
                      {snapUrl ? (
                        <img
                          src={snapUrl}
                          alt={`Actual snapshot of ${rec.label}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 font-mono">
                          NO CAPTURE
                        </div>
                      )}
                      <span
                        className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase tracking-wider border ${
                          isSafeActual
                            ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50'
                            : 'bg-rose-950/90 text-rose-300 border-rose-500/50'
                        }`}
                      >
                        Actual: {rec.actualState}
                      </span>
                    </div>

                    <div className="p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className="font-bold text-white text-base leading-tight"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {rec.label}
                          </h3>
                          {rec.isCriticalFailure ? (
                            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                          ) : rec.wasCorrect ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-5 h-5 text-amber-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          {isSafeActual ? rec.safeLabel : rec.unsafeLabel}
                        </p>
                        {(rec.usedDoubleDown || rec.quickBonus > 0) && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {rec.usedDoubleDown && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 font-mono text-[10px] font-bold">
                                <Flame className="w-3 h-3" /> 2× BET
                              </span>
                            )}
                            {rec.quickBonus > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-mono text-[10px] font-bold">
                                <Zap className="w-3 h-3" /> +{rec.quickBonus} QUICK
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                        <div className="text-xs">
                          <span className="text-slate-400">Your call: </span>
                          <span className="font-mono font-semibold text-white">
                            {rec.playerDecision === 'SPRINT_BACK'
                              ? 'SPRINT BACK'
                              : rec.playerDecision}
                          </span>
                        </div>
                        <span
                          className={`font-mono text-xs font-bold ${
                            rec.isCriticalFailure
                              ? 'text-rose-400'
                              : rec.isParanoiaPenalty
                                ? 'text-amber-300'
                                : rec.wasCorrect
                                  ? 'text-emerald-400'
                                  : 'text-rose-300'
                          }`}
                        >
                          {rec.isCriticalFailure
                            ? 'CRITICAL FAIL'
                            : rec.isParanoiaPenalty
                              ? 'PARANOIA (-15s)'
                              : `+${rec.pointsEarned} PTS`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
