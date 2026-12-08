import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * The level exit portal/flag, anchored at its bottom.
 * Can optionally start locked in a Boss Arena until `unlock()` is called.
 */
export class Goal extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  locked = false;

  constructor(scene: GameScene, x: number, y: number, locked = false) {
    super(scene, x, y, TEX.goal);
    this.locked = locked;
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    if (locked) {
      this.setAlpha(0.25);
      this.setTint(0x64748b);
      this.body.enable = false;
    }

    scene.tweens.add({
      targets: this,
      scaleX: 1.06,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  unlock(): void {
    if (!this.locked) return;
    this.locked = false;
    this.clearTint();
    this.body.enable = true;
    this.scene.tweens.add({
      targets: this,
      alpha: 1,
      scaleY: 1.15,
      duration: 320,
      yoyo: true,
      ease: 'Back.easeOut',
    });
  }
}
