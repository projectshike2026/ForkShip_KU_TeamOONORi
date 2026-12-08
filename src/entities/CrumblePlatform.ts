import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { burstParticles } from '@/core/juice';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Crumbling bridge tile: shakes briefly when stood on, falls away, and respawns.
 */
export class CrumblePlatform extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private homeX: number;
  private homeY: number;
  private triggered = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.tileCrumble);
    this.homeX = x;
    this.homeY = y;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.platforms);

    this.body.setSize(32, 26);
    this.body.setOffset(0, 0);
    this.body.updateFromGameObject();
    scene.groups.crumbles.add(this);
  }

  trigger(): void {
    if (this.triggered) return;
    this.triggered = true;

    this.scene.tweens.add({
      targets: this,
      x: this.homeX + 2,
      duration: 55,
      yoyo: true,
      repeat: 7,
      onComplete: () => {
        if (!this.scene || !this.active) return;
        this.x = this.homeX;
        this.body.enable = false;
        this.setAlpha(0.18);
        burstParticles(this.scene, this.homeX, this.homeY, TEX.particle, 0xb07b65, 6, {
          gravityY: 500,
          speedMin: 20,
          speedMax: 90,
          lifespan: 340,
        });

        this.scene.time.delayedCall(2500, () => {
          if (!this.scene || !this.active) return;
          this.triggered = false;
          this.body.enable = true;
          this.setAlpha(1);
          this.setScale(0.7);
          this.scene.tweens.add({
            targets: this,
            scale: 1,
            duration: 180,
            ease: 'Back.easeOut',
          });
        });
      },
    });
  }
}
