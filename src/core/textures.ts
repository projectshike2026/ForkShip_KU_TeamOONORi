import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * Procedural Canvas2D sprites, tiles, enemies, collectibles, and boss art.
 *
 * Every asset is generated cleanly at boot and can still be overridden via
 * PreloadScene PNGs if desired.
 */

export const TEX = {
  hero: 'hero',
  walker: 'walker',
  charger: 'charger',
  drone: 'drone',
  turret: 'turret',
  boss: 'boss',
  projectile: 'projectile',
  npc: 'npc',
  coin: 'coin',
  shard: 'shard',
  heart: 'heart',
  key: 'key',
  gate: 'gate',
  checkpoint: 'checkpoint',
  dashCrystal: 'dash-crystal',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
  tileCrumble: 'tile-crumble',
} as const;

export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#5f4636';
  ctx.fillRect(0, 0, 32, 32);

  // subtle circuit-stone blocks
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.fillRect(0, 15, 32, 2);
  ctx.fillRect(15, 0, 2, 15);
  ctx.fillRect(26, 17, 2, 15);

  const rand = seededRandom(19);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 0; i < 10; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 3 + Math.floor(rand() * 26), 3, 2);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 3 + Math.floor(rand() * 22), 2, 2);
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  ctx.fillStyle = '#3da35d';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#73e28a';
  ctx.fillRect(0, 0, 32, 4);
  ctx.fillStyle = '#b9ffd1';
  ctx.fillRect(2, 1, 8, 1);
  ctx.fillRect(17, 1, 10, 1);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 9, 32, 2);

  ctx.fillStyle = '#3da35d';
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    ctx.fillRect(x, 9, 3, 3);
    ctx.fillRect(x + 1, 12, 1, 2);
  }
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#9e703f';
  ctx.fillRect(0, 5, 32, 9);
  ctx.fillStyle = '#f2be72';
  ctx.fillRect(0, 5, 32, 3);
  ctx.fillStyle = '#fff0c4';
  ctx.fillRect(3, 6, 8, 1);
  ctx.fillRect(18, 6, 9, 1);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, 12, 32, 2);
  ctx.fillStyle = '#604529';
  ctx.fillRect(5, 14, 4, 5);
  ctx.fillRect(23, 14, 4, 5);
}

function drawCrumble(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#7b5548';
  rounded(ctx, 1, 1, 30, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#b07b65';
  ctx.fillRect(3, 2, 26, 4);
  // warning cracks
  ctx.strokeStyle = '#291a16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, 2);
  ctx.lineTo(13, 12);
  ctx.lineTo(10, 21);
  ctx.moveTo(22, 4);
  ctx.lineTo(18, 14);
  ctx.lineTo(24, 24);
  ctx.stroke();
  ctx.fillStyle = '#ffb36b';
  ctx.fillRect(5, 8, 3, 2);
  ctx.fillRect(23, 12, 3, 2);
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#28303d';
  ctx.fillRect(1, 26, 30, 6);
  ctx.fillStyle = '#ff4d6d';
  ctx.fillRect(3, 28, 26, 2);
  ctx.fillStyle = '#e5edf7';
  ctx.strokeStyle = '#18202c';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 10);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#ff6b8b';
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.fillRect(x + 3, 13, 1, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#364152';
  ctx.fillRect(3, 27, 26, 5);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();
  ctx.fillStyle = '#ff477e';
  rounded(ctx, 3, 10, 26, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(6, 11, 20, 3);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#2e4a62';
  rounded(ctx, 0, 2, 96, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#5eead4';
  ctx.fillRect(4, 3, 88, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(2, 16, 92, 4);
  ctx.fillStyle = '#99f6e4';
  [12, 48, 84].forEach((x) => {
    circle(ctx, x, 11, 2.5);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------- items */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = '#b46f0e';
  ctx.fill();
  circle(ctx, 12, 12, 8.2);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  circle(ctx, 12, 12, 5.4);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.fillStyle = '#fff9d6';
  ctx.fillRect(11, 7, 2, 10);
  circle(ctx, 8.5, 8.5, 1.5);
  ctx.fill();
}

function drawShard(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  ctx.beginPath();
  ctx.moveTo(12, 1);
  ctx.lineTo(21, 12);
  ctx.lineTo(12, 23);
  ctx.lineTo(3, 12);
  ctx.closePath();
  ctx.fillStyle = '#06b6d4';
  ctx.fill();
  ctx.strokeStyle = '#cffafe';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, 4);
  ctx.lineTo(17, 12);
  ctx.lineTo(12, 19);
  ctx.lineTo(7, 12);
  ctx.closePath();
  ctx.fillStyle = '#67e8f9';
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, 7, 2, 5);
}

function drawHeart(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  ctx.fillStyle = '#e11d48';
  circle(ctx, 8, 9, 5);
  ctx.fill();
  circle(ctx, 16, 9, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(3.4, 11);
  ctx.lineTo(12, 21);
  ctx.lineTo(20.6, 11);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fda4af';
  circle(ctx, 7, 7.5, 1.8);
  ctx.fill();
}

function drawKey(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  circle(ctx, 8, 12, 4.5);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(12, 10.5, 9, 3);
  ctx.fillRect(16, 13.5, 2.5, 3.5);
  ctx.fillRect(19.5, 13.5, 2, 2.5);
  ctx.fillStyle = '#fff9d6';
  ctx.fillRect(6, 9, 2, 2);
}

function drawGate(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(6, 0, 20, 96);
  ctx.fillStyle = '#f59e0b';
  for (let y = 6; y < 90; y += 16) {
    ctx.fillRect(8, y, 16, 6);
  }
  ctx.fillStyle = '#111827';
  rounded(ctx, 6, 36, 20, 24, 4);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(7, 37, 18, 22);
  circle(ctx, 16, 46, 3.5);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  ctx.fillRect(15, 48, 2, 6);
}

function drawCheckpoint(ctx: Ctx): void {
  // 2 frames of 32x48: frame 0 inactive, frame 1 active
  ctx.clearRect(0, 0, 64, 48);
  const drawOne = (ox: number, active: boolean) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(ox + 6, 42, 20, 6);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox + 14, 8, 4, 34);
    circle(ctx, ox + 16, 6, 4);
    ctx.fillStyle = active ? '#34d399' : '#64748b';
    ctx.fill();
    ctx.fillStyle = active ? '#10b981' : '#475569';
    ctx.beginPath();
    ctx.moveTo(ox + 18, 10);
    ctx.lineTo(ox + 30, 17);
    ctx.lineTo(ox + 18, 24);
    ctx.closePath();
    ctx.fill();
    if (active) {
      ctx.fillStyle = '#a7f3d0';
      ctx.fillRect(ox + 19, 13, 5, 3);
    }
  };
  drawOne(0, false);
  drawOne(32, true);
}

function drawDashCrystal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  ctx.beginPath();
  ctx.moveTo(12, 2);
  ctx.lineTo(20, 12);
  ctx.lineTo(12, 22);
  ctx.lineTo(4, 12);
  ctx.closePath();
  ctx.fillStyle = '#34d399';
  ctx.fill();
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ecfdf5';
  ctx.fillRect(10, 7, 3, 5);
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(13, 8, 6, 88);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(14, 8, 2, 88);
  circle(ctx, 16, 7, 5);
  ctx.fillStyle = '#5eead4';
  ctx.fill();
  ctx.fillStyle = '#14b8a6';
  ctx.beginPath();
  ctx.moveTo(19, 12);
  ctx.lineTo(31, 21);
  ctx.lineTo(19, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#99f6e4';
  ctx.beginPath();
  ctx.moveTo(19, 14);
  ctx.lineTo(27, 20);
  ctx.lineTo(19, 22);
  ctx.closePath();
  ctx.fill();
}

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.strokeStyle = '#9fb4cc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 7);
  ctx.lineTo(16, 2);
  ctx.stroke();
  circle(ctx, 16, 2.5, 2.2);
  ctx.fillStyle = '#7ef2d0';
  ctx.fill();
  ctx.fillStyle = '#3b82f6';
  rounded(ctx, 7, 7, 18, 20, 7);
  ctx.fill();
  ctx.fillStyle = '#60a5fa';
  rounded(ctx, 9, 8, 14, 8, 5);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  rounded(ctx, 9, 13, 14, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(11, 16, 3, 3);
  ctx.fillRect(18, 16, 3, 3);
  ctx.fillStyle = '#1e3a8a';
  rounded(ctx, 8, 26, 6, 4, 2);
  ctx.fill();
  rounded(ctx, 18, 26, 6, 4, 2);
  ctx.fill();
}

/* ---------------------------------------------------------------- enemies */

function drawWalker(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, squash: number, footShift: number) => {
    const h = 18 + squash;
    const top = 30 - h;
    ctx.fillStyle = '#7c3aed';
    rounded(ctx, ox + 6, top, 20, h, 8);
    ctx.fill();
    ctx.fillStyle = '#a78bfa';
    rounded(ctx, ox + 8, top + 2, 16, 7, 5);
    ctx.fill();

    // visor eyes
    ctx.fillStyle = '#1e1b4b';
    rounded(ctx, ox + 8, top + 5, 16, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(ox + 10, top + 7, 4, 3);
    ctx.fillRect(ox + 18, top + 7, 4, 3);

    ctx.fillStyle = '#4c1d95';
    rounded(ctx, ox + 7 + footShift, 27, 7, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 18 - footShift, 27, 7, 4, 2);
    ctx.fill();
  };
  frame(0, 0, 1);
  frame(32, 2, -1);
}

function drawCharger(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, bob: number, foot: number) => {
    // armor shell
    ctx.fillStyle = '#dc2626';
    rounded(ctx, ox + 4, 9 + bob, 24, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#f87171';
    rounded(ctx, ox + 6, 10 + bob, 20, 6, 4);
    ctx.fill();
    // horns facing left by default
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(ox + 6, 12 + bob);
    ctx.lineTo(ox + 1, 7 + bob);
    ctx.lineTo(ox + 9, 15 + bob);
    ctx.closePath();
    ctx.fill();
    // glowing eye
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 7, 15 + bob, 11, 5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 8, 16 + bob, 4, 3);
    // wheels/feet
    ctx.fillStyle = '#450a0a';
    circle(ctx, ox + 10 + foot, 27, 3.5);
    ctx.fill();
    circle(ctx, ox + 22 - foot, 27, 3.5);
    ctx.fill();
  };
  frame(0, 0, 1);
  frame(32, -1, -1);
}

function drawDrone(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, rotorWide: boolean) => {
    // rotor blades
    ctx.fillStyle = '#94a3b8';
    const w = rotorWide ? 24 : 12;
    ctx.fillRect(ox + 16 - w / 2, 5, w, 2);
    ctx.fillRect(ox + 15, 7, 2, 3);
    // body
    ctx.fillStyle = '#0f766e';
    rounded(ctx, ox + 6, 10, 20, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#2dd4bf';
    rounded(ctx, ox + 8, 11, 16, 5, 4);
    ctx.fill();
    // scanner eye
    ctx.fillStyle = '#0f172a';
    circle(ctx, ox + 16, 18, 4.5);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    circle(ctx, ox + 16, 18, 2.4);
    ctx.fill();
  };
  frame(0, true);
  frame(32, false);
}

function drawTurret(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#334155';
  ctx.fillRect(4, 24, 24, 8);
  ctx.fillStyle = '#475569';
  rounded(ctx, 7, 9, 18, 17, 5);
  ctx.fill();
  // barrel left & right indicator
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(2, 14, 7, 5);
  ctx.fillRect(23, 14, 7, 5);
  // core eye
  circle(ctx, 16, 16, 4.5);
  ctx.fillStyle = '#f97316';
  ctx.fill();
  circle(ctx, 16, 16, 2);
  ctx.fillStyle = '#fef08a';
  ctx.fill();
}

function drawProjectile(ctx: Ctx): void {
  ctx.clearRect(0, 0, 14, 14);
  circle(ctx, 7, 7, 6.5);
  ctx.fillStyle = '#f97316';
  ctx.fill();
  circle(ctx, 7, 7, 4);
  ctx.fillStyle = '#fef08a';
  ctx.fill();
  circle(ctx, 7, 7, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}

function drawBoss(ctx: Ctx): void {
  // 2 frames of 64x64 side by side
  ctx.clearRect(0, 0, 128, 64);
  const frame = (ox: number, pulse: number) => {
    // crown / vulnerable core node at top
    ctx.fillStyle = '#fb7185';
    rounded(ctx, ox + 22, 4 + pulse, 20, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 26, 6 + pulse, 12, 4);

    // heavy armored chassis
    ctx.fillStyle = '#312e81';
    rounded(ctx, ox + 8, 13 + pulse, 48, 38, 10);
    ctx.fill();
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + 10, 15 + pulse, 44, 34);

    // visor band
    ctx.fillStyle = '#090d16';
    rounded(ctx, ox + 14, 24 + pulse, 36, 13, 4);
    ctx.fill();
    ctx.fillStyle = '#ff4f94';
    ctx.fillRect(ox + 18, 28 + pulse, 10, 5);
    ctx.fillRect(ox + 36, 28 + pulse, 10, 5);

    // thrusters
    ctx.fillStyle = '#1e1b4b';
    rounded(ctx, ox + 12, 50, 14, 10, 3);
    ctx.fill();
    rounded(ctx, ox + 38, 50, 14, 10, 3);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(ox + 15, 57, 8, 4 - pulse);
    ctx.fillRect(ox + 41, 57, 8, 4 - pulse);
  };
  frame(0, 0);
  frame(64, 2);
}

/* ------------------------------------------------------------------- hero */

function drawHero(ctx: Ctx): void {
  const ink = '#151924';
  const body = '#f59e0b';
  const bodyDark = '#d97706';
  const visor = '#0f172a';
  const eyeGlow = '#5eead4';
  const scarf = '#f43f5e';
  const shoe = '#1e293b';

  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    ctx.save();
    ctx.clearRect(ox, 0, 32, 32);

    const isRun = index >= 1 && index <= 4;
    const phase = isRun ? index - 1 : 0;
    const bob = isRun && phase % 2 === 1 ? 1 : 0;
    const hurt = index === 7;

    let footA = 26;
    let footB = 26;
    let offA = -6;
    let offB = 2;

    if (isRun) {
      const swing = [0, 2, 0, -2][phase] ?? 0;
      const lift = [0, 1, 0, 1][phase] ?? 0;
      offA = -6 + swing;
      offB = 2 - swing;
      footA = 26 - lift;
      footB = 26 - (1 - lift);
    } else if (index === 5) {
      footA = 24;
      footB = 24;
      offA = -5;
      offB = 1;
    } else if (index === 6) {
      offA = -8;
      offB = 4;
    } else if (hurt) {
      footA = 25;
      footB = 25;
      offA = -8;
      offB = 4;
    }

    // flowing scarf tail behind hero
    ctx.fillStyle = scarf;
    const tailDrop = index === 5 ? 3 : isRun && phase % 2 === 0 ? -1 : 0;
    ctx.fillRect(ox + 3, 17 + bob + tailDrop, 7, 3);
    ctx.fillRect(ox + 1, 19 + bob + tailDrop, 4, 2);

    // shoes
    ctx.fillStyle = shoe;
    rounded(ctx, ox + 16 + offA, footA, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 16 + offB, footB, 6, 4, 2);
    ctx.fill();

    // torso + head
    ctx.fillStyle = body;
    rounded(ctx, ox + 8, 6 + bob, 16, 21, 7);
    ctx.fill();
    ctx.fillStyle = bodyDark;
    rounded(ctx, ox + 8, 20 + bob, 16, 7, 5);
    ctx.fill();

    // scarf collar
    ctx.fillStyle = scarf;
    rounded(ctx, ox + 8, 17 + bob, 16, 4, 2);
    ctx.fill();

    // cyber visor
    ctx.fillStyle = visor;
    rounded(ctx, ox + 10, 9 + bob, 13, 7, 3);
    ctx.fill();

    if (hurt) {
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 1.4;
      [13, 19].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(ox + x - 1.5, 11 + bob);
        ctx.lineTo(ox + x + 1.5, 14 + bob);
        ctx.moveTo(ox + x + 1.5, 11 + bob);
        ctx.lineTo(ox + x - 1.5, 14 + bob);
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = eyeGlow;
      ctx.fillRect(ox + 12, 11 + bob, 3, 3);
      ctx.fillRect(ox + 18, 11 + bob, 3, 3);
    }

    // outline
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    rounded(ctx, ox + 8, 6 + bob, 16, 21, 7);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.tileCrumble, 32, 32, drawCrumble);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.shard, 24, 24, drawShard);
  makeCanvas(scene, TEX.heart, 24, 24, drawHeart);
  makeCanvas(scene, TEX.key, 24, 24, drawKey);
  makeCanvas(scene, TEX.gate, 32, 96, drawGate);
  makeCanvas(scene, TEX.dashCrystal, 24, 24, drawDashCrystal);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.turret, 32, 32, drawTurret);
  makeCanvas(scene, TEX.projectile, 14, 14, drawProjectile);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, drawHero);
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE, HERO_FRAME_SIZE);

  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  addStripFrames(scene, TEX.walker, 2, 32, 32);

  makeCanvas(scene, TEX.charger, 64, 32, drawCharger);
  addStripFrames(scene, TEX.charger, 2, 32, 32);

  makeCanvas(scene, TEX.drone, 64, 32, drawDrone);
  addStripFrames(scene, TEX.drone, 2, 32, 32);

  makeCanvas(scene, TEX.checkpoint, 64, 48, drawCheckpoint);
  addStripFrames(scene, TEX.checkpoint, 2, 32, 48);

  makeCanvas(scene, TEX.boss, 128, 64, drawBoss);
  addStripFrames(scene, TEX.boss, 2, 64, 64);
}

function addStripFrames(
  scene: Phaser.Scene,
  key: string,
  count: number,
  width: number,
  height: number,
): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * width, 0, width, height);
  }
}
