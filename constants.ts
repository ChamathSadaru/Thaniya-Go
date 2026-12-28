import {SpriteConfig} from './utils/helper';

/**
 * Thematic visual palette and typography for Pandama: Night Watch.
 * Grounded in rural Sri Lankan chena firelight against deep midnight jungle indigo.
 */
export const THEME = {
  midnightBg: '#060914',
  nightMaskRgb: '4, 8, 22',
  dawnMaskRgb: '24, 16, 44',
  torchAmber: '#ff9f1c',
  torchGold: '#ffd166',
  torchEmber: '#ff5400',
  crimsonWedi: '#ef4444',
  paddyEmerald: '#22c55e',
  paddyGold: '#eab308',
  panelBg: '#101629',
  panelBorder: '#d97706',
  textPrimary: '#fef3c7',
  textMuted: '#cbd5e1',
  displayFont: "'Noto Sans Sinhala', 'Baloo 2', 'Trebuchet MS', sans-serif",
  bodyFont: "'Noto Sans Sinhala', 'Plus Jakarta Sans', system-ui, sans-serif",
  buttonRadius: '9999px',
} as const;

/**
 * Configuration for Pandama: Night Watch.
 */
export const CONFIG = {
  // --- GAME ---
  title: {
    value: 'Pandama: Night Watch',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },
  baseCanvasWidth: {
    value: 1376,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 768,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // --- SYSTEM ---
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // --- THEME ---
  backgroundColor: {
    value: '#060914',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#ff9f1c',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  fontFamily: {
    value: "'Baloo 2', 'Trebuchet MS', sans-serif",
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // --- AUDIO ---
  defaultMusicVolume: {
    value: 0.45,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.85,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // --- RULES & RESOURCES ---
  maxCropHealth: {
    value: 100,
    type: 'number',
    label: 'Max Crop Health',
    group: 'Rules',
  },
  maxTorchFuel: {
    value: 100,
    type: 'number',
    label: 'Max Torch Fuel',
    group: 'Rules',
  },
  fuelDrainPerSec: {
    value: 3.2,
    type: 'number',
    label: 'Torch Fuel Drain / Sec',
    group: 'Rules',
  },
  waveFuelCost: {
    value: 4.5,
    type: 'number',
    label: 'Wave Torch Fuel Cost',
    group: 'Rules',
  },
  campfireRefuelPerSec: {
    value: 48,
    type: 'number',
    label: 'Campfire Refuel / Sec',
    group: 'Rules',
  },
  campfireRefuelRadius: {
    value: 112,
    type: 'number',
    label: 'Campfire Refuel Radius',
    group: 'Rules',
  },
  startingFirecrackers: {
    value: 3,
    type: 'number',
    label: 'Starting Ali Wedi',
    group: 'Rules',
  },
  maxFirecrackers: {
    value: 5,
    type: 'number',
    label: 'Max Ali Wedi Stock',
    group: 'Rules',
  },
  firecrackerRegenSec: {
    value: 18,
    type: 'number',
    label: 'Ali Wedi Regen Seconds',
    group: 'Rules',
  },
  totalWaves: {
    value: 5,
    type: 'number',
    label: 'Total Night Waves',
    group: 'Rules',
  },
  interWavePauseSec: {
    value: 3.5,
    type: 'number',
    label: 'Inter-Wave Breather Seconds',
    group: 'Rules',
  },
  waveClearCropHeal: {
    value: 10,
    type: 'number',
    label: 'Wave Clear Crop Heal',
    group: 'Rules',
  },
  pickupRadius: {
    value: 56,
    type: 'number',
    label: 'Pickup Collect Radius',
    group: 'Rules',
  },
  pickupLifetimeSec: {
    value: 30,
    type: 'number',
    label: 'Special Pickup Lifetime Seconds',
    group: 'Rules',
  },
  mantraMaxCharges: {
    value: 3,
    type: 'number',
    label: 'Ali Mantharaya Max Charges',
    group: 'Rules',
  },
  mantraRange: {
    value: 165,
    type: 'number',
    label: 'Ali Mantharaya Cast Range',
    group: 'Rules',
  },
  mantraHypnotizedSpeed: {
    value: 325,
    type: 'number',
    label: 'Hypnotized Elephant Charge Speed',
    group: 'Rules',
  },
  mantraStampedeRadius: {
    value: 145,
    type: 'number',
    label: 'Hypnotized Stampede Sweep Radius',
    group: 'Rules',
  },
  mantraSpawnIntervalSec: {
    value: 18,
    type: 'number',
    label: 'Ali Mantharaya Spawn Interval',
    group: 'Rules',
  },
  maxUsbDrives: {
    value: 3,
    type: 'number',
    label: 'Max USB Drives Held',
    group: 'Rules',
  },
  usbSpawnIntervalSec: {
    value: 22,
    type: 'number',
    label: 'USB Drive Spawn Interval',
    group: 'Rules',
  },
  partySpeakerDurationSec: {
    value: 15,
    type: 'number',
    label: 'RGB Party Speaker Duration',
    group: 'Rules',
  },
  partySpeakerDockRadius: {
    value: 74,
    type: 'number',
    label: 'Speaker House Dock Trigger Radius',
    group: 'Rules',
  },
  partySpeakerRange: {
    value: 265,
    type: 'number',
    label: 'RGB Party Speaker Sonic Range',
    group: 'Gameplay',
  },
  partySpeakerConeDeg: {
    value: 85,
    type: 'number',
    label: 'RGB Party Speaker Cone Degrees',
    group: 'Gameplay',
  },
  partySpeakerFearPerSec: {
    value: 98,
    type: 'number',
    label: 'RGB Party Speaker Fear / Sec',
    group: 'Gameplay',
  },
  partySpeakerBassPulseCooldown: {
    value: 1.05,
    type: 'number',
    label: 'Speaker Bass Pulse Cooldown',
    group: 'Gameplay',
  },
  partySpeakerBassPulseFear: {
    value: 60,
    type: 'number',
    label: 'Speaker Bass Pulse Fear',
    group: 'Gameplay',
  },
  partySpeakerReturnMinFuelRatio: {
    value: 0.75,
    type: 'number',
    label: 'Torch Min Fuel After Speaker',
    group: 'Rules',
  },

  // --- PLAYER & TORCH ---
  playerMaxSpeed: {
    value: 255,
    type: 'number',
    label: 'Watchman Move Speed',
    group: 'Gameplay',
  },
  playerAccel: {
    value: 1250,
    type: 'number',
    label: 'Watchman Acceleration',
    group: 'Gameplay',
  },
  playerDamping: {
    value: 9.5,
    type: 'number',
    label: 'Watchman Damping',
    group: 'Gameplay',
  },
  torchMinLightRadius: {
    value: 92,
    type: 'number',
    label: 'Torch Min Light Radius',
    group: 'Gameplay',
  },
  torchBaseLightRadius: {
    value: 265,
    type: 'number',
    label: 'Torch Max Light Radius',
    group: 'Gameplay',
  },
  torchWaveRadiusBoost: {
    value: 1.35,
    type: 'number',
    label: 'Torch Wave Light Multiplier',
    group: 'Gameplay',
  },
  torchWaveRange: {
    value: 215,
    type: 'number',
    label: 'Torch Wave Range',
    group: 'Gameplay',
  },
  torchWaveLowFuelRange: {
    value: 135,
    type: 'number',
    label: 'Torch Low-Fuel Range',
    group: 'Gameplay',
  },
  torchWaveArcDeg: {
    value: 110,
    type: 'number',
    label: 'Torch Wave Arc Degrees',
    group: 'Gameplay',
  },
  torchWaveCooldown: {
    value: 0.4,
    type: 'number',
    label: 'Torch Wave Cooldown',
    group: 'Gameplay',
  },
  torchWaveDuration: {
    value: 0.34,
    type: 'number',
    label: 'Torch Wave Visual Duration',
    group: 'Gameplay',
  },
  torchWaveFear: {
    value: 42,
    type: 'number',
    label: 'Torch Wave Fear',
    group: 'Gameplay',
  },
  torchPassiveFearPerSec: {
    value: 9,
    type: 'number',
    label: 'Passive Close Torch Fear / Sec',
    group: 'Gameplay',
  },
  torchPassiveRange: {
    value: 125,
    type: 'number',
    label: 'Passive Close Torch Range',
    group: 'Gameplay',
  },

  // --- ALI WEDI FIRECRACKER ---
  firecrackerFuseSec: {
    value: 0.75,
    type: 'number',
    label: 'Firecracker Fuse Seconds',
    group: 'Gameplay',
  },
  firecrackerMaxThrowDist: {
    value: 390,
    type: 'number',
    label: 'Firecracker Max Throw Distance',
    group: 'Gameplay',
  },
  firecrackerMinThrowDist: {
    value: 130,
    type: 'number',
    label: 'Firecracker Min Throw Distance',
    group: 'Gameplay',
  },
  firecrackerBlastRadius: {
    value: 235,
    type: 'number',
    label: 'Firecracker Blast Radius',
    group: 'Gameplay',
  },
  firecrackerTuskerFear: {
    value: 155,
    type: 'number',
    label: 'Firecracker Fear on Tusker',
    group: 'Gameplay',
  },
  firecrackerPushStrength: {
    value: 150,
    type: 'number',
    label: 'Firecracker Pushback',
    group: 'Gameplay',
  },

  // --- ELEPHANTS ---
  regularElephantSpeed: {
    value: 64,
    type: 'number',
    label: 'Wild Elephant Speed',
    group: 'Enemies',
  },
  regularElephantFleeSpeed: {
    value: 225,
    type: 'number',
    label: 'Wild Elephant Flee Speed',
    group: 'Enemies',
  },
  regularElephantFearMax: {
    value: 100,
    type: 'number',
    label: 'Wild Elephant Max Fear',
    group: 'Enemies',
  },
  regularElephantDamagePerSec: {
    value: 4.2,
    type: 'number',
    label: 'Wild Elephant Crop Damage / Sec',
    group: 'Enemies',
  },
  regularElephantScore: {
    value: 100,
    type: 'number',
    label: 'Wild Elephant Chased Score',
    group: 'Enemies',
  },
  tuskerSpeed: {
    value: 50,
    type: 'number',
    label: 'Rogue Tusker Speed',
    group: 'Enemies',
  },
  tuskerFleeSpeed: {
    value: 200,
    type: 'number',
    label: 'Rogue Tusker Flee Speed',
    group: 'Enemies',
  },
  tuskerFearMax: {
    value: 220,
    type: 'number',
    label: 'Rogue Tusker Max Fear',
    group: 'Enemies',
  },
  tuskerDamagePerSec: {
    value: 7.5,
    type: 'number',
    label: 'Rogue Tusker Crop Damage / Sec',
    group: 'Enemies',
  },
  tuskerScore: {
    value: 250,
    type: 'number',
    label: 'Rogue Tusker Chased Score',
    group: 'Enemies',
  },
  elephantFearDecayPerSec: {
    value: 3.5,
    type: 'number',
    label: 'Elephant Fear Decay / Sec',
    group: 'Enemies',
  },

  // --- CONTROLS (Analog & Touch Ergonomics) ---
  touchDeadZone: {
    value: 0.18,
    type: 'number',
    label: 'Touch Stick Dead Zone',
    group: 'CONTROLS',
  },
  touchSteerExpo: {
    value: 1.95,
    type: 'number',
    label: 'Touch Stick Response Curve',
    group: 'CONTROLS',
  },
  steerRate: {
    value: 9.0,
    type: 'number',
    label: 'Input Smooth Rate',
    group: 'CONTROLS',
  },
  steerReturnRate: {
    value: 12.5,
    type: 'number',
    label: 'Input Return Rate',
    group: 'CONTROLS',
  },
  stickRadiusPx: {
    value: 74,
    type: 'number',
    label: 'Floating Stick Radius',
    group: 'CONTROLS',
  },
  aimAssistDegrees: {
    value: 16,
    type: 'number',
    label: 'Touch Aim Assist Cone (Deg)',
    group: 'CONTROLS',
  },

  // --- ASSETS (Derived from read_assets_metadata) ---
  // chena_clearing_bg.png: 1376x768 -> aspect 1.7917
  assetBgAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Clearing Background Aspect Ratio',
    group: 'ASSETS',
  },
  assetBgWidth: {
    value: 1376,
    type: 'number',
    label: 'Clearing Background Width',
    group: 'ASSETS',
  },
  assetBgHeight: {
    value: 768,
    type: 'number',
    label: 'Clearing Background Height',
    group: 'ASSETS',
  },

  // player_watchman.png: 601x486 -> aspect 1.2366
  assetWatchmanAspectRatio: {
    value: 601 / 486,
    type: 'number',
    label: 'Watchman Aspect Ratio',
    group: 'ASSETS',
  },
  assetWatchmanWidth: {
    value: 94,
    type: 'number',
    label: 'Watchman Draw Width',
    group: 'ASSETS',
  },
  assetWatchmanHeight: {
    value: Math.round(94 / (601 / 486)),
    type: 'number',
    label: 'Watchman Draw Height',
    group: 'ASSETS',
  },

  // regular_elephant.png: 882x418 -> aspect 2.1100
  assetElephantAspectRatio: {
    value: 882 / 418,
    type: 'number',
    label: 'Regular Elephant Aspect Ratio',
    group: 'ASSETS',
  },
  assetElephantWidth: {
    value: 132,
    type: 'number',
    label: 'Regular Elephant Draw Width',
    group: 'ASSETS',
  },
  assetElephantHeight: {
    value: Math.round(132 / (882 / 418)),
    type: 'number',
    label: 'Regular Elephant Draw Height',
    group: 'ASSETS',
  },

  // rogue_tusker.png: 875x492 -> aspect 1.7785
  assetTuskerAspectRatio: {
    value: 875 / 492,
    type: 'number',
    label: 'Rogue Tusker Aspect Ratio',
    group: 'ASSETS',
  },
  assetTuskerWidth: {
    value: 164,
    type: 'number',
    label: 'Rogue Tusker Draw Width',
    group: 'ASSETS',
  },
  assetTuskerHeight: {
    value: Math.round(164 / (875 / 492)),
    type: 'number',
    label: 'Rogue Tusker Draw Height',
    group: 'ASSETS',
  },

  // pela_watch_hut.png: 716x501 -> aspect 1.4291
  assetPelaAspectRatio: {
    value: 716 / 501,
    type: 'number',
    label: 'Pela Watch-Hut Aspect Ratio',
    group: 'ASSETS',
  },
  assetPelaWidth: {
    value: 158,
    type: 'number',
    label: 'Pela Watch-Hut Draw Width',
    group: 'ASSETS',
  },
  assetPelaHeight: {
    value: Math.round(158 / (716 / 501)),
    type: 'number',
    label: 'Pela Watch-Hut Draw Height',
    group: 'ASSETS',
  },

  // campfire_oil_pot.png: 753x522 -> aspect 1.4425
  assetCampfireAspectRatio: {
    value: 753 / 522,
    type: 'number',
    label: 'Campfire & Oil Pot Aspect Ratio',
    group: 'ASSETS',
  },
  assetCampfireWidth: {
    value: 118,
    type: 'number',
    label: 'Campfire & Oil Pot Draw Width',
    group: 'ASSETS',
  },
  assetCampfireHeight: {
    value: Math.round(118 / (753 / 522)),
    type: 'number',
    label: 'Campfire & Oil Pot Draw Height',
    group: 'ASSETS',
  },

  // crop_patch_paddy_banana.png: 750x658 -> aspect 1.1398
  assetCropAspectRatio: {
    value: 750 / 658,
    type: 'number',
    label: 'Crop Patch Aspect Ratio',
    group: 'ASSETS',
  },
  assetCropWidth: {
    value: 168,
    type: 'number',
    label: 'Crop Patch Draw Width',
    group: 'ASSETS',
  },
  assetCropHeight: {
    value: Math.round(168 / (750 / 658)),
    type: 'number',
    label: 'Crop Patch Draw Height',
    group: 'ASSETS',
  },

  // ali_wedi_firecracker.png: 538x656 -> aspect 0.8201
  assetFirecrackerAspectRatio: {
    value: 538 / 656,
    type: 'number',
    label: 'Ali Wedi Firecracker Aspect Ratio',
    group: 'ASSETS',
  },
  assetFirecrackerWidth: {
    value: 34,
    type: 'number',
    label: 'Ali Wedi Draw Width',
    group: 'ASSETS',
  },
  assetFirecrackerHeight: {
    value: Math.round(34 / (538 / 656)),
    type: 'number',
    label: 'Ali Wedi Draw Height',
    group: 'ASSETS',
  },

  // sound_pen_drive.png: 724x333 -> aspect 2.1742
  assetPenDriveAspectRatio: {
    value: 724 / 333,
    type: 'number',
    label: 'Sound Pen Drive Aspect Ratio',
    group: 'ASSETS',
  },
  assetPenDriveWidth: {
    value: 50,
    type: 'number',
    label: 'Sound Pen Drive Draw Width',
    group: 'ASSETS',
  },
  assetPenDriveHeight: {
    value: Math.round(50 / (724 / 333)),
    type: 'number',
    label: 'Sound Pen Drive Draw Height',
    group: 'ASSETS',
  },

  // rgb_party_speaker.png: 400x812 -> aspect 0.4926
  assetRgbSpeakerAspectRatio: {
    value: 400 / 812,
    type: 'number',
    label: 'RGB Party Speaker Aspect Ratio',
    group: 'ASSETS',
  },
  assetRgbSpeakerDockWidth: {
    value: 28,
    type: 'number',
    label: 'RGB Party Speaker Dock Width',
    group: 'ASSETS',
  },
  assetRgbSpeakerDockHeight: {
    value: Math.round(28 / (400 / 812)),
    type: 'number',
    label: 'RGB Party Speaker Dock Height',
    group: 'ASSETS',
  },
  assetRgbSpeakerCarryWidth: {
    value: 32,
    type: 'number',
    label: 'RGB Party Speaker Carry Width',
    group: 'ASSETS',
  },
  assetRgbSpeakerCarryHeight: {
    value: Math.round(32 / (400 / 812)),
    type: 'number',
    label: 'RGB Party Speaker Carry Height',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

/**
 * Type helper for reading values in game code.
 */
export type ConfigKey = keyof typeof CONFIG;

/**
 * Gets a configuration value by key.
 * @param key The configuration key.
 * @return The configuration value.
 */
export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

/**
 * Optional presets.
 */
export const PRESETS = {};

// ============================================================================
// ARENA LAYOUT & WAVE DEFINITIONS
// ============================================================================

export interface WaveDefinition {
  wave: number;
  title: string;
  regularCount: number;
  tuskerCount: number;
  spawnIntervalSec: number;
  maxSimultaneous: number;
  darknessAlpha: number;
  bonusPickupsAfter: number;
}

export const WAVE_DEFINITIONS: WaveDefinition[] = [
  {
    wave: 1,
    title: 'Dusk Watch',
    regularCount: 5,
    tuskerCount: 0,
    spawnIntervalSec: 3.4,
    maxSimultaneous: 3,
    darknessAlpha: 0.86,
    bonusPickupsAfter: 1,
  },
  {
    wave: 2,
    title: 'Deep Midnight',
    regularCount: 6,
    tuskerCount: 0,
    spawnIntervalSec: 3.05,
    maxSimultaneous: 4,
    darknessAlpha: 0.89,
    bonusPickupsAfter: 1,
  },
  {
    wave: 3,
    title: 'Restless Herd',
    regularCount: 6,
    tuskerCount: 1,
    spawnIntervalSec: 2.75,
    maxSimultaneous: 4,
    darknessAlpha: 0.9,
    bonusPickupsAfter: 2,
  },
  {
    wave: 4,
    title: 'Witching Hour',
    regularCount: 7,
    tuskerCount: 2,
    spawnIntervalSec: 2.5,
    maxSimultaneous: 5,
    darknessAlpha: 0.88,
    bonusPickupsAfter: 2,
  },
  {
    wave: 5,
    title: 'Before Dawn',
    regularCount: 8,
    tuskerCount: 3,
    spawnIntervalSec: 2.25,
    maxSimultaneous: 6,
    darknessAlpha: 0.76,
    bonusPickupsAfter: 0,
  },
];

export type LevelId = 'village_chena' | 'lakeside_paddy' | 'jungle_grove';

export interface SpawnZone {
  weight: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface ArenaLayoutConfig {
  playBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
  playerSpawn: {x: number; y: number};
  pelaHut: {x: number; y: number; collisionRadius: number};
  campfire: {
    x: number;
    y: number;
    lightOffsetX: number;
    lightOffsetY: number;
  };
  cropPatches: ReadonlyArray<{id: string; x: number; y: number}>;
  cropDrawWidth?: number;
  cropDrawHeight?: number;
  pickupSpots: ReadonlyArray<{x: number; y: number}>;
  specialPickupSpots: ReadonlyArray<{x: number; y: number}>;
  partySpeakerDock: {x: number; y: number};
  restedTorchSpot: {x: number; y: number};
  homeCenter: {cx: number; cy: number};
}

export interface LevelConfig {
  level: number;
  id: LevelId;
  name: string;
  shortName: string;
  subtitle: string;
  difficulty: string;
  description: string;
  bgAssetKey: string;
  bgAssetPath: string;
  accentColor: string;
  badgeClass: string;
  fuelDrainMultiplier: number;
  elephantSpeedMultiplier: number;
  darknessBonus: number;
  fireflyCount: number;
  mantraIntervalMultiplier: number;
  usbIntervalMultiplier: number;
  hasLakeWater: boolean;
  exitMode: 'top_left_right' | 'lakeside_dry' | 'all_four';
  spawnZones: ReadonlyArray<SpawnZone>;
  waves: ReadonlyArray<WaveDefinition>;
  layout: ArenaLayoutConfig;
}

/**
 * Computes the curving rocky/reed embankment Y boundary on Lakeside Paddy
 * (1376x768) so players, crops, and elephant spawns stay out of deep tank water.
 */
export function getLakesideShoreY(x: number): number {
  if (x <= 240) {
    return 384 - (x / 240) * 28;
  }
  if (x <= 520) {
    const t = (x - 240) / 280;
    return 356 - t * 102;
  }
  if (x <= 880) {
    const t = (x - 520) / 360;
    return 254 - t * 14;
  }
  if (x <= 1060) {
    const t = (x - 880) / 180;
    return 240 - t * 145;
  }
  return 0;
}

export const LEVEL_CONFIGS: ReadonlyArray<LevelConfig> = [
  {
    level: 1,
    id: 'village_chena',
    name: 'ගමේ හේන',
    shortName: 'හේන',
    subtitle: 'සාමාන්‍ය හේන් බිම',
    difficulty: 'සාමාන්‍ය',
    description:
      'උතුරු හා දෙපස කැලෑ මායිම්වලින් එන වල් අලින්ගෙන් හේනේ වගා කොටස් 4 ආරක්ෂා කරන්න.',
    bgAssetKey: 'bg_chena',
    bgAssetPath: 'assets/backgrounds/chena_clearing.webp',
    accentColor: '#ff9f1c',
    badgeClass: 'text-amber-300 border-amber-400/50 bg-amber-500/15',
    fuelDrainMultiplier: 1.0,
    elephantSpeedMultiplier: 1.0,
    darknessBonus: 0,
    fireflyCount: 18,
    mantraIntervalMultiplier: 1.0,
    usbIntervalMultiplier: 1.0,
    hasLakeWater: false,
    exitMode: 'top_left_right',
    spawnZones: [
      {weight: 0.48, minX: 130, maxX: 1246, minY: 55, maxY: 55},
      {weight: 0.26, minX: 45, maxX: 45, minY: 110, maxY: 420},
      {weight: 0.26, minX: 1331, maxX: 1331, minY: 110, maxY: 550},
    ],
    waves: WAVE_DEFINITIONS,
    layout: {
      playBounds: {minX: 90, maxX: 1286, minY: 112, maxY: 716},
      playerSpawn: {x: 515, y: 480},
      pelaHut: {x: 245, y: 585, collisionRadius: 64},
      campfire: {x: 382, y: 632, lightOffsetX: -18, lightOffsetY: 0},
      cropPatches: [
        {id: 'chena-nw', x: 654, y: 396},
        {id: 'chena-ne', x: 846, y: 396},
        {id: 'chena-sw', x: 654, y: 564},
        {id: 'chena-se', x: 846, y: 564},
      ],
      pickupSpots: [
        {x: 335, y: 515},
        {x: 445, y: 560},
        {x: 410, y: 465},
      ],
      specialPickupSpots: [
        {x: 520, y: 260},
        {x: 840, y: 245},
        {x: 370, y: 345},
        {x: 1030, y: 350},
        {x: 750, y: 480},
        {x: 1030, y: 560},
      ],
      partySpeakerDock: {x: 332, y: 534},
      restedTorchSpot: {x: 350, y: 606},
      homeCenter: {cx: 750, cy: 480},
    },
  },
  {
    level: 2,
    id: 'lakeside_paddy',
    name: 'වැව් ඉවුරේ කුඹුර',
    shortName: 'වැව් ඉවුර',
    subtitle: 'පුළුල් නියර මුරය',
    difficulty: 'අභියෝගාත්මක',
    description:
      'වැව් ඉවුර අසල වගා කොටස් 4 රකින්න. වැව් සුළඟට පන්දම් තෙල් ඉක්මනින් අවසන් වන අතර 2වන රැල්ලේ සිට තනියන් පැමිණේ.',
    bgAssetKey: 'bg_lakeside',
    bgAssetPath: 'assets/backgrounds/lakeside_paddy.webp',
    accentColor: '#38bdf8',
    badgeClass: 'text-sky-300 border-sky-400/50 bg-sky-500/15',
    fuelDrainMultiplier: 1.35,
    elephantSpeedMultiplier: 1.22,
    darknessBonus: 0.03,
    fireflyCount: 22,
    mantraIntervalMultiplier: 0.88,
    usbIntervalMultiplier: 0.9,
    hasLakeWater: true,
    exitMode: 'lakeside_dry',
    spawnZones: [
      // Dry East palm border
      {weight: 0.34, minX: 1331, maxX: 1331, minY: 165, maxY: 615},
      // South-East dry bund
      {weight: 0.24, minX: 880, maxX: 1240, minY: 732, maxY: 732},
      // Top-Right dry shore gap
      {weight: 0.2, minX: 1090, maxX: 1245, minY: 58, maxY: 58},
      // Left reed embankment (south of lake water)
      {weight: 0.22, minX: 45, maxX: 45, minY: 420, maxY: 635},
    ],
    waves: [
      {
        wave: 1,
        title: 'Tank Mist',
        regularCount: 7,
        tuskerCount: 1,
        spawnIntervalSec: 2.65,
        maxSimultaneous: 4,
        darknessAlpha: 0.88,
        bonusPickupsAfter: 1,
      },
      {
        wave: 2,
        title: 'Bund Raiders',
        regularCount: 8,
        tuskerCount: 2,
        spawnIntervalSec: 2.4,
        maxSimultaneous: 5,
        darknessAlpha: 0.91,
        bonusPickupsAfter: 2,
      },
      {
        wave: 3,
        title: 'East Flank Herd',
        regularCount: 9,
        tuskerCount: 3,
        spawnIntervalSec: 2.15,
        maxSimultaneous: 6,
        darknessAlpha: 0.92,
        bonusPickupsAfter: 2,
      },
      {
        wave: 4,
        title: 'Moonlit Tide',
        regularCount: 10,
        tuskerCount: 4,
        spawnIntervalSec: 1.95,
        maxSimultaneous: 6,
        darknessAlpha: 0.9,
        bonusPickupsAfter: 2,
      },
      {
        wave: 5,
        title: 'Lakeside Dawn',
        regularCount: 11,
        tuskerCount: 5,
        spawnIntervalSec: 1.75,
        maxSimultaneous: 7,
        darknessAlpha: 0.79,
        bonusPickupsAfter: 0,
      },
    ],
    layout: {
      playBounds: {minX: 85, maxX: 1288, minY: 112, maxY: 716},
      playerSpawn: {x: 720, y: 420},
      pelaHut: {x: 965, y: 602, collisionRadius: 62},
      campfire: {x: 832, y: 636, lightOffsetX: -18, lightOffsetY: 0},
      cropPatches: [
        {id: 'lakeside-west', x: 146, y: 518},
        {id: 'lakeside-north', x: 763, y: 344},
        {id: 'lakeside-south', x: 480, y: 644},
        {id: 'lakeside-east', x: 1178, y: 398},
      ],
      cropDrawWidth: 182,
      cropDrawHeight: 142,
      pickupSpots: [
        {x: 780, y: 545},
        {x: 890, y: 620},
        {x: 760, y: 610},
      ],
      specialPickupSpots: [
        {x: 440, y: 415},
        {x: 760, y: 295},
        {x: 965, y: 270},
        {x: 1110, y: 550},
        {x: 380, y: 585},
        {x: 660, y: 470},
      ],
      partySpeakerDock: {x: 896, y: 544},
      restedTorchSpot: {x: 865, y: 612},
      homeCenter: {cx: 700, cy: 500},
    },
  },
  {
    level: 3,
    id: 'jungle_grove',
    name: 'මහ කැලෑ හේන',
    shortName: 'මහ කැලෑව',
    subtitle: 'සිව් දෙසින් ආක්‍රමණ',
    difficulty: 'ඉතා දැඩි',
    description:
      'සිව් දෙසින්ම කැලෑ මංපෙත් ඔස්සේ එන දැවැන්ත අලි රංචු — අලි වෙඩි, මන්තර, RGB ස්පීකර් සහ වලහා නිවැරදිව භාවිතා කළොත් පමණක් ජයගත හැක!',
    bgAssetKey: 'bg_jungle',
    bgAssetPath: 'assets/backgrounds/jungle_grove.webp',
    accentColor: '#34d399',
    badgeClass: 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15',
    fuelDrainMultiplier: 1.48,
    elephantSpeedMultiplier: 1.38,
    darknessBonus: 0.06,
    fireflyCount: 34,
    mantraIntervalMultiplier: 0.72,
    usbIntervalMultiplier: 0.74,
    hasLakeWater: false,
    exitMode: 'all_four',
    spawnZones: [
      // Top jungle trail
      {weight: 0.21, minX: 642, maxX: 734, minY: 52, maxY: 52},
      // Bottom jungle trail
      {weight: 0.21, minX: 642, maxX: 734, minY: 726, maxY: 726},
      // Left jungle trail
      {weight: 0.21, minX: 45, maxX: 45, minY: 342, maxY: 426},
      // Right jungle trail
      {weight: 0.21, minX: 1331, maxX: 1331, minY: 342, maxY: 426},
      // North-West & South-East diagonal ambush paths
      {weight: 0.08, minX: 180, maxX: 340, minY: 52, maxY: 52},
      {weight: 0.08, minX: 1030, maxX: 1190, minY: 726, maxY: 726},
    ],
    waves: [
      {
        wave: 1,
        title: 'Canopy Ambush',
        regularCount: 8,
        tuskerCount: 2,
        spawnIntervalSec: 2.3,
        maxSimultaneous: 5,
        darknessAlpha: 0.91,
        bonusPickupsAfter: 2,
      },
      {
        wave: 2,
        title: 'Four Trails',
        regularCount: 9,
        tuskerCount: 3,
        spawnIntervalSec: 2.05,
        maxSimultaneous: 6,
        darknessAlpha: 0.93,
        bonusPickupsAfter: 2,
      },
      {
        wave: 3,
        title: 'Tusker Pack',
        regularCount: 10,
        tuskerCount: 4,
        spawnIntervalSec: 1.85,
        maxSimultaneous: 7,
        darknessAlpha: 0.94,
        bonusPickupsAfter: 2,
      },
      {
        wave: 4,
        title: 'Shadow Stampede',
        regularCount: 12,
        tuskerCount: 5,
        spawnIntervalSec: 1.65,
        maxSimultaneous: 8,
        darknessAlpha: 0.92,
        bonusPickupsAfter: 2,
      },
      {
        wave: 5,
        title: 'First Light',
        regularCount: 14,
        tuskerCount: 6,
        spawnIntervalSec: 1.45,
        maxSimultaneous: 9,
        darknessAlpha: 0.82,
        bonusPickupsAfter: 0,
      },
    ],
    layout: {
      playBounds: {minX: 86, maxX: 1290, minY: 108, maxY: 712},
      playerSpawn: {x: 410, y: 540},
      pelaHut: {x: 175, y: 618, collisionRadius: 56},
      campfire: {x: 298, y: 648, lightOffsetX: -18, lightOffsetY: 0},
      cropPatches: [
        // 4 x 3 Grand 12-Plot Chena Farm
        {id: 'grove-r1c1', x: 520, y: 240},
        {id: 'grove-r1c2', x: 674, y: 240},
        {id: 'grove-r1c3', x: 828, y: 240},
        {id: 'grove-r1c4', x: 982, y: 240},
        {id: 'grove-r2c1', x: 520, y: 376},
        {id: 'grove-r2c2', x: 674, y: 376},
        {id: 'grove-r2c3', x: 828, y: 376},
        {id: 'grove-r2c4', x: 982, y: 376},
        {id: 'grove-r3c1', x: 520, y: 512},
        {id: 'grove-r3c2', x: 674, y: 512},
        {id: 'grove-r3c3', x: 828, y: 512},
        {id: 'grove-r3c4', x: 982, y: 512},
      ],
      cropDrawWidth: 136,
      cropDrawHeight: 118,
      pickupSpots: [
        {x: 350, y: 585},
        {x: 265, y: 530},
        {x: 375, y: 655},
      ],
      specialPickupSpots: [
        {x: 751, y: 148},
        {x: 751, y: 622},
        {x: 395, y: 376},
        {x: 1110, y: 376},
        {x: 420, y: 215},
        {x: 1105, y: 550},
      ],
      partySpeakerDock: {x: 256, y: 562},
      restedTorchSpot: {x: 270, y: 626},
      homeCenter: {cx: 751, cy: 376},
    },
  },
];

export const TOTAL_LEVELS = LEVEL_CONFIGS.length;

export function getLevelConfig(level: number): LevelConfig {
  const idx = Math.max(0, Math.min(LEVEL_CONFIGS.length - 1, Math.floor(level) - 1));
  return LEVEL_CONFIGS[idx];
}

export const ARENA_LAYOUT = LEVEL_CONFIGS[0].layout;
