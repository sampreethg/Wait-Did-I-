# Project Log — "Wait, Did I?" (`c:\game`)

**Date:** 2026-12-22  
**Live Dev Server:** `http://localhost:5174/` (Vite 8)  
**Latest Active Entry:** `src/App.tsx` → `src/topdown/TopDownGame.tsx`

---

## 1. Tech Stack
- **Framework:** React 19 + TypeScript 7 + Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Rendering (current active build):** HTML5 Canvas 2D (`480×270` virtual world rendered at **2× crisp internal resolution: `960×540`**, `image-rendering: pixelated`)
- **Audio:** Procedural Web Audio API synthesizer (`src/topdown/audio.ts`) with mute & volume controls
- **Typography:** Google Fonts (`Press Start 2P` + `VT323`)
- **Icons:** `lucide-react`

---

## 2. Chronological Development Log

### Phase 1 — Initial Scaffold & 3D Diorama Prototype
- Scaffolded Vite + React + TypeScript + Tailwind CSS v4 in `c:\game` (`npm install three @types/three lucide-react tailwindcss @tailwindcss/vite`).
- Created validated JSON level schema (`src/data/levels.json`, `src/data/validateLevels.ts`, `src/types/game.ts`).
- Built Three.js procedural 3D dioramas (`src/scene/dioramaBuilder.ts`, `src/scene/Scene3D.tsx`), explicit FSM (`src/hooks/useGameFSM.ts`), sequential level locking (`localStorage`), Web Audio SFX (`src/audio/soundEngine.ts`), and UI overlays (`TitleOverlay.tsx`, `SprintModal.tsx`, `DebriefOverlay.tsx`).
- Fixed `favicon.ico` 404 (inline SVG favicon) and Three.js `PCFSoftShadowMap` → `PCFShadowMap` deprecation warning.
- **Build Result:** Passed (`tsc -b && vite build`, `842 kB` JS).

### Phase 2 — OpenGame (`nexu-io/opengame`) Integration
- Full `main` clone reset over the network due to repo size; cloned the official lightweight `skills` branch to `c:\opengame-skills`.
- Added OpenGame runtime contract (`src/utils/opengameBridge.ts`, `public/tuning.json`, `window.__omGame` hook with `getState`, `getStats`, `sendAction`, `runSelfTests`, and live `tuning`).
- Added dual-layer procedural ambient tension drone in `src/audio/soundEngine.ts`.
- **Verification:** `npm run build` passed (`1.53s`), `window.__omGame.runSelfTests()` → `ok: true` (5/5), `0` console errors.

### Phase 3 — 2D SVG Conversion & Retention Features
- Replaced active viewport with crisp inline 2D SVG scenes (`src/scene/Scene2D.tsx`), dropping bundle size from `846 kB` → `301 kB`.
- Added long-session retention systems: **Endless Panic** mode, **Daily Challenge Seed**, **Double Down (2×) bet**, **Quick Recall bonus**, **Career Stats & 8 Achievements** (`src/data/achievements.ts`), camera shutter flash, and keyboard shortcuts (`A/D`, `B`, `S`, `H`, `Enter`).
- Generated all **50 everyday scenarios** across 5 chapters into `src/data/levels.json` with a chaptered picker modal (`TitleOverlay.tsx`).
- Redesigned bespoke illustrated Level 1 bedroom SVG (*"Ironing before college"*) and restarted Vite with `--force` to flush transform cache.
- **Verification:** `npm run build` passed, `0` console errors, `window.__omGame.runSelfTests()` → `ok: true` (`50 levels loaded`).

### Phase 4 — Side-View Pixel-Art Level 1 Prototype (`src/game/`)
- Built cozy retro pixel-art side-view **Level 1: Leaving Home for a Trip** (`src/game/types.ts`, `objects.ts`, `pixelDraw.ts`, `audio.ts`, `Level1Game.tsx`).
- Implemented `MENU → OBSERVE → LEAVE_HOME → INTERROGATE → DECIDE → U_TURN → FIX_HAZARD → RETURN_LOCK → LEVEL_COMPLETE` (+ `GAME_OVER_TIME`), 6 household objects, 11 character moods, scooter scene, and U-turn mechanic.
- **Verification:** `npm run build` passed (`294ms`), `window.__level1.runSelfTests()` → `ok: true` (4/4), `0` console errors.

### Phase 5 — Top-Down 5-Room Exploration Game (`src/topdown/`) *(Current Active Game)*
- Built continuous `720×480` **5-room connected house** (**Bedroom, Bathroom, Kitchen, Living Room, Entrance**) with separate-axis AABB sliding collisions (`collision.ts`), **4 animated physical hinged doors** (`door_bedroom`, `door_bathroom`, `door_kitchen`, `door_main`), and **6 household objects** (`stove`, `window`, `tap`, `iron`, `light`, `door_main`).
- Implemented normalized 8-directional + diagonal movement (`WASD` / `Arrow Keys`), physical `E` interaction for doors and objects, distance-attenuated water drip & stove crackle audio clues (`audio.ts`), dynamic bedroom lighting synced to the wall switch, connected exit/lock cutscene, scooter `INTERROGATE` thought bubble (`SAFE` / `UNSAFE`), and U-turn return-home fixing loop.
- **Verification:** `npm run build` passed (`251ms`), diagonal movement verified (`x: 420→455, y: 392→357`), `window.__topdown.runSelfTests()` → `ok: true` (4/4), `0` console errors.

### Phase 6 — Smart Object Discovery, Discovery Journal & Hints
- Upgraded object pixel-art silhouettes, added contextual inspection panel (`room`, `name`, current condition, action button), **Discovery Journal (`J` / Notebook button)** showing only discovered items, and gentle 18s idle room-level hints.
- **Verification:** `npm run build` passed (`464ms`), `0` console errors.

### Phase 7 — Removed All Floating `"E"` Indicators
- Completely removed `drawProximityHint` from `src/topdown/drawTopDown.ts` and `hintTargetRef` tracking from `src/topdown/TopDownGame.tsx` without adding any replacement icon.
- **Verification:** `npm run build` passed (`790ms`), `0` errors.

### Phase 8 — 2× Crisp Visual Quality Upgrade (`960×540`)
- Doubled internal canvas resolution to **`960×540`** (`RENDER_SCALE = 2`) with integer-snapped camera translation.
- Added multi-tone wood plank textures with grain & nail dots, glazed ceramic checkerboard tiles, ornate fringed living room rug, bedroom tassel rug, ambient occlusion wall shadows, grounded furniture shadows, richer furniture/object details, shaded 4-directional character sprite, and enhanced golden-hour outdoor scooter scene (radial sun glow, layered hills, picket fence caps, headlight beam).
- **Verification:** `npm run build` passed (`1.17s`), confirmed `canvas.width = 960, canvas.height = 540`, `0` console errors, `0` warnings.

---

## 3. Current Project Source Tree (`c:\game\src\`)
- **Active Top-Down Game (`src/topdown/`):**
  - `TopDownGame.tsx` — main loop, FSM, controls, HUD, contextual panel, Discovery Journal
  - `drawTopDown.ts` — `960×540` crisp pixel-art house, furniture, hinged doors, clues, 4-dir character, outdoor scooter scene
  - `houseMap.ts` — 5-room layout, wall/furniture collision rects, initial doors, 6 household objects
  - `collision.ts` — AABB sliding solver & dynamic door colliders
  - `audio.ts` — procedural Web Audio SFX & distance-attenuated clues
  - `types.ts` — TypeScript interfaces
- **Earlier Preserved Prototypes / Reference Modules:**
  - `src/game/` — side-view pixel-art Level 1 (`Level1Game.tsx`, `pixelDraw.ts`, `objects.ts`, `audio.ts`, `types.ts`)
  - `src/scene/` — `Scene2D.tsx`, `Scene3D.tsx`, `dioramaBuilder.ts`
  - `src/components/` — `TitleOverlay.tsx`, `SprintModal.tsx`, `DebriefOverlay.tsx`
  - `src/hooks/useGameFSM.ts` — 50-level FSM + Endless/Daily/Achievements
  - `src/data/` — `levels.json` (50 scenarios), `validateLevels.ts`, `achievements.ts`
  - `src/audio/soundEngine.ts`
  - `src/utils/opengameBridge.ts`
  - `src/types/game.ts`
- **Entry & Config:**
  - `src/App.tsx`, `src/main.tsx`, `src/index.css`, `index.html`, `public/tuning.json`

---

## 4. Controls (Current Top-Down Build)
- **`WASD` / `Arrow Keys`** — Move freely (including diagonal)
- **`E`** — Open/close physical doors, inspect/fix objects, confirm panel action, or exit via main door
- **`J`** — Open / close Discovery Journal
- **`1` / `2`** — Answer `SAFE` / `UNSAFE` during scooter interrogation
- **`P` / `Esc`** — Pause / Resume (or close panel)
- **`R`** — Restart Level 1
- **`M`** — Mute / Unmute audio
