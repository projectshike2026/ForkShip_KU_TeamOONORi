import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { seededRandom } from '@/utils/math';
import type { Theme } from '@/types';

/**
 * Multi-layer parallax sky, gradient bands, twinkling stars, circuit spires,
 * and drifting ambient motes tailored to each theme.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  // Sky gradient bands pinned to camera
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.background);
  const bands = 12;
  const topColor = Phaser.Display.Color.IntegerToColor(theme.sky);
  const botColor = Phaser.Display.Color.IntegerToColor(theme.skyBottom);

  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const col = Phaser.Display.Color.Interpolate.ColorWithColor(topColor, botColor, 100, t * 100);
    const hex = Phaser.Display.Color.GetColor(col.r, col.g, col.b);
    sky.fillStyle(hex, 1);
    sky.fillRect(0, (i * GAME.HEIGHT) / bands, GAME.WIDTH, GAME.HEIGHT / bands + 2);
  }

  // Twinkling starfield for dark themes
  if (theme.starAlpha > 0) {
    const rand = seededRandom(42);
    const stars = scene.add.graphics().setScrollFactor(0.05).setDepth(DEPTH.background + 2);
    for (let i = 0; i < 65; i++) {
      const sx = rand() * (GAME.WIDTH + 180);
      const sy = rand() * (GAME.HEIGHT * 0.72);
      const r = rand() > 0.8 ? 2 : 1;
      stars.fillStyle(0xffffff, theme.starAlpha * (0.4 + rand() * 0.6));
      stars.fillRect(sx, sy, r, r);
    }
  }

  // Sun / cyber-moon
  const sun = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hills - 2);
  sun.fillStyle(theme.accent, 0.14);
  sun.fillCircle(GAME.WIDTH - 140, 105, 86);
  sun.fillStyle(0xffffff, 0.24);
  sun.fillCircle(GAME.WIDTH - 140, 105, 52);

  // Far hills + distant circuit monolith silhouettes
  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.22).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 240; x += 180) {
    far.fillEllipse(x, GAME.HEIGHT - 12, 340, 230);
    far.fillRect(x - 16, GAME.HEIGHT - 210, 32, 160);
    far.fillStyle(theme.accent, 0.28);
    far.fillRect(x - 4, GAME.HEIGHT - 196, 8, 22);
    far.fillStyle(theme.hillFar, 1);
  }

  // Near hills
  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add.graphics().setScrollFactor(0.45).setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 240; x += 240) {
    near.fillEllipse(x, GAME.HEIGHT + 16, 430, 215);
  }

  // Soft clouds / mist
  const cloudWidth = widthPx * 0.12 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, theme.starAlpha > 0.5 ? 0.35 : 0.72);
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 250) {
    const y = 66 + ((seed = (seed * 7 + 5) % 11) / 11) * 105;
    clouds.fillEllipse(x, y, 155, 32);
    clouds.fillEllipse(x + 48, y - 12, 104, 28);
  }

  // Gentle drifting ambient motes / fireflies
  if (scene.textures.exists(TEX.particle)) {
    const motes = scene.add.particles(0, 0, TEX.particle, {
      x: { min: 0, max: Math.max(widthPx, GAME.WIDTH) },
      y: { min: 40, max: GAME.HEIGHT - 40 },
      lifespan: 4500,
      speedY: { min: -16, max: -4 },
      speedX: { min: -10, max: 10 },
      scale: { start: 0.45, end: 0 },
      alpha: { start: 0.5, end: 0 },
      tint: theme.accent,
      frequency: 260,
      quantity: 1,
    });
    motes.setDepth(DEPTH.decor);
  }
}
