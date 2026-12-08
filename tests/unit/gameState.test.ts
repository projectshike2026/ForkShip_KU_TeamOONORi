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

    // Respawning after losing a life keeps checkpoint
    expect(gameState.loseLife()).toBe(true);
    gameState.startLevel('1-2', false);
    expect(gameState.checkpoint).toEqual({ levelId: '1-2', x: 500, y: 400 });

    // Explicit reset/new run clears checkpoint
    gameState.startRun('1-2');
    expect(gameState.checkpoint).toBeNull();
  });

  it('tracks keys, heals up to maxLives, and computes 3-star ratings', () => {
    gameState.startRun('1-2');
    gameState.setLevelTotals(10, 3);
    gameState.addKey('gold');
    expect(gameState.hasKey('gold')).toBe(true);
    expect(gameState.consumeKey('gold')).toBe(true);
    expect(gameState.hasKey('gold')).toBe(false);

    expect(gameState.healLife()).toBe(false);
    gameState.loseLife(false);
    expect(gameState.lives).toBe(2);
    expect(gameState.healLife()).toBe(true);
    expect(gameState.lives).toBe(3);

    gameState.addShard(100);
    gameState.addShard(200);
    gameState.addShard(300);
    expect(gameState.computeStars(25_000, 45)).toBe(3);
  });
});
