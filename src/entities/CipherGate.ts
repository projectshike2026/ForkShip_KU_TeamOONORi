import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

const GATE_TINTS: Record<string, number> = {
  gold: 0xffffff,
  cyan: 0x5eead4,
  rose: 0xfb7185,
};

/**
 * Locked security gate anchored to the floor below it (96px tall).
 * Opens when touched by a player carrying the matching CipherKey.
 */
export class CipherGate extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly colorName: string;
  unlocked = false;
  lastHintAt = 0;

  constructor(scene: GameScene, x: number, y: number, colorName = 'gold') {
    super(scene, x, y, TEX.gate);
    this.colorName = colorName;
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.platforms);
    this.setTint(GATE_TINTS[colorName] ?? 0xffffff);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(22, 94);
    this.body.setOffset(5, 2);
    this.body.updateFromGameObject();
    scene.groups.gates.add(this);
  }

  open(): boolean {
    if (this.unlocked) return false;
    this.unlocked = true;
    this.body.enable = false;
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.05,
      alpha: 0,
      duration: 240,
      ease: 'Back.easeIn',
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
