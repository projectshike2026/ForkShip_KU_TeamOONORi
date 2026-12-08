import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { TimePhase, WeatherMode } from '@/content/storyMap1';

interface MarioSkyPalette {
  top: number;
  bottom: number;
  farHill: number;
  nearHill: number;
  bushColor: number;
  cloudColor: number;
  stars: number;
  showClouds: boolean;
  sunOrMoon: number;
  isNight: boolean;
}

const PHASE_PALETTES: Record<TimePhase, MarioSkyPalette> = {
  // World 1-1 / 1-2: Iconic Classic Super Mario Overworld Cornflower Blue!
  dawn: {
    top: 0x5c94fc,
    bottom: 0x93c5fd,
    farHill: 0x16a34a,
    nearHill: 0x22c55e,
    bushColor: 0x4ade80,
    cloudColor: 0xffffff,
    stars: 0,
    showClouds: true,
    sunOrMoon: 0xfef08a,
    isNight: false,
  },
  day: {
    top: 0x5c94fc,
    bottom: 0xbae6fd,
    farHill: 0x15803d,
    nearHill: 0x22c55e,
    bushColor: 0x4ade80,
    cloudColor: 0xffffff,
    stars: 0,
    showClouds: true,
    sunOrMoon: 0xfde047,
    isNight: false,
  },
  // World 1-3: Classic Mario Athletic Golden Sky
  dusk: {
    top: 0x3b82f6,
    bottom: 0xfdba74,
    farHill: 0x16a34a,
    nearHill: 0x4ade80,
    bushColor: 0x86efac,
    cloudColor: 0xfffbeb,
    stars: 0,
    showClouds: true,
    sunOrMoon: 0xfb923c,
    isNight: false,
  },
  // World 1-4: Classic Mario Crisp Starlight Overworld
  midnight: {
    top: 0x0f1a46,
    bottom: 0x1e3a8a,
    farHill: 0x0f766e,
    nearHill: 0x14b8a6,
    bushColor: 0x2dd4bf,
    cloudColor: 0xe2e8f0,
    stars: 0.9,
    showClouds: true,
    sunOrMoon: 0xf8fafc,
    isNight: true,
  },
  // World 1-5: Classic Mario 1-2 Underground Cobalt Stone
  predawn: {
    top: 0x030712,
    bottom: 0x0f172a,
    farHill: 0x1e293b,
    nearHill: 0x0f172a,
    bushColor: 0x334155,
    cloudColor: 0x1e293b,
    stars: 0.25,
    showClouds: false,
    sunOrMoon: 0x38bdf8,
    isNight: true,
  },
  // World 1-6: Classic Mario 1-4 Boss Castle Fortress
  stormdawn: {
    top: 0x18070e,
    bottom: 0x310e19,
    farHill: 0x451a27,
    nearHill: 0x2b1019,
    bushColor: 0x64748b,
    cloudColor: 0x475569,
    stars: 0.15,
    showClouds: false,
    sunOrMoon: 0xf43f5e,
    isNight: true,
  },
};

/**
 * Classic Super Mario Bros Overworld / Underground / Castle Scenery Renderer:
 * Cornflower blue sky, triple-puff Mario clouds with dot eyes, dotted green
 * hills, lush scalloped Mario bushes, and high-clarity underground/castle stages.
 */
export class EnvironmentController {
  windForceX = 0;

  constructor(
    private scene: Phaser.Scene,
    timePhase: TimePhase,
    _weather: WeatherMode,
    widthPx: number,
  ) {
    const pal = PHASE_PALETTES[timePhase] ?? PHASE_PALETTES.dawn;
    scene.cameras.main.setBackgroundColor(pal.top);
    this.drawClassicMarioScenery(pal, widthPx);
  }

  private drawClassicMarioScenery(pal: MarioSkyPalette, widthPx: number): void {
    // 1. Clean 2-tone or smooth classic Mario sky gradient
    const sky = this.scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.background);
    const bands = 10;
    const cTop = Phaser.Display.Color.IntegerToColor(pal.top);
    const cBot = Phaser.Display.Color.IntegerToColor(pal.bottom);
    for (let i = 0; i < bands; i++) {
      const col = Phaser.Display.Color.Interpolate.ColorWithColor(cTop, cBot, bands - 1, i);
      sky.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      sky.fillRect(0, (i * GAME.HEIGHT) / bands, GAME.WIDTH, GAME.HEIGHT / bands + 2);
    }

    // Optional twinkling stars for Night / Underground / Castle
    if (pal.stars > 0) {
      const stars = this.scene.add.graphics().setScrollFactor(0.05).setDepth(DEPTH.background + 2);
      for (let i = 0; i < 48; i++) {
        const sx = (i * 197) % (GAME.WIDTH + 100);
        const sy = (i * 89) % (GAME.HEIGHT * 0.65);
        stars.fillStyle(0xffffff, pal.stars * (0.4 + (i % 3) * 0.2));
        stars.fillCircle(sx, sy, i % 4 === 0 ? 1.8 : 1.1);
      }
    }

    // 2. Classic Mario Puffy White Clouds (with iconic little vertical dot eyes!)
    if (pal.showClouds) {
      const clouds = this.scene.add.graphics().setScrollFactor(0.18).setDepth(DEPTH.hills - 1);
      const span = widthPx * 0.35 + GAME.WIDTH;
      for (let cx = 70; cx < span + 180; cx += 220) {
        const cy = 92 + ((cx * 3) % 78);
        const twin = ((cx / 220) | 0) % 2 === 1;
        clouds.fillStyle(pal.cloudColor, 0.96);
        clouds.fillCircle(cx, cy, 22);
        clouds.fillCircle(cx + 22, cy - 8, 26);
        clouds.fillCircle(cx + 46, cy, 22);
        if (twin) clouds.fillCircle(cx + 68, cy + 2, 18);
        clouds.fillRect(cx - 8, cy + 2, twin ? 84 : 62, 18);

        // Classic SMB3-style cute vertical cloud eyes
        if (!pal.isNight) {
          clouds.fillStyle(0x1e293b, 0.72);
          clouds.fillRect(cx + 18, cy - 8, 3, 7);
          clouds.fillRect(cx + 26, cy - 8, 3, 7);
        }
      }
    }

    // 3. Classic Rounded Mario Overworld Hills (dotted silhouettes!)
    const hillSpan = widthPx * 0.38 + GAME.WIDTH;
    const farHills = this.scene.add.graphics().setScrollFactor(0.28).setDepth(DEPTH.hills);
    for (let hx = 40; hx < hillSpan + 240; hx += 290) {
      const big = ((hx / 290) | 0) % 2 === 0;
      const rad = big ? 96 : 64;
      const baseY = GAME.HEIGHT - 36;
      farHills.fillStyle(pal.farHill, 1);
      farHills.fillCircle(hx, baseY, rad);
      farHills.fillStyle(0x0f172a, 0.22);
      farHills.fillCircle(hx - rad * 0.28, baseY - rad * 0.42, 7);
      farHills.fillCircle(hx + rad * 0.22, baseY - rad * 0.24, 9);
    }

    // 4. Scalloped Mario Bushes near horizon
    const bushSpan = widthPx * 0.5 + GAME.WIDTH;
    const bushes = this.scene.add.graphics().setScrollFactor(0.42).setDepth(DEPTH.hills + 1);
    for (let bx = 130; bx < bushSpan + 220; bx += 260) {
      const by = GAME.HEIGHT - 44;
      bushes.fillStyle(pal.nearHill, 1);
      bushes.fillCircle(bx, by, 20);
      bushes.fillCircle(bx + 24, by - 8, 24);
      bushes.fillCircle(bx + 48, by, 20);
      bushes.fillStyle(pal.bushColor, 0.85);
      bushes.fillCircle(bx + 24, by - 12, 12);
    }
  }

  update(_time: number, _playerX: number, _playerY: number): void {
    // Classic crisp Mario controls never add random wind drift.
    this.windForceX = 0;
  }
}
