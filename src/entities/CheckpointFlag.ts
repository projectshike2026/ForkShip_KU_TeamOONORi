import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Mid-level checkpoint pylon anchored at floor bottom.
 * Touching it saves the respawn coordinate for the current run.
 */
export class CheckpointFlag extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  activated = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.checkpoint, 0);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(24, 44);
    this.body.setOffset(4, 4);
    this.body.updateFromGameObject();
    scene.groups.checkpoints.add(this);
  }

  activate(): boolean {
    if (this.activated) return false;
    this.activated = true;
    this.setFrame(1);
    this.scene.tweens.add({
      targets: this,
      scaleY: 1.18,
      scaleX: 1.12,
      duration: 130,
      yoyo: true,
      ease: 'Back.easeOut',
    });
    return true;
  }
}
