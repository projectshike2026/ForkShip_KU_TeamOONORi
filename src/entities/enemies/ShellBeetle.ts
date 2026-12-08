import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { audio } from '@/core/audio';
import { burstParticles, floatingPopup } from '@/core/juice';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';

export type ShellState = 'walk' | 'shell' | 'sliding';

/**
 * Classic Mario Koopa / Armored Beetle:
 * - Walks along ledges.
 * - First stomp retracts it into a stationary shell.
 * - Touching or stomping a stationary shell kicks it into high-speed bowling mode,
 *   knocking down any villains in its path!
 */
export class ShellBeetle extends Enemy {
  shellState: ShellState = 'walk';
  private dir: -1 | 1 = -1;
  private chainKills = 0;
  kickGraceUntil = 0;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y - 6, TEX.shell, 0);

    this.hp = 60;
    this.maxHp = 60;
    this.points = 150;
    this.speed = 68;

    this.body.setSize(24, 24);
    this.body.setOffset(4, 6);
    this.body.setBounce(0);
    this.setDepth(DEPTH.enemies);

    if (scene.anims.exists('shell-walk')) {
      this.play('shell-walk');
    }

    scene.groups.enemies.add(this);
    scene.groups.shells.add(this);
  }

  protected override tick(time: number, _delta: number): void {
    if (this.shellState === 'shell') {
      this.setVelocityX(0);
      return;
    }

    if (this.shellState === 'sliding') {
      if (this.body.blocked.left) this.dir = 1;
      else if (this.body.blocked.right) this.dir = -1;
      this.setVelocityX(this.dir * 340);
      this.setFlipX(this.dir > 0);
      return;
    }

    // Walking state: turn on walls or platform edges
    const scene = this.scene as GameScene;
    if (this.body.blocked.left) this.dir = 1;
    else if (this.body.blocked.right) this.dir = -1;
    else if (this.body.blocked.down) {
      const aheadX = this.x + this.dir * 16;
      const footY = this.body.bottom + 6;
      if (!scene.level.hasFloorAt(aheadX, footY)) {
        this.dir = this.dir === 1 ? -1 : 1;
      }
    }

    const mult = time < this.slowUntil ? 0.5 : 1;
    this.setVelocityX(this.dir * this.speed * mult);
    this.setFlipX(this.dir > 0);
  }

  override takeStomp(time: number): boolean {
    if (!this.alive) return false;

    if (this.shellState === 'walk') {
      this.shellState = 'shell';
      this.anims.stop();
      this.setFrame(1);
      this.setVelocityX(0);
      this.chainKills = 0;
      this.kickGraceUntil = time + 260;
      gameState.addScore(100);
      floatingPopup(this.scene, this.x, this.y - 24, 'SHELL!', '#38bdf8', '12px');
      return false;
    }

    if (this.shellState === 'sliding') {
      this.shellState = 'shell';
      this.setVelocityX(0);
      this.kickGraceUntil = time + 260;
      floatingPopup(this.scene, this.x, this.y - 22, 'STOP!', '#fde047', '11px');
      return false;
    }

    // Stomping a stationary shell kicks it!
    return false;
  }

  kick(fromX: number, time: number): void {
    if (!this.alive) return;
    this.dir = this.x >= fromX ? 1 : -1;
    this.shellState = 'sliding';
    this.anims.stop();
    this.setFrame(1);
    this.chainKills = 0;
    this.kickGraceUntil = time + 280;
    this.setVelocityX(this.dir * 340);
    audio.playSfx(this.scene, 'stomp', { rate: 1.25 });
    floatingPopup(this.scene, this.x, this.y - 24, 'KICK!', '#38bdf8', '12px');
  }

  registerBowlKill(victimX: number, victimY: number): void {
    this.chainKills += 1;
    const pts = Math.min(1600, 200 * this.chainKills);
    gameState.addScore(pts);
    floatingPopup(this.scene, victimX, victimY - 24, `+${pts} BOWL!`, '#38f3ff', '12px');
  }

  override kill(): void {
    if (!this.alive) return;
    super.kill();
    burstParticles(this.scene, this.x, this.y, TEX.particle, 0x38bdf8, 12);
    this.scene.tweens.add({
      targets: this,
      y: this.y - 24,
      angle: 180,
      alpha: 0,
      duration: 280,
      onComplete: () => this.destroy(),
    });
  }
}
