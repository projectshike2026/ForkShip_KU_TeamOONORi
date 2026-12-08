import { audio } from '@/core/audio';
import { floatingPopup } from '@/core/juice';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

type RamState = 'patrol' | 'windup' | 'charge' | 'cooldown';

/**
 * Volt Ram: patrols calmly until spotting the player at eye level, telegraphs
 * with a crisp warning, then charges across the platform.
 */
export class VoltRam extends Enemy {
  private dir = -1;
  private ramState: RamState = 'patrol';
  private stateUntil = 0;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.charger, 0);
    this.body.setSize(24, 24);
    this.body.setOffset(4, 7);
    this.speed = 55;
    this.points = 175;
    this.play('charger-run');
    scene.groups.enemies.add(this);
  }

  protected tick(time: number, _delta: number): void {
    const game = this.scene as GameScene;
    const level = game.level;
    const player = game.player;

    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    const hasFloorAhead = (): boolean => {
      if (!level || !this.body.blocked.down) return true;
      const aheadX = this.x + this.dir * (this.body.halfWidth + 6);
      return level.hasFloorAt(aheadX, this.body.bottom + 4);
    };

    switch (this.ramState) {
      case 'patrol': {
        if (!hasFloorAhead()) this.dir *= -1;
        this.setVelocityX(this.dir * this.speed);
        this.clearTint();

        if (player && !player.dead && this.body.blocked.down) {
          const dx = player.x - this.x;
          const dy = Math.abs(player.y - this.y);
          if (dy < 44 && Math.abs(dx) < 240 && Math.sign(dx) === this.dir) {
            this.ramState = 'windup';
            this.stateUntil = time + 260;
            this.setVelocityX(0);
            this.setTint(0xfef08a);
            floatingPopup(this.scene, this.x, this.y - 22, '!', '#fde047', '15px');
          }
        }
        break;
      }

      case 'windup': {
        this.setVelocityX(0);
        if (time >= this.stateUntil) {
          this.ramState = 'charge';
          this.stateUntil = time + 650;
          this.setTint(0xff8080);
          audio.playSfx(this.scene, 'dash', { rate: 1.25, volume: 0.35 });
        }
        break;
      }

      case 'charge': {
        if (!hasFloorAhead()) {
          this.setVelocityX(0);
          this.ramState = 'cooldown';
          this.stateUntil = time + 650;
          this.clearTint();
          break;
        }
        this.setVelocityX(this.dir * 225);
        if (time >= this.stateUntil) {
          this.ramState = 'cooldown';
          this.stateUntil = time + 650;
          this.clearTint();
        }
        break;
      }

      case 'cooldown': {
        this.setVelocityX(0);
        if (time >= this.stateUntil) {
          this.ramState = 'patrol';
        }
        break;
      }
    }

    this.setFlipX(this.dir > 0);
  }
}
