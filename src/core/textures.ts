import Phaser from 'phaser';
import {
  drawHeroHD,
  drawPropHD,
  drawVillainHD,
  drawWeaponHD,
  type HeroId,
  type PropId,
  type VillainId,
  type WeaponId,
} from '@/core/hdArt';
import { seededRandom } from '@/utils/math';

/**
 * Generates clean HD cel-shaded vector sprites, weapons, props, and
 * upgraded terrain tiles at boot into Phaser CanvasTextures.
 */

export const HERO_IDS: HeroId[] = [
  'morog',
  'raja',
  'babu',
  'sundar',
  'kankal',
  'karim',
  'zara',
];

export const VILLAIN_IDS: VillainId[] = [
  'enforcer',
  'smuggler',
  'boneraider',
  'jolodoshu',
  'denguex',
  'boss',
];

export const WEAPON_IDS: WeaponId[] = [
  'pistol',
  'rifle',
  'shotgun',
  'ramdao',
  'shamshir',
  'flarecannon',
  'harpoon',
  'potka',
];

export const PROP_IDS: PropId[] = [
  'dhaka_rickshaw',
  'dhaka_tong',
  'dhaka_mrt',
  'ctg_container',
  'ctg_drum',
  'ctg_anchor',
  'cumilla_stupa',
  'cumilla_roshmalai',
  'cumilla_lamp',
  'barishal_nouka',
  'barishal_palm',
  'barishal_buoy',
];

export const TEX = {
  hero: 'hero-morog',
  walker: 'villain-enforcer',
  charger: 'villain-smuggler',
  drone: 'villain-denguex',
  turret: 'villain-boneraider',
  boss: 'villain-boss',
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
  qblock: 'qblock',
  brick: 'brick',
  pipe: 'pipe',
  mushroom: 'mushroom',
  fireflower: 'fireflower',
  star: 'star',
  shell: 'shell',
  piranha: 'piranha',
  flyer: 'flyer',
} as const;

export const HD_FRAME_W = 72;
export const HD_FRAME_H = 80;
export const BOSS_FRAME_SIZE = 112;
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
  ctx.imageSmoothingEnabled = true;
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

/* ---------------------------------------------------------- terrain tiles */

function drawDirt(ctx: Ctx): void {
  // Classic Super Mario Bros warm terracotta cobblestone ground
  ctx.fillStyle = '#c84c0c';
  ctx.fillRect(0, 0, 32, 32);

  // Dark mortar seams
  ctx.fillStyle = '#5c1f03';
  ctx.fillRect(0, 15, 32, 2);
  ctx.fillRect(15, 0, 2, 16);
  ctx.fillRect(7, 16, 2, 16);
  ctx.fillRect(24, 16, 2, 16);

  // Warm pebble highlights (original SMB block bevel look)
  ctx.fillStyle = '#fdba74';
  ctx.fillRect(2, 2, 11, 2);
  ctx.fillRect(19, 2, 11, 2);
  ctx.fillRect(10, 18, 12, 2);
  ctx.fillStyle = '#9a3412';
  rounded(ctx, 4, 6, 8, 6, 2);
  ctx.fill();
  rounded(ctx, 20, 6, 8, 6, 2);
  ctx.fill();
  rounded(ctx, 11, 22, 10, 6, 2);
  ctx.fill();
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);
  // Crisp Mario Overworld lush grass cap
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 32, 11);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(0, 0, 32, 7);
  ctx.fillStyle = '#86efac';
  ctx.fillRect(2, 1.5, 10, 2);
  ctx.fillRect(18, 1.5, 11, 2);
  ctx.fillStyle = '#121622';
  ctx.fillRect(0, 0, 32, 1.2);
  ctx.fillRect(0, 10.5, 32, 1);
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#92400e';
  rounded(ctx, 0, 4, 32, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  rounded(ctx, 1, 5, 30, 4, 2);
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(0.7, 4.7, 30.6, 8.6);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(5, 14, 4, 4);
  ctx.fillRect(23, 14, 4, 4);
}

function drawCrumble(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#7c2d12';
  rounded(ctx, 1, 1, 30, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(3, 2, 26, 4);
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(8, 2);
  ctx.lineTo(13, 12);
  ctx.lineTo(10, 22);
  ctx.moveTo(22, 4);
  ctx.lineTo(18, 14);
  ctx.lineTo(24, 24);
  ctx.stroke();
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(1, 26, 30, 6);
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(3, 28, 26, 2);
  ctx.fillStyle = '#f1f5f9';
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 9);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#1e293b';
  rounded(ctx, 2, 26, 28, 6, 2);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 25);
  ctx.lineTo(23, 22);
  ctx.lineTo(9, 19);
  ctx.lineTo(23, 16);
  ctx.stroke();
  ctx.fillStyle = '#e11d48';
  rounded(ctx, 3, 9, 26, 8, 3);
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fda4af';
  ctx.fillRect(6, 11, 20, 2.5);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#78350f';
  rounded(ctx, 1, 2, 94, 18, 6);
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(5, 4, 86, 3.5);
  ctx.fillStyle = '#38f3ff';
  [14, 48, 82].forEach((x) => {
    circle(ctx, x, 12, 2.6);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------ items */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = '#121622';
  ctx.fill();
  circle(ctx, 12, 12, 8.6);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  circle(ctx, 12, 12, 6.2);
  ctx.fillStyle = '#fde047';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10.8, 7, 2.4, 10);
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
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, 4);
  ctx.lineTo(17, 12);
  ctx.lineTo(12, 19);
  ctx.lineTo(7, 12);
  ctx.closePath();
  ctx.fillStyle = '#67e8f9';
  ctx.fill();
}

function drawHeart(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  ctx.fillStyle = '#e11d48';
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.5;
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
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  circle(ctx, 8, 12, 4.5);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(12, 10.5, 9, 3);
  ctx.fillRect(16, 13.5, 2.5, 3.5);
  ctx.fillRect(19.5, 13.5, 2, 2.5);
}

function drawGate(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(6, 0, 20, 96);
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 1, 20, 94);
  ctx.fillStyle = '#f59e0b';
  for (let y = 6; y < 90; y += 16) ctx.fillRect(8, y, 16, 6);
  ctx.fillStyle = '#0f172a';
  rounded(ctx, 6, 36, 20, 24, 4);
  ctx.fill();
  circle(ctx, 16, 46, 3.5);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
}

function drawCheckpoint(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 48);
  const drawOne = (ox: number, active: boolean) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 6, 42, 20, 6);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox + 14, 8, 4, 34);
    circle(ctx, ox + 16, 6, 4.5);
    ctx.fillStyle = active ? '#10b981' : '#64748b';
    ctx.fill();
    ctx.fillStyle = active ? '#34d399' : '#475569';
    ctx.beginPath();
    ctx.moveTo(ox + 18, 10);
    ctx.lineTo(ox + 30, 17);
    ctx.lineTo(ox + 18, 24);
    ctx.closePath();
    ctx.fill();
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
  ctx.fillStyle = '#10b981';
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#a7f3d0';
  ctx.fillRect(10, 7, 3, 5);
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 48, 128);
  // Stone plinth base
  ctx.fillStyle = '#334155';
  rounded(ctx, 8, 114, 32, 14, 4);
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Tall metallic pole
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(21, 14, 6, 102);
  ctx.strokeRect(21, 14, 6, 102);
  ctx.fillStyle = '#38f3ff';
  ctx.fillRect(23, 18, 2, 96);

  // Relay Pennant Flag near top
  ctx.beginPath();
  ctx.moveTo(27, 22);
  ctx.lineTo(46, 31);
  ctx.lineTo(27, 41);
  ctx.closePath();
  ctx.fillStyle = '#006a4e';
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  circle(ctx, 34, 31.5, 4);
  ctx.fillStyle = '#e11d48';
  ctx.fill();

  // Golden Finial orb
  circle(ctx, 24, 11, 8);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.stroke();
  circle(ctx, 22, 9, 3);
  ctx.fillStyle = '#fef08a';
  ctx.fill();
}

function drawQBlock(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 32);
  // Frame 0: Golden ? Block
  ctx.fillStyle = '#f59e0b';
  rounded(ctx, 1, 1, 30, 30, 5);
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  rounded(ctx, 4, 4, 24, 24, 3);
  ctx.fill();
  // Corner rivets
  ctx.fillStyle = '#92400e';
  [
    [6, 6],
    [25, 6],
    [6, 25],
    [25, 25],
  ].forEach(([rx, ry]) => {
    circle(ctx, rx, ry, 1.5);
    ctx.fill();
  });
  // Question mark
  ctx.fillStyle = '#78350f';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 16, 17);

  // Frame 1: Used bronze block
  ctx.fillStyle = '#78350f';
  rounded(ctx, 33, 1, 30, 30, 5);
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#92400e';
  rounded(ctx, 36, 4, 24, 24, 3);
  ctx.fill();
  ctx.fillStyle = '#451a03';
  [
    [38, 6],
    [57, 6],
    [38, 25],
    [57, 25],
  ].forEach(([rx, ry]) => {
    circle(ctx, rx, ry, 1.5);
    ctx.fill();
  });
}

function drawBrick(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#c2410c';
  // Top row
  ctx.fillRect(1, 1, 14, 9);
  ctx.fillRect(17, 1, 14, 9);
  // Middle row (offset)
  ctx.fillRect(0, 12, 7, 8);
  ctx.fillRect(9, 12, 14, 8);
  ctx.fillRect(25, 12, 7, 8);
  // Bottom row
  ctx.fillRect(1, 22, 14, 9);
  ctx.fillRect(17, 22, 14, 9);
  // Top highlight
  ctx.fillStyle = '#fb923c';
  ctx.fillRect(1, 1, 14, 2);
  ctx.fillRect(17, 1, 14, 2);
  ctx.fillRect(9, 12, 14, 2);
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, 30.5, 30.5);
}

function drawPipe(ctx: Ctx): void {
  ctx.clearRect(0, 0, 48, 64);
  // Pipe body
  ctx.fillStyle = '#15803d';
  ctx.fillRect(5, 18, 38, 46);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(9, 18, 9, 46);
  ctx.fillStyle = '#86efac';
  ctx.fillRect(11, 18, 3, 46);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(35, 18, 8, 46);
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 18, 38, 46);

  // Pipe rim collar
  ctx.fillStyle = '#16a34a';
  rounded(ctx, 1, 2, 46, 18, 3);
  ctx.fill();
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(5, 4, 10, 14);
  ctx.fillStyle = '#bbf7d0';
  ctx.fillRect(7, 4, 3, 14);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(37, 4, 8, 14);
  ctx.strokeStyle = '#121622';
  rounded(ctx, 1, 2, 46, 18, 3);
  ctx.stroke();
}

function drawMushroom(ctx: Ctx): void {
  ctx.clearRect(0, 0, 28, 28);
  // Stem
  ctx.fillStyle = '#fef3c7';
  rounded(ctx, 8, 14, 12, 12, 4);
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Cap
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(14, 14, 11, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Spots
  ctx.fillStyle = '#fffbeb';
  circle(ctx, 14, 8, 3);
  ctx.fill();
  circle(ctx, 7, 11, 2);
  ctx.fill();
  circle(ctx, 21, 11, 2);
  ctx.fill();
  // Eyes
  ctx.fillStyle = '#121622';
  ctx.fillRect(11, 17, 2, 4);
  ctx.fillRect(15, 17, 2, 4);
}

function drawFireFlower(ctx: Ctx): void {
  ctx.clearRect(0, 0, 28, 28);
  // Stem & leaves
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(12.5, 15, 3, 11);
  ctx.beginPath();
  ctx.ellipse(8, 22, 5, 2.5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(20, 22, 5, 2.5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Flame blossom
  ctx.fillStyle = '#f97316';
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(14, 10, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.ellipse(14, 10, 6.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#121622';
  ctx.fillRect(11.5, 8, 1.8, 3.5);
  ctx.fillRect(14.7, 8, 1.8, 3.5);
}

function drawStar(ctx: Ctx): void {
  ctx.clearRect(0, 0, 28, 28);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 12 : 5.5;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const sx = 14 + Math.cos(angle) * r;
    const sy = 14.5 + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#121622';
  ctx.fillRect(11.5, 11, 1.8, 4.2);
  ctx.fillRect(14.7, 11, 1.8, 4.2);
}

function drawShellBeetle(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 32);
  // Frame 0: Walking armored beetle
  ctx.fillStyle = '#fde047';
  circle(ctx, 8, 20, 5);
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(17, 21, 11, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#bbf7d0';
  ctx.fillRect(11, 15, 12, 2.5);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(10, 22, 4, 6);
  ctx.fillRect(20, 22, 4, 6);

  // Frame 1: Retracted sliding shell
  ctx.fillStyle = '#0ea5e9';
  rounded(ctx, 35, 11, 26, 15, 7);
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(38, 17, 20, 3.5);
  ctx.fillStyle = '#facc15';
  circle(ctx, 48, 14, 3);
  ctx.fill();
}

function drawFlyer(ctx: Ctx): void {
  ctx.clearRect(0, 0, 72, 36);
  [0, 1].forEach((idx) => {
    const ox = idx * 36;
    const flapY = idx === 0 ? 7 : 14;
    // White wings
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#121622';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(ox + 8, flapY, 6, 4, idx === 0 ? -0.5 : 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(ox + 28, flapY, 6, 4, idx === 0 ? 0.5 : -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red-brown Paragoomba cap & body
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(ox + 18, 19, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    rounded(ctx, ox + 12, 19, 12, 11, 4);
    ctx.fill();
    ctx.stroke();
    // Eyes
    ctx.fillStyle = '#121622';
    ctx.fillRect(ox + 14.5, 20, 2.2, 4);
    ctx.fillRect(ox + 19.3, 20, 2.2, 4);
  });
}

function drawPiranha(ctx: Ctx): void {
  ctx.clearRect(0, 0, 48, 48);
  [0, 1].forEach((idx) => {
    const ox = idx * 24;
    // Vine stem
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(ox + 9.5, 20, 5, 28);
    // Leaves
    ctx.beginPath();
    ctx.ellipse(ox + 6, 36, 4.5, 2.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ox + 18, 36, 4.5, 2.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // Snapper head
    ctx.fillStyle = '#dc2626';
    circle(ctx, ox + 12, 13, 9.5);
    ctx.fill();
    ctx.strokeStyle = '#121622';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Mouth gap
    if (idx === 0) {
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.moveTo(ox + 5, 4);
      ctx.lineTo(ox + 12, 13);
      ctx.lineTo(ox + 19, 4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 7, 5, 10, 3);
    }
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 6.5, 15, 2);
    ctx.fill();
    circle(ctx, ox + 17.5, 16, 1.8);
    ctx.fill();
  });
}

function drawProjectile(ctx: Ctx): void {
  ctx.clearRect(0, 0, 16, 16);
  circle(ctx, 8, 8, 6.5);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#121622';
  ctx.lineWidth = 1.5;
  ctx.stroke();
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
  makeCanvas(scene, TEX.goal, 48, 128, drawGoal);
  makeCanvas(scene, TEX.brick, 32, 32, drawBrick);
  makeCanvas(scene, TEX.pipe, 48, 64, drawPipe);
  makeCanvas(scene, TEX.mushroom, 28, 28, drawMushroom);
  makeCanvas(scene, TEX.fireflower, 28, 28, drawFireFlower);
  makeCanvas(scene, TEX.star, 28, 28, drawStar);
  makeCanvas(scene, TEX.qblock, 64, 32, drawQBlock);
  addStripFrames(scene, TEX.qblock, 2, 32, 32);
  makeCanvas(scene, TEX.shell, 64, 32, drawShellBeetle);
  addStripFrames(scene, TEX.shell, 2, 32, 32);
  makeCanvas(scene, TEX.piranha, 48, 48, drawPiranha);
  addStripFrames(scene, TEX.piranha, 2, 24, 48);
  makeCanvas(scene, TEX.flyer, 72, 36, drawFlyer);
  addStripFrames(scene, TEX.flyer, 2, 36, 36);
  makeCanvas(scene, TEX.projectile, 16, 16, drawProjectile);
  makeCanvas(scene, TEX.particle, 10, 10, (ctx) => {
    circle(ctx, 5, 5, 4.5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Fallback NPC uses Raja idle frame
  makeCanvas(scene, TEX.npc, HD_FRAME_W, HD_FRAME_H, (ctx) => {
    ctx.save();
    ctx.translate(HD_FRAME_W / 2, HD_FRAME_H - 4);
    drawHeroHD(ctx, 'raja', 0, 'idle', 1);
    ctx.restore();
  });

  makeCanvas(scene, TEX.checkpoint, 64, 48, drawCheckpoint);
  addStripFrames(scene, TEX.checkpoint, 2, 32, 48);

  // 7 HD Cel-Shaded Bangladesh Heroes (8 animated frames each!)
  const poses: Array<{ anim: 'idle' | 'run' | 'jump' | 'fall' | 'hurt'; t: number }> = [
    { anim: 'idle', t: 0 },
    { anim: 'run', t: 0.04 },
    { anim: 'run', t: 0.16 },
    { anim: 'run', t: 0.28 },
    { anim: 'run', t: 0.4 },
    { anim: 'jump', t: 0.1 },
    { anim: 'fall', t: 0.1 },
    { anim: 'hurt', t: 0.1 },
  ];

  for (const heroId of HERO_IDS) {
    const key = `hero-${heroId}`;
    makeCanvas(scene, key, HD_FRAME_W * HERO_FRAME_COUNT, HD_FRAME_H, (ctx) => {
      poses.forEach((p, idx) => {
        ctx.save();
        ctx.translate(idx * HD_FRAME_W + HD_FRAME_W / 2, HD_FRAME_H - 4);
        drawHeroHD(ctx, heroId, p.t, p.anim, 1);
        ctx.restore();
      });
    });
    addStripFrames(scene, key, HERO_FRAME_COUNT, HD_FRAME_W, HD_FRAME_H);
  }

  // 8 HD Cel-Shaded Weapons
  for (const wepId of WEAPON_IDS) {
    makeCanvas(scene, `wep-${wepId}`, 72, 36, (ctx) => {
      ctx.save();
      ctx.translate(22, 18);
      drawWeaponHD(ctx, wepId, 0);
      ctx.restore();
    });
  }

  // 6 HD Villains (2 frames each)
  for (const vId of VILLAIN_IDS) {
    const key = `villain-${vId}`;
    if (vId === 'boss') {
      makeCanvas(scene, key, BOSS_FRAME_SIZE * 2, BOSS_FRAME_SIZE, (ctx) => {
        [0, 1].forEach((idx) => {
          ctx.save();
          ctx.translate(idx * BOSS_FRAME_SIZE + BOSS_FRAME_SIZE / 2, BOSS_FRAME_SIZE - 8);
          drawVillainHD(ctx, 'boss', idx * 0.25, idx === 1 ? 'run' : 'idle', -1);
          ctx.restore();
        });
      });
      addStripFrames(scene, key, 2, BOSS_FRAME_SIZE, BOSS_FRAME_SIZE);
    } else {
      makeCanvas(scene, key, HD_FRAME_W * 2, HD_FRAME_H, (ctx) => {
        [0, 1].forEach((idx) => {
          ctx.save();
          ctx.translate(idx * HD_FRAME_W + HD_FRAME_W / 2, HD_FRAME_H - 4);
          drawVillainHD(ctx, vId, idx * 0.28, idx === 1 ? 'run' : 'idle', -1);
          ctx.restore();
        });
      });
      addStripFrames(scene, key, 2, HD_FRAME_W, HD_FRAME_H);
    }
  }

  // 12 Regional Bangladesh Landmark Props (96x96 each)
  for (const propId of PROP_IDS) {
    makeCanvas(scene, `prop-${propId}`, 96, 96, (ctx) => {
      ctx.save();
      ctx.translate(48, 56);
      drawPropHD(ctx, propId, 0);
      ctx.restore();
    });
  }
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
