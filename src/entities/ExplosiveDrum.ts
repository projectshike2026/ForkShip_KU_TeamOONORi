import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { audio } from '@/core/audio';
import { burstParticles, floatingPopup } from '@/core/juice';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Shootable / slashable explosive fuel drum or terracotta brazier.
 * Detonates when hit, blasting nearby enemies for massive splash damage.
 */
export class ExplosiveDrum extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  hp = 20;
  exploded = false;

  constructor(scene: GameScene, x: number, y: number, texture = 'prop-ctg_drum') {
    super(scene, x, y, scene.textures.exists(texture) ? texture : TEX.spike);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setScale(0.68);
    this.setDepth(DEPTH.platforms);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(28, 36);
    this.body.setOffset(34, 42);
    scene.groups.destructibles.add(this);
  }

  hit(dmg: number): void {
    if (this.exploded) return;
    this.hp -= dmg;
    this.setTint(0xfde047);
    this.scene.time.delayedCall(90, () => {
      if (!this.exploded && this.scene) this.clearTint();
    });
    if (this.hp <= 0) this.detonate();
  }

  detonate(): void {
    if (this.exploded) return;
    this.exploded = true;
    const game = this.scene as GameScene;

    audio.playSfx(this.scene, 'stomp', { rate: 0.65, volume: 0.8 });
    this.scene.cameras.main.shake(150, 0.01);
    burstParticles(this.scene, this.x, this.y - 16, TEX.particle, 0xff6b35, 20, {
      speedMin: 80,
      speedMax: 260,
      angleMin: 0,
      angleMax: 360,
      lifespan: 480,
    });
    floatingPopup(this.scene, this.x, this.y - 36, 'BOOM!', '#ff6b35', '16px');
    game.damageEnemiesInRadius(this.x, this.y - 16, 130, 85);
    this.destroy();
  }
}
