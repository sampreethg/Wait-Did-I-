import { MessageSquareHeart, Phone, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { topDownAudio } from './audio';
import { drawTopDownPlayer, RENDER_SCALE, VH, VW } from './drawTopDown';
import { PlayerFeedbackModal } from './PlayerFeedbackModal';

type EndingBeat = 'ARRIVAL' | 'PHONE_CALL' | 'FADE' | 'CHAPTER_COMPLETE' | 'TEASER';

const RECAP_ITEMS = [
  'Left home for a vacation.',
  'Enjoyed the hotel stay.',
  'Experienced an unexpected scooty breakdown.',
  'Continued the journey by bus.',
  'Returned home safely.',
  'Collected the repaired scooty.',
];

interface Chapter1EndingProps {
  playerName?: string;
  onReturnMap: () => void;
}

export function Chapter1Ending({ playerName, onReturnMap }: Chapter1EndingProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [beat, setBeat] = useState<EndingBeat>('ARRIVAL');
  const [callStep, setCallStep] = useState(0);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  useEffect(() => {
    topDownAudio.playVictory();
    const t = window.setTimeout(() => {
      topDownAudio.playSwitch();
      setBeat('PHONE_CALL');
    }, 3600);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (beat !== 'FADE') return;
    const t = window.setTimeout(() => setBeat('CHAPTER_COMPLETE'), 1100);
    return () => window.clearTimeout(t);
  }, [beat]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.scale(RENDER_SCALE, RENDER_SCALE);

      if (beat === 'TEASER') {
        // Atmospheric mysterious starry twilight road
        const night = ctx.createLinearGradient(0, 0, 0, VH);
        night.addColorStop(0, '#090f24');
        night.addColorStop(0.55, '#192847');
        night.addColorStop(1, '#261e30');
        ctx.fillStyle = night;
        ctx.fillRect(0, 0, VW, VH);

        // Twinkling stars
        for (let i = 0; i < 38; i++) {
          const sx = (i * 73) % VW;
          const sy = (i * 41) % 140;
          const alpha = 0.35 + Math.abs(Math.sin(t * 2 + i)) * 0.65;
          ctx.fillStyle = `rgba(255, 245, 200, ${alpha})`;
          ctx.fillRect(sx, sy, 2, 2);
        }

        // Crescent moon
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(388, 36, 22, 22);
        ctx.fillStyle = '#0f1b36';
        ctx.fillRect(394, 34, 20, 20);

        // Winding silhouette highway
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 178, VW, 92);
        ctx.fillStyle = '#f5d47a';
        for (let rx = -((Math.round(t * 22) % 48)); rx < VW + 48; rx += 48) {
          ctx.fillRect(rx, 226, 20, 3);
        }
      } else {
        // Warm sunset homecoming outside the cozy house
        const sky = ctx.createLinearGradient(0, 0, 0, 185);
        sky.addColorStop(0, '#eb9f48');
        sky.addColorStop(0.55, '#f9d48c');
        sky.addColorStop(1, '#fff3cf');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, VW, 185);

        ctx.fillStyle = '#fff4bd';
        ctx.fillRect(374, 32, 34, 34);

        ctx.fillStyle = '#7ba358';
        ctx.fillRect(0, 152, VW, 44);
        ctx.fillStyle = '#47403c';
        ctx.fillRect(0, 192, VW, VH - 192);

        // Cozy house
        ctx.fillStyle = '#a6422e';
        ctx.fillRect(68, 92, 134, 22);
        ctx.fillStyle = '#c75942';
        ctx.fillRect(76, 80, 118, 14);
        ctx.fillStyle = '#f5e4be';
        ctx.fillRect(80, 114, 110, 76);
        ctx.fillStyle = '#7d4926';
        ctx.fillRect(122, 142, 26, 48);
        ctx.fillStyle = '#ffe07a';
        ctx.fillRect(92, 130, 22, 20);
        ctx.fillRect(156, 130, 22, 20);

        // Repaired scooty parked safely by the house
        ctx.fillStyle = '#1f1a18';
        ctx.fillRect(236, 192, 14, 14);
        ctx.fillRect(272, 192, 14, 14);
        ctx.fillStyle = '#d94f3d';
        ctx.fillRect(234, 180, 38, 14);
        ctx.fillStyle = '#3d2618';
        ctx.fillRect(238, 176, 20, 6);
        ctx.fillStyle = '#d94f3d';
        ctx.fillRect(272, 166, 10, 26);
        ctx.fillStyle = '#fff2b2';
        ctx.fillRect(278, 168, 6, 6);

        // Character stepping away toward house
        const px = beat === 'ARRIVAL' ? Math.max(170, 232 - t * 20) : 170;
        drawTopDownPlayer(
          ctx,
          px,
          198,
          beat === 'PHONE_CALL' ? 'down' : 'left',
          beat === 'PHONE_CALL' ? 'thinking' : 'relieved',
          t,
        );
      }

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [beat]);

  return (
    <div className="relative h-screen w-screen bg-[#090f24] flex items-center justify-center overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        width={VW * RENDER_SCALE}
        height={VH * RENDER_SCALE}
        className="pixel-canvas w-full h-full object-contain max-w-full max-h-full"
      />

      {/* Beat 1: Homecoming Arrival */}
      {beat === 'ARRIVAL' && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-lg text-center">
          <div className="pixel-card rounded-2xl px-6 py-4 animate-bubble">
            <p className="font-pixel text-[9px] text-[#2e7d32] mb-1">HOME AGAIN</p>
            <p className="font-retro text-2xl sm:text-3xl text-[#3d2618]">
              &ldquo;Finally! My scooty is back. What a journey this has been!&rdquo;
            </p>
          </div>
        </div>
      )}

      {/* Beat 2: Unexpected Phone Call */}
      {beat === 'PHONE_CALL' && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-lg animate-bubble">
          <div className="pixel-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-[#b84c35] font-pixel text-[9px] mb-2">
              <Phone className="w-3.5 h-3.5" />
              <span>{callStep === 0 ? 'UNKNOWN CALLER · RINGING...' : 'YOU'}</span>
            </div>
            <p className="font-retro text-2xl sm:text-3xl text-[#2b1a10]">
              {callStep === 0
                ? '"Hey! Are you free next weekend? We have something interesting planned..."'
                : '"Wait... another trip?"'}
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  topDownAudio.playSwitch();
                  if (callStep === 0) setCallStep(1);
                  else setBeat('FADE');
                }}
                className="pixel-btn px-5 py-2 rounded-lg bg-[#f5b841] font-pixel text-[9px] text-[#2b1a10]"
              >
                {callStep === 0 ? 'ANSWER →' : 'CONTINUE →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Beat 2.5: Fade to Black */}
      {beat === 'FADE' && (
        <div className="fixed inset-0 z-40 bg-black transition-opacity duration-1000 opacity-100" />
      )}

      {/* Beat 3: Chapter 1 Complete Screen */}
      {beat === 'CHAPTER_COMPLETE' && (
        <div className="fixed inset-0 z-40 bg-[#1a120d]/95 flex items-center justify-center p-4">
          <div className="pixel-card max-w-lg w-full rounded-2xl p-6 sm:p-8 text-center animate-bubble">
            <p className="font-pixel text-[10px] text-[#2e7d32] tracking-widest">
              THANK YOU FOR PLAYING
            </p>
            <h1 className="font-pixel text-xl sm:text-2xl text-[#3d2618] mt-3 leading-relaxed">
              CHAPTER 1 COMPLETE
            </h1>
            <p className="font-retro text-2xl text-[#6e4b30] mt-2">
              &ldquo;One journey ends. Another adventure awaits.&rdquo;
            </p>

            <div className="mt-5 text-left space-y-1.5 bg-[#f2e2c2] border-2 border-[#3d2618] rounded-xl p-4">
              {RECAP_ITEMS.map((line) => (
                <p key={line} className="font-retro text-xl text-[#3d2618]">
                  • {line}
                </p>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="pixel-btn px-5 py-3 rounded-xl bg-[#fff4dc] text-[#3d2618] font-pixel text-[9px] inline-flex items-center gap-1.5"
              >
                <MessageSquareHeart className="w-3.5 h-3.5 text-[#b84c35]" />
                FEEDBACK
              </button>
              <button
                type="button"
                onClick={() => setBeat('TEASER')}
                className="pixel-btn px-7 py-3 rounded-xl bg-[#f5b841] hover:bg-[#ffc959] text-[#2b1a10] font-pixel text-[10px]"
              >
                NEXT →
              </button>
            </div>
          </div>
        </div>
      )}

      {feedbackOpen && (
        <PlayerFeedbackModal
          defaultName={playerName}
          onClose={() => setFeedbackOpen(false)}
        />
      )}

      {/* Beat 4: Atmospheric Chapter 2 Teaser */}
      {beat === 'TEASER' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl border-4 border-[#f5d47a] bg-[#0f172a]/82 backdrop-blur-sm p-7 text-center animate-bubble shadow-2xl">
            <div className="inline-flex items-center gap-2 text-[#fde047] font-pixel text-[10px] tracking-widest mb-3">
              <Sparkles className="w-4 h-4" />
              <span>COMING SOON...</span>
            </div>
            <h1 className="font-pixel text-lg sm:text-xl text-[#fff6e5] leading-relaxed">
              CHAPTER 2 – A NEW ADVENTURE
            </h1>
            <p className="font-retro text-2xl text-[#cbd5e1] mt-4 leading-snug">
              &ldquo;A new destination. New people. Unexpected situations. And a journey full of surprises.&rdquo;
            </p>
            <p className="font-retro text-2xl text-[#fde047] mt-4 italic">
              Where will the road take him next?
            </p>
            <button
              type="button"
              onClick={onReturnMap}
              className="mt-7 pixel-btn px-6 py-3 rounded-xl bg-[#fff4dc] text-[#2b1a10] font-pixel text-[9px]"
            >
              ← BACK TO JOURNEY MAP
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
