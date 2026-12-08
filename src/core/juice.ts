import Phaser from 'phaser';
import { DEPTH } from '@/config/game';

/**
 * Reusable game-feel ("juice") effects: floating score popups, particle bursts,
 * dash afterimages, and brief non-blocking hitstop.
 */

export function burstParticles(
  scene: Phaser.Scene,
  x: number,
  y: number,
  textureKey: string,
  tint: number,
  quantity: number,
  opts: {
    speedMin?: number;
    speedMax?: number;
    angleMin?: number;
    angleMax?: number;
    gravityY?: number;
    lifespan?: number;
    scaleStart?: number;
  } = {},
): void {
  if (!scene.textures.exists(textureKey)) return;
  const emitter = scene.add.particles(x, y, textureKey, {
    speed: { min: opts.speedMin ?? 55, max: opts.speedMax ?? 190 },
    angle: { min: opts.angleMin ?? 200, max: opts.angleMax ?? 340 },
    lifespan: opts.lifespan ?? 420,
    gravityY: opts.gravityY ?? 500,
    scale: { start: opts.scaleStart ?? 0.9, end: 0 },
    alpha: { start: 1, end: 0 },
    tint,
    emitting: false,
  });
  emitter.setDepth(DEPTH.effects);
  emitter.explode(quantity);
  scene.time.delayedCall((opts.lifespan ?? 420) + 180, () => {
    if (emitter.scene) emitter.destroy();
  });
}

export function floatingPopup(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  color = '#ffe9a8',
  fontSize = '13px',
): void {
  const txt = scene.add
    .text(x, y, label, {
      fontFamily: 'ui-monospace, "Cascadia Mono", Menlo, monospace',
      fontSize,
      fontStyle: 'bold',
      color,
      stroke: '#0b1220',
      strokeThickness: 4,
    })
    .setOrigin(0.5)
    .setDepth(DEPTH.popups);

  scene.tweens.add({
    targets: txt,
    y: y - 28,
    alpha: 0,
    duration: 720,
    ease: 'Cubic.easeOut',
    onComplete: () => txt.destroy(),
  });
}

export function spawnAfterimage(
  scene: Phaser.Scene,
  source: Phaser.GameObjects.Sprite,
  tint = 0x5ce6ff,
): void {
  const ghost = scene.add
    .sprite(source.x, source.y, source.texture.key, source.frame.name)
    .setFlipX(source.flipX)
    .setDepth(DEPTH.player - 1)
    .setTint(tint)
    .setAlpha(0.55);

  scene.tweens.add({
    targets: ghost,
    alpha: 0,
    scaleX: 0.85,
    scaleY: 0.85,
    duration: 180,
    onComplete: () => ghost.destroy(),
  });
}

/**
 * Brief physics hitstop without freezing scene timers or UI.
 */
export function hitstop(scene: Phaser.Scene, ms = 36): void {
  const world = scene.physics?.world;
  if (!world || world.isPaused) return;
  world.pause();
  scene.time.delayedCall(ms, () => {
    if (scene.scene.isActive()) world.resume();
  });
}
