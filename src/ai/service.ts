import { AI_OFFLINE_SIM_KEY } from '@/config/game';
import { aiConfig, ask, askJson, askLines } from '@/ai/client';
import { generateSeededGlitchLevel } from '@/ai/proceduralLevel';
import { MAP1_STAGES, type BilingualLine } from '@/content/storyMap1';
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

export interface StoryOutcome {
  lines: BilingualLine[];
  source: 'ai' | 'fallback';
}

const FALLBACK_HINTS: Record<string, string[]> = {
  '1-1': [
    'Morog: Collect 12+ toll coins! Shoot Syndicate Scouts (Click/F) or orange Fuel Drums [পটকা ড্রাম]!',
    'Press [E] for Feather Volley & SPACE twice for Double Jump.',
  ],
  '1-2': [
    'Raja: Watch crosswind gusts! Hold S/Down on wooden bridges to drop through & press [E] for Lotus Wheels!',
  ],
  '1-3': [
    'Majhi Babu: Hit Jolodoshu Pirates with Cryo Harpoon to slow them by 55% & [E] for 360° Tidal Surge!',
  ],
  '1-4': [
    'Sundar: In Midnight Darkness, Slash (Click/F) with Shamshir to DEFLECT Dengue-X shots back!',
  ],
  '1-5': [
    'Kankal: Bounce Terracotta Potkas off walls & find the Gold Key on the upper left ledge!',
  ],
  '1-6': [
    'Capt. Karim: Shoot orange Fuel Drums when Don Kalo-Bazar walks past for massive splash damage!',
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

export function resetAiGatewayCache(): void {
  gatewayKnownOnline = null;
}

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
 * AI Bilingual Narrative Director: enriches stage intro / handover lines in
 * both English & Bangla based on live player state, falling back cleanly offline.
 */
export async function fetchBilingualStoryLines(params: {
  levelId: string;
  heroName: string;
  stageTitleEn: string;
  hp: number;
  deaths: number;
  coins: number;
  mode: 'intro' | 'handover';
}): Promise<StoryOutcome> {
  const stage = MAP1_STAGES[params.levelId];
  const fallback =
    params.mode === 'handover'
      ? stage?.handoverLines ?? []
      : stage?.introLines ?? [];

  if (isOfflineSimulated() || gatewayKnownOnline === false || fallback.length === 0) {
    return { lines: fallback, source: 'fallback' };
  }

  const prompt = [
    `Write 1 short emotional relay dialogue line in BOTH English and natural Bengali (বাংলা) for Decodify.`,
    `Hero: ${params.heroName}, Stage: "${params.stageTitleEn}", Mode: ${params.mode}.`,
    `Player context: HP ${params.hp}/100, deaths here ${params.deaths}, coins ${params.coins}.`,
    `Return JSON array with 1 object: [{"speaker":"${params.heroName}","en":"max 18 words","bn":"Bangla translation max 18 words"}].`,
  ].join('\n');

  const generated = await askJson<BilingualLine[]>(
    prompt,
    (v): v is BilingualLine[] =>
      Array.isArray(v) &&
      v.length > 0 &&
      typeof v[0]?.speaker === 'string' &&
      typeof v[0]?.en === 'string' &&
      typeof v[0]?.bn === 'string',
    { temperature: 0.7 },
  );

  if (!generated) {
    return { lines: fallback, source: 'fallback' };
  }

  return {
    lines: generated.map((item, idx) => ({
      speaker: item.speaker.slice(0, 40),
      heroId: fallback[idx]?.heroId ?? fallback[0]?.heroId,
      en: item.en.slice(0, 140),
      bn: item.bn.slice(0, 160),
    })),
    source: 'ai',
  };
}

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
    `You are "${params.npcName}", a relay partner in Decodify.`,
    `Stage: "${params.levelName}" (${params.theme}). Player has ${params.lives} lives, ${params.deaths} deaths, ${params.coins} coins.`,
    `Write 2 short urgent lines (max 12 words each): 1 in English, 1 in Bangla (বাংলা). Plain lines only.`,
  ].join('\n');

  const lines = await askLines(prompt, { temperature: 0.75 });
  if (!lines || lines.length === 0) return null;

  const trimmed = lines.slice(0, 2).map((l) => l.slice(0, 110));
  dialogueCache.set(cacheKey, trimmed);
  return trimmed;
}

export async function fetchTacticalHint(params: {
  levelId: string;
  levelName: string;
  theme: string;
  deaths: number;
  bossLevel?: boolean;
}): Promise<HintOutcome> {
  const pool = FALLBACK_HINTS[params.levelId] ?? [
    'Use Click/F to attack, [E] for Special Power, and SPACE twice for Double Jump!',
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
    `You are Decodify's tactical AI coach. Give ONE concise tip (max 18 words) for "${params.levelName}"${params.bossLevel ? ' (boss fight)' : ''}.`,
    `Controls: Click/F attack/deflect, [E] special power, Space x2 double jump, Shift/X dash.`,
    `Deaths here: ${params.deaths}. Plain text only.`,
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
  "map": string[],
  "objects": [
    { "type": "goal", "x": number, "y": number },
    { "type": "coin" | "shard" | "crystal.dash" | "checkpoint" | "enemy.enforcer" | "enemy.jolodoshu" | "enemy.denguex", "x": number, "y": number }
  ],
  "hint": string
}
Rules:
- 15 rows, EVERY row exactly 44 chars wide.
- Bottom 2 rows (index 13, 14) must be '#' except up to three 2-to-3-tile gaps.
- playerStart must be at empty tile (e.g. {"x": 2, "y": 11}) above solid floor.
- Include exactly ONE "goal" at y=12 on solid floor near x=40.
- Include 6-10 "coin", 2-3 "shard", 2-3 enemies, 1 "checkpoint", 1 "crystal.dash".`;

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

  const basePrompt = `Generate an exciting 44x15 Decodify bonus sector with theme "${safeTheme}", seed ${seed}.`;

  let candidate = await askJson<LevelDef>(basePrompt, isLevelValid, {
    system: LEVEL_SYSTEM_PROMPT,
    temperature: 0.75,
  });

  if (!candidate && lastErrors.length > 0) {
    const retryPrompt = `${basePrompt}\n\nPrevious JSON errors:\n${lastErrors.slice(0, 5).join('\n')}\nFix all errors and output JSON only.`;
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
