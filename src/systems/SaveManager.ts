import { SAVE_KEY } from '@/config/game';

/** Minimal storage interface so the save system is testable in Node. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BestEntry {
  coins: number;
  score: number;
  stars?: number;
  bestTimeMs?: number;
}

export interface SaveData {
  version: 2;
  /** Level ids the player may enter. */
  unlocked: string[];
  /** Personal bests per level id. */
  best: Record<string, BestEntry>;
}

const DEFAULT_UNLOCKED = ['1-1'];

function defaultSave(): SaveData {
  return { version: 2, unlocked: [...DEFAULT_UNLOCKED], best: {} };
}

function detectStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * Progress persistence with automatic v1 -> v2 migration.
 */
export class SaveManager {
  private data: SaveData;

  constructor(private storage: StorageLike | null = detectStorage()) {
    this.data = this.load();
  }

  private load(): SaveData {
    if (!this.storage) return defaultSave();
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return this.migrate(JSON.parse(raw) as { version?: unknown; unlocked?: unknown; best?: unknown });
    } catch {
      return defaultSave();
    }
  }

  private migrate(raw: { version?: unknown; unlocked?: unknown; best?: unknown }): SaveData {
    if (raw.version !== 1 && raw.version !== 2) return defaultSave();
    const unlocked =
      Array.isArray(raw.unlocked) && raw.unlocked.length > 0
        ? [...new Set([...DEFAULT_UNLOCKED, ...raw.unlocked.filter((x): x is string => typeof x === 'string')])]
        : [...DEFAULT_UNLOCKED];

    const best: Record<string, BestEntry> = {};
    if (raw.best && typeof raw.best === 'object') {
      for (const [id, val] of Object.entries(raw.best as Record<string, Partial<BestEntry>>)) {
        if (!val || typeof val !== 'object') continue;
        best[id] = {
          coins: typeof val.coins === 'number' ? val.coins : 0,
          score: typeof val.score === 'number' ? val.score : 0,
          ...(typeof val.stars === 'number' ? { stars: val.stars } : {}),
          ...(typeof val.bestTimeMs === 'number' ? { bestTimeMs: val.bestTimeMs } : {}),
        };
      }
    }

    return {
      version: 2,
      unlocked,
      best,
    };
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Private mode / quota — progress simply will not persist.
    }
  }

  get snapshot(): SaveData {
    return {
      version: this.data.version,
      unlocked: [...this.data.unlocked],
      best: { ...this.data.best },
    };
  }

  isUnlocked(levelId: string): boolean {
    return this.data.unlocked.includes(levelId);
  }

  unlock(levelId: string): void {
    if (this.isUnlocked(levelId)) return;
    this.data.unlocked.push(levelId);
    this.persist();
  }

  /** Unlock every provided level id (used by the Level Select judge shortcut). */
  unlockAll(levelIds: string[]): void {
    let changed = false;
    for (const id of levelIds) {
      if (!this.isUnlocked(id)) {
        this.data.unlocked.push(id);
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  bestFor(levelId: string): BestEntry | undefined {
    return this.data.best[levelId];
  }

  recordBest(levelId: string, entry: BestEntry): boolean {
    const previous = this.data.best[levelId];
    const improved =
      !previous ||
      entry.score > previous.score ||
      (entry.stars ?? 0) > (previous.stars ?? 0) ||
      (entry.bestTimeMs !== undefined &&
        (previous.bestTimeMs === undefined || entry.bestTimeMs < previous.bestTimeMs));

    const bestTimeMs =
      entry.bestTimeMs !== undefined && previous?.bestTimeMs !== undefined
        ? Math.min(previous.bestTimeMs, entry.bestTimeMs)
        : (entry.bestTimeMs ?? previous?.bestTimeMs);

    const stars = Math.max(previous?.stars ?? 0, entry.stars ?? 0);

    this.data.best[levelId] = {
      coins: Math.max(previous?.coins ?? 0, entry.coins),
      score: Math.max(previous?.score ?? 0, entry.score),
      ...(stars > 0 ? { stars } : {}),
      ...(bestTimeMs !== undefined ? { bestTimeMs } : {}),
    };
    this.persist();
    return improved;
  }

  totalStars(): number {
    return Object.values(this.data.best).reduce((acc, item) => acc + (item.stars ?? 0), 0);
  }

  reset(): void {
    this.data = defaultSave();
    this.persist();
  }
}

export const save = new SaveManager();
