/**
 * Lightweight OpenGame / OpenDesign Tier-1 Game SDK integration.
 * Uses native window.OpenDesignGameSDK when hosted inside OpenGame Studio,
 * and falls back cleanly to localStorage and no-op lifecycle hooks standalone.
 */
export interface OpenGameTuning {
  observeSecondsScale: number;
  stressRampRate: number;
  sprintPenaltySeconds: number;
  unsafeProbability: number;
}

export const DEFAULT_TUNING: OpenGameTuning = {
  observeSecondsScale: 1.0,
  stressRampRate: 2.15,
  sprintPenaltySeconds: 15,
  unsafeProbability: 0.48,
};

interface HostSDK {
  init?: () => Promise<void> | void;
  storage?: {
    getJson?: (key: string) => Promise<unknown>;
    setJson?: (key: string, value: unknown) => Promise<void>;
  };
  lifecycle?: {
    firstFrameReady?: () => void;
    ready?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
  };
  platform?: {
    onAudioChange?: (cb: (muted: boolean) => void) => void;
    onPauseChange?: (cb: (paused: boolean) => void) => void;
  };
}

function getHostSDK(): HostSDK | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { OpenDesignGameSDK?: HostSDK }).OpenDesignGameSDK;
}

export const opengameBridge = {
  init() {
    try {
      void getHostSDK()?.init?.();
    } catch {
      // ignore
    }
  },
  firstFrameReady() {
    try {
      getHostSDK()?.lifecycle?.firstFrameReady?.();
    } catch {
      // ignore
    }
  },
  ready() {
    try {
      getHostSDK()?.lifecycle?.ready?.();
    } catch {
      // ignore
    }
  },
  gameplayStart() {
    try {
      getHostSDK()?.lifecycle?.gameplayStart?.();
    } catch {
      // ignore
    }
  },
  gameplayStop() {
    try {
      getHostSDK()?.lifecycle?.gameplayStop?.();
    } catch {
      // ignore
    }
  },
  onAudioChange(cb: (muted: boolean) => void) {
    try {
      getHostSDK()?.platform?.onAudioChange?.(cb);
    } catch {
      // ignore
    }
  },
  getJson<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  setJson(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      void getHostSDK()?.storage?.setJson?.(key, value);
    } catch {
      // ignore
    }
  },
};

export interface RenderStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  entities: number;
  tick: number;
}

export const liveRenderStats: RenderStats = {
  fps: 60,
  drawCalls: 0,
  triangles: 0,
  entities: 0,
  tick: 0,
};
