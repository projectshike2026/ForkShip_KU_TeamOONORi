import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { floatingPopup } from '@/core/juice';

/**
 * Base class for all enemies (supports both stomping and ranged/melee HP combat).
 */
export abstract class Enemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  alive = true;
  hp = 35;
  maxHp = 35;
  points = 100;
  speed = 60;
  protected slowUntil = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, frame = 0) {
    super(scene, x, y, texture, frame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies);
    this.body.setCollideWorldBounds(false);
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (this.alive) this.tick(time, delta);
  }

  protected abstract tick(time: number, delta: number): void;

  /**
   * Take ranged/melee/explosion damage. Returns true when defeated.
   */
  takeDamage(amount: number, knockX = 0, cryo = false, squished = false): boolean {
    if (!this.alive) return false;
    this.hp = Math.max(0, this.hp - amount);
    if (cryo) this.slowUntil = this.scene.time.now + 2400;
    if (knockX !== 0 && this.body.allowGravity) {
      this.setVelocityX(knockX);
    }

    floatingPopup(
      this.scene,
      this.x,
      this.y - 26,
      `-${amount}`,
      cryo ? '#38f3ff' : '#fbbf24',
      '12px',
    );

    this.setTint(cryo ? 0x38f3ff : 0xffffff);
    this.scene.time.delayedCall(120, () => {
      if (this.alive) this.clearTint();
    });

    if (this.hp <= 0) {
      this.kill(squished);
      return true;
    }
    return false;
  }

  takeStomp(_time: number): boolean {
    return this.takeDamage(40, 0, false, true);
  }

  kill(squished = false): void {
    if (!this.alive) return;
    this.alive = false;
    this.body.checkCollision.none = true;
    this.body.setVelocity(0, 0);
    this.body.setAllowGravity(false);
    if (squished) {
      // Classic Goomba flat-squish frame before fade-out
      this.anims.stop();
      this.setScale(1.15, 0.34);
      this.y += 14;
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        delay: 220,
        duration: 180,
        onComplete: () => this.destroy(),
      });
      return;
    }
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.15,
      alpha: 0,
      y: this.y + 12,
      duration: 160,
      onComplete: () => this.destroy(),
    });
  }
}
