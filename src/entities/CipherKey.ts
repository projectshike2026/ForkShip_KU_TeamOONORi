import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

const KEY_TINTS: Record<string, number> = {
  gold: 0xffffff,
  cyan: 0x5eead4,
  rose: 0xfb7185,
};

/**
 * Security key that opens matching CipherGate barriers.
 */
export class CipherKey extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  readonly kind = 'key';
  readonly colorName: string;
  collected = false;

  constructor(scene: GameScene, x: number, y: number, colorName = 'gold') {
    super(scene, x, y, TEX.key);
    this.colorName = colorName;
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.items);
    this.setTint(KEY_TINTS[colorName] ?? 0xffffff);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(20, 20);
    this.body.setOffset(2, 2);

    scene.groups.pickups.add(this);

    scene.tweens.add({
      targets: this,
      y: y - 5,
      angle: -8,
      duration: 780,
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
      y: this.y - 22,
      scale: 1.7,
      alpha: 0,
      duration: 240,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
