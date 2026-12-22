import { Briefcase, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { topDownAudio } from './audio';
import { buildActiveColliders, moveWithCollisions } from './collision';
import { drawHotelSuite, drawVacationMontage } from './drawHotel';
import { drawScooterOutdoor, RENDER_SCALE, VH, VW } from './drawTopDown';
import {
  createHotelBelongings,
  createHotelDoors,
  createHotelHazards,
  HOTEL_WALLS,
  HOTEL_WORLD_H,
  HOTEL_WORLD_W,
  type BelongingItem,
  type HotelHazardObject,
} from './hotelMap';
import type { CharacterMood, Direction, ObjectState, PhysicalDoor } from './types';

type L2Phase =
  | 'VACATION_INTRO'
  | 'OBSERVE'
  | 'INTERROGATE'
  | 'DECIDE'
  | 'U_TURN'
  | 'RETURN_HOME'
  | 'ENDING'
  | 'LEVEL_COMPLETE'
  | 'MISSED_CHECKOUT';

interface InterrogateQ {
  kind: 'HAZARD' | 'BELONGING';
  id: string;
  label: string;
  room: string;
  question: string;
  actualSafe: boolean;
}

const PLAYER_SPEED = 96;
const CHECKOUT_START_MIN = 12 * 60 + 15; // 12:15 PM
const CHECKOUT_DEADLINE_MIN = 13 * 60; // 1:00 PM
const REAL_SEC_PER_GAME_MIN = 3.2; // ~144 real seconds until 1:00 PM

function formatClock(totalMinutes: number): string {
  const clamped = Math.min(CHECKOUT_DEADLINE_MIN, Math.max(0, Math.floor(totalMinutes)));
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const h12 = h24 > 12 ? h24 - 12 : h24;
  return `${h12}:${String(m).padStart(2, '0')} PM`;
}

const MONTAGE_CAPTIONS = [
  'Scenic drive to the holiday destination...',
  'Sightseeing & taking unforgettable photos!',
  'Enjoying delicious local street food at night.',
  'Checking into a cozy hotel room to rest.',
];

interface HotelCheckoutGameProps {
  onLevelComplete: () => void;
  onReturnMenu: () => void;
}

export function HotelCheckoutGame({
  onLevelComplete,
  onReturnMenu,
}: HotelCheckoutGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<L2Phase>('VACATION_INTRO');
  const [montageSlide, setMontageSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const [belongings, setBelongings] = useState<BelongingItem[]>(() => createHotelBelongings());
  const [hazards, setHazards] = useState<HotelHazardObject[]>(() => createHotelHazards());
  const [doors, setDoors] = useState<PhysicalDoor[]>(() => createHotelDoors());

  const [gameMinutes, setGameMinutes] = useState(CHECKOUT_START_MIN);
  const [questions, setQuestions] = useState<InterrogateQ[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [uturns, setUturns] = useState(0);

  const [suitcaseOpen, setSuitcaseOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(65);
  const [carryingSuitcase, setCarryingSuitcase] = useState(false);

  const phaseRef = useRef<L2Phase>('VACATION_INTRO');
  const pausedRef = useRef(false);
  const belongingsRef = useRef(belongings);
  const hazardsRef = useRef(hazards);
  const doorsRef = useRef(doors);
  const playerXRef = useRef(196);
  const playerYRef = useRef(176);
  const playerDirRef = useRef<Direction>('down');
  const playerMoodRef = useRef<CharacterMood>('idle');
  const camXRef = useRef(0);
  const camYRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const lastStepRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const scooterXRef = useRef(210);
  const scooterFacingRef = useRef<1 | -1>(1);
  const roadScrollRef = useRef(0);
  const isUTurningRef = useRef(false);
  const cutsceneTimerRef = useRef(0);
  const carryingRef = useRef(false);
  const pendingResumeQRef = useRef(false);

  phaseRef.current = phase;
  pausedRef.current = paused;
  belongingsRef.current = belongings;
  hazardsRef.current = hazards;
  doorsRef.current = doors;
  carryingRef.current = carryingSuitcase;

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

  // Vacation montage auto-advance (4 cozy slides)
  useEffect(() => {
    if (phase !== 'VACATION_INTRO') return;
    const t = window.setInterval(() => {
      setMontageSlide((s) => {
        if (s + 1 >= 4) {
          setPhase('OBSERVE');
          showToast('What an amazing trip! Pack up & check out before 1:00 PM.', 3200);
          return s;
        }
        return s + 1;
      });
    }, 2400);
    return () => window.clearInterval(t);
  }, [phase, showToast]);

  useEffect(() => {
    const scooterOn =
      phase === 'INTERROGATE' || phase === 'DECIDE' || phase === 'U_TURN' || phase === 'ENDING' || phase === 'LEVEL_COMPLETE';
    if (scooterOn && !paused && !muted) topDownAudio.startScooter();
    else topDownAudio.stopScooter();
    return () => topDownAudio.stopScooter();
  }, [phase, paused, muted]);

  const restartLevel = useCallback(() => {
    topDownAudio.unlock();
    const nb = createHotelBelongings();
    const nh = createHotelHazards();
    const nd = createHotelDoors();
    setBelongings(nb);
    setHazards(nh);
    setDoors(nd);
    belongingsRef.current = nb;
    hazardsRef.current = nh;
    doorsRef.current = nd;
    setGameMinutes(CHECKOUT_START_MIN);
    setQuestions([]);
    setQIndex(0);
    setScore(0);
    setUturns(0);
    setSuitcaseOpen(false);
    setCarryingSuitcase(false);
    setPaused(false);
    setMontageSlide(0);
    playerXRef.current = 196;
    playerYRef.current = 176;
    playerDirRef.current = 'down';
    playerMoodRef.current = 'idle';
    scooterXRef.current = 210;
    scooterFacingRef.current = 1;
    roadScrollRef.current = 0;
    isUTurningRef.current = false;
    pendingResumeQRef.current = false;
    setPhase('OBSERVE');
    showToast('Hotel checkout is at 1:00 PM. Pack your belongings & check the room!', 2800);
  }, [showToast]);

  const buildInterrogationQueue = useCallback((): InterrogateQ[] => {
    const hs: InterrogateQ[] = hazardsRef.current.map((h) => ({
      kind: 'HAZARD',
      id: h.id,
      label: h.name,
      room: h.room,
      question: h.question,
      actualSafe: h.state === 'SAFE',
    }));
    const bs: InterrogateQ[] = belongingsRef.current
      .slice(0, 3)
      .map((b) => ({
        kind: 'BELONGING',
        id: b.id,
        label: b.name,
        room: b.room,
        question: `Did you pack your ${b.name.toLowerCase()}?`,
        actualSafe: b.collected,
      }));
    return [...bs, ...hs].sort(() => Math.random() - 0.5);
  }, []);

  const checkReceptionCheckout = useCallback(() => {
    const missing = belongingsRef.current.filter((b) => !b.collected);
    if (missing.length > 0) {
      topDownAudio.playWrong();
      showToast(`Missing ${missing.length} item(s) — check your suitcase [B]!`, 2500);
      return;
    }
    topDownAudio.playDoorLock();
    setSuitcaseOpen(false);
    setQuestions(buildInterrogationQueue());
    setQIndex(0);
    scooterXRef.current = 215;
    scooterFacingRef.current = 1;
    playerMoodRef.current = 'thinking';
    setPhase('INTERROGATE');
  }, [buildInterrogationQueue, showToast]);

  const handleInteract = useCallback(() => {
    const cur = phaseRef.current;
    if ((cur !== 'OBSERVE' && cur !== 'RETURN_HOME') || pausedRef.current) return;
    topDownAudio.unlock();

    const px = playerXRef.current;
    const py = playerYRef.current;

    // 1. Check Reception desk in corridor
    if (Math.hypot(650 - px, 415 - py) <= 58) {
      checkReceptionCheckout();
      return;
    }

    // 2. Check hinged physical doors
    for (const d of doorsRef.current) {
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      if (Math.hypot(cx - px, cy - py) <= 44) {
        if (d.isMainExit) {
          const allPacked = belongingsRef.current.every((b) => b.collected);
          if (!d.open && !allPacked) {
            showToast('Pack all 7 belongings in your suitcase before leaving!', 2200);
            topDownAudio.playWrong();
            return;
          }
          if (!d.open) {
            setCarryingSuitcase(true);
            topDownAudio.playDoorOpen();
            setDoors((prev) =>
              prev.map((x) => (x.id === d.id ? { ...x, open: true } : x)),
            );
            showToast('Walk down the corridor to Reception to check out!', 2400);
          } else {
            topDownAudio.playDoorClose();
            setDoors((prev) =>
              prev.map((x) => (x.id === d.id ? { ...x, open: false } : x)),
            );
          }
          return;
        }
        const willOpen = !d.open;
        if (willOpen) topDownAudio.playDoorOpen();
        else topDownAudio.playDoorClose();
        setDoors((prev) => prev.map((x) => (x.id === d.id ? { ...x, open: willOpen } : x)));
        return;
      }
    }

    // 3. Collect nearby belonging
    for (const b of belongingsRef.current) {
      if (!b.collected && Math.hypot(b.x - px, b.y - py) <= 36) {
        topDownAudio.playCorrect();
        setScore((s) => s + 100);
        setBelongings((prev) =>
          prev.map((x) => (x.id === b.id ? { ...x, collected: true } : x)),
        );
        showToast(`${b.name} packed!`, 1600);
        return;
      }
    }

    // 4. Inspect / toggle nearby room safety hazard
    for (const h of hazardsRef.current) {
      if (Math.hypot(h.x - px, h.y - py) <= h.interactRadius) {
        topDownAudio.playSwitch();
        if (h.state === 'UNSAFE') {
          setScore((s) => s + 120);
          setGameMinutes((m) => m + 2);
          setHazards((prev) =>
            prev.map((x) =>
              x.id === h.id ? { ...x, state: 'SAFE', observed: true } : x,
            ),
          );
          showToast(`${h.name}: ${h.safeLabel}!`, 1800);
        } else {
          setHazards((prev) =>
            prev.map((x) => (x.id === h.id ? { ...x, observed: true } : x)),
          );
          showToast(`${h.name}: already ${h.safeLabel}.`, 1600);
        }
        return;
      }
    }
  }, [checkReceptionCheckout, showToast]);

  const finishOutcome = useCallback(() => {
    const missing = belongingsRef.current.some((b) => !b.collected);
    const unsafe = hazardsRef.current.find((h) => h.state === 'UNSAFE');
    if (!missing && !unsafe) {
      topDownAudio.playVictory();
      playerMoodRef.current = 'celebrating';
      onLevelComplete();
      setPhase('ENDING');
      window.setTimeout(() => setPhase('LEVEL_COMPLETE'), 1800);
    } else {
      topDownAudio.playUTurn();
      playerMoodRef.current = 'panicking';
      setUturns((u) => u + 1);
      setGameMinutes((m) => m + 5);
      pendingResumeQRef.current = false;
      isUTurningRef.current = true;
      cutsceneTimerRef.current = 0;
      showToast(
        unsafe
          ? `Wait! ${unsafe.name} is still ${unsafe.unsafeLabel}! Returning to hotel!`
          : 'You left a belonging behind! Returning to hotel!',
        2800,
      );
      setPhase('U_TURN');
    }
  }, [onLevelComplete, showToast]);

  const handleAnswer = useCallback(
    (choice: ObjectState) => {
      if (phaseRef.current !== 'INTERROGATE') return;
      const q = questions[qIndex];
      if (!q) return;
      const choseSafe = choice === 'SAFE';
      const correct = choseSafe === q.actualSafe;

      if (correct && q.actualSafe) {
        topDownAudio.playCorrect();
        setScore((s) => s + 150);
        playerMoodRef.current = 'relieved';
        showToast(`Correct! ${q.label} is all set. +150`, 1500);
      } else {
        topDownAudio.playWrong();
        topDownAudio.playUTurn();
        playerMoodRef.current = 'panicking';
        setUturns((u) => u + 1);
        setGameMinutes((m) => m + 4);
        pendingResumeQRef.current = qIndex + 1 < questions.length;
        isUTurningRef.current = true;
        cutsceneTimerRef.current = 0;
        showToast(
          q.actualSafe
            ? `Oops! ${q.label} was actually fine. Heading back to check!`
            : `Oh no! ${q.label} needs attention! Turning back!`,
          2600,
        );
        setPhase('U_TURN');
        return;
      }

      if (qIndex + 1 < questions.length) {
        setQIndex((i) => i + 1);
      } else {
        setPhase('DECIDE');
        window.setTimeout(finishOutcome, 550);
      }
    },
    [questions, qIndex, showToast, finishOutcome],
  );

  // Keyboard bindings
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (k === 'm') setMuted((m) => !m);
      if (k === 'b' && (phaseRef.current === 'OBSERVE' || phaseRef.current === 'RETURN_HOME')) {
        setSuitcaseOpen((v) => !v);
      }
      if (k === 'p' || k === 'escape') {
        if (suitcaseOpen) setSuitcaseOpen(false);
        else setPaused((v) => !v);
      }
      if (k === 'e' && (phaseRef.current === 'OBSERVE' || phaseRef.current === 'RETURN_HOME')) {
        e.preventDefault();
        handleInteract();
      }
      if (phaseRef.current === 'INTERROGATE') {
        if (k === '1') handleAnswer('SAFE');
        if (k === '2') handleAnswer('UNSAFE');
      }
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [handleInteract, handleAnswer, suitcaseOpen]);

  // 60 FPS game loop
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
      const cur = phaseRef.current;

      if (!pausedRef.current) {
        // Animate doors
        let changed = false;
        const nextDoors = doorsRef.current.map((d) => {
          const target = d.open ? 1 : 0;
          if (Math.abs(d.openProgress - target) > 0.01) {
            changed = true;
            const prog =
              d.openProgress < target
                ? Math.min(target, d.openProgress + dt * 4.2)
                : Math.max(target, d.openProgress - dt * 4.2);
            return { ...d, openProgress: prog };
          }
          return d;
        });
        if (changed) {
          doorsRef.current = nextDoors;
          setDoors(nextDoors);
        }

        if (cur === 'OBSERVE' || cur === 'RETURN_HOME') {
          let vx = 0;
          let vy = 0;
          if (keysRef.current.has('arrowleft') || keysRef.current.has('a')) vx -= 1;
          if (keysRef.current.has('arrowright') || keysRef.current.has('d')) vx += 1;
          if (keysRef.current.has('arrowup') || keysRef.current.has('w')) vy -= 1;
          if (keysRef.current.has('arrowdown') || keysRef.current.has('s')) vy += 1;

          if (vx !== 0 || vy !== 0) {
            const mag = Math.hypot(vx, vy);
            const dx = (vx / mag) * PLAYER_SPEED * dt;
            const dy = (vy / mag) * PLAYER_SPEED * dt;
            playerDirRef.current =
              Math.abs(vx) >= Math.abs(vy)
                ? vx > 0
                  ? 'right'
                  : 'left'
                : vy > 0
                  ? 'down'
                  : 'up';

            const cols = buildActiveColliders(HOTEL_WALLS, doorsRef.current);
            const moved = moveWithCollisions(
              playerXRef.current,
              playerYRef.current,
              dx,
              dy,
              6,
              5,
              cols,
              HOTEL_WORLD_W,
              HOTEL_WORLD_H,
            );
            playerXRef.current = moved.x;
            playerYRef.current = moved.y;
            playerMoodRef.current = cur === 'RETURN_HOME' ? 'sweating' : 'walking';

            if (now - lastStepRef.current > 240) {
              lastStepRef.current = now;
              topDownAudio.playFootstep(playerXRef.current > 432);
            }
          } else {
            playerMoodRef.current = cur === 'RETURN_HOME' ? 'worried' : 'idle';
          }

          camXRef.current +=
            (Math.max(0, Math.min(HOTEL_WORLD_W - VW, playerXRef.current - VW / 2)) -
              camXRef.current) *
            Math.min(1, dt * 7);
          camYRef.current +=
            (Math.max(0, Math.min(HOTEL_WORLD_H - VH, playerYRef.current - VH / 2)) -
              camYRef.current) *
            Math.min(1, dt * 7);

          setGameMinutes((m) => {
            const next = m + dt / REAL_SEC_PER_GAME_MIN;
            if (next >= CHECKOUT_DEADLINE_MIN) {
              topDownAudio.playWrong();
              setPhase('MISSED_CHECKOUT');
            }
            return next;
          });
        }

        if (cur === 'INTERROGATE' || cur === 'DECIDE') {
          roadScrollRef.current += dt * 42;
        }

        if (cur === 'U_TURN') {
          cutsceneTimerRef.current += dt;
          if (cutsceneTimerRef.current < 0.55) {
            isUTurningRef.current = true;
          } else {
            isUTurningRef.current = false;
            scooterFacingRef.current = -1;
            scooterXRef.current -= 170 * dt;
            roadScrollRef.current -= 95 * dt;
          }
          if (cutsceneTimerRef.current >= 1.85) {
            playerXRef.current = 288;
            playerYRef.current = 310;
            playerDirRef.current = 'up';
            setPhase('RETURN_HOME');
          }
        }

        if (cur === 'ENDING' || cur === 'LEVEL_COMPLETE') {
          scooterFacingRef.current = 1;
          scooterXRef.current = Math.min(VW + 60, scooterXRef.current + 125 * dt);
          roadScrollRef.current += 165 * dt;
        }
      }

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, VW * RENDER_SCALE, VH * RENDER_SCALE);

      if (cur === 'VACATION_INTRO') {
        drawVacationMontage(ctx, montageSlide, elapsed);
      } else if (
        cur === 'INTERROGATE' ||
        cur === 'DECIDE' ||
        cur === 'U_TURN' ||
        cur === 'ENDING' ||
        cur === 'LEVEL_COMPLETE' ||
        cur === 'MISSED_CHECKOUT'
      ) {
        drawScooterOutdoor(
          ctx,
          scooterXRef.current,
          scooterFacingRef.current,
          playerMoodRef.current,
          hazardsRef.current.some((h) => h.state === 'UNSAFE'),
          roadScrollRef.current,
          isUTurningRef.current,
          elapsed,
        );
      } else {
        drawHotelSuite(
          ctx,
          camXRef.current,
          camYRef.current,
          belongingsRef.current,
          hazardsRef.current,
          doorsRef.current,
          playerXRef.current,
          playerYRef.current,
          playerDirRef.current,
          playerMoodRef.current,
          carryingRef.current,
          elapsed,
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [montageSlide]);

  const packedCount = belongings.filter((b) => b.collected).length;
  const activeQ = questions[qIndex] ?? null;

  return (
    <div className="relative h-screen w-screen bg-[#26170e] flex items-center justify-center overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        width={VW * RENDER_SCALE}
        height={VH * RENDER_SCALE}
        className="pixel-canvas w-full h-full object-contain max-w-full max-h-full bg-[#26170e]"
      />

      {/* Vacation Montage Caption */}
      {phase === 'VACATION_INTRO' && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-3 w-[90%] max-w-lg">
          <div className="pixel-card rounded-2xl px-6 py-4 text-center animate-bubble">
            <p className="font-pixel text-[9px] text-[#b84c35] mb-1">
              VACATION MEMORIES · {montageSlide + 1}/4
            </p>
            <p className="font-retro text-2xl sm:text-3xl text-[#3d2618]">
              {MONTAGE_CAPTIONS[montageSlide]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPhase('OBSERVE')}
            className="pixel-btn px-4 py-1.5 rounded-lg bg-[#f5b841] text-[#2b1a10] font-pixel text-[9px]"
          >
            SKIP INTRO →
          </button>
        </div>
      )}

      {/* Top HUD */}
      {phase !== 'VACATION_INTRO' && (
        <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="pixel-card px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="font-pixel text-[9px] text-[#2a6f7f]">LVL 02</span>
              <span className="text-[#9a7b5c]">|</span>
              <span className="font-pixel text-[9px] text-[#3d2618]">
                {phase.replace('_', ' ')}
              </span>
            </div>

            <div
              className={`pixel-card px-3 py-1.5 rounded-lg ${
                gameMinutes >= 12 * 60 + 50 ? 'bg-[#fecaca] text-[#991b1b]' : 'bg-[#fff4dc] text-[#3d2618]'
              }`}
            >
              <span className="font-pixel text-[9px]">
                {formatClock(gameMinutes)} / 1:00 PM
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            {(phase === 'OBSERVE' || phase === 'RETURN_HOME') && (
              <button
                type="button"
                onClick={() => setSuitcaseOpen((v) => !v)}
                className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#fde68a] hover:bg-[#fcd34d] text-[#3d2618] flex items-center gap-1.5 font-pixel text-[9px]"
                title="Suitcase Inventory (B)"
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>
                  {packedCount}/{belongings.length}
                </span>
              </button>
            )}

            <div className="hidden sm:flex items-center gap-1.5 pixel-card px-2 py-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label="Toggle mute"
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
              onClick={restartLevel}
              className="pixel-btn p-1.5 rounded-lg bg-[#fff4dc] text-[#3d2618]"
              aria-label="Restart"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Suitcase Inventory Modal */}
      {suitcaseOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#2b1a10]/65">
          <div className="pixel-card max-w-md w-full rounded-2xl p-5 animate-bubble">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-pixel text-[11px] text-[#3d2618]">
                Suitcase Inventory ({packedCount}/{belongings.length})
              </h2>
              <button type="button" onClick={() => setSuitcaseOpen(false)}>
                <X className="w-4 h-4 text-[#3d2618]" />
              </button>
            </div>
            <div className="space-y-1.5">
              {belongings.map((b) => (
                <div
                  key={b.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border-2 border-[#3d2618] ${
                    b.collected ? 'bg-[#a7f3d0]' : 'bg-[#f2e2c2]'
                  }`}
                >
                  <span className="font-retro text-xl text-[#3d2618]">{b.name}</span>
                  <span className="font-pixel text-[8px] text-[#3d2618]">
                    {b.collected ? 'PACKED' : 'MISSING'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Transient Toast */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="pixel-card px-5 py-2 rounded-lg bg-[#3d2618] text-[#ffe07a] border-[#ffe07a] font-retro text-2xl animate-bubble whitespace-nowrap">
            {toast}
          </div>
        </div>
      )}

      {/* INTERROGATE Thought Bubble */}
      {phase === 'INTERROGATE' && activeQ && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-md animate-bubble">
          <div className="pixel-card rounded-2xl p-5 text-center">
            <p className="font-pixel text-[9px] text-[#2a6f7f] mb-2">
              {activeQ.room.toUpperCase()} · {activeQ.label.toUpperCase()} ({qIndex + 1}/{questions.length})
            </p>
            <h2 className="font-retro text-3xl text-[#2b1a10] leading-tight">
              &ldquo;{activeQ.question}&rdquo;
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleAnswer('SAFE')}
                className="pixel-btn py-3 rounded-xl bg-[#a7f3d0] text-[#064e3b] font-pixel text-[10px]"
              >
                [1] YES
              </button>
              <button
                type="button"
                onClick={() => handleAnswer('UNSAFE')}
                className="pixel-btn py-3 rounded-xl bg-[#fecaca] text-[#7f1d1d] font-pixel text-[10px]"
              >
                [2] NO
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause */}
      {paused && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#2b1a10]/65">
          <div className="pixel-card rounded-2xl p-7 text-center animate-bubble">
            <h2 className="font-pixel text-lg text-[#3d2618]">PAUSED</h2>
            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="pixel-btn px-6 py-2.5 rounded-xl bg-[#f5b841] font-pixel text-[10px]"
              >
                RESUME
              </button>
              <button
                type="button"
                onClick={restartLevel}
                className="pixel-btn px-6 py-2.5 rounded-xl bg-[#fff4dc] font-pixel text-[10px]"
              >
                RESTART
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                className="pixel-btn px-6 py-2.5 rounded-xl bg-[#e2e8f0] font-pixel text-[10px]"
              >
                JOURNEY MAP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Complete */}
      {phase === 'LEVEL_COMPLETE' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-md animate-bubble">
          <div className="pixel-card rounded-2xl p-6 text-center">
            <p className="font-pixel text-[10px] text-[#2e7d32]">LEVEL 02 COMPLETE · LEVEL 3 UNLOCKED!</p>
            <h2 className="font-pixel text-base text-[#3d2618] mt-2 leading-relaxed">
              Every great trip deserves a safe return!
            </h2>
            <p className="font-retro text-2xl text-[#6e4b30] mt-2">
              Checkout complete at {formatClock(gameMinutes)} · Score: {score} · U-turns: {uturns}
            </p>
            <div className="mt-4 flex gap-3 justify-center">
              <button
                type="button"
                onClick={restartLevel}
                className="pixel-btn px-5 py-2.5 rounded-xl bg-[#fff4dc] font-pixel text-[9px]"
              >
                REPLAY
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                className="pixel-btn px-5 py-2.5 rounded-xl bg-[#f5b841] font-pixel text-[9px]"
              >
                JOURNEY MAP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Missed Checkout */}
      {phase === 'MISSED_CHECKOUT' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2b1a10]/65">
          <div className="pixel-card rounded-2xl p-7 text-center max-w-md w-full animate-bubble">
            <p className="font-pixel text-[10px] text-[#c0392b]">1:00 PM · RECEPTION CALLING!</p>
            <h2 className="font-pixel text-base text-[#3d2618] mt-3 leading-relaxed">
              Ring Ring! Time for checkout!
            </h2>
            <p className="font-retro text-2xl text-[#6e4b30] mt-2">
              You missed the 1:00 PM deadline. Pack quickly and check the suite before leaving!
            </p>
            <button
              type="button"
              onClick={restartLevel}
              className="mt-5 pixel-btn px-7 py-3 rounded-xl bg-[#f5b841] font-pixel text-[10px]"
            >
              ↻ TRY AGAIN
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
