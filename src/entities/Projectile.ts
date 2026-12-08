import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Energy orb fired by PulseTurret and KernelWarden boss.
 */
export class Projectile extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private lifeUntil: number;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    vx: number,
    vy: number,
    lifespanMs = 3200,
    tint = 0xffffff,
  ) {
    super(scene, x, y, TEX.projectile);
    this.lifeUntil = scene.time.now + lifespanMs;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.projectiles);
    if (tint !== 0xffffff) this.setTint(tint);

    scene.groups.projectiles.add(this);
    this.body.setAllowGravity(false);
    this.body.setSize(10, 10);
    this.body.setOffset(2, 2);
    this.setVelocity(vx, vy);
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (time >= this.lifeUntil) {
      this.destroy();
    }
  }
}
