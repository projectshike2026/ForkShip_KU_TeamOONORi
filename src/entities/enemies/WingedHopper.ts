import { DEPTH } from '@/config/game';
import { floatingPopup } from '@/core/juice';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';

/**
 * Classic Mario Winged Paragoomba / Hopper (`goomba-fly` inspired):
 * Hops high with fluttering wings; first stomp knocks off wings cleanly,
 * second stomp flattens it on the ground.
 */
export class WingedHopper extends Enemy {
  hasWings = true;
  private dir: -1 | 1 = -1;
  private nextHopAt = 0;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y - 10, TEX.flyer, 0);

    this.hp = 65;
    this.maxHp = 65;
    this.points = 140;
    this.speed = 76;

    this.body.setSize(24, 24);
    this.body.setOffset(6, 10);
    this.setDepth(DEPTH.enemies);

    if (scene.anims.exists('flyer-flap')) {
      this.play('flyer-flap');
    }
    this.nextHopAt = scene.time.now + 350;
    scene.groups.enemies.add(this);
  }

  protected override tick(time: number, _delta: number): void {
    if (this.body.blocked.left) this.dir = 1;
    else if (this.body.blocked.right) this.dir = -1;

    const mult = time < this.slowUntil ? 0.5 : 1;
    this.setVelocityX(this.dir * this.speed * mult);
    this.setFlipX(this.dir > 0);

    if (this.hasWings && this.body.blocked.down && time >= this.nextHopAt) {
      this.nextHopAt = time + 650;
      this.setVelocityY(-340);
    }
  }

  override takeStomp(_time: number): boolean {
    if (!this.alive) return false;
    if (this.hasWings) {
      this.hasWings = false;
      this.hp = Math.min(this.hp, 35);
      this.play('flyer-walk', true);
      gameState.addScore(100);
      floatingPopup(this.scene, this.x, this.y - 24, '+100 WINGS OFF!', '#fde047', '12px');
      return false;
    }
    return this.takeDamage(999, 0, false, true);
  }
}
