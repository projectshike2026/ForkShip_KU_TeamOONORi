import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { burstParticles, spawnAfterimage } from '@/core/juice';
import { TEX } from '@/core/textures';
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

/**
 * Enhanced character controller with:
 *   1. Smooth acceleration + deceleration
 *   2. Variable-height jump + coyote time + jump buffer
 *   3. Double jump (extensible via tryAirJump)
 *   4. Directional air/ground dash with afterimages & jump-cancel
 *   5. One-way platform drop-through (ArrowDown / S)
 *   6. Squash/stretch and landing/running dust juice
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly spec: PlayerSpec;
  dead = false;
  dropThroughUntil = 0;

  private coyote = 0;
  private buffer = 0;
  private jumpCutDone = true;
  private invulnUntil = 0;
  private facing = 1;

  protected airJumpsLeft = 0;
  private dashAvailable = true;
  private dashUntil = 0;
  private dashCooldownUntil = 0;
  private nextGhostAt = 0;
  private nextStepDustAt = 0;
  private wasOnGround = false;

  constructor(scene: Phaser.Scene, x: number, y: number, spec: PlayerSpec) {
    super(scene, x, y, spec.texture, spec.anims.idle[0] ?? 0);
    this.spec = spec;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.player);
    this.body.setSize(spec.body.width, spec.body.height);
    this.body.setOffset(spec.body.offsetX, spec.body.offsetY);
    this.body.setCollideWorldBounds(false);
    this.play(PLAYER_ANIM.idle);
  }

  get direction(): number {
    return this.facing;
  }

  get isDashing(): boolean {
    return this.scene.time.now < this.dashUntil;
  }

  isInvulnerable(time: number): boolean {
    return time < this.invulnUntil;
  }

  /** Refill air-jump + dash (called on ground landing and DashCrystal pickup). */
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
      this.squash(1.22, 0.8);
      burstParticles(this.scene, this.x, this.body.bottom - 2, TEX.particle, 0xe2e8f0, 4, {
        speedMin: 20,
        speedMax: 80,
        angleMin: 190,
        angleMax: 350,
        gravityY: 160,
        lifespan: 240,
        scaleStart: 0.55,
      });
    }
    if (onGround) {
      this.refillMobility();
    }
    this.wasOnGround = onGround;

    // Drop through one-way platforms on Down / S
    if (onGround && input.consumeDown()) {
      this.dropThroughUntil = time + 190;
      this.y += 2;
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
      this.body.setMaxVelocity(TUNING.dashSpeed * 1.2, TUNING.maxFall);
      this.body.setVelocity(this.facing * TUNING.dashSpeed, 0);
      this.squash(1.28, 0.78);
      audio.playSfx(this.scene, 'dash');
      bus.emit('dash:changed', { ready: false });
      burstParticles(this.scene, this.x, this.y, TEX.particle, 0x5eead4, 6, {
        speedMin: 40,
        speedMax: 130,
        angleMin: 0,
        angleMax: 360,
        gravityY: 0,
        lifespan: 220,
        scaleStart: 0.7,
      });
    }

    // --- Active dash movement -------------------------------------------
    if (time < this.dashUntil) {
      this.body.setAllowGravity(false);
      this.body.setVelocity(this.facing * TUNING.dashSpeed, 0);
      if (time >= this.nextGhostAt) {
        this.nextGhostAt = time + 34;
        spawnAfterimage(this.scene, this, 0x5eead4);
      }

      // Allow jump-cancel out of a dash for crisp speedrun tech
      if (input.consumeJump() && (this.coyote > 0 || this.airJumpsLeft > 0)) {
        this.dashUntil = 0;
        this.body.setAllowGravity(true);
        const grounded = this.coyote > 0;
        if (!grounded) this.airJumpsLeft -= 1;
        this.body.setVelocityY(-TUNING.jumpVelocity);
        this.coyote = 0;
        this.jumpCutDone = false;
        this.squash(0.8, 1.24);
        audio.playSfx(this.scene, grounded ? 'jump' : 'doublejump');
      } else {
        this.play(PLAYER_ANIM.jump, true);
        return;
      }
    } else if (!this.body.allowGravity) {
      this.body.setAllowGravity(true);
    }

    // Terminal velocity
    this.body.setMaxVelocity(TUNING.maxRun * 2.2, TUNING.maxFall);

    // --- Coyote time + jump buffer --------------------------------------
    this.coyote = onGround ? TUNING.coyoteMs : Math.max(0, this.coyote - delta);
    if (input.consumeJump()) this.buffer = TUNING.jumpBufferMs;
    else this.buffer = Math.max(0, this.buffer - delta);

    // --- Horizontal movement --------------------------------------------
    const target = dirInput * TUNING.maxRun;
    const accel = onGround
      ? dirInput !== 0
        ? TUNING.runAccel
        : TUNING.runDecel
      : TUNING.airAccel;
    this.body.setVelocityX(approach(this.body.velocity.x, target, accel * dt));

    // --- Jump / Air Jump ------------------------------------------------
    if (this.buffer > 0) {
      if (this.coyote > 0) {
        this.body.setVelocityY(-TUNING.jumpVelocity);
        this.buffer = 0;
        this.coyote = 0;
        this.jumpCutDone = false;
        this.squash(0.78, 1.24);
        audio.playSfx(this.scene, 'jump');
        burstParticles(this.scene, this.x, this.body.bottom - 2, TEX.particle, 0xffffff, 4, {
          speedMin: 20,
          speedMax: 70,
          angleMin: 200,
          angleMax: 340,
          gravityY: 120,
          lifespan: 220,
          scaleStart: 0.55,
        });
      } else if (this.tryAirJump()) {
        this.buffer = 0;
        this.jumpCutDone = false;
        this.squash(0.8, 1.22);
        audio.playSfx(this.scene, 'doublejump');
        burstParticles(this.scene, this.x, this.body.bottom, TEX.particle, 0x7ef2d0, 7, {
          speedMin: 40,
          speedMax: 110,
          angleMin: 160,
          angleMax: 380,
          gravityY: 80,
          lifespan: 260,
          scaleStart: 0.65,
        });
      }
    }

    // Variable jump height cut
    if (!input.jumpHeld && !this.jumpCutDone && this.body.velocity.y < 0) {
      this.body.setVelocityY(this.body.velocity.y * TUNING.jumpCut);
      this.jumpCutDone = true;
    }

    // --- Animation & Run Dust -------------------------------------------
    const vx = Math.abs(this.body.velocity.x);
    if (!onGround) {
      this.play(this.body.velocity.y < 0 ? PLAYER_ANIM.jump : PLAYER_ANIM.fall, true);
    } else if (vx > 24) {
      this.play(PLAYER_ANIM.run, true);
      if (time >= this.nextStepDustAt) {
        this.nextStepDustAt = time + 190;
        burstParticles(this.scene, this.x - this.facing * 6, this.body.bottom - 2, TEX.particle, 0xcbd5e1, 2, {
          speedMin: 12,
          speedMax: 40,
          angleMin: 210,
          angleMax: 330,
          gravityY: 60,
          lifespan: 180,
          scaleStart: 0.45,
        });
      }
    } else {
      this.play(PLAYER_ANIM.idle, true);
    }

    // --- Invulnerability blink ------------------------------------------
    this.setAlpha(this.isInvulnerable(time) ? 0.45 + 0.25 * Math.sin(time / 55) : 1);
  }

  /** A stomp bounce. Refills air jump & dash so chaining feels electric. */
  bounce(strength = TUNING.stompBounce): void {
    this.dashUntil = 0;
    this.body.setAllowGravity(true);
    this.body.setVelocityY(-strength);
    this.jumpCutDone = true;
    this.refillMobility();
    this.squash(0.82, 1.2);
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
    this.squash(0.75, 1.3);
    audio.playSfx(this.scene, 'spring');
  }

  hurt(fromX: number, time: number): boolean {
    if (this.dead || this.isInvulnerable(time)) return false;

    this.dashUntil = 0;
    this.body.setAllowGravity(true);
    this.invulnUntil = time + TUNING.invulnMs;
    const away = this.x < fromX ? -1 : 1;
    this.body.setVelocity(away * TUNING.knockbackX, -TUNING.knockbackY);
    this.play(PLAYER_ANIM.hurt, true);
    audio.playSfx(this.scene, 'hurt');

    this.setTint(0xff8a8a);
    this.scene.time.delayedCall(150, () => {
      if (this.scene) this.clearTint();
    });
    return true;
  }

  kill(): void {
    if (this.dead) return;
    this.dead = true;
    this.dashUntil = 0;
    this.body.checkCollision.none = true;
    this.body.setAllowGravity(true);
    this.body.setVelocity(0, -260);
    this.play(PLAYER_ANIM.hurt, true);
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
    this.scene.tweens.killTweensOf(this);
    this.setScale(sx, sy);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: 130,
      ease: 'Back.easeOut',
    });
  }
}
