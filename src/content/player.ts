import type { HeroId, WeaponId } from '@/core/hdArt';
import { Player } from '@/entities/Player';
import { TUNING } from '@/config/physics';
import type { GameScene } from '@/scenes/GameScene';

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
  texture: 'hero-morog',
  body: { width: 28, height: 48, offsetX: 22, offsetY: 26 },
  anims: {
    idle: [0],
    run: [1, 2, 3, 4],
    jump: [5],
    fall: [6],
    hurt: [7],
  },
  runFrameRate: 12,
};

class RelayHero extends Player {
  protected override tryAirJump(): boolean {
    if (this.airJumpsLeft <= 0) return false;
    this.airJumpsLeft -= 1;
    this.body.setVelocityY(-TUNING.jumpVelocity * 0.88);
    return true;
  }
}

export function createPlayer(
  scene: GameScene,
  x: number,
  y: number,
  heroId: HeroId = 'morog',
  weaponOverride?: WeaponId,
): Player {
  return new RelayHero(scene, x, y, PLAYER_SPEC, heroId, weaponOverride);
}
