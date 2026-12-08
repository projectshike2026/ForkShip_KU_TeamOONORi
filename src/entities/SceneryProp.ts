import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { PropId } from '@/core/hdArt';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Non-blocking atmospheric Bangladesh landmark prop (Tong stall, Guava boat,
 * Palm tree, Shalban stupa, Rickshaw canopy, River buoy).
 */
export class SceneryProp extends Phaser.GameObjects.Image {
  constructor(scene: GameScene, x: number, y: number, propId: PropId, scale = 0.95) {
    const tex = scene.textures.exists(`prop-${propId}`) ? `prop-${propId}` : 'prop-barishal_palm';
    super(scene, x, y + GAME.TILE_SIZE / 2, tex);
    this.setOrigin(0.5, 0.88);
    this.setScale(scale);
    this.setDepth(DEPTH.decor);
    scene.add.existing(this);

    if (propId === 'barishal_nouka' || propId === 'barishal_buoy') {
      scene.tweens.add({
        targets: this,
        y: this.y - 4,
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }
}
