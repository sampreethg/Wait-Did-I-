import { Lock, Play } from 'lucide-react';
import { useState } from 'react';
import { BusJourneyGame } from './topdown/BusJourneyGame';
import { HotelCheckoutGame } from './topdown/HotelCheckoutGame';
import { ScootyBreakdownGame } from './topdown/ScootyBreakdownGame';
import { TopDownGame } from './topdown/TopDownGame';

const PROG_KEY = 'wait-did-i-story-prog-v1';

interface StoryProgress {
  l1Done: boolean;
  l2Done: boolean;
  l3Done?: boolean;
  l4Done?: boolean;
}

function loadProg(): StoryProgress {
  try {
    const raw = localStorage.getItem(PROG_KEY);
    if (raw) return JSON.parse(raw) as StoryProgress;
  } catch {
    // ignore
  }
  return { l1Done: false, l2Done: false, l3Done: false, l4Done: false };
}

function saveProg(p: StoryProgress) {
  try {
    localStorage.setItem(PROG_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

export function App() {
  const [view, setView] = useState<'MAP' | 'L1' | 'L2' | 'L3' | 'L4'>('L1');
  const [prog, setProg] = useState<StoryProgress>(loadProg);

  const markDone = (key: keyof StoryProgress) => {
    setProg((prev) => {
      const next = { ...prev, [key]: true };
      saveProg(next);
      return next;
    });
  };

  if (view === 'L1') {
    return (
      <TopDownGame
        onLevelComplete={() => markDone('l1Done')}
        onNextLevel={() => setView('L2')}
        onJourneyMap={() => setView('MAP')}
      />
    );
  }

  if (view === 'L2') {
    return (
      <HotelCheckoutGame
        onLevelComplete={() => markDone('l2Done')}
        onReturnMenu={() => setView('MAP')}
      />
    );
  }

  if (view === 'L3') {
    return (
      <ScootyBreakdownGame
        onLevelComplete={() => markDone('l3Done')}
        onReturnMenu={() => setView('MAP')}
      />
    );
  }

  if (view === 'L4') {
    return (
      <BusJourneyGame
        onLevelComplete={() => markDone('l4Done')}
        onReturnMenu={() => setView('MAP')}
      />
    );
  }

  return (
    <div className="h-screen w-screen bg-[#26170e] flex items-center justify-center p-4">
      <div className="pixel-card max-w-4xl w-full rounded-2xl p-6 sm:p-8 text-center animate-bubble">
        <p className="font-pixel text-[10px] text-[#b84c35]">WAIT, DID I? · JOURNEY MAP</p>
        <h1 className="font-pixel text-xl sm:text-2xl text-[#3d2618] mt-2">
          Your Trip Story
        </h1>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-left">
          {/* Level 1 */}
          <button
            type="button"
            onClick={() => setView('L1')}
            className="pixel-btn rounded-xl p-4 bg-[#fff4dc] text-[#3d2618] flex flex-col justify-between gap-3"
          >
            <div>
              <span className="font-pixel text-[8px] text-[#b84c35]">
                LVL 01 {prog.l1Done ? '· DONE' : ''}
              </span>
              <p className="font-retro text-2xl font-bold mt-1 leading-tight">
                Leaving Home
              </p>
            </div>
            <span className="inline-flex items-center gap-1 font-pixel text-[8px] text-[#2e7d32]">
              <Play className="w-3 h-3 fill-current" /> PLAY
            </span>
          </button>

          {/* Level 2 */}
          <button
            type="button"
            disabled={!prog.l1Done}
            onClick={() => setView('L2')}
            className={`pixel-btn rounded-xl p-4 flex flex-col justify-between gap-3 ${
              prog.l1Done
                ? 'bg-[#e0f2fe] text-[#1e3a5f]'
                : 'bg-[#d6ccc2] text-[#6b5c50] opacity-70 cursor-not-allowed'
            }`}
          >
            <div>
              <span className="font-pixel text-[8px]">
                LVL 02 {prog.l2Done ? '· DONE' : ''}
              </span>
              <p className="font-retro text-2xl font-bold mt-1 leading-tight">
                Hotel Checkout
              </p>
            </div>
            {prog.l1Done ? (
              <span className="inline-flex items-center gap-1 font-pixel text-[8px] text-[#0369a1]">
                <Play className="w-3 h-3 fill-current" /> PLAY
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-pixel text-[8px]">
                <Lock className="w-3 h-3" /> LVL 1
              </span>
            )}
          </button>

          {/* Level 3 */}
          <button
            type="button"
            disabled={!prog.l2Done}
            onClick={() => setView('L3')}
            className={`pixel-btn rounded-xl p-4 flex flex-col justify-between gap-3 ${
              prog.l2Done
                ? 'bg-[#fef3c7] text-[#78350f]'
                : 'bg-[#d6ccc2] text-[#6b5c50] opacity-70 cursor-not-allowed'
            }`}
          >
            <div>
              <span className="font-pixel text-[8px]">
                LVL 03 {prog.l3Done ? '· DONE' : ''}
              </span>
              <p className="font-retro text-2xl font-bold mt-1 leading-tight">
                Scooty Breakdown
              </p>
            </div>
            {prog.l2Done ? (
              <span className="inline-flex items-center gap-1 font-pixel text-[8px] text-[#b45309]">
                <Play className="w-3 h-3 fill-current" /> PLAY
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-pixel text-[8px]">
                <Lock className="w-3 h-3" /> LVL 2
              </span>
            )}
          </button>

          {/* Level 4 */}
          <button
            type="button"
            disabled={!prog.l3Done}
            onClick={() => setView('L4')}
            className={`pixel-btn rounded-xl p-4 flex flex-col justify-between gap-3 ${
              prog.l3Done
                ? 'bg-[#dbeafe] text-[#1e3a8a]'
                : 'bg-[#d6ccc2] text-[#6b5c50] opacity-70 cursor-not-allowed'
            }`}
          >
            <div>
              <span className="font-pixel text-[8px]">
                LVL 04 {prog.l4Done ? '· DONE' : ''}
              </span>
              <p className="font-retro text-2xl font-bold mt-1 leading-tight">
                Bus Journey
              </p>
            </div>
            {prog.l3Done ? (
              <span className="inline-flex items-center gap-1 font-pixel text-[8px] text-[#1d4ed8]">
                <Play className="w-3 h-3 fill-current" /> PLAY
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-pixel text-[8px]">
                <Lock className="w-3 h-3" /> LVL 3
              </span>
            )}
          </button>

          {/* Level 5 */}
          <div className="rounded-xl p-4 border-[3px] border-[#3d2618] bg-[#c7bfb5] text-[#574d44] opacity-70 flex flex-col justify-between gap-3">
            <div>
              <span className="font-pixel text-[8px]">LVL 05</span>
              <p className="font-retro text-2xl font-bold mt-1 leading-tight">
                Home Again
              </p>
            </div>
            <span className="inline-flex items-center gap-1 font-pixel text-[8px]">
              <Lock className="w-3 h-3" /> {prog.l4Done ? 'UNLOCKED' : 'LOCKED'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
