import { useEffect, useMemo, useRef, useState } from 'react';
import type { GamePhase, LevelConfig, ObjectState, RunSnapshot, StatefulObject } from '../types/game';
import { liveRenderStats, opengameBridge } from '../utils/opengameBridge';

interface Scene2DProps {
  level: LevelConfig;
  phase: GamePhase;
  runId: number;
  objectStates: Record<string, ObjectState>;
  stressMeter: number;
  reducedMotion: boolean;
  onSnapshotCaptured?: (snapshot: RunSnapshot) => void;
  focusObjectId?: string | null;
  className?: string;
}

const VIEWBOX_W = 1000;
const VIEWBOX_H = 600;

interface FocusBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const LEVEL1_FOCUS_BOXES: Record<string, FocusBox> = {
  iron_plug: { x: 105, y: 245, w: 230, h: 185 },
  clothes_iron: { x: 290, y: 255, w: 320, h: 215 },
  collar_switch: { x: 675, y: 175, w: 210, h: 190 },
  room_fan: { x: 320, y: 10, w: 360, h: 195 },
};

/**
 * Handcrafted, ultra-clear illustrated 2D scene for Level 1: "Ironing before college".
 * Every stateful object lives inside a natural sunlit morning bedroom with unmistakable
 * SAFE vs UNSAFE silhouettes and zero text clutter during OBSERVE.
 */
function Level1IroningRoomSVG({
  states,
  tick,
}: {
  states: Record<string, ObjectState>;
  tick: number;
}) {
  const plugUnsafe = states.iron_plug === 'UNSAFE';
  const ironUnsafe = states.clothes_iron === 'UNSAFE';
  const switchUnsafe = states.collar_switch === 'UNSAFE';
  const fanUnsafe = states.room_fan === 'UNSAFE';

  const fanAngle = fanUnsafe ? (tick * 420) % 360 : 12;
  const sparkPulse = 0.55 + Math.abs(Math.sin(tick * 12)) * 0.45;
  const heatShift = (tick * 36) % 24;

  return (
    <g>
      <defs>
        <linearGradient id="l1Wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fdf6ea" />
          <stop offset="100%" stopColor="#efe2cc" />
        </linearGradient>
        <linearGradient id="l1Ceiling" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8dac3" />
          <stop offset="100%" stopColor="#f5ecdd" />
        </linearGradient>
        <linearGradient id="l1Floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c79563" />
          <stop offset="100%" stopColor="#a06e41" />
        </linearGradient>
        <linearGradient id="l1SunBeam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="l1Sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
        <radialGradient id="l1RedHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="l1AmberHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Room Architecture: Ceiling, Walls, Baseboard, Hardwood Floor */}
      <rect x="0" y="0" width="1000" height="82" fill="url(#l1Ceiling)" />
      <rect x="0" y="82" width="1000" height="350" fill="url(#l1Wall)" />
      <line x1="0" y1="82" x2="1000" y2="82" stroke="#d9c7ad" strokeWidth="4" />
      <rect x="0" y="416" width="1000" height="18" fill="#d6c4a8" />
      <rect x="0" y="434" width="1000" height="166" fill="url(#l1Floor)" />
      {[470, 508, 548, 584].map((y) => (
        <line key={y} x1="0" y1={y} x2="1000" y2={y} stroke="#8c5f35" strokeWidth="2" opacity="0.4" />
      ))}

      {/* Subtle diagonal morning sunlight ray from left window */}
      <polygon points="0,120 120,110 470,490 90,540" fill="url(#l1SunBeam)" />

      {/* Left Window (Decoy) */}
      <g transform="translate(18,108)">
        <rect width="104" height="142" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="4" />
        <rect x="10" y="10" width="84" height="122" fill="url(#l1Sky)" />
        <circle cx="38" cy="44" r="14" fill="#ffffff" opacity="0.88" />
        <circle cx="56" cy="40" r="18" fill="#ffffff" opacity="0.88" />
        <line x1="52" y1="10" x2="52" y2="132" stroke="#f8fafc" strokeWidth="4" />
        <line x1="10" y1="72" x2="94" y2="72" stroke="#f8fafc" strokeWidth="4" />
        {/* Soft curtain */}
        <path d="M98 4 Q112 72 94 146 L76 146 Q86 72 80 4 Z" fill="#fef3c7" opacity="0.92" />
      </g>

      {/* Wall Clock (Decoy) */}
      <g transform="translate(215,152)">
        <circle r="30" fill="#2c3545" />
        <circle r="24" fill="#fffdf8" />
        <line x1="0" y1="0" x2="0" y2="-14" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="0" y1="0" x2="12" y2="5" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
        <circle r="3" fill="#f59e0b" />
      </g>

      {/* Framed Minimalist Poster (Decoy) */}
      <g transform="translate(838,118)">
        <rect width="102" height="128" rx="4" fill="#4f3728" />
        <rect x="8" y="8" width="86" height="112" fill="#e07a5f" />
        <circle cx="51" cy="52" r="22" fill="#fde68a" />
        <path d="M8 94 Q51 64 94 94 L94 120 L8 120 Z" fill="#3d405b" />
      </g>

      {/* Woven Rug (Decoy) */}
      <rect x="265" y="486" width="460" height="86" rx="18" fill="#4b6b7a" />
      <rect x="285" y="498" width="420" height="62" rx="12" fill="#dfd2bc" />

      {/* College Desk & Backpack (Decoy, right side) */}
      <g transform="translate(822,318)">
        <rect width="150" height="16" rx="4" fill="#8d5e3a" />
        <rect x="12" y="16" width="12" height="118" fill="#6b4428" />
        <rect x="126" y="16" width="12" height="118" fill="#6b4428" />
        {/* Textbooks stack */}
        <rect x="22" y="-12" width="58" height="12" rx="2" fill="#3b82f6" />
        <rect x="28" y="-22" width="50" height="10" rx="2" fill="#f59e0b" />
        {/* Potted succulent */}
        <rect x="102" y="-20" width="28" height="20" rx="4" fill="#c46b45" />
        <circle cx="116" cy="-26" r="10" fill="#4d9a5a" />
        {/* Blue backpack resting under desk */}
        <rect x="40" y="68" width="64" height="66" rx="14" fill="#2563eb" stroke="#1e3a8a" strokeWidth="3" />
        <rect x="50" y="88" width="44" height="26" rx="6" fill="#3b82f6" />
        <rect x="64" y="96" width="16" height="5" rx="2" fill="#fbbf24" />
      </g>

      {/* Potted Monstera (Decoy, far left corner) */}
      <g transform="translate(64,412)">
        <path d="M-22 0 L22 0 L16 46 L-16 46 Z" fill="#c46b45" />
        <rect x="-26" y="-8" width="52" height="11" rx="4" fill="#ad5a38" />
        <path d="M0 -8 Q-34 -54 -14 -82 Q4 -48 0 -8" fill="#3f8a52" />
        <path d="M0 -8 Q34 -52 14 -80 Q0 -48 0 -8" fill="#2e6f40" />
      </g>

      {/* Ironing Board (Center Stage) */}
      <g>
        {/* Cross steel legs */}
        <line x1="348" y1="400" x2="548" y2="518" stroke="#64748b" strokeWidth="11" strokeLinecap="round" />
        <line x1="548" y1="400" x2="348" y2="518" stroke="#94a3b8" strokeWidth="11" strokeLinecap="round" />
        <rect x="336" y="514" width="26" height="9" rx="4" fill="#1e293b" />
        <rect x="534" y="514" width="26" height="9" rx="4" fill="#1e293b" />
        {/* Board padded cover */}
        <path
          d="M292 380 L578 380 Q624 388 578 404 L292 404 Q264 392 292 380 Z"
          fill="#e0f2fe"
          stroke="#64748b"
          strokeWidth="3.5"
        />
        {/* Crisp light stripes */}
        {[340, 390, 440, 490, 540].map((x) => (
          <line key={x} x1={x} y1="383" x2={x} y2="401" stroke="#bae6fd" strokeWidth="4" />
        ))}
        {/* Folded white college shirt */}
        <rect x="332" y="368" width="126" height="14" rx="5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2.5" />
      </g>

      {/* ================================================================
       * OBJECT 1: CEILING FAN (room_fan)
       * SAFE: Blades completely still, crisp dark wood
       * UNSAFE: Fast spinning blades + cyan motion rings & wind lines
       * ================================================================ */}
      <g id="obj-room_fan" transform="translate(500,66)">
        {/* Ceiling downrod */}
        <rect x="-8" y="-66" width="16" height="58" fill="#475569" />
        <rect x="-26" y="-66" width="52" height="12" rx="4" fill="#334155" />

        {/* Spinning motion blur rings when ON */}
        {fanUnsafe && (
          <g opacity="0.82">
            <ellipse cx="0" cy="14" rx="146" ry="26" fill="#38bdf8" opacity="0.16" />
            <ellipse
              cx="0"
              cy="14"
              rx="142"
              ry="24"
              fill="none"
              stroke="#0ea5e9"
              strokeWidth="4"
              strokeDasharray="34 22"
              strokeDashoffset={-tick * 160}
            />
            {/* Airflow swooshes beneath fan */}
            {[ -72, 0, 72 ].map((dx, i) => (
              <path
                key={dx}
                d={`M${dx - 16} ${54 + ((tick * 55 + i * 18) % 34)} Q${dx} ${66 + ((tick * 55 + i * 18) % 34)} ${dx + 16} ${54 + ((tick * 55 + i * 18) % 34)}`}
                fill="none"
                stroke="#0284c7"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.7"
              />
            ))}
          </g>
        )}

        {/* Fan blades */}
        <g transform="scale(1, 0.28)">
          <g transform={`rotate(${fanAngle})`}>
            {[0, 120, 240].map((rot) => (
              <g key={rot} transform={`rotate(${rot})`}>
                <rect
                  x="16"
                  y="-16"
                  width="124"
                  height="32"
                  rx="14"
                  fill={fanUnsafe ? '#92400e' : '#78350f'}
                  stroke="#451a03"
                  strokeWidth="4"
                />
              </g>
            ))}
          </g>
        </g>

        {/* Center motor hub */}
        <ellipse cx="0" cy="12" rx="34" ry="18" fill="#334155" stroke="#1e293b" strokeWidth="3" />
        <ellipse cx="0" cy="6" rx="22" ry="10" fill={fanUnsafe ? '#38bdf8' : '#94a3b8'} />
      </g>

      {/* ================================================================
       * OBJECT 2: IRON POWER PLUG (iron_plug)
       * SAFE: Pulled completely OUT of socket & dangling safely
       * UNSAFE: Plugged TIGHTLY IN with red/orange glow & sparks
       * ================================================================ */}
      <g id="obj-iron_plug" transform="translate(205,332)">
        {/* Wall outlet plate */}
        <rect x="-46" y="-50" width="92" height="100" rx="12" fill="#ffffff" stroke="#94a3b8" strokeWidth="4" />
        {/* Socket holes */}
        <rect x="-26" y="-26" width="52" height="52" rx="10" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2.5" />
        <circle cx="-11" cy="-6" r="5.5" fill="#1e293b" />
        <circle cx="11" cy="-6" r="5.5" fill="#1e293b" />
        <circle cx="0" cy="12" r="5" fill="#1e293b" />

        {/* Live power halo & indicator when plugged in */}
        {plugUnsafe && (
          <g>
            <circle cx="0" cy="0" r="64" fill="url(#l1AmberHalo)" opacity={sparkPulse} />
            <circle cx="28" cy="-34" r="6" fill="#ef4444" />
          </g>
        )}

        {/* Cord curving toward ironing board */}
        <path
          d={
            plugUnsafe
              ? 'M18 14 C75 45, 110 92, 196 42'
              : 'M72 34 C104 68, 128 84, 196 42'
          }
          fill="none"
          stroke={plugUnsafe ? '#dc2626' : '#334155'}
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Plug body */}
        <g transform={plugUnsafe ? 'translate(-22,-18)' : 'translate(48,18) rotate(28)'}>
          {!plugUnsafe && (
            <g>
              <line x1="-14" y1="8" x2="0" y2="8" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
              <line x1="-14" y1="26" x2="0" y2="26" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
            </g>
          )}
          <rect
            x="0"
            y="0"
            width="44"
            height="36"
            rx="8"
            fill={plugUnsafe ? '#dc2626' : '#475569'}
            stroke="#0f172a"
            strokeWidth="3"
          />
          <circle cx="22" cy="18" r="6" fill={plugUnsafe ? '#fef08a' : '#94a3b8'} />
        </g>

        {/* Little electric spark ticks when plugged in */}
        {plugUnsafe && (
          <g stroke="#f97316" strokeWidth="3.5" strokeLinecap="round" opacity={sparkPulse}>
            <line x1="-38" y1="-22" x2="-52" y2="-32" />
            <line x1="38" y1="-22" x2="52" y2="-32" />
            <line x1="0" y1="-44" x2="0" y2="-58" />
          </g>
        )}
      </g>

      {/* ================================================================
       * OBJECT 3: CLOTHES IRON (clothes_iron)
       * SAFE: Standing UPRIGHT on heel, cool slate/blue, no glow/steam
       * UNSAFE: Face-down FLAT on shirt, glowing RED LED, scorch & steam
       * ================================================================ */}
      <g id="obj-clothes_iron">
        {ironUnsafe && (
          <g>
            {/* Heat glow & scorch halo */}
            <ellipse cx="428" cy="368" rx="74" ry="26" fill="url(#l1RedHalo)" />
            <ellipse cx="412" cy="370" rx="48" ry="8" fill="#7c2d12" opacity="0.55" />
            {/* Animated rising heat/steam waves */}
            {[384, 412, 440].map((sx, i) => (
              <path
                key={sx}
                d={`M${sx} ${334 - ((heatShift + i * 7) % 24)} Q${sx - 8} ${318 - ((heatShift + i * 7) % 24)} ${sx} ${302 - ((heatShift + i * 7) % 24)}`}
                fill="none"
                stroke="#f97316"
                strokeWidth="4"
                strokeLinecap="round"
                opacity="0.82"
              />
            ))}
          </g>
        )}

        <g transform={ironUnsafe ? 'translate(362,326)' : 'translate(490,378) rotate(-84)'}>
          {/* Metallic soleplate */}
          <rect x="0" y="34" width="96" height="10" rx="3" fill={ironUnsafe ? '#fb923c' : '#94a3b8'} stroke="#334155" strokeWidth="2.5" />
          {/* Blue sculpted iron shell */}
          <path
            d="M4 34 L16 8 L64 8 Q88 12 94 34 Z"
            fill="#2563eb"
            stroke="#1e3a8a"
            strokeWidth="3"
          />
          {/* Handle arch */}
          <path
            d="M16 10 C22 -14, 62 -14, 68 8"
            fill="none"
            stroke="#1e293b"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Temperature dial */}
          <circle cx="48" cy="24" r="6.5" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
          {/* Pilot indicator LED */}
          <circle
            cx="72"
            cy="24"
            r="7"
            fill={ironUnsafe ? '#ef4444' : '#475569'}
            stroke="#0f172a"
            strokeWidth="2"
          />
        </g>
      </g>

      {/* ================================================================
       * OBJECT 4: WALL SWITCH (collar_switch)
       * SAFE: Rocker pushed DOWN (OFF), cool neutral slate
       * UNSAFE: Rocker pushed UP (ON), blazing RED LED indicator bar
       * ================================================================ */}
      <g id="obj-collar_switch" transform="translate(768,266)">
        {switchUnsafe && <circle cx="0" cy="0" r="68" fill="url(#l1RedHalo)" opacity={0.55} />}
        {/* Switch plate */}
        <rect x="-46" y="-60" width="92" height="120" rx="14" fill="#ffffff" stroke="#94a3b8" strokeWidth="4" />
        {/* Mounting screws */}
        <circle cx="0" cy="-46" r="4" fill="#cbd5e1" />
        <circle cx="0" cy="46" r="4" fill="#cbd5e1" />
        {/* Rocker housing */}
        <rect x="-26" y="-34" width="52" height="68" rx="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="3" />
        {/* Rocker toggle position */}
        <rect
          x="-20"
          y={switchUnsafe ? -28 : 4}
          width="40"
          height="26"
          rx="5"
          fill={switchUnsafe ? '#ef4444' : '#334155'}
        />
        {/* Crisp LED bar */}
        <rect
          x="-14"
          y={switchUnsafe ? -18 : 14}
          width="28"
          height="7"
          rx="3.5"
          fill={switchUnsafe ? '#fef08a' : '#64748b'}
        />
      </g>
    </g>
  );
}

/* ================================================================
 * Dynamic Illustrated Props for Levels 2–50
 * ================================================================ */
type PropArchetype =
  | 'switch'
  | 'plug'
  | 'flame'
  | 'water'
  | 'lock'
  | 'door'
  | 'window'
  | 'bag'
  | 'screen'
  | 'bottle'
  | 'dial'
  | 'card';

function classifyArchetype(obj: StatefulObject): PropArchetype {
  const s = `${obj.id} ${obj.label}`.toLowerCase();
  if (/plug|charger|adapter|kettle|iron|amp|cable|usb|hdmi|power_bank/.test(s)) return 'plug';
  if (/stove|burner|flame|candle|oven|heater|toaster|bunsen/.test(s)) return 'flame';
  if (/tap|water|hose|spigot|bucket|filter|shower|drain|wash|milk|pan/.test(s)) return 'water';
  if (/padlock|deadbolt|lock|latch|hasp|handbrake|buckle|stand|fob/.test(s)) return 'lock';
  if (/window|blind|sash|grill|balcony/.test(s)) return 'window';
  if (/door|garage|fridge|gate|safe|case|drawer|register|locker/.test(s)) return 'door';
  if (/bag|pack|zip|pouch|suitcase|duffel|jacket|coat|clothes|towel|kit/.test(s)) return 'bag';
  if (/screen|laptop|pc|monitor|phone|camera|alarm|mic|projector|kvm|board|email/.test(s)) return 'screen';
  if (/bottle|cap|chemical|solvent|tube|jar|rag|fuel|medicine|strip|dose/.test(s)) return 'bottle';
  if (/card|id|pass|ticket|receipt|wallet|cash|change|cheque|bill|slip|note|book|sheet|page|token/.test(s)) return 'card';
  if (/dial|fan|ac|thermo|speed|indicator|headlight|light|lamp|switch|geyser|motor|breaker|mcb/.test(s)) return 'switch';
  return 'dial';
}

function getSlotCoords(count: number, idx: number): { x: number; y: number } {
  if (count <= 4) {
    const slots = [
      { x: 250, y: 205 },
      { x: 750, y: 205 },
      { x: 250, y: 415 },
      { x: 750, y: 415 },
    ];
    return slots[idx % slots.length];
  }
  if (count === 5) {
    const slots = [
      { x: 210, y: 200 },
      { x: 500, y: 185 },
      { x: 790, y: 200 },
      { x: 330, y: 415 },
      { x: 670, y: 415 },
    ];
    return slots[idx % slots.length];
  }
  const slots = [
    { x: 200, y: 195 },
    { x: 500, y: 195 },
    { x: 800, y: 195 },
    { x: 200, y: 415 },
    { x: 500, y: 415 },
    { x: 800, y: 415 },
  ];
  return slots[idx % slots.length];
}

function VectorProp({
  archetype,
  unsafe,
  tick,
}: {
  archetype: PropArchetype;
  unsafe: boolean;
  tick: number;
}) {
  const pulse = 0.72 + Math.sin(tick * 7) * 0.25;
  const accent = unsafe ? '#ef4444' : '#10b981';

  return (
    <g>
      <rect
        x="-74"
        y="-62"
        width="148"
        height="124"
        rx="20"
        fill={unsafe ? '#2a161b' : '#13202e'}
        stroke={unsafe ? '#f43f5e' : '#475569'}
        strokeWidth="3.5"
      />
      <circle cx="52" cy="-42" r="7" fill={accent} opacity={unsafe ? pulse : 0.9} />

      {archetype === 'switch' && (
        <g>
          <rect x="-28" y="-36" width="56" height="72" rx="8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="-16" y={unsafe ? -26 : 4} width="32" height="24" rx="4" fill={unsafe ? '#ef4444' : '#334155'} />
          <circle cx="0" cy={unsafe ? -14 : 16} r="4" fill={unsafe ? '#fef08a' : '#94a3b8'} />
        </g>
      )}
      {archetype === 'plug' && (
        <g>
          <rect x="-38" y="-26" width="44" height="52" rx="8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="3" />
          <circle cx="-16" cy="-8" r="5" fill="#1e293b" />
          <circle cx="-16" cy="8" r="5" fill="#1e293b" />
          <g transform={`translate(${unsafe ? -10 : 28},0)`}>
            <rect x="0" y="-16" width="28" height="32" rx="6" fill={unsafe ? '#ef4444' : '#64748b'} />
            <line x1="-10" y1="-7" x2="0" y2="-7" stroke="#cbd5e1" strokeWidth="4" />
            <line x1="-10" y1="7" x2="0" y2="7" stroke="#cbd5e1" strokeWidth="4" />
            <path d="M28 0 Q48 0 42 28" fill="none" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>
      )}
      {archetype === 'flame' && (
        <g>
          <rect x="-42" y="18" width="84" height="16" rx="5" fill="#334155" />
          <circle cx="-20" cy="26" r="6" fill={unsafe ? '#ef4444' : '#94a3b8'} />
          {unsafe ? (
            <g transform={`translate(0,18) scale(1,${0.86 + Math.sin(tick * 16) * 0.14})`}>
              <path d="M-26 0 Q-22 -36 -8 -18 Q0 -52 8 -18 Q22 -36 26 0 Z" fill="#38bdf8" />
              <path d="M-14 0 Q-9 -22 0 -28 Q9 -22 14 0 Z" fill="#fb923c" />
            </g>
          ) : (
            <rect x="-28" y="6" width="56" height="8" rx="4" fill="#64748b" />
          )}
        </g>
      )}
      {archetype === 'water' && (
        <g>
          <rect x="-40" y="-26" width="52" height="14" rx="4" fill="#94a3b8" />
          <rect x="0" y="-26" width="16" height="24" rx="4" fill="#64748b" />
          <rect x="-22" y="-40" width="36" height="9" rx="4" fill={unsafe ? '#ef4444' : '#334155'} transform={`rotate(${unsafe ? 35 : 0} -4 -35)`} />
          {unsafe ? (
            <g>
              <line x1="8" y1="0" x2="8" y2="30" stroke="#38bdf8" strokeWidth="7" strokeLinecap="round" />
              <ellipse cx="8" cy="36" rx={32 + Math.sin(tick * 6) * 4} ry="9" fill="#0ea5e9" opacity="0.85" />
            </g>
          ) : (
            <line x1="-26" y1="36" x2="34" y2="36" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
          )}
        </g>
      )}
      {archetype === 'lock' && (
        <g>
          <path d="M-18 -6 L-18 -24 A18 18 0 0 1 18 -24 L18 -6" fill="none" stroke={unsafe ? '#f59e0b' : '#cbd5e1'} strokeWidth="8" strokeLinecap="round" transform={unsafe ? 'translate(0,-8) rotate(36 -18 -6)' : ''} />
          <rect x="-26" y="-8" width="52" height="44" rx="8" fill={unsafe ? '#ef4444' : '#10b981'} />
          <circle cx="0" cy="10" r="6" fill="#0f172a" />
          <rect x="-2.5" y="12" width="5" height="12" rx="2" fill="#0f172a" />
        </g>
      )}
      {archetype === 'door' && (
        <g>
          <rect x="-32" y="-42" width="64" height="84" rx="4" fill={unsafe ? '#fbbf24' : '#0f172a'} stroke="#cbd5e1" strokeWidth="3" />
          <g transform={`translate(${unsafe ? -18 : 0},0)`}>
            <rect x="-30" y="-40" width="60" height="80" rx="3" fill="#2f6f78" />
            <circle cx="18" cy="2" r="5" fill={unsafe ? '#ef4444' : '#fde68a'} />
          </g>
        </g>
      )}
      {archetype === 'window' && (
        <g>
          <rect x="-40" y="-36" width="80" height="72" rx="4" fill="#38bdf8" stroke="#f8fafc" strokeWidth="4" />
          <rect x={unsafe ? -18 : -40} y="-36" width={unsafe ? 58 : 80} height="72" fill="#ffffff" fillOpacity="0.28" stroke="#e2e8f0" strokeWidth="4" />
          <rect x={unsafe ? -10 : -5} y="-6" width={unsafe ? 22 : 10} height={unsafe ? 8 : 16} rx="2" fill={unsafe ? '#ef4444' : '#10b981'} />
        </g>
      )}
      {archetype === 'bag' && (
        <g>
          <path d="M-24 -16 C-24 -36 24 -36 24 -16" fill="none" stroke="#94a3b8" strokeWidth="6" />
          <rect x="-32" y="-18" width="64" height="58" rx="12" fill={unsafe ? '#b45309' : '#3b82f6'} />
          <rect x="-26" y="-8" width="52" height={unsafe ? 16 : 5} rx="3" fill={unsafe ? '#0f172a' : '#e2e8f0'} />
          {unsafe && <rect x="-12" y="-6" width="24" height="10" rx="2" fill="#fde047" />}
        </g>
      )}
      {archetype === 'screen' && (
        <g>
          <rect x="-42" y="-32" width="84" height="54" rx="6" fill={unsafe ? '#0284c7' : '#0f172a'} stroke="#94a3b8" strokeWidth="3.5" />
          {unsafe ? (
            <g>
              <line x1="-26" y1="-14" x2="22" y2="-14" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" />
              <line x1="-26" y1="0" x2="10" y2="0" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" />
            </g>
          ) : (
            <circle cx="0" cy="-5" r="10" fill="none" stroke="#10b981" strokeWidth="3" />
          )}
          <rect x="-14" y="24" width="28" height="8" rx="3" fill="#64748b" />
        </g>
      )}
      {archetype === 'bottle' && (
        <g>
          <rect x="-22" y="-16" width="44" height="56" rx="10" fill="#60a5fa" opacity="0.9" />
          <rect x="-12" y="-26" width="24" height="12" rx="3" fill="#93c5fd" />
          <rect x={unsafe ? 14 : -14} y={unsafe ? -38 : -36} width="28" height="12" rx="3" fill={unsafe ? '#ef4444' : '#10b981'} transform={unsafe ? 'rotate(38 28 -32)' : ''} />
        </g>
      )}
      {archetype === 'card' && (
        <g transform={unsafe ? 'rotate(14)' : 'rotate(0)'}>
          <rect x="-40" y="-24" width="80" height="50" rx="7" fill={unsafe ? '#f59e0b' : '#e2e8f0'} stroke={unsafe ? '#fef08a' : '#64748b'} strokeWidth="3" />
          <rect x="-30" y="-10" width="24" height="16" rx="3" fill="#334155" />
          <line x1="4" y1="-6" x2="30" y2="-6" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
          <line x1="-30" y1="16" x2="26" y2="16" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {archetype === 'dial' && (
        <g>
          <circle r="36" fill="#1e293b" stroke={unsafe ? '#f43f5e' : '#94a3b8'} strokeWidth="4" />
          <g transform={`rotate(${unsafe ? -90 : 0})`}>
            <rect x="-4" y="-30" width="8" height="32" rx="4" fill={unsafe ? '#ef4444' : '#10b981'} />
          </g>
          <circle r="7" fill="#f8fafc" />
        </g>
      )}
    </g>
  );
}

function BackgroundTheme({ theme }: { theme: LevelConfig['visualTheme'] }) {
  if (theme === 'street_glare') {
    return (
      <g>
        <defs>
          <linearGradient id="bgDay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e4e79" />
            <stop offset="100%" stopColor="#6bb5d8" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1000" height="360" fill="url(#bgDay)" />
        <circle cx="880" cy="68" r="34" fill="#fef08a" opacity="0.7" />
        <rect x="0" y="360" width="1000" height="240" fill="#3b5e3b" />
        <rect x="0" y="510" width="1000" height="90" fill="#273244" />
        <line x1="0" y1="555" x2="1000" y2="555" stroke="#e2e8f0" strokeWidth="5" strokeDasharray="36 28" opacity="0.45" />
      </g>
    );
  }
  if (theme === 'cafe') {
    return (
      <g>
        <defs>
          <linearGradient id="bgCafe" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#442524" />
            <stop offset="100%" stopColor="#261418" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1000" height="420" fill="url(#bgCafe)" />
        <rect x="0" y="420" width="1000" height="180" fill="#1e1518" />
        {[240, 500, 760].map((x) => (
          <g key={x}>
            <line x1={x} y1="0" x2={x} y2="62" stroke="#111827" strokeWidth="3" />
            <circle cx={x} cy="72" r="42" fill="#fde68a" opacity="0.16" />
            <circle cx={x} cy="72" r="8" fill="#fef08a" />
          </g>
        ))}
      </g>
    );
  }
  return (
    <g>
      <defs>
        <linearGradient id="bgApt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ece2cf" />
          <stop offset="100%" stopColor="#d4c4aa" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="1000" height="410" fill="url(#bgApt)" />
      <rect x="0" y="395" width="1000" height="15" fill="#bba98e" />
      <rect x="0" y="410" width="1000" height="190" fill="#9c7046" />
      {[455, 505, 555].map((y) => (
        <line key={y} x1="0" y1={y} x2="1000" y2={y} stroke="#7c542f" strokeWidth="2" opacity="0.35" />
      ))}
    </g>
  );
}

export function Scene2D({
  level,
  phase,
  runId,
  objectStates,
  stressMeter,
  reducedMotion,
  onSnapshotCaptured,
  focusObjectId = null,
  className = '',
}: Scene2DProps) {
  const isLevel1 = level.id === 'lvl-01-ironing';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [tick, setTick] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const capturedRunRef = useRef('');

  const effectiveStates = useMemo(() => {
    const out: Record<string, ObjectState> = {};
    level.objects.forEach((o, i) => {
      out[o.id] =
        objectStates[o.id] ?? (phase === 'TITLE' && i <= 1 ? 'UNSAFE' : 'SAFE');
    });
    return out;
  }, [level.objects, objectStates, phase]);

  const placedObjects = useMemo(() => {
    return level.objects.map((obj, idx) => ({
      obj,
      slot: getSlotCoords(level.objects.length, idx),
      archetype: classifyArchetype(obj),
    }));
  }, [level.objects]);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    let last = start;
    let sentReady = false;

    const frame = (now: number) => {
      const dt = Math.max(1, now - last);
      last = now;
      setTick((now - start) / 1000);

      liveRenderStats.fps = Math.round(Math.min(120, 1000 / dt));
      liveRenderStats.drawCalls = 1;
      liveRenderStats.triangles = 0;
      liveRenderStats.entities = level.objects.length;
      liveRenderStats.tick += 1;

      if (!sentReady) {
        sentReady = true;
        opengameBridge.firstFrameReady();
        opengameBridge.ready();
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [level.objects.length]);

  useEffect(() => {
    if (phase !== 'OBSERVE' || !onSnapshotCaptured) return;
    const key = `${level.id}-${runId}`;
    if (capturedRunRef.current === key) return;
    if (Object.keys(objectStates).length === 0) return;

    const svgEl = svgRef.current;
    if (!svgEl) return;
    capturedRunRef.current = key;

    const serializeWithViewBox = (vb: string) => {
      const clone = svgEl.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('viewBox', vb);
      clone.setAttribute('width', '560');
      clone.setAttribute('height', '340');
      clone.removeAttribute('style');
      const raw = new XMLSerializer().serializeToString(clone);
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}`;
    };

    const overviewDataUrl = serializeWithViewBox(`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`);
    const objectDataUrls: Record<string, string> = {};

    if (isLevel1) {
      level.objects.forEach((obj) => {
        const b = LEVEL1_FOCUS_BOXES[obj.id] ?? { x: 200, y: 150, w: 300, h: 200 };
        objectDataUrls[obj.id] = serializeWithViewBox(`${b.x} ${b.y} ${b.w} ${b.h}`);
      });
    } else {
      placedObjects.forEach(({ obj, slot }) => {
        objectDataUrls[obj.id] = serializeWithViewBox(
          `${slot.x - 105} ${slot.y - 88} 210 176`,
        );
      });
    }

    onSnapshotCaptured({
      levelId: level.id,
      states: { ...objectStates },
      overviewDataUrl,
      objectDataUrls,
      capturedAt: Date.now(),
    });
  }, [phase, level, isLevel1, runId, objectStates, placedObjects, onSnapshotCaptured]);

  const viewBox = useMemo(() => {
    if (focusObjectId) {
      if (isLevel1 && LEVEL1_FOCUS_BOXES[focusObjectId]) {
        const b = LEVEL1_FOCUS_BOXES[focusObjectId];
        const pan = Math.max(-45, Math.min(45, dragOffset));
        return `${b.x + pan} ${b.y} ${b.w} ${b.h}`;
      }
      const match = placedObjects.find((p) => p.obj.id === focusObjectId);
      if (match) {
        const pan = Math.max(-40, Math.min(40, dragOffset));
        return `${match.slot.x - 115 + pan} ${match.slot.y - 95} 230 190`;
      }
    }
    if (phase === 'OBSERVE') {
      const zoomW = isLevel1 ? 860 : 860;
      const zoomH = isLevel1 ? 516 : 516;
      const spanX = reducedMotion ? 26 : 64;
      const spanY = reducedMotion ? 0 : 24;
      const ox = (VIEWBOX_W - zoomW) / 2 + Math.sin(tick * 0.62) * spanX;
      const oy = (VIEWBOX_H - zoomH) / 2 + Math.sin(tick * 0.44) * spanY;
      return `${ox.toFixed(1)} ${oy.toFixed(1)} ${zoomW} ${zoomH}`;
    }
    return `0 0 ${VIEWBOX_W} ${VIEWBOX_H}`;
  }, [focusObjectId, isLevel1, placedObjects, dragOffset, phase, reducedMotion, tick]);

  const isStressPhase = (phase === 'INTERROGATE' || phase === 'DECIDE') && !focusObjectId;
  const blurPx = isStressPhase ? Math.min(10, 2.5 + (stressMeter / 100) * 7.5) : 0;
  const satPct = isStressPhase ? Math.max(45, 92 - (stressMeter / 100) * 48) : 100;
  const brightPct = isStressPhase ? Math.max(52, 78 - (stressMeter / 100) * 24) : 100;

  return (
    <div
      className={`w-full h-full flex items-center justify-center bg-slate-950 select-none overflow-hidden ${
        focusObjectId ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
      onPointerDown={(e) => {
        if (!focusObjectId) return;
        draggingRef.current = true;
        lastXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current || !focusObjectId) return;
        const dx = e.clientX - lastXRef.current;
        lastXRef.current = e.clientX;
        setDragOffset((v) => Math.max(-45, Math.min(45, v - dx * 0.35)));
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerLeave={() => {
        draggingRef.current = false;
      }}
      style={{
        filter: isStressPhase
          ? `blur(${blurPx.toFixed(1)}px) saturate(${satPct.toFixed(0)}%) brightness(${brightPct.toFixed(0)}%)`
          : 'none',
        transition: 'filter 0.35s ease',
      }}
    >
      <svg
        ref={svgRef}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        role="img"
        aria-label={`${level.title} 2D scene`}
      >
        {isLevel1 ? (
          <Level1IroningRoomSVG states={effectiveStates} tick={tick} />
        ) : (
          <>
            <BackgroundTheme theme={level.visualTheme} />
            <rect x="65" y="294" width="870" height="12" rx="6" fill="#0f172a" opacity="0.22" />
            {placedObjects.map(({ obj, slot, archetype }) => (
              <g key={obj.id} transform={`translate(${slot.x},${slot.y})`}>
                <VectorProp
                  archetype={archetype}
                  unsafe={effectiveStates[obj.id] === 'UNSAFE'}
                  tick={tick}
                />
              </g>
            ))}
          </>
        )}
      </svg>
    </div>
  );
}
