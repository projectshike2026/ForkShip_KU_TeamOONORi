import level11 from './world1/1-1.json';
import level12 from './world1/1-2.json';
import level13 from './world1/1-3.json';
import level14 from './world1/1-4.json';
import level15 from './world1/1-5.json';
import level16 from './world1/1-6.json';
import type { LevelDef } from '@/types';

/**
 * Campaign worlds and runtime-registered levels.
 * Currently focused on Map 1 (Green Delta & Forest · 6 Story States).
 */
export interface World {
  id: number;
  name: string;
  levels: LevelDef[];
}

export const WORLDS: World[] = [
  {
    id: 1,
    name: 'Map 1 · Green Delta & Forest (সবুজ বদ্বীপ ও শালবন)',
    levels: [
      level11 as unknown as LevelDef,
      level12 as unknown as LevelDef,
      level13 as unknown as LevelDef,
      level14 as unknown as LevelDef,
      level15 as unknown as LevelDef,
      level16 as unknown as LevelDef,
    ],
  },
];

const runtimeLevels = new Map<string, LevelDef>();

export function registerLevel(level: LevelDef): void {
  runtimeLevels.set(level.id, level);
}

export function isRuntimeLevel(id: string): boolean {
  return runtimeLevels.has(id);
}

export function allLevels(): LevelDef[] {
  return [...WORLDS.flatMap((world) => world.levels), ...runtimeLevels.values()];
}

export function getLevel(id: string): LevelDef | undefined {
  return allLevels().find((level) => level.id === id);
}

export function nextLevel(id: string): LevelDef | undefined {
  const campaign = WORLDS.flatMap((world) => world.levels);
  const index = campaign.findIndex((level) => level.id === id);
  return index >= 0 ? campaign[index + 1] : undefined;
}

export function levelNumber(id: string): number {
  return allLevels().findIndex((level) => level.id === id) + 1;
}
