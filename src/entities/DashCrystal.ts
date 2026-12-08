import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Mid-air Dash & Double-Jump Refill Prism.
 * Touching it refreshes air mobility instantly, then regenerates after 2.2s.
 */
export class DashCrystal extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private ready = true;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.dashCrystal);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);

    this.body.setSize(22, 22);
    this.body.setOffset(1, 1);
    scene.groups.crystals.add(this);

    scene.tweens.add({
      targets: this,
      y: y - 4,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  consume(): boolean {
    if (!this.ready) return false;
    this.ready = false;
    this.setAlpha(0.24);
    this.setTint(0x64748b);

    this.scene.time.delayedCall(2200, () => {
      if (!this.scene || !this.active) return;
      this.ready = true;
      this.clearTint();
      this.setAlpha(1);
      this.scene.tweens.add({
        targets: this,
        scale: 1.3,
        duration: 120,
        yoyo: true,
      });
    });

    return true;
  }
}
