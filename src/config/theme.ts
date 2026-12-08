import type { Theme, ThemeName } from '@/types';

/**
 * Visual themes. A level picks one with `"theme": "cave"`.
 *
 * Includes sky gradients, hill parallax, star density, and terrain tints so
 * every biome feels distinct and readable.
 */
export const THEMES: Record<ThemeName, Theme> = {
  meadow: {
    sky: 0x5db0e2,
    skyBottom: 0xb7e4f8,
    hillFar: 0x7bc28c,
    hillNear: 0x4ca366,
    cloud: 0xf7fbff,
    accent: 0x5cf29c,
    starAlpha: 0,
    tileTopTint: 0xffffff,
    tileBodyTint: 0xffffff,
    onewayTint: 0xffffff,
  },
  cave: {
    sky: 0x0f1224,
    skyBottom: 0x241d42,
    hillFar: 0x1e223d,
    hillNear: 0x2d3054,
    cloud: 0x494d7a,
    accent: 0x9b7dff,
    starAlpha: 0.45,
    tileTopTint: 0x8d8aff,
    tileBodyTint: 0x7b789c,
    onewayTint: 0x9dc2ff,
  },
  dusk: {
    sky: 0x28193d,
    skyBottom: 0xb85869,
    hillFar: 0x54315e,
    hillNear: 0x3b2247,
    cloud: 0xffc6b3,
    accent: 0xffa857,
    starAlpha: 0.35,
    tileTopTint: 0xffb37a,
    tileBodyTint: 0xaa8491,
    onewayTint: 0xffcb8c,
  },
  night: {
    sky: 0x070d1f,
    skyBottom: 0x15284c,
    hillFar: 0x13223e,
    hillNear: 0x1d3459,
    cloud: 0x5c7da8,
    accent: 0x5ce6ff,
    starAlpha: 0.9,
    tileTopTint: 0x6ce8d4,
    tileBodyTint: 0x677c9c,
    onewayTint: 0x78c7ff,
  },
  void: {
    sky: 0x090510,
    skyBottom: 0x260c2e,
    hillFar: 0x1a0b29,
    hillNear: 0x29113f,
    cloud: 0x73327e,
    accent: 0xff4f94,
    starAlpha: 0.75,
    tileTopTint: 0xff5ca8,
    tileBodyTint: 0x74588a,
    onewayTint: 0xff8ec4,
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}
