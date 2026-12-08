import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { audio } from '@/core/audio';
import { TEX } from '@/core/textures';
import { clamp } from '@/utils/math';
import type { GameScene } from '@/scenes/GameScene';

export interface NpcOptions {
  name: string;
  lines: string[];
  texture?: string;
}

/**
 * Friendly NPC / Handover Partner supporting both 32x32 and 72x80 HD sprites,
 * with camera-clamped speech bubbles and pulsing indicator.
 */
export class Npc extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly npcName: string;
  private lines: string[];
  private lineIndex = 0;
  private nextTalkAt = 0;
  private bubble?: Phaser.GameObjects.Text;
  private label: Phaser.GameObjects.Text;
  private indicator: Phaser.GameObjects.Text;
  private isHd: boolean;

  constructor(scene: GameScene, x: number, y: number, options: NpcOptions) {
    super(scene, x, y, options.texture ?? TEX.npc);
    this.npcName = options.name;
    this.lines = options.lines.length > 0 ? options.lines : ['...'];
    this.isHd = this.height > 40;

    if (this.isHd) {
      this.setOrigin(0.5, 1);
      this.y = y + GAME.TILE_SIZE / 2 + 4;
    }

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.npcs);

    if (this.isHd) {
      this.body.setSize(30, 48);
      this.body.setOffset(this.width / 2 - 15, this.height - 52);
      this.body.updateFromGameObject();
    } else {
      this.body.setSize(26, 28);
      this.body.setOffset(3, 4);
    }

    scene.groups.npcs.add(this);

    const labelY = this.isHd ? this.y + 2 : this.y + 19;
    const indY = this.isHd ? this.y - 74 : this.y - 24;

    this.label = scene.add
      .text(x, labelY, this.npcName, {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffe9a8',
        stroke: '#0b1220',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.npcs);

    this.indicator = scene.add
      .text(x, indY, '💬', { fontSize: '13px' })
      .setOrigin(0.5)
      .setDepth(DEPTH.npcs);

    scene.tweens.add({
      targets: this.indicator,
      y: indY - 5,
      duration: 750,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.once('destroy', () => {
      this.label.destroy();
      this.indicator.destroy();
      this.bubble?.destroy();
    });
  }

  setLines(lines: string[]): void {
    if (lines.length === 0) return;
    this.lines = lines;
    this.lineIndex = 0;
    this.indicator.setText('✦').setColor('#7ef2d0');
  }

  talk(time: number): void {
    if (time < this.nextTalkAt) return;
    this.nextTalkAt = time + 1250;

    const line = this.lines[this.lineIndex % this.lines.length];
    this.lineIndex += 1;
    audio.playSfx(this.scene, 'coin', { rate: 1.4, volume: 0.3 });
    this.showBubble(line);
  }

  private showBubble(line: string): void {
    this.bubble?.destroy();
    this.indicator.setVisible(false);

    const levelWidthPx = (this.scene as GameScene).level?.widthPx ?? GAME.WIDTH;
    const clampedX = clamp(this.x, 125, Math.max(125, levelWidthPx - 125));
    const startY = Math.max(88, this.isHd ? this.y - 74 : this.y - 24);

    const bubble = this.scene.add
      .text(clampedX, startY, line, {
        fontFamily: GAME.FONT,
        fontSize: '12px',
        color: '#0d1117',
        backgroundColor: '#f4f8ff',
        padding: { x: 9, y: 6 },
        align: 'center',
        wordWrap: { width: 220 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.npcs + 2)
      .setAlpha(0);

    this.bubble = bubble;

    this.scene.tweens.add({
      targets: bubble,
      alpha: 1,
      y: startY - 6,
      duration: 140,
      ease: 'Back.easeOut',
    });

    this.scene.time.delayedCall(3800, () => {
      if (this.bubble !== bubble || !this.active) return;
      this.scene.tweens.add({
        targets: bubble,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          if (this.bubble === bubble) this.bubble = undefined;
          bubble.destroy();
          if (this.active) this.indicator.setVisible(true);
        },
      });
    });
  }
}
