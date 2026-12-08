import { beforeEach, describe, expect, it } from 'vitest';
import { gameState } from '@/systems/GameState';

describe('GameState', () => {
  beforeEach(() => {
    gameState.reset();
  });

  it('scales combo multiplier up to 4x and resets after timeout', () => {
    gameState.startRun('1-1');
    expect(gameState.registerCombo(1000)).toBe(1);
    expect(gameState.registerCombo(1500)).toBe(1);
    expect(gameState.registerCombo(2000)).toBe(2);
    expect(gameState.registerCombo(2500)).toBe(2);
    expect(gameState.registerCombo(3000)).toBe(3);

    gameState.tickCombo(10000);
    expect(gameState.combo).toBe(0);
  });

  it('preserves checkpoint across same-level death restart and clears on new run', () => {
    gameState.startRun('1-2');
    gameState.setCheckpoint('1-2', 500, 400);

    expect(gameState.loseLife()).toBe(true);
    gameState.startLevel('1-2', false);
    expect(gameState.checkpoint).toEqual({ levelId: '1-2', x: 500, y: 400 });

    gameState.startRun('1-2');
    expect(gameState.checkpoint).toBeNull();
  });

  it('manages HP damage, healing, keys, and 3-star ratings', () => {
    gameState.startRun('1-5');
    gameState.setLevelTotals(10, 3);

    expect(gameState.damageHp(30)).toBe('alive');
    expect(gameState.hp).toBe(70);
    expect(gameState.healHp(50)).toBe(true);
    expect(gameState.hp).toBe(100);

    expect(gameState.damageHp(100)).toBe('retry');
    expect(gameState.lives).toBe(2);

    gameState.addKey('gold');
    expect(gameState.hasKey('gold')).toBe(true);
    expect(gameState.consumeKey('gold')).toBe(true);
    expect(gameState.hasKey('gold')).toBe(false);

    gameState.addShard(100);
    gameState.addShard(200);
    gameState.addShard(300);
    gameState.deathsInLevel = 0;
    expect(gameState.computeStars(25_000, 45)).toBe(3);
  });
});
