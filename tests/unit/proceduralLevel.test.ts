import { describe, expect, it } from 'vitest';
import { generateSeededGlitchLevel } from '@/ai/proceduralLevel';
import { validateLevel } from '@/utils/validateLevel';
import type { ThemeName } from '@/types';

describe('generateSeededGlitchLevel', () => {
  const themes: ThemeName[] = ['meadow', 'cave', 'dusk', 'night'];

  it('produces valid levels with zero errors and warnings across themes and seeds', () => {
    for (const theme of themes) {
      for (let seed = 1001; seed <= 1005; seed++) {
        const level = generateSeededGlitchLevel(seed, theme);
        const { errors, warnings } = validateLevel(level, `seed-${theme}-${seed}`);
        expect(errors).toEqual([]);
        expect(warnings).toEqual([]);
        expect(level.theme).toBe(theme);
        expect(level.objects?.some((o) => o.type === 'goal')).toBe(true);
        expect(level.objects?.some((o) => o.type === 'checkpoint')).toBe(true);
        expect(level.objects?.filter((o) => o.type === 'shard').length).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
