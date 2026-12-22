import rawData from './levels.json';
import type { LevelConfig, LevelsSchema, StatefulObject } from '../types/game';

const VALID_THEMES = new Set(['apartment', 'street_glare', 'cafe']);
const VALID_CLUTTER = new Set(['low', 'medium', 'high']);

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`[levels.json validation error] ${msg}`);
  }
}

function validateObject(obj: unknown, levelId: string, idx: number): StatefulObject {
  assert(typeof obj === 'object' && obj !== null, `${levelId}.objects[${idx}] must be an object`);
  const o = obj as Record<string, unknown>;
  for (const key of [
    'id',
    'label',
    'safeVisualKey',
    'unsafeVisualKey',
    'safeLabel',
    'unsafeLabel',
    'promptSafeOrUnsafe',
    'hintText',
  ] as const) {
    assert(
      typeof o[key] === 'string' && (o[key] as string).trim().length > 0,
      `${levelId}.objects[${idx}].${key} must be a non-empty string`,
    );
  }
  assert(typeof o.critical === 'boolean', `${levelId}.objects[${idx}].critical must be boolean`);
  assert(typeof o.bounds === 'object' && o.bounds !== null, `${levelId}.objects[${idx}].bounds missing`);
  const b = o.bounds as Record<string, unknown>;
  for (const k of ['x', 'y', 'w', 'h'] as const) {
    assert(typeof b[k] === 'number' && Number.isFinite(b[k]), `${levelId}.objects[${idx}].bounds.${k} must be number`);
  }
  return o as unknown as StatefulObject;
}

function validateLevel(level: unknown, idx: number): LevelConfig {
  assert(typeof level === 'object' && level !== null, `levels[${idx}] must be an object`);
  const l = level as Record<string, unknown>;
  assert(typeof l.id === 'string' && l.id.length > 0, `levels[${idx}].id invalid`);
  assert(typeof l.title === 'string' && l.title.length > 0, `${l.id}.title invalid`);
  assert(typeof l.subtitle === 'string', `${l.id}.subtitle invalid`);
  assert(typeof l.observeSeconds === 'number' && l.observeSeconds >= 5 && l.observeSeconds <= 20, `${l.id}.observeSeconds out of range`);
  assert(typeof l.departureSeconds === 'number' && l.departureSeconds >= 20 && l.departureSeconds <= 180, `${l.id}.departureSeconds out of range`);
  assert(Array.isArray(l.objects) && l.objects.length >= 4 && l.objects.length <= 6, `${l.id}.objects must contain 4-6 items`);
  assert(typeof l.questionCount === 'number' && l.questionCount >= 1 && l.questionCount <= l.objects.length, `${l.id}.questionCount invalid`);
  assert(typeof l.clutterLevel === 'string' && VALID_CLUTTER.has(l.clutterLevel), `${l.id}.clutterLevel invalid`);
  assert(typeof l.visualTheme === 'string' && VALID_THEMES.has(l.visualTheme), `${l.id}.visualTheme invalid`);
  assert(Array.isArray(l.decoys), `${l.id}.decoys must be array`);

  const objects = l.objects.map((o, i) => validateObject(o, l.id as string, i));
  return {
    ...(l as unknown as LevelConfig),
    objects,
  };
}

export function loadAndValidateLevels(data: unknown = rawData): LevelsSchema {
  assert(typeof data === 'object' && data !== null, 'Root levels.json must be an object');
  const root = data as Record<string, unknown>;
  assert(typeof root.version === 'string', 'version must be a string');
  assert(Array.isArray(root.levels) && root.levels.length > 0, 'levels must be a non-empty array');
  const levels = root.levels.map((lvl, idx) => validateLevel(lvl, idx));
  return { version: root.version, levels };
}

export const LEVELS_DATA: LevelsSchema = loadAndValidateLevels();
export const LEVELS: LevelConfig[] = LEVELS_DATA.levels;
