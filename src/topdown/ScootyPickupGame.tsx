import { Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { topDownAudio } from './audio';
import { moveWithCollisions } from './collision';
import { drawLevel3World, L3_WALLS, L3_WORLD_H, L3_WORLD_W } from './drawLevel3';
import { drawScooterOutdoor, RENDER_SCALE, VH, VW } from './drawTopDown';
import { saveScootyAtWorkshop } from './storyState';
import type { CharacterMood, Direction } from './types';

type L6Phase =
  | 'INTRO'
  | 'OBSERVE'
  | 'INTERROGATE'
  | 'RIDE_HOME'
  | 'LEVEL_COMPLETE';

interface L6Question {
  id: string;
  question: string;
  options: [string, string];
  correctIdx: number;
  hint: string;
}

const PLAYER_SPEED = 96;

interface ScootyPickupGameProps {
  onLevelComplete: () => void;
  onReturnMenu: () => void;
}

export function ScootyPickupGame({
  onLevelComplete,
  onReturnMenu,
}: ScootyPickupGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<L6Phase>('INTRO');
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(65);
  const [toast, setToast] = useState<string | null>(null);

  // Repair verification checks
  const [inspectOpen, setInspectOpen] = useState(false);
  const [engineChecked, setEngineChecked] = useState(false);
  const [lightsChecked, setLightsChecked] = useState(false);
  const [brakesChecked, setBrakesChecked] = useState(false);
  const [tyresChecked, setTyresChecked] = useState(false);
  const [mirrorsChecked, setMirrorsChecked] = useState(false);

  const [spokeMechanic, setSpokeMechanic] = useState(false);
  const [billPaid, setBillPaid] = useState(false);
  const [keyCollected, setKeyCollected] = useState(false);
  const [dialogue, setDialogue] = useState<string[] | null>(null);
  const [dialogueIdx, setDialogueIdx] = useState(0);

  const [questions, setQuestions] = useState<L6Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [rideProgress, setRideProgress] = useState(0);

  const phaseRef = useRef<L6Phase>('INTRO');
  const pausedRef = useRef(false);
  const playerXRef = useRef(330);
  const playerYRef = useRef(212);
  const playerDirRef = useRef<Direction>('up');
  const playerMoodRef = useRef<CharacterMood>('idle');
  const camXRef = useRef(135);
  const camYRef = useRef(20);
  const keysRef = useRef<Set<string>>(new Set());
  const lastStepRef = useRef(0);
  const rideDistRef = useRef(0);
  const scooterXRef = useRef(140);
  const toastTimerRef = useRef<number | null>(null);

  phaseRef.current = phase;
  pausedRef.current = paused;

  const allChecked =
    engineChecked && lightsChecked && brakesChecked && tyresChecked && mirrorsChecked;

  const showToast = useCallback((msg: string, ms = 2400) => {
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
    if (phase === 'RIDE_HOME' && !paused && !muted) topDownAudio.startScooter();
    else topDownAudio.stopScooter();
    return () => topDownAudio.stopScooter();
  }, [phase, paused, muted]);

  useEffect(() => {
    if (phase === 'INTRO') {
      const t = window.setTimeout(() => {
        setPhase('OBSERVE');
        showToast('Head into the repair shop to inspect & collect your scooty!', 2800);
      }, 3200);
      return () => window.clearTimeout(t);
    }
  }, [phase, showToast]);

  const restartLevel = useCallback(() => {
    topDownAudio.unlock();
    setInspectOpen(false);
    setEngineChecked(false);
    setLightsChecked(false);
    setBrakesChecked(false);
    setTyresChecked(false);
    setMirrorsChecked(false);
    setSpokeMechanic(false);
    setBillPaid(false);
    setKeyCollected(false);
    setDialogue(null);
    setDialogueIdx(0);
    setQuestions([]);
    setQIndex(0);
    setScore(0);
    setRideProgress(0);
    setPaused(false);
    playerXRef.current = 330;
    playerYRef.current = 212;
    playerDirRef.current = 'up';
    playerMoodRef.current = 'idle';
    camXRef.current = 135;
    camYRef.current = 20;
    rideDistRef.current = 0;
    scooterXRef.current = 140;
    setPhase('OBSERVE');
  }, []);

  const startInterrogation = useCallback(() => {
    setQuestions([
      {
        id: 'where',
        question: 'Where did I leave my scooty earlier?',
        options: ['Two-Wheeler Repair Shop', 'Bus Stop'],
        correctIdx: 0,
        hint: 'It was parked inside the repair shop from Level 3.',
      },
      {
        id: 'key',
        question: 'Did I collect the key from the mechanic?',
        options: ['Yes, in my hand', 'No, forgot it'],
        correctIdx: keyCollected ? 0 : 1,
        hint: 'Pay the repair bill with the mechanic to get the key!',
      },
      {
        id: 'brakes',
        question: 'Did I check the brakes before riding?',
        options: ['Yes, verified safe', 'Not checked yet'],
        correctIdx: brakesChecked ? 0 : 1,
        hint: 'Press E beside the scooty to inspect all components.',
      },
      {
        id: 'tyres',
        question: 'Did I check the tyres?',
        options: ['Yes, pressure OK', 'Not checked yet'],
        correctIdx: tyresChecked ? 0 : 1,
        hint: 'Inspect the tyres on the scooty verification panel.',
      },
      {
        id: 'bill',
        question: 'Did I settle the repair bill?',
        options: ['Yes, paid in full', 'Not paid yet'],
        correctIdx: billPaid ? 0 : 1,
        hint: 'Talk to the mechanic to settle the bill.',
      },
    ]);
    setQIndex(0);
    setPhase('INTERROGATE');
  }, [keyCollected, brakesChecked, tyresChecked, billPaid]);

  const handleInteract = useCallback(() => {
    if (phaseRef.current !== 'OBSERVE' || pausedRef.current) return;
    topDownAudio.unlock();

    if (dialogue) {
      if (dialogueIdx + 1 < dialogue.length) {
        setDialogueIdx((i) => i + 1);
      } else {
        setDialogue(null);
        setDialogueIdx(0);
      }
      return;
    }

    const px = playerXRef.current;
    const py = playerYRef.current;

    // 1. Mechanic interaction (greeting -> billing & handing key)
    if (Math.hypot(355 - px, 118 - py) <= 58) {
      topDownAudio.playSwitch();
      if (!spokeMechanic) {
        setSpokeMechanic(true);
        setScore((s) => s + 80);
        setDialogue([
          'Mechanic: "Hey! You\'re back. Your scooty is ready."',
          'You: "Finally! What was the problem?"',
          'Mechanic: "I checked it and completed the necessary repairs. Inspect it and we\'ll settle up!"',
        ]);
        setDialogueIdx(0);
        return;
      }
      if (!allChecked) {
        showToast('Inspect your scooty (engine, lights, brakes, tyres, mirrors) first!', 2400);
        return;
      }
      if (!billPaid) {
        topDownAudio.playCorrect();
        setBillPaid(true);
        setKeyCollected(true);
        setScore((s) => s + 200);
        showToast('Bill paid! Mechanic handed over your scooty key.', 2600);
        return;
      }
      showToast('All set! Go hop on your scooty to ride home.', 2000);
      return;
    }

    // 2. Inspect / Start Scooty (at parked workshop bay x:388, y:148)
    if (Math.hypot(388 - px, 148 - py) <= 54) {
      if (!keyCollected) {
        setInspectOpen(true);
      } else {
        topDownAudio.playCorrect();
        startInterrogation();
      }
    }
  }, [dialogue, dialogueIdx, spokeMechanic, allChecked, billPaid, keyCollected, showToast, startInterrogation]);

  const handleAnswer = useCallback(
    (idx: number) => {
      const q = questions[qIndex];
      if (!q) return;
      if (idx === q.correctIdx) {
        topDownAudio.playCorrect();
        setScore((s) => s + 120);
      } else {
        topDownAudio.playWrong();
        showToast(q.hint, 2200);
      }
      if (qIndex + 1 < questions.length) {
        setQIndex((i) => i + 1);
      } else {
        rideDistRef.current = 0;
        scooterXRef.current = 140;
        setPhase('RIDE_HOME');
        showToast('Hold Right Arrow / D to ride your scooty home!', 2600);
      }
    },
    [questions, qIndex, showToast],
  );

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (k === 'm') setMuted((m) => !m);
      if (k === 'p' || k === 'escape') {
        if (inspectOpen) setInspectOpen(false);
        else setPaused((p) => !p);
      }
      if (k === 'e' || k === ' ') {
        if (phaseRef.current === 'OBSERVE') {
          e.preventDefault();
          handleInteract();
        }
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
  }, [handleInteract, handleAnswer, inspectOpen]);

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
        if (cur === 'OBSERVE' && !dialogue && !inspectOpen) {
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
            const moved = moveWithCollisions(
              playerXRef.current,
              playerYRef.current,
              dx,
              dy,
              6,
              5,
              L3_WALLS,
              L3_WORLD_W,
              L3_WORLD_H,
            );
            playerXRef.current = moved.x;
            playerYRef.current = moved.y;
            playerMoodRef.current = 'walking';
            if (now - lastStepRef.current > 240) {
              lastStepRef.current = now;
              topDownAudio.playFootstep(playerYRef.current > 205);
            }
          } else {
            playerMoodRef.current = 'idle';
          }

          camXRef.current +=
            (Math.max(0, Math.min(L3_WORLD_W - VW, playerXRef.current - VW / 2)) -
              camXRef.current) *
            Math.min(1, dt * 7);
          camYRef.current +=
            (Math.max(0, Math.min(L3_WORLD_H - VH, playerYRef.current - VH / 2)) -
              camYRef.current) *
            Math.min(1, dt * 7);
        }

        if (cur === 'RIDE_HOME') {
          const riding =
            keysRef.current.has('arrowright') || keysRef.current.has('d');
          const speed = riding ? 165 : 28;
          rideDistRef.current += speed * dt;
          scooterXRef.current = Math.min(260, scooterXRef.current + (riding ? 40 : -20) * dt);
          const pct = Math.min(100, Math.round((rideDistRef.current / 900) * 100));
          setRideProgress(pct);
          if (pct >= 100) {
            topDownAudio.playVictory();
            saveScootyAtWorkshop(false);
            onLevelComplete();
            setPhase('LEVEL_COMPLETE');
          }
        }
      }

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, VW * RENDER_SCALE, VH * RENDER_SCALE);

      if (cur === 'RIDE_HOME' || cur === 'LEVEL_COMPLETE' || cur === 'INTERROGATE') {
        drawScooterOutdoor(
          ctx,
          cur === 'LEVEL_COMPLETE' ? 240 : scooterXRef.current,
          1,
          cur === 'LEVEL_COMPLETE' ? 'celebrating' : 'relieved',
          false,
          rideDistRef.current,
          false,
          elapsed,
        );
      } else {
        drawLevel3World(
          ctx,
          camXRef.current,
          camYRef.current,
          playerXRef.current,
          playerYRef.current,
          playerDirRef.current,
          playerMoodRef.current,
          388,
          148,
          true,
          false,
          true,
          -200,
          false,
          elapsed,
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [dialogue, inspectOpen, onLevelComplete]);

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
            <p className="font-pixel text-[9px] text-[#b45309] mb-1">LEVEL 06 · GETTING THE SCOOTY BACK</p>
            <p className="font-retro text-2xl sm:text-3xl text-[#3d2618]">
              &ldquo;Yesterday was quite a journey! Wait... my scooty is still at the repair shop!&rdquo;
            </p>
            <p className="font-retro text-xl text-[#2e7d32] mt-1">
              SMS from Mechanic: &ldquo;Your scooty is repaired. You can come and collect it.&rdquo;
            </p>
          </div>
        </div>
      )}

      {phase !== 'INTRO' && (
        <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="pixel-card px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="font-pixel text-[9px] text-[#b45309]">LVL 06</span>
              <span className="text-[#9a7b5c]">|</span>
              <span className="font-pixel text-[9px] text-[#3d2618]">{phase.replace('_', ' ')}</span>
            </div>
            <div className="pixel-card px-3 py-1.5 rounded-lg bg-[#fff4dc]">
              <span className="font-pixel text-[9px] text-[#3d2618]">
                {phase === 'RIDE_HOME' ? `HOME: ${rideProgress}%` : `SCORE: ${score}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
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
            <button type="button" onClick={() => setPaused((p) => !p)} className="pixel-btn p-1.5 rounded-lg bg-[#fff4dc]" aria-label="Pause">
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button type="button" onClick={restartLevel} className="pixel-btn p-1.5 rounded-lg bg-[#fff4dc]" aria-label="Restart">
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Repair Verification Modal */}
      {inspectOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#2b1a10]/65">
          <div className="pixel-card max-w-sm w-full rounded-2xl p-5 animate-bubble">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-pixel text-[11px] text-[#3d2618]">Inspect Repaired Scooty</h2>
              <button type="button" onClick={() => setInspectOpen(false)}>
                <X className="w-4 h-4 text-[#3d2618]" />
              </button>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Engine Start', checked: engineChecked, set: setEngineChecked },
                { label: 'Headlights & Tail', checked: lightsChecked, set: setLightsChecked },
                { label: 'Front & Rear Brakes', checked: brakesChecked, set: setBrakesChecked },
                { label: 'Tyres & Pressure', checked: tyresChecked, set: setTyresChecked },
                { label: 'Side Mirrors', checked: mirrorsChecked, set: setMirrorsChecked },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    topDownAudio.playSwitch();
                    item.set(true);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border-2 border-[#3d2618] ${
                    item.checked ? 'bg-[#a7f3d0]' : 'bg-[#f2e2c2] hover:bg-[#fde68a]'
                  }`}
                >
                  <span className="font-retro text-xl text-[#3d2618]">{item.label}</span>
                  <span className="font-pixel text-[8px]">{item.checked ? 'OK ✓' : 'CHECK'}</span>
                </button>
              ))}
            </div>
            {allChecked && (
              <p className="font-retro text-lg text-[#2e7d32] mt-3 text-center">
                All checks passed! Talk to the mechanic to pay & collect your key.
              </p>
            )}
          </div>
        </div>
      )}

      {dialogue && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-xl animate-bubble">
          <div className="pixel-card rounded-2xl p-5">
            <p className="font-retro text-2xl sm:text-3xl text-[#2b1a10]">
              {dialogue[dialogueIdx]}
            </p>
            <div className="mt-3 flex justify-end">
              <button type="button" onClick={handleInteract} className="pixel-btn px-5 py-1.5 rounded-lg bg-[#f5b841] font-pixel text-[9px]">
                {dialogueIdx + 1 < dialogue.length ? 'NEXT →' : 'GOT IT'}
              </button>
            </div>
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
            <p className="font-pixel text-[9px] text-[#b45309] mb-2">
              PRE-RIDE CHECK · Q {qIndex + 1}/{questions.length}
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
            <p className="font-pixel text-[10px] text-[#2e7d32]">LEVEL 6 COMPLETE · BACK ON THE ROAD!</p>
            <h2 className="font-pixel text-base text-[#3d2618] mt-2 leading-relaxed">
              &ldquo;Finally! My scooty is back, and I&apos;m home again.&rdquo;
            </h2>
            <p className="font-retro text-2xl text-[#6e4b30] mt-2">
              Level 7 unlocked · Score: {score}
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
