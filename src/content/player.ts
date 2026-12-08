import { Player } from '@/entities/Player';
import { TUNING } from '@/config/physics';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Hero specification for "Bit", the Decodify runner.
 */
export interface PlayerSpec {
  texture: string;
  body: { width: number; height: number; offsetX: number; offsetY: number };
  anims: {
    idle: number[];
    run: number[];
    jump: number[];
    fall: number[];
    hurt: number[];
  };
  runFrameRate: number;
}

export const PLAYER_SPEC: PlayerSpec = {
  texture: 'hero',
  body: { width: 16, height: 24, offsetX: 8, offsetY: 6 },
  anims: {
    idle: [0],
    run: [1, 2, 3, 4],
    jump: [5],
    fall: [6],
    hurt: [7],
  },
  runFrameRate: 12,
};

/**
 * BitHero extends Player with double jump (air jumps controlled by TUNING.airJumps)
 * and air/ground dash inherited cleanly from Player.
 */
class BitHero extends Player {
  protected override tryAirJump(): boolean {
    if (this.airJumpsLeft <= 0) return false;
    this.airJumpsLeft -= 1;
    this.body.setVelocityY(-TUNING.jumpVelocity * 0.88);
    return true;
  }
}

export function createPlayer(scene: GameScene, x: number, y: number): Player {
  return new BitHero(scene, x, y, PLAYER_SPEC);
}
