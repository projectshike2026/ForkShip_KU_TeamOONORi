import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { audio } from '@/core/audio';
import { floatingPopup } from '@/core/juice';
import { TEX } from '@/core/textures';
import { tileCenter } from '@/utils/math';
import type { Player } from '@/entities/Player';
import type { GameScene } from '@/scenes/GameScene';

export interface WarpPipeOptions {
  hasPiranha?: boolean;
  warpTileX?: number;
  warpTileY?: number;
  label?: string;
}

/**
 * Classic Mario Emerald Warp Pipe:
 * - Solid collision obstacle you can jump onto.
 * - Optional snapping Piranha Plant emerging periodically from the rim.
 * - Optional Warp Target: stand on the rim and press Down / S to warp!
 */
export class WarpPipe extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly warpTarget?: { x: number; y: number };
  readonly label?: string;
  private piranha?: Phaser.Physics.Arcade.Sprite;
  private piranhaHiddenY = 0;
  private piranhaOpenY = 0;
  private hintText?: Phaser.GameObjects.Text;
  private lastWarpAt = 0;

  constructor(scene: GameScene, x: number, y: number, opts: WarpPipeOptions = {}) {
    super(scene, x, y + GAME.TILE_SIZE / 2, TEX.pipe);
    this.setOrigin(0.5, 1);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.tiles + 2);

    this.body.setSize(44, 62);
    this.body.updateFromGameObject();
    scene.groups.pipes.add(this);

    if (typeof opts.warpTileX === 'number' && typeof opts.warpTileY === 'number') {
      this.warpTarget = {
        x: tileCenter(opts.warpTileX, GAME.TILE_SIZE),
        y: tileCenter(opts.warpTileY, GAME.TILE_SIZE),
      };
      this.label = opts.label ?? 'WARP [S/↓]';
      this.hintText = scene.add
        .text(x, this.body.top - 14, this.label, {
          fontFamily: 'ui-monospace, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#86efac',
          stroke: '#09111d',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.popups)
        .setAlpha(0);
    }

    if (opts.hasPiranha) {
      this.piranhaHiddenY = this.body.top + 20;
      this.piranhaOpenY = this.body.top - 18;
      this.piranha = scene.physics.add.sprite(x, this.piranhaHiddenY, TEX.piranha, 0);
      this.piranha.setDepth(DEPTH.tiles + 1);
      const pBody = this.piranha.body as Phaser.Physics.Arcade.Body;
      pBody.setAllowGravity(false);
      pBody.setImmovable(true);
      pBody.setSize(18, 28);
      pBody.setOffset(3, 4);
      if (scene.anims.exists('piranha-chomp')) {
        this.piranha.play('piranha-chomp');
      }
      scene.groups.hazards.add(this.piranha);
    }

    this.once('destroy', () => {
      this.piranha?.destroy();
      this.hintText?.destroy();
    });
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    const scene = this.scene as GameScene;
    const player = scene.player;

    if (this.piranha && this.piranha.active && player) {
      const playerNearRim = Math.abs(player.x - this.x) < 34;
      const cycle = (time % 3400) / 3400;
      let targetY = this.piranhaHiddenY;
      if (!playerNearRim && cycle > 0.35 && cycle < 0.85) {
        targetY = this.piranhaOpenY;
      }
      this.piranha.y = Phaser.Math.Linear(this.piranha.y, targetY, Math.min(1, delta * 0.012));
      const pBody = this.piranha.body as Phaser.Physics.Arcade.Body;
      pBody.updateFromGameObject();
      pBody.enable = this.piranha.y < this.body.top + 8;
    }

    if (this.hintText && player) {
      const standingOnRim =
        Math.abs(player.x - this.x) <= 26 &&
        Math.abs(player.body.bottom - this.body.top) <= 10;
      this.hintText.setAlpha(standingOnRim ? 1 : 0);
    }
  }

  tryWarp(player: Player, time: number, downHeld: boolean): boolean {
    if (!this.warpTarget || !downHeld) return false;
    if (time < this.lastWarpAt + 900) return false;
    const standingOnRim =
      Math.abs(player.x - this.x) <= 26 &&
      Math.abs(player.body.bottom - this.body.top) <= 10 &&
      player.body.blocked.down;
    if (!standingOnRim) return false;

    this.lastWarpAt = time;
    const scene = this.scene as GameScene;
    audio.playSfx(scene, 'pipe');
    scene.cameras.main.flash(180, 34, 197, 94, false);
    player.body.reset(this.warpTarget.x, this.warpTarget.y);
    floatingPopup(scene, this.warpTarget.x, this.warpTarget.y - 34, 'WARPED!', '#86efac', '13px');
    return true;
  }
}
