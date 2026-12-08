import type { Theme, ThemeName } from '@/types';

/**
 * Visual themes. A level picks one with `"theme": "cave"`.
 *
 * Includes sky gradients, hill parallax, star density, and terrain tints so
 * every biome feels distinct and readable.
 */
export const THEMES: Record<ThemeName, Theme> = {
  meadow: {
    sky: 0x5c94fc,
    skyBottom: 0x93c5fd,
    hillFar: 0x22c55e,
    hillNear: 0x15803d,
    cloud: 0xffffff,
    accent: 0xfacc15,
    starAlpha: 0,
    tileTopTint: 0xffffff,
    tileBodyTint: 0xffffff,
    onewayTint: 0xffffff,
  },
  cave: {
    // Classic Mario 1-2 Underground theme
    sky: 0x040714,
    skyBottom: 0x0f172a,
    hillFar: 0x1e293b,
    hillNear: 0x0f172a,
    cloud: 0x334155,
    accent: 0x38bdf8,
    starAlpha: 0.25,
    tileTopTint: 0x38bdf8,
    tileBodyTint: 0x1d4ed8,
    onewayTint: 0x7dd3fc,
  },
  dusk: {
    // Classic Mario Athletic Sunset Hills
    sky: 0x3b82f6,
    skyBottom: 0xfdba74,
    hillFar: 0x4ade80,
    hillNear: 0x16a34a,
    cloud: 0xfffbeb,
    accent: 0xf97316,
    starAlpha: 0,
    tileTopTint: 0xffffff,
    tileBodyTint: 0xfed7aa,
    onewayTint: 0xffffff,
  },
  night: {
    // Classic Mario Starlight Night Overworld (crisp high visibility)
    sky: 0x101c48,
    skyBottom: 0x1e3a8a,
    hillFar: 0x155e75,
    hillNear: 0x0e7490,
    cloud: 0xcbd5e1,
    accent: 0x38f3ff,
    starAlpha: 0.9,
    tileTopTint: 0xa7f3d0,
    tileBodyTint: 0x94a3b8,
    onewayTint: 0x93c5fd,
  },
  void: {
    // Classic Mario World 1-4 Boss Castle Fortress
    sky: 0x14080e,
    skyBottom: 0x2d0d16,
    hillFar: 0x3f1d28,
    hillNear: 0x241016,
    cloud: 0x64748b,
    accent: 0xf43f5e,
    starAlpha: 0.2,
    tileTopTint: 0xfca5a5,
    tileBodyTint: 0x64748b,
    onewayTint: 0xfbbf24,
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}
