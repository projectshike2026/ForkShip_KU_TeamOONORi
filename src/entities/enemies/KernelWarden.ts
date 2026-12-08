import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { burstParticles, floatingPopup, hitstop } from '@/core/juice';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import { Projectile } from '@/entities/Projectile';
import type { GameScene } from '@/scenes/GameScene';

/**
 * THE KERNEL WARDEN — World 2 Boss (6 HP, 3 Escalating Phases).
 *
 * Stomping its glowing crown core damages it, increases phase intensity,
 * and upon defeat unlocks the level exit portal.
 */
export class KernelWarden extends Enemy {
  override readonly maxHp = 6;
  override hp = 6;

  private dir = -1;
  private invulnUntil = 0;
  private nextAttackAt = 0;
  private nextJumpAt = 0;
  private lastPhase = 1;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.boss, 0);
    this.points = 1000;
    this.speed = 95;

    scene.groups.enemies.add(this);
    this.body.setSize(48, 52);
    this.body.setOffset(8, 8);
    this.play('boss-pulse');

    this.nextAttackAt = scene.time.now + 1800;
    this.nextJumpAt = scene.time.now + 2600;
    this.emitHud();
  }

  get phase(): number {
    if (this.hp <= 2) return 3;
    if (this.hp <= 4) return 2;
    return 1;
  }

  private emitHud(): void {
    bus.emit('boss:update', {
      name: 'KERNEL WARDEN',
      hp: this.hp,
      maxHp: this.maxHp,
      phase: this.phase,
      active: this.alive && this.hp > 0,
    });
  }

  override takeStomp(time: number): boolean {
    if (!this.alive) return false;
    if (time < this.invulnUntil) return false;

    this.hp = Math.max(0, this.hp - 1);
    this.invulnUntil = time + 900;
    this.emitHud();

    hitstop(this.scene, 48);
    this.scene.cameras.main.shake(120, 0.007);
    burstParticles(this.scene, this.x, this.y - 16, TEX.particle, 0xff4f94, 14, {
      speedMin: 80,
      speedMax: 240,
      lifespan: 450,
    });

    if (this.hp <= 0) {
      floatingPopup(this.scene, this.x, this.y - 40, 'CORE BREACHED! +1000', '#7ef2d0', '16px');
      audio.playSfx(this.scene, 'win', { volume: 0.7 });
      burstParticles(this.scene, this.x, this.y, TEX.particle, 0x5eead4, 28, {
        speedMin: 90,
        speedMax: 300,
        angleMin: 0,
        angleMax: 360,
        lifespan: 650,
      });
      const game = this.scene as GameScene;
      game.level?.goal?.unlock();
      this.kill();
      return true;
    }

    floatingPopup(this.scene, this.x, this.y - 36, `HIT! (${this.hp}/${this.maxHp})`, '#fda4af', '14px');
    this.setTint(0xffffff);
    this.scene.time.delayedCall(150, () => {
      if (this.alive) this.clearTint();
    });

    if (this.phase > this.lastPhase) {
      this.lastPhase = this.phase;
      floatingPopup(this.scene, this.x, this.y - 58, `PHASE ${this.phase}!`, '#fde047', '16px');
      if (this.body.blocked.down) this.setVelocityY(-440);
    }

    return false;
  }

  protected tick(time: number, _delta: number): void {
    const game = this.scene as GameScene;
    const level = game.level;
    const player = game.player;

    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    if (level && this.body.blocked.down) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 8);
      if (!level.hasFloorAt(aheadX, this.body.bottom + 6)) {
        this.dir *= -1;
      }
    }

    const phaseSpeed = this.phase === 3 ? 190 : this.phase === 2 ? 142 : 98;
    this.setVelocityX(this.dir * phaseSpeed);
    this.setFlipX(this.dir > 0);

    // Invulnerability pulse
    if (time < this.invulnUntil) {
      this.setAlpha(0.55 + 0.35 * Math.sin(time / 45));
    } else {
      this.setAlpha(1);
    }

    if (!player || player.dead) return;

    // Periodic leap in Phase 2+
    if (this.phase >= 2 && time >= this.nextJumpAt && this.body.blocked.down) {
      this.nextJumpAt = time + (this.phase === 3 ? 2100 : 3000);
      this.dir = player.x >= this.x ? 1 : -1;
      this.setVelocityY(-510);
      audio.playSfx(this.scene, 'spring', { rate: 0.75, volume: 0.35 });
    }

    // Periodic plasma orb volleys
    if (time >= this.nextAttackAt) {
      this.nextAttackAt = time + (this.phase === 3 ? 1850 : this.phase === 2 ? 2350 : 2800);
      const aimDir = player.x >= this.x ? 1 : -1;

      if (this.phase === 1) {
        new Projectile(game, this.x + aimDir * 28, this.y + 8, aimDir * 190, 0, 3400, 0xff4f94);
      } else if (this.phase === 2) {
        new Projectile(game, this.x - 28, this.y + 8, -200, 0, 3400, 0xff4f94);
        new Projectile(game, this.x + 28, this.y + 8, 200, 0, 3400, 0xff4f94);
      } else {
        new Projectile(game, this.x - 28, this.y + 8, -220, 0, 3400, 0xfde047);
        new Projectile(game, this.x + 28, this.y + 8, 220, 0, 3400, 0xfde047);
        new Projectile(game, this.x, this.y - 20, aimDir * 150, -140, 2800, 0xff4f94);
      }
      audio.playSfx(this.scene, 'dash', { rate: 1.5, volume: 0.35 });
    }
  }
}
