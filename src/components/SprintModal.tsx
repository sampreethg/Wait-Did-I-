import { AlertTriangle, CheckCircle2, MoveHorizontal, RotateCcw } from 'lucide-react';
import { Scene2D } from '../scene/Scene2D';
import type { LevelConfig, ObjectState, StatefulObject } from '../types/game';

interface SprintModalProps {
  level: LevelConfig;
  runId: number;
  object: StatefulObject;
  actualState: ObjectState;
  objectStates: Record<string, ObjectState>;
  reducedMotion: boolean;
  onDone: () => void;
}

export function SprintModal({
  level,
  runId,
  object,
  actualState,
  objectStates,
  reducedMotion,
  onDone,
}: SprintModalProps) {
  const isUnsafe = actualState === 'UNSAFE';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="w-full max-w-2xl rounded-3xl glass-panel overflow-hidden animate-card-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-700/60">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl ${
                isUnsafe
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}
            >
              {isUnsafe ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                Sprint-Back Inspection (-15s)
              </p>
              <h2
                className="text-xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {object.label}
              </h2>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full font-mono text-xs font-semibold uppercase tracking-wider border ${
              isUnsafe
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
            }`}
          >
            {isUnsafe ? 'Actually UNSAFE' : 'Already SAFE'}
          </span>
        </div>

        {/* Dedicated 2D Close-Up Viewport */}
        <div className="relative h-72 sm:h-80 w-full bg-slate-900">
          <Scene2D
            level={level}
            phase="OBSERVE"
            runId={runId}
            objectStates={objectStates}
            stressMeter={0}
            reducedMotion={reducedMotion}
            focusObjectId={object.id}
          />
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur text-[11px] text-slate-300 border border-slate-700/60 pointer-events-none">
            <MoveHorizontal className="w-3.5 h-3.5 text-amber-400" />
            Drag to pan close-up
          </div>
        </div>

        {/* Footer Explanation */}
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-white">
              {isUnsafe ? object.unsafeLabel : object.safeLabel}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {isUnsafe
                ? 'Good catch—sprinting back confirmed a real hazard and averted a Critical Failure.'
                : 'Paranoia penalty applied: this was already safe. Streak reset and extra stress added.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onDone}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Back to Street
          </button>
        </div>
      </div>
    </div>
  );
}
