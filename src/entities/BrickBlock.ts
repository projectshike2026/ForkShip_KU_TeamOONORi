import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { audio } from '@/core/audio';
import { burstParticles, floatingPopup } from '@/core/juice';
import { TEX } from '@/core/textures';
import type { Enemy } from '@/entities/Enemy';
import type { Player } from '@/entities/Player';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';

/**
 * Classic Mario Brick Block:
 * - In Normal form: bumps upward when hit from below (and pops enemies above it).
 * - In Super / Fire / Star form: shatters into brick debris for +50 points!
 */
export class BrickBlock extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private readonly homeY: number;
  private broken = false;
  private bumping = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.brick);
    this.homeY = y;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.tiles + 1);

    this.body.setSize(32, 32);
    this.body.setOffset(0, 0);
    this.body.updateFromGameObject();
    scene.groups.blocks.add(this);
  }

  hitFromBelow(player: Player): void {
    if (this.broken || this.bumping) return;
    const scene = this.scene as GameScene;

    // Knock enemies above the brick block
    for (const child of scene.groups.enemies.getChildren()) {
      const enemy = child as Enemy;
      if (!enemy.alive || !enemy.body) continue;
      if (
        Math.abs(enemy.x - this.x) <= 24 &&
        enemy.body.bottom >= this.body.top - 10 &&
        enemy.body.bottom <= this.body.top + 14
      ) {
        enemy.takeDamage(55, (enemy.x >= this.x ? 1 : -1) * 140);
      }
    }

    if (player.powerForm !== 'normal' || scene.time.now < player.starUntil) {
      this.broken = true;
      this.body.enable = false;
      audio.playSfx(scene, 'brick');
      gameState.addScore(50);
      floatingPopup(scene, this.x, this.homeY - 22, '+50', '#fb923c', '11px');
      burstParticles(scene, this.x, this.homeY, TEX.particle, 0xc2410c, 12, {
        speedMin: 80,
        speedMax: 240,
        gravityY: 640,
        lifespan: 480,
      });
      this.destroy();
      return;
    }

    this.bumping = true;
    audio.playSfx(scene, 'brick', { rate: 0.65, volume: 0.5 });
    scene.tweens.add({
      targets: this,
      y: this.homeY - 6,
      duration: 70,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.scene || !this.active) return;
        this.y = this.homeY;
        this.bumping = false;
      },
    });
  }
}
