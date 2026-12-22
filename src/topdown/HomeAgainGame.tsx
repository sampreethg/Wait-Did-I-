import { Briefcase, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { topDownAudio } from './audio';
import { buildActiveColliders, moveWithCollisions } from './collision';
import { drawTopDownHouse, RENDER_SCALE, VH, VW } from './drawTopDown';
import {
  createHouseholdObjects,
  createInitialDoors,
  HOUSE_WALLS,
  WORLD_H,
  WORLD_W,
} from './houseMap';
import { loadStoryState } from './storyState';
import type {
  CharacterMood,
  Direction,
  HouseholdObject,
  PhysicalDoor,
} from './types';

type L5Phase = 'INTRO' | 'OBSERVE' | 'INTERROGATE' | 'LEVEL_COMPLETE';

interface UnpackItem {
  id: string;
  name: string;
  targetRoom: string;
  unpacked: boolean;
}

interface L5Question {
  id: string;
  question: string;
  options: [string, string];
  correctIdx: number;
  hint: string;
}

const PLAYER_SPEED = 94;

interface HomeAgainGameProps {
  onLevelComplete: () => void;
  onReturnMenu: () => void;
}

function loadPersistedHouseObjects(): HouseholdObject[] {
  const saved = loadStoryState().homeStates;
  const base = createHouseholdObjects();
  return base.map((o) => ({
    ...o,
    // Restore exact departure state saved at end of Level 1!
    // (If no Level 1 save exists yet, fall back to SAFE since Level 1 secures the home.)
    state: saved?.[o.id] ?? 'SAFE',
    observed: true,
  }));
}

export function HomeAgainGame({
  onLevelComplete,
  onReturnMenu,
}: HomeAgainGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<L5Phase>('INTRO');
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(65);
  const [toast, setToast] = useState<string | null>(null);
  const [bagOpen, setBagOpen] = useState(false);

  const [objects, setObjects] = useState<HouseholdObject[]>(loadPersistedHouseObjects);
  const [doors, setDoors] = useState<PhysicalDoor[]>(() => createInitialDoors());
  const [suitcaseClosed, setSuitcaseClosed] = useState(false);
  const [scootyReminderShown, setScootyReminderShown] = useState(false);

  const [unpackItems, setUnpackItems] = useState<UnpackItem[]>([
    { id: 'clothes', name: 'Clothes', targetRoom: 'Bedroom Wardrobe', unpacked: false },
    { id: 'phone', name: 'Mobile Phone', targetRoom: 'Living Table', unpacked: false },
    { id: 'wallet', name: 'Wallet', targetRoom: 'Bedroom Desk', unpacked: false },
    { id: 'camera', name: 'Camera', targetRoom: 'Bookshelf', unpacked: false },
    { id: 'docs', name: 'Travel Documents', targetRoom: 'Bedroom Desk', unpacked: false },
    { id: 'charger', name: 'Charger & Accessories', targetRoom: 'Bedroom Desk', unpacked: false },
  ]);

  const [questions, setQuestions] = useState<L5Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);

  const phaseRef = useRef<L5Phase>('INTRO');
  const pausedRef = useRef(false);
  const objectsRef = useRef(objects);
  const doorsRef = useRef(doors);
  const playerXRef = useRef(626);
  const playerYRef = useRef(416);
  const playerDirRef = useRef<Direction>('up');
  const playerMoodRef = useRef<CharacterMood>('idle');
  const camXRef = useRef(Math.max(0, WORLD_W - VW));
  const camYRef = useRef(Math.max(0, WORLD_H - VH));
  const keysRef = useRef<Set<string>>(new Set());
  const lastStepRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  phaseRef.current = phase;
  pausedRef.current = paused;
  objectsRef.current = objects;
  doorsRef.current = doors;

  const showToast = useCallback((msg: string, ms = 2500) => {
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

  // Intro → OBSERVE + Scooty continuity reminder
  useEffect(() => {
    if (phase === 'INTRO') {
      const t = window.setTimeout(() => {
        setPhase('OBSERVE');
        showToast('Now I just need to unpack and get everything back in place.', 3000);
      }, 2800);
      return () => window.clearTimeout(t);
    }
    if (phase === 'OBSERVE' && !scootyReminderShown) {
      const t = window.setTimeout(() => {
        setScootyReminderShown(true);
        const atShop = loadStoryState().scootyAtWorkshop;
        showToast(
          atShop
            ? "Oh! I almost forgot. My scooty is still at the repair shop. I'll have to collect it later."
            : "Good to be home! I'll check on my scooty soon.",
          3800,
        );
      }, 9000);
      return () => window.clearTimeout(t);
    }
  }, [phase, scootyReminderShown, showToast]);

  const restartLevel = useCallback(() => {
    topDownAudio.unlock();
    const fo = loadPersistedHouseObjects();
    const fd = createInitialDoors();
    setObjects(fo);
    setDoors(fd);
    objectsRef.current = fo;
    doorsRef.current = fd;
    setSuitcaseClosed(false);
    setScootyReminderShown(false);
    setUnpackItems((prev) => prev.map((it) => ({ ...it, unpacked: false })));
    setQuestions([]);
    setQIndex(0);
    setScore(0);
    setBagOpen(false);
    setPaused(false);
    playerXRef.current = 626;
    playerYRef.current = 416;
    playerDirRef.current = 'up';
    playerMoodRef.current = 'idle';
    setPhase('OBSERVE');
    showToast('Unpack your suitcase [B] and check the house!', 2400);
  }, [showToast]);

  const startInterrogation = useCallback(() => {
    const docsUnpacked = unpackItems.find((i) => i.id === 'docs')?.unpacked ?? false;
    const camUnpacked = unpackItems.find((i) => i.id === 'camera')?.unpacked ?? false;
    const walletUnpacked = unpackItems.find((i) => i.id === 'wallet')?.unpacked ?? false;
    const clothesUnpacked = unpackItems.find((i) => i.id === 'clothes')?.unpacked ?? false;

    setQuestions([
      {
        id: 'clothes',
        question: 'Did I unpack my vacation clothes?',
        options: ['Yes, put in the wardrobe', 'Still inside suitcase'],
        correctIdx: clothesUnpacked ? 0 : 1,
        hint: 'Open your Suitcase [B] to unpack your clothes!',
      },
      {
        id: 'wallet',
        question: 'Did I put my wallet back on the bedroom desk?',
        options: ['Yes, organized safely', 'Still unpacked'],
        correctIdx: walletUnpacked ? 0 : 1,
        hint: 'Unpack your wallet from the suitcase [B].',
      },
      {
        id: 'docs',
        question: 'Did I unpack my travel documents?',
        options: ['Yes, put away safely', 'Still inside suitcase'],
        correctIdx: docsUnpacked ? 0 : 1,
        hint: 'Open your Suitcase [B] to unpack your travel documents!',
      },
      {
        id: 'camera',
        question: 'Did I put my camera somewhere safe?',
        options: ['Yes, on the bookshelf', 'No, still unpacked'],
        correctIdx: camUnpacked ? 0 : 1,
        hint: 'Unpack the camera from your suitcase [B].',
      },
      {
        id: 'suitcase',
        question: 'Did I close the suitcase after unpacking?',
        options: ['Yes, zipped shut', 'Left wide open'],
        correctIdx: suitcaseClosed ? 0 : 1,
        hint: 'You can zip the suitcase shut inside [B].',
      },
    ]);
    setQIndex(0);
    setBagOpen(false);
    setPhase('INTERROGATE');
  }, [unpackItems, suitcaseClosed]);

  const handleInteract = useCallback(() => {
    if (phaseRef.current !== 'OBSERVE' || pausedRef.current) return;
    topDownAudio.unlock();
    const px = playerXRef.current;
    const py = playerYRef.current;

    // 1. Check physical hinged doors
    for (const d of doorsRef.current) {
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      if (Math.hypot(cx - px, cy - py) <= 42) {
        if (d.isMainExit) {
          topDownAudio.playDoorLock();
          setObjects((prev) =>
            prev.map((o) =>
              o.id === 'door_main' ? { ...o, state: 'SAFE', observed: true } : o,
            ),
          );
          showToast('Main entrance locked!', 1600);
          return;
        }
        const willOpen = !d.open;
        if (willOpen) topDownAudio.playDoorOpen();
        else topDownAudio.playDoorClose();
        setDoors((prev) => prev.map((x) => (x.id === d.id ? { ...x, open: willOpen } : x)));
        return;
      }
    }

    // 2. Check household objects
    for (const o of objectsRef.current) {
      if (Math.hypot(o.x - px, o.y - py) <= o.interactRadius) {
        topDownAudio.playSwitch();
        if (o.state === 'UNSAFE') {
          setScore((s) => s + 100);
          setObjects((prev) =>
            prev.map((x) =>
              x.id === o.id ? { ...x, state: 'SAFE', observed: true } : x,
            ),
          );
          showToast(`${o.name}: now ${o.safeLabel}!`, 1700);
        } else {
          showToast(`${o.name}: ${o.safeLabel}.`, 1500);
        }
        return;
      }
    }

    // 3. Relax on the living room sofa to finish checking!
    if (Math.hypot(395 - px, 290 - py) <= 52) {
      startInterrogation();
    }
  }, [showToast, startInterrogation]);

  const handleAnswer = useCallback(
    (idx: number) => {
      const q = questions[qIndex];
      if (!q) return;

      // Enforce real gameplay validation: dialogue answers cannot bypass unpacked items or open suitcase!
      if (idx !== q.correctIdx) {
        topDownAudio.playWrong();
        showToast(q.hint, 2800);
        setPhase('OBSERVE');
        setBagOpen(true);
        return;
      }

      topDownAudio.playCorrect();
      setScore((s) => s + 120);

      if (qIndex + 1 < questions.length) {
        setQIndex((i) => i + 1);
        return;
      }

      // Final real-state gate before allowing Level 5 completion
      const missingItems = unpackItems.filter((i) => !i.unpacked);
      if (missingItems.length > 0) {
        topDownAudio.playWrong();
        showToast(
          `Still in suitcase: ${missingItems.map((m) => m.name).join(', ')}. Unpack them first!`,
          3200,
        );
        setPhase('OBSERVE');
        setBagOpen(true);
        return;
      }
      if (!suitcaseClosed) {
        topDownAudio.playWrong();
        showToast('Please close your suitcase before finishing!', 2800);
        setPhase('OBSERVE');
        setBagOpen(true);
        return;
      }

      topDownAudio.playVictory();
      playerXRef.current = 396;
      playerYRef.current = 290;
      playerMoodRef.current = 'celebrating';
      onLevelComplete();
      setPhase('LEVEL_COMPLETE');
    },
    [questions, qIndex, unpackItems, suitcaseClosed, onLevelComplete, showToast],
  );

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (k === 'm') setMuted((m) => !m);
      if (k === 'b' && phaseRef.current === 'OBSERVE') setBagOpen((v) => !v);
      if (k === 'p' || k === 'escape') {
        if (bagOpen) setBagOpen(false);
        else setPaused((p) => !p);
      }
      if (k === 'e' && phaseRef.current === 'OBSERVE') {
        e.preventDefault();
        handleInteract();
      }
      if (phaseRef.current === 'INTERROGATE') {
        if (k === '1') handleAnswer(0);
        if (k === '2') handleAnswer(1);
      }
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [handleInteract, handleAnswer, bagOpen]);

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

        if (cur === 'OBSERVE') {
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
            const cols = buildActiveColliders(HOUSE_WALLS, doorsRef.current);
            const moved = moveWithCollisions(
              playerXRef.current,
              playerYRef.current,
              dx,
              dy,
              6,
              5,
              cols,
              WORLD_W,
              WORLD_H,
            );
            playerXRef.current = moved.x;
            playerYRef.current = moved.y;
            playerMoodRef.current = 'walking';
            if (now - lastStepRef.current > 240) {
              lastStepRef.current = now;
              topDownAudio.playFootstep(false);
            }
          } else {
            playerMoodRef.current = 'idle';
          }
        }

        camXRef.current +=
          (Math.max(0, Math.min(WORLD_W - VW, playerXRef.current - VW / 2)) -
            camXRef.current) *
          Math.min(1, dt * 7);
        camYRef.current +=
          (Math.max(0, Math.min(WORLD_H - VH, playerYRef.current - VH / 2)) -
            camYRef.current) *
          Math.min(1, dt * 7);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, VW * RENDER_SCALE, VH * RENDER_SCALE);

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

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const unpackedCount = unpackItems.filter((i) => i.unpacked).length;
  const activeQ = questions[qIndex] ?? null;

  return (
    <div className="relative h-screen w-screen bg-[#26170e] flex items-center justify-center overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        width={VW * RENDER_SCALE}
        height={VH * RENDER_SCALE}
        className="pixel-canvas w-full h-full object-contain max-w-full max-h-full bg-[#26170e]"
      />

      {phase === 'INTRO' && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-lg text-center">
          <div className="pixel-card rounded-2xl px-6 py-4 animate-bubble">
            <p className="font-pixel text-[9px] text-[#2e7d32] mb-1">LEVEL 05 · FINALLY BACK HOME</p>
            <p className="font-retro text-2xl sm:text-3xl text-[#3d2618]">
              &ldquo;Finally, I&apos;m home! That was one unforgettable trip.&rdquo;
            </p>
          </div>
        </div>
      )}

      {phase !== 'INTRO' && (
        <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="pixel-card px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="font-pixel text-[9px] text-[#2e7d32]">LVL 05</span>
              <span className="text-[#9a7b5c]">|</span>
              <span className="font-pixel text-[9px] text-[#3d2618]">{phase}</span>
            </div>
            <div className="pixel-card px-3 py-1.5 rounded-lg bg-[#fff4dc]">
              <span className="font-pixel text-[9px] text-[#3d2618]">SCORE: {score}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            {phase === 'OBSERVE' && (
              <>
                <button
                  type="button"
                  onClick={() => setBagOpen((v) => !v)}
                  className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#fde68a] text-[#3d2618] flex items-center gap-1.5 font-pixel text-[9px]"
                  title="Suitcase Unpacking (B)"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>
                    {unpackedCount}/{unpackItems.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={startInterrogation}
                  className="pixel-btn px-3 py-1.5 rounded-lg bg-[#a7f3d0] text-[#064e3b] font-pixel text-[9px]"
                >
                  RELAX →
                </button>
              </>
            )}
            <div className="hidden sm:flex items-center gap-1.5 pixel-card px-2 py-1 rounded-lg">
              <button type="button" onClick={() => setMuted((m) => !m)} aria-label="Toggle mute">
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

      {/* Unpacking Suitcase Modal */}
      {bagOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#2b1a10]/65">
          <div className="pixel-card max-w-md w-full rounded-2xl p-5 animate-bubble">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-pixel text-[11px] text-[#3d2618]">
                Unpack Suitcase ({unpackedCount}/{unpackItems.length})
              </h2>
              <button type="button" onClick={() => setBagOpen(false)}>
                <X className="w-4 h-4 text-[#3d2618]" />
              </button>
            </div>
            <div className="space-y-1.5">
              {unpackItems.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    if (it.unpacked) return;
                    topDownAudio.playCorrect();
                    setScore((s) => s + 60);
                    setUnpackItems((prev) =>
                      prev.map((x) => (x.id === it.id ? { ...x, unpacked: true } : x)),
                    );
                    showToast(`${it.name} placed in ${it.targetRoom}!`, 1600);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border-2 border-[#3d2618] ${
                    it.unpacked ? 'bg-[#a7f3d0]' : 'bg-[#f2e2c2] hover:bg-[#fde68a]'
                  }`}
                >
                  <span className="font-retro text-xl text-[#3d2618]">{it.name}</span>
                  <span className="font-pixel text-[8px] text-[#3d2618]">
                    {it.unpacked ? 'PUT AWAY' : 'UNPACK'}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                topDownAudio.playDoorClose();
                setSuitcaseClosed((c) => !c);
              }}
              className="mt-3 w-full pixel-btn py-2 rounded-xl bg-[#f5b841] font-pixel text-[9px] text-[#2b1a10]"
            >
              {suitcaseClosed ? 'SUITCASE CLOSED ✓' : 'CLOSE SUITCASE'}
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="pixel-card px-5 py-2 rounded-lg bg-[#3d2618] text-[#ffe07a] border-[#ffe07a] font-retro text-2xl animate-bubble whitespace-nowrap">
            {toast}
          </div>
        </div>
      )}

      {phase === 'INTERROGATE' && activeQ && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-lg animate-bubble">
          <div className="pixel-card rounded-2xl p-5 text-center">
            <p className="font-pixel text-[9px] text-[#2e7d32] mb-2">
              HOME CHECK · Q {qIndex + 1}/{questions.length}
            </p>
            <h2 className="font-retro text-3xl text-[#2b1a10]">&ldquo;{activeQ.question}&rdquo;</h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeQ.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswer(idx)}
                  className="pixel-btn py-3 px-3 rounded-xl bg-[#fff4dc] hover:bg-[#fde68a] text-[#3d2618] font-retro text-2xl"
                >
                  [{idx + 1}] {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {paused && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#2b1a10]/65">
          <div className="pixel-card rounded-2xl p-7 text-center animate-bubble">
            <h2 className="font-pixel text-lg text-[#3d2618]">PAUSED</h2>
            <div className="mt-5 flex flex-col gap-3">
              <button type="button" onClick={() => setPaused(false)} className="pixel-btn px-6 py-2.5 rounded-xl bg-[#f5b841] font-pixel text-[10px]">
                RESUME
              </button>
              <button type="button" onClick={restartLevel} className="pixel-btn px-6 py-2.5 rounded-xl bg-[#fff4dc] font-pixel text-[10px]">
                RESTART
              </button>
              <button type="button" onClick={onReturnMenu} className="pixel-btn px-6 py-2.5 rounded-xl bg-[#e2e8f0] font-pixel text-[10px]">
                JOURNEY MAP
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'LEVEL_COMPLETE' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-md animate-bubble">
          <div className="pixel-card rounded-2xl p-6 text-center">
            <p className="font-pixel text-[10px] text-[#2e7d32]">LEVEL 5 COMPLETE · HOME SWEET HOME!</p>
            <h2 className="font-pixel text-base text-[#3d2618] mt-2 leading-relaxed">
              &ldquo;What a journey! I&apos;m finally back home.&rdquo;
            </h2>
            <p className="font-retro text-xl text-[#b84c35] mt-2">
              Note: Scooty is still at the repair shop — Level 6 unlocked!
            </p>
            <p className="font-retro text-2xl text-[#6e4b30] mt-1">
              Score: {score}
            </p>
            <div className="mt-4 flex gap-3 justify-center">
              <button type="button" onClick={restartLevel} className="pixel-btn px-5 py-2.5 rounded-xl bg-[#fff4dc] font-pixel text-[9px]">
                REPLAY
              </button>
              <button type="button" onClick={onReturnMenu} className="pixel-btn px-5 py-2.5 rounded-xl bg-[#f5b841] font-pixel text-[9px]">
                JOURNEY MAP
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
