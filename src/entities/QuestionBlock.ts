import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { audio } from '@/core/audio';
import { burstParticles, floatingPopup } from '@/core/juice';
import { TEX } from '@/core/textures';
import { PowerUpItem, type PowerUpKind } from '@/entities/PowerUpItem';
import type { Enemy } from '@/entities/Enemy';
import type { Player } from '@/entities/Player';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';

export type QuestionReward = 'coin' | 'multicoin' | 'powerup' | PowerUpKind;

/**
 * Classic Mario `?` Block:
 * Bumping from underneath spawns coins or Mario power-ups, knocks out enemies
 * standing directly on top, and turns into a spent bronze block.
 */
export class QuestionBlock extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private readonly homeY: number;
  private readonly reward: QuestionReward;
  private coinsLeft: number;
  private used = false;
  private bumping = false;
  private isHidden: boolean;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    reward: QuestionReward = 'coin',
    hidden = false,
  ) {
    super(scene, x, y, TEX.qblock, 0);
    this.homeY = y;
    this.reward = reward;
    this.coinsLeft = reward === 'multicoin' ? 5 : 1;
    this.isHidden = hidden;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.tiles + 1);

    this.body.setSize(32, 32);
    this.body.setOffset(0, 0);
    this.body.updateFromGameObject();

    if (hidden) {
      this.setAlpha(0);
      this.body.checkCollision.up = false;
      this.body.checkCollision.left = false;
      this.body.checkCollision.right = false;
      this.body.checkCollision.down = true;
    }

    scene.groups.blocks.add(this);
  }

  hitFromBelow(player: Player): void {
    if (this.used || this.bumping) return;
    if (this.isHidden) {
      this.isHidden = false;
      this.setAlpha(1);
      this.body.checkCollision.up = true;
      this.body.checkCollision.left = true;
      this.body.checkCollision.right = true;
      this.body.checkCollision.down = true;
    }
    this.bumping = true;

    const scene = this.scene as GameScene;

    // Mario-style knock-up to enemies standing right on top of this block
    for (const child of scene.groups.enemies.getChildren()) {
      const enemy = child as Enemy;
      if (!enemy.alive || !enemy.body) continue;
      if (
        Math.abs(enemy.x - this.x) <= 24 &&
        enemy.body.bottom >= this.body.top - 10 &&
        enemy.body.bottom <= this.body.top + 14
      ) {
        enemy.takeDamage(60, (enemy.x >= this.x ? 1 : -1) * 140);
      }
    }

    scene.tweens.add({
      targets: this,
      y: this.homeY - 8,
      duration: 75,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.scene || !this.active) return;
        this.y = this.homeY;
        this.bumping = false;
      },
    });

    if (this.reward === 'coin' || this.reward === 'multicoin') {
      this.spawnPoppingCoin(scene);
      gameState.addCoin(90);
      audio.playSfx(scene, 'coin', { rate: 1.15 });
      this.coinsLeft -= 1;
      if (this.coinsLeft <= 0) {
        this.markUsed();
      }
      return;
    }

    const chosen: PowerUpKind =
      this.reward === 'powerup'
        ? player.powerForm === 'normal'
          ? 'super'
          : 'fire'
        : this.reward;

    new PowerUpItem(scene, this.x, this.homeY - 6, chosen, true);
    audio.playSfx(scene, 'powerup', { rate: 0.92, volume: 0.75 });
    floatingPopup(
      scene,
      this.x,
      this.homeY - 26,
      chosen === 'star' ? 'STAR!' : chosen === '1up' ? '1-UP!' : 'POWER-UP!',
      '#fef08a',
      '12px',
    );
    this.markUsed();
  }

  private markUsed(): void {
    this.used = true;
    this.setFrame(1);
  }

  private spawnPoppingCoin(scene: GameScene): void {
    const pop = scene.add.image(this.x, this.homeY - 18, TEX.coin).setDepth(DEPTH.effects);
    scene.tweens.add({
      targets: pop,
      y: this.homeY - 54,
      scaleX: 0.35,
      duration: 180,
      yoyo: true,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (pop.scene) {
          burstParticles(scene, pop.x, pop.y, TEX.particle, 0xfde047, 5);
          pop.destroy();
        }
      },
    });
    floatingPopup(scene, this.x, this.homeY - 36, '+100', '#fde047', '12px');
  }
}
