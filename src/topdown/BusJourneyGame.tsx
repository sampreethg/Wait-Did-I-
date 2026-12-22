import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { topDownAudio } from './audio';
import { moveWithCollisions } from './collision';
import { BUS_WALLS, drawBusInterior, drawHometownArrival } from './drawLevel4';
import { RENDER_SCALE, VH, VW } from './drawTopDown';
import type { CharacterMood, Direction } from './types';

type L4Phase =
  | 'INTRO'
  | 'OBSERVE'
  | 'INTERROGATE'
  | 'ARRIVING'
  | 'LEVEL_COMPLETE';

interface L4Question {
  id: string;
  question: string;
  options: [string, string];
  correctIdx: number;
  hint: string;
}

const PLAYER_SPEED = 92;

interface BusJourneyGameProps {
  onLevelComplete: () => void;
  onReturnMenu: () => void;
}

export function BusJourneyGame({
  onLevelComplete,
  onReturnMenu,
}: BusJourneyGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<L4Phase>('INTRO');
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(65);
  const [toast, setToast] = useState<string | null>(null);

  // Tracked real object states
  const [ticketChecked, setTicketChecked] = useState(false);
  const [luggageTaken, setLuggageTaken] = useState(false);
  const [phoneTaken, setPhoneTaken] = useState(false);
  const [walletTaken, setWalletTaken] = useState(false);

  const [questions, setQuestions] = useState<L4Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);

  const phaseRef = useRef<L4Phase>('INTRO');
  const pausedRef = useRef(false);
  const playerXRef = useRef(212);
  const playerYRef = useRef(152);
  const playerDirRef = useRef<Direction>('right');
  const playerMoodRef = useRef<CharacterMood>('idle');
  const keysRef = useRef<Set<string>>(new Set());
  const scrollDistRef = useRef(0);
  const lastStepRef = useRef(0);
  const arrivalStartRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  phaseRef.current = phase;
  pausedRef.current = paused;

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

  // Intro caption → OBSERVE → auto-trigger INTERROGATE after exploring briefly
  useEffect(() => {
    if (phase === 'INTRO') {
      const t = window.setTimeout(() => {
        setPhase('OBSERVE');
        showToast('Walk around the bus, check your ticket & belongings before arrival!', 2800);
      }, 2800);
      return () => window.clearTimeout(t);
    }
    if (phase === 'OBSERVE') {
      const t = window.setTimeout(() => {
        setQuestions([
          {
            id: 'luggage',
            question: 'Where did I place my luggage?',
            options: ['Overhead rack above my seat', 'Outside on the road'],
            correctIdx: 0,
            hint: 'Your coral suitcase is on the overhead rack.',
          },
          {
            id: 'ticket',
            question: 'Do I still have my travel ticket checked?',
            options: ['Yes, shown to conductor', 'No, haven\'t checked yet'],
            correctIdx: ticketChecked ? 0 : 1,
            hint: 'Talk to the conductor near the front aisle!',
          },
          {
            id: 'dest',
            question: 'Am I travelling towards the correct destination?',
            options: ['Yes — #42 Hometown', 'No — wrong route'],
            correctIdx: 0,
            hint: 'Check the LED display above the bus aisle.',
          },
          {
            id: 'seat_items',
            question: 'Did I keep my phone & wallet safe with me?',
            options: ['Yes, picked up from seat', 'Still resting on seat'],
            correctIdx: phoneTaken && walletTaken ? 0 : 1,
            hint: 'Check your seat cushion before getting off!',
          },
        ]);
        setQIndex(0);
        setPhase('INTERROGATE');
      }, 18000);
      return () => window.clearTimeout(t);
    }
  }, [phase, ticketChecked, phoneTaken, walletTaken, showToast]);

  const restartLevel = useCallback(() => {
    topDownAudio.unlock();
    setTicketChecked(false);
    setLuggageTaken(false);
    setPhoneTaken(false);
    setWalletTaken(false);
    setQuestions([]);
    setQIndex(0);
    setScore(0);
    setPaused(false);
    playerXRef.current = 212;
    playerYRef.current = 152;
    playerDirRef.current = 'right';
    playerMoodRef.current = 'idle';
    setPhase('OBSERVE');
    showToast('Check your ticket with the conductor & grab all belongings!', 2400);
  }, [showToast]);

  const handleInteract = useCallback(() => {
    const cur = phaseRef.current;
    if ((cur !== 'OBSERVE' && cur !== 'ARRIVING') || pausedRef.current) return;
    topDownAudio.unlock();

    const px = playerXRef.current;
    const py = playerYRef.current;

    // 1. Ticket conductor interaction
    if (Math.hypot(332 - px, 146 - py) <= 44) {
      topDownAudio.playSwitch();
      setTicketChecked(true);
      setScore((s) => s + 100);
      showToast('Conductor: "Ticket verified! Next stop is your hometown."', 2400);
      return;
    }

    // 2. Overhead luggage rack
    if (!luggageTaken && Math.hypot(197 - px, 118 - py) <= 42) {
      topDownAudio.playCorrect();
      setLuggageTaken(true);
      setScore((s) => s + 100);
      showToast('Luggage taken down from overhead rack!', 1800);
      return;
    }

    // 3. Phone & wallet on seat
    if ((!phoneTaken || !walletTaken) && Math.hypot(216 - px, 174 - py) <= 42) {
      topDownAudio.playCorrect();
      if (!phoneTaken) setPhoneTaken(true);
      if (!walletTaken) setWalletTaken(true);
      setScore((s) => s + 120);
      showToast('Phone & wallet safely back in your pocket!', 2000);
      return;
    }

    // 4. Exit front bus door at hometown stop
    if (cur === 'ARRIVING' && Math.hypot(382 - px, 186 - py) <= 48) {
      if (!luggageTaken) {
        topDownAudio.playWrong();
        showToast('Wait! Grab your luggage from the overhead rack first!', 2200);
        return;
      }
      if (!phoneTaken || !walletTaken) {
        topDownAudio.playWrong();
        showToast('Don\'t leave your phone or wallet on the seat!', 2200);
        return;
      }
      topDownAudio.playVictory();
      arrivalStartRef.current = performance.now();
      onLevelComplete();
      setPhase('LEVEL_COMPLETE');
    }
  }, [luggageTaken, phoneTaken, walletTaken, onLevelComplete, showToast]);

  const handleAnswer = useCallback(
    (idx: number) => {
      const q = questions[qIndex];
      if (!q) return;
      if (idx === q.correctIdx) {
        topDownAudio.playCorrect();
        setScore((s) => s + 120);
      } else {
        topDownAudio.playWrong();
        showToast(q.hint, 2400);
      }
      if (qIndex + 1 < questions.length) {
        setQIndex((i) => i + 1);
      } else {
        topDownAudio.playDoorOpen();
        setPhase('ARRIVING');
        showToast('"Next stop: Your hometown." Collect your items & exit front door!', 3200);
      }
    },
    [questions, qIndex, showToast],
  );

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (k === 'm') setMuted((m) => !m);
      if (k === 'p' || k === 'escape') setPaused((p) => !p);
      if (k === 'e' || k === ' ') {
        if (phaseRef.current === 'OBSERVE' || phaseRef.current === 'ARRIVING') {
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
        if (cur === 'OBSERVE' || cur === 'ARRIVING') {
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
              BUS_WALLS,
              VW,
              VH,
            );
            playerXRef.current = moved.x;
            playerYRef.current = moved.y;
            playerMoodRef.current = 'walking';
            if (now - lastStepRef.current > 240) {
              lastStepRef.current = now;
              topDownAudio.playFootstep(true);
            }
          } else {
            playerMoodRef.current = 'idle';
          }
        }
        if (cur !== 'ARRIVING' && cur !== 'LEVEL_COMPLETE') {
          scrollDistRef.current += dt * 40;
        }
      }

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, VW * RENDER_SCALE, VH * RENDER_SCALE);

      if (cur === 'LEVEL_COMPLETE') {
        drawHometownArrival(ctx, (now - arrivalStartRef.current) / 1000);
      } else {
        drawBusInterior(
          ctx,
          playerXRef.current,
          playerYRef.current,
          playerDirRef.current,
          playerMoodRef.current,
          scrollDistRef.current,
          cur === 'ARRIVING',
          luggageTaken,
          phoneTaken,
          walletTaken,
          elapsed,
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [luggageTaken, phoneTaken, walletTaken]);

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
            <p className="font-pixel text-[9px] text-[#0369a1] mb-1">LEVEL 04 · THE BUS JOURNEY</p>
            <p className="font-retro text-2xl sm:text-3xl text-[#3d2618]">
              &ldquo;Finally! Now I can relax a little. I hope I reach home without any more trouble.&rdquo;
            </p>
          </div>
        </div>
      )}

      {phase !== 'INTRO' && (
        <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="pixel-card px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="font-pixel text-[9px] text-[#0369a1]">LVL 04</span>
              <span className="text-[#9a7b5c]">|</span>
              <span className="font-pixel text-[9px] text-[#3d2618]">{phase}</span>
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
            <p className="font-pixel text-[9px] text-[#0369a1] mb-2">
              BUS JOURNEY · Q {qIndex + 1}/{questions.length}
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
            <p className="font-pixel text-[10px] text-[#2e7d32]">LEVEL 04 COMPLETE · LEVEL 5 UNLOCKED!</p>
            <h2 className="font-pixel text-base text-[#3d2618] mt-2 leading-relaxed">
              &ldquo;Finally! I&apos;m back in my hometown.&rdquo;
            </h2>
            <p className="font-retro text-2xl text-[#6e4b30] mt-2">
              Welcome back! · Score: {score}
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
