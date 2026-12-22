import {
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { retroAudio } from './audio';
import { buildQuestionOrder, createInitialObjects, WORLD_WIDTH } from './objects';
import { drawHouseScene, drawScooterScene, VH, VW } from './pixelDraw';
import type {
  AnswerRecord,
  CharacterMood,
  GamePhase,
  HouseholdObject,
  HouseholdObjectId,
  ObjectState,
} from './types';

const OBSERVE_SECONDS = 32;
const TRIP_CLOCK_SECONDS = 95;
const WALK_SPEED = 118; // virtual px/sec
const VOLUNTARY_UTURN_PENALTY = 8;
const WRONG_UTURN_PENALTY = 12;
const FIX_HAZARD_COST = 4;

export function Level1Game() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<GamePhase>('MENU');
  const [paused, setPaused] = useState(false);
  const [objects, setObjects] = useState<HouseholdObject[]>(() => createInitialObjects());
  const [questionOrder, setQuestionOrder] = useState<HouseholdObjectId[]>(() => []);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);

  const [observeLeft, setObserveLeft] = useState(OBSERVE_SECONDS);
  const [tripClock, setTripClock] = useState(TRIP_CLOCK_SECONDS);
  const [score, setScore] = useState(0);
  const [hazardsFixed, setHazardsFixed] = useState(0);
  const [uturns, setUturns] = useState(0);

  const [inspectedObj, setInspectedObj] = useState<HouseholdObject | null>(null);
  const [fixTargetId, setFixTargetId] = useState<HouseholdObjectId | null>(null);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [titleCard, setTitleCard] = useState(false);

  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(65);

  // Refs for smooth 60 FPS canvas loop without React re-render jitter
  const phaseRef = useRef<GamePhase>('MENU');
  const pausedRef = useRef(false);
  const objectsRef = useRef<HouseholdObject[]>(objects);
  const playerXRef = useRef(120);
  const playerFacingRef = useRef<1 | -1>(1);
  const playerMoodRef = useRef<CharacterMood>('idle');
  const camXRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const scooterXRef = useRef(210);
  const scooterFacingRef = useRef<1 | -1>(1);
  const roadScrollRef = useRef(0);
  const isUTurningRef = useRef(false);
  const fixTargetRef = useRef<HouseholdObjectId | null>(null);
  const nearbyRef = useRef<HouseholdObjectId | null>(null);
  const lastStepTimeRef = useRef(0);
  const ambientSoundRef = useRef(0);
  const cutsceneTimerRef = useRef(0);
  const pendingResumeQuestionRef = useRef(false);

  phaseRef.current = phase;
  pausedRef.current = paused;
  objectsRef.current = objects;
  fixTargetRef.current = fixTargetId;

  const currentQuestionId = questionOrder[qIndex] ?? null;
  const currentQuestionObj =
    currentQuestionId ? objects.find((o) => o.id === currentQuestionId) ?? null : null;

  const flashBanner = useCallback((msg: string, durationMs = 2300) => {
    setBannerText(msg);
    window.setTimeout(() => {
      setBannerText((cur) => (cur === msg ? null : cur));
    }, durationMs);
  }, []);

  // Audio volume sync
  useEffect(() => {
    retroAudio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    retroAudio.setVolume(volume / 100);
  }, [volume]);

  // Scooter engine idle loop
  useEffect(() => {
    const scooterPhase =
      phase === 'INTERROGATE' || phase === 'DECIDE' || phase === 'U_TURN' || phase === 'LEVEL_COMPLETE';
    if (scooterPhase && !paused && !muted) {
      retroAudio.startScooterIdle();
    } else {
      retroAudio.stopScooterIdle();
    }
    return () => retroAudio.stopScooterIdle();
  }, [phase, paused, muted]);

  const resetAndStart = useCallback(() => {
    retroAudio.unlock();
    const fresh = createInitialObjects();
    setObjects(fresh);
    objectsRef.current = fresh;
    setQuestionOrder(buildQuestionOrder(fresh));
    setQIndex(0);
    setAnswers([]);
    setObserveLeft(OBSERVE_SECONDS);
    setTripClock(TRIP_CLOCK_SECONDS);
    setScore(0);
    setHazardsFixed(0);
    setUturns(0);
    setInspectedObj(null);
    setFixTargetId(null);
    setPaused(false);
    setBannerText(null);
    pendingResumeQuestionRef.current = false;

    playerXRef.current = 120;
    playerFacingRef.current = 1;
    playerMoodRef.current = 'idle';
    camXRef.current = 0;
    scooterXRef.current = 210;
    scooterFacingRef.current = 1;
    roadScrollRef.current = 0;
    isUTurningRef.current = false;

    setPhase('OBSERVE');
    setTitleCard(true);
    window.setTimeout(() => setTitleCard(false), 1850);
  }, []);

  const startLeaveHomeCutscene = useCallback(() => {
    if (phaseRef.current !== 'OBSERVE') return;
    setInspectedObj(null);
    cutsceneTimerRef.current = 0;
    setPhase('LEAVE_HOME');
    flashBanner('Heading to the main door...', 1800);
  }, [flashBanner]);

  const finishLevelCheck = useCallback(
    (latestObjects: HouseholdObject[], latestAnswers: AnswerRecord[]) => {
      const remainingHazards = latestObjects.filter((o) => o.state === 'UNSAFE');
      if (remainingHazards.length === 0) {
        playerMoodRef.current = 'celebrating';
        retroAudio.playVictory();
        setScore((s) => s + Math.round(tripClock * 10));
        setPhase('LEVEL_COMPLETE');
      } else {
        // Still a real hazard left! Funny panic U-turn to fix it!
        const nextHazard = remainingHazards[0];
        playerMoodRef.current = 'panicking';
        retroAudio.playUTurn();
        setUturns((u) => u + 1);
        setTripClock((c) => Math.max(0, c - WRONG_UTURN_PENALTY));
        setFixTargetId(nextHazard.id);
        pendingResumeQuestionRef.current = false;
        isUTurningRef.current = true;
        cutsceneTimerRef.current = 0;
        flashBanner(`WAIT! ${nextHazard.name} is still ${nextHazard.unsafeLabel}! U-turn!`, 2600);
        setPhase('U_TURN');
      }
      void latestAnswers;
    },
    [tripClock, flashBanner],
  );

  const handleAnswer = useCallback(
    (choice: ObjectState) => {
      if (phaseRef.current !== 'INTERROGATE' || !currentQuestionObj || pausedRef.current) return;
      retroAudio.unlock();

      const actual = currentQuestionObj.state;
      const correct = choice === actual;
      const rec: AnswerRecord = {
        objectId: currentQuestionObj.id,
        objectName: currentQuestionObj.name,
        actualState: actual,
        playerChoice: choice,
        correct,
      };
      const nextAnswers = [...answers, rec];
      setAnswers(nextAnswers);

      if (correct) {
        retroAudio.playCorrect();
        setScore((s) => s + 150);
        playerMoodRef.current = actual === 'SAFE' ? 'relieved' : 'worried';

        if (actual === 'UNSAFE') {
          // Player correctly remembered a hazard! Go back and fix it!
          retroAudio.playUTurn();
          setUturns((u) => u + 1);
          setTripClock((c) => Math.max(0, c - VOLUNTARY_UTURN_PENALTY));
          setFixTargetId(currentQuestionObj.id);
          pendingResumeQuestionRef.current = qIndex + 1 < questionOrder.length;
          isUTurningRef.current = true;
          cutsceneTimerRef.current = 0;
          flashBanner(
            `Sharp catch! ${currentQuestionObj.name} IS ${currentQuestionObj.unsafeLabel}! U-turning to fix (-${VOLUNTARY_UTURN_PENALTY}s).`,
            2600,
          );
          setPhase('U_TURN');
          return;
        }

        flashBanner(`Correct! ${currentQuestionObj.name} is ${currentQuestionObj.safeLabel}. +150`, 1600);
      } else {
        // WRONG answer! Funny sweat drop + panic + automatic U-turn penalty!
        retroAudio.playWrong();
        retroAudio.playUTurn();
        playerMoodRef.current = 'panicking';
        setUturns((u) => u + 1);
        setTripClock((c) => Math.max(0, c - WRONG_UTURN_PENALTY));
        setFixTargetId(currentQuestionObj.id);
        pendingResumeQuestionRef.current = qIndex + 1 < questionOrder.length;
        isUTurningRef.current = true;
        cutsceneTimerRef.current = 0;
        flashBanner(
          `Oops! ${currentQuestionObj.name} was ${actual === 'UNSAFE' ? currentQuestionObj.unsafeLabel : currentQuestionObj.safeLabel}! Going back (-${WRONG_UTURN_PENALTY}s).`,
          2800,
        );
        setPhase('U_TURN');
        return;
      }

      if (qIndex + 1 < questionOrder.length) {
        setQIndex((i) => i + 1);
      } else {
        setPhase('DECIDE');
        window.setTimeout(() => {
          finishLevelCheck(objectsRef.current, nextAnswers);
        }, 700);
      }
    },
    [currentQuestionObj, answers, qIndex, questionOrder.length, flashBanner, finishLevelCheck],
  );

  const triggerVoluntaryUTurn = useCallback(() => {
    if (phaseRef.current !== 'INTERROGATE' || !currentQuestionObj || pausedRef.current) return;
    retroAudio.unlock();
    retroAudio.playUTurn();
    playerMoodRef.current = 'sweating';
    setUturns((u) => u + 1);
    setTripClock((c) => Math.max(0, c - VOLUNTARY_UTURN_PENALTY));
    setFixTargetId(currentQuestionObj.id);
    pendingResumeQuestionRef.current = qIndex + 1 < questionOrder.length;
    isUTurningRef.current = true;
    cutsceneTimerRef.current = 0;
    flashBanner(`Double-checking ${currentQuestionObj.name} (-${VOLUNTARY_UTURN_PENALTY}s)...`, 2200);
    setPhase('U_TURN');
  }, [currentQuestionObj, qIndex, questionOrder.length, flashBanner]);

  const interactWithNearby = useCallback(() => {
    const id = nearbyRef.current;
    if (!id || pausedRef.current) return;
    const target = objectsRef.current.find((o) => o.id === id);
    if (!target) return;

    retroAudio.unlock();

    if (phaseRef.current === 'OBSERVE') {
      retroAudio.playInspect();
      playerMoodRef.current = 'inspecting';
      setObjects((prev) =>
        prev.map((o) => (o.id === id ? { ...o, observed: true } : o)),
      );
      setInspectedObj(target);
      window.setTimeout(() => {
        if (phaseRef.current === 'OBSERVE') playerMoodRef.current = 'idle';
      }, 650);
    } else if (phaseRef.current === 'FIX_HAZARD' && id === fixTargetRef.current) {
      if (target.state === 'UNSAFE') {
        retroAudio.playFix();
        setTripClock((c) => Math.max(0, c - FIX_HAZARD_COST));
        setHazardsFixed((h) => h + 1);
        setScore((s) => s + 100);
        setObjects((prev) =>
          prev.map((o) => (o.id === id ? { ...o, state: 'SAFE', observed: true } : o)),
        );
        flashBanner(`Fixed! ${target.name} is now ${target.safeLabel}. (-${FIX_HAZARD_COST}s)`, 1900);
      } else {
        retroAudio.playInspect();
        flashBanner(`${target.name} was already ${target.safeLabel}!`, 1700);
      }
      setFixTargetId(null);
      cutsceneTimerRef.current = 0;
      setPhase('RETURN_LOCK');
    }
  }, [flashBanner]);

  // Keyboard listener
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.add(k);

      if (k === 'm') {
        setMuted((m) => !m);
        return;
      }
      if (k === 'p' || k === 'escape') {
        if (phaseRef.current !== 'MENU' && phaseRef.current !== 'LEVEL_COMPLETE' && phaseRef.current !== 'GAME_OVER_TIME') {
          setPaused((v) => !v);
        }
        return;
      }
      if (k === 'r' && phaseRef.current !== 'MENU') {
        resetAndStart();
        return;
      }

      if (phaseRef.current === 'MENU' && (k === 'enter' || k === ' ')) {
        e.preventDefault();
        resetAndStart();
        return;
      }

      if (phaseRef.current === 'OBSERVE' || phaseRef.current === 'FIX_HAZARD') {
        if (k === 'e' || k === ' ') {
          e.preventDefault();
          interactWithNearby();
        }
      } else if (phaseRef.current === 'INTERROGATE') {
        if (k === '1' || k === 'y') handleAnswer('SAFE');
        else if (k === '2' || k === 'n') handleAnswer('UNSAFE');
        else if (k === 'u') triggerVoluntaryUTurn();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [interactWithNearby, handleAnswer, triggerVoluntaryUTurn, resetAndStart]);

  // Main 60 FPS game loop & pixel-art renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastNow = performance.now();
    const startNow = lastNow;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const elapsed = (now - startNow) / 1000;
      const curPhase = phaseRef.current;

      if (!pausedRef.current) {
        // ---- OBSERVE / FIX_HAZARD player movement ----
        if (curPhase === 'OBSERVE' || curPhase === 'FIX_HAZARD') {
          let move = 0;
          if (keysRef.current.has('arrowleft') || keysRef.current.has('a')) move -= 1;
          if (keysRef.current.has('arrowright') || keysRef.current.has('d')) move += 1;

          if (move !== 0) {
            playerFacingRef.current = move > 0 ? 1 : -1;
            playerXRef.current = Math.max(
              38,
              Math.min(WORLD_WIDTH - 42, playerXRef.current + move * WALK_SPEED * dt),
            );
            playerMoodRef.current = curPhase === 'FIX_HAZARD' ? 'sweating' : 'walking';
            if (now - lastStepTimeRef.current > 240) {
              lastStepTimeRef.current = now;
              retroAudio.playFootstep();
            }
          } else if (playerMoodRef.current === 'walking') {
            playerMoodRef.current = curPhase === 'FIX_HAZARD' ? 'worried' : 'idle';
          }

          // Nearest interactive object check
          let closest: HouseholdObject | null = null;
          let closestDist = Infinity;
          for (const o of objectsRef.current) {
            const d = Math.abs(o.x - playerXRef.current);
            if (d <= o.interactRadius && d < closestDist) {
              closest = o;
              closestDist = d;
            }
          }
          const newNearby = closest ? closest.id : null;
          if (newNearby !== nearbyRef.current) {
            nearbyRef.current = newNearby;
            if (!newNearby) setInspectedObj(null);
          }

          // Subtle ambient water/flame cue when standing near unsafe object
          if (closest && closest.state === 'UNSAFE' && now - ambientSoundRef.current > 1100) {
            ambientSoundRef.current = now;
            if (closest.id === 'tap') retroAudio.playWaterDrip();
            if (closest.id === 'stove') retroAudio.playFlameCrackle();
          }

          // Smooth camera follow clamped to world bounds
          const targetCam = Math.max(
            0,
            Math.min(WORLD_WIDTH - VW, playerXRef.current - VW / 2),
          );
          camXRef.current += (targetCam - camXRef.current) * Math.min(1, dt * 6.5);

          // Countdown timers
          if (curPhase === 'OBSERVE') {
            setObserveLeft((prev) => {
              const next = Math.max(0, prev - dt);
              if (next <= 0) {
                startLeaveHomeCutscene();
              }
              return next;
            });
          } else if (curPhase === 'FIX_HAZARD') {
            setTripClock((prev) => {
              const next = Math.max(0, prev - dt);
              if (next <= 0) {
                retroAudio.playTimeout();
                setPhase('GAME_OVER_TIME');
              }
              return next;
            });
          }
        }

        // ---- LEAVE_HOME / RETURN_LOCK cutscene ----
        if (curPhase === 'LEAVE_HOME' || curPhase === 'RETURN_LOCK') {
          cutsceneTimerRef.current += dt;
          const doorX = 696;
          if (playerXRef.current < doorX - 8) {
            playerFacingRef.current = 1;
            playerXRef.current += WALK_SPEED * 1.15 * dt;
            playerMoodRef.current = 'walking';
          } else if (cutsceneTimerRef.current < 2.2) {
            playerMoodRef.current = 'thinking';
            if (Math.abs(cutsceneTimerRef.current - 1.55) < dt * 1.2) {
              retroAudio.playDoorLock();
              // Lock the visual door bolt during exit
              setObjects((prev) =>
                prev.map((o) =>
                  o.id === 'door' && curPhase === 'RETURN_LOCK'
                    ? { ...o, state: 'SAFE' }
                    : o,
                ),
              );
            }
          } else {
            scooterXRef.current = 215;
            scooterFacingRef.current = 1;
            isUTurningRef.current = false;
            playerMoodRef.current = 'thinking';
            if (curPhase === 'RETURN_LOCK') {
              if (pendingResumeQuestionRef.current && qIndex + 1 < questionOrder.length) {
                setQIndex((i) => i + 1);
                setPhase('INTERROGATE');
              } else {
                setPhase('DECIDE');
                window.setTimeout(() => {
                  finishLevelCheck(objectsRef.current, answers);
                }, 450);
              }
            } else {
              setPhase('INTERROGATE');
            }
          }
          const targetCam = Math.max(
            0,
            Math.min(WORLD_WIDTH - VW, playerXRef.current - VW / 2),
          );
          camXRef.current += (targetCam - camXRef.current) * Math.min(1, dt * 7);
        }

        // ---- INTERROGATE scooter idle ----
        if (curPhase === 'INTERROGATE' || curPhase === 'DECIDE') {
          roadScrollRef.current += dt * 42;
          setTripClock((prev) => {
            const next = Math.max(0, prev - dt);
            if (next <= 0) {
              retroAudio.playTimeout();
              setPhase('GAME_OVER_TIME');
            }
            return next;
          });
        }

        // ---- U_TURN animated scooter reverse back home ----
        if (curPhase === 'U_TURN') {
          cutsceneTimerRef.current += dt;
          if (cutsceneTimerRef.current < 0.55) {
            isUTurningRef.current = true;
            playerMoodRef.current = 'panicking';
          } else {
            isUTurningRef.current = false;
            scooterFacingRef.current = -1;
            scooterXRef.current -= 175 * dt;
            roadScrollRef.current -= 100 * dt;
          }
          if (cutsceneTimerRef.current >= 1.85) {
            // Re-enter house right by the door
            playerXRef.current = 682;
            playerFacingRef.current = -1;
            camXRef.current = WORLD_WIDTH - VW;
            setPhase('FIX_HAZARD');
          }
        }

        // ---- LEVEL_COMPLETE happy ride-off! ----
        if (curPhase === 'LEVEL_COMPLETE') {
          scooterFacingRef.current = 1;
          scooterXRef.current = Math.min(VW + 60, scooterXRef.current + 120 * dt);
          roadScrollRef.current += 160 * dt;
          playerMoodRef.current = 'celebrating';
        }
      }

      // ---- RENDER FRAME ----
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, VW, VH);

      const hasUnsafe = objectsRef.current.some((o) => o.state === 'UNSAFE');

      if (
        curPhase === 'INTERROGATE' ||
        curPhase === 'DECIDE' ||
        curPhase === 'U_TURN' ||
        curPhase === 'LEVEL_COMPLETE' ||
        curPhase === 'GAME_OVER_TIME'
      ) {
        drawScooterScene(
          ctx,
          scooterXRef.current,
          scooterFacingRef.current,
          playerMoodRef.current,
          hasUnsafe,
          roadScrollRef.current,
          isUTurningRef.current,
          elapsed,
        );
      } else {
        drawHouseScene(
          ctx,
          camXRef.current,
          objectsRef.current,
          playerXRef.current,
          playerFacingRef.current,
          playerMoodRef.current,
          nearbyRef.current,
          fixTargetRef.current,
          elapsed,
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [startLeaveHomeCutscene, finishLevelCheck, qIndex, questionOrder.length, answers]);

  // Lightweight debug/self-test hook for automated verification
  useEffect(() => {
    const win = window as unknown as {
      __level1?: {
        getState: () => Record<string, unknown>;
        start: () => void;
        leaveNow: () => void;
        answer: (choice: ObjectState) => void;
        runSelfTests: () => { ok: boolean; tests: { name: string; pass: boolean }[] };
      };
    };
    win.__level1 = {
      getState: () => ({
        phase,
        playerX: Math.round(playerXRef.current),
        observeLeft: Math.ceil(observeLeft),
        tripClock: Math.ceil(tripClock),
        score,
        hazardsFixed,
        uturns,
        qIndex,
        totalQuestions: questionOrder.length,
        objects: objects.map((o) => ({ id: o.id, state: o.state, observed: o.observed })),
      }),
      start: () => resetAndStart(),
      leaveNow: () => startLeaveHomeCutscene(),
      answer: (choice) => handleAnswer(choice),
      runSelfTests: () => {
        const tests = [
          { name: 'six_objects_present', pass: objects.length === 6 },
          { name: 'unique_object_ids', pass: new Set(objects.map((o) => o.id)).size === 6 },
          { name: 'has_real_states', pass: objects.every((o) => o.state === 'SAFE' || o.state === 'UNSAFE') },
          { name: 'question_order_matches', pass: phase === 'MENU' || questionOrder.length === 6 },
        ];
        return { ok: tests.every((t) => t.pass), tests };
      },
    };
  }, [
    phase,
    observeLeft,
    tripClock,
    score,
    hazardsFixed,
    uturns,
    qIndex,
    questionOrder.length,
    objects,
    resetAndStart,
    startLeaveHomeCutscene,
    handleAnswer,
  ]);

  const observedCount = objects.filter((o) => o.observed).length;
  const fixTargetObj = fixTargetId ? objects.find((o) => o.id === fixTargetId) ?? null : null;

  return (
    <div className="relative h-screen w-screen bg-[#2b1a10] flex flex-col items-center justify-center overflow-hidden select-none">
      {/* Main Pixel-Art Canvas */}
      <canvas
        ref={canvasRef}
        width={VW}
        height={VH}
        className="pixel-canvas w-full h-full object-contain max-w-full max-h-full bg-[#2b1a10]"
      />

      {/* ====== TOP COZY PIXEL HUD (During active play) ====== */}
      {phase !== 'MENU' && (
        <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="pixel-card px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="font-pixel text-[9px] text-[#b84c35]">LVL 01</span>
              <span className="text-[#9a7b5c]">|</span>
              <span className="font-pixel text-[9px] text-[#3d2618]">
                {phase === 'FIX_HAZARD' ? 'FIX!' : phase.replace('_', ' ')}
              </span>
            </div>

            {phase === 'OBSERVE' && (
              <div className="pixel-card px-3 py-1.5 rounded-lg bg-[#ffe699] flex items-center gap-2">
                <span className="font-pixel text-[9px] text-[#7a4b10]">
                  LOOK: {Math.ceil(observeLeft)}s
                </span>
                <span className="font-retro text-lg leading-none text-[#3d2618]">
                  ({observedCount}/6 checked)
                </span>
              </div>
            )}

            {(phase === 'INTERROGATE' || phase === 'DECIDE' || phase === 'U_TURN' || phase === 'FIX_HAZARD' || phase === 'RETURN_LOCK') && (
              <div
                className={`pixel-card px-3 py-1.5 rounded-lg ${
                  tripClock <= 20 ? 'bg-[#fecaca] text-[#991b1b]' : 'bg-[#fff4dc] text-[#3d2618]'
                }`}
              >
                <span className="font-pixel text-[9px]">
                  TRIP: {Math.ceil(tripClock)}s
                </span>
              </div>
            )}

            {phase === 'INTERROGATE' && (
              <div className="pixel-card px-3 py-1.5 rounded-lg bg-[#e0f2fe]">
                <span className="font-pixel text-[9px] text-[#1e40af]">
                  Q {qIndex + 1}/{questionOrder.length}
                </span>
              </div>
            )}
          </div>

          {/* Right HUD Controls */}
          <div className="flex items-center gap-2 pointer-events-auto">
            {phase === 'OBSERVE' && (
              <button
                type="button"
                onClick={startLeaveHomeCutscene}
                className="pixel-btn px-3 py-1.5 rounded-lg bg-[#f5b841] text-[#2b1a10] font-pixel text-[9px]"
              >
                LEAVE NOW →
              </button>
            )}

            <div className="hidden sm:flex items-center gap-1.5 pixel-card px-2 py-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label="Toggle Mute"
                className="text-[#3d2618] hover:text-[#b84c35]"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVolume(val);
                  if (val > 0 && muted) setMuted(false);
                }}
                className="w-16 accent-[#e05a47]"
                aria-label="Volume"
              />
            </div>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="pixel-btn p-1.5 rounded-lg bg-[#fff4dc] text-[#3d2618]"
              aria-label="Pause"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={resetAndStart}
              className="pixel-btn p-1.5 rounded-lg bg-[#fff4dc] text-[#3d2618]"
              aria-label="Restart"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ====== CINEMATIC OBSERVE INTRO BANNER ====== */}
      {titleCard && (
        <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none">
          <div className="pixel-card px-8 py-5 rounded-xl text-center animate-bubble bg-[#fff4dc]/95">
            <p className="font-pixel text-[11px] text-[#b84c35] mb-2">LEVEL 01</p>
            <h2 className="font-pixel text-base sm:text-lg text-[#3d2618]">
              OBSERVE — Before You Leave
            </h2>
            <p className="font-retro text-2xl text-[#6e4b30] mt-2">
              Walk with A/D or Arrows · Press E to inspect all 6 items!
            </p>
          </div>
        </div>
      )}

      {/* ====== TRANSIENT FEEDBACK BANNER ====== */}
      {bannerText && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="pixel-card px-5 py-2 rounded-lg bg-[#3d2618] text-[#ffe07a] border-[#ffe07a] font-retro text-xl sm:text-2xl animate-bubble whitespace-nowrap">
            {bannerText}
          </div>
        </div>
      )}

      {/* ====== OBSERVE: INSPECTION POPUP CARD ====== */}
      {phase === 'OBSERVE' && inspectedObj && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="pixel-card px-5 py-3 rounded-xl animate-bubble text-center max-w-sm">
            <p className="font-pixel text-[10px] text-[#b84c35]">{inspectedObj.name}</p>
            <p
              className={`font-retro text-2xl font-bold mt-1 ${
                inspectedObj.state === 'UNSAFE' ? 'text-[#c0392b]' : 'text-[#2e7d32]'
              }`}
            >
              {inspectedObj.state === 'UNSAFE' ? inspectedObj.unsafeDesc : inspectedObj.safeDesc}
            </p>
          </div>
        </div>
      )}

      {/* ====== BOTTOM ACTION HINT DURING OBSERVE / FIX ====== */}
      {(phase === 'OBSERVE' || phase === 'FIX_HAZARD') && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 pointer-events-auto">
          <div className="pixel-card px-4 py-1.5 rounded-lg font-retro text-lg text-[#3d2618] flex items-center gap-3">
            <span>← → / A D Walk</span>
            {phase === 'FIX_HAZARD' && fixTargetObj ? (
              <span className="text-[#c0392b] font-bold">
                Go to {fixTargetObj.name} & press E to fix!
              </span>
            ) : (
              <span>[E] Inspect</span>
            )}
          </div>
        </div>
      )}

      {/* ====== INTERROGATE: THOUGHT BUBBLE ABOVE SCOOTER ====== */}
      {phase === 'INTERROGATE' && currentQuestionObj && (
        <div className="fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-lg animate-bubble">
          <div className="pixel-card rounded-2xl p-5 text-center relative">
            <p className="font-pixel text-[9px] text-[#b84c35] mb-2">
              WAIT... {currentQuestionObj.name.toUpperCase()}
            </p>
            <h2 className="font-retro text-3xl sm:text-4xl text-[#2b1a10] leading-tight">
              &ldquo;{currentQuestionObj.question}&rdquo;
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleAnswer('SAFE')}
                className="pixel-btn py-3 px-3 rounded-xl bg-[#a7f3d0] hover:bg-[#6ee7b7] text-[#064e3b] font-pixel text-[10px]"
              >
                [1] {currentQuestionObj.safeOption}
              </button>
              <button
                type="button"
                onClick={() => handleAnswer('UNSAFE')}
                className="pixel-btn py-3 px-3 rounded-xl bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] font-pixel text-[10px]"
              >
                [2] {currentQuestionObj.unsafeOption}
              </button>
            </div>

            <button
              type="button"
              onClick={triggerVoluntaryUTurn}
              className="mt-3 pixel-btn w-full py-2 rounded-xl bg-[#fde68a] hover:bg-[#fcd34d] text-[#78350f] font-pixel text-[9px]"
            >
              [U] U-Turn & Check House (-{VOLUNTARY_UTURN_PENALTY}s)
            </button>

            {/* Little comic thought dots pointing toward the guy */}
            <div className="hidden sm:block absolute -bottom-5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#fff4dc] border-[3px] border-[#3d2618]" />
            <div className="hidden sm:block absolute -bottom-9 left-1/2 -translate-x-4 w-2.5 h-2.5 rounded-full bg-[#fff4dc] border-2 border-[#3d2618]" />
          </div>
        </div>
      )}

      {/* ====== MENU TITLE SCREEN ====== */}
      {phase === 'MENU' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2b1a10]/55 backdrop-blur-[2px]">
          <div className="pixel-card max-w-lg w-full rounded-2xl p-6 sm:p-8 text-center animate-bubble">
            <p className="font-pixel text-[10px] text-[#b84c35] tracking-wider">
              LEVEL 01 · PIXEL STORY
            </p>
            <h1 className="font-pixel text-2xl sm:text-3xl text-[#3d2618] mt-3 leading-snug">
              Wait, Did I?
            </h1>
            <p className="font-retro text-2xl text-[#6e4b30] mt-2 leading-snug">
              Leaving Home for a Trip
            </p>
            <p className="font-retro text-xl text-[#4a3423] mt-4">
              Walk around your cozy house, inspect the 6 objects, lock up, and hop on your scooter —
              remember carefully or make a panic U-turn!
            </p>

            <button
              type="button"
              onClick={resetAndStart}
              className="mt-6 pixel-btn px-8 py-4 rounded-xl bg-[#f5b841] hover:bg-[#ffc959] text-[#2b1a10] font-pixel text-xs"
            >
              ▶ START TRIP
            </button>

            <div className="mt-5 flex flex-wrap justify-center gap-3 font-retro text-lg text-[#6e4b30]">
              <span>A/D: Walk</span>
              <span>·</span>
              <span>E: Inspect / Fix</span>
              <span>·</span>
              <span>1/2: Answer</span>
              <span>·</span>
              <span>P: Pause</span>
            </div>
          </div>
        </div>
      )}

      {/* ====== PAUSE OVERLAY ====== */}
      {paused && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#2b1a10]/65">
          <div className="pixel-card rounded-2xl p-7 text-center animate-bubble">
            <h2 className="font-pixel text-lg text-[#3d2618]">PAUSED</h2>
            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="pixel-btn px-6 py-2.5 rounded-xl bg-[#f5b841] font-pixel text-[10px] text-[#2b1a10]"
              >
                RESUME
              </button>
              <button
                type="button"
                onClick={resetAndStart}
                className="pixel-btn px-6 py-2.5 rounded-xl bg-[#fff4dc] font-pixel text-[10px] text-[#3d2618]"
              >
                RESTART LEVEL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====== LEVEL COMPLETE ====== */}
      {phase === 'LEVEL_COMPLETE' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-md animate-bubble">
          <div className="pixel-card rounded-2xl p-6 text-center">
            <p className="font-pixel text-[10px] text-[#2e7d32]">LEVEL 01 COMPLETE!</p>
            <h2 className="font-pixel text-lg sm:text-xl text-[#3d2618] mt-2 leading-relaxed">
              Home secured! Let&apos;s go!
            </h2>
            <div className="mt-4 grid grid-cols-3 gap-2 font-retro text-xl">
              <div className="rounded-lg bg-[#f2e2c2] p-2 border-2 border-[#3d2618]">
                <p className="text-sm text-[#7a4b10]">SCORE</p>
                <p className="font-bold text-2xl">{score}</p>
              </div>
              <div className="rounded-lg bg-[#f2e2c2] p-2 border-2 border-[#3d2618]">
                <p className="text-sm text-[#7a4b10]">TIME LEFT</p>
                <p className="font-bold text-2xl">{Math.ceil(tripClock)}s</p>
              </div>
              <div className="rounded-lg bg-[#f2e2c2] p-2 border-2 border-[#3d2618]">
                <p className="text-sm text-[#7a4b10]">FIXED</p>
                <p className="font-bold text-2xl">{hazardsFixed}</p>
              </div>
            </div>
            <p className="font-retro text-lg text-[#6e4b30] mt-2">
              U-turns taken: {uturns} · All 6 household checks verified!
            </p>
            <button
              type="button"
              onClick={resetAndStart}
              className="mt-4 pixel-btn px-7 py-3 rounded-xl bg-[#f5b841] hover:bg-[#ffc959] text-[#2b1a10] font-pixel text-[10px]"
            >
              ↻ PLAY AGAIN
            </button>
          </div>
        </div>
      )}

      {/* ====== GAME OVER (TIME) ====== */}
      {phase === 'GAME_OVER_TIME' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2b1a10]/65">
          <div className="pixel-card rounded-2xl p-7 text-center max-w-md w-full animate-bubble">
            <p className="font-pixel text-[10px] text-[#c0392b]">TRIP CLOCK EXPIRED</p>
            <h2 className="font-pixel text-base sm:text-lg text-[#3d2618] mt-3 leading-relaxed">
              Oh no! You missed the trip!
            </h2>
            <p className="font-retro text-2xl text-[#6e4b30] mt-3">
              Too many U-turns cost you the morning departure. Try checking everything clearly!
            </p>
            <button
              type="button"
              onClick={resetAndStart}
              className="mt-5 pixel-btn px-7 py-3 rounded-xl bg-[#f5b841] font-pixel text-[10px] text-[#2b1a10]"
            >
              ↻ TRY AGAIN
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
