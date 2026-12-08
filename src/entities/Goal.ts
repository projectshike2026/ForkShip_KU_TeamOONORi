import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { burstParticles, floatingPopup } from '@/core/juice';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';

/**
 * Classic Mario-inspired Relay Flagpole Beacon, anchored at its base.
 * Awards Mario Flagpole Height Bonus + Victory Fireworks on completion.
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

    this.body.setSize(46, 126);
    this.body.updateFromGameObject();

    if (locked) {
      this.setAlpha(0.28);
      this.setTint(0x64748b);
      this.body.enable = false;
    }

    scene.tweens.add({
      targets: this,
      alpha: locked ? 0.38 : 0.88,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  unlock(): void {
    if (!this.locked) return;
    this.locked = false;
    this.clearTint();
    this.setAlpha(1);
    this.body.enable = true;
    this.scene.tweens.add({
      targets: this,
      scaleY: 1.08,
      duration: 280,
      yoyo: true,
      ease: 'Back.easeOut',
    });
  }

  /**
   * Classic Mario Flagpole slide + height score bonus + Victory Fireworks!
   */
  triggerFlagSlide(player: Phaser.Physics.Arcade.Sprite): void {
    const body = player.body as Phaser.Physics.Arcade.Body | undefined;
    if (body) {
      body.setVelocity(0, 0);
      body.setAllowGravity(false);
    }

    const heightRatio = Phaser.Math.Clamp((this.y - player.y) / 120, 0, 1);
    const poleBonus =
      heightRatio >= 0.8 ? 5000 : heightRatio >= 0.5 ? 2000 : heightRatio >= 0.25 ? 800 : 400;
    gameState.addScore(poleBonus);
    floatingPopup(this.scene, this.x, this.y - 122, `FLAG +${poleBonus}!`, '#fde047', '15px');

    [0xfef08a, 0xef4444, 0x38f3ff, 0x4ade80].forEach((tint, idx) => {
      this.scene.time.delayedCall(idx * 110, () => {
        if (!this.scene) return;
        burstParticles(
          this.scene,
          this.x + (idx % 2 === 0 ? -36 : 36),
          this.y - 110 - (idx % 2) * 28,
          TEX.particle,
          tint,
          14,
          { speedMin: 70, speedMax: 220, angleMin: 0, angleMax: 360, gravityY: 180 },
        );
      });
    });

    this.scene.tweens.add({
      targets: player,
      x: this.x - 10,
      y: this.y - 28,
      duration: 420,
      ease: 'Quad.easeOut',
    });
  }
}
