import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import {
  HERO_PROFILES,
  WEAPON_SPECS,
  type HeroProfile,
  type WeaponSpec,
} from '@/content/storyMap1';
import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import type { HeroId, WeaponId } from '@/core/hdArt';
import { burstParticles, floatingPopup, spawnAfterimage } from '@/core/juice';
import { TEX } from '@/core/textures';
import { Projectile } from '@/entities/Projectile';
import type { GameScene } from '@/scenes/GameScene';
import { input } from '@/systems/InputManager';
import { approach } from '@/utils/math';
import type { PlayerSpec } from '@/content/player';

export const PLAYER_ANIM = {
  idle: 'player-idle',
  run: 'player-run',
  jump: 'player-jump',
  fall: 'player-fall',
  hurt: 'player-hurt',
} as const;

export type PowerForm = 'normal' | 'super' | 'fire';

const SPECIAL_COOLDOWN_MS = 3800;

/**
 * HD Hero controller supporting per-stage Bangladesh heroes, aimed weapons,
 * bullet-deflecting melee slashes, [E] signature superpowers, double jump,
 * directional dash, and one-way drop-through.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly spec: PlayerSpec;
  readonly heroId: HeroId;
  readonly profile: HeroProfile;
  readonly weapon: WeaponSpec;

  dead = false;
  dropThroughUntil = 0;
  powerForm: PowerForm = 'normal';
  starUntil = 0;
  stompGraceUntil = 0;
  airStompCount = 0;

  private coyote = 0;
  private buffer = 0;
  private jumpCutDone = true;
  private invulnUntil = 0;
  private facing = 1;
  private pointerMovedAt = 0;
  private starTinted = false;

  protected airJumpsLeft = 0;
  private dashAvailable = true;
  private dashUntil = 0;
  private dashCooldownUntil = 0;
  private nextGhostAt = 0;
  private nextStepDustAt = 0;
  private wasOnGround = false;

  private weaponSprite: Phaser.GameObjects.Image;
  private nextFireAt = 0;
  private specialReadyAt = 0;
  private lastAimAngle = 0;
  private swingUntil = 0;
  private recoilOffset = 0;
  private animPrefix: string;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    spec: PlayerSpec,
    heroId: HeroId = 'morog',
    weaponOverride?: WeaponId,
  ) {
    const texKey = scene.textures.exists(`hero-${heroId}`) ? `hero-${heroId}` : spec.texture;
    super(scene, x, y, texKey, spec.anims.idle[0] ?? 0);
    this.spec = spec;
    this.heroId = heroId;
    this.profile = HERO_PROFILES[heroId] ?? HERO_PROFILES.morog;
    this.weapon = WEAPON_SPECS[weaponOverride ?? this.profile.weapon] ?? WEAPON_SPECS.pistol;
    this.animPrefix = scene.anims.exists(`hero-${heroId}-idle`) ? `hero-${heroId}` : 'player';

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.player);
    this.body.setSize(28, 48);
    this.body.setOffset(22, 26);
    this.body.setCollideWorldBounds(false);
    this.play(`${this.animPrefix}-idle`);

    const wepTex = scene.textures.exists(`wep-${this.weapon.id}`)
      ? `wep-${this.weapon.id}`
      : 'wep-pistol';
    this.weaponSprite = scene.add
      .image(x, y - 4, wepTex)
      .setDepth(DEPTH.player + 1)
      .setOrigin(0.3, 0.5)
      .setScale(0.76);

    const onPointerMove = () => {
      this.pointerMovedAt = this.scene?.time?.now ?? 0;
    };
    scene.input.on('pointermove', onPointerMove);

    this.once('destroy', () => {
      scene.input.off('pointermove', onPointerMove);
      this.weaponSprite?.destroy();
    });

    bus.emit('power:changed', {
      readyRatio: 1,
      ready: true,
      label: this.profile.powerName,
    });
    bus.emit('form:changed', { form: this.powerForm, starMs: 0 });
  }

  get direction(): number {
    return this.facing;
  }

  get isDashing(): boolean {
    return this.scene.time.now < this.dashUntil;
  }

  get baseScale(): number {
    return this.powerForm === 'normal' ? 1 : 1.12;
  }

  isInvulnerable(time: number): boolean {
    return time < this.invulnUntil || time < this.starUntil;
  }

  isStompProtected(time: number): boolean {
    return time < this.stompGraceUntil;
  }

  setPowerForm(form: PowerForm): void {
    this.powerForm = form;
    this.setScale(this.baseScale);
    bus.emit('form:changed', {
      form: this.powerForm,
      starMs: Math.max(0, this.starUntil - this.scene.time.now),
    });
  }

  grantStar(time: number, durationMs = 9500): void {
    this.starUntil = Math.max(this.starUntil, time + durationMs);
    this.starTinted = true;
    bus.emit('form:changed', {
      form: this.powerForm,
      starMs: this.starUntil - time,
    });
  }

  refillMobility(): void {
    this.airJumpsLeft = TUNING.airJumps;
    if (!this.dashAvailable) {
      this.dashAvailable = true;
      bus.emit('dash:changed', { ready: true });
    }
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;

    const dt = Math.min(delta, 40) / 1000;
    const onGround = this.body.blocked.down;

    if (onGround && !this.wasOnGround) {
      this.squash(1.18, 0.84);
      burstParticles(this.scene, this.x, this.body.bottom - 2, TEX.particle, 0xe2e8f0, 4, {
        speedMin: 20,
        speedMax: 80,
        angleMin: 190,
        angleMax: 350,
        gravityY: 160,
        lifespan: 220,
        scaleStart: 0.5,
      });
    }
    if (onGround) {
      this.airStompCount = 0;
      this.refillMobility();
    }
    this.wasOnGround = onGround;

    if (onGround && input.consumeDown()) {
      const gameScene = this.scene as GameScene;
      const standingOnOneWay = gameScene.level?.oneways?.getChildren().some((obj) => {
        const b = (obj as Phaser.GameObjects.Rectangle).body as Phaser.Physics.Arcade.StaticBody;
        return (
          b &&
          this.body.right > b.left &&
          this.body.left < b.right &&
          Math.abs(this.body.bottom - b.top) <= 6
        );
      });
      if (standingOnOneWay) {
        this.dropThroughUntil = time + 190;
        this.y += 2;
      }
    }

    // Update special cooldown HUD
    const remaining = Math.max(0, this.specialReadyAt - time);
    const ratio = 1 - remaining / SPECIAL_COOLDOWN_MS;
    bus.emit('power:changed', {
      readyRatio: Phaser.Math.Clamp(ratio, 0, 1),
      ready: remaining <= 0,
      label: this.profile.powerName,
    });

    // --- Aiming & Weapon Sync -------------------------------------------
    this.updateAim(time);
    if (input.consumeSpecial() && time >= this.specialReadyAt) {
      this.triggerSpecialPower(time);
    }
    if (input.consumeFire() && time >= this.nextFireAt) {
      this.triggerPrimaryAttack(time);
    }

    // --- Dash activation ------------------------------------------------
    const dirInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dirInput !== 0 && time >= this.dashUntil) {
      this.facing = dirInput;
      this.setFlipX(dirInput < 0);
    }

    if (input.consumeDash() && this.dashAvailable && time >= this.dashCooldownUntil) {
      this.dashAvailable = false;
      this.dashUntil = time + TUNING.dashMs;
      this.dashCooldownUntil = time + TUNING.dashCooldownMs;
      this.nextGhostAt = 0;
      this.body.setAllowGravity(false);
      this.body.setMaxVelocity(TUNING.dashSpeed * 1.25, TUNING.maxFall);
      this.body.setVelocity(this.facing * TUNING.dashSpeed, 0);
      this.squash(1.24, 0.8);
      audio.playSfx(this.scene, 'dash');
      bus.emit('dash:changed', { ready: false });
      burstParticles(this.scene, this.x, this.y, TEX.particle, this.profile.accentColor, 6, {
        speedMin: 40,
        speedMax: 130,
        angleMin: 0,
        angleMax: 360,
        gravityY: 0,
        lifespan: 220,
        scaleStart: 0.65,
      });
    }

    if (time < this.dashUntil) {
      this.body.setAllowGravity(false);
      this.body.setVelocity(this.facing * TUNING.dashSpeed, 0);
      if (time >= this.nextGhostAt) {
        this.nextGhostAt = time + 34;
        spawnAfterimage(this.scene, this, this.profile.accentColor);
      }

      if (input.consumeJump() && (this.coyote > 0 || this.airJumpsLeft > 0)) {
        this.dashUntil = 0;
        this.body.setAllowGravity(true);
        const grounded = this.coyote > 0;
        if (!grounded) this.airJumpsLeft -= 1;
        this.body.setVelocityY(-TUNING.jumpVelocity);
        this.coyote = 0;
        this.jumpCutDone = false;
        this.squash(0.84, 1.2);
        audio.playSfx(this.scene, grounded ? 'jump' : 'doublejump');
      } else {
        this.play(`${this.animPrefix}-jump`, true);
        this.syncWeaponSprite(time);
        return;
      }
    } else if (!this.body.allowGravity) {
      this.body.setAllowGravity(true);
    }

    const starBoost = time < this.starUntil ? 1.24 : 1;
    const maxRun = TUNING.maxRun * this.profile.speedBonus * starBoost;
    this.body.setMaxVelocity(maxRun * 2.3, TUNING.maxFall);

    this.coyote = onGround ? TUNING.coyoteMs : Math.max(0, this.coyote - delta);
    if (input.consumeJump()) this.buffer = TUNING.jumpBufferMs;
    else this.buffer = Math.max(0, this.buffer - delta);

    const gameScene = this.scene as GameScene;
    const windBias = !onGround ? (gameScene.env?.windForceX ?? 0) : 0;
    const target = dirInput * maxRun + windBias;
    const accel = onGround
      ? dirInput !== 0
        ? TUNING.runAccel
        : TUNING.runDecel
      : TUNING.airAccel;
    this.body.setVelocityX(approach(this.body.velocity.x, target, accel * dt));

    if (this.buffer > 0) {
      if (this.coyote > 0) {
        this.body.setVelocityY(-TUNING.jumpVelocity);
        this.buffer = 0;
        this.coyote = 0;
        this.jumpCutDone = false;
        this.squash(0.82, 1.2);
        audio.playSfx(this.scene, 'jump');
        burstParticles(this.scene, this.x, this.body.bottom - 2, TEX.particle, 0xffffff, 4, {
          speedMin: 20,
          speedMax: 70,
          angleMin: 200,
          angleMax: 340,
          gravityY: 120,
          lifespan: 220,
          scaleStart: 0.5,
        });
      } else if (this.tryAirJump()) {
        this.buffer = 0;
        this.jumpCutDone = false;
        this.squash(0.84, 1.18);
        audio.playSfx(this.scene, 'doublejump');
        burstParticles(this.scene, this.x, this.body.bottom, TEX.particle, 0x7ef2d0, 7, {
          speedMin: 40,
          speedMax: 110,
          angleMin: 160,
          angleMax: 380,
          gravityY: 80,
          lifespan: 260,
          scaleStart: 0.6,
        });
      }
    }

    if (!input.jumpHeld && !this.jumpCutDone && this.body.velocity.y < 0) {
      this.body.setVelocityY(this.body.velocity.y * TUNING.jumpCut);
      this.jumpCutDone = true;
    }

    const vx = Math.abs(this.body.velocity.x);
    if (!onGround) {
      this.play(
        this.body.velocity.y < 0 ? `${this.animPrefix}-jump` : `${this.animPrefix}-fall`,
        true,
      );
    } else if (vx > 24) {
      this.play(`${this.animPrefix}-run`, true);
      if (time >= this.nextStepDustAt) {
        this.nextStepDustAt = time + 190;
        burstParticles(
          this.scene,
          this.x - this.facing * 6,
          this.body.bottom - 2,
          TEX.particle,
          0xcbd5e1,
          2,
          {
            speedMin: 12,
            speedMax: 40,
            angleMin: 210,
            angleMax: 330,
            gravityY: 60,
            lifespan: 180,
            scaleStart: 0.45,
          },
        );
      }
    } else {
      this.play(`${this.animPrefix}-idle`, true);
    }

    if (time < this.starUntil) {
      const palette = [0xfef08a, 0x38f3ff, 0xf472b6, 0x4ade80];
      this.setTint(palette[Math.floor(time / 90) % palette.length]);
      this.starTinted = true;
      bus.emit('form:changed', { form: this.powerForm, starMs: this.starUntil - time });
    } else if (this.starTinted) {
      this.starTinted = false;
      this.clearTint();
      bus.emit('form:changed', { form: this.powerForm, starMs: 0 });
    }

    this.setAlpha(time < this.invulnUntil ? 0.45 + 0.25 * Math.sin(time / 55) : 1);
    this.syncWeaponSprite(time);
  }

  private updateAim(_time: number): void {
    const pointer = this.scene.input.activePointer;
    const mouseShooting =
      Boolean(pointer) && pointer.isDown && (pointer.x !== 0 || pointer.y !== 0);

    if (mouseShooting && pointer) {
      const worldPt = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.lastAimAngle = Math.atan2(worldPt.y - this.y, worldPt.x - this.x);
      this.facing = Math.cos(this.lastAimAngle) >= 0 ? 1 : -1;
      this.setFlipX(this.facing < 0);
    } else {
      this.lastAimAngle = this.facing >= 0 ? 0 : Math.PI;
    }

    if (this.recoilOffset > 0) this.recoilOffset = Math.max(0, this.recoilOffset - 0.8);
  }

  private syncWeaponSprite(time: number): void {
    const handX = this.x + this.facing * 8 - Math.cos(this.lastAimAngle) * this.recoilOffset;
    const handY = this.y + 4;
    this.weaponSprite.setPosition(handX, handY);
    this.weaponSprite.setVisible(!this.dead);

    if (this.weapon.type === 'melee') {
      this.weaponSprite.setFlipX(this.facing < 0);
      this.weaponSprite.setFlipY(false);
      const swinging = time < this.swingUntil;
      this.weaponSprite.setRotation(
        this.facing >= 0 ? (swinging ? 1.05 : -0.35) : swinging ? -1.05 : 0.35,
      );
    } else {
      this.weaponSprite.setFlipX(false);
      this.weaponSprite.setFlipY(Math.cos(this.lastAimAngle) < 0);
      this.weaponSprite.setRotation(this.lastAimAngle);
    }
  }

  private triggerPrimaryAttack(time: number): void {
    const game = this.scene as GameScene;
    const w = this.weapon;
    this.nextFireAt = time + w.cooldown * 1000;
    this.recoilOffset = 6;

    const originX = this.x + this.facing * 12;
    const originY = this.y + 2;

    if (this.powerForm === 'fire') {
      audio.playSfx(this.scene, 'fireball', { volume: 0.65 });
      new Projectile(
        game,
        originX + Math.cos(this.lastAimAngle) * 14,
        originY - 4,
        Math.cos(this.lastAimAngle) * 390,
        Math.sin(this.lastAimAngle) * 320 - 110,
        {
          fromPlayer: true,
          dmg: 38,
          lifespanMs: 2100,
          tint: 0xf97316,
          gravityY: 640,
          bounce: true,
          scale: 1.15,
        },
      );
    }

    if (w.type === 'melee') {
      this.swingUntil = time + 200;
      audio.playSfx(this.scene, 'dash', { rate: 1.4, volume: 0.45 });

      const range = w.range ?? 74;
      // Draw crisp slash arc
      const arc = this.scene.add
        .arc(originX + this.facing * 16, originY, range * 0.55, -60, 60, false, w.color, 0.25)
        .setStrokeStyle(4, w.color, 0.95)
        .setDepth(DEPTH.effects);
      if (this.facing < 0) arc.setScale(-1, 1);
      this.scene.tweens.add({
        targets: arc,
        alpha: 0,
        scaleX: this.facing < 0 ? -1.25 : 1.25,
        scaleY: 1.25,
        duration: 160,
        onComplete: () => arc.destroy(),
      });

      game.applyMeleeHit(originX, originY, this.facing, range, w.dmg);

      if (w.id === 'shamshir') {
        new Projectile(game, originX + this.facing * 16, originY, this.facing * 440, 0, {
          fromPlayer: true,
          dmg: 26,
          lifespanMs: 360,
          tint: w.color,
          slashWave: true,
        });
      }
      return;
    }

    if (w.type === 'throw') {
      audio.playSfx(this.scene, 'jump', { rate: 1.3, volume: 0.4 });
      new Projectile(
        game,
        originX,
        originY - 6,
        Math.cos(this.lastAimAngle) * w.speed,
        Math.sin(this.lastAimAngle) * w.speed - 190,
        {
          fromPlayer: true,
          dmg: w.dmg,
          lifespanMs: 1450,
          tint: w.color,
          gravityY: 660,
          bounce: true,
          explosive: true,
        },
      );
      return;
    }

    audio.playSfx(this.scene, 'dash', { rate: w.pellets > 1 ? 0.9 : 1.65, volume: 0.35 });
    for (let i = 0; i < w.pellets; i++) {
      const angle = this.lastAimAngle + (Math.random() - 0.5) * w.spread;
      new Projectile(
        game,
        originX + Math.cos(angle) * 14,
        originY + Math.sin(angle) * 14,
        Math.cos(angle) * w.speed,
        Math.sin(angle) * w.speed,
        {
          fromPlayer: true,
          dmg: w.dmg,
          lifespanMs: 1200,
          tint: w.color,
          explosive: w.explosive,
          cryo: w.cryo,
        },
      );
    }
    burstParticles(
      this.scene,
      originX + Math.cos(this.lastAimAngle) * 18,
      originY + Math.sin(this.lastAimAngle) * 18,
      TEX.particle,
      w.color,
      4,
      { speedMin: 30, speedMax: 100, gravityY: 0, lifespan: 150, scaleStart: 0.5 },
    );
  }

  private triggerSpecialPower(time: number): void {
    const game = this.scene as GameScene;
    this.specialReadyAt = time + SPECIAL_COOLDOWN_MS;
    audio.playSfx(this.scene, 'shard', { rate: 1.1, volume: 0.7 });
    this.scene.cameras.main.shake(90, 0.005);
    floatingPopup(
      this.scene,
      this.x,
      this.y - 34,
      `⚡ ${this.profile.powerName.toUpperCase()}!`,
      '#38f3ff',
      '13px',
    );

    const cx = this.x;
    const cy = this.y;
    const aim = this.lastAimAngle;

    if (this.heroId === 'morog' || this.heroId === 'raja') {
      for (let i = -2; i <= 2; i++) {
        const a = aim + i * 0.16;
        new Projectile(game, cx, cy, Math.cos(a) * 560, Math.sin(a) * 560, {
          fromPlayer: true,
          dmg: 28,
          lifespanMs: 1100,
          tint: i === 0 ? 0xfbbf24 : i % 2 === 0 ? 0x10b981 : 0xfb7185,
          explosive: i === 0,
        });
      }
    } else if (this.heroId === 'babu') {
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        new Projectile(game, cx, cy, Math.cos(a) * 420, Math.sin(a) * 420, {
          fromPlayer: true,
          dmg: 32,
          lifespanMs: 900,
          tint: 0x38f3ff,
          cryo: true,
        });
      }
    } else if (this.heroId === 'sundar') {
      this.invulnUntil = Math.max(this.invulnUntil, time + 550);
      this.body.setVelocityX(this.facing * 560);
      spawnAfterimage(this.scene, this, 0xf97316);
      for (let i = -2; i <= 2; i++) {
        const a = aim + i * 0.14;
        new Projectile(game, cx, cy, Math.cos(a) * 620, Math.sin(a) * 620, {
          fromPlayer: true,
          dmg: 26,
          lifespanMs: 950,
          tint: 0xf97316,
          slashWave: true,
        });
      }
    } else if (this.heroId === 'kankal' || this.heroId === 'zara') {
      for (let i = 0; i < 4; i++) {
        new Projectile(
          game,
          cx + Math.cos(aim) * (i * 18),
          cy + Math.sin(aim) * (i * 18),
          Math.cos(aim) * 760,
          Math.sin(aim) * 760,
          {
            fromPlayer: true,
            dmg: 40,
            lifespanMs: 950,
            tint: this.heroId === 'kankal' ? 0xfbbf24 : 0x38f3ff,
            pierce: true,
            scale: 1.4,
          },
        );
      }
    } else {
      for (let i = -1; i <= 1; i++) {
        const a = aim + i * 0.19;
        new Projectile(game, cx, cy, Math.cos(a) * 450, Math.sin(a) * 450 - 90, {
          fromPlayer: true,
          dmg: 48,
          lifespanMs: 1400,
          tint: 0xff6b35,
          gravityY: 360,
          explosive: true,
        });
      }
    }
  }

  bounce(strength = TUNING.stompBounce): void {
    this.dashUntil = 0;
    this.stompGraceUntil = this.scene.time.now + 320;
    this.body.setAllowGravity(true);
    this.body.setVelocityY(-strength);
    this.jumpCutDone = true;
    this.refillMobility();
    this.squash(0.84, 1.18);
  }

  protected tryAirJump(): boolean {
    return false;
  }

  springBounce(): void {
    this.dashUntil = 0;
    this.body.setAllowGravity(true);
    this.body.setVelocityY(-TUNING.springVelocity);
    this.jumpCutDone = false;
    this.refillMobility();
    this.squash(0.8, 1.25);
    audio.playSfx(this.scene, 'spring');
  }

  hurt(fromX: number, time: number): boolean {
    if (this.dead || this.isInvulnerable(time) || this.isStompProtected(time)) return false;

    this.dashUntil = 0;
    this.body.setAllowGravity(true);
    this.invulnUntil = time + TUNING.invulnMs;
    const away = this.x < fromX ? -1 : 1;
    this.body.setVelocity(away * TUNING.knockbackX, -TUNING.knockbackY);
    this.play(`${this.animPrefix}-hurt`, true);
    audio.playSfx(this.scene, 'hurt');

    // Classic Mario power-form shield shrink instead of losing a heart
    if (this.powerForm !== 'normal') {
      this.setPowerForm('normal');
      floatingPopup(this.scene, this.x, this.y - 34, 'SHIELD LOST!', '#fb923c', '12px');
      this.setTint(0xfb923c);
      this.scene.time.delayedCall(180, () => {
        if (this.scene && !this.starTinted) this.clearTint();
      });
      return false;
    }

    this.setTint(0xff8a8a);
    this.scene.time.delayedCall(160, () => {
      if (this.scene && !this.starTinted) this.clearTint();
    });
    return true;
  }

  kill(): void {
    if (this.dead) return;
    this.dead = true;
    this.dashUntil = 0;
    this.weaponSprite.setVisible(false);
    this.body.checkCollision.none = true;
    this.body.setAllowGravity(true);
    this.body.setVelocity(0, -260);
    this.play(`${this.animPrefix}-hurt`, true);
    this.setTint(0xff6b6b);
    audio.playSfx(this.scene, 'hurt');
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      y: this.y - 48,
      duration: 550,
      delay: 120,
    });
  }

  private squash(sx: number, sy: number): void {
    const base = this.baseScale;
    this.scene.tweens.killTweensOf(this);
    this.setScale(sx * base, sy * base);
    this.scene.tweens.add({
      targets: this,
      scaleX: base,
      scaleY: base,
      duration: 130,
      ease: 'Back.easeOut',
    });
  }
}
