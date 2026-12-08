/**
 * DECODIFY BANGLADESH — CLEAN HD 2D CEL-SHADED VECTOR ART ENGINE
 *
 * Anti-aliased comic/indie cel-shaded Canvas2D vector art for heroes,
 * dynamic villains, weapons, and Bangladesh landmarks.
 */

export const INK = '#121622';

export type HeroId = 'morog' | 'raja' | 'babu' | 'sundar' | 'kankal' | 'karim' | 'zara';
export type VillainId = 'enforcer' | 'smuggler' | 'boneraider' | 'jolodoshu' | 'denguex' | 'boss';
export type WeaponId =
  | 'pistol'
  | 'rifle'
  | 'shotgun'
  | 'ramdao'
  | 'shamshir'
  | 'flarecannon'
  | 'harpoon'
  | 'potka';
export type PropId =
  | 'dhaka_rickshaw'
  | 'dhaka_tong'
  | 'dhaka_mrt'
  | 'ctg_container'
  | 'ctg_drum'
  | 'ctg_anchor'
  | 'cumilla_stupa'
  | 'cumilla_roshmalai'
  | 'cumilla_lamp'
  | 'barishal_nouka'
  | 'barishal_palm'
  | 'barishal_buoy';

export type AnimPose = 'idle' | 'run' | 'jump' | 'fall' | 'hurt' | 'attack';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}

function drawFilledOutline(
  ctx: CanvasRenderingContext2D,
  fill: string | null,
  stroke: string | null = INK,
  lw = 2.4,
): void {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/**
 * Draws any of the 7 Bangladeshi HD cel-shaded heroes with origin at bottom-center (0, 0).
 */
export function drawHeroHD(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  t: number,
  animState: AnimPose = 'idle',
  facing = 1,
): void {
  ctx.save();
  ctx.scale(facing, 1);

  const isRun = animState === 'run';
  const isJump = animState === 'jump';
  const isFall = animState === 'fall';
  const isHurt = animState === 'hurt';
  const isAtk = animState === 'attack';

  const stride = isRun ? Math.sin(t * 13) : isJump ? 0.7 : isFall ? -0.6 : 0;
  const bob = isRun
    ? Math.abs(Math.sin(t * 13)) * -4.2
    : isJump
      ? -3
      : isFall
        ? 1.5
        : Math.sin(t * 3.8) * 1.8;
  const lean = isRun ? 0.08 : isAtk ? 0.06 : isHurt ? -0.14 : 0;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);
  ctx.rotate(lean);

  const drawLegs = (pantsColor: string, shoeColor: string, isSkeleton = false) => {
    const lFootX = -6 + stride * 9;
    const rFootX = 6 - stride * 9;
    const lFootY = -2 - Math.max(0, stride) * 4;
    const rFootY = -2 - Math.max(0, -stride) * 4;

    if (isSkeleton) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -20);
      ctx.lineTo(lFootX, lFootY - 3);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(4, -20);
      ctx.lineTo(rFootX, rFootY - 3);
      ctx.stroke();

      roundRectPath(ctx, lFootX - 4, lFootY - 4, 10, 5, 2.5);
      drawFilledOutline(ctx, shoeColor, INK, 2);
      roundRectPath(ctx, rFootX - 4, rFootY - 4, 10, 5, 2.5);
      drawFilledOutline(ctx, shoeColor, INK, 2);
      return;
    }

    roundRectPath(ctx, lFootX - 4.5, -21, 9, 17 + (lFootY + 2), 4);
    drawFilledOutline(ctx, pantsColor, INK, 2.2);
    roundRectPath(ctx, lFootX - 5, lFootY - 5, 12, 6, 3);
    drawFilledOutline(ctx, shoeColor, INK, 2.2);

    roundRectPath(ctx, rFootX - 4.5, -21, 9, 17 + (rFootY + 2), 4);
    drawFilledOutline(ctx, pantsColor, INK, 2.2);
    roundRectPath(ctx, rFootX - 5, rFootY - 5, 12, 6, 3);
    drawFilledOutline(ctx, shoeColor, INK, 2.2);
  };

  const drawFlowingCloth = (color1: string, color2: string, startY = -36) => {
    const wave = Math.sin(t * 7) * 5;
    ctx.beginPath();
    ctx.moveTo(-8, startY);
    ctx.quadraticCurveTo(-22, startY + 2 + wave * 0.5, -30, startY + 11 + wave);
    ctx.lineTo(-26, startY + 18 + wave);
    ctx.quadraticCurveTo(-17, startY + 10 + wave * 0.4, -6, startY + 8);
    ctx.closePath();
    drawFilledOutline(ctx, color1, INK, 2);

    ctx.strokeStyle = color2;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-11, startY + 4);
    ctx.quadraticCurveTo(-20, startY + 6 + wave * 0.45, -27, startY + 14 + wave);
    ctx.stroke();
  };

  if (heroId === 'raja') {
    drawFlowingCloth('#e11d48', '#ffffff', -38);
    drawLegs('#1e293b', '#f59e0b');
    roundRectPath(ctx, -12, -40, 24, 23, 7);
    drawFilledOutline(ctx, '#008a5e', INK, 2.4);
    ctx.beginPath();
    ctx.moveTo(-7, -36);
    ctx.lineTo(7, -36);
    ctx.lineTo(0, -25);
    ctx.closePath();
    drawFilledOutline(ctx, '#fbbf24', INK, 1.5);
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, -33, 3.2, 0, Math.PI * 2);
    ctx.fill();
    roundRectPath(ctx, -11, -41, 22, 6, 3);
    drawFilledOutline(ctx, '#e11d48', INK, 2);
    ctx.beginPath();
    ctx.arc(0, -51, 12.5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#d99b66', INK, 2.4);
    ctx.beginPath();
    ctx.arc(0, -54, 12.5, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(13, -61);
    ctx.lineTo(5, -67);
    ctx.lineTo(-4, -66);
    ctx.lineTo(-13, -59);
    ctx.closePath();
    drawFilledOutline(ctx, '#1e1b2e', INK, 2.2);
    roundRectPath(ctx, -13, -57, 26, 4.5, 2);
    drawFilledOutline(ctx, '#e11d48', INK, 1.8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5, -56, 3, 2.5);
    ctx.fillRect(3, -56, 3, 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(5, -50, 3.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(6.2, -50, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (heroId === 'karim') {
    drawFlowingCloth('#0ea5e9', '#fbbf24', -36);
    drawLegs('#0f172a', '#334155');
    roundRectPath(ctx, -14, -41, 28, 25, 7);
    drawFilledOutline(ctx, '#1e3a8a', INK, 2.4);
    roundRectPath(ctx, -16, -42, 8, 5, 2);
    drawFilledOutline(ctx, '#fbbf24', INK, 1.8);
    roundRectPath(ctx, 8, -42, 8, 5, 2);
    drawFilledOutline(ctx, '#fbbf24', INK, 1.8);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(3, -33, 2, 0, Math.PI * 2);
    ctx.arc(3, -25, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -52, 12.5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#c88a55', INK, 2.4);
    ctx.beginPath();
    ctx.arc(0, -50, 12.5, 0.15, Math.PI - 0.15);
    ctx.closePath();
    drawFilledOutline(ctx, '#1e293b', INK, 2);
    roundRectPath(ctx, -14, -65, 28, 9, 4);
    drawFilledOutline(ctx, '#f8fafc', INK, 2.2);
    roundRectPath(ctx, -10, -58, 24, 4, 2);
    drawFilledOutline(ctx, '#0f172a', INK, 2);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(2, -61, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(5, -51, 3, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(6, -51, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (heroId === 'kankal') {
    drawFlowingCloth('#b45309', '#fcd34d', -37);
    drawLegs('#cbd5e1', '#9a3412', true);
    roundRectPath(ctx, -11, -39, 22, 21, 6);
    drawFilledOutline(ctx, '#292524', INK, 2.4);
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 2.6;
    for (let ry = -35; ry <= -25; ry += 5) {
      ctx.beginPath();
      ctx.moveTo(-7, ry);
      ctx.lineTo(7, ry);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(-11, -36, 7.5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#c2410c', INK, 2.2);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(-11, -36, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -53, 12.5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#f8fafc', INK, 2.4);
    roundRectPath(ctx, -7, -45, 14, 7, 3);
    drawFilledOutline(ctx, '#e2e8f0', INK, 2.2);
    roundRectPath(ctx, -12, -62, 24, 5, 2.5);
    drawFilledOutline(ctx, '#c2410c', INK, 2);
    ctx.fillStyle = '#38f3ff';
    ctx.beginPath();
    ctx.arc(2, -59.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(5, -52, 4, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38f3ff';
    ctx.beginPath();
    ctx.arc(5.5, -52, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (heroId === 'babu') {
    drawFlowingCloth('#0d9488', '#fef08a', -36);
    drawLegs('#0f766e', '#78350f');
    roundRectPath(ctx, -12, -40, 24, 23, 7);
    drawFilledOutline(ctx, '#f8fafc', INK, 2.4);
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-10, -39);
    ctx.lineTo(10, -20);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-9, -20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -50, 11.5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#c98e5b', INK, 2.4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(5, -49, 3, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(6, -49, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-23, -54);
    ctx.quadraticCurveTo(0, -76, 23, -54);
    ctx.quadraticCurveTo(0, -50, -23, -54);
    ctx.closePath();
    drawFilledOutline(ctx, '#eab308', INK, 2.4);
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -55);
    ctx.lineTo(0, -68);
    ctx.lineTo(14, -55);
    ctx.stroke();
  } else if (heroId === 'morog') {
    drawFlowingCloth('#e11d48', '#10b981', -38);
    const lX = -6 + stride * 8;
    const rX = 6 - stride * 8;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -16);
    ctx.lineTo(lX, -2);
    ctx.moveTo(5, -16);
    ctx.lineTo(rX, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -26);
    ctx.quadraticCurveTo(-28, -36, -24, -18);
    ctx.quadraticCurveTo(-18, -16, -11, -20);
    ctx.closePath();
    drawFilledOutline(ctx, '#008a5e', INK, 2.2);
    ctx.beginPath();
    ctx.ellipse(0, -33, 15, 19, 0, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#fffbeb', INK, 2.5);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(-3, -28, 9, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();
    roundRectPath(ctx, -14, -36, 28, 9, 4);
    drawFilledOutline(ctx, '#1e293b', INK, 2.2);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(-4, -34, 8, 5);
    ctx.beginPath();
    ctx.arc(-5, -54, 6, 0, Math.PI * 2);
    ctx.arc(2, -57, 6.5, 0, Math.PI * 2);
    ctx.arc(8, -53, 5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#e11d48', INK, 2.2);
    roundRectPath(ctx, -14, -49, 28, 5.5, 2.5);
    drawFilledOutline(ctx, '#008a5e', INK, 2);
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(4, -46.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -43);
    ctx.lineTo(23, -39);
    ctx.lineTo(11, -34);
    ctx.closePath();
    drawFilledOutline(ctx, '#f59e0b', INK, 2.2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(6, -42, 4, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(7.5, -42, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (heroId === 'zara') {
    drawFlowingCloth('#10b981', '#38f3ff', -37);
    drawLegs('#0f172a', '#10b981');
    roundRectPath(ctx, -12, -40, 24, 23, 7);
    drawFilledOutline(ctx, '#047857', INK, 2.4);
    roundRectPath(ctx, -4, -39, 8, 21, 3);
    drawFilledOutline(ctx, '#1e293b', INK, 1.8);
    ctx.fillStyle = '#38f3ff';
    ctx.fillRect(-1.5, -35, 3, 12);
    ctx.beginPath();
    ctx.moveTo(-10, -54);
    ctx.quadraticCurveTo(-24, -52, -22, -38);
    ctx.quadraticCurveTo(-15, -44, -9, -48);
    ctx.closePath();
    drawFilledOutline(ctx, '#1e1b2e', INK, 2.2);
    ctx.beginPath();
    ctx.arc(0, -51, 12, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#dfa675', INK, 2.4);
    ctx.beginPath();
    ctx.arc(0, -54, 12.2, Math.PI * 0.95, Math.PI * 2.05);
    ctx.closePath();
    drawFilledOutline(ctx, '#1e1b2e', INK, 2.2);
    roundRectPath(ctx, -2, -55, 16, 6.5, 3);
    drawFilledOutline(ctx, '#38f3ff', INK, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, -53.5, 7, 2);
  } else {
    const tailWave = Math.sin(t * 6) * 6;
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -20);
    ctx.quadraticCurveTo(-26, -18 + tailWave, -28, -32 + tailWave);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    drawLegs('#1e293b', '#e11d48');
    roundRectPath(ctx, -14, -41, 28, 24, 8);
    drawFilledOutline(ctx, '#f97316', INK, 2.4);
    roundRectPath(ctx, -6, -38, 14, 18, 5);
    drawFilledOutline(ctx, '#fff7ed', null, 0);
    roundRectPath(ctx, -14, -23, 28, 6, 3);
    drawFilledOutline(ctx, '#e11d48', INK, 2);
    ctx.beginPath();
    ctx.arc(-9, -62, 5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#f97316', INK, 2.2);
    ctx.beginPath();
    ctx.arc(7, -62, 5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#f97316', INK, 2.2);
    ctx.beginPath();
    ctx.arc(0, -52, 13.5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#f97316', INK, 2.5);
    ctx.beginPath();
    ctx.ellipse(5, -47, 7, 5.5, 0, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#fff7ed', INK, 1.8);
    ctx.fillStyle = INK;
    ctx.fillRect(-10, -58, 6, 2.5);
    ctx.fillRect(-11, -53, 5, 2.5);
    ctx.beginPath();
    ctx.moveTo(8, -50);
    ctx.lineTo(12, -50);
    ctx.lineTo(10, -47.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(5, -54, 3.2, 3, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(6, -54, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isHurt) {
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(2, -54);
    ctx.lineTo(8, -48);
    ctx.moveTo(8, -54);
    ctx.lineTo(2, -48);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws any of the 8 cel-shaded weapons centered near grip origin (0, 0).
 */
export function drawWeaponHD(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  recoil = 0,
): void {
  ctx.save();
  ctx.translate(-recoil, 0);

  if (weaponId === 'pistol') {
    roundRectPath(ctx, -4, 0, 8, 12, 2.5);
    drawFilledOutline(ctx, '#334155', INK, 2.2);
    roundRectPath(ctx, -6, -7, 25, 9, 3);
    drawFilledOutline(ctx, '#94a3b8', INK, 2.2);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-3, -5.5, 19, 2.5);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(15, -8, 3, 2);
  } else if (weaponId === 'rifle') {
    roundRectPath(ctx, -14, -4, 12, 8, 2);
    drawFilledOutline(ctx, '#1e293b', INK, 2.2);
    roundRectPath(ctx, -5, -7, 30, 10, 3);
    drawFilledOutline(ctx, '#008a5e', INK, 2.2);
    roundRectPath(ctx, 2, 2, 7, 10, 2);
    drawFilledOutline(ctx, '#334155', INK, 2);
    roundRectPath(ctx, 4, -4.5, 16, 4, 2);
    drawFilledOutline(ctx, '#38f3ff', INK, 1.5);
    roundRectPath(ctx, 24, -5.5, 8, 5, 1.5);
    drawFilledOutline(ctx, '#e11d48', INK, 2);
  } else if (weaponId === 'shotgun') {
    roundRectPath(ctx, -14, -2, 13, 9, 3);
    drawFilledOutline(ctx, '#92400e', INK, 2.2);
    roundRectPath(ctx, -3, -7, 32, 7, 2.5);
    drawFilledOutline(ctx, '#475569', INK, 2.2);
    roundRectPath(ctx, 4, 0, 14, 5, 2);
    drawFilledOutline(ctx, '#b45309', INK, 2);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, -5.5, 26, 2);
  } else if (weaponId === 'ramdao') {
    roundRectPath(ctx, -8, -3, 12, 6, 2.5);
    drawFilledOutline(ctx, '#e11d48', INK, 2.2);
    ctx.beginPath();
    ctx.moveTo(4, -4);
    ctx.quadraticCurveTo(18, -11, 30, -2);
    ctx.quadraticCurveTo(21, 7, 4, 3);
    ctx.closePath();
    drawFilledOutline(ctx, '#e2e8f0', INK, 2.2);
  } else if (weaponId === 'shamshir') {
    roundRectPath(ctx, -10, -3, 12, 6, 2.5);
    drawFilledOutline(ctx, '#fbbf24', INK, 2);
    roundRectPath(ctx, 1, -8, 4, 16, 2);
    drawFilledOutline(ctx, '#fbbf24', INK, 2);
    ctx.beginPath();
    ctx.moveTo(5, -3);
    ctx.quadraticCurveTo(24, -12, 40, -6);
    ctx.quadraticCurveTo(26, 4, 5, 3);
    ctx.closePath();
    drawFilledOutline(ctx, '#f43f5e', INK, 2);
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -1);
    ctx.quadraticCurveTo(24, -7, 36, -5);
    ctx.stroke();
  } else if (weaponId === 'flarecannon') {
    roundRectPath(ctx, -10, -2, 10, 11, 3);
    drawFilledOutline(ctx, '#78350f', INK, 2.2);
    roundRectPath(ctx, -3, -9, 26, 14, 4);
    drawFilledOutline(ctx, '#d97706', INK, 2.4);
    roundRectPath(ctx, 20, -11, 7, 18, 2.5);
    drawFilledOutline(ctx, '#fbbf24', INK, 2.2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(3, -5, 11, 6);
  } else if (weaponId === 'harpoon') {
    roundRectPath(ctx, -10, -3, 12, 8, 2.5);
    drawFilledOutline(ctx, '#0f766e', INK, 2.2);
    roundRectPath(ctx, 0, -6, 22, 9, 3);
    drawFilledOutline(ctx, '#0284c7', INK, 2.2);
    ctx.beginPath();
    ctx.moveTo(22, -6);
    ctx.lineTo(35, -1.5);
    ctx.lineTo(22, 3);
    ctx.closePath();
    drawFilledOutline(ctx, '#38f3ff', INK, 2);
  } else {
    ctx.beginPath();
    ctx.arc(8, 0, 10, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#c2410c', INK, 2.4);
    roundRectPath(ctx, 3, -12, 10, 4.5, 2);
    drawFilledOutline(ctx, '#9a3412', INK, 2);
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(8, -15, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws any of the 6 HD villains with origin at bottom-center (0, 0).
 */
export function drawVillainHD(
  ctx: CanvasRenderingContext2D,
  villainId: VillainId,
  t: number,
  animState: 'idle' | 'run' | 'attack' = 'idle',
  facing = 1,
): void {
  ctx.save();
  ctx.scale(facing, 1);

  const isRun = animState === 'run';
  const isAtk = animState === 'attack';
  const bob =
    villainId === 'denguex'
      ? Math.sin(t * 7) * 5 - 12
      : isRun
        ? Math.abs(Math.sin(t * 11)) * -3.5
        : Math.sin(t * 3.5) * 1.8;

  if (villainId !== 'denguex') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, villainId === 'boss' ? 24 : 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.translate(0, bob);

  if (villainId === 'enforcer') {
    roundRectPath(ctx, -12, -40, 24, 34, 7);
    drawFilledOutline(ctx, '#1e293b', INK, 2.4);
    roundRectPath(ctx, -11, -36, 22, 10, 3);
    drawFilledOutline(ctx, '#334155', INK, 2);
    ctx.beginPath();
    ctx.arc(0, -51, 12, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#0f172a', INK, 2.4);
    roundRectPath(ctx, -2, -54, 15, 6, 3);
    drawFilledOutline(ctx, '#ff3b5c', INK, 2);
    roundRectPath(ctx, 4, -33, isAtk ? 20 : 15, 7, 3);
    drawFilledOutline(ctx, '#475569', INK, 2.2);
  } else if (villainId === 'smuggler') {
    roundRectPath(ctx, -16, -45, 32, 39, 8);
    drawFilledOutline(ctx, '#7c2d12', INK, 2.5);
    roundRectPath(ctx, -15, -38, 30, 14, 4);
    drawFilledOutline(ctx, '#475569', INK, 2.2);
    ctx.beginPath();
    ctx.arc(0, -54, 12, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#b47a4f', INK, 2.4);
    ctx.beginPath();
    ctx.arc(0, -58, 12.2, Math.PI, 0);
    ctx.closePath();
    drawFilledOutline(ctx, '#1e293b', INK, 2.2);
    roundRectPath(ctx, 1, -56, 12, 5.5, 2.5);
    drawFilledOutline(ctx, '#f97316', INK, 2);
    roundRectPath(ctx, 6, -34, 20, 9, 3);
    drawFilledOutline(ctx, '#334155', INK, 2.2);
  } else if (villainId === 'boneraider') {
    roundRectPath(ctx, -12, -40, 24, 34, 7);
    drawFilledOutline(ctx, '#3b0764', INK, 2.4);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-6, -33);
    ctx.lineTo(6, -33);
    ctx.moveTo(-6, -27);
    ctx.lineTo(6, -27);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, -58);
    ctx.lineTo(-17, -70);
    ctx.lineTo(-4, -62);
    ctx.closePath();
    drawFilledOutline(ctx, '#cbd5e1', INK, 2);
    ctx.beginPath();
    ctx.moveTo(10, -58);
    ctx.lineTo(17, -70);
    ctx.lineTo(4, -62);
    ctx.closePath();
    drawFilledOutline(ctx, '#cbd5e1', INK, 2);
    ctx.beginPath();
    ctx.arc(0, -52, 12, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#e2e8f0', INK, 2.4);
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(5, -52, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (villainId === 'jolodoshu') {
    roundRectPath(ctx, -13, -39, 26, 33, 7);
    drawFilledOutline(ctx, '#1e293b', INK, 2.4);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-11, -35, 22, 5);
    ctx.fillRect(-11, -26, 22, 5);
    ctx.beginPath();
    ctx.arc(0, -50, 12, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#c98e5b', INK, 2.4);
    ctx.beginPath();
    ctx.arc(0, -53, 12.2, Math.PI, 0);
    ctx.closePath();
    drawFilledOutline(ctx, '#be123c', INK, 2.2);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(6, -50, 3.4, 0, Math.PI * 2);
    ctx.fill();
    roundRectPath(ctx, 5, -32, 19, 8, 3);
    drawFilledOutline(ctx, '#b45309', INK, 2.2);
  } else if (villainId === 'denguex') {
    const wingFlap = Math.sin(t * 28) * 10;
    ctx.fillStyle = 'rgba(56, 243, 255, 0.35)';
    ctx.strokeStyle = '#38f3ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, -34 - wingFlap * 0.4, 18, 6, -0.35 + wingFlap * 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(4, -34 + wingFlap * 0.4, 16, 5, 0.3 - wingFlap * 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -24, 16, 10, 0.15, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#1e293b', INK, 2.4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-11, -29, 3, 10);
    ctx.fillRect(-4, -29, 3, 10);
    ctx.beginPath();
    ctx.moveTo(14, -22);
    ctx.lineTo(29, -15);
    ctx.lineTo(13, -18);
    ctx.closePath();
    drawFilledOutline(ctx, '#ff3b5c', INK, 2);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(9, -25, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.scale(1.22, 1.22);
    roundRectPath(ctx, -14, -18, 11, 18, 4);
    drawFilledOutline(ctx, '#1e293b', INK, 2.4);
    roundRectPath(ctx, 3, -18, 11, 18, 4);
    drawFilledOutline(ctx, '#1e293b', INK, 2.4);
    roundRectPath(ctx, -20, -52, 40, 36, 10);
    drawFilledOutline(ctx, '#991b1b', INK, 2.6);
    roundRectPath(ctx, -12, -46, 24, 18, 6);
    drawFilledOutline(ctx, '#1e293b', INK, 2.2);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, -37, 5.5, 0, Math.PI * 2);
    ctx.fill();
    roundRectPath(ctx, -22, -62, 15, 13, 4);
    drawFilledOutline(ctx, '#f59e0b', INK, 2.2);
    roundRectPath(ctx, -13, -67, 26, 17, 6);
    drawFilledOutline(ctx, '#0f172a', INK, 2.4);
    roundRectPath(ctx, -4, -62, 17, 6, 3);
    drawFilledOutline(ctx, '#fbbf24', INK, 2);
    roundRectPath(ctx, 10, -40, 22, 12, 4);
    drawFilledOutline(ctx, '#334155', INK, 2.4);
  }

  ctx.restore();
}

/**
 * Draws any of the 12 regional Bangladesh landmark / interactive props centered at (0, 0).
 */
export function drawPropHD(ctx: CanvasRenderingContext2D, propId: PropId, t = 0): void {
  ctx.save();
  if (propId === 'dhaka_rickshaw') {
    ctx.beginPath();
    ctx.arc(0, -18, 28, Math.PI, 0);
    ctx.lineTo(28, 8);
    ctx.lineTo(-28, 8);
    ctx.closePath();
    drawFilledOutline(ctx, '#008a5e', INK, 2.6);
    ctx.beginPath();
    ctx.arc(0, -16, 20, Math.PI, 0);
    ctx.closePath();
    drawFilledOutline(ctx, '#e11d48', INK, 2);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, -24, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38f3ff';
    ctx.fillRect(-24, -2, 48, 6);
    ctx.beginPath();
    ctx.arc(-18, 12, 11, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#334155', INK, 2.4);
    ctx.beginPath();
    ctx.arc(18, 12, 11, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#334155', INK, 2.4);
  } else if (propId === 'dhaka_tong') {
    roundRectPath(ctx, -28, -32, 56, 52, 5);
    drawFilledOutline(ctx, '#1e3a8a', INK, 2.5);
    roundRectPath(ctx, -32, -38, 64, 10, 4);
    drawFilledOutline(ctx, '#e11d48', INK, 2.4);
    roundRectPath(ctx, -22, -22, 44, 22, 3);
    drawFilledOutline(ctx, '#fef3c7', INK, 2);
    ctx.beginPath();
    ctx.arc(-6, -6, 7, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#cbd5e1', INK, 2);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(14, -14, 5, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -20, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (propId === 'dhaka_mrt') {
    roundRectPath(ctx, -6, -38, 12, 62, 4);
    drawFilledOutline(ctx, '#64748b', INK, 2.4);
    roundRectPath(ctx, -18, -46, 36, 16, 6);
    drawFilledOutline(ctx, '#008a5e', INK, 2.4);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-14, -39, 28, 4);
    ctx.fillStyle = '#38f3ff';
    ctx.beginPath();
    ctx.arc(0, -42, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (propId === 'ctg_container') {
    roundRectPath(ctx, -34, -22, 68, 44, 4);
    drawFilledOutline(ctx, '#dc2626', INK, 2.6);
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 3;
    for (let x = -24; x <= 24; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, -18);
      ctx.lineTo(x, 18);
      ctx.stroke();
    }
    roundRectPath(ctx, -14, -8, 28, 14, 2);
    drawFilledOutline(ctx, '#f8fafc', INK, 1.6);
  } else if (propId === 'ctg_drum') {
    roundRectPath(ctx, -18, -26, 36, 48, 7);
    drawFilledOutline(ctx, '#ea580c', INK, 2.5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-17, -14, 34, 6);
    ctx.fillRect(-17, 6, 34, 6);
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(8, -1);
    ctx.lineTo(0, 6);
    ctx.lineTo(-8, -1);
    ctx.closePath();
    drawFilledOutline(ctx, '#facc15', INK, 1.8);
  } else if (propId === 'ctg_anchor') {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 18);
    ctx.moveTo(-14, -14);
    ctx.lineTo(14, -14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 4, 20, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -28, 6, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#cbd5e1', INK, 2.4);
  } else if (propId === 'cumilla_stupa') {
    roundRectPath(ctx, -26, -34, 52, 56, 4);
    drawFilledOutline(ctx, '#c2410c', INK, 2.5);
    roundRectPath(ctx, -30, -40, 60, 10, 3);
    drawFilledOutline(ctx, '#9a3412', INK, 2.4);
    ctx.beginPath();
    ctx.arc(0, 2, 14, Math.PI, 0);
    ctx.lineTo(14, 22);
    ctx.lineTo(-14, 22);
    ctx.closePath();
    drawFilledOutline(ctx, '#431407', INK, 2.2);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, -22, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (propId === 'cumilla_roshmalai') {
    roundRectPath(ctx, -28, -10, 56, 26, 5);
    drawFilledOutline(ctx, '#92400e', INK, 2.4);
    roundRectPath(ctx, -30, -38, 60, 10, 4);
    drawFilledOutline(ctx, '#f59e0b', INK, 2.4);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, -28);
    ctx.lineTo(-22, -10);
    ctx.moveTo(22, -28);
    ctx.lineTo(22, -10);
    ctx.stroke();
    for (let px = -12; px <= 12; px += 12) {
      ctx.beginPath();
      ctx.arc(px, -14, 6, 0, Math.PI * 2);
      drawFilledOutline(ctx, '#d97706', INK, 1.8);
    }
    ctx.beginPath();
    ctx.arc(-16, 18, 8, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#475569', INK, 2.2);
    ctx.beginPath();
    ctx.arc(16, 18, 8, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#475569', INK, 2.2);
  } else if (propId === 'cumilla_lamp') {
    roundRectPath(ctx, -10, -8, 20, 30, 4);
    drawFilledOutline(ctx, '#b45309', INK, 2.4);
    ctx.beginPath();
    ctx.ellipse(0, -10, 18, 7, 0, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#9a3412', INK, 2.4);
    const flicker = Math.sin(t * 10) * 2;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.quadraticCurveTo(0, -34 + flicker, 7, -14);
    ctx.closePath();
    ctx.fill();
  } else if (propId === 'barishal_nouka') {
    for (let i = -14; i <= 14; i += 7) {
      ctx.beginPath();
      ctx.arc(i, -6 - (Math.abs(i) < 10 ? 5 : 0), 6, 0, Math.PI * 2);
      drawFilledOutline(ctx, '#84cc16', INK, 1.8);
    }
    ctx.beginPath();
    ctx.moveTo(-36, -6);
    ctx.quadraticCurveTo(0, 4, 36, -6);
    ctx.quadraticCurveTo(22, 18, 0, 18);
    ctx.quadraticCurveTo(-22, 18, -36, -6);
    ctx.closePath();
    drawFilledOutline(ctx, '#78350f', INK, 2.6);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-30, 21);
    ctx.lineTo(30, 21);
    ctx.stroke();
  } else if (propId === 'barishal_palm') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 26);
    ctx.quadraticCurveTo(-12, -4, 4, -26);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.translate(4, -26);
    for (let a = 0; a < 5; a++) {
      ctx.save();
      ctx.rotate(-2.1 + a * 0.95);
      ctx.beginPath();
      ctx.ellipse(16, 0, 18, 5, 0, 0, Math.PI * 2);
      drawFilledOutline(ctx, '#16a34a', INK, 2);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 5, 4.5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#84cc16', INK, 1.8);
    ctx.beginPath();
    ctx.arc(7, 4, 4.5, 0, Math.PI * 2);
    drawFilledOutline(ctx, '#65a30d', INK, 1.8);
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    ctx.lineTo(-10, -18);
    ctx.lineTo(10, -18);
    ctx.lineTo(18, 12);
    ctx.closePath();
    drawFilledOutline(ctx, '#e11d48', INK, 2.4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-11, -6, 22, 8);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -24, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, 15);
    ctx.lineTo(26, 15);
    ctx.stroke();
  }
  ctx.restore();
}
