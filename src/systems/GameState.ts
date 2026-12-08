import { bus } from '@/core/EventBus';

export interface CheckpointPos {
  levelId: string;
  x: number;
  y: number;
}

/**
 * Run state that survives scene restarts within a run: lives, coins, shards,
 * score, combo multiplier, and active mid-level checkpoint.
 */
class GameState {
  readonly maxLives = 3;
  lives = 3;
  /** Coins collected across the whole run. */
  coins = 0;
  score = 0;
  /** Coins collected in the current level attempt. */
  levelCoins = 0;
  levelTotalCoins = 0;
  /** Secret Data Shards collected in the current level. */
  levelShards = 0;
  levelTotalShards = 0;
  deathsInLevel = 0;
  totalDeaths = 0;
  combo = 0;
  private comboUntil = 0;
  keys = new Set<string>();
  checkpoint: CheckpointPos | null = null;
  currentLevelId = '';

  startRun(levelId: string): void {
    this.lives = this.maxLives;
    this.coins = 0;
    this.score = 0;
    this.totalDeaths = 0;
    this.checkpoint = null;
    this.startLevel(levelId, true);
  }

  /** Entering a level. Pass resetLevelMeta=true when coming from Select/Next/Retry. */
  startLevel(levelId: string, resetLevelMeta = false): void {
    const switched = this.currentLevelId !== levelId;
    this.currentLevelId = levelId;
    this.levelCoins = 0;
    this.levelShards = 0;
    this.combo = 0;
    this.comboUntil = 0;
    this.keys.clear();

    if (switched || resetLevelMeta) {
      this.deathsInLevel = 0;
      if (this.checkpoint?.levelId !== levelId || resetLevelMeta) {
        this.checkpoint = null;
      }
    }
  }

  setLevelTotals(totalCoins: number, totalShards: number): void {
    this.levelTotalCoins = totalCoins;
    this.levelTotalShards = totalShards;
    bus.emit('coins:changed', {
      coins: this.coins,
      levelCoins: this.levelCoins,
      totalCoins: this.levelTotalCoins,
    });
    bus.emit('shards:changed', {
      levelShards: this.levelShards,
      totalShards: this.levelTotalShards,
    });
  }

  addCoin(bonusScore = 0): number {
    this.coins += 1;
    this.levelCoins += 1;
    const gained = 10 + bonusScore;
    this.addScore(gained);
    bus.emit('coins:changed', {
      coins: this.coins,
      levelCoins: this.levelCoins,
      totalCoins: this.levelTotalCoins,
    });
    return gained;
  }

  addShard(timeNow: number): number {
    this.levelShards += 1;
    const mult = this.registerCombo(timeNow);
    const gained = 50 * mult;
    this.addScore(gained);
    bus.emit('shards:changed', {
      levelShards: this.levelShards,
      totalShards: this.levelTotalShards,
    });
    return gained;
  }

  registerCombo(timeNow: number): number {
    if (timeNow <= this.comboUntil) {
      this.combo += 1;
    } else {
      this.combo = 1;
    }
    this.comboUntil = timeNow + 2400;
    const mult = Math.min(4, 1 + Math.floor((this.combo - 1) / 2));
    bus.emit('combo:changed', { combo: this.combo, multiplier: mult });
    return mult;
  }

  tickCombo(timeNow: number): void {
    if (this.combo > 0 && timeNow > this.comboUntil) {
      this.combo = 0;
      bus.emit('combo:changed', { combo: 0, multiplier: 1 });
    }
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  addKey(color: string): void {
    this.keys.add(color);
    bus.emit('key:collected', { color, count: this.keys.size });
  }

  hasKey(color: string): boolean {
    return this.keys.has(color);
  }

  consumeKey(color: string): boolean {
    if (!this.keys.has(color)) return false;
    this.keys.delete(color);
    bus.emit('key:collected', { color, count: this.keys.size });
    return true;
  }

  setCheckpoint(levelId: string, x: number, y: number): void {
    this.checkpoint = { levelId, x, y };
    bus.emit('checkpoint:reached', { x, y });
  }

  healLife(): boolean {
    if (this.lives >= this.maxLives) return false;
    this.lives += 1;
    bus.emit('lives:changed', { lives: this.lives });
    return true;
  }

  /** Returns true when the player still has lives left. */
  loseLife(countDeath = true): boolean {
    this.lives = Math.max(0, this.lives - 1);
    if (countDeath) {
      this.deathsInLevel += 1;
      this.totalDeaths += 1;
    }
    this.combo = 0;
    bus.emit('combo:changed', { combo: 0, multiplier: 1 });
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  computeStars(elapsedMs: number, parTimeSec: number): number {
    let stars = 1; // 1 star for completing
    const shardGoalMet =
      this.levelTotalShards > 0
        ? this.levelShards >= this.levelTotalShards
        : this.levelTotalCoins > 0 && this.levelCoins >= Math.ceil(this.levelTotalCoins * 0.8);
    if (shardGoalMet) stars += 1;
    if (elapsedMs <= parTimeSec * 1000 && this.deathsInLevel === 0) stars += 1;
    return stars;
  }

  reset(): void {
    this.lives = this.maxLives;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.levelTotalCoins = 0;
    this.levelShards = 0;
    this.levelTotalShards = 0;
    this.deathsInLevel = 0;
    this.totalDeaths = 0;
    this.combo = 0;
    this.comboUntil = 0;
    this.keys.clear();
    this.checkpoint = null;
    this.currentLevelId = '';
  }
}

export const gameState = new GameState();
