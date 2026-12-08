import { bus } from '@/core/EventBus';

export interface CheckpointPos {
  levelId: string;
  x: number;
  y: number;
}

/**
 * Run state surviving scene restarts: lives, HP, coins, shards, score,
 * combo multiplier, keys, and mid-level checkpoint.
 */
class GameState {
  readonly maxLives = 3;
  lives = 3;
  maxHp = 100;
  hp = 100;
  coins = 0;
  score = 0;
  levelCoins = 0;
  levelTotalCoins = 0;
  requiredCoins = 0;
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
    this.hp = this.maxHp;
    this.coins = 0;
    this.score = 0;
    this.totalDeaths = 0;
    this.checkpoint = null;
    this.startLevel(levelId, true);
  }

  startLevel(levelId: string, resetLevelMeta = false): void {
    const switched = this.currentLevelId !== levelId;
    this.currentLevelId = levelId;
    this.hp = this.maxHp;
    this.levelCoins = 0;
    this.levelShards = 0;
    this.requiredCoins = 0;
    this.combo = 0;
    this.comboUntil = 0;
    this.keys.clear();

    if (switched || resetLevelMeta) {
      this.deathsInLevel = 0;
      if (this.checkpoint?.levelId !== levelId || resetLevelMeta) {
        this.checkpoint = null;
      }
    }
    bus.emit('hp:changed', { hp: this.hp, maxHp: this.maxHp });
  }

  setLevelTotals(totalCoins: number, totalShards: number, requiredCoins = 0): void {
    this.levelTotalCoins = totalCoins;
    this.levelTotalShards = totalShards;
    this.requiredCoins = requiredCoins;
    bus.emit('coins:changed', {
      coins: this.coins,
      levelCoins: this.levelCoins,
      totalCoins: this.levelTotalCoins,
      requiredCoins: this.requiredCoins,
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
      requiredCoins: this.requiredCoins,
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
    this.comboUntil = timeNow + 2600;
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

  /** Apply HP damage. Returns 'alive' if HP > 0, 'retry' if lost 1 life, 'gameover' if 0 lives left. */
  damageHp(amount: number): 'alive' | 'retry' | 'gameover' {
    this.hp = Math.max(0, this.hp - amount);
    bus.emit('hp:changed', { hp: this.hp, maxHp: this.maxHp });
    if (this.hp > 0) return 'alive';
    return this.loseLife() ? 'retry' : 'gameover';
  }

  healHp(amount = 40): boolean {
    if (this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + amount);
      bus.emit('hp:changed', { hp: this.hp, maxHp: this.maxHp });
      return true;
    }
    return this.healLife();
  }

  healLife(): boolean {
    if (this.lives >= this.maxLives) return false;
    this.lives += 1;
    bus.emit('lives:changed', { lives: this.lives });
    return true;
  }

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
    let stars = 1;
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
    this.hp = this.maxHp;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.levelTotalCoins = 0;
    this.requiredCoins = 0;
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
