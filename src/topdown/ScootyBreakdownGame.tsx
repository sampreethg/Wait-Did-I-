import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { topDownAudio } from './audio';
import { moveWithCollisions } from './collision';
import { drawIntroRideScene, drawLevel3World, L3_WALLS, L3_WORLD_H, L3_WORLD_W } from './drawLevel3';
import { RENDER_SCALE, VH, VW } from './drawTopDown';
import { saveScootyAtWorkshop } from './storyState';
import type { CharacterMood, Direction } from './types';

type L3Phase =
  | 'INTRO_RIDE'
  | 'BREAKDOWN'
  | 'OBSERVE'
  | 'INTERROGATE'
  | 'BUS_DEPART'
  | 'LEVEL_COMPLETE';

interface L3Question {
  id: string;
  question: string;
  options: [string, string];
  correctIdx: number;
  fixHint: string;
}

const PLAYER_SPEED = 98;

interface ScootyBreakdownGameProps {
  onLevelComplete: () => void;
  onReturnMenu: () => void;
}

export function ScootyBreakdownGame({
  onLevelComplete,
  onReturnMenu,
}: ScootyBreakdownGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<L3Phase>('INTRO_RIDE');
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(65);
  const [toast, setToast] = useState<string | null>(null);

  // Real tracked player actions
  const [scootyInspected, setScootyInspected] = useState(false);
  const [spokeToMechanic, setSpokeToMechanic] = useState(false);
  const [scootyParked, setScootyParked] = useState(false);
  const [bagCollected, setBagCollected] = useState(false);
  const [checkedBoard, setCheckedBoard] = useState(false);

  const [dialogue, setDialogue] = useState<string[] | null>(null);
  const [dialogueIdx, setDialogueIdx] = useState(0);

  const [questions, setQuestions] = useState<L3Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);

  const phaseRef = useRef<L3Phase>('INTRO_RIDE');
  const pausedRef = useRef(false);
  const playerXRef = useRef(130);
  const playerYRef = useRef(265);
  const playerDirRef = useRef<Direction>('right');
  const playerMoodRef = useRef<CharacterMood>('idle');
  const camXRef = useRef(0);
  const camYRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const lastStepRef = useRef(0);
  const busXRef = useRef(640);
  const busVisibleRef = useRef(true);
  const scootyParkedRef = useRef(false);
  const pushingScootyRef = useRef(false);
  const scootyXRef = useRef(124);
  const scootyYRef = useRef(226);
  const bagCollectedRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  phaseRef.current = phase;
  pausedRef.current = paused;
  scootyParkedRef.current = scootyParked;
  bagCollectedRef.current = bagCollected;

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

  // Intro ride → Breakdown → Playable OBSERVE
  useEffect(() => {
    if (phase === 'INTRO_RIDE') {
      const t = window.setTimeout(() => {
        topDownAudio.playWrong();
        setPhase('BREAKDOWN');
      }, 2800);
      return () => window.clearTimeout(t);
    }
    if (phase === 'BREAKDOWN') {
      const t = window.setTimeout(() => {
        setPhase('OBSERVE');
        showToast('I should find a mechanic nearby.', 2600);
      }, 2800);
      return () => window.clearTimeout(t);
    }
  }, [phase, showToast]);

  const restartLevel = useCallback(() => {
    topDownAudio.unlock();
    setScootyInspected(false);
    setSpokeToMechanic(false);
    setScootyParked(false);
    setBagCollected(false);
    setCheckedBoard(false);
    setDialogue(null);
    setDialogueIdx(0);
    setQuestions([]);
    setQIndex(0);
    setScore(0);
    setPaused(false);
    playerXRef.current = 130;
    playerYRef.current = 265;
    playerDirRef.current = 'right';
    playerMoodRef.current = 'idle';
    busXRef.current = 640;
    busVisibleRef.current = true;
    scootyXRef.current = 124;
    scootyYRef.current = 226;
    pushingScootyRef.current = false;
    setPhase('OBSERVE');
    showToast('Press E by your scooty to push it to the repair shop!', 2800);
  }, [showToast]);

  const buildQuestions = useCallback((): L3Question[] => {
    return [
      {
        id: 'scooty_loc',
        question: 'Where did I leave my scooty?',
        options: ['Two-Wheeler Repair Shop', 'Abandoned on the highway'],
        correctIdx: scootyParkedRef.current ? 0 : 1,
        fixHint: 'Speak to the mechanic at the repair shop to park your scooty.',
      },
      {
        id: 'mechanic',
        question: 'Did I speak to the mechanic before leaving?',
        options: ['Yes, he is inspecting it', 'No, forgot to ask'],
        correctIdx: spokeToMechanic ? 0 : 1,
        fixHint: 'Walk into the repair shop and talk to the mechanic!',
      },
      {
        id: 'bag',
        question: 'Did I collect my belongings from the repair shop?',
        options: ['Yes, packed with me', 'No, left them behind'],
        correctIdx: bagCollectedRef.current ? 0 : 1,
        fixHint: 'Pick up your orange travel pouch inside the repair shop.',
      },
      {
        id: 'bus',
        question: 'Which bus goes straight to my hometown?',
        options: ['#42 Hometown Express', '#99 Coastal Loop'],
        correctIdx: 0,
        fixHint: 'Check the route board at the bus stop.',
      },
    ];
  }, [spokeToMechanic]);

  const handleInteract = useCallback(() => {
    if (phaseRef.current !== 'OBSERVE' || pausedRef.current) return;
    topDownAudio.unlock();

    // Advance active mechanic dialogue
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

    // 1. Inspect / begin pushing broken scooty on roadside
    if (!scootyParked && !pushingScootyRef.current && Math.hypot(scootyXRef.current - px, scootyYRef.current - py) <= 52) {
      topDownAudio.playWrong();
      setScootyInspected(true);
      pushingScootyRef.current = true;
      setScore((s) => s + 50);
      showToast('Won\'t start! Pushing the scooty to the repair shop...', 2600);
      return;
    }

    // 2. Talk to mechanic inside repair shop (must bring the scooty to the workshop!)
    if (Math.hypot(355 - px, 118 - py) <= 68) {
      if (!scootyParked && !pushingScootyRef.current && scootyXRef.current < 245) {
        topDownAudio.playWrong();
        showToast('Bring your scooty here first! Walk back & press E beside it.', 2600);
        return;
      }
      topDownAudio.playSwitch();
      pushingScootyRef.current = false;
      scootyXRef.current = 388;
      scootyYRef.current = 148;
      setSpokeToMechanic(true);
      setScootyParked(true);
      saveScootyAtWorkshop(true);
      setScore((s) => s + 150);
      setDialogue([
        'You: "My scooty suddenly stopped working. Can you check it?"',
        'Mechanic: "Let me take a look..."',
        'Mechanic: "There seems to be a problem. It will take some time to repair."',
        'You: "I need to get home. I\'ll leave my scooty here and come back later."',
      ]);
      setDialogueIdx(0);
      return;
    }

    // 3. Collect orange travel pouch inside repair shop
    if (!bagCollected && Math.hypot(322 - px, 168 - py) <= 44) {
      topDownAudio.playCorrect();
      setBagCollected(true);
      setScore((s) => s + 100);
      showToast('Travel pouch collected!', 1800);
      return;
    }

    // 4. Inspect bus destination board
    if (Math.hypot(764 - px, 128 - py) <= 54) {
      topDownAudio.playSwitch();
      setCheckedBoard(true);
      setScore((s) => s + 80);
      showToast('Board: Bus #42 → Hometown Express (arriving now!)', 2600);
      return;
    }

    // 5. Board Bus #42
    if (Math.hypot(busXRef.current + 67 - px, 232 - py) <= 78) {
      if (!spokeToMechanic || !scootyParked) {
        topDownAudio.playWrong();
        showToast('Speak to the mechanic and leave your scooty first!', 2400);
        return;
      }
      if (!bagCollected) {
        topDownAudio.playWrong();
        showToast('Oops! Don\'t forget your orange travel pouch at the repair shop!', 2500);
        return;
      }
      if (!checkedBoard) {
        topDownAudio.playSwitch();
        showToast('Check the bus destination board before boarding!', 2200);
        return;
      }
      topDownAudio.playCorrect();
      setQuestions(buildQuestions());
      setQIndex(0);
      setPhase('INTERROGATE');
    }
  }, [dialogue, dialogueIdx, scootyParked, bagCollected, spokeToMechanic, checkedBoard, showToast, buildQuestions]);

  const handleAnswer = useCallback(
    (idx: number) => {
      const q = questions[qIndex];
      if (!q) return;
      if (idx === q.correctIdx) {
        topDownAudio.playCorrect();
        setScore((s) => s + 120);
        if (qIndex + 1 < questions.length) {
          setQIndex((i) => i + 1);
        } else {
          topDownAudio.playVictory();
          onLevelComplete();
          setPhase('BUS_DEPART');
          window.setTimeout(() => setPhase('LEVEL_COMPLETE'), 2200);
        }
      } else {
        topDownAudio.playWrong();
        showToast(`Hmm... ${q.fixHint}`, 2500);
      }
    },
    [questions, qIndex, onLevelComplete, showToast],
  );

  // Keyboard bindings
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (k === 'm') setMuted((m) => !m);
      if (k === 'p' || k === 'escape') setPaused((p) => !p);
      if (k === 'e' || k === 'enter' || k === ' ') {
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
  }, [handleInteract, handleAnswer]);

  // 60 FPS loop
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
        if (cur === 'OBSERVE' && !dialogue) {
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
            if (pushingScootyRef.current && !scootyParkedRef.current) {
              // Keep the scooty physically connected beside/ahead of the player!
              const offX = playerDirRef.current === 'left' ? -22 : playerDirRef.current === 'right' ? 22 : 16;
              const offY = playerDirRef.current === 'up' ? -12 : playerDirRef.current === 'down' ? 12 : 0;
              scootyXRef.current = Math.max(36, Math.min(L3_WORLD_W - 36, moved.x + offX));
              scootyYRef.current = Math.max(36, Math.min(L3_WORLD_H - 36, moved.y + offY));
            }
            playerMoodRef.current = pushingScootyRef.current ? 'sweating' : 'walking';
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

        if (cur === 'BUS_DEPART' || cur === 'LEVEL_COMPLETE') {
          busXRef.current += 110 * dt;
          camXRef.current = Math.max(0, Math.min(L3_WORLD_W - VW, busXRef.current - VW / 2));
        }
      }

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, VW * RENDER_SCALE, VH * RENDER_SCALE);

      if (cur === 'INTRO_RIDE' || cur === 'BREAKDOWN') {
        drawIntroRideScene(ctx, cur === 'BREAKDOWN', elapsed);
      } else {
        drawLevel3World(
          ctx,
          camXRef.current,
          camYRef.current,
          cur === 'BUS_DEPART' || cur === 'LEVEL_COMPLETE' ? busXRef.current + 60 : playerXRef.current,
          cur === 'BUS_DEPART' || cur === 'LEVEL_COMPLETE' ? 236 : playerYRef.current,
          playerDirRef.current,
          playerMoodRef.current,
          scootyXRef.current,
          scootyYRef.current,
          scootyParkedRef.current,
          pushingScootyRef.current,
          bagCollectedRef.current,
          busXRef.current,
          busVisibleRef.current,
          elapsed,
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [dialogue]);

  const activeQ = questions[qIndex] ?? null;

  return (
    <div className="relative h-screen w-screen bg-[#26170e] flex items-center justify-center overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        width={VW * RENDER_SCALE}
        height={VH * RENDER_SCALE}
        className="pixel-canvas w-full h-full object-contain max-w-full max-h-full bg-[#26170e]"
      />

      {/* Intro / Breakdown Captions */}
      {(phase === 'INTRO_RIDE' || phase === 'BREAKDOWN') && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-lg text-center">
          <div className="pixel-card rounded-2xl px-6 py-4 animate-bubble">
            <p className="font-pixel text-[9px] text-[#b84c35] mb-1">LEVEL 03 · THE SCOOTY BREAKDOWN</p>
            <p className="font-retro text-2xl sm:text-3xl text-[#3d2618]">
              {phase === 'INTRO_RIDE'
                ? '"That was an amazing vacation! Time to head back home."'
                : '"Oh no! What\'s wrong with my scooty?"'}
            </p>
          </div>
        </div>
      )}

      {/* Top HUD */}
      {phase !== 'INTRO_RIDE' && phase !== 'BREAKDOWN' && (
        <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="pixel-card px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="font-pixel text-[9px] text-[#d97706]">LVL 03</span>
              <span className="text-[#9a7b5c]">|</span>
              <span className="font-pixel text-[9px] text-[#3d2618]">{phase.replace('_', ' ')}</span>
            </div>
            <div className="pixel-card px-3 py-1.5 rounded-lg bg-[#fff4dc]">
              <span className="font-pixel text-[9px] text-[#3d2618]">SCORE: {score}</span>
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

      {/* Mechanic Dialogue Box */}
      {dialogue && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-xl animate-bubble">
          <div className="pixel-card rounded-2xl p-5">
            <p className="font-retro text-2xl sm:text-3xl text-[#2b1a10]">
              {dialogue[dialogueIdx]}
            </p>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={handleInteract}
                className="pixel-btn px-5 py-1.5 rounded-lg bg-[#f5b841] font-pixel text-[9px] text-[#2b1a10]"
              >
                {dialogueIdx + 1 < dialogue.length ? 'NEXT →' : 'GOT IT'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="pixel-card px-5 py-2 rounded-lg bg-[#3d2618] text-[#ffe07a] border-[#ffe07a] font-retro text-2xl animate-bubble whitespace-nowrap">
            {toast}
          </div>
        </div>
      )}

      {/* INTERROGATE on the Bus */}
      {phase === 'INTERROGATE' && activeQ && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-lg animate-bubble">
          <div className="pixel-card rounded-2xl p-5 text-center">
            <p className="font-pixel text-[9px] text-[#d97706] mb-2">
              ON BUS #42 · Q {qIndex + 1}/{questions.length}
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

      {/* Pause */}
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

      {/* Bus Departure & Level Complete */}
      {phase === 'LEVEL_COMPLETE' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-md animate-bubble">
          <div className="pixel-card rounded-2xl p-6 text-center">
            <p className="font-pixel text-[10px] text-[#2e7d32]">LEVEL 03 COMPLETE · LEVEL 4 UNLOCKED!</p>
            <h2 className="font-pixel text-sm sm:text-base text-[#3d2618] mt-2 leading-relaxed">
              &ldquo;Looks like my scooty needs a little rest. I&apos;ll collect it after I get home!&rdquo;
            </h2>
            <p className="font-retro text-2xl text-[#6e4b30] mt-2">
              Journey continues... · Final Score: {score}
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

      {/* Unused variable keep-clean indicator */}
      <span className="hidden">{String(scootyInspected)}</span>
    </div>
  );
}
