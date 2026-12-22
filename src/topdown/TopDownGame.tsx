import { BookOpen, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { topDownAudio } from './audio';
import { buildActiveColliders, moveWithCollisions } from './collision';
import { drawScooterOutdoor, drawTopDownHouse, RENDER_SCALE, VH, VW } from './drawTopDown';
import {
  createHouseholdObjects,
  createInitialDoors,
  HOUSE_WALLS,
  WORLD_H,
  WORLD_W,
} from './houseMap';
import { saveHomeDepartureStates } from './storyState';
import type {
  AnswerRecord,
  CharacterMood,
  Direction,
  GamePhase,
  HouseholdObject,
  HouseholdObjectId,
  ObjectState,
  PhysicalDoor,
} from './types';

const PLAYER_SPEED = 94; // virtual px/sec
const PLAYER_HALF_W = 6;
const PLAYER_HALF_H = 5;
const TRIP_CLOCK_START = 135;
const UTURN_PENALTY = 10;
const FIX_PENALTY = 4;

interface TopDownGameProps {
  onLevelComplete?: () => void;
  onNextLevel?: () => void;
  onJourneyMap?: () => void;
}

export function TopDownGame({
  onLevelComplete,
  onNextLevel,
  onJourneyMap,
}: TopDownGameProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<GamePhase>('MENU');
  const [paused, setPaused] = useState(false);
  const [objects, setObjects] = useState<HouseholdObject[]>(() => createHouseholdObjects());
  const [doors, setDoors] = useState<PhysicalDoor[]>(() => createInitialDoors());
  const [questionOrder, setQuestionOrder] = useState<HouseholdObjectId[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [, setAnswers] = useState<AnswerRecord[]>([]);

  const [tripClock, setTripClock] = useState(TRIP_CLOCK_START);
  const [score, setScore] = useState(0);
  const [uturns, setUturns] = useState(0);
  const [hazardsFixed, setHazardsFixed] = useState(0);

  const [toast, setToast] = useState<string | null>(null);
  const [introCard, setIntroCard] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(65);
  const [journalOpen, setJournalOpen] = useState(false);
  const [panelObjId, setPanelObjId] = useState<HouseholdObjectId | null>(null);

  const phaseRef = useRef<GamePhase>('MENU');
  const pausedRef = useRef(false);
  const objectsRef = useRef<HouseholdObject[]>(objects);
  const doorsRef = useRef<PhysicalDoor[]>(doors);
  const playerXRef = useRef(412);
  const playerYRef = useRef(392);
  const playerDirRef = useRef<Direction>('up');
  const playerMoodRef = useRef<CharacterMood>('idle');
  const camXRef = useRef(180);
  const camYRef = useRef(180);
  const keysRef = useRef<Set<string>>(new Set());
  const lastStepRef = useRef(0);
  const lastClueRef = useRef(0);
  const actionTimerRef = useRef(0);
  const cutsceneTimerRef = useRef(0);
  const scooterXRef = useRef(210);
  const scooterFacingRef = useRef<1 | -1>(1);
  const roadScrollRef = useRef(0);
  const isUTurningRef = useRef(false);
  const pendingResumeQRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const lastDiscoveryTimeRef = useRef<number>(0);
  const lastAreaHintRoomRef = useRef<string>('');
  const panelObjIdRef = useRef<HouseholdObjectId | null>(null);

  phaseRef.current = phase;
  pausedRef.current = paused;
  objectsRef.current = objects;
  doorsRef.current = doors;
  panelObjIdRef.current = panelObjId;

  const showToast = useCallback((msg: string, ms = 2200) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((c) => (c === msg ? null : c));
    }, ms);
  }, []);

  useEffect(() => {
    topDownAudio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    topDownAudio.setVolume(volume / 100);
  }, [volume]);

  useEffect(() => {
    const active =
      phase === 'INTERROGATE' ||
      phase === 'DECIDE' ||
      phase === 'U_TURN' ||
      phase === 'LEVEL_COMPLETE';
    if (active && !paused && !muted) topDownAudio.startScooter();
    else topDownAudio.stopScooter();
    return () => topDownAudio.stopScooter();
  }, [phase, paused, muted]);

  const currentQId = questionOrder[qIndex] ?? null;
  const currentQObj = currentQId ? objects.find((o) => o.id === currentQId) ?? null : null;

  const resetAndStart = useCallback(() => {
    topDownAudio.unlock();
    const freshObjs = createHouseholdObjects();
    const freshDoors = createInitialDoors();
    setObjects(freshObjs);
    setDoors(freshDoors);
    objectsRef.current = freshObjs;
    doorsRef.current = freshDoors;
    setQuestionOrder(freshObjs.map((o) => o.id).sort(() => Math.random() - 0.5));
    setQIndex(0);
    setAnswers([]);
    setTripClock(TRIP_CLOCK_START);
    setScore(0);
    setUturns(0);
    setHazardsFixed(0);
    setPaused(false);
    setToast(null);
    setJournalOpen(false);
    setPanelObjId(null);
    lastDiscoveryTimeRef.current = performance.now();
    lastAreaHintRoomRef.current = '';

    // Start in Living Room
    playerXRef.current = 420;
    playerYRef.current = 392;
    playerDirRef.current = 'up';
    playerMoodRef.current = 'idle';
    camXRef.current = Math.max(0, Math.min(WORLD_W - VW, playerXRef.current - VW / 2));
    camYRef.current = Math.max(0, Math.min(WORLD_H - VH, playerYRef.current - VH / 2));
    scooterXRef.current = 210;
    scooterFacingRef.current = 1;
    roadScrollRef.current = 0;
    isUTurningRef.current = false;
    pendingResumeQRef.current = false;

    setPhase('OBSERVE');
    setIntroCard(true);
    window.setTimeout(() => setIntroCard(false), 2100);
  }, []);

  const startLeaveSequence = useCallback(() => {
    // Player physically steps out main door, door closes & locks, then scooter scene
    cutsceneTimerRef.current = 0;
    playerMoodRef.current = 'opening';
    setDoors((prev) =>
      prev.map((d) => (d.id === 'door_main' ? { ...d, open: true, locked: false } : d)),
    );
    showToast('Locking up the house...', 1800);
    setPhase('LEAVE_HOME');
  }, [showToast]);

  const checkFinalOutcome = useCallback(
    (latestObjects: HouseholdObject[]) => {
      const remaining = latestObjects.filter((o) => o.state === 'UNSAFE');
      if (remaining.length === 0) {
        playerMoodRef.current = 'celebrating';
        topDownAudio.playVictory();
        setScore((s) => s + Math.round(tripClock * 10));
        saveHomeDepartureStates(latestObjects);
        onLevelComplete?.();
        setPhase('LEVEL_COMPLETE');
      } else {
        const missed = remaining[0];
        playerMoodRef.current = 'panicking';
        topDownAudio.playUTurn();
        setUturns((u) => u + 1);
        setTripClock((c) => Math.max(0, c - UTURN_PENALTY));
        pendingResumeQRef.current = false;
        isUTurningRef.current = true;
        cutsceneTimerRef.current = 0;
        showToast(`Wait! ${missed.name} in ${missed.room} is still ${missed.unsafeLabel}!`, 2700);
        setPhase('U_TURN');
      }
    },
    [tripClock, showToast],
  );

  const handleAnswer = useCallback(
    (choice: ObjectState) => {
      if (phaseRef.current !== 'INTERROGATE' || !currentQObj || pausedRef.current) return;
      topDownAudio.unlock();

      const actual = currentQObj.state;
      const correct = choice === actual;
      setAnswers((prev) => [
        ...prev,
        {
          objectId: currentQObj.id,
          name: currentQObj.name,
          actualState: actual,
          playerChoice: choice,
          correct,
        },
      ]);

      if (correct && actual === 'SAFE') {
        topDownAudio.playCorrect();
        setScore((s) => s + 150);
        playerMoodRef.current = 'relieved';
        showToast(`Correct! ${currentQObj.name} was ${currentQObj.safeLabel}. +150`, 1600);
      } else {
        // Either wrong answer OR correctly remembered an unsafe object -> U-turn back inside!
        if (correct) {
          topDownAudio.playCorrect();
          setScore((s) => s + 120);
          showToast(
            `Good catch! ${currentQObj.name} is ${currentQObj.unsafeLabel}. Heading back!`,
            2400,
          );
        } else {
          topDownAudio.playWrong();
          showToast(
            `Oops! ${currentQObj.name} was actually ${
              actual === 'UNSAFE' ? currentQObj.unsafeLabel : currentQObj.safeLabel
            }. Turning back (-${UTURN_PENALTY}s).`,
            2600,
          );
        }
        topDownAudio.playUTurn();
        playerMoodRef.current = 'panicking';
        setUturns((u) => u + 1);
        setTripClock((c) => Math.max(0, c - UTURN_PENALTY));
        pendingResumeQRef.current = qIndex + 1 < questionOrder.length;
        isUTurningRef.current = true;
        cutsceneTimerRef.current = 0;
        setPhase('U_TURN');
        return;
      }

      if (qIndex + 1 < questionOrder.length) {
        setQIndex((i) => i + 1);
      } else {
        setPhase('DECIDE');
        window.setTimeout(() => checkFinalOutcome(objectsRef.current), 600);
      }
    },
    [currentQObj, qIndex, questionOrder.length, showToast, checkFinalOutcome],
  );

  const executePanelAction = useCallback(
    (targetId: HouseholdObjectId) => {
      const target = objectsRef.current.find((o) => o.id === targetId);
      if (!target) {
        setPanelObjId(null);
        return;
      }
      if (target.state === 'UNSAFE') {
        if (target.id === 'light' || target.id === 'iron') topDownAudio.playSwitch();
        else if (target.id === 'door_main') topDownAudio.playDoorLock();
        else topDownAudio.playDoorClose();

        setHazardsFixed((h) => h + 1);
        setScore((s) => s + 100);
        if (phaseRef.current === 'RETURN_HOME') {
          setTripClock((c) => Math.max(0, c - FIX_PENALTY));
        }
        setObjects((prev) =>
          prev.map((o) =>
            o.id === targetId ? { ...o, state: 'SAFE', observed: true } : o,
          ),
        );
        lastDiscoveryTimeRef.current = performance.now();
        showToast(`${target.name}: ${target.safeLabel}!`, 1600);
      }
      setPanelObjId(null);
    },
    [showToast],
  );

  // Physical E interaction: confirm panel -> doors FIRST -> objects contextual panel!
  const handleInteract = useCallback(() => {
    const curPhase = phaseRef.current;
    if ((curPhase !== 'OBSERVE' && curPhase !== 'RETURN_HOME') || pausedRef.current) return;
    topDownAudio.unlock();

    if (panelObjIdRef.current) {
      executePanelAction(panelObjIdRef.current);
      return;
    }

    const px = playerXRef.current;
    const py = playerYRef.current;

    // 1. Check nearest physical door within reach
    let nearestDoor: PhysicalDoor | null = null;
    let bestDoorDist = 42;
    for (const d of doorsRef.current) {
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      const dist = Math.hypot(cx - px, cy - py);
      if (dist < bestDoorDist) {
        bestDoorDist = dist;
        nearestDoor = d;
      }
    }

    if (nearestDoor) {
      // Face toward the door and perform reaching animation
      const dx = nearestDoor.x + nearestDoor.w / 2 - px;
      const dy = nearestDoor.y + nearestDoor.h / 2 - py;
      if (Math.abs(dx) > Math.abs(dy)) playerDirRef.current = dx > 0 ? 'right' : 'left';
      else playerDirRef.current = dy > 0 ? 'down' : 'up';

      playerMoodRef.current = 'opening';
      actionTimerRef.current = 0.28;

      if (nearestDoor.isMainExit) {
        setPanelObjId(null);
        setJournalOpen(false);
        startLeaveSequence();
        return;
      }

      const willOpen = !nearestDoor.open;
      if (willOpen) topDownAudio.playDoorOpen();
      else topDownAudio.playDoorClose();

      setDoors((prev) =>
        prev.map((d) => (d.id === nearestDoor!.id ? { ...d, open: willOpen } : d)),
      );
      showToast(willOpen ? 'Door opened.' : 'Door closed.', 900);
      return;
    }

    // 2. Check nearest household object within reach -> open contextual panel & mark discovered!
    let nearestObj: HouseholdObject | null = null;
    let bestObjDist = Infinity;
    for (const o of objectsRef.current) {
      const dist = Math.hypot(o.x - px, o.y - py);
      if (dist <= o.interactRadius && dist < bestObjDist) {
        bestObjDist = dist;
        nearestObj = o;
      }
    }

    if (nearestObj) {
      playerMoodRef.current = 'inspecting';
      actionTimerRef.current = 0.32;
      topDownAudio.playSwitch();
      lastDiscoveryTimeRef.current = performance.now();
      setObjects((prev) =>
        prev.map((o) => (o.id === nearestObj!.id ? { ...o, observed: true } : o)),
      );
      setPanelObjId(nearestObj.id);
    }
  }, [executePanelAction, startLeaveSequence, showToast]);

  // Keyboard listener
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.add(k);

      if (k === 'm') {
        setMuted((m) => !m);
        return;
      }
      if (k === 'j' && (phaseRef.current === 'OBSERVE' || phaseRef.current === 'RETURN_HOME')) {
        setJournalOpen((v) => !v);
        return;
      }
      if (k === 'escape' && panelObjIdRef.current) {
        setPanelObjId(null);
        return;
      }
      if (k === 'p' || k === 'escape') {
        if (
          phaseRef.current !== 'MENU' &&
          phaseRef.current !== 'LEVEL_COMPLETE' &&
          phaseRef.current !== 'GAME_OVER_TIME'
        ) {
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
      if (phaseRef.current === 'OBSERVE' || phaseRef.current === 'RETURN_HOME') {
        if (k === 'e') {
          e.preventDefault();
          handleInteract();
        }
      } else if (phaseRef.current === 'INTERROGATE') {
        if (k === '1' || k === 's') handleAnswer('SAFE');
        else if (k === '2' || k === 'u') handleAnswer('UNSAFE');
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
  }, [handleInteract, handleAnswer, resetAndStart]);

  // Main 60 FPS loop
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
        // Animate physical hinged doors smoothly
        let doorsChanged = false;
        const nextDoors = doorsRef.current.map((d) => {
          const target = d.open ? 1 : 0;
          if (Math.abs(d.openProgress - target) > 0.01) {
            doorsChanged = true;
            const step = dt * 4.2;
            const prog =
              d.openProgress < target
                ? Math.min(target, d.openProgress + step)
                : Math.max(target, d.openProgress - step);
            return { ...d, openProgress: prog };
          }
          return d;
        });
        if (doorsChanged) {
          doorsRef.current = nextDoors;
          setDoors(nextDoors);
        }

        // Decay short interaction pose timer
        if (actionTimerRef.current > 0) {
          actionTimerRef.current = Math.max(0, actionTimerRef.current - dt);
        }

        // Free-roaming top-down movement (OBSERVE & RETURN_HOME)
        if (curPhase === 'OBSERVE' || curPhase === 'RETURN_HOME') {
          let vx = 0;
          let vy = 0;
          if (keysRef.current.has('arrowleft') || keysRef.current.has('a')) vx -= 1;
          if (keysRef.current.has('arrowright') || keysRef.current.has('d')) vx += 1;
          if (keysRef.current.has('arrowup') || keysRef.current.has('w')) vy -= 1;
          if (keysRef.current.has('arrowdown') || keysRef.current.has('s')) vy += 1;

          if (vx !== 0 || vy !== 0) {
            // Normalize diagonal movement so speed stays consistent
            const mag = Math.hypot(vx, vy);
            const dx = (vx / mag) * PLAYER_SPEED * dt;
            const dy = (vy / mag) * PLAYER_SPEED * dt;

            if (Math.abs(vx) >= Math.abs(vy)) {
              playerDirRef.current = vx > 0 ? 'right' : 'left';
            } else {
              playerDirRef.current = vy > 0 ? 'down' : 'up';
            }

            const colliders = buildActiveColliders(HOUSE_WALLS, doorsRef.current);
            const moved = moveWithCollisions(
              playerXRef.current,
              playerYRef.current,
              dx,
              dy,
              PLAYER_HALF_W,
              PLAYER_HALF_H,
              colliders,
              WORLD_W,
              WORLD_H,
            );
            playerXRef.current = moved.x;
            playerYRef.current = moved.y;
            if (actionTimerRef.current <= 0) {
              playerMoodRef.current = curPhase === 'RETURN_HOME' ? 'sweating' : 'walking';
            }

            if (now - lastStepRef.current > 240) {
              lastStepRef.current = now;
              const inTileRoom =
                playerYRef.current < 204
                  ? playerXRef.current > 368
                  : playerXRef.current < 268;
              topDownAudio.playFootstep(inTileRoom);
            }
          } else if (actionTimerRef.current <= 0) {
            playerMoodRef.current = curPhase === 'RETURN_HOME' ? 'worried' : 'idle';
          }

          // Subtle distance-attenuated environmental sound clues!
          if (now - lastClueRef.current > 1050) {
            lastClueRef.current = now;
            for (const o of objectsRef.current) {
              if (o.state !== 'UNSAFE') continue;
              const dist = Math.hypot(o.x - playerXRef.current, o.y - playerYRef.current);
              const atten = Math.max(0, 1 - dist / 240);
              if (o.id === 'tap' && atten > 0.08) topDownAudio.playWaterDrip(atten);
              if (o.id === 'stove' && atten > 0.08) topDownAudio.playFlameCrackle(atten);
            }
          }

          // Auto-dismiss contextual panel if player walks away
          if (panelObjIdRef.current) {
            const po = objectsRef.current.find((o) => o.id === panelObjIdRef.current);
            if (
              !po ||
              Math.hypot(po.x - playerXRef.current, po.y - playerYRef.current) >
                po.interactRadius + 14
            ) {
              setPanelObjId(null);
            }
          }

          // Subtle room-level idle hint if player wanders >18s without discovering anything
          if (
            curPhase === 'OBSERVE' &&
            now - lastDiscoveryTimeRef.current > 18000
          ) {
            const undiscovered = objectsRef.current.find(
              (o) => !o.observed && o.room !== lastAreaHintRoomRef.current,
            );
            if (undiscovered) {
              lastDiscoveryTimeRef.current = now;
              lastAreaHintRoomRef.current = undiscovered.room;
              showToast(`I should check the ${undiscovered.room.toLowerCase()} before leaving.`, 2800);
            }
          }

          // Smooth camera following player
          const targetCamX = Math.max(0, Math.min(WORLD_W - VW, playerXRef.current - VW / 2));
          const targetCamY = Math.max(0, Math.min(WORLD_H - VH, playerYRef.current - VH / 2));
          camXRef.current += (targetCamX - camXRef.current) * Math.min(1, dt * 7);
          camYRef.current += (targetCamY - camYRef.current) * Math.min(1, dt * 7);

          // Trip Clock ticks
          setTripClock((prev) => {
            const next = Math.max(0, prev - dt);
            if (next <= 0) {
              setPhase('GAME_OVER_TIME');
            }
            return next;
          });
        }

        // LEAVE_HOME connected exit animation (step out, close door, lock, watch, scooter)
        if (curPhase === 'LEAVE_HOME') {
          cutsceneTimerRef.current += dt;
          if (cutsceneTimerRef.current < 0.7) {
            playerDirRef.current = 'down';
            playerYRef.current += 42 * dt;
            playerMoodRef.current = 'walking';
          } else if (cutsceneTimerRef.current < 1.35) {
            if (doorsRef.current.find((d) => d.id === 'door_main')?.open) {
              topDownAudio.playDoorClose();
              setDoors((prev) =>
                prev.map((d) => (d.id === 'door_main' ? { ...d, open: false } : d)),
              );
            }
            playerMoodRef.current = 'opening';
          } else if (cutsceneTimerRef.current < 1.95) {
            if (!doorsRef.current.find((d) => d.id === 'door_main')?.locked) {
              topDownAudio.playDoorLock();
              setDoors((prev) =>
                prev.map((d) => (d.id === 'door_main' ? { ...d, locked: true } : d)),
              );
              setObjects((prev) =>
                prev.map((o) => (o.id === 'door_main' ? { ...o, state: 'SAFE' } : o)),
              );
            }
            playerMoodRef.current = 'thinking';
          } else {
            scooterXRef.current = 215;
            scooterFacingRef.current = 1;
            isUTurningRef.current = false;
            playerMoodRef.current = 'thinking';
            if (pendingResumeQRef.current && qIndex + 1 < questionOrder.length) {
              setQIndex((i) => i + 1);
            }
            setPhase('INTERROGATE');
          }
        }

        if (curPhase === 'INTERROGATE' || curPhase === 'DECIDE') {
          roadScrollRef.current += dt * 42;
          setTripClock((prev) => {
            const next = Math.max(0, prev - dt);
            if (next <= 0) setPhase('GAME_OVER_TIME');
            return next;
          });
        }

        if (curPhase === 'U_TURN') {
          cutsceneTimerRef.current += dt;
          if (cutsceneTimerRef.current < 0.55) {
            isUTurningRef.current = true;
            playerMoodRef.current = 'panicking';
          } else {
            isUTurningRef.current = false;
            scooterFacingRef.current = -1;
            scooterXRef.current -= 170 * dt;
            roadScrollRef.current -= 95 * dt;
          }
          if (cutsceneTimerRef.current >= 1.85) {
            // Back inside the entrance hall!
            playerXRef.current = 632;
            playerYRef.current = 432;
            playerDirRef.current = 'up';
            camXRef.current = WORLD_W - VW;
            camYRef.current = WORLD_H - VH;
            setDoors((prev) =>
              prev.map((d) => (d.id === 'door_main' ? { ...d, open: false, locked: false } : d)),
            );
            showToast('Find & fix what you left on, then exit through the front door!', 2800);
            setPhase('RETURN_HOME');
          }
        }

        if (curPhase === 'LEVEL_COMPLETE') {
          scooterFacingRef.current = 1;
          scooterXRef.current = Math.min(VW + 60, scooterXRef.current + 125 * dt);
          roadScrollRef.current += 165 * dt;
          playerMoodRef.current = 'celebrating';
        }
      }

      // Render frame at 2x crisp internal resolution
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, VW * RENDER_SCALE, VH * RENDER_SCALE);
      const hasHazard = objectsRef.current.some((o) => o.state === 'UNSAFE');

      if (
        curPhase === 'INTERROGATE' ||
        curPhase === 'DECIDE' ||
        curPhase === 'U_TURN' ||
        curPhase === 'LEVEL_COMPLETE' ||
        curPhase === 'GAME_OVER_TIME'
      ) {
        drawScooterOutdoor(
          ctx,
          scooterXRef.current,
          scooterFacingRef.current,
          playerMoodRef.current,
          hasHazard,
          roadScrollRef.current,
          isUTurningRef.current,
          elapsed,
        );
      } else {
        drawTopDownHouse(
          ctx,
          camXRef.current,
          camYRef.current,
          objectsRef.current,
          doorsRef.current,
          playerXRef.current,
          playerYRef.current,
          playerDirRef.current,
          playerMoodRef.current,
          elapsed,
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [qIndex, questionOrder.length, showToast]);

  // QA verification hook for automated checks
  useEffect(() => {
    const win = window as unknown as {
      __topdown?: {
        getState: () => Record<string, unknown>;
        start: () => void;
        interact: () => void;
        leave: () => void;
        runSelfTests: () => { ok: boolean; tests: { name: string; pass: boolean }[] };
      };
    };
    win.__topdown = {
      getState: () => ({
        phase,
        player: {
          x: Math.round(playerXRef.current),
          y: Math.round(playerYRef.current),
          dir: playerDirRef.current,
        },
        doors: doors.map((d) => ({
          id: d.id,
          open: d.open,
          openProgress: Number(d.openProgress.toFixed(2)),
          locked: Boolean(d.locked),
        })),
        objects: objects.map((o) => ({ id: o.id, state: o.state, observed: o.observed })),
        tripClock: Math.ceil(tripClock),
        score,
        uturns,
        hazardsFixed,
      }),
      start: () => resetAndStart(),
      interact: () => handleInteract(),
      leave: () => startLeaveSequence(),
      runSelfTests: () => {
        const tests = [
          { name: 'six_objects_loaded', pass: objects.length === 6 },
          { name: 'four_physical_doors', pass: doors.length === 4 },
          { name: 'has_main_entrance_door', pass: doors.some((d) => d.isMainExit) },
          { name: 'house_walls_populated', pass: HOUSE_WALLS.length >= 15 },
        ];
        return { ok: tests.every((t) => t.pass), tests };
      },
    };
  }, [phase, doors, objects, tripClock, score, uturns, hazardsFixed, resetAndStart, handleInteract, startLeaveSequence]);

  return (
    <div className="relative h-screen w-screen bg-[#2b1a10] flex items-center justify-center overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        width={VW * RENDER_SCALE}
        height={VH * RENDER_SCALE}
        className="pixel-canvas w-full h-full object-contain max-w-full max-h-full bg-[#26170e]"
      />

      {/* Minimal Cozy Top HUD (zero checklist, zero clutter!) */}
      {phase !== 'MENU' && (
        <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="pixel-card px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="font-pixel text-[9px] text-[#b84c35]">LVL 01</span>
              <span className="text-[#9a7b5c]">|</span>
              <span className="font-pixel text-[9px] text-[#3d2618]">
                {phase.replace('_', ' ')}
              </span>
            </div>

            <div
              className={`pixel-card px-3 py-1.5 rounded-lg ${
                tripClock <= 25 ? 'bg-[#fecaca] text-[#991b1b]' : 'bg-[#fff4dc] text-[#3d2618]'
              }`}
            >
              <span className="font-pixel text-[9px]">TRIP: {Math.ceil(tripClock)}s</span>
            </div>

            {phase === 'INTERROGATE' && (
              <div className="pixel-card px-3 py-1.5 rounded-lg bg-[#e0f2fe]">
                <span className="font-pixel text-[9px] text-[#1e40af]">
                  Q {qIndex + 1}/{questionOrder.length}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="hidden sm:flex items-center gap-1.5 pixel-card px-2 py-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label="Toggle mute"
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
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0 && muted) setMuted(false);
                }}
                className="w-16 accent-[#e05a47]"
                aria-label="Volume"
              />
            </div>

            {(phase === 'OBSERVE' || phase === 'RETURN_HOME') && (
              <button
                type="button"
                onClick={() => setJournalOpen((v) => !v)}
                className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#fde68a] hover:bg-[#fcd34d] text-[#3d2618] flex items-center gap-1.5 font-pixel text-[9px]"
                aria-label="Discovery Journal"
                title="Discovery Journal (J)"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{objects.filter((o) => o.observed).length}</span>
              </button>
            )}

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

      {/* Brief cinematic intro */}
      {introCard && (
        <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none">
          <div className="pixel-card px-7 py-4 rounded-xl text-center animate-bubble">
            <p className="font-pixel text-[10px] text-[#b84c35]">LEVEL 01 · LEAVING HOME</p>
            <h2 className="font-retro text-3xl text-[#3d2618] mt-1">
              &ldquo;Another trip! Let&apos;s get everything ready.&rdquo;
            </h2>
          </div>
        </div>
      )}

      {/* Transient interaction toast */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="pixel-card px-5 py-2 rounded-lg bg-[#3d2618] text-[#ffe07a] border-[#ffe07a] font-retro text-2xl animate-bubble whitespace-nowrap">
            {toast}
          </div>
        </div>
      )}

      {/* Contextual Object Identification Panel (when E pressed near an object) */}
      {(phase === 'OBSERVE' || phase === 'RETURN_HOME') && panelObjId && (() => {
        const pObj = objects.find((o) => o.id === panelObjId);
        if (!pObj) return null;
        const isUnsafe = pObj.state === 'UNSAFE';
        return (
          <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-sm animate-bubble">
            <div className="pixel-card rounded-2xl p-4 text-center">
              <p className="font-pixel text-[9px] text-[#b84c35]">
                {pObj.room.toUpperCase()}
              </p>
              <h3 className="font-pixel text-xs text-[#3d2618] mt-1">
                {pObj.name}
              </h3>
              <p
                className={`font-retro text-2xl mt-1.5 ${
                  isUnsafe ? 'text-[#c0392b] font-bold' : 'text-[#2e7d32] font-bold'
                }`}
              >
                Current condition: {isUnsafe ? pObj.unsafeLabel : pObj.safeLabel}
              </p>
              <p className="font-retro text-lg text-[#6e4b30]">
                {isUnsafe ? pObj.unsafeDesc : pObj.safeDesc}
              </p>
              <div className="mt-3 flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => executePanelAction(pObj.id)}
                  className={`pixel-btn px-5 py-2 rounded-xl font-pixel text-[9px] ${
                    isUnsafe
                      ? 'bg-[#f5b841] text-[#2b1a10]'
                      : 'bg-[#a7f3d0] text-[#064e3b]'
                  }`}
                >
                  [E] {isUnsafe ? pObj.fixVerb : 'Got it'}
                </button>
                <button
                  type="button"
                  onClick={() => setPanelObjId(null)}
                  className="pixel-btn px-3 py-2 rounded-xl bg-[#fff4dc] text-[#3d2618] font-pixel text-[9px]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Discovery Journal Modal (ONLY discovered objects — never spoilers!) */}
      {journalOpen && (phase === 'OBSERVE' || phase === 'RETURN_HOME') && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#2b1a10]/60">
          <div className="pixel-card max-w-md w-full rounded-2xl p-5 animate-bubble">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#b84c35]" />
                <h2 className="font-pixel text-[11px] text-[#3d2618]">
                  Discovery Journal
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setJournalOpen(false)}
                className="p-1 text-[#3d2618] hover:text-[#b84c35]"
                aria-label="Close journal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {objects.filter((o) => o.observed).length === 0 ? (
              <p className="font-retro text-xl text-[#6e4b30] py-4 text-center">
                No notes yet! Explore the rooms and press E to inspect objects.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {objects
                  .filter((o) => o.observed)
                  .map((o) => (
                    <div
                      key={o.id}
                      className="rounded-xl bg-[#f2e2c2] border-2 border-[#3d2618] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-[9px] text-[#3d2618]">
                          {o.name}
                        </span>
                        <span
                          className={`font-pixel text-[8px] px-1.5 py-0.5 rounded ${
                            o.state === 'UNSAFE'
                              ? 'bg-[#fecaca] text-[#7f1d1d]'
                              : 'bg-[#a7f3d0] text-[#064e3b]'
                          }`}
                        >
                          {o.state === 'UNSAFE' ? o.unsafeLabel : o.safeLabel}
                        </span>
                      </div>
                      <p className="font-retro text-lg text-[#5c3d24] mt-1">
                        {o.room} · {o.state === 'UNSAFE' ? o.unsafeDesc : o.safeDesc}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Outdoor scooter thought bubble during INTERROGATE */}
      {phase === 'INTERROGATE' && currentQObj && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-md animate-bubble">
          <div className="pixel-card rounded-2xl p-5 text-center relative">
            <p className="font-pixel text-[9px] text-[#b84c35] mb-2">
              {currentQObj.room.toUpperCase()} · {currentQObj.name.toUpperCase()}
            </p>
            <h2 className="font-retro text-3xl text-[#2b1a10] leading-tight">
              &ldquo;{currentQObj.question}&rdquo;
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleAnswer('SAFE')}
                className="pixel-btn py-3 rounded-xl bg-[#a7f3d0] hover:bg-[#6ee7b7] text-[#064e3b] font-pixel text-[10px]"
              >
                [1] SAFE
              </button>
              <button
                type="button"
                onClick={() => handleAnswer('UNSAFE')}
                className="pixel-btn py-3 rounded-xl bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] font-pixel text-[10px]"
              >
                [2] UNSAFE
              </button>
            </div>
            <div className="hidden sm:block absolute -bottom-5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#fff4dc] border-[3px] border-[#3d2618]" />
          </div>
        </div>
      )}

      {/* MENU Screen */}
      {phase === 'MENU' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2b1a10]/55 backdrop-blur-[2px]">
          <div className="pixel-card max-w-lg w-full rounded-2xl p-6 sm:p-8 text-center animate-bubble">
            <p className="font-pixel text-[10px] text-[#b84c35]">
              LEVEL 01 · TOP-DOWN EXPLORATION
            </p>
            <h1 className="font-pixel text-2xl sm:text-3xl text-[#3d2618] mt-3">
              Wait, Did I?
            </h1>
            <p className="font-retro text-2xl text-[#6e4b30] mt-2">
              Leaving Home
            </p>
            <p className="font-retro text-xl text-[#4a3423] mt-3 leading-snug">
              Explore all 5 connected rooms, open physical doors, listen for clues, fix any hazards,
              and exit through the front door!
            </p>
            <button
              type="button"
              onClick={resetAndStart}
              className="mt-6 pixel-btn px-8 py-4 rounded-xl bg-[#f5b841] hover:bg-[#ffc959] text-[#2b1a10] font-pixel text-xs"
            >
              ▶ EXPLORE HOUSE
            </button>
            <div className="mt-5 flex flex-wrap justify-center gap-3 font-retro text-lg text-[#6e4b30]">
              <span>WASD / Arrows: Move</span>
              <span>·</span>
              <span>E: Doors & Objects</span>
              <span>·</span>
              <span>P: Pause</span>
            </div>
          </div>
        </div>
      )}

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
                RESTART
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'LEVEL_COMPLETE' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-md animate-bubble">
          <div className="pixel-card rounded-2xl p-6 text-center">
            <p className="font-pixel text-[10px] text-[#2e7d32]">LEVEL 01 COMPLETE</p>
            <h2 className="font-pixel text-lg text-[#3d2618] mt-2 leading-relaxed">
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
            <p className="font-retro text-lg text-[#6e4b30] mt-2">U-turns: {uturns}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={resetAndStart}
                className="pixel-btn px-5 py-2.5 rounded-xl bg-[#fff4dc] text-[#3d2618] font-pixel text-[9px]"
              >
                ↻ REPLAY
              </button>
              {onNextLevel && (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="pixel-btn px-6 py-2.5 rounded-xl bg-[#f5b841] hover:bg-[#ffc959] text-[#2b1a10] font-pixel text-[9px]"
                >
                  LEVEL 02 →
                </button>
              )}
              {onJourneyMap && (
                <button
                  type="button"
                  onClick={onJourneyMap}
                  className="pixel-btn px-4 py-2.5 rounded-xl bg-[#e2e8f0] text-[#3d2618] font-pixel text-[9px]"
                >
                  MAP
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {phase === 'GAME_OVER_TIME' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2b1a10]/65">
          <div className="pixel-card rounded-2xl p-7 text-center max-w-md w-full animate-bubble">
            <p className="font-pixel text-[10px] text-[#c0392b]">TRIP CLOCK EXPIRED</p>
            <h2 className="font-pixel text-base text-[#3d2618] mt-3 leading-relaxed">
              You missed the trip!
            </h2>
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
