import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { input } from '@/systems/InputManager';

/**
 * On-screen touch controls: Left, Right, Drop, Jump, and Dash.
 */
export class TouchControls {
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene) {
    scene.input.addPointer(4);

    this.makeButton(68, GAME.HEIGHT - 72, 34, '◀', 'left');
    this.makeButton(152, GAME.HEIGHT - 72, 34, '▶', 'right');
    this.makeButton(110, GAME.HEIGHT - 134, 24, '▼', 'down');
    this.makeButton(GAME.WIDTH - 166, GAME.HEIGHT - 72, 34, '⚡', 'dash');
    this.makeButton(GAME.WIDTH - 76, GAME.HEIGHT - 92, 42, '⤒', 'jump');
  }

  private makeButton(
    x: number,
    y: number,
    radius: number,
    glyph: string,
    action: 'left' | 'right' | 'jump' | 'dash' | 'down',
  ): void {
    const circle = this.scene.add
      .circle(x, y, radius, 0xffffff, 0.16)
      .setStrokeStyle(2, 0xffffff, 0.35)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: false });

    const label = this.scene.add
      .text(x, y, glyph, {
        fontFamily: GAME.FONT,
        fontSize: `${Math.round(radius * 0.78)}px`,
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    const press = (down: boolean) => {
      input.setTouch(action, down);
      circle.setFillStyle(0xffffff, down ? 0.35 : 0.16);
    };

    circle.on('pointerdown', () => press(true));
    circle.on('pointerup', () => press(false));
    circle.on('pointerout', () => press(false));
    circle.on('pointerupoutside', () => press(false));

    this.objects.push(circle, label);
  }

  destroy(): void {
    input.setTouch('left', false);
    input.setTouch('right', false);
    input.setTouch('jump', false);
    input.setTouch('dash', false);
    input.setTouch('down', false);
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
  }
}
