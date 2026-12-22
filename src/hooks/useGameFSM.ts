import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { evaluateNewAchievements } from '../data/achievements';
import { LEVELS } from '../data/validateLevels';
import type {
  FeedbackBanner,
  GameMode,
  GamePhase,
  GameSettings,
  LevelConfig,
  LevelProgressRecord,
  ObjectState,
  PlayerStats,
  QuestionRecord,
  RunSnapshot,
  StatefulObject,
} from '../types/game';
import {
  DEFAULT_TUNING,
  liveRenderStats,
  opengameBridge,
  type OpenGameTuning,
} from '../utils/opengameBridge';

const PROGRESS_STORAGE_KEY = 'wait-did-i-progress-v1';
const SETTINGS_STORAGE_KEY = 'wait-did-i-settings-v1';
const STATS_STORAGE_KEY = 'wait-did-i-stats-v1';
const STREAK_STEPS = [1, 1.5, 2, 3] as const;

export type ProgressMap = Record<string, LevelProgressRecord>;

const EMPTY_STATS: PlayerStats = {
  totalRuns: 0,
  totalCorrect: 0,
  totalAnswered: 0,
  bestScore: 0,
  bestStreak: 0,
  bestEndlessShift: 0,
  zeroParanoiaClears: 0,
  doubleDownWins: 0,
  dailyLastCompleted: null,
  dailyStreak: 0,
  unlockedAchievements: [],
};

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

/** Deterministic PRNG (Mulberry32) for Daily Challenge Seed */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dailySeedNumber(): number {
  const key = todayKey().replace(/-/g, '');
  return parseInt(key, 10) || 20261222;
}

function loadProgress(): ProgressMap {
  return opengameBridge.getJson<ProgressMap>(PROGRESS_STORAGE_KEY) ?? {};
}

function saveProgress(map: ProgressMap) {
  opengameBridge.setJson(PROGRESS_STORAGE_KEY, map);
}

function loadStats(): PlayerStats {
  const saved = opengameBridge.getJson<Partial<PlayerStats>>(STATS_STORAGE_KEY);
  return { ...EMPTY_STATS, ...(saved ?? {}) };
}

function saveStats(stats: PlayerStats) {
  opengameBridge.setJson(STATS_STORAGE_KEY, stats);
}

function loadSettings(): GameSettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const parsed = opengameBridge.getJson<Partial<GameSettings>>(SETTINGS_STORAGE_KEY);
  if (parsed) {
    return {
      audioMuted: Boolean(parsed.audioMuted),
      strictCriticalFail: Boolean(parsed.strictCriticalFail),
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : Boolean(prefersReduced),
    };
  }
  return {
    audioMuted: false,
    strictCriticalFail: false,
    reducedMotion: Boolean(prefersReduced),
  };
}

function saveSettings(settings: GameSettings) {
  opengameBridge.setJson(SETTINGS_STORAGE_KEY, settings);
}

function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function assignObjectStates(
  objects: StatefulObject[],
  unsafeProbability = 0.48,
  rng: () => number = Math.random,
): Record<string, ObjectState> {
  const states: Record<string, ObjectState> = {};
  let unsafeCount = 0;

  for (const obj of objects) {
    const isUnsafe = rng() < unsafeProbability;
    states[obj.id] = isUnsafe ? 'UNSAFE' : 'SAFE';
    if (isUnsafe) unsafeCount++;
  }

  if (unsafeCount === 0 && objects.length > 0) {
    const pick = objects[Math.floor(rng() * objects.length)];
    states[pick.id] = 'UNSAFE';
  }
  return states;
}

function buildQuestionQueue(
  level: LevelConfig,
  states: Record<string, ObjectState>,
  rng: () => number = Math.random,
): StatefulObject[] {
  const unsafeObjs = shuffle(
    level.objects.filter((o) => states[o.id] === 'UNSAFE'),
    rng,
  );
  const safeObjs = shuffle(
    level.objects.filter((o) => states[o.id] === 'SAFE'),
    rng,
  );
  const selected: StatefulObject[] = [];

  if (unsafeObjs.length > 0) {
    selected.push(unsafeObjs.shift()!);
  }
  const rest = shuffle([...unsafeObjs, ...safeObjs], rng);
  while (selected.length < level.questionCount && rest.length > 0) {
    selected.push(rest.shift()!);
  }
  return shuffle(selected, rng);
}

export function isLevelUnlocked(levelIndex: number, progress: ProgressMap): boolean {
  if (levelIndex <= 0) return true;
  const prevLevel = LEVELS[levelIndex - 1];
  if (!prevLevel) return false;
  return Boolean(progress[prevLevel.id]?.completed);
}

export interface ComputedDebrief {
  stars: number;
  accuracyPct: number;
  correctCount: number;
  totalQuestions: number;
  criticalFailures: number;
  unnecessarySprints: number;
  passedLevel: boolean;
  timedOut: boolean;
  unlockedNextLevel: LevelConfig | null;
  newHighScore: boolean;
  newlyUnlockedAchievements: string[];
}

export function useGameFSM() {
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [progress, setProgress] = useState<ProgressMap>(loadProgress);
  const [stats, setStats] = useState<PlayerStats>(loadStats);
  const [tuning, setTuning] = useState<OpenGameTuning>(DEFAULT_TUNING);

  const [mode, setMode] = useState<GameMode>('STORY');
  const [selectedLevelIndex, setSelectedLevelIndex] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [runId, setRunId] = useState(0);

  // Endless Panic state
  const [endlessShift, setEndlessShift] = useState(1);
  const [endlessLives, setEndlessLives] = useState(3);
  const [cumulativeEndlessScore, setCumulativeEndlessScore] = useState(0);

  const [objectStates, setObjectStates] = useState<Record<string, ObjectState>>({});
  const [snapshot, setSnapshot] = useState<RunSnapshot | null>(null);
  const [questionQueue, setQuestionQueue] = useState<StatefulObject[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [records, setRecords] = useState<QuestionRecord[]>([]);

  const [observeRemaining, setObserveRemaining] = useState(0);
  const [departureRemaining, setDepartureRemaining] = useState(0);
  const [stressMeter, setStressMeter] = useState(10);
  const [score, setScore] = useState(0);
  const [streakIndex, setStreakIndex] = useState(0);
  const [runBestStreak, setRunBestStreak] = useState(0);
  const [unnecessarySprints, setUnnecessarySprints] = useState(0);
  const [criticalFailures, setCriticalFailures] = useState(0);

  const [doubleDown, setDoubleDown] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [inspectingObject, setInspectingObject] = useState<StatefulObject | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [showHint, setShowHint] = useState(false);

  const [newHighScore, setNewHighScore] = useState(false);
  const [newlyUnlockedAchievements, setNewlyUnlockedAchievements] = useState<string[]>([]);

  const feedbackIdRef = useRef(0);
  const lastWholeSecRef = useRef<number>(-1);
  const lastHeartbeatRef = useRef<number>(0);
  const cardStartedAtRef = useRef<number>(0);

  const currentLevel: LevelConfig = LEVELS[selectedLevelIndex] ?? LEVELS[0];
  const currentQuestion: StatefulObject | null = questionQueue[currentQuestionIndex] ?? null;
  const streakMultiplier = STREAK_STEPS[Math.min(streakIndex, STREAK_STEPS.length - 1)];

  // OpenGame SDK init + non-blocking tuning.json load
  useEffect(() => {
    opengameBridge.init();
    opengameBridge.onAudioChange((muted) => {
      setSettings((prev) => ({ ...prev, audioMuted: muted }));
    });
    fetch('/tuning.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<OpenGameTuning> | null) => {
        if (!data) return;
        setTuning((prev) => ({
          observeSecondsScale:
            typeof data.observeSecondsScale === 'number'
              ? data.observeSecondsScale
              : prev.observeSecondsScale,
          stressRampRate:
            typeof data.stressRampRate === 'number' ? data.stressRampRate : prev.stressRampRate,
          sprintPenaltySeconds:
            typeof data.sprintPenaltySeconds === 'number'
              ? data.sprintPenaltySeconds
              : prev.sprintPenaltySeconds,
          unsafeProbability:
            typeof data.unsafeProbability === 'number'
              ? data.unsafeProbability
              : prev.unsafeProbability,
        }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    soundEngine.setMuted(settings.audioMuted);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    const active = phase === 'OBSERVE' || phase === 'INTERROGATE' || phase === 'DECIDE';
    soundEngine.updateAmbient(active, stressMeter);
  }, [phase, stressMeter, settings.audioMuted]);

  const showBanner = useCallback(
    (tone: FeedbackBanner['tone'], title: string, detail: string) => {
      feedbackIdRef.current += 1;
      setFeedback({ id: feedbackIdRef.current, tone, title, detail });
    },
    [],
  );

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => {
      setFeedback((prev) => (prev?.id === feedback.id ? null : prev));
    }, 2200);
    return () => window.clearTimeout(t);
  }, [feedback]);

  // Reset card recall stopwatch when a new question appears
  useEffect(() => {
    if (phase === 'DECIDE' && currentQuestion) {
      cardStartedAtRef.current = performance.now();
    }
  }, [phase, currentQuestion?.id, currentQuestionIndex]);

  const finalizeRun = useCallback(
    (
      finalPhase: 'DEBRIEF' | 'GAME_OVER_TIME',
      finalRecords: QuestionRecord[],
      finalScore: number,
      finalRemaining: number,
      finalCritFails: number,
      finalUnnecessarySprints: number,
      finalStress: number,
      finalRunBestStreak: number,
    ) => {
      const level = currentLevel;
      const totalQ = level.questionCount;
      const correctCount = finalRecords.filter((r) => r.wasCorrect).length;
      const accuracyPct = totalQ > 0 ? Math.round((correctCount / totalQ) * 100) : 0;
      const timeRatio = level.departureSeconds > 0 ? finalRemaining / level.departureSeconds : 0;
      const timedOut = finalPhase === 'GAME_OVER_TIME';

      let stars = 0;
      if (!timedOut && finalCritFails === 0) {
        if (accuracyPct === 100 && finalUnnecessarySprints === 0 && timeRatio >= 0.35) {
          stars = 3;
        } else if (accuracyPct >= 65 && timeRatio >= 0.12) {
          stars = 2;
        } else if (accuracyPct >= 50 || finalRecords.length === totalQ) {
          stars = 1;
        }
      }

      const passedLevel = !timedOut && finalCritFails === 0 && stars >= 1;
      opengameBridge.gameplayStop();

      // Update sequential Story progress
      let nextProgress = progress;
      if (mode === 'STORY' && passedLevel) {
        const existing = progress[level.id];
        nextProgress = {
          ...progress,
          [level.id]: {
            completed: true,
            bestStars: Math.max(existing?.bestStars ?? 0, stars),
            bestScore: Math.max(existing?.bestScore ?? 0, finalScore),
            completions: (existing?.completions ?? 0) + 1,
          },
        };
        setProgress(nextProgress);
        saveProgress(nextProgress);
      }

      // Endless Panic life tracking
      const totalScoreForRecord =
        mode === 'ENDLESS' ? cumulativeEndlessScore + finalScore : finalScore;
      if (mode === 'ENDLESS') {
        setCumulativeEndlessScore(totalScoreForRecord);
        if (!passedLevel) {
          setEndlessLives((l) => Math.max(0, l - 1));
        }
      }

      // Persistent career stats + achievements
      const isNewHigh = totalScoreForRecord > stats.bestScore && totalScoreForRecord > 0;
      setNewHighScore(isNewHigh);

      const doubleDownWinsThisRun = finalRecords.filter(
        (r) => r.usedDoubleDown && r.wasCorrect,
      ).length;
      const today = todayKey();
      const nextDailyStreak =
        mode === 'DAILY' && passedLevel && stats.dailyLastCompleted !== today
          ? stats.dailyStreak + 1
          : stats.dailyStreak;

      const updatedStatsBase: PlayerStats = {
        ...stats,
        totalRuns: stats.totalRuns + 1,
        totalCorrect: stats.totalCorrect + correctCount,
        totalAnswered: stats.totalAnswered + finalRecords.length,
        bestScore: Math.max(stats.bestScore, totalScoreForRecord),
        bestStreak: Math.max(stats.bestStreak, finalRunBestStreak),
        bestEndlessShift:
          mode === 'ENDLESS' && passedLevel
            ? Math.max(stats.bestEndlessShift, endlessShift)
            : stats.bestEndlessShift,
        zeroParanoiaClears:
          stats.zeroParanoiaClears + (passedLevel && finalUnnecessarySprints === 0 ? 1 : 0),
        doubleDownWins: stats.doubleDownWins + doubleDownWinsThisRun,
        dailyLastCompleted:
          mode === 'DAILY' && passedLevel ? today : stats.dailyLastCompleted,
        dailyStreak: nextDailyStreak,
      };

      const newlyUnlocked = evaluateNewAchievements({
        passedLevel,
        accuracyPct,
        stressMeter: finalStress,
        unnecessarySprints: finalUnnecessarySprints,
        departureRemaining: finalRemaining,
        stars,
        records: finalRecords,
        endlessShift,
        mode,
        progress: nextProgress,
        stats: updatedStatsBase,
      });

      const finalStats: PlayerStats = {
        ...updatedStatsBase,
        unlockedAchievements: [
          ...updatedStatsBase.unlockedAchievements,
          ...newlyUnlocked,
        ],
      };
      setStats(finalStats);
      saveStats(finalStats);
      setNewlyUnlockedAchievements(newlyUnlocked);

      if (newlyUnlocked.length > 0) {
        soundEngine.playAchievement();
      } else if (passedLevel) {
        soundEngine.playLevelComplete();
      } else {
        soundEngine.playAlarmSting();
      }

      setInspectingObject(null);
      setDoubleDown(false);
      setPhase(finalPhase);
    },
    [currentLevel, progress, mode, stats, cumulativeEndlessScore, endlessShift],
  );

  const launchRun = useCallback(
    (targetMode: GameMode, levelIndex: number, shiftNum = 1) => {
      if (targetMode === 'STORY' && !isLevelUnlocked(levelIndex, progress)) {
        soundEngine.playWrong();
        return;
      }
      soundEngine.unlock();
      soundEngine.playShutter();
      opengameBridge.gameplayStart();

      const level = LEVELS[levelIndex] ?? LEVELS[0];
      const rng =
        targetMode === 'DAILY'
          ? mulberry32(dailySeedNumber() + levelIndex * 97)
          : Math.random;

      const shiftObserveScale =
        targetMode === 'ENDLESS'
          ? Math.max(0.55, 1 - (shiftNum - 1) * 0.08)
          : 1;
      const shiftUnsafeProb =
        targetMode === 'ENDLESS'
          ? Math.min(0.7, tuning.unsafeProbability + (shiftNum - 1) * 0.04)
          : tuning.unsafeProbability;

      const states = assignObjectStates(level.objects, shiftUnsafeProb, rng);
      const queue = buildQuestionQueue(level, states, rng);

      setMode(targetMode);
      setSelectedLevelIndex(levelIndex);
      setObjectStates(states);
      setQuestionQueue(queue);
      setCurrentQuestionIndex(0);
      setRecords([]);
      setSnapshot(null);
      setObserveRemaining(
        Math.max(4, level.observeSeconds * tuning.observeSecondsScale * shiftObserveScale),
      );
      setDepartureRemaining(
        targetMode === 'ENDLESS'
          ? Math.max(28, level.departureSeconds - (shiftNum - 1) * 2)
          : level.departureSeconds,
      );
      setStressMeter(targetMode === 'ENDLESS' ? Math.min(35, 8 + (shiftNum - 1) * 5) : 8);
      setScore(0);
      setStreakIndex(0);
      setRunBestStreak(0);
      setUnnecessarySprints(0);
      setCriticalFailures(0);
      setDoubleDown(false);
      setInspectingObject(null);
      setFeedback(null);
      setShowHint(false);
      setNewHighScore(false);
      setNewlyUnlockedAchievements([]);
      setRunId((r) => r + 1);
      lastWholeSecRef.current = -1;

      // Crisp photographic shutter flash
      setShutterFlash(true);
      window.setTimeout(() => setShutterFlash(false), 260);
      setPhase('OBSERVE');
    },
    [progress, tuning.unsafeProbability, tuning.observeSecondsScale],
  );

  const startLevel = useCallback(
    (levelIndex: number) => {
      launchRun('STORY', levelIndex, 1);
    },
    [launchRun],
  );

  const startEndless = useCallback(() => {
    setEndlessShift(1);
    setEndlessLives(3);
    setCumulativeEndlessScore(0);
    const startIdx = Math.floor(Math.random() * LEVELS.length);
    launchRun('ENDLESS', startIdx, 1);
  }, [launchRun]);

  const startNextEndlessShift = useCallback(() => {
    const nextShift = endlessShift + 1;
    setEndlessShift(nextShift);
    const nextIdx = (selectedLevelIndex + 1) % LEVELS.length;
    launchRun('ENDLESS', nextIdx, nextShift);
  }, [endlessShift, selectedLevelIndex, launchRun]);

  const startDaily = useCallback(() => {
    const dailyIdx = dailySeedNumber() % LEVELS.length;
    launchRun('DAILY', dailyIdx, 1);
  }, [launchRun]);

  const replayCurrentLevel = useCallback(() => {
    if (mode === 'ENDLESS') {
      startEndless();
    } else if (mode === 'DAILY') {
      startDaily();
    } else {
      startLevel(selectedLevelIndex);
    }
  }, [mode, startEndless, startDaily, startLevel, selectedLevelIndex]);

  const returnToTitle = useCallback(() => {
    soundEngine.playClick();
    opengameBridge.gameplayStop();
    setInspectingObject(null);
    setFeedback(null);
    setDoubleDown(false);
    setPhase('TITLE');
  }, []);

  const goToNextLevel = useCallback(() => {
    if (mode === 'ENDLESS') {
      if (endlessLives > 0) startNextEndlessShift();
      return;
    }
    const nextIdx = selectedLevelIndex + 1;
    if (nextIdx < LEVELS.length && isLevelUnlocked(nextIdx, progress)) {
      startLevel(nextIdx);
    }
  }, [mode, endlessLives, startNextEndlessShift, selectedLevelIndex, progress, startLevel]);

  const selectLevelIndex = useCallback(
    (idx: number) => {
      if (!isLevelUnlocked(idx, progress)) {
        soundEngine.playWrong();
        return;
      }
      soundEngine.playClick();
      setSelectedLevelIndex(idx);
    },
    [progress],
  );

  const handleSnapshotCaptured = useCallback((captured: RunSnapshot) => {
    setSnapshot((prev) => {
      if (prev && prev.levelId === captured.levelId && prev.capturedAt >= captured.capturedAt) {
        return prev;
      }
      return captured;
    });
  }, []);

  useEffect(() => {
    if (phase !== 'OBSERVE') return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      setObserveRemaining((prev) => {
        const next = Math.max(0, prev - dt);
        const whole = Math.ceil(next);
        if (whole !== lastWholeSecRef.current && whole > 0 && whole <= 3) {
          lastWholeSecRef.current = whole;
          soundEngine.playTick((4 - whole) / 3);
        }
        if (next <= 0) {
          soundEngine.playSprintWhoosh();
          setPhase('INTERROGATE');
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'INTERROGATE') return;
    const delay = settings.reducedMotion ? 220 : 620;
    const t = window.setTimeout(() => {
      setPhase('DECIDE');
    }, delay);
    return () => window.clearTimeout(t);
  }, [phase, settings.reducedMotion]);

  useEffect(() => {
    if (phase !== 'INTERROGATE' && phase !== 'DECIDE') return;
    if (inspectingObject) return;

    let rafId = 0;
    let lastTime = performance.now();
    const ramp =
      mode === 'ENDLESS'
        ? tuning.stressRampRate + (endlessShift - 1) * 0.45
        : tuning.stressRampRate;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      setDepartureRemaining((prev) => {
        const next = Math.max(0, prev - dt);
        const whole = Math.ceil(next);
        if (whole !== lastWholeSecRef.current && whole > 0 && whole <= 10) {
          lastWholeSecRef.current = whole;
          soundEngine.playTick((11 - whole) / 10);
        }
        if (next <= 0) {
          finalizeRun(
            'GAME_OVER_TIME',
            records,
            score,
            0,
            criticalFailures,
            unnecessarySprints,
            stressMeter,
            runBestStreak,
          );
          return 0;
        }
        return next;
      });

      setStressMeter((prev) => {
        const next = Math.min(100, prev + dt * ramp);
        if (next > 58 && now - lastHeartbeatRef.current > (next > 80 ? 1150 : 1850)) {
          lastHeartbeatRef.current = now;
          soundEngine.playHeartbeat((next - 55) / 45);
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    phase,
    inspectingObject,
    finalizeRun,
    records,
    score,
    criticalFailures,
    unnecessarySprints,
    stressMeter,
    runBestStreak,
    tuning.stressRampRate,
    mode,
    endlessShift,
  ]);

  const submitMemoryDecision = useCallback(
    (choice: 'SAFE' | 'UNSAFE') => {
      if (phase !== 'DECIDE' || !currentQuestion || inspectingObject) return;
      soundEngine.unlock();

      const actualState = objectStates[currentQuestion.id] ?? 'SAFE';
      const wasCorrect = choice === actualState;
      const isCritFail = currentQuestion.critical && actualState === 'UNSAFE' && choice === 'SAFE';
      const elapsedCardSec = (performance.now() - cardStartedAtRef.current) / 1000;
      const isQuickRecall = wasCorrect && elapsedCardSec <= 3.5;
      const quickBonus = isQuickRecall ? 35 : 0;

      let pointsEarned = 0;
      let stressDelta = 0;
      let nextStreakIndex = streakIndex;
      let nextBestStreak = runBestStreak;
      let nextCritFails = criticalFailures;

      if (wasCorrect) {
        const base = Math.round(100 * streakMultiplier);
        pointsEarned = (doubleDown ? base * 2 : base) + quickBonus;
        stressDelta = doubleDown ? -10 : -6;
        nextStreakIndex = Math.min(STREAK_STEPS.length - 1, streakIndex + 1);
        nextBestStreak = Math.max(runBestStreak, nextStreakIndex + 1);
        soundEngine.playCorrect(doubleDown ? 3 : streakMultiplier);
        showBanner(
          'good',
          `${doubleDown ? 'DOUBLE HIT!' : 'Sharp memory!'} +${pointsEarned}`,
          `${isQuickRecall ? 'Quick Recall! · ' : ''}${currentQuestion.label} was ${actualState}.`,
        );
      } else {
        pointsEarned = 0;
        const baseStress = isCritFail ? 28 : 16;
        stressDelta = doubleDown ? baseStress + 14 : baseStress;
        nextStreakIndex = 0;
        if (isCritFail) {
          nextCritFails += 1;
          soundEngine.playAlarmSting();
          showBanner(
            'critical',
            doubleDown ? 'DOUBLE CRITICAL FAIL!' : 'Critical Failure!',
            `${currentQuestion.label} was left UNSAFE.`,
          );
        } else {
          soundEngine.playWrong();
          showBanner(
            'bad',
            doubleDown ? 'Bad bet! Double stress' : 'False alarm!',
            `${currentQuestion.label} was actually ${actualState}.`,
          );
        }
      }

      const newRecord: QuestionRecord = {
        objectId: currentQuestion.id,
        label: currentQuestion.label,
        critical: currentQuestion.critical,
        actualState,
        playerDecision: choice,
        wasCorrect,
        usedSprint: false,
        isCriticalFailure: isCritFail,
        isParanoiaPenalty: false,
        usedDoubleDown: doubleDown,
        quickBonus,
        pointsEarned,
        stressDelta,
        safeLabel: currentQuestion.safeLabel,
        unsafeLabel: currentQuestion.unsafeLabel,
        snapshotDataUrl: snapshot?.objectDataUrls[currentQuestion.id],
      };

      const nextRecords = [...records, newRecord];
      const nextScore = score + pointsEarned;
      const nextStress = Math.max(0, Math.min(100, stressMeter + stressDelta));

      setRecords(nextRecords);
      setScore(nextScore);
      setStreakIndex(nextStreakIndex);
      setRunBestStreak(nextBestStreak);
      setCriticalFailures(nextCritFails);
      setStressMeter(nextStress);
      setShowHint(false);
      setDoubleDown(false);

      if (isCritFail && settings.strictCriticalFail) {
        finalizeRun(
          'DEBRIEF',
          nextRecords,
          nextScore,
          departureRemaining,
          nextCritFails,
          unnecessarySprints,
          nextStress,
          nextBestStreak,
        );
        return;
      }

      if (currentQuestionIndex + 1 >= questionQueue.length) {
        finalizeRun(
          'DEBRIEF',
          nextRecords,
          nextScore,
          departureRemaining,
          nextCritFails,
          unnecessarySprints,
          nextStress,
          nextBestStreak,
        );
      } else {
        setCurrentQuestionIndex((i) => i + 1);
      }
    },
    [
      phase,
      currentQuestion,
      inspectingObject,
      objectStates,
      streakIndex,
      runBestStreak,
      streakMultiplier,
      doubleDown,
      criticalFailures,
      snapshot,
      records,
      score,
      stressMeter,
      settings.strictCriticalFail,
      finalizeRun,
      departureRemaining,
      unnecessarySprints,
      currentQuestionIndex,
      questionQueue.length,
      showBanner,
    ],
  );

  const triggerSprintBack = useCallback(() => {
    if (phase !== 'DECIDE' || !currentQuestion || inspectingObject) return;
    soundEngine.unlock();
    soundEngine.playSprintWhoosh();

    const nextTime = Math.max(0, departureRemaining - tuning.sprintPenaltySeconds);
    setDepartureRemaining(nextTime);

    const actualState = objectStates[currentQuestion.id] ?? 'SAFE';
    const isParanoia = actualState === 'SAFE';

    let stressDelta = 10;
    let nextStreakIndex = streakIndex;
    let nextUnnecessary = unnecessarySprints;

    if (isParanoia) {
      stressDelta = 18;
      nextStreakIndex = 0;
      nextUnnecessary += 1;
      showBanner(
        'warn',
        `Paranoia Penalty (-${tuning.sprintPenaltySeconds}s)`,
        `${currentQuestion.label} was already SAFE. Streak reset.`,
      );
    } else {
      showBanner(
        'sprint',
        `Good catch! (-${tuning.sprintPenaltySeconds}s)`,
        `Confirmed ${currentQuestion.label} was UNSAFE. Crisis averted.`,
      );
    }

    setStreakIndex(nextStreakIndex);
    setUnnecessarySprints(nextUnnecessary);
    setStressMeter((prev) => Math.max(0, Math.min(100, prev + stressDelta)));
    setDoubleDown(false);
    setInspectingObject(currentQuestion);
  }, [
    phase,
    currentQuestion,
    inspectingObject,
    departureRemaining,
    tuning.sprintPenaltySeconds,
    objectStates,
    streakIndex,
    unnecessarySprints,
    showBanner,
  ]);

  const closeSprintInspection = useCallback(() => {
    if (!inspectingObject) return;
    soundEngine.playClick();

    const actualState = objectStates[inspectingObject.id] ?? 'SAFE';
    const isParanoia = actualState === 'SAFE';
    const pointsEarned = isParanoia ? 0 : 60;

    const newRecord: QuestionRecord = {
      objectId: inspectingObject.id,
      label: inspectingObject.label,
      critical: inspectingObject.critical,
      actualState,
      playerDecision: 'SPRINT_BACK',
      wasCorrect: !isParanoia,
      usedSprint: true,
      isCriticalFailure: false,
      isParanoiaPenalty: isParanoia,
      usedDoubleDown: false,
      quickBonus: 0,
      pointsEarned,
      stressDelta: isParanoia ? 18 : 10,
      safeLabel: inspectingObject.safeLabel,
      unsafeLabel: inspectingObject.unsafeLabel,
      snapshotDataUrl: snapshot?.objectDataUrls[inspectingObject.id],
    };

    const nextRecords = [...records, newRecord];
    const nextScore = score + pointsEarned;

    setRecords(nextRecords);
    setScore(nextScore);
    setInspectingObject(null);
    setShowHint(false);

    if (departureRemaining <= 0) {
      finalizeRun(
        'GAME_OVER_TIME',
        nextRecords,
        nextScore,
        0,
        criticalFailures,
        unnecessarySprints,
        stressMeter,
        runBestStreak,
      );
      return;
    }

    if (currentQuestionIndex + 1 >= questionQueue.length) {
      finalizeRun(
        'DEBRIEF',
        nextRecords,
        nextScore,
        departureRemaining,
        criticalFailures,
        unnecessarySprints,
        stressMeter,
        runBestStreak,
      );
    } else {
      setCurrentQuestionIndex((i) => i + 1);
    }
  }, [
    inspectingObject,
    objectStates,
    snapshot,
    records,
    score,
    departureRemaining,
    finalizeRun,
    criticalFailures,
    unnecessarySprints,
    stressMeter,
    runBestStreak,
    currentQuestionIndex,
    questionQueue.length,
  ]);

  const toggleSetting = useCallback((key: keyof GameSettings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  // Full snappy keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (inspectingObject) {
        if (key === 'enter' || key === 'escape' || key === ' ') {
          e.preventDefault();
          closeSprintInspection();
        }
        return;
      }

      if (phase === 'DECIDE') {
        if (key === 'arrowleft' || key === 'a') {
          e.preventDefault();
          submitMemoryDecision('SAFE');
        } else if (key === 'arrowright' || key === 'd') {
          e.preventDefault();
          submitMemoryDecision('UNSAFE');
        } else if (key === 's' || key === ' ') {
          e.preventDefault();
          triggerSprintBack();
        } else if (key === 'b' || key === 'w') {
          e.preventDefault();
          soundEngine.playClick();
          setDoubleDown((v) => !v);
        } else if (key === 'h') {
          e.preventDefault();
          setShowHint((h) => !h);
        }
      } else if (phase === 'TITLE' && key === 'enter') {
        e.preventDefault();
        if (mode === 'ENDLESS') startEndless();
        else if (mode === 'DAILY') startDaily();
        else startLevel(selectedLevelIndex);
      } else if ((phase === 'DEBRIEF' || phase === 'GAME_OVER_TIME') && key === 'enter') {
        e.preventDefault();
        replayCurrentLevel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    inspectingObject,
    mode,
    selectedLevelIndex,
    closeSprintInspection,
    submitMemoryDecision,
    triggerSprintBack,
    startEndless,
    startDaily,
    startLevel,
    replayCurrentLevel,
  ]);

  const debrief: ComputedDebrief = useMemo(() => {
    const totalQuestions = currentLevel.questionCount;
    const correctCount = records.filter((r) => r.wasCorrect).length;
    const accuracyPct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const timedOut = phase === 'GAME_OVER_TIME';
    const timeRatio =
      currentLevel.departureSeconds > 0
        ? departureRemaining / currentLevel.departureSeconds
        : 0;

    let stars = 0;
    if (!timedOut && criticalFailures === 0) {
      if (accuracyPct === 100 && unnecessarySprints === 0 && timeRatio >= 0.35) {
        stars = 3;
      } else if (accuracyPct >= 65 && timeRatio >= 0.12) {
        stars = 2;
      } else if (accuracyPct >= 50 || records.length === totalQuestions) {
        stars = 1;
      }
    }

    const passedLevel = !timedOut && criticalFailures === 0 && stars >= 1;
    const nextIdx = selectedLevelIndex + 1;
    const unlockedNextLevel =
      mode === 'STORY' && passedLevel && nextIdx < LEVELS.length ? LEVELS[nextIdx] : null;

    return {
      stars,
      accuracyPct,
      correctCount,
      totalQuestions,
      criticalFailures,
      unnecessarySprints,
      passedLevel,
      timedOut,
      unlockedNextLevel,
      newHighScore,
      newlyUnlockedAchievements,
    };
  }, [
    currentLevel,
    records,
    phase,
    departureRemaining,
    criticalFailures,
    unnecessarySprints,
    selectedLevelIndex,
    mode,
    newHighScore,
    newlyUnlockedAchievements,
  ]);

  // OpenGame mandatory window.__omGame verification & telemetry hook
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      __omGame?: {
        getState: () => Record<string, unknown>;
        getStats: () => typeof liveRenderStats;
        sendAction: (action: string) => boolean;
        runSelfTests: () => {
          ok: boolean;
          tests: { name: string; pass: boolean; detail?: string }[];
        };
        tuning: {
          get: () => OpenGameTuning;
          set: (partial: Partial<OpenGameTuning>) => OpenGameTuning;
        };
      };
    };

    win.__omGame = {
      getState: () => ({
        selfId: 'player-1',
        players: {
          'player-1': {
            connected: true,
            x: selectedLevelIndex,
            y: currentQuestionIndex,
            z: Math.round(stressMeter),
          },
        },
        mode,
        phase,
        result:
          phase === 'DEBRIEF' || phase === 'GAME_OVER_TIME'
            ? debrief.passedLevel
              ? 'win'
              : 'loss'
            : null,
        levelId: currentLevel.id,
        levelIndex: selectedLevelIndex,
        endlessShift,
        endlessLives,
        score,
        stressMeter: Math.round(stressMeter),
        departureRemaining: Math.ceil(departureRemaining),
        streakMultiplier,
        doubleDown,
        unnecessarySprints,
        criticalFailures,
        unlockedLevels: LEVELS.filter((_, i) => isLevelUnlocked(i, progress)).map((l) => l.id),
        achievementsUnlocked: stats.unlockedAchievements.length,
      }),
      getStats: () => ({ ...liveRenderStats }),
      sendAction: (action: string) => {
        switch (action) {
          case 'start':
            startLevel(selectedLevelIndex);
            return true;
          case 'endless':
            startEndless();
            return true;
          case 'daily':
            startDaily();
            return true;
          case 'double_down':
            setDoubleDown((v) => !v);
            return true;
          case 'safe':
            submitMemoryDecision('SAFE');
            return true;
          case 'unsafe':
            submitMemoryDecision('UNSAFE');
            return true;
          case 'sprint':
            triggerSprintBack();
            return true;
          case 'close_sprint':
            closeSprintInspection();
            return true;
          case 'replay':
            replayCurrentLevel();
            return true;
          case 'next':
            goToNextLevel();
            return true;
          case 'title':
            returnToTitle();
            return true;
          case 'toggle_hint':
            setShowHint((h) => !h);
            return true;
          default:
            return false;
        }
      },
      runSelfTests: () => {
        const tests: { name: string; pass: boolean; detail?: string }[] = [];
        tests.push({
          name: 'levels_schema_valid',
          pass:
            LEVELS.length === 50 &&
            LEVELS.every((l) => l.objects.length >= 4 && l.objects.length <= 6),
          detail: `${LEVELS.length} levels loaded`,
        });
        const emptyProg: ProgressMap = {};
        tests.push({
          name: 'sequential_lock_before_l1',
          pass:
            isLevelUnlocked(0, emptyProg) &&
            !isLevelUnlocked(1, emptyProg) &&
            !isLevelUnlocked(2, emptyProg),
        });
        const l1DoneProg: ProgressMap = {
          [LEVELS[0].id]: { completed: true, bestStars: 2, bestScore: 300, completions: 1 },
        };
        tests.push({
          name: 'sequential_unlock_after_l1',
          pass: isLevelUnlocked(1, l1DoneProg) && !isLevelUnlocked(2, l1DoneProg),
        });
        let alwaysUnsafe = true;
        for (let i = 0; i < 100; i++) {
          const st = assignObjectStates(LEVELS[0].objects, tuning.unsafeProbability);
          if (!Object.values(st).includes('UNSAFE')) alwaysUnsafe = false;
        }
        tests.push({ name: 'at_least_one_unsafe_guarantee', pass: alwaysUnsafe });
        tests.push({
          name: 'threejs_telemetry_live',
          pass: liveRenderStats.entities > 0 && liveRenderStats.drawCalls >= 0,
          detail: `entities=${liveRenderStats.entities}, drawCalls=${liveRenderStats.drawCalls}`,
        });
        return { ok: tests.every((t) => t.pass), tests };
      },
      tuning: {
        get: () => ({ ...tuning }),
        set: (partial) => {
          let next = { ...tuning, ...partial };
          setTuning((prev) => {
            next = { ...prev, ...partial };
            return next;
          });
          return next;
        },
      },
    };
  }, [
    mode,
    phase,
    currentLevel,
    selectedLevelIndex,
    currentQuestionIndex,
    endlessShift,
    endlessLives,
    stressMeter,
    score,
    departureRemaining,
    streakMultiplier,
    doubleDown,
    unnecessarySprints,
    criticalFailures,
    progress,
    stats.unlockedAchievements.length,
    debrief.passedLevel,
    tuning,
    startLevel,
    startEndless,
    startDaily,
    submitMemoryDecision,
    triggerSprintBack,
    closeSprintInspection,
    replayCurrentLevel,
    goToNextLevel,
    returnToTitle,
  ]);

  return {
    levels: LEVELS,
    mode,
    currentLevel,
    selectedLevelIndex,
    phase,
    runId,
    endlessShift,
    endlessLives,
    cumulativeEndlessScore,
    objectStates,
    snapshot,
    questionQueue,
    currentQuestion,
    currentQuestionIndex,
    records,
    observeRemaining,
    departureRemaining,
    stressMeter,
    score,
    streakMultiplier,
    doubleDown,
    shutterFlash,
    unnecessarySprints,
    criticalFailures,
    inspectingObject,
    feedback,
    showHint,
    settings,
    progress,
    stats,
    debrief,
    dailySeedLabel: todayKey().slice(5).replace('-', ''),
    sprintCostSeconds: tuning.sprintPenaltySeconds,
    isUnlocked: (idx: number) => isLevelUnlocked(idx, progress),
    selectLevelIndex,
    startLevel,
    startEndless,
    startDaily,
    startNextEndlessShift,
    replayCurrentLevel,
    returnToTitle,
    goToNextLevel,
    handleSnapshotCaptured,
    submitMemoryDecision,
    triggerSprintBack,
    closeSprintInspection,
    toggleDoubleDown: () => {
      soundEngine.playClick();
      setDoubleDown((v) => !v);
    },
    setShowHint,
    toggleSetting,
  };
}
