import { VILLAIN_STATS } from '@/content/storyMap1';
import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import type { VillainId } from '@/core/hdArt';
import { burstParticles, floatingPopup, hitstop } from '@/core/juice';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import { Projectile } from '@/entities/Projectile';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Clean HD Cel-Shaded Bangladesh Villain & Boss Controller.
 *
 * Supports: enforcer, smuggler, boneraider, jolodoshu, denguex (flying),
 * and boss (Don Kalo-Bazar).
 */
export class HdVillain extends Enemy {
  readonly villainId: VillainId;
  private dir = -1;
  private startX: number;
  private startY: number;
  private nextFireAt = 0;
  private nextHopAt = 0;
  private invulnUntil = 0;
  private primed = false;
  private phaseOffset = Math.random() * Math.PI * 2;

  constructor(scene: GameScene, x: number, y: number, villainId: VillainId) {
    const tex = `villain-${villainId}`;
    super(scene, x, y, tex, 0);

    this.villainId = villainId;
    const stats = VILLAIN_STATS[villainId];
    this.hp = stats.hp;
    this.maxHp = stats.hp;
    this.speed = stats.speed;
    this.points = stats.points;
    this.startX = x;
    this.startY = y;

    scene.groups.enemies.add(this);

    if (villainId === 'boss') {
      this.body.setSize(56, 76);
      this.body.setOffset(28, 28);
      this.y = y - 24;
    } else if (villainId === 'denguex') {
      this.body.setAllowGravity(false);
      this.body.setSize(34, 34);
      this.body.setOffset(19, 26);
    } else {
      this.body.setSize(30, 50);
      this.body.setOffset(21, 24);
      this.y = y - 22;
    }

    this.play(`villain-${villainId}-walk`);
    this.nextFireAt = scene.time.now + 1200 + Math.random() * 800;
    this.nextHopAt = scene.time.now + 1800;
  }

  get bossPhase(): number {
    if (this.villainId !== 'boss') return 1;
    const ratio = this.hp / this.maxHp;
    if (ratio <= 0.34) return 3;
    if (ratio <= 0.68) return 2;
    return 1;
  }

  private emitBossHud(): void {
    if (this.villainId !== 'boss') return;
    bus.emit('boss:update', {
      name: 'DON KALO-BAZAR',
      hp: this.hp,
      maxHp: this.maxHp,
      phase: this.bossPhase,
      active: this.alive && this.hp > 0,
    });
  }

  override takeDamage(amount: number, knockX = 0, cryo = false, squished = false): boolean {
    const dead = super.takeDamage(amount, this.villainId === 'boss' ? 0 : knockX, cryo, squished);
    if (this.villainId === 'boss') {
      this.emitBossHud();
      if (dead) this.onBossDefeated();
    }
    return dead;
  }

  override takeStomp(time: number): boolean {
    if (this.villainId === 'boss') {
      if (time < this.invulnUntil) return false;
      this.invulnUntil = time + 650;
      hitstop(this.scene, 42);
      this.scene.cameras.main.shake(110, 0.006);
      return this.takeDamage(55);
    }
    return this.takeDamage(999, 0, false, true);
  }

  private onBossDefeated(): void {
    floatingPopup(this.scene, this.x, this.y - 46, 'DON KALO-BAZAR DEFEATED!', '#7ef2d0', '16px');
    audio.playSfx(this.scene, 'win', { volume: 0.75 });
    burstParticles(this.scene, this.x, this.y, TEX.particle, 0xfbbf24, 28, {
      speedMin: 80,
      speedMax: 280,
      angleMin: 0,
      angleMax: 360,
      lifespan: 650,
    });
    const game = this.scene as GameScene;
    game.level?.goal?.unlock();
    this.emitBossHud();
  }

  protected tick(time: number, _delta: number): void {
    const game = this.scene as GameScene;
    const level = game.level;
    const player = game.player;
    const stats = VILLAIN_STATS[this.villainId];
    const cryoFactor = time < this.slowUntil ? 0.45 : 1;

    if (time < this.slowUntil) {
      this.setTint(0x67e8f9);
    }

    if (this.villainId === 'denguex') {
      // Flying nocturnal cyber-drone
      if (this.body.blocked.left || this.x <= this.startX - 135) this.dir = 1;
      if (this.body.blocked.right || this.x >= this.startX + 135) this.dir = -1;
      this.setVelocityX(this.dir * this.speed * cryoFactor);
      const targetY = this.startY + Math.sin(time / 320 + this.phaseOffset) * 20;
      this.setVelocityY((targetY - this.y) * 5);
      this.setFlipX(this.dir < 0);
    } else {
      if (this.body.blocked.left) this.dir = 1;
      if (this.body.blocked.right) this.dir = -1;

      if (level && this.body.blocked.down) {
        const aheadX = this.x + this.dir * (this.body.halfWidth + 8);
        if (!level.hasFloorAt(aheadX, this.body.bottom + 8)) {
          this.dir *= -1;
        }
      }

      const phaseSpeed =
        this.villainId === 'boss'
          ? this.speed * (1 + (this.bossPhase - 1) * 0.28)
          : this.speed;
      this.setVelocityX(this.dir * phaseSpeed * cryoFactor);

      if (
        (this.villainId === 'jolodoshu' || this.villainId === 'boss') &&
        this.body.blocked.down &&
        time >= this.nextHopAt
      ) {
        this.nextHopAt =
          time + (this.villainId === 'boss' ? 2400 / this.bossPhase : 2100);
        if (player && !player.dead) this.dir = player.x >= this.x ? 1 : -1;
        this.setVelocityY(this.villainId === 'boss' ? -450 : -400);
      }

      // Face player when nearby or face patrol direction
      if (player && !player.dead && Math.abs(player.x - this.x) < 380) {
        this.setFlipX(player.x < this.x);
      } else {
        this.setFlipX(this.dir < 0);
      }
    }

    // Only specialized ranged enemies & boss fire telegraphed shots within close range
    if (!player || player.dead) return;
    if (this.villainId === 'enforcer' || this.villainId === 'smuggler' || this.villainId === 'jolodoshu') {
      return;
    }
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 340) {
      this.primed = false;
      return;
    }

    const timeLeft = this.nextFireAt - time;
    if (timeLeft <= 340 && timeLeft > 0 && !this.primed) {
      this.primed = true;
      floatingPopup(this.scene, this.x, this.y - 38, '!', '#fde047', '15px');
    }

    if (time >= this.nextFireAt) {
      this.primed = false;
      const cdScale =
        this.villainId === 'boss' ? 1 / (1 + (this.bossPhase - 1) * 0.22) : 1;
      this.nextFireAt = time + (stats.fireRateMs * cdScale) / cryoFactor;

      const aim = Math.atan2(dy, dx);
      if (this.villainId === 'boss') {
        const spread = this.bossPhase >= 2 ? [-0.22, 0, 0.22] : [-0.14, 0.14];
        for (const offset of spread) {
          const a = aim + offset;
          new Projectile(
            game,
            this.x,
            this.y - 6,
            Math.cos(a) * stats.projSpeed,
            Math.sin(a) * stats.projSpeed,
            {
              fromPlayer: false,
              dmg: 18,
              lifespanMs: 3200,
              tint: stats.projColor,
              scale: 1.25,
            },
          );
        }
      } else {
        new Projectile(
          game,
          this.x + Math.sign(dx || 1) * 14,
          this.y - 4,
          Math.cos(aim) * stats.projSpeed,
          Math.sin(aim) * stats.projSpeed,
          {
            fromPlayer: false,
            dmg: 15,
            lifespanMs: 2800,
            tint: stats.projColor,
            gravityY: 0,
          },
        );
      }
      audio.playSfx(this.scene, 'dash', { rate: 1.7, volume: 0.25 });
    }
  }
}
