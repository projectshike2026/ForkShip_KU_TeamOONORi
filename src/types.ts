/**
 * Shared, framework-free types.
 *
 * Everything here is data only. Nothing in this file imports Phaser, which is
 * why the level validator and the unit tests can use it in plain Node.
 */

/** The kinds of tile the level loader understands. */
export type TileKind = 'solid' | 'oneway' | 'spike' | 'spring' | 'crumble';

/** A point in **tile** units (fractional values are allowed). */
export interface TilePoint {
  x: number;
  y: number;
}

/**
 * One thing to place in a level. `type` is looked up in the entity registry,
 * so participants add new object types without touching the loader.
 */
export interface SpawnSpec {
  type: string;
  x: number;
  y: number;
  [key: string]: unknown;
}

/**
 * A level is plain JSON: a rectangular ASCII map plus a list of objects.
 * See docs/LEVEL_FORMAT.md for a guided tour.
 */
export interface LevelDef {
  id: string;
  world: number;
  name: string;
  /** Visual theme. Defaults to `meadow`. */
  theme?: ThemeName;
  /** Optional override; defaults to GAME.TILE_SIZE (32). */
  tileSize?: number;
  /** Target par time in seconds for star ratings. */
  parTimeSec?: number;
  /** Marks a boss arena stage. */
  bossLevel?: boolean;
  /** Where the player appears, in tile units. */
  playerStart: TilePoint;
  /** Maps single characters in `map` to a tile kind. Unlisted chars are empty. */
  legend: Record<string, TileKind>;
  /** Equal-length rows of characters. */
  map: string[];
  /** Enemies, coins, NPCs, the goal, platforms… */
  objects?: SpawnSpec[];
  /** Short line shown when the level starts. */
  hint?: string;
}

export type ThemeName = 'meadow' | 'cave' | 'dusk' | 'night' | 'void';

/** Theme colours + tile styling for procedural backgrounds and terrain. */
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

/** Payloads for the global event bus. Add your own events here. */
export interface GameEvents {
  'coins:changed': { coins: number; levelCoins: number; totalCoins: number };
  'shards:changed': { levelShards: number; totalShards: number };
  'lives:changed': { lives: number };
  'score:changed': { score: number };
  'combo:changed': { combo: number; multiplier: number };
  'dash:changed': { ready: boolean };
  'key:collected': { color: string; count: number };
  'checkpoint:reached': { x: number; y: number };
  'boss:update': { name: string; hp: number; maxHp: number; phase: number; active: boolean };
  'audio:changed': { muted: boolean; sfxVolume: number; musicVolume: number };
  'ai:status': { state: 'idle' | 'thinking' | 'live' | 'fallback'; label: string };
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

/** Result handed to the ResultScene. */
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
