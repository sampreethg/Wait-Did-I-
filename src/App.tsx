import { Lock, MessageSquareHeart, Play } from 'lucide-react';
import { useState } from 'react';
import { BusJourneyGame } from './topdown/BusJourneyGame';
import { Chapter1Ending } from './topdown/Chapter1Ending';
import { HomeAgainGame } from './topdown/HomeAgainGame';
import { HotelCheckoutGame } from './topdown/HotelCheckoutGame';
import { PlayerFeedbackModal } from './topdown/PlayerFeedbackModal';
import {
  loadStoredRegistration,
  PlayerRegistrationModal,
} from './topdown/PlayerRegistrationModal';
import { ScootyBreakdownGame } from './topdown/ScootyBreakdownGame';
import { ScootyPickupGame } from './topdown/ScootyPickupGame';
import { TopDownGame } from './topdown/TopDownGame';

const PROG_KEY = 'wait-did-i-story-prog-v1';

interface StoryProgress {
  l1Done: boolean;
  l2Done: boolean;
  l3Done?: boolean;
  l4Done?: boolean;
  l5Done?: boolean;
  l6Done?: boolean;
}

type LevelView = 'MAP' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'ENDING';

function loadProg(): StoryProgress {
  try {
    const raw = localStorage.getItem(PROG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoryProgress>;
      return {
        l1Done: Boolean(parsed.l1Done),
        l2Done: Boolean(parsed.l2Done),
        l3Done: Boolean(parsed.l3Done),
        l4Done: Boolean(parsed.l4Done),
        l5Done: Boolean(parsed.l5Done),
        l6Done: Boolean(parsed.l6Done),
      };
    }
  } catch {
    // ignore
  }
  return {
    l1Done: false,
    l2Done: false,
    l3Done: false,
    l4Done: false,
    l5Done: false,
    l6Done: false,
  };
}

function saveProg(p: StoryProgress) {
  try {
    localStorage.setItem(PROG_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

export function isStoryLevelUnlocked(
  level: Exclude<LevelView, 'MAP'>,
  prog: StoryProgress,
): boolean {
  switch (level) {
    case 'L1':
      return true;
    case 'L2':
      return Boolean(prog.l1Done);
    case 'L3':
      return Boolean(prog.l1Done && prog.l2Done);
    case 'L4':
      return Boolean(prog.l1Done && prog.l2Done && prog.l3Done);
    case 'L5':
      return Boolean(prog.l1Done && prog.l2Done && prog.l3Done && prog.l4Done);
    case 'L6':
      return Boolean(
        prog.l1Done && prog.l2Done && prog.l3Done && prog.l4Done && prog.l5Done,
      );
    case 'ENDING':
      return Boolean(
        prog.l1Done &&
          prog.l2Done &&
          prog.l3Done &&
          prog.l4Done &&
          prog.l5Done &&
          prog.l6Done,
      );
  }
}

export function App() {
  const [regInfo, setRegInfo] = useState(() => loadStoredRegistration());
  const [guestMode, setGuestMode] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [view, setView] = useState<LevelView>('L1');
  const [prog, setProg] = useState<StoryProgress>(loadProg);
  const [lockNotice, setLockNotice] = useState<string | null>(null);

  if (!regInfo.registered && !guestMode) {
    return (
      <PlayerRegistrationModal
        onComplete={(playerName, isGuest) => {
          if (isGuest) {
            setGuestMode(true);
          } else {
            setRegInfo({ registered: true, playerName });
          }
        }}
      />
    );
  }

  const showLockMessage = () => {
    setLockNotice('Complete the previous level to unlock this level.');
    window.setTimeout(() => setLockNotice(null), 2600);
  };

  /**
   * Single guarded navigation gate: every level switch checks strict sequential unlock.
   */
  const navigateTo = (target: LevelView, overrideProg?: StoryProgress) => {
    const checkProg = overrideProg ?? prog;
    if (target !== 'MAP' && !isStoryLevelUnlocked(target, checkProg)) {
      showLockMessage();
      return;
    }
    setLockNotice(null);
    setView(target);
  };

  const markDone = (key: keyof StoryProgress): StoryProgress => {
    const next: StoryProgress = { ...prog, [key]: true };
    setProg(next);
    saveProg(next);
    return next;
  };

  const completedCount = [
    prog.l1Done,
    prog.l2Done,
    prog.l3Done,
    prog.l4Done,
    prog.l5Done,
    prog.l6Done,
  ].filter(Boolean).length;

  // Enforce guard even if state somehow pointed at a locked level
  const safeView: LevelView =
    view !== 'MAP' && !isStoryLevelUnlocked(view, prog) ? 'MAP' : view;

  if (safeView === 'L1') {
    return (
      <TopDownGame
        onLevelComplete={() => markDone('l1Done')}
        onNextLevel={() => {
          const updated = markDone('l1Done');
          navigateTo('L2', updated);
        }}
        onJourneyMap={() => navigateTo('MAP')}
      />
    );
  }

  if (safeView === 'L2') {
    return (
      <HotelCheckoutGame
        onLevelComplete={() => markDone('l2Done')}
        onReturnMenu={() => navigateTo('MAP')}
      />
    );
  }

  if (safeView === 'L3') {
    return (
      <ScootyBreakdownGame
        onLevelComplete={() => markDone('l3Done')}
        onReturnMenu={() => navigateTo('MAP')}
      />
    );
  }

  if (safeView === 'L4') {
    return (
      <BusJourneyGame
        onLevelComplete={() => markDone('l4Done')}
        onReturnMenu={() => navigateTo('MAP')}
      />
    );
  }

  if (safeView === 'L5') {
    return (
      <HomeAgainGame
        onLevelComplete={() => markDone('l5Done')}
        onReturnMenu={() => navigateTo('MAP')}
      />
    );
  }

  if (safeView === 'L6') {
    return (
      <ScootyPickupGame
        onLevelComplete={() => markDone('l6Done')}
        onReturnMenu={() => {
          const done = Boolean(prog.l6Done);
          if (done) navigateTo('ENDING');
          else navigateTo('MAP');
        }}
      />
    );
  }

  if (safeView === 'ENDING') {
    return (
      <Chapter1Ending
        playerName={regInfo.playerName}
        onReturnMap={() => navigateTo('MAP')}
      />
    );
  }

  const cards: {
    id: Exclude<LevelView, 'MAP'>;
    num: string;
    title: string;
    done: boolean;
    activeClass: string;
  }[] = [
    {
      id: 'L1',
      num: 'LVL 01',
      title: 'Leaving Home',
      done: Boolean(prog.l1Done),
      activeClass: 'bg-[#fff4dc] text-[#3d2618]',
    },
    {
      id: 'L2',
      num: 'LVL 02',
      title: 'Hotel Checkout',
      done: Boolean(prog.l2Done),
      activeClass: 'bg-[#e0f2fe] text-[#1e3a5f]',
    },
    {
      id: 'L3',
      num: 'LVL 03',
      title: 'Scooty Breakdown',
      done: Boolean(prog.l3Done),
      activeClass: 'bg-[#fef3c7] text-[#78350f]',
    },
    {
      id: 'L4',
      num: 'LVL 04',
      title: 'Bus Journey',
      done: Boolean(prog.l4Done),
      activeClass: 'bg-[#dbeafe] text-[#1e3a8a]',
    },
    {
      id: 'L5',
      num: 'LVL 05',
      title: 'Home Again',
      done: Boolean(prog.l5Done),
      activeClass: 'bg-[#dcfce7] text-[#14532d]',
    },
    {
      id: 'L6',
      num: 'LVL 06',
      title: 'Scooty Back',
      done: Boolean(prog.l6Done),
      activeClass: 'bg-[#fde68a] text-[#78350f]',
    },
  ];

  return (
    <div className="h-screen w-screen bg-[#26170e] flex items-center justify-center p-4">
      <div className="pixel-card max-w-5xl w-full rounded-2xl p-6 sm:p-8 text-center animate-bubble">
        <p className="font-pixel text-[10px] text-[#b84c35]">
          WAIT, DID I? · JOURNEY MAP · {completedCount}/6 COMPLETED
        </p>
        <h1 className="font-pixel text-xl sm:text-2xl text-[#3d2618] mt-2">
          Your Trip Story
        </h1>

        {lockNotice && (
          <div className="mt-4 inline-block px-4 py-2 rounded-lg bg-[#3d2618] text-[#ffe07a] border-2 border-[#ffe07a] font-retro text-xl animate-bubble">
            {lockNotice}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-left">
          {cards.map((c) => {
            const unlocked = isStoryLevelUnlocked(c.id, prog);
            return (
              <button
                key={c.id}
                type="button"
                aria-disabled={!unlocked}
                onClick={() => navigateTo(c.id)}
                className={`pixel-btn rounded-xl p-4 flex flex-col justify-between gap-3 ${
                  unlocked
                    ? c.activeClass
                    : 'bg-[#d6ccc2] text-[#6b5c50] opacity-75 cursor-not-allowed'
                }`}
              >
                <div>
                  <span className="font-pixel text-[8px]">
                    {c.num} {c.done ? '· DONE' : ''}
                  </span>
                  <p className="font-retro text-2xl font-bold mt-1 leading-tight">
                    {c.title}
                  </p>
                </div>
                {unlocked ? (
                  <span className="inline-flex items-center gap-1 font-pixel text-[8px] text-[#15803d]">
                    <Play className="w-3 h-3 fill-current" /> PLAY
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-pixel text-[8px]">
                    <Lock className="w-3 h-3" /> LOCKED
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-5 font-retro text-lg text-[#6e4b30]">
          {prog.l6Done
            ? 'Chapter 1 Complete! Chapter 2 — Coming Soon...'
            : 'Complete all 6 levels to finish Chapter 1.'}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-3">
          {prog.l6Done && (
            <button
              type="button"
              onClick={() => navigateTo('ENDING')}
              className="pixel-btn px-5 py-2 rounded-xl bg-[#f5b841] font-pixel text-[9px] text-[#2b1a10]"
            >
              REPLAY CHAPTER 1 ENDING
            </button>
          )}
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="pixel-btn px-5 py-2 rounded-xl bg-[#fff4dc] font-pixel text-[9px] text-[#3d2618] inline-flex items-center gap-1.5"
          >
            <MessageSquareHeart className="w-3.5 h-3.5 text-[#b84c35]" />
            SEND FEEDBACK
          </button>
        </div>
      </div>

      {feedbackOpen && (
        <PlayerFeedbackModal
          defaultName={regInfo.playerName}
          onClose={() => setFeedbackOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
