import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchBilingualStoryLines,
  fetchDynamicNpcLines,
  fetchTacticalHint,
  generateBonusSectorLevel,
  resetAiGatewayCache,
} from '@/ai/service';
import { validateLevel } from '@/utils/validateLevel';

describe('AI service offline resilience & validation', () => {
  beforeEach(() => {
    resetAiGatewayCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('falls back cleanly when the AI gateway is offline/unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));

    const levelOut = await generateBonusSectorLevel({ theme: 'night', seed: 2026 });
    expect(levelOut.source).toBe('fallback');
    expect(validateLevel(levelOut.level).errors).toEqual([]);

    const storyOut = await fetchBilingualStoryLines({
      levelId: '1-1',
      heroName: 'Commander Morog',
      stageTitleEn: 'Morning Trail',
      hp: 80,
      deaths: 0,
      coins: 5,
      mode: 'intro',
    });
    expect(storyOut.source).toBe('fallback');
    expect(storyOut.lines.length).toBeGreaterThan(0);
    expect(storyOut.lines[0].bn.length).toBeGreaterThan(5);

    const hintOut = await fetchTacticalHint({
      levelId: '1-1',
      levelName: 'Morning Trail',
      theme: 'meadow',
      deaths: 1,
    });
    expect(hintOut.source).toBe('fallback');
    expect(hintOut.text.length).toBeGreaterThan(10);

    const lines = await fetchDynamicNpcLines({
      levelId: '1-1',
      levelName: 'Morning Trail',
      theme: 'meadow',
      npcName: 'Raja',
      deaths: 0,
      lives: 3,
      coins: 5,
    });
    expect(lines).toBeNull();
  });

  it('retries once with validator feedback when first AI level JSON is malformed', async () => {
    const validLevel = {
      id: 'ai-test',
      world: 9,
      name: 'AI Validated',
      theme: 'cave',
      playerStart: { x: 2, y: 11 },
      legend: { '#': 'solid' },
      map: Array.from({ length: 15 }, (_, y) =>
        y >= 13 ? '#'.repeat(44) : '.'.repeat(44),
      ),
      objects: [{ type: 'goal', x: 40, y: 12 }],
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: [{ id: 'auto' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify({ ...validLevel, objects: [] }) } }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify(validLevel) } }],
        }),
      });

    vi.stubGlobal('fetch', fetchMock);

    const out = await generateBonusSectorLevel({ theme: 'cave', seed: 4242 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(out.source).toBe('ai');
    expect(validateLevel(out.level).errors).toEqual([]);
  });

  it('falls back to deterministic level if both AI attempts return invalid JSON', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: [{ id: 'auto' }] }),
      })
      .mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: 'Not JSON!' } }],
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const out = await generateBonusSectorLevel({ theme: 'dusk', seed: 7777 });
    expect(out.source).toBe('fallback');
    expect(validateLevel(out.level).errors).toEqual([]);
  });
});
