import { audio } from '@/core/audio';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import { Projectile } from '@/entities/Projectile';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Pulse Turret: stationary armored node that telegraphs and fires plasma orbs
 * when the player enters range. Stomp from above to disable it for 225 pts.
 */
export class PulseTurret extends Enemy {
  private nextFireAt = 0;
  private primed = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.turret, 0);
    this.points = 225;
    this.speed = 0;

    scene.groups.enemies.add(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(24, 24);
    this.body.setOffset(4, 6);
    this.nextFireAt = scene.time.now + 1500 + Math.random() * 600;
  }

  protected tick(time: number, _delta: number): void {
    this.setVelocity(0, 0);
    const game = this.scene as GameScene;
    const player = game.player;
    if (!player || player.dead) return;

    const dx = player.x - this.x;
    const dy = Math.abs(player.y - this.y);
    if (Math.abs(dx) > 430 || dy > 220) {
      this.clearTint();
      this.primed = false;
      return;
    }

    const timeLeft = this.nextFireAt - time;
    if (timeLeft <= 380 && timeLeft > 0 && !this.primed) {
      this.primed = true;
      this.setTint(0xfdba74);
    }

    if (time >= this.nextFireAt) {
      this.primed = false;
      this.clearTint();
      this.nextFireAt = time + 2300;
      const dir = dx >= 0 ? 1 : -1;
      new Projectile(game, this.x + dir * 16, this.y - 1, dir * 175, 0, 2900, 0xf97316);
      audio.playSfx(this.scene, 'dash', { rate: 1.8, volume: 0.28 });
    }
  }
}
