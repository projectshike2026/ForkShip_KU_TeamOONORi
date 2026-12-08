import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { audio } from '@/core/audio';
import { burstParticles } from '@/core/juice';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export type PowerUpKind = 'super' | 'fire' | 'star' | '1up';

function textureForKind(kind: PowerUpKind): string {
  switch (kind) {
    case 'super':
      return TEX.mushroom;
    case 'fire':
      return TEX.fireflower;
    case 'star':
      return TEX.star;
    case '1up':
      return TEX.heart;
  }
}

/**
 * Classic Mario-style power-up item that emerges from ? blocks:
 * - super: Super Mushroom (grants Super form + extra HP hit shield)
 * - fire: Fire Flower (grants Fireball cannon form)
 * - star: Invincibility Star (rainbow blitz speed & contact kill)
 * - 1up: Extra life (+1 HP & +250 score)
 */
export class PowerUpItem extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly kind: PowerUpKind;
  collected = false;
  private emerging = false;
  private moveDir = 1;

  constructor(scene: GameScene, x: number, y: number, kind: PowerUpKind, emerge = false) {
    super(scene, x, y, textureForKind(kind));
    this.kind = kind;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.items);

    this.body.setSize(22, 22);
    this.body.setOffset(3, 3);
    this.body.setMaxVelocity(220, 620);

    if (kind === '1up') {
      this.setTint(0x4ade80);
    }

    scene.groups.powerups.add(this);

    if (emerge) {
      this.emerging = true;
      this.body.enable = false;
      this.body.setAllowGravity(false);
      this.setDepth(DEPTH.tiles - 1);

      scene.tweens.add({
        targets: this,
        y: y - 28,
        duration: 280,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          if (!this.scene || !this.active) return;
          this.emerging = false;
          this.setDepth(DEPTH.items);
          this.body.enable = true;
          this.activateMotion();
        },
      });
    } else {
      this.activateMotion();
    }
  }

  private activateMotion(): void {
    if (this.kind === 'fire') {
      this.body.setAllowGravity(true);
      this.body.setVelocity(0, 0);
      this.body.setDragX(600);
    } else if (this.kind === 'star') {
      this.body.setAllowGravity(true);
      this.body.setBounce(1, 0.78);
      this.body.setVelocity(118 * this.moveDir, -240);
    } else {
      this.body.setAllowGravity(true);
      this.body.setBounce(0, 0);
      this.body.setVelocityX(88 * this.moveDir);
    }
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (this.collected || this.emerging || !this.body.enable) return;

    if (this.kind === 'super' || this.kind === '1up') {
      if (this.body.blocked.left) this.moveDir = 1;
      else if (this.body.blocked.right) this.moveDir = -1;
      this.body.setVelocityX(88 * this.moveDir);
    } else if (this.kind === 'star') {
      if (this.body.blocked.left) this.moveDir = 1;
      else if (this.body.blocked.right) this.moveDir = -1;
      this.body.setVelocityX(122 * this.moveDir);
      if (this.body.blocked.down) this.body.setVelocityY(-290);
      this.setTint(time % 240 < 120 ? 0xfef08a : 0x38f3ff);
    }

    if (this.y > this.scene.physics.world.bounds.height + 64) {
      this.destroy();
    }
  }

  collect(): boolean {
    if (this.collected || this.emerging) return false;
    this.collected = true;
    this.body.enable = false;
    audio.playSfx(this.scene, 'powerup');
    burstParticles(this.scene, this.x, this.y, TEX.particle, 0xfef08a, 10);
    this.destroy();
    return true;
  }
}
