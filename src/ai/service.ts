import { AI_OFFLINE_SIM_KEY } from '@/config/game';
import { aiConfig, ask, askJson, askLines } from '@/ai/client';
import { generateSeededGlitchLevel } from '@/ai/proceduralLevel';
import { validateLevel } from '@/utils/validateLevel';
import type { LevelDef, ThemeName } from '@/types';

export interface GeneratedLevelOutcome {
  level: LevelDef;
  source: 'ai' | 'fallback';
  reason?: string;
}

export interface HintOutcome {
  text: string;
  source: 'ai' | 'fallback';
}

const FALLBACK_HINTS: Record<string, string[]> = {
  '1-1': [
    'Tap SPACE twice for a mid-air double jump, and press SHIFT or X to Dash across pits!',
    'Bounce on the Spring pad and touch the green crystal to reach the upper Data Shard.',
  ],
  '1-2': [
    'Hold S or Down on wooden bridges to drop through cleanly to hidden coins.',
    'Climb the western ledges for the Gold Key before approaching the locked Gate.',
  ],
  '1-3': [
    'Stomp Hover Drones from above to launch higher over spike chasms!',
    'Pulse Turrets flash orange just before firing — jump or dash past the orb.',
  ],
  '2-1': [
    'Grab the Cyan Key on the western perch before taking the lift to the summit Gate.',
    'Keep moving across crumbling brown blocks — they shake before dropping!',
  ],
  '2-2': [
    'Touch green Dash Crystals in mid-air to immediately refresh both Dash and Double Jump.',
    'Chain Hover Drone stomps and dashes to soar straight across the abyss.',
  ],
  '2-3': [
    'Use the corner Springs to rise above Kernel Warden and stomp its red crown 6 times!',
    'In Phase 3, dash horizontally when the boss leaps to dodge its 3-way plasma fan.',
  ],
};

const dialogueCache = new Map<string, string[]>();
let gatewayKnownOnline: boolean | null = null;

export function isOfflineSimulated(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(AI_OFFLINE_SIM_KEY) === '1';
  } catch {
    return false;
  }
}

export function setOfflineSimulated(enabled: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(AI_OFFLINE_SIM_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

/** For tests: reset cached gateway probe status. */
export function resetAiGatewayCache(): void {
  gatewayKnownOnline = null;
}

/** Quick non-blocking ping to check whether an AI gateway responds cleanly. */
export async function probeAiGateway(force = false): Promise<boolean> {
  if (isOfflineSimulated()) return false;
  if (!force && gatewayKnownOnline !== null) return gatewayKnownOnline;

  const { baseUrl, apiKey } = aiConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/models`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      gatewayKnownOnline = false;
      return false;
    }
    const payload = (await res.json().catch(() => null)) as { offline?: unknown } | null;
    gatewayKnownOnline = payload?.offline !== true;
    return gatewayKnownOnline;
  } catch {
    gatewayKnownOnline = false;
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates contextual NPC lines asynchronously (non-blocking).
 * Returns null if offline/simulated so authored fallback lines stay active.
 */
export async function fetchDynamicNpcLines(params: {
  levelId: string;
  levelName: string;
  theme: string;
  npcName: string;
  deaths: number;
  lives: number;
  coins: number;
}): Promise<string[] | null> {
  if (isOfflineSimulated() || gatewayKnownOnline === false) return null;

  const cacheKey = `${params.levelId}:${params.npcName}:${params.deaths > 0 ? 'retry' : 'fresh'}`;
  const cached = dialogueCache.get(cacheKey);
  if (cached) return cached;

  const prompt = [
    `You are "${params.npcName}", a friendly cyber-guide NPC in the 2D platformer Decodify.`,
    `Stage: "${params.levelName}" (theme: ${params.theme}).`,
    `Player stats: ${params.lives} lives left, ${params.deaths} deaths here, ${params.coins} coins.`,
    `Write exactly 3 short punchy lines (max 12 words each) reacting to their situation and hinting at movement/hazards.`,
    `Plain lines only, no quotes, no numbering.`,
  ].join('\n');

  const lines = await askLines(prompt, { temperature: 0.75 });
  if (!lines || lines.length === 0) return null;

  const trimmed = lines.slice(0, 3).map((l) => l.slice(0, 96));
  dialogueCache.set(cacheKey, trimmed);
  return trimmed;
}

/**
 * Returns an AI tactical hint for the current level, with guaranteed curated
 * offline fallback if the gateway is unreachable or simulated offline.
 */
export async function fetchTacticalHint(params: {
  levelId: string;
  levelName: string;
  theme: string;
  deaths: number;
  bossLevel?: boolean;
}): Promise<HintOutcome> {
  const pool = FALLBACK_HINTS[params.levelId] ?? [
    'Use Double Jump (SPACE twice) + Dash (SHIFT/X) to clear tricky hazards and grab Shards!',
  ];
  const fallbackText = pool[params.deaths % pool.length];

  if (isOfflineSimulated()) {
    return { text: fallbackText, source: 'fallback' };
  }

  const online = await probeAiGateway();
  if (!online) {
    return { text: fallbackText, source: 'fallback' };
  }

  const prompt = [
    `You are Decodify's tactical AI coach. Give ONE concise gameplay tip (max 18 words) for stage "${params.levelName}" (theme: ${params.theme}${params.bossLevel ? ', boss fight' : ''}).`,
    `Abilities available: Double Jump (Space), Dash (Shift/X), Drop-through bridges (S/Down), Stomp enemies.`,
    `Player deaths so far: ${params.deaths}. Plain text only.`,
  ].join('\n');

  const reply = await ask(prompt, { temperature: 0.6 });
  if (!reply) {
    return { text: fallbackText, source: 'fallback' };
  }

  return { text: reply.replace(/\s+/g, ' ').slice(0, 140), source: 'ai' };
}

const LEVEL_SYSTEM_PROMPT = `You design 2D platformer levels for Decodify. Return ONE valid JSON object only, no markdown, no prose.
Schema:
{
  "id": string,
  "world": 9,
  "name": string,
  "theme": "meadow" | "cave" | "dusk" | "night",
  "parTimeSec": 50,
  "playerStart": { "x": number, "y": number },
  "legend": { "#": "solid", "=": "oneway", "^": "spike", "S": "spring", "B": "crumble" },
  "map": string[], // 15 rows, EVERY row exactly 44 chars wide
  "objects": [
    { "type": "goal", "x": number, "y": number },
    { "type": "coin" | "shard" | "crystal.dash" | "checkpoint" | "enemy.walker" | "enemy.charger" | "enemy.drone", "x": number, "y": number }
  ],
  "hint": string
}
Rules:
- Bottom 2 rows (index 13, 14) must be solid '#' except up to three 2-to-3-tile gaps.
- playerStart must be at empty tile (e.g. {"x": 2, "y": 11}) above solid ground.
- Include exactly ONE "goal" at y=12 on solid floor near x=40.
- Include 6-10 "coin", 2-3 "shard", 2-3 enemies, 1 "checkpoint", 1 "crystal.dash".
- Every row in "map" must have identical length (44 chars). Only use '.', '#', '=', '^', 'S', 'B'.`;

/**
 * Generates a playable, schema-validated bonus level via AI, retrying once with
 * validator errors if malformed, and seamlessly falling back to the seeded
 * procedural generator when offline.
 */
export async function generateBonusSectorLevel(options: {
  theme: ThemeName;
  seed?: number;
}): Promise<GeneratedLevelOutcome> {
  const seed = options.seed ?? Math.floor(1000 + Math.random() * 9000);
  const safeTheme: ThemeName = options.theme === 'void' ? 'night' : options.theme;

  if (isOfflineSimulated()) {
    return {
      level: generateSeededGlitchLevel(seed, safeTheme),
      source: 'fallback',
      reason: 'Offline simulation active',
    };
  }

  const online = await probeAiGateway(true);
  if (!online) {
    return {
      level: generateSeededGlitchLevel(seed, safeTheme),
      source: 'fallback',
      reason: 'AI gateway offline — used deterministic generator',
    };
  }

  let lastErrors: string[] = [];
  const isLevelValid = (value: unknown): value is LevelDef => {
    const res = validateLevel(value, 'ai-sector');
    lastErrors = res.errors;
    return res.errors.length === 0;
  };

  const basePrompt = `Generate an exciting 44x15 Decodify bonus sector with theme "${safeTheme}", seed ${seed}. Include springs, elevated platforms, dash crystals, 3 shards, and a fair route to the goal.`;

  let candidate = await askJson<LevelDef>(basePrompt, isLevelValid, {
    system: LEVEL_SYSTEM_PROMPT,
    temperature: 0.75,
  });

  if (!candidate && lastErrors.length > 0) {
    const retryPrompt = `${basePrompt}\n\nYour previous JSON failed validation with these errors:\n${lastErrors.slice(0, 5).join('\n')}\nFix all errors and output valid JSON only.`;
    candidate = await askJson<LevelDef>(retryPrompt, isLevelValid, {
      system: LEVEL_SYSTEM_PROMPT,
      temperature: 0.5,
    });
  }

  if (candidate) {
    return {
      level: {
        ...candidate,
        id: `ai-${safeTheme}-${seed}`,
        world: 9,
        theme: safeTheme,
      },
      source: 'ai',
    };
  }

  return {
    level: generateSeededGlitchLevel(seed, safeTheme),
    source: 'fallback',
    reason: 'AI gateway unavailable — used deterministic generator',
  };
}
