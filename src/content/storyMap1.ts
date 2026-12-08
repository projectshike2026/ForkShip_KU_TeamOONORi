import type { HeroId, VillainId, WeaponId } from '@/core/hdArt';

export interface HeroProfile {
  id: HeroId;
  name: string;
  bnName: string;
  role: string;
  speedBonus: number;
  weapon: WeaponId;
  powerName: string;
  powerBn: string;
  accentColor: number;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  type: 'gun' | 'melee' | 'throw';
  dmg: number;
  cooldown: number;
  speed: number;
  spread: number;
  pellets: number;
  range?: number;
  explosive?: boolean;
  cryo?: boolean;
  color: number;
  colorHex: string;
}

export type WeatherMode = 'clear' | 'wind' | 'rain' | 'night' | 'fog' | 'storm';
export type TimePhase = 'dawn' | 'day' | 'dusk' | 'midnight' | 'predawn' | 'stormdawn';

export interface BilingualLine {
  speaker: string;
  heroId?: HeroId;
  en: string;
  bn: string;
}

export interface StageStoryMeta {
  levelId: string;
  stageNumber: number;
  titleEn: string;
  titleBn: string;
  heroId: HeroId;
  nextHeroId?: HeroId;
  timePhase: TimePhase;
  weather: WeatherMode;
  weatherLabel: string;
  objectiveEn: string;
  objectiveBn: string;
  requiredCoins?: number;
  distanceMeters: number;
  introLines: BilingualLine[];
  handoverLines: BilingualLine[];
  nightWarning?: { en: string; bn: string };
}

export const HERO_PROFILES: Record<HeroId, HeroProfile> = {
  morog: {
    id: 'morog',
    name: 'Commander Morog',
    bnName: 'কমান্ডার মোরগ',
    role: 'Forest Vanguard',
    speedBonus: 1,
    weapon: 'shotgun',
    powerName: 'Feather Volley',
    powerBn: 'পালক ব্যারাজ',
    accentColor: 0x10b981,
  },
  raja: {
    id: 'raja',
    name: 'Raja the Rider',
    bnName: 'রিকশাচালক রাজা',
    role: 'Highway Sprinter',
    speedBonus: 1.12,
    weapon: 'pistol',
    powerName: 'Lotus Wheel Barrage',
    powerBn: 'পদ্ম-চাকা হামলা',
    accentColor: 0xfbbf24,
  },
  babu: {
    id: 'babu',
    name: 'Majhi Babu',
    bnName: 'মাঝি বাবু',
    role: 'Delta Navigator',
    speedBonus: 1.0,
    weapon: 'harpoon',
    powerName: 'Kirtankhola Tidal Surge',
    powerBn: 'কীর্তনখোলা ঢেউ',
    accentColor: 0x38bdf8,
  },
  sundar: {
    id: 'sundar',
    name: 'Sundar the Bengal',
    bnName: 'সুন্দর বেঙ্গল',
    role: 'Night Shadow Blade',
    speedBonus: 1.16,
    weapon: 'shamshir',
    powerName: 'Royal Slash & Dash',
    powerBn: 'রয়্যাল ড্যাশ ও স্ল্যাশ',
    accentColor: 0xf97316,
  },
  kankal: {
    id: 'kankal',
    name: 'Shalban Kankal',
    bnName: 'শালবন কঙ্কাল',
    role: 'Ruins Mystic',
    speedBonus: 1.04,
    weapon: 'potka',
    powerName: 'Mainamati Spirit Beam',
    powerBn: 'ময়নামতি স্পিরিট রশ্মি',
    accentColor: 0xf59e0b,
  },
  karim: {
    id: 'karim',
    name: 'Capt. Karim',
    bnName: 'ক্যাপ্টেন করিম',
    role: 'Harbor Heavy',
    speedBonus: 0.96,
    weapon: 'flarecannon',
    powerName: 'Flare Broadside',
    powerBn: 'ফ্লেয়ার ব্রডসাইড',
    accentColor: 0x38bdf8,
  },
  zara: {
    id: 'zara',
    name: 'Zara "Metro-07"',
    bnName: 'জারা মেট্রো-০৭',
    role: 'Tech Marksman',
    speedBonus: 1.1,
    weapon: 'rifle',
    powerName: 'MRT Railbeam',
    powerBn: 'এমআরটি রেলবিম',
    accentColor: 0x38f3ff,
  },
};

export const WEAPON_SPECS: Record<WeaponId, WeaponSpec> = {
  pistol: {
    id: 'pistol',
    name: 'BD-9 Tactical Pistol',
    type: 'gun',
    dmg: 22,
    cooldown: 0.24,
    speed: 620,
    spread: 0.03,
    pellets: 1,
    color: 0xfbbf24,
    colorHex: '#fbbf24',
  },
  rifle: {
    id: 'rifle',
    name: 'MRT-6 Plasma Rifle',
    type: 'gun',
    dmg: 16,
    cooldown: 0.14,
    speed: 680,
    spread: 0.05,
    pellets: 1,
    color: 0x38f3ff,
    colorHex: '#38f3ff',
  },
  shotgun: {
    id: 'shotgun',
    name: 'Harbor Scattergun',
    type: 'gun',
    dmg: 14,
    cooldown: 0.52,
    speed: 540,
    spread: 0.24,
    pellets: 4,
    color: 0xfb923c,
    colorHex: '#fb923c',
  },
  ramdao: {
    id: 'ramdao',
    name: 'Tactical Kukri',
    type: 'melee',
    dmg: 38,
    cooldown: 0.22,
    speed: 0,
    spread: 0,
    pellets: 1,
    range: 72,
    color: 0xe2e8f0,
    colorHex: '#e2e8f0',
  },
  shamshir: {
    id: 'shamshir',
    name: 'Crimson Shamshir',
    type: 'melee',
    dmg: 46,
    cooldown: 0.3,
    speed: 480,
    spread: 0,
    pellets: 1,
    range: 84,
    color: 0xfb7185,
    colorHex: '#fb7185',
  },
  flarecannon: {
    id: 'flarecannon',
    name: 'Port Flare Cannon',
    type: 'gun',
    dmg: 52,
    cooldown: 0.65,
    speed: 450,
    spread: 0.02,
    pellets: 1,
    explosive: true,
    color: 0xff6b35,
    colorHex: '#ff6b35',
  },
  harpoon: {
    id: 'harpoon',
    name: 'Kirtankhola Cryo Harpoon',
    type: 'gun',
    dmg: 24,
    cooldown: 0.26,
    speed: 580,
    spread: 0.03,
    pellets: 1,
    cryo: true,
    color: 0x38f3ff,
    colorHex: '#38f3ff',
  },
  potka: {
    id: 'potka',
    name: 'Cumilla Terracotta Bomb',
    type: 'throw',
    dmg: 58,
    cooldown: 0.58,
    speed: 380,
    spread: 0.02,
    pellets: 1,
    explosive: true,
    color: 0x34d399,
    colorHex: '#34d399',
  },
};

export interface VillainStats {
  id: VillainId;
  name: string;
  hp: number;
  speed: number;
  points: number;
  fireRateMs: number;
  projColor: number;
  projSpeed: number;
}

export const VILLAIN_STATS: Record<VillainId, VillainStats> = {
  enforcer: {
    id: 'enforcer',
    name: 'Syndicate Enforcer',
    hp: 40,
    speed: 78,
    points: 120,
    fireRateMs: 2100,
    projColor: 0xff3b5c,
    projSpeed: 240,
  },
  smuggler: {
    id: 'smuggler',
    name: 'Port Smuggler',
    hp: 75,
    speed: 60,
    points: 180,
    fireRateMs: 2300,
    projColor: 0xff922b,
    projSpeed: 210,
  },
  boneraider: {
    id: 'boneraider',
    name: 'Bone Raider',
    hp: 55,
    speed: 88,
    points: 160,
    fireRateMs: 1950,
    projColor: 0x34d399,
    projSpeed: 235,
  },
  jolodoshu: {
    id: 'jolodoshu',
    name: 'Jolodoshu Pirate',
    hp: 65,
    speed: 92,
    points: 190,
    fireRateMs: 2200,
    projColor: 0xfbbf24,
    projSpeed: 220,
  },
  denguex: {
    id: 'denguex',
    name: 'Dengue-X Drone',
    hp: 36,
    speed: 98,
    points: 200,
    fireRateMs: 1750,
    projColor: 0x38f3ff,
    projSpeed: 245,
  },
  boss: {
    id: 'boss',
    name: 'Don Kalo-Bazar',
    hp: 260,
    speed: 100,
    points: 1200,
    fireRateMs: 1500,
    projColor: 0xf59e0b,
    projSpeed: 240,
  },
};

export const MAP1_STAGES: Record<string, StageStoryMeta> = {
  '1-1': {
    levelId: '1-1',
    stageNumber: 1,
    titleEn: 'Morning Trail',
    titleBn: 'ভোরের পথ',
    heroId: 'morog',
    nextHeroId: 'raja',
    timePhase: 'dawn',
    weather: 'clear',
    weatherLabel: '☀ DAWN BREEZE',
    objectiveEn: 'Recover the Pran-Cipher Core & gather 12 Coins for the highway toll!',
    objectiveBn: 'প্রাণ-সাইফার কোর উদ্ধার করো এবং হাইওয়ে টোলের জন্য ১২টি কয়েন সংগ্রহ করো!',
    requiredCoins: 12,
    distanceMeters: 500,
    introLines: [
      {
        speaker: 'Commander Morog',
        heroId: 'morog',
        en: 'The Black-Box Core fell into the village woods! Without it, Dhaka’s floodgates collapse at dawn.',
        bn: 'প্রাণ-সাইফার কোরটি বনের ভেতর পড়ে গেছে! এটি না পৌঁছালে ভোরের মধ্যেই ঢাকার বাঁধ ভেঙে যাবে।',
      },
      {
        speaker: 'Commander Morog',
        heroId: 'morog',
        en: 'Grab 12 toll coins and fight past the Syndicate Scouts—Raja is waiting at the forest road!',
        bn: 'রাস্তার সিন্ডিকেট সৈন্যদের হটিয়ে ১২টি কয়েন জোগাড় করো—বনের মোড়ে রাজা অপেক্ষা করছে!',
      },
    ],
    handoverLines: [
      {
        speaker: 'Commander Morog → Raja',
        heroId: 'raja',
        en: 'My wing is hit, Raja! Take the Core across the forest highway before the storm breaks!',
        bn: 'আমার ডানা জখম হয়েছে, রাজা! ঝড় ওঠার আগেই জঙ্গল হাইওয়ে পেরিয়ে কোরটা নিয়ে যাও!',
      },
    ],
  },
  '1-2': {
    levelId: '1-2',
    stageNumber: 2,
    titleEn: 'Canopy Highway',
    titleBn: 'জঙ্গল হাইওয়ে রিলে',
    heroId: 'raja',
    nextHeroId: 'babu',
    timePhase: 'day',
    weather: 'wind',
    weatherLabel: '🍃 GUSTY WINDS',
    objectiveEn: 'Sprint 500m across rickshaw ramps & crosswinds to reach Majhi Babu at the river!',
    objectiveBn: 'দমকা বাতাস ও ভাঙা সেতু পেরিয়ে ৫০০ মিটার ছুটে নদীর ঘাটে মাঝি বাবুর কাছে পৌঁছাও!',
    distanceMeters: 500,
    introLines: [
      {
        speaker: 'Raja the Rider',
        heroId: 'raja',
        en: '500 meters of broken bridges and crosswinds—good thing my lotus wheels never brake!',
        bn: '৫০০ মিটারের ভাঙা সেতু আর দমকা হাওয়া—আমার পদ্ম-চাকা থামবে না! [E] চেপে স্পেশাল চালাও।',
      },
    ],
    handoverLines: [
      {
        speaker: 'Raja → Majhi Babu',
        heroId: 'babu',
        en: 'The monsoon swelled the river—my wheels sink here! Majhi Babu, take the Core across the water!',
        bn: 'বর্ষায় নদী ফুলে উঠেছে, এখানে চাকা ডুবে যাবে! মাঝি বাবু, এবার জলপথের দায়িত্ব তোমার!',
      },
    ],
  },
  '1-3': {
    levelId: '1-3',
    stageNumber: 3,
    titleEn: 'Monsoon Crossing',
    titleBn: 'বর্ষার নদী ও ঘাট',
    heroId: 'babu',
    nextHeroId: 'sundar',
    timePhase: 'dusk',
    weather: 'rain',
    weatherLabel: '🌧 MONSOON RAIN',
    objectiveEn: 'Freeze Jolodoshu Pirates across bobbing boats & hand the Core to Sundar before midnight!',
    objectiveBn: 'নৌকা পেরিয়ে জলদস্যুদের বরফে আটকাও এবং মধ্যরাতের আগেই সুন্দরের হাতে কোর তুলে দাও!',
    distanceMeters: 500,
    introLines: [
      {
        speaker: 'Majhi Babu',
        heroId: 'babu',
        en: 'Heavy monsoon rain makes decks slippery! Use my Cryo Harpoon & [E] Tidal Surge to freeze river pirates.',
        bn: 'বৃষ্টিতে নৌকার পাটাতন পিচ্ছিল! ক্রায়ো হারপুন ও [E] ঢেউ দিয়ে জলদস্যুদের থামিয়ে দাও।',
      },
    ],
    handoverLines: [
      {
        speaker: 'Majhi Babu → Sundar',
        heroId: 'sundar',
        en: 'Midnight has fallen over the deep woods… Drones are hunting in the dark. Sundar, only your blade can cut through!',
        bn: 'গভীর বনে রাত নেমেছে… অন্ধকারে ড্রোন ঘুরছে। সুন্দর, তোমার শমশের ছাড়া এই রাত পার হওয়া অসম্ভব!',
      },
    ],
    nightWarning: {
      en: 'Dusk is fading—keep your Cryo Harpoon ready for river ambushers!',
      bn: 'সন্ধ্যা নামছে—নদীর ঘাটে জলদস্যুদের আক্রমণ থেকে সাবধান!',
    },
  },
  '1-4': {
    levelId: '1-4',
    stageNumber: 4,
    titleEn: 'Nightfall Ambush',
    titleBn: 'রাতের অন্ধকারে হামলা',
    heroId: 'sundar',
    nextHeroId: 'kankal',
    timePhase: 'midnight',
    weather: 'night',
    weatherLabel: '🌙 MIDNIGHT AMBUSH',
    objectiveEn: 'Survive the pitch-black forest! Slash Dengue-X Drones & deflect plasma bolts back!',
    objectiveBn: 'রাতের অন্ধকারে ডেঙ্গু-এক্স ড্রোনদের শমশের দিয়ে কাটো ও গুলি ফিরিয়ে দাও!',
    distanceMeters: 500,
    introLines: [
      {
        speaker: 'Sundar the Bengal',
        heroId: 'sundar',
        en: 'Night belongs to the tiger—and to Dengue-X drones! Slash with Click/F to DEFLECT enemy shots!',
        bn: 'রাতের বনে ডেঙ্গু-এক্স ড্রোন হানা দিয়েছে! ক্লিক বা F দিয়ে তলোয়ার চালিয়ে ওদের গুলি ফিরিয়ে দাও!',
      },
    ],
    handoverLines: [
      {
        speaker: 'Sundar → Shalban Kankal',
        heroId: 'kankal',
        en: 'The ancient terracotta gate ahead is sealed by mystic runes. Kankal—wake the ruins and clear our path!',
        bn: 'সামনের প্রাচীন শালবন ফটক তালাবদ্ধ। কঙ্কাল, তোমার পটকা ও রশ্মি দিয়ে দরজা খোলো!',
      },
    ],
    nightWarning: {
      en: 'MIDNIGHT ALERT: Visibility reduced! Nocturnal Dengue-X Drones hunting overhead!',
      bn: 'মধ্যরাতের সতর্কতা: দৃষ্টিসীমা কমে গেছে! আকাশে রাতের ড্রোন শিকার খুঁজছে!',
    },
  },
  '1-5': {
    levelId: '1-5',
    stageNumber: 5,
    titleEn: 'Forgotten Ruins',
    titleBn: 'শালবন ও ভোরের কুয়াশা',
    heroId: 'kankal',
    nextHeroId: 'karim',
    timePhase: 'predawn',
    weather: 'fog',
    weatherLabel: '🌫 PRE-DAWN MIST',
    objectiveEn: 'Find the Golden Key in the foggy ruins & unlock the Temple Seal before dawn!',
    objectiveBn: 'কুয়াশাচ্ছন্ন শালবনের ধ্বংসাবশেষ থেকে সোনার চাবি খুঁজে মন্দিরের গেট খোলো!',
    distanceMeters: 500,
    introLines: [
      {
        speaker: 'Shalban Kankal',
        heroId: 'kankal',
        en: 'Pre-dawn mist shrouds my ancient temple. Bounce Terracotta Potkas into alcoves and shatter the Bone Raiders!',
        bn: 'ভোরের কুয়াশায় ঢেকে গেছে শালবন। মাটির পটকা ছুড়ে বোন রেইডারদের গুঁড়িয়ে চাবি উদ্ধার করো!',
      },
    ],
    handoverLines: [
      {
        speaker: 'Shalban Kankal → Capt. Karim',
        heroId: 'karim',
        en: 'Dawn breaks at the Delta Exit—but Syndicate Overlord Don Kalo-Bazar guards the city bridge! Karim, bring the heavy cannon!',
        bn: 'বদ্বীপের শেষ প্রান্তে ভোর হচ্ছে—কিন্তু সামনে ডন কালো-বাজার ব্রিজ আটকে আছে! করিম, কামান দাগাও!',
      },
    ],
  },
  '1-6': {
    levelId: '1-6',
    stageNumber: 6,
    titleEn: 'Delta Breakpoint',
    titleBn: 'বদ্বীপের শেষ সীমানা',
    heroId: 'karim',
    timePhase: 'stormdawn',
    weather: 'storm',
    weatherLabel: '⚡ STORM CLIMAX',
    objectiveEn: 'DEFEAT DON KALO-BAZAR to breach the Forest Gate & reach the City Highway!',
    objectiveBn: 'ডন কালো-বাজারকে পরাজিত করে শহরের হাইওয়ে গেট খোলো এবং প্রাণ-সাইফার রক্ষা করো!',
    distanceMeters: 350,
    introLines: [
      {
        speaker: 'Capt. Karim',
        heroId: 'karim',
        en: 'The entire relay team fought through rain and midnight for this moment. Fire Flare Cannons & break Don Kalo-Bazar!',
        bn: 'পুরো টিম বৃষ্টি আর অন্ধকার পেরিয়ে এসেছে! ডন কালো-বাজারকে গুঁড়িয়ে শহরের পথ খুলে দাও!',
      },
    ],
    handoverLines: [
      {
        speaker: 'Team Relay Complete',
        heroId: 'zara',
        en: 'MAP 1 COMPLETE! The Pran-Cipher Core enters Dhaka’s Neon Grid next…',
        bn: 'ম্যাপ ১ সম্পন্ন! প্রাণ-সাইফার কোর এবার ঢাকার নিয়ন সিটির পথে এগোচ্ছে…',
      },
    ],
    nightWarning: {
      en: 'STORM CLIMAX: Lightning & Boss Mortar Barrages incoming! Shoot Orange Fuel Drums for massive splash damage!',
      bn: 'ঝড়ের চূড়ান্ত যুদ্ধ: কমলা তেলের ড্রামে গুলি করে বসকে বড় ধাক্কা দাও!',
    },
  },
};
