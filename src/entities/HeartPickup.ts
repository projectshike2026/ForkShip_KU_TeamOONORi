import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Restores +1 life (up to max 3), or grants +150 bonus score when at full health.
 */
export class HeartPickup extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  readonly kind = 'heart';
  collected = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.heart);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.items);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(20, 20);
    this.body.setOffset(2, 2);

    scene.groups.pickups.add(this);

    scene.tweens.add({
      targets: this,
      y: y - 4,
      scale: 1.12,
      duration: 640,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      y: this.y - 20,
      scale: 1.6,
      alpha: 0,
      duration: 220,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
