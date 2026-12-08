import { seededRandom } from '@/utils/math';
import { assertValidLevel } from '@/utils/validateLevel';
import type { LevelDef, SpawnSpec, ThemeName } from '@/types';

const SECTOR_PREFIXES = ['Echo', 'Prism', 'Vector', 'Pulse', 'Delta', 'Cipher', 'Flux', 'Nova'];
const SECTOR_NOUNS = ['Corridor', 'Nexus', 'Breach', 'Spire', 'Grid', 'Vault', 'Relay', 'Sector'];

/**
 * Deterministic procedural level builder.
 *
 * Guarantees a playable, validated LevelDef across all themes and seeds so
 * the AI Glitch Sector always succeeds even when an LLM gateway is offline.
 */
export function generateSeededGlitchLevel(seed: number, theme: ThemeName = 'night'): LevelDef {
  const rand = seededRandom(seed);
  const width = 56;
  const height = 16;
  const floorRow = 14;

  const grid: string[][] = Array.from({ length: height }, () => Array(width).fill('.'));

  // Build safe base floor + jumpable gaps (max 3 tiles wide)
  let x = 0;
  const gaps: Array<{ start: number; len: number }> = [];
  while (x < width) {
    if (x >= 10 && x <= width - 12 && rand() < 0.3) {
      const gapLen = 2 + Math.floor(rand() * 2); // 2-3 tiles, always jumpable
      gaps.push({ start: x, len: gapLen });
      x += gapLen + 5 + Math.floor(rand() * 4);
      continue;
    }
    x += 1;
  }

  const isGap = (col: number) => gaps.some((g) => col >= g.start && col < g.start + g.len);

  for (let col = 0; col < width; col++) {
    if (!isGap(col)) {
      grid[floorRow][col] = '#';
      grid[floorRow + 1][col] = '#';
    }
  }

  // Place upper one-way platforms, occasional crumble segments, springs, and safe spikes
  const objects: SpawnSpec[] = [];
  const platformRows = [10, 8, 11];
  let shardCount = 0;

  for (let col = 9; col < width - 10; col += 8) {
    const platWidth = 4 + Math.floor(rand() * 3);
    const platRow = platformRows[Math.floor(rand() * platformRows.length)];
    const useCrumble = rand() < 0.25;
    for (let px = col; px < Math.min(width - 6, col + platWidth); px++) {
      grid[platRow][px] = useCrumble ? 'B' : '=';
    }

    // Add coins along the platform
    for (let cx = col + 1; cx < Math.min(width - 6, col + platWidth - 1); cx++) {
      objects.push({ type: 'coin', x: cx, y: platRow - 1 });
    }

    // Place a shard on up to 3 elevated perches
    if (shardCount < 3) {
      objects.push({
        type: 'shard',
        x: Math.min(width - 7, col + Math.floor(platWidth / 2)),
        y: platRow - 2,
      });
      shardCount += 1;
    }
  }

  // Add Dash Crystals over gaps & occasional springs before high shelves
  for (const gap of gaps) {
    const mid = gap.start + Math.floor(gap.len / 2);
    objects.push({ type: 'crystal.dash', x: mid, y: floorRow - 3 });
    if (rand() < 0.55) {
      objects.push({ type: 'enemy.drone', x: mid, y: floorRow - 5, range: 3, speed: 78 });
    }
  }

  // Ground enemies and spikes strictly on solid patches away from spawn (0..6) & goal (width-6..width-1)
  for (let col = 12; col < width - 9; col += 9) {
    if (isGap(col) || isGap(col - 1) || isGap(col + 1)) continue;
    const roll = rand();
    if (roll < 0.38) {
      objects.push({ type: 'enemy.walker', x: col, y: floorRow - 1 });
    } else if (roll < 0.72) {
      objects.push({ type: 'enemy.charger', x: col, y: floorRow - 1 });
    } else if (!isGap(col + 2) && grid[floorRow - 1][col] === '.') {
      grid[floorRow - 1][col] = '^';
      if (col - 2 > 7 && grid[floorRow - 1][col - 2] === '.') {
        grid[floorRow - 1][col - 2] = 'S';
      }
    }
  }

  // Mid-level checkpoint on solid ground
  let cpCol = Math.floor(width / 2);
  while (isGap(cpCol) && cpCol < width - 8) cpCol += 1;
  if (!isGap(cpCol)) {
    objects.push({ type: 'checkpoint', x: cpCol, y: floorRow - 1 });
  }

  // Friendly Oracle NPC near start
  objects.push({
    type: 'npc.oracle',
    x: 5,
    y: floorRow - 1,
    name: 'Byte',
    lines: [
      `Glitch Sector #${seed % 1000} stabilized.`,
      'Use Dash Crystals over chasms and watch for Volt Rams!',
      'Collect all 3 Data Shards for a 3-star clear.',
    ],
  });

  // Ensure goal area is solid and clear
  const goalX = width - 4;
  for (let gx = goalX - 2; gx < width; gx++) {
    grid[floorRow][gx] = '#';
    grid[floorRow + 1][gx] = '#';
    grid[floorRow - 1][gx] = '.';
  }
  objects.push({ type: 'goal', x: goalX, y: floorRow - 1 });

  const name = `${SECTOR_PREFIXES[seed % SECTOR_PREFIXES.length]} ${
    SECTOR_NOUNS[Math.floor(seed / 7) % SECTOR_NOUNS.length]
  }`;

  const level: LevelDef = {
    id: `ai-${theme}-${seed}`,
    world: 9,
    name,
    theme,
    parTimeSec: 50,
    playerStart: { x: 2, y: floorRow - 2 },
    legend: {
      '#': 'solid',
      '=': 'oneway',
      '^': 'spike',
      S: 'spring',
      B: 'crumble',
    },
    hint: `Sector "${name}" · Reach the portal! Press H anytime for an AI tactical tip.`,
    map: grid.map((row) => row.join('')),
    objects,
  };

  assertValidLevel(level, 'proceduralLevel');
  return level;
}
