import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface ProjectileOptions {
  fromPlayer: boolean;
  dmg?: number;
  lifespanMs?: number;
  tint?: number;
  explosive?: boolean;
  cryo?: boolean;
  pierce?: boolean;
  bounce?: boolean;
  gravityY?: number;
  slashWave?: boolean;
  scale?: number;
}

/**
 * Energy orb, plasma bullet, bouncing clay potka, or crescent slash wave.
 */
export class Projectile extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly fromPlayer: boolean;
  readonly dmg: number;
  readonly explosive: boolean;
  readonly cryo: boolean;
  readonly pierce: boolean;
  readonly bounce: boolean;
  readonly slashWave: boolean;

  private lifeUntil: number;
  private hitIds = new Set<object>();

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    vx: number,
    vy: number,
    opts: ProjectileOptions | number = { fromPlayer: false },
    legacyTint?: number,
  ) {
    super(scene, x, y, TEX.projectile);

    const options: ProjectileOptions =
      typeof opts === 'number'
        ? { fromPlayer: false, lifespanMs: opts, tint: legacyTint }
        : opts;

    this.fromPlayer = options.fromPlayer;
    this.dmg = options.dmg ?? 16;
    this.explosive = Boolean(options.explosive);
    this.cryo = Boolean(options.cryo);
    this.pierce = Boolean(options.pierce);
    this.bounce = Boolean(options.bounce);
    this.slashWave = Boolean(options.slashWave);
    this.lifeUntil = scene.time.now + (options.lifespanMs ?? 2400);

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.projectiles);

    const tint = options.tint ?? (this.fromPlayer ? 0xfbbf24 : 0xff3b5c);
    if (tint !== 0xffffff) this.setTint(tint);

    if (this.slashWave) {
      this.setScale(0.9, 2.2);
    } else if (options.scale) {
      this.setScale(options.scale);
    } else if (this.explosive) {
      this.setScale(1.35);
    }

    scene.groups.projectiles.add(this);
    const gravityY = options.gravityY ?? 0;
    this.body.setAllowGravity(gravityY > 0);
    if (gravityY > 0) this.body.setGravityY(gravityY);
    if (this.bounce) this.body.setBounce(0.65, 0.55);

    this.body.setSize(12, 12);
    this.body.setOffset(2, 2);
    this.setVelocity(vx, vy);
  }

  hasAlreadyHit(target: object): boolean {
    if (this.hitIds.has(target)) return true;
    this.hitIds.add(target);
    return false;
  }

  deflect(): void {
    (this as { fromPlayer: boolean }).fromPlayer = true;
    this.setVelocity(-this.body.velocity.x * 1.45, -this.body.velocity.y * 1.2);
    this.setTint(0x34d399);
    this.lifeUntil = this.scene.time.now + 1800;
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (time >= this.lifeUntil) {
      this.destroy();
    }
  }
}
