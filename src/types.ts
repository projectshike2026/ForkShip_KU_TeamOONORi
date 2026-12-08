import type { HeroId } from '@/core/hdArt';

/**
 * Shared, framework-free types.
 */

export type TileKind = 'solid' | 'oneway' | 'spike' | 'spring' | 'crumble' | 'qblock' | 'brick';

export interface TilePoint {
  x: number;
  y: number;
}

export interface SpawnSpec {
  type: string;
  x: number;
  y: number;
  [key: string]: unknown;
}

export interface LevelDef {
  id: string;
  world: number;
  name: string;
  theme?: ThemeName;
  tileSize?: number;
  parTimeSec?: number;
  bossLevel?: boolean;
  heroId?: HeroId;
  requiredCoins?: number;
  playerStart: TilePoint;
  legend: Record<string, TileKind>;
  map: string[];
  objects?: SpawnSpec[];
  hint?: string;
}

export type ThemeName = 'meadow' | 'cave' | 'dusk' | 'night' | 'void';

export interface Theme {
  sky: number;
  skyBottom: number;
  hillFar: number;
  hillNear: number;
  cloud: number;
  accent: number;
  starAlpha: number;
  tileTopTint: number;
  tileBodyTint: number;
  onewayTint: number;
}

export interface GameEvents {
  'coins:changed': { coins: number; levelCoins: number; totalCoins: number; requiredCoins?: number };
  'shards:changed': { levelShards: number; totalShards: number };
  'lives:changed': { lives: number };
  'hp:changed': { hp: number; maxHp: number };
  'form:changed': { form: 'normal' | 'super' | 'fire'; starMs: number };
  'score:changed': { score: number };
  'combo:changed': { combo: number; multiplier: number };
  'dash:changed': { ready: boolean };
  'power:changed': { readyRatio: number; ready: boolean; label: string };
  'key:collected': { color: string; count: number };
  'checkpoint:reached': { x: number; y: number };
  'boss:update': { name: string; hp: number; maxHp: number; phase: number; active: boolean };
  'audio:changed': { muted: boolean; sfxVolume: number; musicVolume: number };
  'ai:status': { state: 'idle' | 'thinking' | 'live' | 'fallback'; label: string };
  'story:show': {
    lines: Array<{ speaker: string; heroId?: HeroId; en: string; bn: string }>;
    mode: 'intro' | 'handover' | 'alert';
    source?: 'ai' | 'fallback';
  };
  'level:started': {
    levelId: string;
    name: string;
    hint?: string;
    lives: number;
    coins: number;
    levelCoins: number;
    totalCoins: number;
    levelShards: number;
    totalShards: number;
    score: number;
    parTimeSec: number;
    aiSource?: 'handcrafted' | 'ai' | 'fallback';
  };
  'level:complete': { levelId: string; coins: number; score: number; lives: number };
  'game:over': { levelId: string; coins: number; score: number };
  toast: { text: string };
  'tuning:changed': { key: string; value: number };
}

export interface RunResult {
  outcome: 'complete' | 'gameover';
  levelId: string;
  coins: number;
  levelCoins: number;
  totalCoins: number;
  shards: number;
  totalShards: number;
  score: number;
  lives: number;
  elapsedMs: number;
  stars: number;
  deaths: number;
  newBest: boolean;
}
