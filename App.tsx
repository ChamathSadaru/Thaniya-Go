// tslint:disable
/* eslint-disable */
import {
  HelpCircle,
  Home,
  Lock,
  Menu,
  Play,
  RotateCw,
  Share2,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  getConfig,
  getLakesideShoreY,
  getLevelConfig,
  LEVEL_CONFIGS,
  LevelConfig,
  THEME,
  TOTAL_LEVELS,
} from './constants';
import {
  approach,
  createTouchState,
  FloatingStick,
  shapeStick,
  TapButton,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  clamp,
  createFixedStepper,
  drawAsset,
  drawBackground,
  gameAudio,
  GameState,
  MenuOverlay,
  prepareCanvas,
  useAssets,
  useInput,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

// Nature-inspired atmospheric background music for the night watch.
const BACKGROUND_MUSIC_URL =
  'https://storage.googleapis.com/assets-gen-playground/musiclibrary/verdant_bloom.mp3';

// Core assets required immediately for Start Screen & Level 1
const ASSETS_MANIFEST: Record<string, string> = {
  bg_chena: 'assets/backgrounds/chena_clearing.webp',
  watchman: 'assets/characters/watchman_default.webp',
  watchmanJbl: 'assets/characters/watchman_jbl.webp',
  watchmanMantra: 'assets/characters/watchman_mantra.webp',
  elephant: 'assets/enemies/elephant_regular.webp',
  tusker: 'assets/enemies/elephant_tusker.webp',
  pela: 'assets/props/pela_hut.webp',
  campfire: 'assets/props/campfire_pot.webp',
  crop: 'assets/props/crop_patch.webp',
  firecracker: 'assets/props/firecracker.webp',
  penDrive: 'assets/props/usb_drive.webp',
  rgbSpeaker: 'assets/props/jbl_speaker.webp',
  // Preload & cache all UI WebP frames and HUD blocks so zero pop-in occurs
  uiStartFrame: 'assets/ui/start_screen_frame.webp',
  uiGameOverFrame: 'assets/ui/game_over_frame.webp',
  uiRotateFrame: 'assets/ui/rotate_popup_frame.webp',
  uiHudCrop: 'assets/ui/hud_crop_bar.webp',
  uiHudTorch: 'assets/ui/hud_torch_bar.webp',
  uiHudWedi: 'assets/ui/hud_wedi_badge.webp',
  uiHudMantra: 'assets/ui/hud_mantra_badge.webp',
  uiHudWave: 'assets/ui/hud_wave_banner.webp',
  uiHudMenu: 'assets/ui/hud_menu_btn.webp',
  uiMenuBoard: 'assets/ui/menu_board_frame.webp',
  uiBtnWedi: 'assets/ui/btn_wedi.webp',
  uiBtnMantra: 'assets/ui/btn_mantra.webp',
  uiBtnWave: 'assets/ui/btn_wave.webp',
  uiJoystickBase: 'assets/ui/joystick_base.webp',
  uiJoystickKnob: 'assets/ui/joystick_knob.webp',
};

// Level 2 & 3 assets silently preloaded in background right after Level 1 is ready
const LAZY_ASSETS_MANIFEST: Record<string, string> = {
  bg_lakeside: 'assets/backgrounds/lakeside_paddy.webp',
  bg_jungle: 'assets/backgrounds/jungle_grove.webp',
  watchmanSatake: 'assets/characters/watchman_satake.webp',
  watchmanBear: 'assets/characters/watchman_bear.webp',
  elephantMud: 'assets/enemies/elephant_mud.webp',
  elephantArmored: 'assets/enemies/elephant_armored.webp',
  bear: 'assets/props/bear.webp',
  uiBtnBear: 'assets/ui/btn_bear.webp',
};

const SFX_PRELOAD_URLS: ReadonlyArray<string> = [
  'assets/sfx/mantharaya.mp3',
  'assets/sfx/usb_sound.mp3',
];

const LAZY_SFX_PRELOAD_URLS: ReadonlyArray<string> = [
  'assets/sfx/game_over.mp3',
  'assets/sfx/bear.mp3',
];

const RGB_CYCLE_PALETTE: ReadonlyArray<[number, number, number]> = [
  [0, 245, 212],   // Neon Cyan
  [236, 72, 153],  // Vivid Magenta
  [244, 63, 94],   // Electric Crimson
  [163, 230, 53],  // Neon Lime
  [250, 204, 21],  // Party Gold
];

function sampleRgbCycle(time: number, phaseOffset = 0, alpha = 1): string {
  const speed = 1.65;
  const n = RGB_CYCLE_PALETTE.length;
  const pos = (((time * speed + phaseOffset) % n) + n) % n;
  const i0 = Math.floor(pos);
  const i1 = (i0 + 1) % n;
  const frac = pos - i0;
  const c0 = RGB_CYCLE_PALETTE[i0];
  const c1 = RGB_CYCLE_PALETTE[i1];
  const r = Math.round(c0[0] + (c1[0] - c0[0]) * frac);
  const g = Math.round(c0[1] + (c1[1] - c0[1]) * frac);
  const b = Math.round(c0[2] + (c1[2] - c0[2]) * frac);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

/**
 * Draws the Pandama torch resting upright at the house campfire spot
 * while the watchman is carrying the RGB Party Speaker.
 */
function drawRestedPandamaTorch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
) {
  ctx.save();
  ctx.translate(x, y);

  // Small earth mound & ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(2, 5, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#451a03';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 2, 10, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Upright wooden torch staff slightly tilted
  ctx.rotate(-0.14);
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, -3.5, -36, 7, 38, 2.5);
  ctx.fill();
  ctx.stroke();

  // Oil-soaked cloth wrap near top
  ctx.fillStyle = '#b45309';
  drawRoundedRectPath(ctx, -6.5, -42, 13, 12, 3);
  ctx.fill();
  ctx.stroke();

  // Live flickering flame at the top of the rested pandama
  const flicker = Math.sin(time * 18) * 2 + Math.cos(time * 27) * 1.4;
  const outerR = Math.max(4, 15 + flicker);
  const grad = ctx.createRadialGradient(0, -48, 1, 0, -48, outerR);
  grad.addColorStop(0, 'rgba(255, 252, 215, 0.98)');
  grad.addColorStop(0.45, 'rgba(255, 165, 35, 0.9)');
  grad.addColorStop(1, 'rgba(255, 70, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -48, outerR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.ellipse(0, -48, 4.2, Math.max(3, 8.5 + flicker * 0.5), 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Inline SVG cartoon icon for the Ali Mantharaya rolled palm-leaf scroll.
 * Used in HUD skill slot, touch Mantra button, and Start Screen control guide.
 */
function TuskIcon({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 36 28"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true">
      {/* Left curved ivory tusk */}
      <path
        d="M14 5 C7 7, 4 15, 7 23 C8 25, 11 25, 12 22 C11 16, 12 11, 16 8 Z"
        fill="#fef9c3"
        stroke="#451a03"
        strokeWidth="1.8"
      />
      {/* Right curved ivory tusk */}
      <path
        d="M22 5 C29 7, 32 15, 29 23 C28 25, 25 25, 24 22 C25 16, 24 11, 20 8 Z"
        fill="#fef08a"
        stroke="#451a03"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function drawSatakePickupCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  phase: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(phase * 0.9) * 0.12);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 20, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic U-shaped draped Kurahan Satakaya (deep maroon shawl with golden stripes & tassels)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dark outline
  ctx.strokeStyle = '#2a0606';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-13, 12);
  ctx.bezierCurveTo(-15, -10, -8, -15, 0, -15);
  ctx.bezierCurveTo(8, -15, 15, -10, 13, 12);
  ctx.stroke();

  // Deep kurahan maroon body
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 9.5;
  ctx.beginPath();
  ctx.moveTo(-13, 12);
  ctx.bezierCurveTo(-15, -10, -8, -15, 0, -15);
  ctx.bezierCurveTo(8, -15, 15, -10, 13, 12);
  ctx.stroke();

  // Crimson highlight inner fold
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-12.5, 10);
  ctx.bezierCurveTo(-14, -9, -7, -13.5, 0, -13.5);
  ctx.bezierCurveTo(7, -13.5, 14, -9, 12.5, 10);
  ctx.stroke();

  // Golden woven end stripes & fringe tassels
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-16.5, 7);
  ctx.lineTo(-9.5, 7);
  ctx.moveTo(9.5, 7);
  ctx.lineTo(16.5, 7);
  ctx.stroke();

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-13 + i * 1.8, 12);
    ctx.lineTo(-13 + i * 2.1, 16.5);
    ctx.moveTo(13 + i * 1.8, 12);
    ctx.lineTo(13 + i * 2.1, 16.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWatchmanSatake(
  ctx: CanvasRenderingContext2D,
  time: number,
  walkPhase: number,
  moveBlend: number,
) {
  ctx.save();
  // Positioned right around the watchman's neck & shoulders (in watchman local sprite space)
  const flutter1 = Math.sin(time * 9.5 + walkPhase) * (3.5 + moveBlend * 5.5);
  const flutter2 = Math.cos(time * 8.2 + walkPhase * 1.1) * (3.0 + moveBlend * 4.8);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Flowing trailing ends behind the neck/shoulders
  ctx.strokeStyle = '#2a0606';
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(-4, -9);
  ctx.quadraticCurveTo(-18, -11 + flutter1 * 0.5, -28 - moveBlend * 5, -6 + flutter1);
  ctx.moveTo(-4, 7);
  ctx.quadraticCurveTo(-17, 10 + flutter2 * 0.5, -26 - moveBlend * 4, 8 + flutter2);
  ctx.stroke();

  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-4, -9);
  ctx.quadraticCurveTo(-18, -11 + flutter1 * 0.5, -28 - moveBlend * 5, -6 + flutter1);
  ctx.moveTo(-4, 7);
  ctx.quadraticCurveTo(-17, 10 + flutter2 * 0.5, -26 - moveBlend * 4, 8 + flutter2);
  ctx.stroke();

  // Golden stripe near the fluttering tips
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-24 - moveBlend * 4, -9 + flutter1 * 0.85);
  ctx.lineTo(-22 - moveBlend * 4, -3 + flutter1 * 0.85);
  ctx.moveTo(-22 - moveBlend * 3, 5 + flutter2 * 0.85);
  ctx.lineTo(-20 - moveBlend * 3, 11 + flutter2 * 0.85);
  ctx.stroke();

  // Collar loop draped cleanly around the watchman's neck
  ctx.strokeStyle = '#2a0606';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, -1, 12.5, -Math.PI * 0.72, Math.PI * 0.72);
  ctx.stroke();

  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, -1, 12.5, -Math.PI * 0.72, Math.PI * 0.72);
  ctx.stroke();

  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -1, 12.5, -Math.PI * 0.65, Math.PI * 0.65);
  ctx.stroke();

  ctx.restore();
}

function MantraScrollIcon({className = 'w-5 h-3.5'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 48 28"
      className={className}
      fill="none"
      aria-hidden="true">
      {/* Subtle mystic cyan glow behind scroll */}
      <ellipse cx="24" cy="14" rx="22" ry="11" fill="#2dd4bf" fillOpacity="0.22" />
      {/* Rolled palm-leaf body */}
      <path
        d="M8 7 C14 5, 34 5, 40 7 C43 8.5, 44 19.5, 40 21 C34 23, 14 23, 8 21 C5 19.5, 5 8.5, 8 7 Z"
        fill="#d9b36c"
        stroke="#1c1917"
        strokeWidth="2.2"
      />
      {/* Olive-gold leaf rib shading */}
      <path
        d="M11 10 C18 8.8, 30 8.8, 37 10"
        stroke="#84a94c"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M11 18 C18 19.2, 30 19.2, 37 18"
        stroke="#9a7b3c"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Spiral rolled ends */}
      <ellipse cx="8.5" cy="14" rx="3.2" ry="6.2" fill="#b48a44" stroke="#1c1917" strokeWidth="1.8" />
      <path d="M8.5 11.5 C9.8 11.5, 10.2 16, 8.2 16.2" stroke="#451a03" strokeWidth="1.3" strokeLinecap="round" />
      <ellipse cx="39.5" cy="14" rx="2.8" ry="5.8" fill="#ebd094" stroke="#1c1917" strokeWidth="1.8" />
      {/* Crimson & gold binding twine in the middle */}
      <rect x="20.5" y="5.5" width="7" height="17" rx="2.2" fill="#dc2626" stroke="#1c1917" strokeWidth="1.6" />
      <line x1="24" y1="5.8" x2="24" y2="22.2" stroke="#fbbf24" strokeWidth="1.7" />
      {/* Dangling twine knot ends */}
      <path d="M23 22.2 L20 26.5 M25.5 22.2 L28.5 26" stroke="#dc2626" strokeWidth="1.8" strokeLinecap="round" />
      {/* Cyan mystic sheen highlight */}
      <path d="M13 8.5 C16 7.8, 19 7.8, 20 8.2" stroke="#67e8f9" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Canvas 2D cartoon renderer for the Ali Mantharaya rolled palm-leaf scroll pickup.
 */
function drawMantraScrollCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bobPhase: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18 + Math.sin(bobPhase * 0.7) * 0.08);

  // Mystic teal/gold sheen halo
  const sheen = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
  sheen.addColorStop(0, 'rgba(45, 212, 191, 0.42)');
  sheen.addColorStop(0.6, 'rgba(251, 191, 36, 0.18)');
  sheen.addColorStop(1, 'rgba(45, 212, 191, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  // Rolled leaf cylinder
  ctx.fillStyle = '#d9b36c';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-18, -7);
  ctx.quadraticCurveTo(0, -10, 18, -7);
  ctx.quadraticCurveTo(22, 0, 18, 7);
  ctx.quadraticCurveTo(0, 10, -18, 7);
  ctx.quadraticCurveTo(-22, 0, -18, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Olive-gold leaf ribs
  ctx.strokeStyle = '#84a94c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-13, -4);
  ctx.quadraticCurveTo(0, -5.5, 13, -4);
  ctx.stroke();

  ctx.strokeStyle = '#9a7b3c';
  ctx.beginPath();
  ctx.moveTo(-13, 4);
  ctx.quadraticCurveTo(0, 5.5, 13, 4);
  ctx.stroke();

  // Left & right rolled spiral ends
  ctx.fillStyle = '#b48a44';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-18, 0, 3.6, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ebd094';
  ctx.beginPath();
  ctx.ellipse(18, 0, 3.1, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crimson & gold center twine wrap
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 1.6;
  drawRoundedRectPath(ctx, -3.5, -8.5, 7, 17, 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, 8);
  ctx.stroke();

  // Dangling knot ends
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-1, 8);
  ctx.lineTo(-4.5, 13);
  ctx.moveTo(1.5, 8);
  ctx.lineTo(5, 12.5);
  ctx.stroke();

  // Cyan mystic highlight
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-13, -5.8);
  ctx.lineTo(-5, -6.5);
  ctx.stroke();

  ctx.restore();
}

const STORAGE_BEST_SCORE_KEY = 'pandama_night_watch_best_score_v1';
const STORAGE_NIGHTS_KEY = 'pandama_night_watch_nights_v1';
const STORAGE_LEVEL_BEST_KEY = 'pandama_night_watch_level_best_v1';
const STORAGE_CLEARED_LEVELS_KEY = 'pandama_night_watch_cleared_levels_v1';
const STORAGE_SENSITIVITY_KEY = 'pandama_control_sensitivity_v1';

type SensitivityLevel = 'low' | 'medium' | 'high';

const SENSITIVITY_PRESETS: Record<
  SensitivityLevel,
  {
    label: string;
    speedMult: number;
    accelMult: number;
    steerMult: number;
    aimMult: number;
    stickRadiusMult: number;
  }
> = {
  low: {
    label: 'අඩු',
    speedMult: 0.82,
    accelMult: 0.78,
    steerMult: 0.78,
    aimMult: 0.72,
    stickRadiusMult: 1.24,
  },
  medium: {
    label: 'සාමාන්‍ය',
    speedMult: 1.0,
    accelMult: 1.0,
    steerMult: 1.0,
    aimMult: 1.0,
    stickRadiusMult: 1.0,
  },
  high: {
    label: 'වැඩි',
    speedMult: 1.15,
    accelMult: 1.18,
    steerMult: 1.2,
    aimMult: 1.22,
    stickRadiusMult: 0.85,
  },
};

function readStoredSensitivity(): SensitivityLevel {
  try {
    const raw = window.localStorage.getItem(STORAGE_SENSITIVITY_KEY);
    if (raw === 'low' || raw === 'medium' || raw === 'high') return raw;
    return 'medium';
  } catch {
    return 'medium';
  }
}

function writeStoredSensitivity(level: SensitivityLevel) {
  try {
    window.localStorage.setItem(STORAGE_SENSITIVITY_KEY, level);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function readLevelBestScores(): Record<number, number> {
  try {
    const raw = window.localStorage.getItem(STORAGE_LEVEL_BEST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<number, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const lvl = parseInt(k, 10);
      if (Number.isFinite(lvl) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[lvl] = Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeLevelBestScores(scores: Record<number, number>) {
  try {
    window.localStorage.setItem(STORAGE_LEVEL_BEST_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function readClearedLevels(): number[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_CLEARED_LEVELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  } catch {
    return [];
  }
}

function writeClearedLevels(levels: number[]) {
  try {
    window.localStorage.setItem(STORAGE_CLEARED_LEVELS_KEY, JSON.stringify(levels));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

// TEMPORARY TEST FLAG: set to false before final release to re-enable Level 1 -> 2 -> 3 lock progression
const TEMP_UNLOCK_ALL_LEVELS = true;

function isLevelUnlocked(level: number, cleared: ReadonlyArray<number>): boolean {
  if (TEMP_UNLOCK_ALL_LEVELS) return true;
  if (level <= 1) return true;
  return cleared.includes(level - 1);
}

function getHighestUnlockedLevel(
  cleared: ReadonlyArray<number>,
  maxLevels: number,
): number {
  let highest = 1;
  for (let lvl = 2; lvl <= maxLevels; lvl++) {
    if (isLevelUnlocked(lvl, cleared)) {
      highest = lvl;
    } else {
      break;
    }
  }
  return highest;
}

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

interface TorchTrailPoint {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  intensity: number;
}

interface WatchmanState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  smoothInputX: number;
  smoothInputY: number;
  aimAngle: number;
  renderAimAngle: number;
  facingRight: boolean;
  facingScale: number;
  moveBlend: number;
  idlePhase: number;
  leanX: number;
  leanY: number;
  waveTimer: number;
  waveCooldown: number;
  waveDir: number;
  waveAngle: number;
  throwTimer: number;
  throwAngle: number;
  walkPhase: number;
  stepParity: number;
  smoothRot: number;
  stopSquash: number;
  flameLagX: number;
  flameLagY: number;
  torchTrail: TorchTrailPoint[];
  chantTimer: number;
  chantDuration: number;
  chantAngle: number;
  fuel: number;
  isRefueling: boolean;
  refuelChimeCooldown: number;
  carryingSpeaker: boolean;
  speakerTimer: number;
  speakerDuration: number;
  bassPulseCooldown: number;
  bassPulseFlash: number;
  satakeTimer: number;
  satakeDuration: number;
  carryingBear: boolean;
}

interface MantraStream {
  fromX: number;
  fromY: number;
  targetId: number;
  fallbackX: number;
  fallbackY: number;
  life: number;
  maxLife: number;
}

interface ElephantEntity {
  id: number;
  kind: 'regular' | 'tusker';
  variant?: 'default' | 'mud' | 'armored';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  fear: number;
  fearMax: number;
  state: 'approaching' | 'trampling' | 'fleeing' | 'hypnotized';
  targetCropIndex: number;
  walkPhase: number;
  stompTimer: number;
  stunTimer: number;
  hitFlash: number;
  earFlare: number;
  trampleSoundCooldown: number;
  hypnoPhase: number;
  hypnoOnsetTimer: number;
  hypnoRampageTimer: number;
  hypnoChasedCount: number;
  hypnoMaxChases: number;
  hypnoExiting: boolean;
  hypnoCounted: boolean;
  startledTimer: number;
  fleeStyle: 'normal' | 'startled';
  tusksMissing: boolean;
  exitX: number;
  exitY: number;
}

interface FirecrackerProjectile {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  x: number;
  y: number;
  elapsed: number;
  fuseSec: number;
  spin: number;
  sparkAccum: number;
}

interface ArenaPickup {
  id: number;
  kind: 'wedi' | 'mantra' | 'usb' | 'satake' | 'bear';
  x: number;
  y: number;
  bobPhase: number;
  life: number;
}

interface PlacedBear {
  id: number;
  x: number;
  y: number;
  scaresLeft: number;
  roarTimer: number;
  roarDuration: number;
  roarCooldown: number;
  bobPhase: number;
  fleeing: boolean;
  fleeVx: number;
  fleeVy: number;
  facingLeft: boolean;
  dustAccum: number;
}

interface MusicNoteParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  symbol: string;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'ember' | 'smoke' | 'dust' | 'spark' | 'leaf';
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface LightFlash {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  radius: number;
}

interface CropPatchRuntime {
  id: string;
  x: number;
  y: number;
  shakeTimer: number;
  underAttack: boolean;
}

interface HudSnapshot {
  level: number;
  levelName: string;
  levelShortName: string;
  cropHealth: number;
  maxCropHealth: number;
  fuel: number;
  maxFuel: number;
  firecrackers: number;
  maxFirecrackers: number;
  firecrackerRegenProgress: number;
  mantraCharges: number;
  maxMantraCharges: number;
  mantraInRange: boolean;
  usbCount: number;
  maxUsbDrives: number;
  carryingSpeaker: boolean;
  speakerRemaining: number;
  speakerDuration: number;
  bassPulseReady: boolean;
  wearingSatake: boolean;
  satakeRemaining: number;
  satakeDuration: number;
  tusksCollected: number;
  carryingBear: boolean;
  placedBearsCount: number;
  wave: number;
  totalWaves: number;
  waveTitle: string;
  elephantsRemaining: number;
  elephantsChased: number;
  tuskersChased: number;
  bannerText: string;
  isCropAlert: boolean;
  isLowFuel: boolean;
  isRefueling: boolean;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

const THROW_ANIM_DURATION = 0.28;

function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function approachAngle(
  current: number,
  target: number,
  rate: number,
  dt: number,
): number {
  const diff = normalizeAngle(target - current);
  return normalizeAngle(current + diff * (1 - Math.exp(-rate * dt)));
}

/**
 * Multi-phase C1-continuous Pandama torch swing curve:
 *  - [0.00..0.18] anticipation pull-back
 *  - [0.18..0.58] quintic-eased whip swing
 *  - [0.58..1.00] cushioned follow-through recovery to rest
 */
function computeTorchSwingCurve(waveTimer: number, waveDur: number): number {
  if (waveTimer <= 0) return 0;
  const t = clamp(1 - waveTimer / Math.max(0.05, waveDur), 0, 1);
  if (t < 0.18) {
    const u = t / 0.18;
    return -0.26 * Math.sin(u * Math.PI * 0.5);
  }
  if (t < 0.58) {
    const u = (t - 0.18) / 0.4;
    const s = u * u * u * (u * (u * 6 - 15) + 10);
    return -0.26 + 1.18 * s;
  }
  const u = (t - 0.58) / 0.42;
  const s = 1 - u * u * (3 - 2 * u);
  return 0.92 * s;
}

/**
 * Smooth three-phase Ali Wedi throw lunge & follow-through curve.
 */
function computeThrowMotion(throwTimer: number): {
  lunge: number;
  twist: number;
  stretch: number;
} {
  if (throwTimer <= 0) return {lunge: 0, twist: 0, stretch: 0};
  const t = clamp(1 - throwTimer / THROW_ANIM_DURATION, 0, 1);
  if (t < 0.22) {
    const u = t / 0.22;
    const s = Math.sin(u * Math.PI * 0.5);
    return {lunge: -3.2 * s, twist: -0.16 * s, stretch: -0.04 * s};
  }
  if (t < 0.56) {
    const u = (t - 0.22) / 0.34;
    const s = u * u * (3 - 2 * u);
    return {
      lunge: -3.2 + 11.2 * s,
      twist: -0.16 + 0.42 * s,
      stretch: -0.04 + 0.1 * s,
    };
  }
  const u = (t - 0.56) / 0.44;
  const s = 1 - u * u * (3 - 2 * u);
  return {lunge: 8.0 * s, twist: 0.26 * s, stretch: 0.06 * s};
}

function readStoredInt(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeStoredInt(key: string, val: number) {
  try {
    window.localStorage.setItem(key, String(Math.max(0, Math.floor(val))));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function createFireflies(width: number, height: number, count: number): Firefly[] {
  const list: Firefly[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: 110 + Math.random() * (width - 220),
      y: 120 + Math.random() * (height - 200),
      vx: (Math.random() - 0.5) * 26,
      vy: (Math.random() - 0.5) * 22,
      phase: Math.random() * Math.PI * 2,
      radius: 1.8 + Math.random() * 1.6,
    });
  }
  return list;
}

function buildSpawnQueue(
  levelCfg: LevelConfig,
  waveIndex: number,
): Array<'regular' | 'tusker'> {
  const def =
    levelCfg.waves[clamp(waveIndex - 1, 0, levelCfg.waves.length - 1)];
  const queue: Array<'regular' | 'tusker'> = [];
  for (let i = 0; i < def.regularCount; i++) queue.push('regular');
  // Interleave tuskers cleanly after the opening elephant(s)
  for (let t = 0; t < def.tuskerCount; t++) {
    const insertAt = Math.min(
      queue.length,
      Math.max(
        1,
        Math.floor(((t + 1) / (def.tuskerCount + 1)) * (queue.length + 1)),
      ),
    );
    queue.splice(insertAt, 0, 'tusker');
  }
  return queue;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();

  // --- GLOBAL PAUSE STATE (Do not remove) ---
  const lastCancelRef = useRef(false);

  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');

  // --- ASSETS (Preload + Cache API + Decode all sprites, UI PNGs, and SFX) ---
  const {
    assets,
    isReady: assetsReady,
    progress: loadProgress,
    loadedCount,
    totalCount,
  } = useAssets(
    ASSETS_MANIFEST,
    SFX_PRELOAD_URLS,
    LAZY_ASSETS_MANIFEST,
    LAZY_SFX_PRELOAD_URLS,
  );

  const canvasWidth = getConfig('baseCanvasWidth') as number;
  const canvasHeight = getConfig('baseCanvasHeight') as number;
  const totalLevels = TOTAL_LEVELS;

  if (!stepperRef.current) {
    const stepMs = getConfig('stepMs');
    const maxSubSteps = getConfig('maxSubSteps');
    stepperRef.current = createFixedStepper(stepMs, maxSubSteps);
  }

  // Touch state & visibility
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const [clearedLevels, setClearedLevels] = useState<number[]>(() =>
    readClearedLevels(),
  );
  const clearedLevelsRef = useRef(clearedLevels);
  clearedLevelsRef.current = clearedLevels;

  const [lockNotice, setLockNotice] = useState<string>('');
  const lockNoticeTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (lockNoticeTimerRef.current !== null) {
        window.clearTimeout(lockNoticeTimerRef.current);
      }
    };
  }, []);

  const highestUnlockedStart = getHighestUnlockedLevel(clearedLevels, totalLevels);
  const startLevel = clamp(initialLevel, 1, highestUnlockedStart);
  const startScore = initialScore;
  const initialLevelCfg = getLevelConfig(startLevel);

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [selectedLevel, setSelectedLevel] = useState<number>(startLevel);
  const selectedLevelRef = useRef(selectedLevel);
  selectedLevelRef.current = selectedLevel;

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // Overlay & Settings states (decoupled from gameState.status)
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(() => gameAudio.getMuteState());
  const [musicMuted, setMusicMuted] = useState(false);
  const [isMantraPlaying, setIsMantraPlaying] = useState(false);
  const activeMantraAudioCountRef = useRef(0);
  const [assistOn, setAssistOn] = useState(false);
  const [sensitivity, setSensitivity] = useState<SensitivityLevel>(() =>
    readStoredSensitivity(),
  );
  const [isRotateHintDismissed, setIsRotateHintDismissed] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const lowQualityModeRef = useRef(false);
  const lastHapticMsRef = useRef(0);
  const [wrapperSize, setWrapperSize] = useState({width: 0, height: 0});
  const [bestScore, setBestScore] = useState(() =>
    readStoredInt(STORAGE_BEST_SCORE_KEY),
  );
  const [nightsSurvived, setNightsSurvived] = useState(() =>
    readStoredInt(STORAGE_NIGHTS_KEY),
  );
  const [levelBestScores, setLevelBestScores] = useState<Record<number, number>>(
    () => readLevelBestScores(),
  );

  const isGameMenuOpenRef = useRef(isGameMenuOpen);
  isGameMenuOpenRef.current = isGameMenuOpen;
  const isHowToPlayOpenRef = useRef(isHowToPlayOpen);
  isHowToPlayOpenRef.current = isHowToPlayOpen;
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;
  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;

  // Reset touch latches on status change / menu open / touch hide
  useTouchReset(touchRef, gameState.status, showTouchControls, isGameMenuOpen);

  // Sync audio default volume once
  useEffect(() => {
    gameAudio.setVolume(getConfig('defaultSfxVolume'));
  }, []);

  // Measure available canvas wrapper rect so canvas fills viewport cleanly without aspect distortion
  useEffect(() => {
    const el = canvasWrapperRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setWrapperSize({width: rect.width, height: rect.height});
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, []);

  // HUD snapshot state (updated at ~12Hz or on key events to keep React lightweight)
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    level: initialLevelCfg.level,
    levelName: initialLevelCfg.name,
    levelShortName: initialLevelCfg.shortName,
    cropHealth: getConfig('maxCropHealth'),
    maxCropHealth: getConfig('maxCropHealth'),
    fuel: getConfig('maxTorchFuel'),
    maxFuel: getConfig('maxTorchFuel'),
    firecrackers: getConfig('startingFirecrackers'),
    maxFirecrackers: getConfig('maxFirecrackers'),
    firecrackerRegenProgress: 0,
    mantraCharges: 0,
    maxMantraCharges: getConfig('mantraMaxCharges'),
    mantraInRange: false,
    usbCount: 0,
    maxUsbDrives: getConfig('maxUsbDrives'),
    carryingSpeaker: false,
    speakerRemaining: 0,
    speakerDuration: getConfig('partySpeakerDurationSec'),
    bassPulseReady: true,
    wearingSatake: false,
    satakeRemaining: 0,
    satakeDuration: 14,
    tusksCollected: 0,
    carryingBear: false,
    placedBearsCount: 0,
    wave: 1,
    totalWaves: initialLevelCfg.waves.length,
    waveTitle: initialLevelCfg.waves[0]?.title ?? 'Dusk Watch',
    elephantsRemaining: 0,
    elephantsChased: 0,
    tuskersChased: 0,
    bannerText: '',
    isCropAlert: false,
    isLowFuel: false,
    isRefueling: false,
  }));

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    const activeLvl = gameStateRef.current.level;
    const finalScore = gameStateRef.current.score;
    if (gameState.status === 'VICTORY' || gameState.status === 'LEVEL_COMPLETE') {
      if (gameState.status === 'VICTORY') {
        runWonRef.current = true;
      }
      gameAudio.playVictoryFanfare();
      setBestScore((prev) => {
        const next = Math.max(prev, finalScore);
        writeStoredInt(STORAGE_BEST_SCORE_KEY, next);
        return next;
      });
      setLevelBestScores((prev) => {
        const next = {...prev, [activeLvl]: Math.max(prev[activeLvl] ?? 0, finalScore)};
        writeLevelBestScores(next);
        return next;
      });
      if (!clearedLevelsRef.current.includes(activeLvl)) {
        const nextCleared = [...clearedLevelsRef.current, activeLvl].sort((a, b) => a - b);
        clearedLevelsRef.current = nextCleared;
        writeClearedLevels(nextCleared);
        setClearedLevels(nextCleared);
      }
      if (gameState.status === 'LEVEL_COMPLETE') {
        const nextUnlocked = Math.min(totalLevels, activeLvl + 1);
        setSelectedLevel(nextUnlocked);
        selectedLevelRef.current = nextUnlocked;
      }
      setNightsSurvived((prev) => {
        const next = prev + 1;
        writeStoredInt(STORAGE_NIGHTS_KEY, next);
        return next;
      });
    } else if (gameState.status === 'GAME_OVER') {
      gameAudio.startGameOverMusic();
      setBestScore((prev) => {
        const next = Math.max(prev, finalScore);
        writeStoredInt(STORAGE_BEST_SCORE_KEY, next);
        return next;
      });
      setLevelBestScores((prev) => {
        const next = {...prev, [activeLvl]: Math.max(prev[activeLvl] ?? 0, finalScore)};
        writeLevelBestScores(next);
        return next;
      });
    } else {
      gameAudio.stopGameOverMusic();
    }
    return () => {
      if (gameState.status === 'GAME_OVER') {
        gameAudio.stopGameOverMusic();
      }
    };
  }, [gameState.status]);

  useEffect(() => {
    const canHandleBackKey = gameState.status !== 'START';
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [gameState.status]);

  const inputRef = useInput(canvasRef, true, {
    width: canvasWidth,
    height: canvasHeight,
  });

  // Dedicated mouse click & extra keyboard action refs (avoids reading template `tap`)
  const actionQueuesRef = useRef({
    waveRequested: false,
    throwRequested: false,
    mantraRequested: false,
    bearPlaceRequested: false,
    lastConfirmHeld: false,
    mouseMoved: false,
    mouseX: (initialLevelCfg.layout.playerSpawn.x + 120) as number,
    mouseY: initialLevelCfg.layout.playerSpawn.y as number,
  });

  // --- SIMULATION REFS (60 FPS mutable state, zero React re-render pressure) ---
  const simRef = useRef({
    time: 0,
    level: startLevel,
    cropHealth: getConfig('maxCropHealth'),
    firecrackers: getConfig('startingFirecrackers'),
    firecrackerRegenTimer: 0,
    mantraCharges: 0,
    mantraTargetId: null as number | null,
    mantraSpawnTimer: 8.5,
    usbCount: 0,
    usbSpawnTimer: 9.5,
    satakeSpawnTimer: 16,
    tusksCollected: 0,
    bearSpawnTimer: 18,
    speakerPulseAccum: 0,
    restedTorchEmberAccum: 0,
    wave: 1,
    spawnQueue: [] as Array<'regular' | 'tusker'>,
    spawnTimer: 0.9,
    interWaveTimer: 0,
    bannerText: '',
    bannerTimer: 0,
    elephantsChased: 0,
    tuskersChased: 0,
    comboCount: 0,
    comboTimer: 0,
    nextEntityId: 1,
    shakeTime: 0,
    shakeMag: 0,
    damageAlertPulse: 0,
    damageSoundCooldown: 0,
    cricketTimer: 2.2,
    hudSyncTimer: 0,
    emberAccum: 0,
    campfireEmberAccum: 0,
    player: {
      x: initialLevelCfg.layout.playerSpawn.x,
      y: initialLevelCfg.layout.playerSpawn.y,
      vx: 0,
      vy: 0,
      smoothInputX: 0,
      smoothInputY: 0,
      aimAngle: -0.35,
      renderAimAngle: -0.35,
      facingRight: true,
      facingScale: 1,
      moveBlend: 0,
      idlePhase: 0,
      leanX: 0,
      leanY: 0,
      waveTimer: 0,
      waveCooldown: 0,
      waveDir: 1,
      waveAngle: -0.35,
      throwTimer: 0,
      throwAngle: -0.35,
      walkPhase: 0,
      stepParity: 0,
      smoothRot: 0,
      stopSquash: 0,
      flameLagX: initialLevelCfg.layout.playerSpawn.x + 50,
      flameLagY: initialLevelCfg.layout.playerSpawn.y - 18,
      torchTrail: [],
      chantTimer: 0,
      chantDuration: 0.62,
      chantAngle: -0.45,
      fuel: getConfig('maxTorchFuel'),
      isRefueling: false,
      refuelChimeCooldown: 0,
      carryingSpeaker: false,
      speakerTimer: 0,
      speakerDuration: getConfig('partySpeakerDurationSec'),
      bassPulseCooldown: 0,
      bassPulseFlash: 0,
      satakeTimer: 0,
      satakeDuration: 14,
      carryingBear: false,
    } as WatchmanState,
    crops: initialLevelCfg.layout.cropPatches.map((c) => ({
      id: c.id,
      x: c.x,
      y: c.y,
      shakeTimer: 0,
      underAttack: false,
    })) as CropPatchRuntime[],
    elephants: [] as ElephantEntity[],
    placedBears: [] as PlacedBear[],
    projectiles: [] as FirecrackerProjectile[],
    pickups: [] as ArenaPickup[],
    particles: [] as Particle[],
    mantraStreams: [] as MantraStream[],
    musicNotes: [] as MusicNoteParticle[],
    shockwaves: [] as Shockwave[],
    flashes: [] as LightFlash[],
    floatingTexts: [] as FloatingText[],
    fireflies: createFireflies(canvasWidth, canvasHeight, initialLevelCfg.fireflyCount),
  });

  // Pause/unpause RGB Party Speaker music cleanly on Game Menu / How To Play / Status changes
  useEffect(() => {
    const isPausedOrInactive =
      gameState.status !== 'PLAYING' || isGameMenuOpen || isHowToPlayOpen;
    if (gameState.status !== 'PLAYING') {
      gameAudio.setAudioPaused(false);
      gameAudio.stopPartySpeakerMusic();
      activeMantraAudioCountRef.current = 0;
      setIsMantraPlaying(false);
      return;
    }
    if (isPausedOrInactive) {
      gameAudio.setPartySpeakerPaused(true);
      gameAudio.setAudioPaused(true);
    } else {
      gameAudio.setAudioPaused(false);
      gameAudio.setPartySpeakerPaused(false);
      if (
        simRef.current.player.carryingSpeaker &&
        simRef.current.player.speakerTimer > 0.25
      ) {
        gameAudio.extendPartySpeakerMusic(
          simRef.current.player.speakerTimer,
          simRef.current.player.renderAimAngle,
        );
      }
    }
  }, [gameState.status, isGameMenuOpen, isHowToPlayOpen]);

  // Ensure party speaker music loop stops cleanly on unmount
  useEffect(() => {
    return () => {
      gameAudio.stopPartySpeakerMusic();
    };
  }, []);

  // Mouse & extra key listeners (Left Click = Wave, Right Click / E = Throw Ali Wedi, Q / F = Ali Mantharaya, M = Mute)
  useEffect(() => {
    const canvas = canvasRef.current;

    const toLogical = (clientX: number, clientY: number) => {
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      return {
        x: ((clientX - rect.left) / rect.width) * canvasWidth,
        y: ((clientY - rect.top) / rect.height) * canvasHeight,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
      const pos = toLogical(e.clientX, e.clientY);
      if (pos) {
        actionQueuesRef.current.mouseX = pos.x;
        actionQueuesRef.current.mouseY = pos.y;
        actionQueuesRef.current.mouseMoved = true;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
      gameAudio.resume();
      if (
        gameStateRef.current.status !== 'PLAYING' ||
        isGameMenuOpenRef.current ||
        isHowToPlayOpenRef.current
      ) {
        return;
      }
      const pos = toLogical(e.clientX, e.clientY);
      if (pos) {
        actionQueuesRef.current.mouseX = pos.x;
        actionQueuesRef.current.mouseY = pos.y;
        actionQueuesRef.current.mouseMoved = true;
      }
      if (e.button === 0) {
        actionQueuesRef.current.waveRequested = true;
      } else if (e.button === 2) {
        e.preventDefault();
        actionQueuesRef.current.throwRequested = true;
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      gameAudio.resume();
      if (e.code === 'KeyM' || e.key === 'm' || e.key === 'M') {
        const nextMuted = gameAudio.toggleMute();
        setSfxMuted(nextMuted);
        setMusicMuted(nextMuted);
        return;
      }
      if (
        gameStateRef.current.status !== 'PLAYING' ||
        isGameMenuOpenRef.current ||
        isHowToPlayOpenRef.current
      ) {
        return;
      }
      if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') {
        actionQueuesRef.current.throwRequested = true;
      } else if (
        e.code === 'KeyB' ||
        e.key === 'b' ||
        e.key === 'B'
      ) {
        actionQueuesRef.current.bearPlaceRequested = true;
      } else if (
        e.code === 'KeyQ' ||
        e.key === 'q' ||
        e.key === 'Q' ||
        e.code === 'KeyF' ||
        e.key === 'f' ||
        e.key === 'F'
      ) {
        actionQueuesRef.current.mantraRequested = true;
      }
    };

    if (canvas) {
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('contextmenu', onContextMenu);
    }
    window.addEventListener('keydown', onKeyDown);

    return () => {
      if (canvas) {
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('contextmenu', onContextMenu);
      }
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [canvasWidth, canvasHeight, assetsReady]);

  // --- HELPER SPAWNERS ---
  const addFloatingText = (
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1,
  ) => {
    simRef.current.floatingTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      life: 1.25,
      maxLife: 1.25,
      scale,
    });
  };

  const spawnEmbers = (
    x: number,
    y: number,
    count: number,
    baseAngle: number,
    spreadRad: number,
    minSpd: number,
    maxSpd: number,
  ) => {
    const particles = simRef.current.particles;
    if (particles.length > 280) return;
    for (let i = 0; i < count; i++) {
      const a = baseAngle + (Math.random() - 0.5) * spreadRad;
      const spd = minSpd + Math.random() * (maxSpd - minSpd);
      const life = 0.28 + Math.random() * 0.45;
      particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 14,
        size: 2.2 + Math.random() * 3.2,
        life,
        maxLife: life,
        color:
          Math.random() < 0.45
            ? THEME.torchGold
            : Math.random() < 0.7
              ? THEME.torchAmber
              : THEME.torchEmber,
        kind: 'ember',
      });
    }
  };

  const spawnDust = (x: number, y: number, count: number, dirAngle: number) => {
    const particles = simRef.current.particles;
    if (particles.length > 280) return;
    for (let i = 0; i < count; i++) {
      const a = dirAngle + (Math.random() - 0.5) * 1.4;
      const spd = 25 + Math.random() * 55;
      const life = 0.35 + Math.random() * 0.35;
      particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5 + Math.random() * 7,
        life,
        maxLife: life,
        color: '#8c7a66',
        kind: 'dust',
      });
    }
  };

  const spawnCropLeaves = (x: number, y: number, count: number) => {
    const particles = simRef.current.particles;
    if (particles.length > 280) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 70;
      const life = 0.4 + Math.random() * 0.35;
      particles.push({
        x: x + (Math.random() - 0.5) * 35,
        y: y + (Math.random() - 0.5) * 28,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        size: 4 + Math.random() * 3.5,
        life,
        maxLife: life,
        color: Math.random() < 0.65 ? '#4ade80' : '#facc15',
        kind: 'leaf',
      });
    }
  };

  const getTorchTipWorld = (p: WatchmanState): {x: number; y: number} => {
    const watchW = getConfig('assetWatchmanWidth');
    const watchH = getConfig('assetWatchmanHeight');
    const waveDur = Math.max(0.05, getConfig('torchWaveDuration'));
    const swingCurve = computeTorchSwingCurve(p.waveTimer, waveDur);
    const chantDur = Math.max(0.5, p.chantDuration || 0.62);
    const chantProg = p.chantTimer > 0 ? clamp(1 - p.chantTimer / chantDur, 0, 1) : 0;
    const chantEnv = p.chantTimer > 0 ? Math.sin(chantProg * Math.PI) : 0;
    const chantLift = -chantEnv * 6;

    const sinWalk = Math.sin(p.walkPhase);
    const strideLift = sinWalk * sinWalk * p.moveBlend;
    const strideBob = -strideLift * 4.4;
    const strideSwayX = Math.cos(p.walkPhase) * 1.6 * p.moveBlend;
    const strideSquash = Math.cos(p.walkPhase * 2) * 0.032 * p.moveBlend;
    const breathWave = Math.sin(p.idlePhase) * (1 - p.moveBlend * 0.85);
    const breathLift = -breathWave * 1.05;

    const waveLungeProg =
      p.waveTimer > 0
        ? clamp((1 - p.waveTimer / waveDur - 0.08) / 0.62, 0, 1)
        : 0;
    const waveLungeSin = Math.sin(waveLungeProg * Math.PI);
    const waveLungeAmt = p.waveTimer > 0 ? waveLungeSin * waveLungeSin * 6.8 : 0;
    const throwMot = computeThrowMotion(p.throwTimer);

    const bodyOffsetX =
      p.leanX * 2.8 +
      strideSwayX +
      Math.cos(p.waveAngle) * waveLungeAmt +
      Math.cos(p.throwAngle) * throwMot.lunge +
      Math.cos(p.chantAngle) * chantEnv * 7;
    const bodyOffsetY =
      p.leanY * 2.2 +
      Math.sin(p.waveAngle) * waveLungeAmt +
      Math.sin(p.throwAngle) * throwMot.lunge +
      Math.sin(p.chantAngle) * chantEnv * 7;

    const safeFacingScale =
      Math.abs(p.facingScale) < 0.06
        ? p.facingScale >= 0
          ? 0.06
          : -0.06
        : p.facingScale;
    const turnStretchY = (1 - Math.abs(safeFacingScale)) * 0.065;
    const scaleX =
      safeFacingScale *
      (1 -
        strideSquash -
        breathWave * 0.018 +
        p.stopSquash +
        Math.abs(swingCurve) * 0.045 +
        throwMot.stretch +
        chantEnv * 0.06);
    const scaleY = Math.max(
      0.5,
      1 +
        strideSquash +
        breathWave * 0.024 -
        p.stopSquash * 0.8 +
        turnStretchY -
        Math.abs(swingCurve) * 0.025 -
        throwMot.stretch * 0.5 +
        chantEnv * 0.08,
    );

    // Exact Pandama torch head position inside watchman_default.webp (u=0.945, v=0.275),
    // mapped through the identical sprite draw transform (rotate -> scale -> translate)
    const lx = watchW * 0.585;
    const ly = -watchH * 0.245;
    const cosR = Math.cos(p.smoothRot);
    const sinR = Math.sin(p.smoothRot);
    const rx = lx * cosR - ly * sinR;
    const ry = lx * sinR + ly * cosR;

    return {
      x: p.x + bodyOffsetX + rx * scaleX,
      y: p.y + bodyOffsetY + strideBob + breathLift + chantLift + ry * scaleY,
    };
  };

  const spawnElephant = (kind: 'regular' | 'tusker') => {
    const s = simRef.current;
    const levelCfg = getLevelConfig(s.level);
    const zones = levelCfg.spawnZones;
    const totalWeight = zones.reduce((acc, z) => acc + z.weight, 0) || 1;
    let roll = Math.random() * totalWeight;
    let chosen = zones[0];
    for (const z of zones) {
      roll -= z.weight;
      if (roll <= 0) {
        chosen = z;
        break;
      }
    }
    const x =
      chosen.minX + Math.random() * Math.max(0, chosen.maxX - chosen.minX);
    const y =
      chosen.minY + Math.random() * Math.max(0, chosen.maxY - chosen.minY);

    // Target closest or random crop patch
    const targetCropIndex = Math.floor(Math.random() * s.crops.length);
    const target = s.crops[targetCropIndex];
    const angle = Math.atan2(target.y - y, target.x - x);

    const fearMax =
      kind === 'tusker'
        ? getConfig('tuskerFearMax')
        : getConfig('regularElephantFearMax');

    const variant: 'default' | 'mud' | 'armored' =
      kind === 'tusker'
        ? s.level >= 3 && Math.random() < 0.5
          ? 'armored'
          : 'default'
        : s.level >= 2 && Math.random() < 0.42
          ? 'mud'
          : 'default';

    s.elephants.push({
      id: s.nextEntityId++,
      kind,
      variant,
      x,
      y,
      vx: 0,
      vy: 0,
      angle,
      fear: 0,
      fearMax,
      state: 'approaching',
      targetCropIndex,
      walkPhase: Math.random() * Math.PI * 2,
      stompTimer: 0.6 + Math.random() * 0.8,
      stunTimer: 0,
      hitFlash: 0,
      earFlare: 0,
      trampleSoundCooldown: 0,
      hypnoPhase: 0,
      hypnoOnsetTimer: 0,
      hypnoRampageTimer: 0,
      hypnoChasedCount: 0,
      hypnoMaxChases: 4,
      hypnoExiting: false,
      hypnoCounted: false,
      startledTimer: 0,
      fleeStyle: 'normal',
      tusksMissing: false,
      exitX: x,
      exitY: y,
    });
  };

  const spawnBonusPickups = (count: number) => {
    const s = simRef.current;
    const layout = getLevelConfig(s.level).layout;
    for (let i = 0; i < count; i++) {
      if (s.pickups.filter((pk) => pk.kind === 'wedi').length >= 3) break;
      const spot =
        layout.pickupSpots[(s.wave + i) % layout.pickupSpots.length];
      const jitterX = (Math.random() - 0.5) * 44;
      const jitterY = (Math.random() - 0.5) * 34;
      s.pickups.push({
        id: s.nextEntityId++,
        kind: 'wedi',
        x: spot.x + jitterX,
        y: spot.y + jitterY,
        bobPhase: Math.random() * Math.PI * 2,
        life: 32,
      });
    }
  };

  const spawnSpecialPickup = (kind: 'mantra' | 'usb' | 'satake' | 'bear') => {
    const s = simRef.current;
    const levelCfg = getLevelConfig(s.level);
    const spots = levelCfg.layout.specialPickupSpots;
    let bestSpot = spots[Math.floor(Math.random() * spots.length)];
    let bestScore = -1;
    for (const candidate of spots) {
      const distPlayer = Math.hypot(
        candidate.x - s.player.x,
        candidate.y - s.player.y,
      );
      let minOther = 9999;
      for (const pk of s.pickups) {
        minOther = Math.min(minOther, Math.hypot(candidate.x - pk.x, candidate.y - pk.y));
      }
      const score = Math.min(distPlayer, 260) + Math.min(minOther, 240) + Math.random() * 90;
      if (score > bestScore) {
        bestScore = score;
        bestSpot = candidate;
      }
    }

    const bounds = levelCfg.layout.playBounds;
    const x = clamp(
      bestSpot.x + (Math.random() - 0.5) * 36,
      bounds.minX + 55,
      bounds.maxX - 55,
    );
    let y = clamp(
      bestSpot.y + (Math.random() - 0.5) * 28,
      bounds.minY + 35,
      bounds.maxY - 60,
    );
    if (levelCfg.hasLakeWater) {
      y = Math.max(y, getLakesideShoreY(x) + 42);
    }
    s.pickups.push({
      id: s.nextEntityId++,
      kind,
      x,
      y,
      bobPhase: Math.random() * Math.PI * 2,
      life: getConfig('pickupLifetimeSec'),
    });
  };

  const triggerHaptic = (pattern: number | number[]) => {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    const nowMs = performance.now();
    if (nowMs - lastHapticMsRef.current < 160) return;
    lastHapticMsRef.current = nowMs;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore blocked vibration calls
    }
  };

  const handleShareScore = useCallback(async () => {
    gameAudio.playCrispClick();
    const score = gameStateRef.current.score;
    const lvl = gameStateRef.current.level;
    const shareText = `🔥 පන්දම: රාත්‍රී පැල රැකීම (Thaniya-Go) — මම මට්ටම ${lvl} හි ලකුණු ${score}ක් ගත්තා! ඔයාට පුළුවන්ද? 🐘`;
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'පන්දම: රාත්‍රී පැල රැකීම',
          text: shareText,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // Fallback to clipboard if user cancels or share fails
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2200);
      }
    } catch {
      // Ignore clipboard failures
    }
  }, []);

  const triggerScreenShake = (duration: number, magnitude: number) => {
    const s = simRef.current;
    s.shakeTime = Math.max(s.shakeTime, duration);
    s.shakeMag = Math.max(s.shakeMag, magnitude);
    if (magnitude >= 10) {
      triggerHaptic([32, 18, 52]);
    } else if (magnitude >= 5.5) {
      triggerHaptic([26, 14, 30]);
    } else if (magnitude >= 3) {
      triggerHaptic(20);
    }
  };

  const syncHudSnapshot = useCallback(() => {
    const s = simRef.current;
    const levelCfg = getLevelConfig(s.level);
    const def =
      levelCfg.waves[clamp(s.wave - 1, 0, levelCfg.waves.length - 1)];
    const activeApproach = s.elephants.filter(
      (e) => e.state !== 'fleeing' && e.state !== 'hypnotized',
    ).length;
    const remaining = s.spawnQueue.length + activeApproach;
    const regenSec = assistOnRef.current
      ? getConfig('firecrackerRegenSec') * 0.8
      : getConfig('firecrackerRegenSec');
    const isCropAlert = s.crops.some((c) => c.underAttack);

    setHud({
      level: levelCfg.level,
      levelName: levelCfg.name,
      levelShortName: levelCfg.shortName,
      cropHealth: Math.ceil(s.cropHealth),
      maxCropHealth: getConfig('maxCropHealth'),
      fuel: Math.round(s.player.fuel),
      maxFuel: getConfig('maxTorchFuel'),
      firecrackers: s.firecrackers,
      maxFirecrackers: getConfig('maxFirecrackers'),
      firecrackerRegenProgress:
        s.firecrackers >= getConfig('maxFirecrackers')
          ? 0
          : clamp(s.firecrackerRegenTimer / Math.max(1, regenSec), 0, 1),
      mantraCharges: s.mantraCharges,
      maxMantraCharges: getConfig('mantraMaxCharges'),
      mantraInRange: s.mantraCharges > 0 && s.mantraTargetId !== null,
      usbCount: s.usbCount,
      maxUsbDrives: getConfig('maxUsbDrives'),
      carryingSpeaker: s.player.carryingSpeaker,
      speakerRemaining: s.player.speakerTimer,
      speakerDuration: s.player.speakerDuration,
      bassPulseReady: s.player.bassPulseCooldown <= 0,
      wearingSatake: s.player.satakeTimer > 0,
      satakeRemaining: s.player.satakeTimer,
      satakeDuration: s.player.satakeDuration,
      tusksCollected: s.tusksCollected,
      carryingBear: s.player.carryingBear,
      placedBearsCount: s.placedBears.length,
      wave: s.wave,
      totalWaves: levelCfg.waves.length,
      waveTitle: def?.title ?? 'Night Watch',
      elephantsRemaining: remaining,
      elephantsChased: s.elephantsChased,
      tuskersChased: s.tuskersChased,
      bannerText: s.bannerTimer > 0 ? s.bannerText : '',
      isCropAlert,
      isLowFuel: s.player.fuel <= getConfig('maxTorchFuel') * 0.25,
      isRefueling: s.player.isRefueling,
    });
  }, []);

  // Updates the live background preview when selecting a map on the Start Screen
  const previewLevelOnStart = useCallback(
    (level: number) => {
      const requested = clamp(level, 1, totalLevels);
      if (!isLevelUnlocked(requested, clearedLevelsRef.current)) {
        gameAudio.playErrorBuzz();
        return;
      }
      const clampedLevel = requested;
      const levelCfg = getLevelConfig(clampedLevel);
      const layout = levelCfg.layout;
      setSelectedLevel(clampedLevel);
      selectedLevelRef.current = clampedLevel;

      const s = simRef.current;
      s.level = clampedLevel;
      s.wave = 1;
      s.player.x = layout.playerSpawn.x;
      s.player.y = layout.playerSpawn.y;
      s.player.flameLagX = layout.playerSpawn.x + 50;
      s.player.flameLagY = layout.playerSpawn.y - 24;
      s.crops = layout.cropPatches.map((c) => ({
        id: c.id,
        x: c.x,
        y: c.y,
        shakeTimer: 0,
        underAttack: false,
      }));
      s.elephants = [];
      s.placedBears = [];
      s.projectiles = [];
      s.pickups = [];
      s.shockwaves = [];
      s.flashes = [];
      s.floatingTexts = [];
      s.bannerTimer = 0;
      s.fireflies = createFireflies(canvasWidth, canvasHeight, levelCfg.fireflyCount);
      syncHudSnapshot();
    },
    [totalLevels, canvasWidth, canvasHeight, syncHudSnapshot],
  );

  // --- CORE LIFECYCLE: startRun / initGame / resetGame ---
  const startRun = useCallback(
    (level: number, score: number) => {
      const unlockedMax = getHighestUnlockedLevel(clearedLevelsRef.current, totalLevels);
      const clampedLevel = clamp(level, 1, unlockedMax);
      const levelCfg = getLevelConfig(clampedLevel);
      const layout = levelCfg.layout;
      levelStartScoreRef.current = score;
      prevLevelRef.current = clampedLevel;
      runWonRef.current = false;
      setSelectedLevel(clampedLevel);
      selectedLevelRef.current = clampedLevel;

      const s = simRef.current;
      s.time = 0;
      s.level = clampedLevel;
      s.cropHealth = getConfig('maxCropHealth');
      s.firecrackers = getConfig('startingFirecrackers');
      s.firecrackerRegenTimer = 0;
      s.mantraCharges = 0;
      s.mantraTargetId = null;
      s.mantraSpawnTimer = 7.5 * levelCfg.mantraIntervalMultiplier;
      s.usbCount = 0;
      s.usbSpawnTimer = 9.5 * levelCfg.usbIntervalMultiplier;
      s.satakeSpawnTimer = 15 + Math.random() * 6;
      s.tusksCollected = 0;
      s.bearSpawnTimer = 11 + Math.random() * 6;
      s.speakerPulseAccum = 0;
      s.restedTorchEmberAccum = 0;
      s.wave = 1;
      s.spawnQueue = buildSpawnQueue(levelCfg, 1);
      s.spawnTimer = 1.0;
      s.interWaveTimer = 0;
      const def = levelCfg.waves[0];
      s.bannerText = `රාත්‍රී ${clampedLevel}: ${levelCfg.name} — රැල්ල 1`;
      s.bannerTimer = 2.6;
      s.elephantsChased = 0;
      s.tuskersChased = 0;
      s.comboCount = 0;
      s.comboTimer = 0;
      s.shakeTime = 0;
      s.shakeMag = 0;
      s.damageAlertPulse = 0;
      s.damageSoundCooldown = 0;
      s.cricketTimer = 2.0;
      s.hudSyncTimer = 0;
      s.emberAccum = 0;
      s.campfireEmberAccum = 0;

      s.player = {
        x: layout.playerSpawn.x,
        y: layout.playerSpawn.y,
        vx: 0,
        vy: 0,
        smoothInputX: 0,
        smoothInputY: 0,
        aimAngle: -0.45,
        renderAimAngle: -0.45,
        facingRight: true,
        facingScale: 1,
        moveBlend: 0,
        idlePhase: 0,
        leanX: 0,
        leanY: 0,
        waveTimer: 0,
        waveCooldown: 0,
        waveDir: 1,
        waveAngle: -0.45,
        throwTimer: 0,
        throwAngle: -0.45,
        walkPhase: 0,
        stepParity: 0,
        smoothRot: 0,
        stopSquash: 0,
        flameLagX: layout.playerSpawn.x + 50,
        flameLagY: layout.playerSpawn.y - 24,
        torchTrail: [],
        chantTimer: 0,
        chantDuration: 0.62,
        chantAngle: -0.45,
        fuel: getConfig('maxTorchFuel'),
        isRefueling: false,
        refuelChimeCooldown: 0,
        carryingSpeaker: false,
        speakerTimer: 0,
        speakerDuration: getConfig('partySpeakerDurationSec'),
        bassPulseCooldown: 0,
        bassPulseFlash: 0,
        satakeTimer: 0,
        satakeDuration: 14,
        carryingBear: false,
      };

      s.crops = layout.cropPatches.map((c) => ({
        id: c.id,
        x: c.x,
        y: c.y,
        shakeTimer: 0,
        underAttack: false,
      }));

      s.elephants = [];
      s.placedBears = [];
      s.projectiles = [];
      s.pickups = [];
      s.particles = [];
      s.mantraStreams = [];
      s.musicNotes = [];
      s.shockwaves = [];
      s.flashes = [];
      s.floatingTexts = [];
      s.fireflies = createFireflies(
        canvasWidth,
        canvasHeight,
        levelCfg.fireflyCount,
      );

      gameAudio.stopPartySpeakerMusic();
      gameAudio.stopGameOverMusic();
      activeMantraAudioCountRef.current = 0;
      setIsMantraPlaying(false);

      actionQueuesRef.current.waveRequested = false;
      actionQueuesRef.current.throwRequested = false;
      actionQueuesRef.current.mantraRequested = false;
      actionQueuesRef.current.bearPlaceRequested = false;
      actionQueuesRef.current.lastConfirmHeld = false;

      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level: clampedLevel,
        score,
      }));
      syncHudSnapshot();

      gameAudio.resume();
      gameAudio.playConfirmSelect();

      if (sdk) {
        sdk.startGame();
      }
    },
    [sdk, canvasWidth, canvasHeight, totalLevels, syncHudSnapshot],
  );

  // START, onAutoStart, and TRY AGAIN: starts selected unlocked level on START, or retries current level.
  const initGame = useCallback(() => {
    if (gameStateRef.current.status === 'START') {
      const target = isLevelUnlocked(selectedLevelRef.current, clearedLevelsRef.current)
        ? selectedLevelRef.current
        : 1;
      startRun(target, 0);
      return;
    }
    startRun(gameStateRef.current.level, levelStartScoreRef.current);
  }, [startRun]);

  // PLAY AGAIN after VICTORY: always a fresh campaign from Level 1.
  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  // --- PLAYGROUND SDK SCORE & LIFECYCLE REPORTING ---
  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in the URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame]);

  // --- JUNGLE EXIT PICKER & FEAR / SCARE LOGIC ---
  const computeJungleExit = (
    x: number,
    y: number,
    preferOutwardFrom?: {cx: number; cy: number},
  ): {exitX: number; exitY: number} => {
    const levelCfg = getLevelConfig(simRef.current.level);

    if (levelCfg.exitMode === 'all_four') {
      const trails = [
        {exitX: 688, exitY: -125},
        {exitX: 688, exitY: canvasHeight + 125},
        {exitX: -145, exitY: 384},
        {exitX: canvasWidth + 145, exitY: 384},
      ];
      let best = trails[0];
      let bestScore = Infinity;
      const refX = preferOutwardFrom ? preferOutwardFrom.cx : canvasWidth / 2;
      const refY = preferOutwardFrom ? preferOutwardFrom.cy : canvasHeight / 2;
      const outX = x - refX;
      const outY = y - refY;
      for (const tr of trails) {
        const d = Math.hypot(tr.exitX - x, tr.exitY - y);
        const dot = (tr.exitX - x) * outX + (tr.exitY - y) * outY;
        const score = d - (preferOutwardFrom && dot > 0 ? 180 : 0);
        if (score < bestScore) {
          bestScore = score;
          best = tr;
        }
      }
      return best;
    }

    if (levelCfg.exitMode === 'lakeside_dry') {
      const exits = [
        {exitX: canvasWidth + 145, exitY: clamp(y, 140, 620)},
        {exitX: clamp(x, 860, 1245), exitY: canvasHeight + 125},
        {exitX: clamp(x, 1085, 1245), exitY: -125},
        {exitX: -145, exitY: clamp(y, 415, 645)},
      ];
      let best = exits[0];
      let bestDist = Infinity;
      for (const ex of exits) {
        const d = Math.hypot(ex.exitX - x, ex.exitY - y);
        if (d < bestDist) {
          bestDist = d;
          best = ex;
        }
      }
      return best;
    }

    if (preferOutwardFrom) {
      const ox = x - preferOutwardFrom.cx;
      const oy = y - preferOutwardFrom.cy;
      const dist = Math.hypot(ox, oy) || 1;
      const dirX = ox / dist;
      const dirY = oy / dist;
      // Never flee straight down into the bottom crop edge; bias left/right/top
      if (dirY < -0.32) {
        return {
          exitX: clamp(x + dirX * 260, 80, canvasWidth - 80),
          exitY: -125,
        };
      }
      if (dirX < 0) {
        return {exitX: -145, exitY: clamp(y - 70, 75, 440)};
      }
      return {exitX: canvasWidth + 145, exitY: clamp(y - 70, 75, 480)};
    }

    const distTop = y;
    const distLeft = x;
    const distRight = canvasWidth - x;
    if (distTop <= distLeft && distTop <= distRight) {
      return {
        exitX: clamp(x + (Math.random() - 0.5) * 140, 80, canvasWidth - 80),
        exitY: -125,
      };
    }
    if (distLeft <= distRight) {
      return {exitX: -145, exitY: clamp(y - 60, 80, canvasHeight - 160)};
    }
    return {
      exitX: canvasWidth + 145,
      exitY: clamp(y - 60, 80, canvasHeight - 160),
    };
  };

  const forceElephantRetreat = (
    el: ElephantEntity,
    popupLabel: string,
    popupColor: string,
    popupScale = 1.0,
    preferOutwardFrom?: {cx: number; cy: number},
  ) => {
    if (el.state === 'fleeing' || el.state === 'hypnotized') return;
    const s = simRef.current;
    el.fear = el.fearMax;
    el.state = 'fleeing';
    el.stunTimer = 0;

    const exit = computeJungleExit(el.x, el.y, preferOutwardFrom);
    el.exitX = exit.exitX;
    el.exitY = exit.exitY;

    const fleeAngle = Math.atan2(el.exitY - el.y, el.exitX - el.x);
    el.angle = fleeAngle;
    spawnDust(el.x, el.y, 12, fleeAngle + Math.PI);

    gameAudio.playElephantTrumpet(el.kind === 'tusker');
    gameAudio.playCoinPickup();

    const basePts =
      el.kind === 'tusker'
        ? getConfig('tuskerScore')
        : getConfig('regularElephantScore');
    s.elephantsChased += 1;
    if (el.kind === 'tusker') s.tuskersChased += 1;

    // Combo multiplier when chasing multiple elephants within 4.5 seconds
    s.comboCount = s.comboTimer > 0 ? Math.min(4, s.comboCount + 1) : 1;
    s.comboTimer = 4.5;
    const pts = basePts * s.comboCount;

    addFloatingText(el.x, el.y - 34, `+${pts} ${popupLabel}`, popupColor, popupScale);
    if (s.comboCount >= 2) {
      addFloatingText(
        el.x,
        el.y - 58,
        `${s.comboCount >= 3 ? '⚡' : '🔥'} x${s.comboCount} කොම්බෝ!`,
        '#fde047',
        1.15,
      );
    }
    setGameState((prev) => ({
      ...prev,
      score: prev.score + pts,
    }));
  };

  const applyFearToElephant = (
    el: ElephantEntity,
    amount: number,
    sourceX: number,
    sourceY: number,
    pushStrength: number,
    stunSec = 0,
    retreatLabel?: string,
    retreatColor?: string,
  ) => {
    if (el.state === 'fleeing' || el.state === 'hypnotized') return;

    el.fear = Math.min(el.fearMax, el.fear + amount);
    el.hitFlash = 0.2;
    el.earFlare = Math.min(1, el.earFlare + 0.65);
    if (stunSec > 0) {
      el.stunTimer = Math.max(el.stunTimer, stunSec);
    }

    // Pushback away from torch, speaker, or blast
    const dx = el.x - sourceX;
    const dy = el.y - sourceY;
    const dist = Math.hypot(dx, dy) || 1;
    el.vx += (dx / dist) * pushStrength;
    el.vy += (dy / dist) * pushStrength;

    if (el.fear >= el.fearMax) {
      forceElephantRetreat(
        el,
        retreatLabel ?? (el.kind === 'tusker' ? 'Tusker Chased!' : 'Chased!'),
        retreatColor ?? (el.kind === 'tusker' ? '#fbbf24' : '#fde68a'),
        el.kind === 'tusker' ? 1.2 : 1.0,
      );
    }
  };

  // Touch ergonomic aim assist (active ONLY when usingTouch is true)
  const getAssistedAimAngle = (baseAngle: number, maxRange: number): number => {
    const t = touchRef.current;
    if (!t.usingTouch) return baseAngle;
    const s = simRef.current;
    const coneRad = (getConfig('aimAssistDegrees') * Math.PI) / 180;
    const stickMag = t.stickActive ? Math.hypot(t.stickX, t.stickY) : 0;
    const isStationary = stickMag <= getConfig('touchDeadZone');
    let bestAngle = baseAngle;
    let bestScore = Infinity;
    let nearestThreatAngle: number | null = null;
    let nearestThreatDist = Infinity;

    for (const el of s.elephants) {
      if (el.state === 'fleeing' || el.state === 'hypnotized') continue;
      const dx = el.x - s.player.x;
      const dy = el.y - s.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRange || dist < 10) continue;
      const toEl = Math.atan2(dy, dx);
      const diff = Math.abs(normalizeAngle(toEl - baseAngle));
      if (diff <= coneRad) {
        const score = diff * 220 + dist;
        if (score < bestScore) {
          bestScore = score;
          bestAngle = toEl;
        }
      }
      if (isStationary && dist < nearestThreatDist) {
        nearestThreatDist = dist;
        nearestThreatAngle = toEl;
      }
    }

    // If stationary on touch (thumb off stick) and no target in narrow cone, face closest threat
    if (bestScore === Infinity && nearestThreatAngle !== null) {
      return nearestThreatAngle;
    }
    return bestAngle;
  };

  const triggerWaveTorch = () => {
    const s = simRef.current;
    const p = s.player;

    // While carrying the RGB Party Speaker (torch parked at house), Wave triggers a directional RGB Bass Pulse (if battery > 0)!
    if (p.carryingSpeaker) {
      if (p.speakerTimer <= 0) {
        gameAudio.playErrorBuzz();
        addFloatingText(p.x, p.y - 42, 'පැල ළඟින් පන්දම ගන්න!', '#fca5a5', 1.0);
        return;
      }
      if (p.bassPulseCooldown > 0) return;
      const range =
        getConfig('partySpeakerRange') * (assistOnRef.current ? 1.15 : 1);
      const halfConeRad =
        ((getConfig('partySpeakerConeDeg') * Math.PI) / 180) * 0.5;
      const pulseAngle = getAssistedAimAngle(p.aimAngle, range + 30);
      p.aimAngle = pulseAngle;
      if (Math.cos(pulseAngle) > 0.08) p.facingRight = true;
      else if (Math.cos(pulseAngle) < -0.08) p.facingRight = false;

      p.bassPulseCooldown = getConfig('partySpeakerBassPulseCooldown');
      p.bassPulseFlash = 0.42;
      gameAudio.playBassDropPulse();
      triggerScreenShake(0.18, 4.8);

      const emitX = p.x + Math.cos(pulseAngle) * 32;
      const emitY = p.y + Math.sin(pulseAngle) * 32;
      if (s.particles.length < 280) {
        for (let i = 0; i < 18; i++) {
          const a = pulseAngle + (Math.random() - 0.5) * halfConeRad * 1.9;
          const spd = 140 + Math.random() * 190;
          const life = 0.32 + Math.random() * 0.25;
          s.particles.push({
            x: emitX,
            y: emitY,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            size: 3.2 + Math.random() * 2.5,
            life,
            maxLife: life,
            color: sampleRgbCycle(s.time, i * 0.45, 1),
            kind: 'spark',
          });
        }
      }

      const pulseFear = getConfig('partySpeakerBassPulseFear');
      for (const el of s.elephants) {
        if (el.state === 'fleeing' || el.state === 'hypnotized') continue;
        const dx = el.x - p.x;
        const dy = el.y - p.y;
        const dist = Math.hypot(dx, dy);
        const bodyBonus = el.kind === 'tusker' ? 30 : 22;
        if (dist <= range + bodyBonus) {
          const angleDiff = Math.abs(
            normalizeAngle(Math.atan2(dy, dx) - pulseAngle),
          );
          if (angleDiff <= halfConeRad) {
            applyFearToElephant(
              el,
              pulseFear,
              p.x,
              p.y,
              el.kind === 'tusker' ? 88 : 132,
              0.22,
              'Speaker Blast!',
              '#67e8f9',
            );
            if ((el.state as ElephantEntity['state']) !== 'fleeing') {
              addFloatingText(el.x, el.y - 36, 'BASS DROP!', '#f472b6', 0.9);
            }
          }
        }
      }
      return;
    }

    if (p.waveCooldown > 0) return;

    const hasFuel = p.fuel > 0.5;
    const assistActive = assistOnRef.current;
    const range = hasFuel
      ? getConfig('torchWaveRange')
      : getConfig('torchWaveLowFuelRange');
    const waveAngle = getAssistedAimAngle(p.aimAngle, range + 55);
    p.aimAngle = waveAngle;
    if (Math.cos(waveAngle) > 0.08) p.facingRight = true;
    else if (Math.cos(waveAngle) < -0.08) p.facingRight = false;

    p.waveCooldown = getConfig('torchWaveCooldown');
    p.waveTimer = getConfig('torchWaveDuration');
    p.waveDir = -p.waveDir;
    p.waveAngle = waveAngle;

    const fuelCost = assistActive
      ? getConfig('waveFuelCost') * 0.8
      : getConfig('waveFuelCost');
    p.fuel = Math.max(0, p.fuel - fuelCost);

    // Atmospheric pandama fire whoosh + ember crackle
    gameAudio.playTorchWhoosh(hasFuel);

    const arcRad = (getConfig('torchWaveArcDeg') * Math.PI) / 180;
    const tip = getTorchTipWorld(p);
    spawnEmbers(
      tip.x,
      tip.y,
      hasFuel ? 18 : 7,
      waveAngle,
      arcRad,
      95,
      hasFuel ? 265 : 155,
    );

    const fearHit = hasFuel
      ? getConfig('torchWaveFear')
      : getConfig('torchWaveFear') * 0.45;

    for (const el of s.elephants) {
      if (el.state === 'fleeing') continue;
      const dx = el.x - p.x;
      const dy = el.y - p.y;
      const dist = Math.hypot(dx, dy);
      const bodyBonus = el.kind === 'tusker' ? 52 : 42;
      if (dist <= range + bodyBonus) {
        const angleToEl = Math.atan2(dy, dx);
        const diff = Math.abs(normalizeAngle(angleToEl - waveAngle));
        if (diff <= arcRad * 0.58 || dist < 90) {
          applyFearToElephant(
            el,
            fearHit,
            p.x,
            p.y,
            el.kind === 'tusker' ? 55 : 88,
            0.16,
          );
          if ((el.state as ElephantEntity['state']) !== 'fleeing') {
            addFloatingText(el.x, el.y - 36, 'WHOOSH!', '#fdba74', 0.85);
          }
        }
      }
    }
  };

  const triggerThrowFirecracker = () => {
    const s = simRef.current;
    const p = s.player;
    if (s.firecrackers <= 0) {
      gameAudio.playErrorBuzz();
      addFloatingText(p.x, p.y - 42, 'No Ali Wedi!', '#fca5a5', 0.9);
      return;
    }

    s.firecrackers -= 1;

    const maxDist = getConfig('firecrackerMaxThrowDist');
    const minDist = getConfig('firecrackerMinThrowDist');
    let targetX = p.x;
    let targetY = p.y;

    if (touchRef.current.usingTouch || !actionQueuesRef.current.mouseMoved) {
      const assistedAngle = getAssistedAimAngle(p.aimAngle, maxDist);
      p.aimAngle = assistedAngle;
      // Aim toward nearest elephant in front if any, else throw ahead 260px
      let throwDist = 265;
      for (const el of s.elephants) {
        if (el.state === 'fleeing') continue;
        const d = Math.hypot(el.x - p.x, el.y - p.y);
        const diff = Math.abs(
          normalizeAngle(Math.atan2(el.y - p.y, el.x - p.x) - assistedAngle),
        );
        if (diff < 0.35 && d >= minDist && d <= maxDist) {
          throwDist = d;
          break;
        }
      }
      targetX = p.x + Math.cos(assistedAngle) * throwDist;
      targetY = p.y + Math.sin(assistedAngle) * throwDist;
    } else {
      const dx = actionQueuesRef.current.mouseX - p.x;
      const dy = actionQueuesRef.current.mouseY - p.y;
      const dist = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const clampedDist = clamp(dist, minDist, maxDist);
      targetX = p.x + Math.cos(a) * clampedDist;
      targetY = p.y + Math.sin(a) * clampedDist;
    }

    targetX = clamp(targetX, 75, canvasWidth - 75);
    targetY = clamp(targetY, 75, canvasHeight - 60);

    const throwAngle = Math.atan2(targetY - p.y, targetX - p.x);
    p.aimAngle = throwAngle;
    p.throwAngle = throwAngle;
    p.throwTimer = THROW_ANIM_DURATION;
    if (Math.cos(throwAngle) > 0.08) p.facingRight = true;
    else if (Math.cos(throwAngle) < -0.08) p.facingRight = false;

    const handX = p.x + Math.cos(throwAngle) * 20;
    const handY = p.y + Math.sin(throwAngle) * 20;

    s.projectiles.push({
      id: s.nextEntityId++,
      startX: handX,
      startY: handY,
      targetX,
      targetY,
      x: handX,
      y: handY,
      elapsed: 0,
      fuseSec: getConfig('firecrackerFuseSec'),
      spin: 0,
      sparkAccum: 0,
    });

    gameAudio.playAliWediFuse();
  };

  const triggerPlaceBear = () => {
    const s = simRef.current;
    const p = s.player;
    if (!p.carryingBear) return;
    p.carryingBear = false;
    s.placedBears.push({
      id: s.nextEntityId++,
      x: p.x,
      y: p.y + 8,
      scaresLeft: 2,
      roarTimer: 0,
      roarDuration: 1.6,
      roarCooldown: 0.25,
      bobPhase: 0,
      fleeing: false,
      fleeVx: 0,
      fleeVy: 0,
      facingLeft: !p.facingRight,
      dustAccum: 0,
    });
    s.shockwaves.push({
      x: p.x,
      y: p.y + 8,
      radius: 10,
      maxRadius: 95,
      life: 0.35,
      maxLife: 0.35,
      color: '#f59e0b',
    });
    addFloatingText(p.x, p.y - 34, 'වලහා මුරට තැබුවා! 🐻', '#fde047', 1.15);
    gameAudio.playConfirmSelect();
    syncHudSnapshot();
  };

  const triggerAliMantharaya = () => {
    const s = simRef.current;
    const p = s.player;
    if (s.mantraCharges <= 0) {
      gameAudio.playErrorBuzz();
      addFloatingText(p.x, p.y - 44, 'No Ali Mantharaya!', '#5eead4', 0.95);
      return;
    }

    const mantraRange =
      getConfig('mantraRange') * (assistOnRef.current ? 1.2 : 1);
    let bestTarget: ElephantEntity | null = null;
    let bestDist = Infinity;

    for (const el of s.elephants) {
      if (el.state === 'fleeing' || el.state === 'hypnotized') continue;
      const d = Math.hypot(el.x - p.x, el.y - p.y);
      if (d <= mantraRange && d < bestDist) {
        bestDist = d;
        bestTarget = el;
      }
    }

    if (!bestTarget) {
      gameAudio.playErrorBuzz();
      s.bannerText = 'අලියාට තව ළං වෙන්න!';
      s.bannerTimer = 1.6;
      addFloatingText(
        p.x,
        p.y - 46,
        'Move closer to an elephant!',
        '#5eead4',
        0.95,
      );
      return;
    }

    // Consume charge and hypnotize the targeted elephant!
    // Hold the elephant entranced in place until mantharaya.mp3 finishes playing, then let it run!
    s.mantraCharges -= 1;
    const targetElephant = bestTarget;
    activeMantraAudioCountRef.current += 1;
    setIsMantraPlaying(true);
    const mantraDur = gameAudio.playAliMantharayaMantra(() => {
      activeMantraAudioCountRef.current = Math.max(
        0,
        activeMantraAudioCountRef.current - 1,
      );
      if (activeMantraAudioCountRef.current === 0) {
        setIsMantraPlaying(false);
        // Release the chanting watchman as soon as mantharaya.mp3 finishes!
        if (simRef.current.player.chantTimer > 0) {
          simRef.current.player.chantTimer = 0;
        }
      }
      if (targetElephant.state === 'hypnotized' && targetElephant.hypnoOnsetTimer > 0) {
        targetElephant.hypnoOnsetTimer = 0;
        spawnDust(targetElephant.x, targetElephant.y, 10, targetElephant.angle + Math.PI);
        gameAudio.playCartoonBoingHonk();
      }
    });
    triggerScreenShake(0.24, 6.5);

    // Watchman mystical chant locked facing the target elephant for the full mantra audio duration
    const chantAngle = Math.atan2(bestTarget.y - p.y, bestTarget.x - p.x);
    const fullChantDur = Math.max(0.8, mantraDur);
    p.chantDuration = fullChantDur;
    p.chantTimer = fullChantDur;
    p.chantAngle = chantAngle;
    p.aimAngle = chantAngle;
    p.vx = 0;
    p.vy = 0;
    if (Math.cos(chantAngle) > 0.08) p.facingRight = true;
    else if (Math.cos(chantAngle) < -0.08) p.facingRight = false;

    const scrollHandX = p.x + Math.cos(chantAngle) * 34;
    const scrollHandY = p.y + Math.sin(chantAngle) * 34 - 4;

    s.mantraStreams.push({
      fromX: scrollHandX,
      fromY: scrollHandY,
      targetId: bestTarget.id,
      fallbackX: bestTarget.x,
      fallbackY: bestTarget.y,
      life: fullChantDur,
      maxLife: fullChantDur,
    });

    // Expanding mystic cyan-gold rune rings from watchman & target
    s.shockwaves.push({
      x: scrollHandX,
      y: scrollHandY,
      radius: 12,
      maxRadius: mantraRange * 0.95,
      life: 0.48,
      maxLife: 0.48,
      color: '#2dd4bf',
    });
    s.shockwaves.push({
      x: bestTarget.x,
      y: bestTarget.y,
      radius: 14,
      maxRadius: 155,
      life: 0.45,
      maxLife: 0.45,
      color: '#fbbf24',
    });

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const spd = 65 + Math.random() * 145;
      const life = 0.45 + Math.random() * 0.35;
      s.particles.push({
        x: bestTarget.x,
        y: bestTarget.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 3,
        life,
        maxLife: life,
        color: i % 2 === 0 ? '#2dd4bf' : '#fde047',
        kind: 'spark',
      });
    }

    // Hold the elephant entranced in place for the full duration of mantharaya.mp3 before running!
    bestTarget.state = 'hypnotized';
    bestTarget.stunTimer = 0;
    bestTarget.hitFlash = 0.46;
    bestTarget.hypnoPhase = 0;
    bestTarget.hypnoOnsetTimer = Math.max(0.5, mantraDur);
    bestTarget.hypnoRampageTimer = 4.2;
    bestTarget.hypnoChasedCount = 0;
    bestTarget.hypnoMaxChases = 3 + (Math.random() < 0.5 ? 1 : 0);
    bestTarget.hypnoExiting = false;
    bestTarget.fear = bestTarget.fearMax;
    bestTarget.vx = 0;
    bestTarget.vy = 0;
    bestTarget.earFlare = 1;

    const activeHome = getLevelConfig(s.level).layout.homeCenter;
    const exit = computeJungleExit(
      bestTarget.x,
      bestTarget.y,
      {cx: activeHome.cx, cy: activeHome.cy},
    );
    bestTarget.exitX = exit.exitX;
    bestTarget.exitY = exit.exitY;

    addFloatingText(
      bestTarget.x,
      bestTarget.y - 62,
      '~HYPNOTIZED!~',
      '#fde047',
      1.25,
    );

    if (!bestTarget.hypnoCounted) {
      bestTarget.hypnoCounted = true;
      const pts =
        bestTarget.kind === 'tusker'
          ? getConfig('tuskerScore')
          : getConfig('regularElephantScore');
      s.elephantsChased += 1;
      if (bestTarget.kind === 'tusker') s.tuskersChased += 1;
      setGameState((prev) => ({
        ...prev,
        score: prev.score + pts,
      }));
      addFloatingText(
        bestTarget.x,
        bestTarget.y - 32,
        `+${pts} ALI MANTHARAYA!`,
        '#5eead4',
        1.0,
      );
    }
  };

  const detonateFirecracker = (x: number, y: number) => {
    const s = simRef.current;
    const blastRadius = getConfig('firecrackerBlastRadius');
    const push = getConfig('firecrackerPushStrength');

    gameAudio.playAliWediBlast();
    triggerScreenShake(0.36, 12);

    s.flashes.push({
      x,
      y,
      radius: blastRadius * 1.9,
      life: 0.48,
      maxLife: 0.48,
    });

    s.shockwaves.push({
      x,
      y,
      radius: 16,
      maxRadius: blastRadius,
      life: 0.4,
      maxLife: 0.4,
      color: '#fde047',
    });
    s.shockwaves.push({
      x,
      y,
      radius: 8,
      maxRadius: blastRadius * 0.72,
      life: 0.3,
      maxLife: 0.3,
      color: '#fb923c',
    });

    // Bright blast sparks + smoke ring
    spawnEmbers(x, y, 30, 0, Math.PI * 2, 90, 340);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 40 + Math.random() * 75;
      const life = 0.55 + Math.random() * 0.45;
      s.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 14 + Math.random() * 14,
        life,
        maxLife: life,
        color: '#94a3b8',
        kind: 'smoke',
      });
    }

    addFloatingText(x, y - 24, 'CRACK! BOOM!', '#fef08a', 1.15);

    for (const el of s.elephants) {
      if (el.state === 'fleeing') continue;
      const d = Math.hypot(el.x - x, el.y - y);
      if (d <= blastRadius + 46) {
        const fearAmt =
          el.kind === 'tusker'
            ? getConfig('firecrackerTuskerFear')
            : el.fearMax;
        applyFearToElephant(
          el,
          fearAmt,
          x,
          y,
          el.kind === 'tusker' ? push * 0.85 : push * 1.2,
          el.kind === 'tusker' ? 0.55 : 0.3,
        );
      }
    }
  };

  // --- UPDATE LOOP (60Hz fixed step) ---
  const update = (dt: number) => {
    const s = simRef.current;
    s.time += dt;

    // Drift fireflies even on START screen for atmospheric life
    for (const f of s.fireflies) {
      f.phase += dt * 2.4;
      f.x += (f.vx + Math.sin(f.phase) * 14) * dt;
      f.y += (f.vy + Math.cos(f.phase * 0.8) * 12) * dt;
      if (f.x < 70) {
        f.x = 70;
        f.vx = Math.abs(f.vx);
      } else if (f.x > canvasWidth - 70) {
        f.x = canvasWidth - 70;
        f.vx = -Math.abs(f.vx);
      }
      if (f.y < 95) {
        f.y = 95;
        f.vy = Math.abs(f.vy);
      } else if (f.y > canvasHeight - 60) {
        f.y = canvasHeight - 60;
        f.vy = -Math.abs(f.vy);
      }
    }

    const levelCfg = getLevelConfig(s.level);
    const activeLayout = levelCfg.layout;

    // Campfire ambient embers even on title screen
    s.campfireEmberAccum += dt;
    if (s.campfireEmberAccum >= 0.16) {
      s.campfireEmberAccum = 0;
      const fireX = activeLayout.campfire.x + activeLayout.campfire.lightOffsetX;
      const fireY = activeLayout.campfire.y + activeLayout.campfire.lightOffsetY;
      spawnEmbers(fireX, fireY, 1, -Math.PI / 2, 1.1, 18, 45);
    }

    if (
      gameStateRef.current.status !== 'PLAYING' ||
      isGameMenuOpenRef.current ||
      isHowToPlayOpenRef.current
    ) {
      // Keep gentle idle breathing & living torch sway alive on title/pause screens
      const pIdle = s.player;
      pIdle.idlePhase += dt * 2.4;
      pIdle.moveBlend = approach(pIdle.moveBlend, 0, 6, dt);
      const idleTip = getTorchTipWorld(pIdle);
      const lagAlpha = 1 - Math.exp(-16 * dt);
      pIdle.flameLagX += (idleTip.x - pIdle.flameLagX) * lagAlpha;
      pIdle.flameLagY += (idleTip.y - pIdle.flameLagY) * lagAlpha;

      // Gently age ambient particles on START screen
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      return;
    }

    const input = inputRef.current;
    const t = touchRef.current;
    const p = s.player;
    const assistActive = assistOnRef.current;

    // 1. Subtle rhythmic night cricket chirps
    s.cricketTimer -= dt;
    if (s.cricketTimer <= 0) {
      s.cricketTimer = 2.4 + Math.random() * 2.4;
      gameAudio.playNightCricket();
    }

    // 2. Movement Input (Keyboard + Analog Touch Stick unified through smooth approach)
    const kbX =
      (input.actions.right ? 1 : 0) - (input.actions.left ? 1 : 0);
    const kbY = (input.actions.down ? 1 : 0) - (input.actions.up ? 1 : 0);
    const kbLen = Math.hypot(kbX, kbY);
    const normKbX = kbLen > 0 ? kbX / kbLen : 0;
    const normKbY = kbLen > 0 ? kbY / kbLen : 0;

    const shapedTouch = t.stickActive
      ? shapeStick(
          t.stickX,
          t.stickY,
          getConfig('touchDeadZone'),
          getConfig('touchSteerExpo'),
        )
      : {x: 0, y: 0};

    // Lock movement while chanting Ali Mantharaya until mantharaya.mp3 finishes!
    const isChantLocked = p.chantTimer > 0;
    const targetInX = isChantLocked ? 0 : t.stickActive ? shapedTouch.x : normKbX;
    const targetInY = isChantLocked ? 0 : t.stickActive ? shapedTouch.y : normKbY;

    const sens = SENSITIVITY_PRESETS[sensitivityRef.current];
    const rateX =
      (targetInX === 0 ? getConfig('steerReturnRate') : getConfig('steerRate')) *
      sens.steerMult;
    const rateY =
      (targetInY === 0 ? getConfig('steerReturnRate') : getConfig('steerRate')) *
      sens.steerMult;
    p.smoothInputX = approach(p.smoothInputX, targetInX, rateX, dt);
    p.smoothInputY = approach(p.smoothInputY, targetInY, rateY, dt);

    const accel = getConfig('playerAccel') * sens.accelMult;
    const maxSpd = getConfig('playerMaxSpeed') * sens.speedMult;
    const damp = getConfig('playerDamping');

    // Continuous velocity blending for controlled 360-degree acceleration, direction changes, and stops
    const inputMag = Math.hypot(p.smoothInputX, p.smoothInputY);
    const targetVx = p.smoothInputX * maxSpd;
    const targetVy = p.smoothInputY * maxSpd;
    const velRate =
      Math.hypot(targetInX, targetInY) >= 0.05
        ? clamp(accel / Math.max(1, maxSpd), 4.8, 10.5)
        : damp;
    const prevSpeedNorm = clamp(Math.hypot(p.vx, p.vy) / Math.max(1, maxSpd), 0, 1);
    p.vx = approach(p.vx, targetVx, velRate, dt);
    p.vy = approach(p.vy, targetVy, velRate, dt);

    const spd = Math.hypot(p.vx, p.vy);
    if (spd > maxSpd) {
      p.vx = (p.vx / spd) * maxSpd;
      p.vy = (p.vy / spd) * maxSpd;
    } else if (inputMag < 0.02 && spd < 2.5) {
      p.vx = 0;
      p.vy = 0;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep player inside clearing bounds
    const bounds = activeLayout.playBounds;
    p.x = clamp(p.x, bounds.minX, bounds.maxX);
    p.y = clamp(p.y, bounds.minY, bounds.maxY);
    if (levelCfg.hasLakeWater) {
      p.y = Math.max(p.y, getLakesideShoreY(p.x) + 18);
    }

    // Smooth push-out around Pela Watch-Hut roof (non-zero sign guard)
    const hut = activeLayout.pelaHut;
    const hdx = p.x - hut.x;
    const hdy = p.y - hut.y;
    const hDist = Math.hypot(hdx, hdy);
    const minHutDist = hut.collisionRadius + 24;
    if (hDist < minHutDist) {
      const nx = hDist > 0.001 ? hdx / hDist : 1;
      const ny = hDist > 0.001 ? hdy / hDist : 0;
      p.x = hut.x + nx * minHutDist;
      p.y = hut.y + ny * minHutDist;
    }

    // Smooth speed-weighted stride cycle, idle breathing, velocity lean, and subtle footstep settle
    const moveSpd = Math.hypot(p.vx, p.vy);
    const speedNorm = clamp(moveSpd / Math.max(1, maxSpd), 0, 1);
    const speedDelta = speedNorm - prevSpeedNorm;
    const targetStopSquash = clamp(-speedDelta * 2.2, -0.045, 0.055);
    p.stopSquash = approach(p.stopSquash, targetStopSquash, 12, dt);

    p.moveBlend = approach(
      p.moveBlend,
      speedNorm,
      speedNorm > p.moveBlend ? 10 : 7.5,
      dt,
    );
    p.idlePhase += dt * 2.35;
    if (p.moveBlend > 0.025) {
      p.walkPhase += dt * (3.2 + p.moveBlend * 8.6) * Math.pow(p.moveBlend, 0.72);
      const currParity = Math.floor(p.walkPhase / Math.PI);
      if (currParity !== p.stepParity && p.moveBlend > 0.35) {
        p.stepParity = currParity;
        // Subtle soft earth dust puff on each footplant
        const dustAngle = Math.atan2(-p.vy, -p.vx) + (Math.random() - 0.5) * 0.9;
        const dustSpd = 14 + Math.random() * 18;
        const life = 0.28 + Math.random() * 0.16;
        s.particles.push({
          x: p.x + (Math.random() - 0.5) * 8,
          y: p.y + 13 + (Math.random() - 0.5) * 4,
          vx: Math.cos(dustAngle) * dustSpd,
          vy: Math.sin(dustAngle) * dustSpd - 4,
          size: 3.0 + Math.random() * 2.2,
          life,
          maxLife: life,
          color: 'rgba(180, 155, 118, 0.5)',
          kind: 'dust',
        });
      }
    } else {
      // Gently relax stride phase toward nearest neutral foot-rest when stopped
      const nearestRest = Math.round(p.walkPhase / Math.PI) * Math.PI;
      p.walkPhase = approach(p.walkPhase, nearestRest, 8, dt);
      p.stepParity = Math.floor(p.walkPhase / Math.PI);
    }
    p.leanX = approach(p.leanX, p.vx / Math.max(1, maxSpd), 9, dt);
    p.leanY = approach(p.leanY, p.vy / Math.max(1, maxSpd), 9, dt);

    // 3. Target Aim Angle + Shortest-Angle Exponential Smoothing & Hysteresis Flip
    if (isChantLocked) {
      p.aimAngle = p.chantAngle;
    } else if (t.usingTouch) {
      if (Math.hypot(shapedTouch.x, shapedTouch.y) > 0.22) {
        p.aimAngle = Math.atan2(shapedTouch.y, shapedTouch.x);
      }
    } else if (actionQueuesRef.current.mouseMoved) {
      const mdx = actionQueuesRef.current.mouseX - p.x;
      const mdy = actionQueuesRef.current.mouseY - p.y;
      // Ignore tiny cursor jitters directly on top of the watchman to prevent rapid 180-deg flips
      if (Math.hypot(mdx, mdy) > 28) {
        p.aimAngle = Math.atan2(mdy, mdx);
      }
    } else if (moveSpd > 25) {
      p.aimAngle = Math.atan2(p.vy, p.vx);
    }

    const aimSmoothRate = (p.waveTimer > 0 ? 7.5 : 10.0) * sens.aimMult;
    p.renderAimAngle = approachAngle(p.renderAimAngle, p.aimAngle, aimSmoothRate, dt);

    const cosAim = Math.cos(p.renderAimAngle);
    if (cosAim > 0.2) {
      p.facingRight = true;
    } else if (cosAim < -0.2) {
      p.facingRight = false;
    }
    p.facingScale = approach(
      p.facingScale,
      p.facingRight ? 1 : -1,
      9.5 * sens.aimMult,
      dt,
    );

    // Smooth continuous body rotation (uses p.facingScale directly so turning never snaps at zero-crossing)
    const waveDurRot = Math.max(0.05, getConfig('torchWaveDuration'));
    const swingCurveRot = computeTorchSwingCurve(p.waveTimer, waveDurRot);
    const throwMotRot = computeThrowMotion(p.throwTimer);
    const chantDurRot = Math.max(0.5, p.chantDuration || 0.62);
    const chantProgRot = p.chantTimer > 0 ? clamp(1 - p.chantTimer / chantDurRot, 0, 1) : 0;
    const chantEnvRot = p.chantTimer > 0 ? Math.sin(chantProgRot * Math.PI) : 0;
    const chantSwayRot =
      p.chantTimer > 0 ? Math.sin(s.time * 9.5) * 0.08 * chantEnvRot : 0;
    const aimTiltTarget = clamp(Math.sin(p.renderAimAngle) * 0.32, -0.34, 0.34) * p.facingScale;
    const velLeanTarget = clamp(p.leanX * 0.11, -0.13, 0.13) * p.facingScale;
    const strideRollTarget = Math.sin(p.walkPhase) * 0.068 * p.moveBlend;
    const waveTwistTarget = swingCurveRot * 0.42 * p.waveDir * p.facingScale;
    const throwTwistTarget = throwMotRot.twist * p.facingScale;
    const targetBodyRot =
      aimTiltTarget +
      velLeanTarget +
      strideRollTarget +
      waveTwistTarget +
      throwTwistTarget +
      chantSwayRot * p.facingScale;
    p.smoothRot = approach(p.smoothRot, targetBodyRot, 20, dt);

    // 4. Torch Wave & Ali Wedi Trigger Inputs
    const confirmHeld = input.actions.confirm;
    if (confirmHeld && !actionQueuesRef.current.lastConfirmHeld) {
      actionQueuesRef.current.waveRequested = true;
    }
    actionQueuesRef.current.lastConfirmHeld = confirmHeld;

    if ((t.taps.wave ?? 0) > 0) {
      t.taps.wave = 0;
      actionQueuesRef.current.waveRequested = true;
    }
    if ((t.taps.firecracker ?? 0) > 0) {
      t.taps.firecracker = 0;
      actionQueuesRef.current.throwRequested = true;
    }
    if ((t.taps.mantra ?? 0) > 0) {
      t.taps.mantra = 0;
      actionQueuesRef.current.mantraRequested = true;
    }
    if ((t.taps.bear ?? 0) > 0) {
      t.taps.bear = 0;
      actionQueuesRef.current.bearPlaceRequested = true;
    }

    if (p.waveCooldown > 0) p.waveCooldown = Math.max(0, p.waveCooldown - dt);
    if (p.waveTimer > 0) p.waveTimer = Math.max(0, p.waveTimer - dt);
    if (p.throwTimer > 0) p.throwTimer = Math.max(0, p.throwTimer - dt);
    if (p.chantTimer > 0) p.chantTimer = Math.max(0, p.chantTimer - dt);

    // Update spiraling Ali Mantharaya streams from watchman's scroll into target elephant
    for (let i = s.mantraStreams.length - 1; i >= 0; i--) {
      const ms = s.mantraStreams[i];
      ms.life -= dt;
      const targetEl = s.elephants.find((e) => e.id === ms.targetId);
      const tx = targetEl ? targetEl.x : ms.fallbackX;
      const ty = targetEl ? targetEl.y : ms.fallbackY;
      ms.fallbackX = tx;
      ms.fallbackY = ty;
      if (targetEl && s.particles.length < 280) {
        const prog = clamp(1 - ms.life / Math.max(0.05, ms.maxLife), 0, 1);
        const dx = tx - ms.fromX;
        const dy = ty - ms.fromY;
        const dist = Math.hypot(dx, dy) || 1;
        const perpX = -dy / dist;
        const perpY = dx / dist;
        for (let strand = -1; strand <= 1; strand += 2) {
          const waveOffset =
            Math.sin(prog * Math.PI * 5 + strand * 1.5) * 24 * (1 - prog * 0.45);
          const px = ms.fromX + dx * prog + perpX * waveOffset;
          const py = ms.fromY + dy * prog + perpY * waveOffset;
          s.particles.push({
            x: px,
            y: py,
            vx: (Math.random() - 0.5) * 32,
            vy: (Math.random() - 0.5) * 32 - 12,
            size: 3.1 + Math.random() * 2.2,
            life: 0.34,
            maxLife: 0.34,
            color: strand > 0 ? '#5eead4' : '#fde047',
            kind: 'spark',
          });
        }
      }
      if (ms.life <= 0) s.mantraStreams.splice(i, 1);
    }

    if (actionQueuesRef.current.waveRequested) {
      actionQueuesRef.current.waveRequested = false;
      if (!isChantLocked) triggerWaveTorch();
    }
    if (actionQueuesRef.current.throwRequested) {
      actionQueuesRef.current.throwRequested = false;
      if (!isChantLocked) triggerThrowFirecracker();
    }
    if (actionQueuesRef.current.bearPlaceRequested) {
      actionQueuesRef.current.bearPlaceRequested = false;
      if (!isChantLocked) triggerPlaceBear();
    }
    if (actionQueuesRef.current.mantraRequested) {
      actionQueuesRef.current.mantraRequested = false;
      if (!isChantLocked) {
        if (p.carryingBear && (s.mantraCharges <= 0 || s.mantraTargetId === null)) {
          triggerPlaceBear();
        } else {
          triggerAliMantharaya();
        }
      }
    }

    // Flame inertia lag & silky multi-sample ribbon trail along the torch tip (only while holding Pandama)
    const currentTip = getTorchTipWorld(p);
    const flameFollowAlpha = 1 - Math.exp(-22 * dt);
    p.flameLagX += (currentTip.x - p.flameLagX) * flameFollowAlpha;
    p.flameLagY += (currentTip.y - p.flameLagY) * flameFollowAlpha;

    for (let i = p.torchTrail.length - 1; i >= 0; i--) {
      p.torchTrail[i].age += dt;
      if (p.torchTrail[i].age >= p.torchTrail[i].maxAge) {
        p.torchTrail.splice(i, 1);
      }
    }
    if (!p.carryingSpeaker && p.chantTimer <= 0 && !p.carryingBear) {
      const isWaving = p.waveTimer > 0;
      const lastSample = p.torchTrail[p.torchTrail.length - 1];
      const distFromLast = lastSample
        ? Math.hypot(currentTip.x - lastSample.x, currentTip.y - lastSample.y)
        : 99;
      if (distFromLast >= (isWaving ? 4 : 7) || (isWaving && p.torchTrail.length < 4)) {
        p.torchTrail.push({
          x: currentTip.x,
          y: currentTip.y,
          age: 0,
          maxAge: isWaving ? 0.24 : 0.14,
          intensity: isWaving ? 1.0 : 0.45 * p.moveBlend + 0.15,
        });
        if (p.torchTrail.length > 20) {
          p.torchTrail.shift();
        }
      }
    }

    // 5. Torch Fuel Drain / Campfire Refuel (or Resting Torch while Carrying RGB Party Speaker)
    const maxFuel = getConfig('maxTorchFuel');
    if (p.refuelChimeCooldown > 0) p.refuelChimeCooldown -= dt;

    if (p.carryingSpeaker) {
      p.isRefueling = false;
      // Torch is parked beside the campfire oil pot, staying warm and steady
      p.fuel = Math.min(maxFuel, p.fuel + 10 * dt);
      s.restedTorchEmberAccum += dt;
      if (s.restedTorchEmberAccum >= 0.22) {
        s.restedTorchEmberAccum = 0;
        spawnEmbers(
          activeLayout.restedTorchSpot.x - 6,
          activeLayout.restedTorchSpot.y - 46,
          1,
          -Math.PI / 2,
          0.9,
          16,
          38,
        );
      }
    } else {
      const refuelRadius = assistActive
        ? getConfig('campfireRefuelRadius') * 1.25
        : getConfig('campfireRefuelRadius');
      const distToFire = Math.hypot(
        p.x - activeLayout.campfire.x,
        p.y - activeLayout.campfire.y,
      );
      const inRefuelZone = distToFire <= refuelRadius;
      p.isRefueling = inRefuelZone && p.fuel < maxFuel - 0.5;

      if (inRefuelZone) {
        const prevFuel = p.fuel;
        p.fuel = Math.min(maxFuel, p.fuel + getConfig('campfireRefuelPerSec') * dt);
        if (prevFuel < maxFuel - 2 && p.fuel >= maxFuel - 0.5 && p.refuelChimeCooldown <= 0) {
          p.refuelChimeCooldown = 2.0;
          gameAudio.playCampfireRefuelWarmth();
          addFloatingText(p.x, p.y - 44, 'TORCH REFUELED!', '#fde047', 1.05);
        }
      } else {
        const baseDrain = getConfig('fuelDrainPerSec') * levelCfg.fuelDrainMultiplier;
        const drain = assistActive ? baseDrain * 0.8 : baseDrain;
        p.fuel = Math.max(0, p.fuel - drain * dt);
      }

      // Continuous trailing torch embers
      const fuelFrac = p.fuel / Math.max(1, maxFuel);
      s.emberAccum += dt * (2.5 + fuelFrac * 8);
      if (s.emberAccum >= 1) {
        s.emberAccum -= 1;
        const tip = getTorchTipWorld(p);
        spawnEmbers(tip.x, tip.y, 1, p.aimAngle + Math.PI, 1.4, 15, 45);
      }
    }

    // 6. Ali Wedi Regeneration, Periodic Special Pickups & Pickup Collection
    const maxWedi = getConfig('maxFirecrackers');
    if (s.firecrackers < maxWedi) {
      const regenSec = assistActive
        ? getConfig('firecrackerRegenSec') * 0.8
        : getConfig('firecrackerRegenSec');
      s.firecrackerRegenTimer += dt;
      if (s.firecrackerRegenTimer >= regenSec) {
        s.firecrackerRegenTimer = 0;
        s.firecrackers += 1;
        addFloatingText(p.x, p.y - 40, '+1 Ali Wedi', '#fca5a5', 0.95);
        gameAudio.playConfirmSelect();
      }
    } else {
      s.firecrackerRegenTimer = 0;
    }

    // Periodic Ali Mantharaya Scroll spawn
    const hasMantraPickup = s.pickups.some((pk) => pk.kind === 'mantra');
    if (
      !hasMantraPickup &&
      s.mantraCharges < getConfig('mantraMaxCharges') &&
      s.interWaveTimer <= 0
    ) {
      s.mantraSpawnTimer -= dt;
      if (s.mantraSpawnTimer <= 0) {
        spawnSpecialPickup('mantra');
        s.mantraSpawnTimer =
          getConfig('mantraSpawnIntervalSec') *
          levelCfg.mantraIntervalMultiplier *
          (0.88 + Math.random() * 0.25);
      }
    }

    // Periodic USB Flash Drive spawn on the chena clearing
    const hasUsbPickup = s.pickups.some((pk) => pk.kind === 'usb');
    const maxUsbs = getConfig('maxUsbDrives');
    if (
      !hasUsbPickup &&
      !p.carryingSpeaker &&
      s.usbCount < maxUsbs &&
      s.interWaveTimer <= 0
    ) {
      s.usbSpawnTimer -= dt;
      if (s.usbSpawnTimer <= 0) {
        spawnSpecialPickup('usb');
        s.usbSpawnTimer =
          getConfig('usbSpawnIntervalSec') *
          levelCfg.usbIntervalMultiplier *
          (0.88 + Math.random() * 0.25);
      }
    }

    // Rare "සාටකේ" (Kurahan Satakaya) spawn — enabled ONLY in Mission 2 when a tusker is present or queued
    const hasTuskerThreat =
      s.elephants.some((el) => el.kind === 'tusker' && !el.tusksMissing) ||
      s.spawnQueue.some((k) => k === 'tusker');
    const satakeEnabled =
      s.level === 2 &&
      (TEMP_UNLOCK_ALL_LEVELS || clearedLevelsRef.current.includes(1)) &&
      hasTuskerThreat;
    const hasSatakePickup = s.pickups.some((pk) => pk.kind === 'satake');
    if (
      satakeEnabled &&
      !hasSatakePickup &&
      p.satakeTimer <= 0 &&
      s.interWaveTimer <= 0
    ) {
      s.satakeSpawnTimer -= dt;
      if (s.satakeSpawnTimer <= 0) {
        spawnSpecialPickup('satake');
        s.satakeSpawnTimer = 28 + Math.random() * 10;
      }
    }

    // Rare "වලහා" (Bear Companion) spawn — unlocked & enabled ONLY in Level 3
    const bearEnabled = s.level === 3;
    const hasBearPickup = s.pickups.some((pk) => pk.kind === 'bear');
    if (
      bearEnabled &&
      !hasBearPickup &&
      !p.carryingBear &&
      s.placedBears.length < 2 &&
      s.interWaveTimer <= 0
    ) {
      s.bearSpawnTimer -= dt;
      if (s.bearSpawnTimer <= 0) {
        spawnSpecialPickup('bear');
        s.bearSpawnTimer = 22 + Math.random() * 8;
      }
    }

    // Placed Bears guard AI: shake for full bear.mp3 roar duration, scare 2 elephants, then sprint into the jungle!
    for (let bi = s.placedBears.length - 1; bi >= 0; bi--) {
      const b = s.placedBears[bi];
      if (b.fleeing) {
        b.bobPhase += dt * 18;
        b.x += b.fleeVx * dt;
        b.y += b.fleeVy * dt;
        b.dustAccum += dt;
        if (b.dustAccum >= 0.11) {
          b.dustAccum = 0;
          spawnDust(b.x, b.y + 12, 3, Math.atan2(-b.fleeVy, -b.fleeVx));
        }
        if (
          b.x < -75 ||
          b.x > canvasWidth + 75 ||
          b.y < -75 ||
          b.y > canvasHeight + 75
        ) {
          s.placedBears.splice(bi, 1);
          syncHudSnapshot();
        }
        continue;
      }

      b.bobPhase += dt * 3.5;
      if (b.roarTimer > 0) b.roarTimer = Math.max(0, b.roarTimer - dt);
      if (b.roarCooldown > 0) b.roarCooldown = Math.max(0, b.roarCooldown - dt);

      if (b.scaresLeft > 0 && b.roarCooldown <= 0) {
        const bearGuardRadius = assistActive ? 165 : 145;
        for (const el of s.elephants) {
          if (el.state === 'fleeing' || el.state === 'hypnotized') continue;
          if (Math.hypot(el.x - b.x, el.y - b.y) <= bearGuardRadius) {
            b.scaresLeft -= 1;
            b.facingLeft = el.x < b.x;
            const roarDur = gameAudio.playBearRoar(() => {
              b.roarTimer = 0;
            });
            b.roarDuration = Math.max(0.7, roarDur);
            b.roarTimer = b.roarDuration;
            b.roarCooldown = b.roarDuration + 0.15;
            forceElephantRetreat(
              el,
              'වලහාට බය වුණා!',
              '#fde047',
              1.2,
              {cx: b.x, cy: b.y},
            );
            el.fleeStyle = 'startled';
            el.startledTimer = 1.65;
            el.earFlare = 1;
            triggerScreenShake(0.24, 6.2);
            gameAudio.playElephantTrumpet(true);
            gameAudio.playStampedeThud();
            s.shockwaves.push({
              x: b.x,
              y: b.y,
              radius: 14,
              maxRadius: bearGuardRadius,
              life: 0.42,
              maxLife: 0.42,
              color: '#f59e0b',
            });
            addFloatingText(
              b.x,
              b.y - 42,
              b.scaresLeft > 0 ? 'ග්‍රෝර්! 🐻 (තව 1)' : 'ග්‍රෝර්! 🐻',
              '#fbbf24',
              1.2,
            );
            syncHudSnapshot();
            break;
          }
        }
      }

      // After finishing the 2nd roar audio, turn & run off into the nearest jungle border!
      if (b.scaresLeft <= 0 && b.roarTimer <= 0) {
        b.fleeing = true;
        const dLeft = b.x;
        const dRight = canvasWidth - b.x;
        const dTop = b.y;
        const dBottom = canvasHeight - b.y;
        const minD = Math.min(dLeft, dRight, dTop, dBottom);
        let dirX = 0;
        let dirY = 0;
        if (minD === dLeft) {
          dirX = -1;
          dirY = (Math.random() - 0.5) * 0.3;
        } else if (minD === dRight) {
          dirX = 1;
          dirY = (Math.random() - 0.5) * 0.3;
        } else if (minD === dTop) {
          dirX = (Math.random() - 0.5) * 0.35;
          dirY = -1;
        } else {
          dirX = (Math.random() - 0.5) * 0.35;
          dirY = 1;
        }
        const len = Math.hypot(dirX, dirY) || 1;
        const fleeSpd = 240;
        b.fleeVx = (dirX / len) * fleeSpd;
        b.fleeVy = (dirY / len) * fleeSpd;
        b.facingLeft = b.fleeVx < 0;
        spawnDust(b.x, b.y + 10, 10, Math.atan2(-b.fleeVy, -b.fleeVx));
        addFloatingText(b.x, b.y - 30, 'වලහා කැලයට දිව්වා! 🐻', '#cbd5e1', 0.95);
        syncHudSnapshot();
      }
    }

    // Active සාටකේ countdown & Tusker terror / vanishing-tusks aura!
    if (p.satakeTimer > 0) {
      p.satakeTimer = Math.max(0, p.satakeTimer - dt);
      const satakeFearRadius = assistActive ? 168 : 148;
      for (const el of s.elephants) {
        if (
          el.kind !== 'tusker' ||
          el.tusksMissing ||
          el.state === 'fleeing' ||
          el.state === 'hypnotized'
        ) {
          continue;
        }
        const distToTusker = Math.hypot(el.x - p.x, el.y - p.y);
        if (distToTusker <= satakeFearRadius) {
          el.tusksMissing = true;
          s.tusksCollected += 2;
          forceElephantRetreat(
            el,
            'දළ අතුරුදන්!',
            '#fef08a',
            1.28,
            {cx: p.x, cy: p.y},
          );
          el.fleeStyle = 'startled';
          el.startledTimer = 1.65;
          el.earFlare = 1;
          triggerScreenShake(0.24, 6.5);
          gameAudio.playCartoonBoingHonk();

          // Ivory-gold tusk vanish sparkle burst & maroon shockwave
          s.shockwaves.push({
            x: el.x,
            y: el.y,
            radius: 14,
            maxRadius: 145,
            life: 0.45,
            maxLife: 0.45,
            color: '#f59e0b',
          });
          for (let k = 0; k < 20; k++) {
            const a = (k / 20) * Math.PI * 2;
            const spd = 75 + Math.random() * 135;
            const life = 0.45 + Math.random() * 0.35;
            s.particles.push({
              x: el.x + Math.cos(el.angle) * 24,
              y: el.y + Math.sin(el.angle) * 24,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd - 16,
              size: 3.4 + Math.random() * 2.6,
              life,
              maxLife: life,
              color: k % 2 === 0 ? '#fef9c3' : '#ef4444',
              kind: 'spark',
            });
          }
          addFloatingText(el.x, el.y - 64, '+2 දළ! 😱', '#fde047', 1.25);
          syncHudSnapshot();
        }
      }
      if (p.satakeTimer === 0) {
        addFloatingText(p.x, p.y - 42, 'සාටකේ අවසන්!', '#fca5a5', 1.0);
        syncHudSnapshot();
      }
    }

    const collectRadius = assistActive
      ? getConfig('pickupRadius') * 1.25
      : getConfig('pickupRadius');
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const pk = s.pickups[i];
      pk.bobPhase += dt * 4.5;
      pk.life -= dt;
      if (pk.life <= 0) {
        s.pickups.splice(i, 1);
        continue;
      }
      if (Math.hypot(p.x - pk.x, p.y - pk.y) <= collectRadius) {
        if (pk.kind === 'wedi') {
          if (s.firecrackers < maxWedi) {
            s.firecrackers += 1;
            addFloatingText(pk.x, pk.y - 26, '+1 Ali Wedi!', '#fde047', 1.05);
          } else {
            setGameState((prev) => ({...prev, score: prev.score + 50}));
            addFloatingText(pk.x, pk.y - 26, '+50 Full Pouch!', '#fde047', 1.0);
          }
          gameAudio.playPickupChime('wedi');
        } else if (pk.kind === 'mantra') {
          const maxMantra = getConfig('mantraMaxCharges');
          if (s.mantraCharges < maxMantra) {
            s.mantraCharges += 1;
            addFloatingText(
              pk.x,
              pk.y - 26,
              '+1 Ali Mantharaya!',
              '#5eead4',
              1.1,
            );
          } else {
            setGameState((prev) => ({...prev, score: prev.score + 75}));
            addFloatingText(pk.x, pk.y - 26, '+75 Mantra Max!', '#5eead4', 1.0);
          }
          gameAudio.playPickupChime('mantra');
        } else if (pk.kind === 'usb') {
          if (s.usbCount < maxUsbs) {
            s.usbCount += 1;
            s.bannerText = 'USB සූදානම් — පැල ළඟ ස්පීකරයට ගෙනියන්න!';
            s.bannerTimer = 2.6;
            addFloatingText(
              pk.x,
              pk.y - 28,
              'USB READY! -> HOUSE SPEAKER',
              '#22d3ee',
              1.15,
            );
          } else {
            setGameState((prev) => ({...prev, score: prev.score + 75}));
            addFloatingText(pk.x, pk.y - 28, '+75 USB Max!', '#22d3ee', 1.0);
          }
          gameAudio.playPickupChime('aliya');
        } else if (pk.kind === 'satake') {
          p.satakeDuration = 14;
          p.satakeTimer = 14;
          s.bannerText = 'සාටකේ පැළඳගත්තා! දළ ඇතුන් අසලට යන්න!';
          s.bannerTimer = 3.0;
          addFloatingText(
            pk.x,
            pk.y - 30,
            'සාටකේ සක්‍රියයි!',
            '#fca5a5',
            1.25,
          );
          s.shockwaves.push({
            x: pk.x,
            y: pk.y,
            radius: 12,
            maxRadius: 120,
            life: 0.42,
            maxLife: 0.42,
            color: '#dc2626',
          });
          gameAudio.playPickupChime('mantra');
          syncHudSnapshot();
        } else if (pk.kind === 'bear') {
          if (!p.carryingBear) {
            p.carryingBear = true;
            s.bannerText = 'වලහා අතට ගත්තා! B / Q / F ඔබා කැමති තැනක තබන්න!';
            s.bannerTimer = 3.2;
            addFloatingText(pk.x, pk.y - 30, 'වලහා ගත්තා! 🐻', '#fbbf24', 1.2);
            s.shockwaves.push({
              x: pk.x,
              y: pk.y,
              radius: 12,
              maxRadius: 110,
              life: 0.38,
              maxLife: 0.38,
              color: '#d97706',
            });
            gameAudio.playPickupChime('aliya');
            syncHudSnapshot();
          } else {
            setGameState((prev) => ({...prev, score: prev.score + 100}));
            addFloatingText(pk.x, pk.y - 26, '+100 🐻', '#fbbf24', 1.0);
            gameAudio.playCoinPickup();
          }
        }
        s.pickups.splice(i, 1);
      }
    }

    // House Dock Proximity: Plug USB into RGB Party Speaker -> Rest Torch & Carry Speaker!
    if (!p.carryingSpeaker && s.usbCount > 0) {
      const dockDist = Math.hypot(
        p.x - activeLayout.partySpeakerDock.x,
        p.y - activeLayout.partySpeakerDock.y,
      );
      const dockRadius = assistActive
        ? getConfig('partySpeakerDockRadius') * 1.2
        : getConfig('partySpeakerDockRadius');
      if (dockDist <= dockRadius) {
        s.usbCount -= 1;
        const dur = getConfig('partySpeakerDurationSec');
        p.carryingSpeaker = true;
        p.speakerTimer = dur;
        p.speakerDuration = dur;
        p.bassPulseCooldown = 0;
        p.bassPulseFlash = 0.36;
        p.waveTimer = 0;
        p.torchTrail = [];
        s.speakerPulseAccum = 0.25;

        gameAudio.playUsbPlugInChime();
        gameAudio.startPartySpeakerMusic(dur, p.renderAimAngle);

        s.shockwaves.push({
          x: activeLayout.partySpeakerDock.x,
          y: activeLayout.partySpeakerDock.y,
          radius: 16,
          maxRadius: 155,
          life: 0.52,
          maxLife: 0.52,
          color: '#e879f9',
        });
        s.shockwaves.push({
          x: activeLayout.restedTorchSpot.x,
          y: activeLayout.restedTorchSpot.y,
          radius: 10,
          maxRadius: 72,
          life: 0.4,
          maxLife: 0.4,
          color: '#fbbf24',
        });

        s.bannerText = 'RGB ස්පීකරය ක්‍රියාත්මකයි! අලින් දෙසට යොමු කරන්න!';
        s.bannerTimer = 2.6;
        addFloatingText(
          activeLayout.partySpeakerDock.x,
          activeLayout.partySpeakerDock.y - 38,
          'TORCH RESTED • PARTY SPEAKER ON!',
          '#e879f9',
          1.15,
        );
      }
    }

    // Active RGB Party Speaker Carry Timer, Beat Particles, Battery Depletion & Manual Return to Hut
    if (p.carryingSpeaker) {
      if (p.bassPulseCooldown > 0) {
        p.bassPulseCooldown = Math.max(0, p.bassPulseCooldown - dt);
      }
      if (p.bassPulseFlash > 0) {
        p.bassPulseFlash = Math.max(0, p.bassPulseFlash - dt);
      }

      if (p.speakerTimer > 0) {
        p.speakerTimer = Math.max(0, p.speakerTimer - dt);

        s.speakerPulseAccum += dt;
        if (s.speakerPulseAccum >= 0.24) {
          s.speakerPulseAccum = 0;
          const symbols = ['♪', '♫', '♬'];
          const halfCone =
            ((getConfig('partySpeakerConeDeg') * Math.PI) / 180) * 0.5;
          const noteAngle =
            p.renderAimAngle + (Math.random() - 0.5) * halfCone * 1.45;
          const noteSpd = 125 + Math.random() * 75;
          s.musicNotes.push({
            x: p.x + Math.cos(p.renderAimAngle) * 34,
            y: p.y + Math.sin(p.renderAimAngle) * 34 - 8,
            vx: Math.cos(noteAngle) * noteSpd,
            vy: Math.sin(noteAngle) * noteSpd - 16,
            life: 0.85,
            maxLife: 0.85,
            symbol: symbols[Math.floor(Math.random() * symbols.length)],
            color: sampleRgbCycle(s.time, Math.random() * 2.5, 1),
          });
        }

        // Battery just died -> turn off music & front RGB effects, plunge into darkness until player returns to hut!
        if (p.speakerTimer <= 0) {
          p.speakerTimer = 0;
          p.bassPulseCooldown = 0;
          p.bassPulseFlash = 0;
          gameAudio.stopPartySpeakerMusic();
          gameAudio.playErrorBuzz();
          triggerHaptic([55, 30, 55]);
          s.bannerText = '🔋 ස්පීකරයේ බැටරි ඉවරයි! පැල ළඟට ගොස් පන්දම ගන්න!';
          s.bannerTimer = 4.2;
          addFloatingText(
            p.x,
            p.y - 44,
            'බැටරි ඉවරයි! 🔋 පන්දම ගන්න!',
            '#fca5a5',
            1.15,
          );
          syncHudSnapshot();
        }
      } else {
        // Dead JBL speaker in hand: player must walk back to the rested Pandama / speaker dock to swap!
        const returnRadius = assistActive
          ? getConfig('partySpeakerDockRadius') * 1.3
          : getConfig('partySpeakerDockRadius') * 1.1;
        const distTorchSpot = Math.hypot(
          p.x - activeLayout.restedTorchSpot.x,
          p.y - activeLayout.restedTorchSpot.y,
        );
        const distDockSpot = Math.hypot(
          p.x - activeLayout.partySpeakerDock.x,
          p.y - activeLayout.partySpeakerDock.y,
        );
        if (distTorchSpot <= returnRadius || distDockSpot <= returnRadius) {
          p.carryingSpeaker = false;
          p.speakerTimer = 0;
          p.bassPulseCooldown = 0;
          p.bassPulseFlash = 0;
          p.fuel = Math.max(
            p.fuel,
            maxFuel * getConfig('partySpeakerReturnMinFuelRatio'),
          );
          gameAudio.playSpeakerReturnChime();
          s.shockwaves.push({
            x: activeLayout.partySpeakerDock.x,
            y: activeLayout.partySpeakerDock.y,
            radius: 14,
            maxRadius: 110,
            life: 0.45,
            maxLife: 0.45,
            color: '#22d3ee',
          });
          s.shockwaves.push({
            x: activeLayout.restedTorchSpot.x,
            y: activeLayout.restedTorchSpot.y,
            radius: 12,
            maxRadius: 95,
            life: 0.45,
            maxLife: 0.45,
            color: '#fbbf24',
          });
          s.bannerText = '🔥 පන්දම ආපසු ගත්තා!';
          s.bannerTimer = 1.8;
          addFloatingText(p.x, p.y - 42, 'පන්දම ආපසු ගත්තා! 🔥', '#fde047', 1.15);
          syncHudSnapshot();
        }
      }
    }

    // 7. Thrown Ali Wedi Projectiles
    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      const pr = s.projectiles[i];
      pr.elapsed += dt;
      pr.spin += dt * 11;
      const frac = clamp(pr.elapsed / Math.max(0.1, pr.fuseSec), 0, 1);
      // Fast arc onto ground over first 60% of fuse, then sizzles on ground
      const travelFrac = clamp(frac / 0.65, 0, 1);
      pr.x = pr.startX + (pr.targetX - pr.startX) * travelFrac;
      pr.y = pr.startY + (pr.targetY - pr.startY) * travelFrac;

      pr.sparkAccum += dt * 26;
      while (pr.sparkAccum >= 1) {
        pr.sparkAccum -= 1;
        spawnEmbers(pr.x, pr.y - 6, 1, -Math.PI / 2, Math.PI * 1.5, 35, 95);
      }

      if (pr.elapsed >= pr.fuseSec) {
        detonateFirecracker(pr.x, pr.y);
        s.projectiles.splice(i, 1);
      }
    }

    // 8. Wave Spawning & Progression
    const levelWaves = levelCfg.waves;
    const totalWavesInLevel = levelWaves.length;
    const waveDef =
      levelWaves[clamp(s.wave - 1, 0, totalWavesInLevel - 1)];

    if (s.interWaveTimer > 0) {
      s.interWaveTimer -= dt;
      if (s.interWaveTimer <= 0) {
        const nextWave = s.wave + 1;
        s.wave = nextWave;
        s.spawnQueue = buildSpawnQueue(levelCfg, nextWave);
        s.spawnTimer = 0.8;
        const nextDef = levelWaves[nextWave - 1];
        s.bannerText = `රැල්ල ${nextWave} — ${levelCfg.name}`;
        s.bannerTimer = 2.6;
        syncHudSnapshot();
      }
    } else {
      const activeThreats = s.elephants.filter(
        (e) => e.state !== 'fleeing' && e.state !== 'hypnotized',
      ).length;
      if (s.spawnQueue.length > 0) {
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0 && activeThreats < waveDef.maxSimultaneous) {
          const nextKind = s.spawnQueue.shift();
          if (nextKind) {
            spawnElephant(nextKind);
            if (nextKind === 'tusker') {
              addFloatingText(
                canvasWidth / 2,
                130,
                'ROGUE TUSKER APPROACHING!',
                '#fb7185',
                1.2,
              );
              gameAudio.playElephantStomp();
            }
          }
          s.spawnTimer =
            waveDef.spawnIntervalSec * (0.85 + Math.random() * 0.3);
        }
      } else if (activeThreats === 0 && s.elephants.length === 0) {
        // Wave completely cleared!
        if (s.wave >= totalWavesInLevel) {
          // Final wave of this map survived -> LEVEL_COMPLETE (Level 1/2) or VICTORY (final Level 3)!
          setGameState((prev) => ({
            ...prev,
            status: s.level >= totalLevels ? 'VICTORY' : 'LEVEL_COMPLETE',
          }));
          syncHudSnapshot();
          return;
        } else {
          // Enter 3.5s inter-wave breather
          s.interWaveTimer = getConfig('interWavePauseSec');
          s.bannerText = `රැල්ල ${s.wave} ජයගත්තා! +${waveDef.bonusPickupsAfter} අලි වෙඩි`;
          s.bannerTimer = s.interWaveTimer;
          s.cropHealth = Math.min(
            getConfig('maxCropHealth'),
            s.cropHealth + getConfig('waveClearCropHeal'),
          );
          spawnBonusPickups(waveDef.bonusPickupsAfter);
          gameAudio.playLevelUpStinger();
          addFloatingText(
            activeLayout.campfire.x,
            activeLayout.campfire.y - 50,
            'BONUS ALI WEDI DROPPED!',
            '#fde047',
            1.1,
          );
        }
      }
    }

    // 9. Update Elephants & Crop Trampling
    for (const c of s.crops) {
      c.underAttack = false;
      if (c.shakeTimer > 0) c.shakeTimer = Math.max(0, c.shakeTimer - dt);
    }

    if (s.damageSoundCooldown > 0) s.damageSoundCooldown -= dt;
    let totalCropDamageThisTick = 0;

    const passiveRange = getConfig('torchPassiveRange');
    const passiveFear = getConfig('torchPassiveFearPerSec');
    const fearDecay = getConfig('elephantFearDecayPerSec');
    const homeCenter = activeLayout.homeCenter;
    const speakerRange =
      getConfig('partySpeakerRange') * (assistActive ? 1.15 : 1);
    const speakerHalfConeRad =
      ((getConfig('partySpeakerConeDeg') * Math.PI) / 180) * 0.5;
    let hasElephantInSpeakerCone = false;
    const mantraRange = getConfig('mantraRange') * (assistActive ? 1.2 : 1);
    let nearestMantraTargetId: number | null = null;
    let nearestMantraDist = Infinity;

    for (let i = s.elephants.length - 1; i >= 0; i--) {
      const el = s.elephants[i];
      if (!el) continue;
      if (el.hitFlash > 0) el.hitFlash = Math.max(0, el.hitFlash - dt);
      if (el.earFlare > 0) el.earFlare = Math.max(0, el.earFlare - dt * 1.4);
      if (el.stunTimer > 0) el.stunTimer = Math.max(0, el.stunTimer - dt);
      if (el.startledTimer > 0) el.startledTimer = Math.max(0, el.startledTimer - dt);
      if (el.trampleSoundCooldown > 0) el.trampleSoundCooldown -= dt;

      if (el.state === 'hypnotized') {
        el.hypnoPhase += dt * 14;

        if (el.hypnoOnsetTimer > 0) {
          // ~0.46s funny trance-onset freeze, squash-and-stretch pop, head-shake & ear flap
          el.hypnoOnsetTimer = Math.max(0, el.hypnoOnsetTimer - dt);
          el.vx *= Math.exp(-16 * dt);
          el.vy *= Math.exp(-16 * dt);
          el.x += el.vx * dt;
          el.y += el.vy * dt;
          el.earFlare = 0.55 + 0.45 * Math.abs(Math.sin(el.hypnoPhase * 2.1));

          if (Math.random() < dt * 22 && s.particles.length < 280) {
            const a = Math.random() * Math.PI * 2;
            s.particles.push({
              x: el.x + Math.cos(a) * 28,
              y: el.y + Math.sin(a) * 22,
              vx: Math.cos(a) * 45,
              vy: Math.sin(a) * 45 - 24,
              size: 3.2,
              life: 0.4,
              maxLife: 0.4,
              color: Math.random() < 0.5 ? '#5eead4' : '#fde047',
              kind: 'spark',
            });
          }

          if (el.hypnoOnsetTimer === 0) {
            spawnDust(el.x, el.y, 10, el.angle + Math.PI);
            gameAudio.playCartoonBoingHonk();
          }
          continue;
        }

        // Active multi-elephant chasing stampede AI (~4s rampage or up to 3-4 incoming elephants)
        const hypSpd = getConfig('mantraHypnotizedSpeed');
        if (!el.hypnoExiting) {
          el.hypnoRampageTimer -= dt;
          let chaseTarget: ElephantEntity | null = null;
          let bestChaseDist = Infinity;
          for (const other of s.elephants) {
            if (
              other.id === el.id ||
              other.state === 'fleeing' ||
              other.state === 'hypnotized'
            ) {
              continue;
            }
            const cd = Math.hypot(other.x - el.x, other.y - el.y);
            if (cd < bestChaseDist) {
              bestChaseDist = cd;
              chaseTarget = other;
            }
          }

          if (
            chaseTarget &&
            el.hypnoChasedCount < el.hypnoMaxChases &&
            el.hypnoRampageTimer > 0
          ) {
            const desiredAngle = Math.atan2(
              chaseTarget.y - el.y,
              chaseTarget.x - el.x,
            );
            el.angle = approachAngle(el.angle, desiredAngle, 9.5, dt);
            const turboSpd = hypSpd * 1.08;
            el.vx = approach(el.vx, Math.cos(el.angle) * turboSpd, 10.5, dt);
            el.vy = approach(el.vy, Math.sin(el.angle) * turboSpd, 10.5, dt);
            el.x = clamp(el.x + el.vx * dt, 70, canvasWidth - 70);
            el.y = clamp(el.y + el.vy * dt, 70, canvasHeight - 70);
            el.walkPhase += dt * 19;
          } else {
            el.hypnoExiting = true;
            const exit = computeJungleExit(el.x, el.y, {
              cx: homeCenter.cx,
              cy: homeCenter.cy,
            });
            el.exitX = exit.exitX;
            el.exitY = exit.exitY;
            if (el.hypnoChasedCount > 0) {
              addFloatingText(el.x, el.y - 46, 'WOOHOO~!', '#5eead4', 1.05);
            }
          }
        }

        if (el.hypnoExiting) {
          const dx = el.exitX - el.x;
          const dy = el.exitY - el.y;
          const dist = Math.hypot(dx, dy) || 1;
          const desiredAngle = Math.atan2(dy, dx);
          el.angle = approachAngle(el.angle, desiredAngle, 10, dt);
          el.vx = approach(el.vx, (dx / dist) * hypSpd, 9, dt);
          el.vy = approach(el.vy, (dy / dist) * hypSpd, 9, dt);
          el.x += el.vx * dt;
          el.y += el.vy * dt;
          el.walkPhase += dt * 18;
        }

        // Trails of dust puffs + glowing cyan-gold sparkles
        if (Math.random() < dt * 28) {
          spawnDust(el.x, el.y, 1, el.angle + Math.PI);
          if (s.particles.length < 280) {
            s.particles.push({
              x: el.x + (Math.random() - 0.5) * 32,
              y: el.y + (Math.random() - 0.5) * 28,
              vx: -el.vx * 0.22 + (Math.random() - 0.5) * 44,
              vy: -el.vy * 0.22 + (Math.random() - 0.5) * 44 - 16,
              size: 3.4 + Math.random() * 2.2,
              life: 0.45,
              maxLife: 0.45,
              color: Math.random() < 0.5 ? '#2dd4bf' : '#fde047',
              kind: 'spark',
            });
          }
        }

        // Stampede bump/sweep: startled hop + cartoon boing/honk/scurry + frantic scramble!
        const bumpRadius = Math.min(
          getConfig('mantraStampedeRadius'),
          el.kind === 'tusker' ? 128 : 114,
        );
        const startledLines = ['!!', 'YIKES!', 'RUN!', 'EEK!'];
        for (const other of s.elephants) {
          if (
            other.id === el.id ||
            other.state === 'fleeing' ||
            other.state === 'hypnotized'
          ) {
            continue;
          }
          if (Math.hypot(other.x - el.x, other.y - el.y) <= bumpRadius) {
            el.hypnoChasedCount += 1;
            el.hitFlash = 0.22;
            el.earFlare = 1.0;

            other.fleeStyle = 'startled';
            other.startledTimer = 1.65;
            other.hitFlash = 0.35;
            other.earFlare = 1.25;

            const rx = other.x - el.x;
            const ry = other.y - el.y;
            const rLen = Math.hypot(rx, ry) || 1;
            other.vx = (rx / rLen) * 260;
            other.vy = (ry / rLen) * 260;

            s.shockwaves.push({
              x: other.x,
              y: other.y,
              radius: 12,
              maxRadius: 98,
              life: 0.38,
              maxLife: 0.38,
              color: '#5eead4',
            });
            triggerScreenShake(0.18, 5.5);
            gameAudio.playCartoonBoingHonk();
            gameAudio.playStampedeThud();

            const exclaim =
              startledLines[
                (el.hypnoChasedCount + other.id) % startledLines.length
              ];
            forceElephantRetreat(
              other,
              exclaim,
              '#fde047',
              1.18,
              {cx: homeCenter.cx, cy: homeCenter.cy},
            );
          }
        }

        if (
          el.hypnoExiting &&
          (el.x < -120 ||
            el.x > canvasWidth + 120 ||
            el.y < -115 ||
            el.y > canvasHeight + 120)
        ) {
          s.elephants.splice(i, 1);
        }
        continue;
      }

      if (el.state === 'fleeing') {
        const baseFleeSpd =
          el.kind === 'tusker'
            ? getConfig('tuskerFleeSpeed')
            : getConfig('regularElephantFleeSpeed');
        const fleeSpd =
          el.fleeStyle === 'startled'
            ? baseFleeSpd * (el.startledTimer > 0 ? 1.38 : 1.18)
            : baseFleeSpd;
        const dx = el.exitX - el.x;
        const dy = el.exitY - el.y;
        const dist = Math.hypot(dx, dy) || 1;
        el.angle = Math.atan2(dy, dx);
        el.vx = approach(el.vx, (dx / dist) * fleeSpd, 8.5, dt);
        el.vy = approach(el.vy, (dy / dist) * fleeSpd, 8.5, dt);
        el.x += el.vx * dt;
        el.y += el.vy * dt;
        el.walkPhase += dt * (el.fleeStyle === 'startled' ? 19 : 11);

        if (el.fleeStyle === 'startled' && el.startledTimer > 0) {
          el.earFlare = Math.max(el.earFlare, 0.72);
        }

        if (Math.random() < dt * (el.fleeStyle === 'startled' ? 16 : 7)) {
          spawnDust(el.x, el.y, 1, el.angle + Math.PI);
        }

        if (
          el.x < -110 ||
          el.x > canvasWidth + 110 ||
          el.y < -100 ||
          el.y > canvasHeight + 110
        ) {
          s.elephants.splice(i, 1);
        }
        continue;
      }

      // Track nearest eligible elephant for Ali Mantharaya prompt
      const distPlayer = Math.hypot(el.x - p.x, el.y - p.y);
      if (distPlayer <= mantraRange && distPlayer < nearestMantraDist) {
        nearestMantraDist = distPlayer;
        nearestMantraTargetId = el.id;
      }

      // Directional & range-limited RGB Party Speaker Sonic Blast (only when battery > 0) OR close Pandama torch fear
      let hitBySpeaker = false;
      if (p.carryingSpeaker && p.speakerTimer > 0) {
        const sdx = el.x - p.x;
        const sdy = el.y - p.y;
        const bodyBonus = el.kind === 'tusker' ? 28 : 20;
        const angleDiff = Math.abs(
          normalizeAngle(Math.atan2(sdy, sdx) - p.renderAimAngle),
        );
        if (distPlayer <= speakerRange + bodyBonus && angleDiff <= speakerHalfConeRad) {
          hitBySpeaker = true;
          hasElephantInSpeakerCone = true;
          const fearRate =
            getConfig('partySpeakerFearPerSec') *
            (el.kind === 'tusker' ? 1.35 : 1.0);
          applyFearToElephant(
            el,
            fearRate * dt,
            p.x,
            p.y,
            (el.kind === 'tusker' ? 20 : 32) * dt,
            0,
            'Speaker Blast!',
            '#67e8f9',
          );
          if (Math.random() < dt * 18 && s.particles.length < 280) {
            const pa = Math.random() * Math.PI * 2;
            s.particles.push({
              x: el.x + Math.cos(pa) * 26,
              y: el.y + Math.sin(pa) * 20,
              vx: Math.cos(pa) * 65,
              vy: Math.sin(pa) * 65 - 15,
              size: 3.2 + Math.random() * 2,
              life: 0.34,
              maxLife: 0.34,
              color: sampleRgbCycle(s.time, el.id * 0.7 + Math.random(), 1),
              kind: 'spark',
            });
          }
          if ((el.state as string) === 'fleeing') continue;
        }
      } else if (p.fuel > 2 && distPlayer < passiveRange) {
        applyFearToElephant(el, passiveFear * dt, p.x, p.y, 0, 0);
        if ((el.state as string) === 'fleeing') continue;
      }

      if (!hitBySpeaker && el.fear > 0) {
        el.fear = Math.max(0, el.fear - fearDecay * dt);
      }

      // Move toward target crop patch or trample it
      const crop = s.crops[el.targetCropIndex] ?? s.crops[0];
      const cdx = crop.x - el.x;
      const cdy = crop.y - el.y;
      const cDist = Math.hypot(cdx, cdy);
      const trampleRadius = el.kind === 'tusker' ? 86 : 76;

      if (el.stunTimer > 0) {
        el.vx *= Math.exp(-6 * dt);
        el.vy *= Math.exp(-6 * dt);
        el.x += el.vx * dt;
        el.y += el.vy * dt;
      } else if (cDist > trampleRadius) {
        el.state = 'approaching';
        const baseSpd =
          (el.kind === 'tusker'
            ? getConfig('tuskerSpeed')
            : getConfig('regularElephantSpeed')) *
          levelCfg.elephantSpeedMultiplier;
        const spd = assistActive ? baseSpd * 0.85 : baseSpd;
        const desiredAngle = Math.atan2(cdy, cdx);
        const angleDiff = normalizeAngle(desiredAngle - el.angle);
        el.angle += angleDiff * Math.min(1, dt * 4.5);

        el.vx = approach(el.vx, Math.cos(el.angle) * spd, 5, dt);
        el.vy = approach(el.vy, Math.sin(el.angle) * spd, 5, dt);
        el.x += el.vx * dt;
        el.y += el.vy * dt;
        if (levelCfg.hasLakeWater && el.x < 1065) {
          el.y = Math.max(el.y, getLakesideShoreY(el.x) + 14);
        }
        el.walkPhase += dt * (el.kind === 'tusker' ? 4.4 : 5.4);

        // Rogue Tusker heavy stomp tremors
        if (el.kind === 'tusker') {
          el.stompTimer -= dt;
          if (el.stompTimer <= 0) {
            el.stompTimer = 1.15;
            triggerScreenShake(0.14, 3.2);
            gameAudio.playElephantStomp();
            spawnDust(el.x, el.y, 3, el.angle + Math.PI);
          }
        }
      } else {
        // Trampling crop patch!
        el.state = 'trampling';
        el.vx *= Math.exp(-9 * dt);
        el.vy *= Math.exp(-9 * dt);
        el.x += el.vx * dt;
        el.y += el.vy * dt;
        el.walkPhase += dt * 7;

        crop.underAttack = true;
        crop.shakeTimer = 0.25;

        const baseDmg =
          el.kind === 'tusker'
            ? getConfig('tuskerDamagePerSec')
            : getConfig('regularElephantDamagePerSec');
        const dmg = assistActive ? baseDmg * 0.8 : baseDmg;
        totalCropDamageThisTick += dmg * dt;

        if (el.trampleSoundCooldown <= 0) {
          el.trampleSoundCooldown = 0.9;
          spawnCropLeaves(crop.x, crop.y, 4);
          if (s.damageSoundCooldown <= 0) {
            s.damageSoundCooldown = 1.05;
            gameAudio.playGeneralDamage();
            gameAudio.playMeleePunch();
          }
        }
      }

      // Soft separation between elephants so they don't stack identically
      for (let j = i - 1; j >= 0; j--) {
        const other = s.elephants[j];
        if (other.state === 'fleeing' || other.state === 'hypnotized') continue;
        const sdx = el.x - other.x;
        const sdy = el.y - other.y;
        const sd = Math.hypot(sdx, sdy);
        const minSep = 74;
        if (sd < minSep && sd > 0.01) {
          const pushAmt = ((minSep - sd) / minSep) * 40 * dt;
          el.x += (sdx / sd) * pushAmt;
          el.y += (sdy / sd) * pushAmt;
          other.x -= (sdx / sd) * pushAmt;
          other.y -= (sdy / sd) * pushAmt;
        }
      }
    }

    if (p.carryingSpeaker && p.speakerTimer > 0) {
      gameAudio.updatePartySpeakerAudio(p.renderAimAngle, hasElephantInSpeakerCone);
    }

    s.mantraTargetId = nearestMantraTargetId;

    if (totalCropDamageThisTick > 0) {
      s.cropHealth = Math.max(0, s.cropHealth - totalCropDamageThisTick);
      s.damageAlertPulse = Math.min(1, s.damageAlertPulse + dt * 4);
      if (s.cropHealth <= 0) {
        s.cropHealth = 0;
        setGameState((prev) => ({
          ...prev,
          status: 'GAME_OVER',
        }));
        syncHudSnapshot();
        return;
      }
    } else {
      s.damageAlertPulse = Math.max(0, s.damageAlertPulse - dt * 2.5);
    }

    // 10. Particles, Shockwaves, Flashes, Popups, Timers
    if (s.comboTimer > 0) {
      s.comboTimer = Math.max(0, s.comboTimer - dt);
      if (s.comboTimer === 0) s.comboCount = 0;
    }
    if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);
    if (s.shakeTime > 0) {
      s.shakeTime = Math.max(0, s.shakeTime - dt);
      if (s.shakeTime === 0) s.shakeMag = 0;
    }

    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'ember') {
        pt.vx *= Math.exp(-2.8 * dt);
        pt.vy *= Math.exp(-2.2 * dt);
        pt.vy -= 18 * dt;
      } else if (pt.kind === 'smoke' || pt.kind === 'dust') {
        pt.vx *= Math.exp(-3.5 * dt);
        pt.vy *= Math.exp(-3.5 * dt);
        pt.size += 12 * dt;
      } else if (pt.kind === 'leaf') {
        pt.vy += 60 * dt;
      }
      pt.life -= dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }

    for (let i = s.shockwaves.length - 1; i >= 0; i--) {
      const sw = s.shockwaves[i];
      sw.life -= dt;
      const prog = 1 - sw.life / Math.max(0.05, sw.maxLife);
      sw.radius = 12 + (sw.maxRadius - 12) * (1 - Math.pow(1 - prog, 3));
      if (sw.life <= 0) s.shockwaves.splice(i, 1);
    }

    for (let i = s.flashes.length - 1; i >= 0; i--) {
      s.flashes[i].life -= dt;
      if (s.flashes[i].life <= 0) s.flashes.splice(i, 1);
    }

    for (let i = s.musicNotes.length - 1; i >= 0; i--) {
      const mn = s.musicNotes[i];
      mn.x += mn.vx * dt;
      mn.y += mn.vy * dt;
      mn.life -= dt;
      if (mn.life <= 0) s.musicNotes.splice(i, 1);
    }

    for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
      const ft = s.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.vy *= Math.exp(-2 * dt);
      ft.life -= dt;
      if (ft.life <= 0) s.floatingTexts.splice(i, 1);
    }

    // Throttled HUD React sync (~12 Hz)
    s.hudSyncTimer += dt;
    if (s.hudSyncTimer >= 0.08) {
      s.hudSyncTimer = 0;
      syncHudSnapshot();
    }
  };

  // --- RENDERING ---
  const draw = (ctx: CanvasRenderingContext2D) => {
    prepareCanvas(ctx, canvasWidth, canvasHeight);
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const s = simRef.current;
    const levelCfg = getLevelConfig(s.level);
    const activeLayout = levelCfg.layout;
    const p = s.player;
    const now = s.time;

    // Micro screen shake offset
    const shakeX =
      s.shakeTime > 0 ? (Math.random() - 0.5) * 2 * s.shakeMag : 0;
    const shakeY =
      s.shakeTime > 0 ? (Math.random() - 0.5) * 2 * s.shakeMag : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Background: Active Level Map Backdrop
    drawBackground(
      ctx,
      assets[levelCfg.bgAssetKey],
      canvasWidth,
      canvasHeight,
      '#141c24',
    );

    // 1b. Moonlit Tank Lake Ripples & Shimmer on Level 2 (Lakeside Paddy)
    if (levelCfg.hasLakeWater) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let rIdx = 0; rIdx < 16; rIdx++) {
        const rx = 68 + ((rIdx * 137) % 910);
        const shore = getLakesideShoreY(rx);
        const maxRy = shore - 32;
        if (maxRy <= 28) continue;
        const ry = 28 + ((rIdx * 79) % Math.max(24, maxRy - 28));
        const shimmer = 0.14 + 0.16 * Math.sin(now * 2.1 + rIdx * 1.3);
        const waveLen = 24 + Math.sin(now * 1.4 + rIdx) * 8;
        ctx.strokeStyle = `rgba(147, 197, 253, ${shimmer})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(rx - waveLen * 0.5, ry);
        ctx.quadraticCurveTo(rx, ry - 3 * Math.sin(now * 2 + rIdx), rx + waveLen * 0.5, ry);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Campfire Refuel Ring Indicator (underneath structures/player)
    const refuelRadius = assistOnRef.current
      ? getConfig('campfireRefuelRadius') * 1.25
      : getConfig('campfireRefuelRadius');
    const lowFuel = p.fuel <= getConfig('maxTorchFuel') * 0.25;
    const ringPulse = 0.5 + 0.5 * Math.sin(now * (lowFuel ? 7 : 3));

    ctx.save();
    ctx.beginPath();
    ctx.arc(
      activeLayout.campfire.x,
      activeLayout.campfire.y,
      Math.max(1, refuelRadius),
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = p.isRefueling
      ? 'rgba(255, 190, 60, 0.16)'
      : lowFuel
        ? `rgba(255, 165, 30, ${0.08 + ringPulse * 0.14})`
        : 'rgba(255, 165, 40, 0.06)';
    ctx.fill();
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = p.isRefueling ? 3 : lowFuel ? 2.5 : 1.5;
    ctx.strokeStyle = p.isRefueling
      ? 'rgba(253, 224, 71, 0.85)'
      : lowFuel
        ? `rgba(251, 191, 36, ${0.45 + ringPulse * 0.5})`
        : 'rgba(251, 191, 36, 0.28)';
    ctx.stroke();
    ctx.restore();

    // 3. Defended Crop Patches (Paddy & Banana)
    const cropW = activeLayout.cropDrawWidth ?? getConfig('assetCropWidth');
    const cropH = activeLayout.cropDrawHeight ?? getConfig('assetCropHeight');
    const cropHealthFrac = clamp(
      s.cropHealth / Math.max(1, getConfig('maxCropHealth')),
      0,
      1,
    );

    for (const crop of s.crops) {
      const cShakeX =
        crop.shakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0;
      const cShakeY =
        crop.shakeTimer > 0 ? (Math.random() - 0.5) * 6 : 0;

      ctx.save();
      ctx.translate(crop.x + cShakeX, crop.y + cShakeY);
      // Soft ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 6, Math.max(1, cropW * 0.5), Math.max(1, cropH * 0.48), 0, 0, Math.PI * 2);
      ctx.fill();

      drawAsset(
        ctx,
        assets['crop'],
        -cropW / 2,
        -cropH / 2,
        cropW,
        cropH,
        (fctx) => {
          fctx.fillStyle = '#3f2e1d';
          fctx.fillRect(-cropW / 2, -cropH / 2, cropW, cropH);
          fctx.fillStyle = '#22c55e';
          fctx.fillRect(-cropW * 0.4, -cropH * 0.4, cropW * 0.8, cropH * 0.8);
        },
      );

      // Subtle wilting tint when crop health drops below 50%
      if (cropHealthFrac < 0.5) {
        ctx.fillStyle = `rgba(45, 22, 12, ${(0.5 - cropHealthFrac) * 0.65})`;
        ctx.fillRect(-cropW / 2, -cropH / 2, cropW, cropH);
      }
      ctx.restore();
    }

    // 4. Pela Watch-Hut Landmark
    const pelaW = getConfig('assetPelaWidth');
    const pelaH = getConfig('assetPelaHeight');
    ctx.save();
    ctx.translate(activeLayout.pelaHut.x, activeLayout.pelaHut.y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(4, 10, Math.max(1, pelaW * 0.52), Math.max(1, pelaH * 0.48), 0, 0, Math.PI * 2);
    ctx.fill();
    drawAsset(
      ctx,
      assets['pela'],
      -pelaW / 2,
      -pelaH / 2,
      pelaW,
      pelaH,
      (fctx) => {
        fctx.fillStyle = '#92400e';
        fctx.fillRect(-pelaW / 2, -pelaH / 2, pelaW, pelaH);
      },
    );
    ctx.restore();

    // 5. Campfire & Oil Pot Refueling Station
    const campW = getConfig('assetCampfireWidth');
    const campH = getConfig('assetCampfireHeight');
    ctx.save();
    ctx.translate(activeLayout.campfire.x, activeLayout.campfire.y);
    drawAsset(
      ctx,
      assets['campfire'],
      -campW / 2,
      -campH / 2,
      campW,
      campH,
      (fctx) => {
        fctx.fillStyle = '#78716c';
        fctx.beginPath();
        fctx.arc(-16, 0, 26, 0, Math.PI * 2);
        fctx.fill();
        fctx.fillStyle = '#ea580c';
        fctx.beginPath();
        fctx.arc(28, 2, 18, 0, Math.PI * 2);
        fctx.fill();
      },
    );
    // Live animated campfire flame tongues on the logs
    const flk = Math.sin(now * 16) * 2.5 + Math.cos(now * 23) * 1.5;
    const fx = activeLayout.campfire.lightOffsetX;
    const fy = activeLayout.campfire.lightOffsetY;
    const fireGrad = ctx.createRadialGradient(
      fx,
      fy,
      2,
      fx,
      fy,
      Math.max(4, 22 + flk),
    );
    fireGrad.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
    fireGrad.addColorStop(0.5, 'rgba(255, 145, 20, 0.85)');
    fireGrad.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.arc(fx, fy, Math.max(2, 22 + flk), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5b. RGB Party Speaker Stationed Near House OR Rested Pandama Torch While Carrying Speaker
    const dockPos = activeLayout.partySpeakerDock;
    const dockSpkW = getConfig('assetRgbSpeakerDockWidth');
    const dockSpkH = getConfig('assetRgbSpeakerDockHeight');

    if (!p.carryingSpeaker) {
      // Docked upright RGB Party Speaker tower beside the Pela watch-hut / campfire
      ctx.save();
      ctx.translate(dockPos.x, dockPos.y);

      // Subtle cycling RGB LED base ring around the standing tower base
      const ringPulse = 0.5 + 0.5 * Math.sin(now * 4.5);
      const usbBeacon = s.usbCount > 0;
      ctx.strokeStyle = sampleRgbCycle(
        now,
        0,
        usbBeacon ? 0.68 + ringPulse * 0.32 : 0.36 + ringPulse * 0.24,
      );
      ctx.lineWidth = usbBeacon ? 3.5 : 2;
      ctx.beginPath();
      ctx.ellipse(
        0,
        dockSpkH * 0.38,
        Math.max(4, (usbBeacon ? 36 : 28) + ringPulse * (usbBeacon ? 7 : 3)),
        Math.max(4, (usbBeacon ? 18 : 14) + ringPulse * (usbBeacon ? 3.5 : 1.5)),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();

      // Ground shadow under upright speaker base
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.ellipse(
        1,
        dockSpkH * 0.42,
        Math.max(1, dockSpkW * 0.58),
        11,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      // Soft ambient RGB glow behind upright speaker woofer rings
      const dockGlow = ctx.createRadialGradient(3, 4, 3, 3, 4, 44);
      dockGlow.addColorStop(0, sampleRgbCycle(now, 0.5, usbBeacon ? 0.48 : 0.24));
      dockGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = dockGlow;
      ctx.beginPath();
      ctx.arc(3, 4, 44, 0, Math.PI * 2);
      ctx.fill();

      drawAsset(
        ctx,
        assets['rgbSpeaker'],
        -dockSpkW / 2,
        -dockSpkH / 2,
        dockSpkW,
        dockSpkH,
        (fctx) => {
          fctx.fillStyle = '#1e293b';
          fctx.fillRect(-dockSpkW / 2, -dockSpkH / 2, dockSpkW, dockSpkH);
          fctx.strokeStyle = '#22d3ee';
          fctx.lineWidth = 3;
          fctx.strokeRect(-dockSpkW / 2, -dockSpkH / 2, dockSpkW, dockSpkH);
        },
      );
      ctx.restore();
    } else {
      // Empty dock pad marker while player carries the RGB Party Speaker
      ctx.save();
      ctx.translate(dockPos.x, dockPos.y);
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 26, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Lit Pandama torch resting upright at the house campfire spot
      drawRestedPandamaTorch(
        ctx,
        activeLayout.restedTorchSpot.x,
        activeLayout.restedTorchSpot.y,
        now,
      );
    }

    // 6. Collectible Pickups (Ali Wedi, Ali Mantharaya Scroll, USB Flash Drive)
    const wediW = getConfig('assetFirecrackerWidth');
    const wediH = getConfig('assetFirecrackerHeight');
    const penW = getConfig('assetPenDriveWidth');
    const penH = getConfig('assetPenDriveHeight');
    for (const pk of s.pickups) {
      const bobY = Math.sin(pk.bobPhase) * 5;
      ctx.save();
      ctx.translate(pk.x, pk.y + bobY);

      if (pk.kind === 'wedi') {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, 22 + Math.sin(pk.bobPhase * 1.5) * 3), 0, Math.PI * 2);
        ctx.stroke();
        drawAsset(
          ctx,
          assets['firecracker'],
          -wediW / 2,
          -wediH / 2,
          wediW,
          wediH,
          (fctx) => {
            fctx.fillStyle = '#ef4444';
            fctx.fillRect(-10, -14, 20, 28);
          },
        );
      } else if (pk.kind === 'mantra') {
        const ringR = Math.max(1, 27 + Math.sin(pk.bobPhase * 1.4) * 3.5);
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, ringR - 5), 0, Math.PI * 2);
        ctx.stroke();
        drawMantraScrollCanvas(ctx, 0, 0, pk.bobPhase);
      } else if (pk.kind === 'usb') {
        const ringR = Math.max(1, 29 + Math.sin(pk.bobPhase * 1.6) * 3.5);
        ctx.strokeStyle = sampleRgbCycle(now, 0, 0.92);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = sampleRgbCycle(now, 1.5, 0.78);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, ringR - 5), 0, Math.PI * 2);
        ctx.stroke();
        drawAsset(
          ctx,
          assets['penDrive'],
          -penW / 2,
          -penH / 2,
          penW,
          penH,
          (fctx) => {
            fctx.fillStyle = '#22d3ee';
            fctx.fillRect(-penW / 2, -penH / 2, penW, penH);
          },
        );
      } else if (pk.kind === 'satake') {
        const ringR = Math.max(1, 30 + Math.sin(pk.bobPhase * 1.5) * 3.5);
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.9)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, ringR - 5), 0, Math.PI * 2);
        ctx.stroke();
        drawSatakePickupCanvas(ctx, 0, 0, pk.bobPhase);
      } else if (pk.kind === 'bear') {
        const ringR = Math.max(1, 32 + Math.sin(pk.bobPhase * 1.5) * 3.5);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.92)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        drawAsset(
          ctx,
          assets['bear'],
          -34,
          -26,
          68,
          52,
          (fctx) => {
            fctx.fillStyle = '#78350f';
            fctx.beginPath();
            fctx.ellipse(0, 0, 24, 18, 0, 0, Math.PI * 2);
            fctx.fill();
          },
        );
      }
      ctx.restore();
    }

    // 6b. Placed Guard Bears (Level 3) — shakes for full bear.mp3 roar, then sprints into jungle!
    for (const b of s.placedBears) {
      const isRoaring = !b.fleeing && b.roarTimer > 0;
      const shakeX = isRoaring ? Math.sin(now * 58) * 4.6 : 0;
      const shakeY = isRoaring ? Math.cos(now * 47) * 3.2 : 0;
      const bobY = b.fleeing
        ? -Math.abs(Math.sin(b.bobPhase)) * 8.5
        : Math.sin(b.bobPhase) * 2.2;
      const roarScale = isRoaring ? 1.12 + Math.sin(now * 28) * 0.06 : 1;
      const bearTilt = b.fleeing
        ? (b.facingLeft ? -0.13 : 0.13) + Math.sin(b.bobPhase) * 0.08
        : isRoaring
          ? Math.sin(now * 34) * 0.14
          : 0;

      ctx.save();
      ctx.translate(b.x + shakeX, b.y + bobY + shakeY);

      // Subtle guard perimeter ring (hidden while sprinting away)
      if (!b.fleeing) {
        ctx.strokeStyle = isRoaring
          ? 'rgba(251, 191, 36, 0.9)'
          : 'rgba(217, 119, 6, 0.38)';
        ctx.lineWidth = isRoaring ? 3 : 1.6;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 145, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 16 - bobY * 0.3, 30, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(bearTilt);
      ctx.scale((b.facingLeft ? -1 : 1) * roarScale, roarScale);
      drawAsset(
        ctx,
        assets['bear'],
        -42,
        -32,
        84,
        64,
        (fctx) => {
          fctx.fillStyle = '#78350f';
          fctx.beginPath();
          fctx.ellipse(0, 0, 28, 22, 0, 0, Math.PI * 2);
          fctx.fill();
        },
      );
      ctx.restore();

      // Remaining scares badge above placed bear (hidden once running away)
      if (!b.fleeing) {
        ctx.save();
        ctx.font = `800 11px ${THEME.displayFont}`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(6, 9, 20, 0.92)';
        const bTxt = `🐻 ${b.scaresLeft}/2`;
        ctx.strokeText(bTxt, b.x, b.y - 36);
        ctx.fillStyle = '#fde047';
        ctx.fillText(bTxt, b.x, b.y - 36);
        ctx.restore();
      }
    }

    // 7. Elephants (Regular & Rogue Tuskers)
    for (const el of s.elephants) {
      const isTusker = el.kind === 'tusker';
      const baseW = isTusker
        ? getConfig('assetTuskerWidth')
        : getConfig('assetElephantWidth');
      const baseH = isTusker
        ? getConfig('assetTuskerHeight')
        : getConfig('assetElephantHeight');
      const flipY = !isTusker && Math.cos(el.angle) < 0 ? -1 : 1;
      const flareScale = 1 + el.earFlare * 0.08;

      let hopY = 0;
      let rotOffset = Math.sin(el.walkPhase) * (el.state === 'fleeing' ? 0.08 : 0.045);
      let squashX = 1;
      let squashY = 1;
      let earFlap = 0;
      let trunkWiggle = 0;

      if (el.state === 'hypnotized') {
        if (el.hypnoOnsetTimer > 0) {
          // Smooth hypnotic trance sway in place while mantharaya.mp3 is playing
          const sway = Math.sin(el.hypnoPhase * 0.45);
          const bob = Math.sin(el.hypnoPhase * 0.9);
          hopY = -(bob * bob) * 5.5;
          squashX = 1 + Math.sin(el.hypnoPhase * 0.9) * 0.08;
          squashY = 1 - Math.sin(el.hypnoPhase * 0.9) * 0.07;
          rotOffset = sway * 0.16;
          earFlap = Math.sin(el.hypnoPhase * 1.1) * 0.24;
          trunkWiggle = Math.sin(el.hypnoPhase * 0.85) * 0.7;
        } else {
          hopY = -Math.abs(Math.sin(el.walkPhase)) * 13;
          rotOffset = Math.sin(el.walkPhase) * 0.22;
          squashX = 1 + Math.cos(el.walkPhase * 2) * 0.16;
          squashY = 1 - Math.cos(el.walkPhase * 2) * 0.14;
          earFlap = Math.sin(el.hypnoPhase * 2.2) * 0.26;
          trunkWiggle = Math.sin(el.hypnoPhase * 1.9) * 0.9;
        }
      } else if (el.state === 'fleeing' && el.fleeStyle === 'startled') {
        const leapHop =
          el.startledTimer > 1.25
            ? Math.sin(clamp((1.65 - el.startledTimer) / 0.4, 0, 1) * Math.PI) * 28
            : 0;
        hopY = -leapHop - Math.abs(Math.sin(el.walkPhase * 1.4)) * 9;
        rotOffset = Math.sin(el.walkPhase * 1.5) * 0.16;
        squashX = 1 + Math.sin(el.walkPhase * 2.4) * 0.12;
        squashY = 1 - Math.sin(el.walkPhase * 2.4) * 0.1;
        earFlap = Math.sin(el.walkPhase * 2.8) * 0.2;
      }

      // Ground shadow (stays on ground and shrinks subtly during cartoon hops)
      const shadowShrink = clamp(1 + hopY / 95, 0.65, 1);
      ctx.save();
      ctx.translate(el.x, el.y + 4);
      ctx.rotate(el.angle);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(
        -4,
        0,
        Math.max(1, baseW * 0.44 * shadowShrink),
        Math.max(1, baseH * 0.42 * shadowShrink),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(el.x, el.y + hopY);
      ctx.rotate(el.angle + rotOffset);
      ctx.scale(flareScale * squashX, flipY * flareScale * squashY);

      // Animated comical tail wiggle & floppy ear flaps for hypnotized / startled elephants
      if (el.state === 'hypnotized' || (el.state === 'fleeing' && el.fleeStyle === 'startled')) {
        const bodyTone = isTusker ? '#475569' : '#64748b';
        const tailAng = Math.sin(el.walkPhase * 2.4 + el.hypnoPhase) * 0.75;
        ctx.save();
        ctx.translate(-baseW * 0.4, 0);
        ctx.rotate(tailAng);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-12, -8, -22, 4);
        ctx.stroke();
        ctx.strokeStyle = bodyTone;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();

        // Floppy flapping ears protruding symmetrically on top/bottom of head
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(baseW * 0.12, side * baseH * 0.34);
          ctx.rotate(side * (0.28 + earFlap));
          ctx.fillStyle = bodyTone;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, side * 7, 13, 8 + Math.abs(earFlap) * 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      const enemySprite =
        isTusker && !el.tusksMissing
          ? el.variant === 'armored' && assets['elephantArmored']
            ? assets['elephantArmored']
            : assets['tusker']
          : el.variant === 'mud' && assets['elephantMud']
            ? assets['elephantMud']
            : assets['elephant'];
      const drawW = baseW;
      const drawH =
        enemySprite && enemySprite.naturalWidth > 0 && enemySprite.naturalHeight > 0
          ? Math.round(drawW * (enemySprite.naturalHeight / enemySprite.naturalWidth))
          : baseH;
      drawAsset(
        ctx,
        enemySprite,
        -drawW / 2,
        -drawH / 2,
        drawW,
        drawH,
        (fctx) => {
          fctx.fillStyle = isTusker ? '#334155' : '#64748b';
          fctx.beginPath();
          fctx.ellipse(0, 0, baseW * 0.42, baseH * 0.4, 0, 0, Math.PI * 2);
          fctx.fill();
        },
      );

      // Wildly swinging cartoon trunk extension when hypnotized
      if (el.state === 'hypnotized') {
        ctx.save();
        ctx.translate(baseW * 0.37, isTusker ? 0 : -baseH * 0.03);
        ctx.rotate(trunkWiggle * 0.52);
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.quadraticCurveTo(14, trunkWiggle * 16, 26, -trunkWiggle * 12);
        ctx.stroke();
        ctx.strokeStyle = isTusker ? '#475569' : '#64748b';
        ctx.lineWidth = 7;
        ctx.stroke();
        // Little mystic cyan-gold tip sparkle on swinging trunk
        ctx.fillStyle = '#5eead4';
        ctx.beginPath();
        ctx.arc(26, -trunkWiggle * 12, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Brief warm scare flash tint
      if (el.hitFlash > 0) {
        ctx.fillStyle =
          el.state === 'hypnotized'
            ? `rgba(94, 234, 212, ${Math.min(0.65, el.hitFlash * 1.4)})`
            : `rgba(255, 190, 75, ${Math.min(0.65, el.hitFlash * 1.4)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(1, baseW * 0.4), Math.max(1, baseH * 0.36), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. Village Watchman + Pandama Torch & Wave Arc
    const watchW = getConfig('assetWatchmanWidth');
    const watchH = getConfig('assetWatchmanHeight');
    const fuelFrac = clamp(p.fuel / Math.max(1, getConfig('maxTorchFuel')), 0, 1);
    const tip = getTorchTipWorld(p);

    const waveDur = Math.max(0.05, getConfig('torchWaveDuration'));
    const swingCurve = computeTorchSwingCurve(p.waveTimer, waveDur);

    // Fiery 110-degree wave swing arc (only while holding Pandama torch)
    if (!p.carryingSpeaker && p.waveTimer > 0) {
      const tProg = clamp(1 - p.waveTimer / waveDur, 0, 1);
      // Smooth envelope: gentle rise through anticipation, full glow on whip, soft fade on recovery
      const envelope =
        tProg < 0.16
          ? tProg / 0.16
          : Math.pow(Math.max(0, 1 - (tProg - 0.16) / 0.84), 1.35);
      const range =
        fuelFrac > 0.01
          ? getConfig('torchWaveRange')
          : getConfig('torchWaveLowFuelRange');
      const arcRad = (getConfig('torchWaveArcDeg') * Math.PI) / 180;
      const whipProg = clamp((tProg - 0.14) / 0.48, 0, 1);
      const easedWhip = whipProg * whipProg * (3 - 2 * whipProg);

      const startEdge = p.waveAngle - (arcRad / 2) * p.waveDir;
      const leadEdge = startEdge + arcRad * easedWhip * p.waveDir;
      const a0 = Math.min(startEdge, leadEdge);
      const a1 = Math.max(startEdge, leadEdge);

      ctx.save();
      ctx.translate(p.x, p.y);
      const sweepGrad = ctx.createRadialGradient(
        0,
        0,
        28,
        0,
        0,
        Math.max(32, range),
      );
      sweepGrad.addColorStop(0, `rgba(255, 225, 115, ${0.06 * envelope})`);
      sweepGrad.addColorStop(0.65, `rgba(255, 130, 20, ${0.42 * envelope})`);
      sweepGrad.addColorStop(1, `rgba(255, 70, 0, ${0.62 * envelope})`);
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, Math.max(1, range), a0, a1);
      ctx.closePath();
      ctx.fill();

      // Luminous leading flame crest
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(255, 240, 168, ${0.88 * envelope})`;
      ctx.lineWidth = Math.max(1.5, 6 * envelope);
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        Math.max(1, range * (0.76 + easedWhip * 0.24)),
        a0,
        a1,
      );
      ctx.stroke();
      ctx.restore();
    }

    // Silky multi-sample torch ribbon trail behind the moving/swinging flame (only while holding Pandama)
    if (!p.carryingSpeaker && p.torchTrail.length >= 2 && fuelFrac > 0.02) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < p.torchTrail.length; i++) {
        const prevPt = p.torchTrail[i - 1];
        const currPt = p.torchTrail[i];
        const lifeFrac = clamp(1 - currPt.age / Math.max(0.05, currPt.maxAge), 0, 1);
        const taper = (i / p.torchTrail.length) * lifeFrac;
        const alpha = taper * currPt.intensity * (0.35 + fuelFrac * 0.55);
        if (alpha <= 0.015) continue;

        const outerW = Math.max(1.2, (5 + fuelFrac * 9) * taper * (0.7 + currPt.intensity * 0.6));
        ctx.strokeStyle = `rgba(255, 125, 25, ${alpha * 0.65})`;
        ctx.lineWidth = outerW;
        ctx.beginPath();
        ctx.moveTo(prevPt.x, prevPt.y);
        ctx.lineTo(currPt.x, currPt.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 232, 145, ${alpha * 0.85})`;
        ctx.lineWidth = Math.max(0.8, outerW * 0.44);
        ctx.beginPath();
        ctx.moveTo(prevPt.x, prevPt.y);
        ctx.lineTo(currPt.x, currPt.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw Watchman sprite with smooth walk cycle, idle breathing, velocity lean, smooth turn, wave twist, throw lunge & chant flourish
    const chantDurDraw = Math.max(0.5, p.chantDuration || 0.62);
    const chantProg = p.chantTimer > 0 ? clamp(1 - p.chantTimer / chantDurDraw, 0, 1) : 0;
    const chantEnv = p.chantTimer > 0 ? Math.sin(chantProg * Math.PI) : 0;
    const chantLift = -chantEnv * 6;

    ctx.save();
    ctx.translate(p.x, p.y);

    // C-infinity smooth stride curve (sin^2 eliminates sharp V-cusps on footplants)
    const sinWalk = Math.sin(p.walkPhase);
    const strideLift = sinWalk * sinWalk * p.moveBlend;
    const strideBob = -strideLift * 4.4;
    const strideSwayX = Math.cos(p.walkPhase) * 1.6 * p.moveBlend;
    const strideSquash = Math.cos(p.walkPhase * 2) * 0.032 * p.moveBlend;
    const breathWave = Math.sin(p.idlePhase) * (1 - p.moveBlend * 0.85);
    const breathLift = -breathWave * 1.05;

    const waveLungeProg =
      p.waveTimer > 0
        ? clamp((1 - p.waveTimer / waveDur - 0.08) / 0.62, 0, 1)
        : 0;
    const waveLungeSin = Math.sin(waveLungeProg * Math.PI);
    const waveLungeAmt = p.waveTimer > 0 ? waveLungeSin * waveLungeSin * 6.8 : 0;
    const throwMot = computeThrowMotion(p.throwTimer);

    const bodyOffsetX =
      p.leanX * 2.8 +
      strideSwayX +
      Math.cos(p.waveAngle) * waveLungeAmt +
      Math.cos(p.throwAngle) * throwMot.lunge +
      Math.cos(p.chantAngle) * chantEnv * 7;
    const bodyOffsetY =
      p.leanY * 2.2 +
      Math.sin(p.waveAngle) * waveLungeAmt +
      Math.sin(p.throwAngle) * throwMot.lunge +
      Math.sin(p.chantAngle) * chantEnv * 7;

    // Grounded shadow subtly scales with stride lift
    const shadowScale = 1 - strideLift * 0.1 - chantEnv * 0.1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(
      bodyOffsetX * 0.45,
      14 + bodyOffsetY * 0.35,
      Math.max(1, 24 * shadowScale),
      Math.max(1, 14 * shadowScale),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Smooth horizontal turn scale (clamped off zero to avoid singular matrix)
    const safeFacingScale =
      Math.abs(p.facingScale) < 0.06
        ? p.facingScale >= 0
          ? 0.06
          : -0.06
        : p.facingScale;
    const turnStretchY = (1 - Math.abs(safeFacingScale)) * 0.065;

    const scaleX =
      safeFacingScale *
      (1 -
        strideSquash -
        breathWave * 0.018 +
        p.stopSquash +
        Math.abs(swingCurve) * 0.045 +
        throwMot.stretch +
        chantEnv * 0.06);
    const scaleY =
      1 +
      strideSquash +
      breathWave * 0.024 -
      p.stopSquash * 0.8 +
      turnStretchY -
      Math.abs(swingCurve) * 0.025 -
      throwMot.stretch * 0.5 +
      chantEnv * 0.08;

    ctx.translate(bodyOffsetX, bodyOffsetY + strideBob + breathLift + chantLift);
    ctx.scale(scaleX, Math.max(0.5, scaleY));
    ctx.rotate(p.smoothRot);

    const activeWatchmanSprite =
      p.carryingSpeaker && assets['watchmanJbl']
        ? assets['watchmanJbl']
        : p.chantTimer > 0 && assets['watchmanMantra']
          ? assets['watchmanMantra']
          : p.carryingBear && assets['watchmanBear']
            ? assets['watchmanBear']
            : p.satakeTimer > 0 && assets['watchmanSatake']
              ? assets['watchmanSatake']
              : assets['watchman'];

    const isCustomPose =
      (p.carryingSpeaker && Boolean(assets['watchmanJbl'])) ||
      (p.chantTimer > 0 && Boolean(assets['watchmanMantra'])) ||
      (p.carryingBear && Boolean(assets['watchmanBear']));
    const drawW = isCustomPose ? watchW * 1.18 : watchW;
    const drawH = isCustomPose ? watchH * 1.12 : watchH;

    drawAsset(
      ctx,
      activeWatchmanSprite,
      -drawW * 0.36,
      -drawH * 0.52,
      drawW,
      drawH,
      (fctx) => {
        fctx.fillStyle = '#d97706';
        fctx.beginPath();
        fctx.arc(0, 0, 22, 0, Math.PI * 2);
        fctx.fill();
        fctx.strokeStyle = '#92400e';
        fctx.lineWidth = 5;
        fctx.beginPath();
        fctx.moveTo(10, 0);
        fctx.lineTo(42, -10);
        fctx.stroke();
      },
    );
    ctx.restore();

    // Subtle pulsing maroon-gold aura ring around watchman while wearing සාටකේ
    if (p.satakeTimer > 0) {
      const auraPulse = 0.5 + 0.5 * Math.sin(now * 7.5);
      ctx.save();
      ctx.strokeStyle = `rgba(220, 38, 38, ${0.42 + auraPulse * 0.32})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 44 + auraPulse * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.35 + auraPulse * 0.28})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 52 + auraPulse * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Watchman outstretched rolled-leaf scroll flourish during Ali Mantharaya chant (fallback only if custom mantra sprite missing)
    if (p.chantTimer > 0 && !assets['watchmanMantra']) {
      const waveSwing = Math.sin(chantProg * Math.PI * 6) * 0.35;
      const sx = p.x + Math.cos(p.chantAngle + waveSwing * 0.35) * (34 + chantEnv * 12);
      const sy = p.y + Math.sin(p.chantAngle + waveSwing * 0.35) * (34 + chantEnv * 12) - 6 + chantLift;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(0.85 + chantEnv * 0.25, 0.85 + chantEnv * 0.25);
      drawMantraScrollCanvas(ctx, 0, 0, now * 16);
      ctx.restore();
    }

    // Render carried JBL Speaker RGB glow (only when battery > 0) OR live Pandama torch flame
    if (p.carryingSpeaker && p.speakerTimer > 0) {
      const sinWalkSpk = Math.sin(p.walkPhase);
      const strideBobSpk = -(sinWalkSpk * sinWalkSpk) * 4.0 * p.moveBlend;
      const breathLiftSpk = -Math.sin(p.idlePhase) * 1.0 * (1 - p.moveBlend * 0.85);
      const carryDist = 28;
      const sx = p.x + p.leanX * 2.5 + Math.cos(p.renderAimAngle) * carryDist;
      const sy =
        p.y +
        strideBobSpk +
        breathLiftSpk +
        p.leanY * 2.0 +
        Math.sin(p.renderAimAngle) * carryDist -
        4;
      const pulseBoost = clamp(p.bassPulseFlash, 0, 0.42) * 0.5;
      ctx.save();
      ctx.translate(sx, sy);
      const spkGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 40 + pulseBoost * 36);
      spkGlow.addColorStop(0, sampleRgbCycle(now, 0, 0.58 + pulseBoost * 0.3));
      spkGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spkGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 40 + pulseBoost * 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (!p.carryingSpeaker && p.chantTimer <= 0 && !p.carryingBear) {
      // Live flickering Pandama flame with organic inertia lag plume at exact torch tip
      const torchFlicker = Math.sin(now * 22) * 2.2 + Math.cos(now * 31) * 1.3;
      const flameR =
        8 + fuelFrac * 15 + Math.abs(swingCurve) * 7.5 + torchFlicker;
      const rawLagX = p.flameLagX - tip.x;
      const rawLagY = p.flameLagY - tip.y;
      const lagDist = Math.hypot(rawLagX, rawLagY);
      const maxLag = 22;
      const lagScale = lagDist > maxLag ? maxLag / lagDist : 1;
      const lagDx = rawLagX * lagScale;
      const lagDy = rawLagY * lagScale;

      ctx.save();
      // Trailing outer flame plume lagging naturally behind motion
      const plumeX = tip.x + lagDx * 0.72;
      const plumeY = tip.y + lagDy * 0.72 - 3;
      const plumeR = Math.max(4, flameR * 1.15);
      const plumeGrad = ctx.createRadialGradient(
        plumeX,
        plumeY,
        1,
        plumeX,
        plumeY,
        plumeR,
      );
      plumeGrad.addColorStop(0, 'rgba(255, 165, 35, 0.72)');
      plumeGrad.addColorStop(0.55, 'rgba(255, 85, 10, 0.45)');
      plumeGrad.addColorStop(1, 'rgba(255, 50, 0, 0)');
      ctx.fillStyle = plumeGrad;
      ctx.beginPath();
      ctx.arc(plumeX, plumeY, plumeR, 0, Math.PI * 2);
      ctx.fill();

      // Bright anchored inner flame core
      const coreR = Math.max(3, flameR * 0.9);
      const torchGrad = ctx.createRadialGradient(
        tip.x + lagDx * 0.18,
        tip.y + lagDy * 0.18,
        1,
        tip.x + lagDx * 0.28,
        tip.y + lagDy * 0.28,
        coreR,
      );
      torchGrad.addColorStop(0, 'rgba(255, 255, 232, 0.98)');
      torchGrad.addColorStop(0.45, 'rgba(255, 175, 35, 0.92)');
      torchGrad.addColorStop(1, 'rgba(255, 65, 0, 0)');
      ctx.fillStyle = torchGrad;
      ctx.beginPath();
      ctx.arc(tip.x + lagDx * 0.22, tip.y + lagDy * 0.22, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Thrown Ali Wedi Projectiles
    for (const pr of s.projectiles) {
      const frac = clamp(pr.elapsed / Math.max(0.1, pr.fuseSec), 0, 1);
      const travelFrac = clamp(frac / 0.65, 0, 1);
      const arcHeight = Math.sin(travelFrac * Math.PI) * 46;
      const scale = 1 + (arcHeight / 46) * 0.35;

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(pr.x, pr.y + 4, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(pr.x, pr.y - arcHeight);
      ctx.rotate(pr.spin);
      ctx.scale(scale, scale);
      drawAsset(
        ctx,
        assets['firecracker'],
        -wediW / 2,
        -wediH / 2,
        wediW,
        wediH,
        (fctx) => {
          fctx.fillStyle = '#ef4444';
          fctx.fillRect(-10, -14, 20, 28);
        },
      );
      ctx.restore();

      // Fuse countdown ring around landed firecracker
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(
        pr.x,
        pr.y,
        Math.max(1, 18 + (1 - frac) * 14),
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * (1 - frac),
      );
      ctx.stroke();
      ctx.restore();
    }

    // 10. Shockwaves & World Particles
    for (const sw of s.shockwaves) {
      const a = clamp(sw.life / Math.max(0.05, sw.maxLife), 0, 1);
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = 6 * a + 1.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, Math.max(1, sw.radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of s.particles) {
      const a = clamp(pt.life / Math.max(0.05, pt.maxLife), 0, 1);
      ctx.save();
      ctx.globalAlpha =
        pt.kind === 'smoke' ? a * 0.42 : pt.kind === 'dust' ? a * 0.48 : a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.5, pt.size * (pt.kind === 'ember' ? a : 1)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // =========================================================================
    // 11. DYNAMIC OFFSCREEN DARKNESS & FIRELIGHT MASK (Signature Visual Layer)
    // =========================================================================
    if (!lightCanvasRef.current) {
      const off = document.createElement('canvas');
      off.width = canvasWidth;
      off.height = canvasHeight;
      lightCanvasRef.current = off;
    }
    const lightCanvas = lightCanvasRef.current;
    const lctx = lightCanvas.getContext('2d');

    const totalWavesInLevel = levelCfg.waves.length;
    if (lctx) {
      const waveDef =
        levelCfg.waves[clamp(s.wave - 1, 0, totalWavesInLevel - 1)];
      const isVictory =
        gameStateRef.current.status === 'VICTORY' ||
        gameStateRef.current.status === 'LEVEL_COMPLETE';
      const rawDarkness = clamp(
        (waveDef?.darknessAlpha ?? 0.88) + levelCfg.darknessBonus,
        0.25,
        0.95,
      );
      const darknessAlpha = isVictory
        ? 0.25
        : gameStateRef.current.status === 'START'
          ? clamp(0.8 + levelCfg.darknessBonus, 0.72, 0.9)
          : rawDarkness;

      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, canvasWidth, canvasHeight);
      lctx.fillStyle =
        s.wave >= totalWavesInLevel || isVictory
          ? `rgba(${THEME.dawnMaskRgb}, ${darknessAlpha})`
          : `rgba(${THEME.nightMaskRgb}, ${darknessAlpha})`;
      lctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Carve warm soft light circles out of the midnight shroud
      lctx.globalCompositeOperation = 'destination-out';

      const carveLight = (cx: number, cy: number, radius: number, strength = 1) => {
        const r = Math.max(4, radius);
        const g = lctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
        g.addColorStop(0, `rgba(0, 0, 0, ${clamp(strength, 0, 1)})`);
        g.addColorStop(0.55, `rgba(0, 0, 0, ${clamp(strength * 0.72, 0, 1)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = g;
        lctx.beginPath();
        lctx.arc(cx, cy, r, 0, Math.PI * 2);
        lctx.fill();
      };

      const speakerRange =
        getConfig('partySpeakerRange') * (assistOnRef.current ? 1.15 : 1);
      const speakerHalfCone =
        ((getConfig('partySpeakerConeDeg') * Math.PI) / 180) * 0.5;

      if (!p.carryingSpeaker) {
        // Pandama Torch dynamic light circle (scales with fuel + wave boost + organic flicker)
        const minTorchR = getConfig('torchMinLightRadius');
        const maxTorchR = getConfig('torchBaseLightRadius');
        const waveBoost =
          p.waveTimer > 0 ? getConfig('torchWaveRadiusBoost') : 1;
        const organicFlicker =
          Math.sin(now * 11.3) * 7 + Math.cos(now * 17.7) * 4.5;
        const torchLightR =
          (minTorchR + (maxTorchR - minTorchR) * fuelFrac) * waveBoost +
          organicFlicker;
        carveLight(tip.x, tip.y, torchLightR, 0.98);
        // Soft halo around watchman body
        carveLight(p.x, p.y, torchLightR * 0.65, 0.72);

        // Ambient RGB LED light around the docked RGB Party Speaker by the house
        carveLight(
          dockPos.x,
          dockPos.y,
          s.usbCount > 0 ? 118 + Math.sin(now * 8) * 14 : 72,
          s.usbCount > 0 ? 0.9 : 0.62,
        );
      } else if (p.speakerTimer > 0) {
        // Watchman carries ACTIVE RGB Party Speaker: soft RGB halo + bright forward spotlight cone!
        carveLight(p.x, p.y, 132, 0.92);

        const coneR = Math.max(20, speakerRange * 1.06 + p.bassPulseFlash * 45);
        const coneGrad = lctx.createRadialGradient(
          p.x,
          p.y,
          18,
          p.x,
          p.y,
          coneR,
        );
        coneGrad.addColorStop(0, 'rgba(0, 0, 0, 0.98)');
        coneGrad.addColorStop(0.68, 'rgba(0, 0, 0, 0.88)');
        coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = coneGrad;
        lctx.beginPath();
        lctx.moveTo(p.x, p.y);
        lctx.arc(
          p.x,
          p.y,
          coneR,
          p.renderAimAngle - speakerHalfCone,
          p.renderAimAngle + speakerHalfCone,
        );
        lctx.closePath();
        lctx.fill();

        // Rested Pandama torch casts steady warm firelight by the house
        const restedFlicker = Math.sin(now * 10.5) * 5;
        carveLight(
          activeLayout.restedTorchSpot.x,
          activeLayout.restedTorchSpot.y - 44,
          168 + restedFlicker,
          0.95,
        );
      } else {
        // Dead JBL Speaker (battery 0%): front light OFF! Only tiny faint dim halo around watchman in the dark,
        // while the rested Pandama torch back at the hut glows brightly as a beacon!
        carveLight(p.x, p.y, 74, 0.66);
        const restedFlicker = Math.sin(now * 12) * 6;
        carveLight(
          activeLayout.restedTorchSpot.x,
          activeLayout.restedTorchSpot.y - 44,
          195 + restedFlicker,
          0.98,
        );
      }

      // Permanent Campfire Hearth Light
      const campLightX =
        activeLayout.campfire.x + activeLayout.campfire.lightOffsetX;
      const campLightY =
        activeLayout.campfire.y + activeLayout.campfire.lightOffsetY;
      const campFlicker = Math.sin(now * 9.5) * 6 + Math.cos(now * 14.2) * 4;
      carveLight(campLightX, campLightY, 225 + campFlicker, 0.96);

      // Subtle moonlight sheen over defended crops so silhouettes stay readable
      for (const crop of s.crops) {
        carveLight(crop.x, crop.y, 125, crop.underAttack ? 0.52 : 0.28);
      }

      // Level 3 Advanced Jungle Atmosphere: flickering trailside watch-lanterns & occasional distant lightning flash!
      if (s.level === 3) {
        const lFlicker = Math.sin(now * 11) * 5 + Math.cos(now * 17) * 3;
        carveLight(405, 376, 92 + lFlicker, 0.72);
        carveLight(1095, 376, 92 - lFlicker, 0.72);
        // Periodic brief distant lightning silhouette flash every ~16s
        const boltCycle = now % 16.5;
        if (boltCycle < 0.24) {
          const boltAlpha = Math.sin((boltCycle / 0.24) * Math.PI) * 0.42;
          lctx.fillStyle = `rgba(0, 0, 0, ${boltAlpha})`;
          lctx.fillRect(0, 0, canvasWidth, canvasHeight);
        }
      }

      // Thrown Ali Wedi fuse light
      for (const pr of s.projectiles) {
        carveLight(pr.x, pr.y, 82 + Math.sin(now * 35) * 10, 0.92);
      }

      // Ali Wedi Detonation light blooms
      for (const fl of s.flashes) {
        const ratio = clamp(fl.life / Math.max(0.05, fl.maxLife), 0, 1);
        carveLight(fl.x, fl.y, fl.radius * (0.55 + ratio * 0.45), ratio);
      }

      // Pickups subtle mystic/golden/cyan glow
      for (const pk of s.pickups) {
        carveLight(pk.x, pk.y, pk.kind === 'wedi' ? 68 : 96, 0.85);
      }

      // Watchman chant aura + hypnotized elephants cast an eerie mystic glow
      if (p.chantTimer > 0) {
        const sx = p.x + Math.cos(p.chantAngle) * 34;
        const sy = p.y + Math.sin(p.chantAngle) * 34 - 4;
        carveLight(sx, sy, 135, 0.9);
      }
      for (const el of s.elephants) {
        if (el.state === 'hypnotized') {
          carveLight(el.x, el.y, 165, 0.92);
        } else if (el.state === 'fleeing' && el.fleeStyle === 'startled') {
          carveLight(el.x, el.y, 92, 0.65);
        }
      }

      // Ambient fireflies
      for (const f of s.fireflies) {
        const pulse = 0.45 + 0.55 * Math.sin(f.phase * 1.4);
        carveLight(f.x, f.y, 26 + pulse * 14, 0.55 * pulse);
      }

      // Composite darkness shroud onto main canvas
      ctx.drawImage(lightCanvas, 0, 0, canvasWidth, canvasHeight);
    }

    // =========================================================================
    // 12. POST-DARKNESS ADDITIVE FIRELIGHT & TELEGRAPH OVERLAYS
    // =========================================================================
    // Warm Dawn Glow creeping from top-right on final wave / Dawn Victory
    if (
      s.wave >= totalWavesInLevel ||
      gameStateRef.current.status === 'VICTORY' ||
      gameStateRef.current.status === 'LEVEL_COMPLETE'
    ) {
      const dawnGrad = ctx.createRadialGradient(
        canvasWidth * 0.85,
        0,
        40,
        canvasWidth * 0.85,
        0,
        canvasWidth * 0.75,
      );
      const alpha =
        gameStateRef.current.status === 'VICTORY' ||
        gameStateRef.current.status === 'LEVEL_COMPLETE'
          ? 0.45
          : 0.2;
      dawnGrad.addColorStop(0, `rgba(255, 195, 110, ${alpha})`);
      dawnGrad.addColorStop(0.5, `rgba(244, 114, 182, ${alpha * 0.5})`);
      dawnGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = dawnGrad;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    // Additive warm firelight glow for torch, campfire, flashes, fireflies
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const drawWarmGlow = (cx: number, cy: number, r: number, color: string) => {
      const rad = Math.max(4, r);
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    };

    if (!p.carryingSpeaker) {
      drawWarmGlow(
        tip.x,
        tip.y,
        115 + fuelFrac * 85 + (p.waveTimer > 0 ? 55 : 0),
        `rgba(255, 145, 35, ${0.14 + fuelFrac * 0.14})`,
      );
      // Subtle cycling RGB LED glow at docked speaker
      drawWarmGlow(
        dockPos.x,
        dockPos.y,
        s.usbCount > 0 ? 92 + Math.sin(now * 8) * 12 : 58,
        sampleRgbCycle(now, 0, s.usbCount > 0 ? 0.42 : 0.24),
      );
    } else {
      // Rested Pandama warm firelight glow by the house
      drawWarmGlow(
        activeLayout.restedTorchSpot.x,
        activeLayout.restedTorchSpot.y - 44,
        p.speakerTimer > 0 ? 120 : 148,
        p.speakerTimer > 0 ? 'rgba(255, 145, 35, 0.24)' : 'rgba(255, 175, 45, 0.36)',
      );

      // Dynamic cycling RGB illumination ONLY while battery > 0
      if (p.speakerTimer > 0) {
        const beatBright = 0.24 + 0.08 * Math.abs(Math.sin(now * 13.5)) + p.bassPulseFlash * 0.5;
        drawWarmGlow(
          p.x,
          p.y,
          112,
          sampleRgbCycle(now, 0.8, beatBright),
        );

        const speakerRange =
          getConfig('partySpeakerRange') * (assistOnRef.current ? 1.15 : 1);
        const speakerHalfCone =
          ((getConfig('partySpeakerConeDeg') * Math.PI) / 180) * 0.5;
        const coneRad = Math.max(20, speakerRange + p.bassPulseFlash * 34);
        const coneGrad = ctx.createRadialGradient(
          p.x,
          p.y,
          24,
          p.x,
          p.y,
          coneRad,
        );
        coneGrad.addColorStop(0, sampleRgbCycle(now, 0, clamp(beatBright * 1.15, 0, 0.72)));
        coneGrad.addColorStop(0.55, sampleRgbCycle(now, 1.4, clamp(beatBright * 0.75, 0, 0.5)));
        coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.arc(
          p.x,
          p.y,
          coneRad,
          p.renderAimAngle - speakerHalfCone,
          p.renderAimAngle + speakerHalfCone,
        );
        ctx.closePath();
        ctx.fill();
      }
    }

    drawWarmGlow(
      activeLayout.campfire.x + activeLayout.campfire.lightOffsetX,
      activeLayout.campfire.y + activeLayout.campfire.lightOffsetY,
      155,
      'rgba(255, 130, 30, 0.2)',
    );

    // Level 3: Drifting jungle mist wisps, trailside watch-lantern warm halos & lightning sheen
    if (s.level === 3) {
      for (const [lx, ly] of [
        [405, 376],
        [1095, 376],
      ] as const) {
        drawWarmGlow(lx, ly, 68, 'rgba(251, 191, 36, 0.24)');
        ctx.save();
        ctx.fillStyle = '#451a03';
        ctx.fillRect(lx - 3, ly - 4, 6, 14);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(lx, ly - 6, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (!lowQualityModeRef.current) {
        ctx.save();
        for (let m = 0; m < 4; m++) {
          const mx = ((now * (14 + m * 4) + m * 360) % (canvasWidth + 320)) - 160;
          const my = 165 + m * 155 + Math.sin(now * 0.45 + m) * 20;
          const mistGrad = ctx.createRadialGradient(mx, my, 12, mx, my, 190);
          mistGrad.addColorStop(0, 'rgba(148, 163, 184, 0.08)');
          mistGrad.addColorStop(1, 'rgba(148, 163, 184, 0)');
          ctx.fillStyle = mistGrad;
          ctx.beginPath();
          ctx.ellipse(mx, my, 190, 68, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      const boltCycle = now % 16.5;
      if (boltCycle < 0.24) {
        const boltAlpha = Math.sin((boltCycle / 0.24) * Math.PI) * 0.16;
        ctx.fillStyle = `rgba(186, 230, 253, ${boltAlpha})`;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      }
    }

    for (const fl of s.flashes) {
      const ratio = clamp(fl.life / Math.max(0.05, fl.maxLife), 0, 1);
      drawWarmGlow(fl.x, fl.y, fl.radius * 0.75, `rgba(255, 235, 140, ${ratio * 0.6})`);
    }

    // Glowing pickup halos & labels so special pickups stand out in darkness
    for (const pk of s.pickups) {
      const bobY = Math.sin(pk.bobPhase) * 5;
      if (pk.kind === 'mantra') {
        drawWarmGlow(pk.x, pk.y + bobY, 54, 'rgba(45, 212, 191, 0.32)');
      } else if (pk.kind === 'usb') {
        drawWarmGlow(pk.x, pk.y + bobY, 58, sampleRgbCycle(now, 0, 0.36));
      } else if (pk.kind === 'satake') {
        drawWarmGlow(pk.x, pk.y + bobY, 64, 'rgba(220, 38, 38, 0.42)');
      } else if (pk.kind === 'bear') {
        drawWarmGlow(pk.x, pk.y + bobY, 66, 'rgba(245, 158, 11, 0.42)');
      }
    }

    const fireflyStep = lowQualityModeRef.current ? 2 : 1;
    for (let fi = 0; fi < s.fireflies.length; fi += fireflyStep) {
      const f = s.fireflies[fi];
      const pulse = 0.4 + 0.6 * Math.sin(f.phase * 1.4);
      ctx.fillStyle = `rgba(235, 255, 140, ${pulse * 0.9})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, Math.max(0.5, f.radius), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const cssW = canvasRef.current?.clientWidth || canvasWidth;
    const cssH = canvasRef.current?.clientHeight || canvasHeight;
    const mobileTextScale = clamp(Math.min(cssW / 980, cssH / 540), 0.7, 1.0);

    // Post-darkness Pickup Labels for Ali Mantharaya & USB Drive
    for (const pk of s.pickups) {
      if (pk.kind === 'wedi') continue;
      const bobY = Math.sin(pk.bobPhase) * 5;
      ctx.save();
      ctx.font = `800 ${Math.round(12 * mobileTextScale)}px ${THEME.displayFont}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = Math.max(2.5, 3.5 * mobileTextScale);
      ctx.strokeStyle = 'rgba(6, 9, 20, 0.92)';
      const label =
        pk.kind === 'mantra'
          ? 'අලි මන්තරය'
          : pk.kind === 'satake'
            ? 'සාටකේ'
            : pk.kind === 'bear'
              ? 'වලහා'
              : 'USB';
      ctx.strokeText(label, pk.x, pk.y + bobY - 34);
      ctx.fillStyle =
        pk.kind === 'mantra'
          ? '#5eead4'
          : pk.kind === 'satake'
            ? '#fca5a5'
            : pk.kind === 'bear'
              ? '#fbbf24'
              : '#67e8f9';
      ctx.fillText(label, pk.x, pk.y + bobY - 34);
      ctx.restore();
    }

    // Post-darkness Docked Party Speaker Beacon Prompt when carrying a USB
    if (
      gameStateRef.current.status === 'PLAYING' &&
      !p.carryingSpeaker &&
      s.usbCount > 0
    ) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 7.5);
      const bob = Math.sin(now * 6) * 4;
      ctx.save();
      ctx.strokeStyle = sampleRgbCycle(now, 0, 0.65 + pulse * 0.35);
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 6]);
      ctx.lineDashOffset = -now * 38;
      ctx.beginPath();
      ctx.arc(dockPos.x, dockPos.y, Math.max(4, 48 + pulse * 8), 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.font = `800 ${Math.round(12 * mobileTextScale)}px ${THEME.displayFont}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = Math.max(2.5, 4 * mobileTextScale);
      ctx.strokeStyle = 'rgba(6, 9, 20, 0.95)';
      const beaconTxt = 'BRING USB TO SPEAKER!';
      ctx.strokeText(beaconTxt, dockPos.x, dockPos.y - dockSpkH * 0.5 - 12 + bob);
      ctx.fillStyle = sampleRgbCycle(now, 0.6, 1);
      ctx.fillText(beaconTxt, dockPos.x, dockPos.y - dockSpkH * 0.5 - 12 + bob);
      ctx.restore();
    }

    // Post-darkness Beacon on Rested Pandama Torch when JBL battery is dead (must return to hut!)
    if (
      gameStateRef.current.status === 'PLAYING' &&
      p.carryingSpeaker &&
      p.speakerTimer <= 0
    ) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 8.5);
      const bob = Math.sin(now * 6) * 4;
      const tx = activeLayout.restedTorchSpot.x;
      const ty = activeLayout.restedTorchSpot.y - 24;
      ctx.save();
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.65 + pulse * 0.35})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.lineDashOffset = -now * 38;
      ctx.beginPath();
      ctx.arc(tx, ty, Math.max(4, 42 + pulse * 10), 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.font = `800 ${Math.round(13 * mobileTextScale)}px ${THEME.displayFont}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = Math.max(2.5, 4 * mobileTextScale);
      ctx.strokeStyle = 'rgba(6, 9, 20, 0.95)';
      const returnTxt = '🔥 පන්දම ආපසු ගන්න!';
      ctx.strokeText(returnTxt, tx, ty - 46 + bob);
      ctx.fillStyle = '#fde047';
      ctx.fillText(returnTxt, tx, ty - 46 + bob);
      ctx.restore();
    }

    // Post-darkness Directional RGB Soundwave Arcs, Cone Edges & Music Notes (only while speaker battery > 0)
    if (p.carryingSpeaker && p.speakerTimer > 0) {
      const speakerRange =
        getConfig('partySpeakerRange') * (assistOnRef.current ? 1.15 : 1);
      const speakerHalfCone =
        ((getConfig('partySpeakerConeDeg') * Math.PI) / 180) * 0.5;
      const aStart = p.renderAimAngle - speakerHalfCone;
      const aEnd = p.renderAimAngle + speakerHalfCone;

      ctx.save();
      // Subtle directional cone boundary guides fading cleanly at range edge
      for (const edgeAngle of [aStart, aEnd]) {
        const ex = p.x + Math.cos(edgeAngle) * speakerRange;
        const ey = p.y + Math.sin(edgeAngle) * speakerRange;
        const edgeGrad = ctx.createLinearGradient(p.x, p.y, ex, ey);
        edgeGrad.addColorStop(0, sampleRgbCycle(now, 0.4, 0.65));
        edgeGrad.addColorStop(0.75, sampleRgbCycle(now, 1.4, 0.35));
        edgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.strokeStyle = edgeGrad;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -now * 65;
        ctx.beginPath();
        ctx.moveTo(
          p.x + Math.cos(edgeAngle) * 28,
          p.y + Math.sin(edgeAngle) * 28,
        );
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Animated cycling RGB soundwave arcs shooting forward inside the cone
      const arcCount = 4;
      for (let w = 0; w < arcCount; w++) {
        const phase = (now * 1.85 + w / arcCount) % 1;
        const arcR = 38 + phase * (speakerRange - 38);
        const fade = Math.sin(phase * Math.PI) * (1 - phase * 0.35);
        ctx.strokeStyle = sampleRgbCycle(now, w * 0.9, fade * 0.92);
        ctx.lineWidth = Math.max(1.5, (4.5 - phase * 2.5) + p.bassPulseFlash * 4);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(4, arcR), aStart + 0.04, aEnd - 0.04);
        ctx.stroke();
      }

      // Bass-drop shockwave arc when Wave/Space/Click is pressed
      if (p.bassPulseFlash > 0) {
        const bpProg = clamp(1 - p.bassPulseFlash / 0.42, 0, 1);
        const bpR = 40 + bpProg * (speakerRange - 30);
        const bpAlpha = (1 - bpProg) * 0.95;
        ctx.strokeStyle = sampleRgbCycle(now, 2.1, bpAlpha);
        ctx.lineWidth = Math.max(2, 9 * (1 - bpProg));
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(4, bpR), aStart, aEnd);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const mn of s.musicNotes) {
      const a = clamp(mn.life / Math.max(0.05, mn.maxLife), 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `800 20px ${THEME.displayFont}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = mn.color;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 5;
      ctx.fillText(mn.symbol, mn.x, mn.y);
      ctx.restore();
    }

    // Post-darkness Watchman Chant Rune Rings & Swirling Mantra Beam into Target Elephant
    if (p.chantTimer > 0) {
      const cProg = clamp(1 - p.chantTimer / Math.max(0.5, p.chantDuration || 0.62), 0, 1);
      const cEnv = Math.sin(cProg * Math.PI);
      const scrollX = p.x + Math.cos(p.chantAngle) * (34 + cEnv * 12);
      const scrollY = p.y + Math.sin(p.chantAngle) * (34 + cEnv * 12) - 6 - cEnv * 6;

      ctx.save();
      ctx.translate(scrollX, scrollY);
      ctx.rotate(now * 6);
      ctx.strokeStyle = `rgba(94, 234, 212, ${0.9 * cEnv})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, 24 + Math.sin(cProg * Math.PI * 3) * 5), 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-now * 11);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.9 * cEnv})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, 34 - cProg * 8), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const ms of s.mantraStreams) {
      const sProg = clamp(1 - ms.life / Math.max(0.05, ms.maxLife), 0, 1);
      const sAlpha = Math.sin(sProg * Math.PI);
      const targetEl = s.elephants.find((e) => e.id === ms.targetId);
      const tx = targetEl ? targetEl.x : ms.fallbackX;
      const ty = targetEl ? targetEl.y : ms.fallbackY;
      const dx = tx - ms.fromX;
      const dy = ty - ms.fromY;
      const dist = Math.hypot(dx, dy) || 1;
      const perpX = -dy / dist;
      const perpY = dx / dist;

      ctx.save();
      ctx.globalAlpha = clamp(sAlpha * 1.1, 0, 1);
      ctx.lineCap = 'round';
      for (const strand of [-1, 1]) {
        ctx.strokeStyle = strand > 0 ? '#5eead4' : '#fde047';
        ctx.lineWidth = 3.2;
        ctx.shadowColor = strand > 0 ? '#2dd4bf' : '#fbbf24';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        const steps = 18;
        for (let k = 0; k <= steps; k++) {
          const u = k / steps;
          const wave =
            Math.sin(u * Math.PI * 4 - now * 18 + strand * 1.4) *
            22 *
            Math.sin(u * Math.PI);
          const bx = ms.fromX + dx * u + perpX * wave;
          const by = ms.fromY + dy * u + perpY * wave;
          if (k === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Piercing Glowing Eyes in the Dark + Oversized Hypnotic Spirals + Dizzy Stars + Startled Shocked Eyes + Fear Meters!
    for (const el of s.elephants) {
      const isTusker = el.kind === 'tusker';
      const baseW = isTusker
        ? getConfig('assetTuskerWidth')
        : getConfig('assetElephantWidth');
      const baseH = isTusker
        ? getConfig('assetTuskerHeight')
        : getConfig('assetElephantHeight');
      const flipY = !isTusker && Math.cos(el.angle) < 0 ? -1 : 1;

      // Oversized brightly glowing spinning hypnotic spiral eyes + dizzy stars (visible even in darkness!)
      if (el.state === 'hypnotized') {
        let hopY = 0;
        let rotOffset = 0;
        let squashX = 1;
        let squashY = 1;
        if (el.hypnoOnsetTimer > 0) {
          const sway = Math.sin(el.hypnoPhase * 0.45);
          const bob = Math.sin(el.hypnoPhase * 0.9);
          hopY = -(bob * bob) * 5.5;
          squashX = 1 + Math.sin(el.hypnoPhase * 0.9) * 0.08;
          squashY = 1 - Math.sin(el.hypnoPhase * 0.9) * 0.07;
          rotOffset = sway * 0.16;
        } else {
          hopY = -Math.abs(Math.sin(el.walkPhase)) * 13;
          rotOffset = Math.sin(el.walkPhase) * 0.22;
          squashX = 1 + Math.cos(el.walkPhase * 2) * 0.16;
          squashY = 1 - Math.cos(el.walkPhase * 2) * 0.14;
        }
        const flareScale = 1 + el.earFlare * 0.08;

        ctx.save();
        ctx.translate(el.x, el.y + hopY);
        ctx.rotate(el.angle + rotOffset);
        ctx.scale(flareScale * squashX, flipY * flareScale * squashY);

        const eyeX = isTusker ? baseW * 0.16 : baseW * 0.21;
        const eyeY1 = isTusker ? -baseH * 0.15 : -baseH * 0.18;
        const eyeY2 = isTusker ? baseH * 0.15 : baseH * 0.12;

        const drawHypnoEye = (ex: number, ey: number, spinDir: number) => {
          const eyeR = isTusker ? 14.5 : 12.5;
          const glowR = eyeR * 2.1;
          const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, glowR);
          eg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          eg.addColorStop(0.42, 'rgba(45, 212, 191, 0.9)');
          eg.addColorStop(0.75, 'rgba(251, 191, 36, 0.48)');
          eg.addColorStop(1, 'rgba(45, 212, 191, 0)');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(ex, ey, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Oversized cartoon eyeball disc
          const wobble = 1 + Math.sin(el.hypnoPhase * 1.7 + spinDir) * 0.08;
          ctx.save();
          ctx.translate(ex, ey);
          ctx.scale(wobble, 2 - wobble);
          ctx.fillStyle = '#ecfeff';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, eyeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Wobbly concentric teal/gold rings
          ctx.strokeStyle = 'rgba(20, 184, 166, 0.65)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, eyeR * 0.72, 0, Math.PI * 2);
          ctx.stroke();

          // Classic bold spinning hypnotic spiral
          ctx.rotate(el.hypnoPhase * 1.45 * spinDir);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          for (let a = 0; a < Math.PI * 4.6; a += 0.28) {
            const sr = (a / (Math.PI * 4.6)) * (eyeR - 1.5);
            const px = Math.cos(a) * sr;
            const py = Math.sin(a) * sr;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let a = 0; a < Math.PI * 3.5; a += 0.32) {
            const sr = (a / (Math.PI * 3.5)) * (eyeR * 0.76);
            const px = Math.cos(a + Math.PI) * sr;
            const py = Math.sin(a + Math.PI) * sr;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        };

        drawHypnoEye(eyeX, eyeY1, 1);
        drawHypnoEye(eyeX, eyeY2, -1);
        ctx.restore();

        // Orbiting dizzy stars & sparkles above the elephant's head
        const haloY = el.y + hopY - (isTusker ? 56 : 48);
        ctx.save();
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.88)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([9, 6]);
        ctx.lineDashOffset = -now * 72;
        ctx.beginPath();
        ctx.arc(el.x, el.y + hopY, isTusker ? 64 : 54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let st = 0; st < 4; st++) {
          const orbA = el.hypnoPhase * 0.55 + (st / 4) * Math.PI * 2;
          const sx = el.x + Math.cos(orbA) * 32;
          const sy = haloY + Math.sin(orbA) * 11;
          const starR = 6.5 + Math.sin(now * 12 + st) * 1.4;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(now * 5 + st);
          ctx.fillStyle = st % 2 === 0 ? '#fde047' : '#5eead4';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let pIdx = 0; pIdx < 8; pIdx++) {
            const rad = pIdx % 2 === 0 ? starR : starR * 0.4;
            const ang = (pIdx / 8) * Math.PI * 2;
            if (pIdx === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } else if (el.state === 'fleeing' && el.fleeStyle === 'startled') {
        // Wide shocked cartoon eyes & exclamation sparks while scrambling away!
        const leapHop =
          el.startledTimer > 1.25
            ? Math.sin(clamp((1.65 - el.startledTimer) / 0.4, 0, 1) * Math.PI) * 28
            : 0;
        const hopY = -leapHop - Math.abs(Math.sin(el.walkPhase * 1.4)) * 9;
        const rotOffset = Math.sin(el.walkPhase * 1.5) * 0.16;

        ctx.save();
        ctx.translate(el.x, el.y + hopY);
        ctx.rotate(el.angle + rotOffset);
        ctx.scale(1 + el.earFlare * 0.08, flipY * (1 + el.earFlare * 0.08));

        const eyeX = isTusker ? baseW * 0.16 : baseW * 0.21;
        const eyeY1 = isTusker ? -baseH * 0.15 : -baseH * 0.18;
        const eyeY2 = isTusker ? baseH * 0.15 : baseH * 0.12;

        for (const ey of [eyeY1, eyeY2]) {
          const eyeR = isTusker ? 10.5 : 9;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.arc(eyeX, ey, eyeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Tiny trembling panicked pupil
          const jx = Math.sin(now * 42 + el.id) * 1.5;
          const jy = Math.cos(now * 38 + ey) * 1.5;
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(eyeX + jx + 1.5, ey + jy, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Sweat / panic lines above startled elephant
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        const topY = el.y + hopY - (isTusker ? 52 : 44);
        for (const ox of [-10, 0, 10]) {
          ctx.beginPath();
          ctx.moveTo(el.x + ox, topY);
          ctx.lineTo(el.x + ox * 1.4, topY - 11);
          ctx.stroke();
        }
        ctx.restore();
      } else if (el.state !== 'fleeing') {
        // Glowing Eyes (visible even deep inside dark jungle borders!)
        ctx.save();
        ctx.translate(el.x, el.y);
        ctx.rotate(el.angle);
        const flipY = !isTusker && Math.cos(el.angle) < 0 ? -1 : 1;
        ctx.scale(1, flipY);

        const eyeX = isTusker ? baseW * 0.16 : baseW * 0.21;
        const eyeY1 = isTusker ? -baseH * 0.14 : -baseH * 0.17;
        const eyeY2 = isTusker ? baseH * 0.14 : baseH * 0.11;
        const eyePulse = 0.8 + 0.2 * Math.sin(now * 6 + el.id);

        const drawEye = (ex: number, ey: number) => {
          const glowR = isTusker ? 12 : 9;
          const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, glowR);
          eg.addColorStop(0, isTusker ? '#fff3b0' : '#fef9c3');
          eg.addColorStop(
            0.35,
            isTusker
              ? `rgba(255, 65, 30, ${0.95 * eyePulse})`
              : `rgba(255, 195, 45, ${0.9 * eyePulse})`,
          );
          eg.addColorStop(1, 'rgba(255, 80, 0, 0)');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(ex, ey, glowR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = isTusker ? '#ff6b35' : '#fde047';
          ctx.beginPath();
          ctx.arc(ex, ey, isTusker ? 3.2 : 2.6, 0, Math.PI * 2);
          ctx.fill();
        };

        drawEye(eyeX, eyeY1);
        drawEye(eyeX, eyeY2);
        ctx.restore();
      }

      // Ali Mantharaya target highlight ring & prompt on nearest eligible elephant in range
      if (s.mantraCharges > 0 && s.mantraTargetId === el.id) {
        const ringPulse = 0.5 + 0.5 * Math.sin(now * 9);
        const r = (isTusker ? 68 : 56) + ringPulse * 5;
        ctx.save();
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.92)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -now * 36;
        ctx.beginPath();
        ctx.arc(el.x, el.y, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([]);
        const promptLabel = touchRef.current.usingTouch
          ? 'TAP MANTRA'
          : 'Q: Mantra';
        ctx.font = `800 ${Math.round(13 * mobileTextScale)}px ${THEME.displayFont}`;
        ctx.textAlign = 'center';
        ctx.lineWidth = Math.max(2.5, 4 * mobileTextScale);
        ctx.strokeStyle = 'rgba(6, 9, 20, 0.95)';
        ctx.strokeText(promptLabel, el.x, el.y + r + 16);
        ctx.fillStyle = '#5eead4';
        ctx.fillText(promptLabel, el.x, el.y + r + 16);
        ctx.restore();
      }

      // Overhead Fear Meter (shown whenever lit by torch/fire, trampling, or partially scared)
      const distTorch = p.carryingSpeaker
        ? Math.hypot(el.x - p.x, el.y - p.y)
        : Math.hypot(el.x - tip.x, el.y - tip.y);
      const showBar =
        el.state !== 'fleeing' &&
        el.state !== 'hypnotized' &&
        (el.fear > 0.5 || el.state === 'trampling' || distTorch < 250);

      if (showBar) {
        const barW = isTusker ? 76 : 58;
        const barH = 8;
        const bx = el.x - barW / 2;
        const by = el.y - (isTusker ? 54 : 44);
        const fearFrac = clamp(el.fear / Math.max(1, el.fearMax), 0, 1);

        ctx.save();
        ctx.fillStyle = 'rgba(8, 12, 24, 0.82)';
        ctx.strokeStyle =
          fearFrac > 0.65
            ? '#fb923c'
            : el.state === 'trampling'
              ? '#ef4444'
              : 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 1.5;
        drawRoundedRectPath(ctx, bx - 1, by - 1, barW + 2, barH + 2, 4);
        ctx.fill();
        ctx.stroke();

        if (fearFrac > 0) {
          ctx.fillStyle =
            fearFrac > 0.7
              ? '#fde047'
              : isTusker
                ? '#f97316'
                : '#fbbf24';
          drawRoundedRectPath(ctx, bx, by, Math.max(2, barW * fearFrac), barH, 3);
          ctx.fill();
        }

        if (el.state === 'trampling') {
          ctx.font = `700 11px ${THEME.bodyFont}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fca5a5';
          ctx.fillText('TRAMPLING!', el.x, by - 5);
        } else if (isTusker) {
          ctx.font = `700 10px ${THEME.bodyFont}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fdba74';
          ctx.fillText('TUSKER', el.x, by - 5);
        }
        ctx.restore();
      }
    }

    // Pulsing Red Alert Ring on Trampled Crop Patches (visible through darkness!)
    for (const crop of s.crops) {
      if (!crop.underAttack) continue;
      const pulse = 0.5 + 0.5 * Math.sin(now * 10);
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(crop.x, crop.y, 88 + pulse * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle red screen rim vignette when crops are being trampled
    if (s.damageAlertPulse > 0.05) {
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${s.damageAlertPulse * 0.5})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, canvasWidth - 14, canvasHeight - 14);
      ctx.restore();
    }

    // Refuel Floating Label when low fuel
    if (
      gameStateRef.current.status === 'PLAYING' &&
      !p.carryingSpeaker &&
      (lowFuel || p.isRefueling)
    ) {
      ctx.save();
      ctx.font = `700 ${Math.round(13 * mobileTextScale)}px ${THEME.displayFont}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = p.isRefueling ? '#fef08a' : '#fbbf24';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 6;
      ctx.fillText(
        p.isRefueling ? 'REFUELING OIL...' : 'REFUEL AT OIL POT',
        activeLayout.campfire.x,
        activeLayout.campfire.y - 52,
      );
      ctx.restore();
    }

    // Desktop Mouse Aim Reticle OR Subtle Touch Directional Aim Chevron
    if (gameStateRef.current.status === 'PLAYING') {
      if (touchRef.current.usingTouch) {
        const aimR = 52;
        const ax = p.x + Math.cos(p.renderAimAngle) * aimR;
        const ay = p.y + Math.sin(p.renderAimAngle) * aimR;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(p.renderAimAngle);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, -6);
        ctx.lineTo(4, 0);
        ctx.lineTo(-6, 6);
        ctx.stroke();
        ctx.restore();
      } else if (actionQueuesRef.current.mouseMoved) {
        const mx = actionQueuesRef.current.mouseX;
        const my = actionQueuesRef.current.mouseY;
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(mx, my, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 159, 28, 0.9)';
        ctx.beginPath();
        ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Floating Score & Feedback Popups (responsive scale for mobile & desktop)
    for (const ft of s.floatingTexts) {
      const alpha = clamp(ft.life / Math.max(0.05, ft.maxLife), 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.max(10, Math.round(17 * ft.scale * mobileTextScale))}px ${THEME.displayFont}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = Math.max(2.5, 4 * mobileTextScale);
      ctx.strokeStyle = 'rgba(6, 9, 20, 0.9)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore(); // end screen shake
  };

  // --- GAME LOOP (Ref-cached, empty dependency array) ---
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  useEffect(() => {
    let raf = 0;
    let lastFrameMs = 0;
    let slowFrames = 0;
    const loop = (time: number) => {
      // Dynamic Low-FPS guard: auto-reduces visual overhead on slower mobile GPUs
      if (lastFrameMs > 0) {
        const frameMs = time - lastFrameMs;
        if (frameMs > 23 && frameMs < 200) {
          slowFrames += 1;
          if (slowFrames >= 70 && !lowQualityModeRef.current) {
            lowQualityModeRef.current = true;
          }
        } else if (frameMs < 19 && slowFrames > 0) {
          slowFrames = Math.max(0, slowFrames - 2);
        }
      }
      lastFrameMs = time;

      // --- GLOBAL PAUSE / ESC LOGIC ---
      if (inputRef.current) {
        const cancelPressed = inputRef.current.actions.cancel;
        if (cancelPressed && !lastCancelRef.current) {
          const currentStatus = gameStateRef.current.status;
          if (isHowToPlayOpenRef.current) {
            setIsHowToPlayOpen(false);
          } else if (currentStatus === 'PLAYING') {
            setIsGameMenuOpen((prev) => !prev);
          } else if (currentStatus === 'START') {
            exitChat({}).catch(() => {});
          } else if (
            ['GAME_OVER', 'VICTORY', 'LEVEL_COMPLETE'].includes(currentStatus)
          ) {
            setGameState((prev) => ({...prev, status: 'START'}));
          }
        }
        lastCancelRef.current = cancelPressed;
      }

      stepperRef.current?.(time, (dt) => updateRef.current(dt));

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawRef.current(ctx);

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const isMusicPlaying =
    gameState.status === 'PLAYING' && !isGameMenuOpen && !isHowToPlayOpen;

  const cropPct = clamp(
    Math.round((hud.cropHealth / Math.max(1, hud.maxCropHealth)) * 100),
    0,
    100,
  );
  const fuelPct = clamp(
    Math.round((hud.fuel / Math.max(1, hud.maxFuel)) * 100),
    0,
    100,
  );

  // Compute exact aspect-locked CSS dimensions inside the measured flex-1 playfield container
  const canvasAspect = canvasWidth / canvasHeight;
  let fittedCanvasWidth: string = `min(100%, calc(100dvh * ${canvasWidth} / ${canvasHeight}))`;
  let fittedCanvasHeight: string = 'auto';
  if (wrapperSize.width > 0 && wrapperSize.height > 0) {
    const byHeight = wrapperSize.height * canvasAspect;
    if (byHeight <= wrapperSize.width) {
      fittedCanvasHeight = `${Math.floor(wrapperSize.height)}px`;
      fittedCanvasWidth = `${Math.floor(byHeight)}px`;
    } else {
      fittedCanvasWidth = `${Math.floor(wrapperSize.width)}px`;
      fittedCanvasHeight = `${Math.floor(wrapperSize.width / canvasAspect)}px`;
    }
  }
  const isPortraitViewport =
    wrapperSize.width > 0 &&
    wrapperSize.height > wrapperSize.width * 1.15;

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden overscroll-none touch-none flex flex-col bg-[#060914] text-amber-50 select-none"
      style={{
        fontFamily: THEME.bodyFont,
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}>
      {/* Distinctive Thematic Typography & Mobile Rotate Keyframe */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');
        @keyframes phoneRotate90 {
          0%, 18% { transform: rotate(0deg); }
          45%, 78% { transform: rotate(-90deg); }
          100% { transform: rotate(0deg); }
        }
      `}</style>

      {!assetsReady && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060914] text-amber-100">
          <div className="w-full max-w-sm rounded-2xl bg-gradient-to-b from-[#21130a] via-[#150c07] to-[#0d0805] border-2 border-amber-500/70 shadow-[0_0_50px_rgba(245,158,11,0.28)] p-5 sm:p-6 flex flex-col items-center text-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center shadow-inner">
              <Sparkles size={28} className="text-amber-400 animate-pulse" />
            </div>

            <div className="flex flex-col gap-1">
              <h1
                className="text-xl sm:text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500"
                style={{fontFamily: THEME.displayFont}}>
                පන්දම දල්වමින්...
              </h1>
              <p className="text-[11px] sm:text-xs text-amber-100/80">
                සියලු රූප හා ශබ්ද Cache වෙත සූදානම් කරමින් පවතී
              </p>
            </div>

            {/* Smooth Progress Bar */}
            <div className="w-full flex flex-col gap-1.5">
              <div className="w-full h-3.5 rounded-full bg-black/60 border border-amber-500/40 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-600 via-amber-400 to-yellow-300 transition-all duration-200 shadow-[0_0_12px_rgba(251,191,36,0.7)]"
                  style={{width: `${loadProgress}%`}}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold text-amber-300/90 px-0.5">
                <span>
                  සම්පත් {loadedCount}/{totalCount}
                </span>
                <span>{loadProgress}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <BackgroundMusic
        url={BACKGROUND_MUSIC_URL}
        isPlaying={isMusicPlaying}
        isMuted={musicMuted}
        volume={(hud.carryingSpeaker && hud.speakerRemaining > 0) || isMantraPlaying ? 0.02 : 0.15}
      />

      {/* PLAYFIELD CANVAS CONTAINER (full-screen canvas with floating PNG HUD overlay) */}
      <div
        ref={canvasWrapperRef}
        className="flex-1 w-full h-full min-h-0 flex items-center justify-center bg-[#040711] relative overflow-hidden">
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            aspectRatio: `${canvasWidth} / ${canvasHeight}`,
            width: fittedCanvasWidth,
            height: fittedCanvasHeight,
            WebkitTouchCallout: 'none',
          }}
          className={`block max-w-full max-h-full touch-none select-none bg-[#060914] shadow-2xl ${
            assetsReady ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* FLOATING RUSTIC PNG HUD OVERLAY (single clean responsive row on mobile landscape & desktop) */}
        {assetsReady && gameState.status === 'PLAYING' && (
          <div className="absolute top-1 sm:top-2 inset-x-1.5 sm:inset-x-3 z-20 pointer-events-none flex items-start justify-between gap-1 sm:gap-2">
            {/* Left & Center-Left HUD Blocks */}
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 md:gap-2 min-w-0">
              {/* 1. වගාව (Crop Health PNG Block) */}
              <div
                className={`relative shrink-0 [container-type:inline-size] h-9 [@media(min-width:768px)_and_(min-height:540px)]:h-12 lg:h-14 aspect-[616/201] select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] ${
                  hud.isCropAlert ? 'animate-pulse drop-shadow-[0_0_14px_rgba(239,68,68,0.9)]' : ''
                }`}>
                <img
                  src="assets/ui/hud_crop_bar.webp"
                  alt="වගාව"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                {/* Recessed live health bar + Sinhala label */}
                <div className="absolute left-[33%] right-[9%] top-[30%] bottom-[30%] rounded-sm overflow-hidden flex items-center justify-center bg-black/35">
                  <div
                    className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                      cropPct > 50
                        ? 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-400'
                        : cropPct > 25
                          ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-400'
                          : 'bg-gradient-to-r from-red-700 via-red-500 to-orange-400'
                    }`}
                    style={{width: `${cropPct}%`}}
                  />
                  <div className="absolute inset-x-0 top-0 h-[42%] bg-white/15 pointer-events-none" />
                  <span
                    className="relative z-10 font-extrabold text-amber-50 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)] whitespace-nowrap"
                    style={{fontFamily: THEME.displayFont, fontSize: '8cqw', lineHeight: 1}}>
                    වගාව {cropPct}%
                  </span>
                </div>
              </div>

              {/* 2. පන්දම (Torch Fuel PNG Block) */}
              <div
                className={`relative shrink-0 [container-type:inline-size] h-9 [@media(min-width:768px)_and_(min-height:540px)]:h-12 lg:h-14 aspect-[612/196] select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] ${
                  hud.isRefueling
                    ? 'drop-shadow-[0_0_14px_rgba(253,224,71,0.9)]'
                    : hud.isLowFuel
                      ? 'animate-pulse drop-shadow-[0_0_14px_rgba(249,115,22,0.9)]'
                      : ''
                }`}>
                <img
                  src="assets/ui/hud_torch_bar.webp"
                  alt="පන්දම"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                {/* Recessed live fuel bar + Sinhala label */}
                <div className="absolute left-[36.5%] right-[7%] top-[30%] bottom-[30%] rounded-sm overflow-hidden flex items-center justify-center bg-black/35">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-orange-600 via-amber-500 to-yellow-300 transition-all duration-150"
                    style={{width: `${fuelPct}%`}}
                  />
                  <div className="absolute inset-x-0 top-0 h-[42%] bg-white/15 pointer-events-none" />
                  <span
                    className="relative z-10 font-extrabold text-amber-50 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)] whitespace-nowrap"
                    style={{fontFamily: THEME.displayFont, fontSize: '7.4cqw', lineHeight: 1}}>
                    පන්දම {fuelPct}%
                  </span>
                </div>
              </div>

              {/* 3. අලි වෙඩි (Ali Wedi PNG Block) */}
              <div className="relative shrink-0 [container-type:inline-size] h-9 [@media(min-width:768px)_and_(min-height:540px)]:h-12 lg:h-14 aspect-[392/173] select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]">
                <img
                  src="assets/ui/hud_wedi_badge.webp"
                  alt="වෙඩි"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                <div className="absolute left-[43%] right-[7%] top-[24%] bottom-[24%] flex items-center justify-center">
                  <span
                    className="font-extrabold text-amber-100 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)] whitespace-nowrap"
                    style={{fontFamily: THEME.displayFont, fontSize: '10cqw', lineHeight: 1}}>
                    වෙඩි {hud.firecrackers}/{hud.maxFirecrackers}
                  </span>
                </div>
              </div>

              {/* 4. අලි මන්තර (Mantra PNG Block) */}
              <div
                className={`relative shrink-0 [container-type:inline-size] h-9 [@media(min-width:768px)_and_(min-height:540px)]:h-12 lg:h-14 aspect-[402/172] select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] ${
                  hud.mantraInRange
                    ? 'animate-pulse drop-shadow-[0_0_16px_rgba(45,212,191,0.95)]'
                    : ''
                }`}>
                <img
                  src="assets/ui/hud_mantra_badge.webp"
                  alt="මන්තර"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                <div className="absolute left-[42%] right-[7%] top-[22%] bottom-[22%] flex flex-col items-center justify-center leading-none">
                  <span
                    className="font-extrabold text-teal-100 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)] whitespace-nowrap"
                    style={{fontFamily: THEME.displayFont, fontSize: '8cqw', lineHeight: 1}}>
                    මන්තර {hud.mantraCharges}/{hud.maxMantraCharges}
                  </span>
                  {!showTouchControls && (
                    <span className="font-bold text-teal-300/90 drop-shadow" style={{fontSize: '5.5cqw', lineHeight: 1, marginTop: '1cqw'}}>
                      Q / F
                    </span>
                  )}
                </div>
              </div>

              {/* USB Ready OR Carrying RGB Party Speaker Countdown / Dead Battery Pill */}
              {hud.carryingSpeaker ? (
                hud.speakerRemaining > 0 ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-fuchsia-950/90 border-2 border-fuchsia-300/80 text-fuchsia-100 text-[10px] sm:text-xs font-extrabold whitespace-nowrap shadow-[0_0_18px_rgba(232,121,249,0.55)]">
                    <img
                      src="assets/props/jbl_speaker.webp"
                      alt="RGB Party Speaker"
                      className="h-5 w-auto object-contain shrink-0 drop-shadow-[0_0_6px_rgba(34,211,238,0.9)]"
                    />
                    <span className="max-[460px]:hidden">RGB ස්පීකර්</span>
                    <div className="w-8 sm:w-12 h-2 bg-slate-900 rounded-full overflow-hidden border border-white/20">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 transition-all duration-100"
                        style={{
                          width: `${clamp(
                            Math.round(
                              (hud.speakerRemaining /
                                Math.max(1, hud.speakerDuration)) *
                                100,
                            ),
                            0,
                            100,
                          )}%`,
                        }}
                      />
                    </div>
                    <span>{Math.ceil(hud.speakerRemaining)}s</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-red-950/95 border-2 border-red-400/90 text-amber-100 text-[10px] sm:text-xs font-extrabold whitespace-nowrap animate-pulse shadow-[0_0_18px_rgba(239,68,68,0.65)]">
                    <span>🔋 බැටරි ඉවරයි — පන්දම ගන්න!</span>
                  </div>
                )
              ) : (
                hud.usbCount > 0 && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-cyan-950/90 border-2 border-cyan-300/80 text-cyan-100 text-[10px] sm:text-xs font-extrabold whitespace-nowrap animate-pulse shadow-[0_0_16px_rgba(34,211,238,0.5)]">
                    <img
                      src="assets/props/usb_drive.webp"
                      alt="USB Ready"
                      className="h-3 w-auto object-contain shrink-0"
                    />
                    <span className="text-cyan-300/80 max-[380px]:hidden">→</span>
                    <img
                      src="assets/props/jbl_speaker.webp"
                      alt="House RGB Party Speaker"
                      className="h-4 w-auto object-contain shrink-0 drop-shadow-[0_0_4px_rgba(232,121,249,0.85)]"
                    />
                    <span>USB සූදානම්</span>
                    {hud.usbCount > 1 && (
                      <span className="text-fuchsia-300">x{hud.usbCount}</span>
                    )}
                  </div>
                )
              )}

              {/* Active සාටකේ Countdown Badge */}
              {hud.wearingSatake && (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-red-950/95 border-2 border-amber-400/90 text-amber-100 text-[10px] sm:text-xs font-extrabold whitespace-nowrap animate-pulse shadow-[0_0_18px_rgba(220,38,38,0.65)]">
                  <span className="inline-block w-3 h-3 rounded-full bg-gradient-to-br from-red-500 to-amber-400 border border-yellow-200 shrink-0" />
                  <span>සාටකේ</span>
                  <div className="w-8 sm:w-12 h-2 bg-slate-900 rounded-full overflow-hidden border border-white/20">
                    <div
                      className="h-full bg-gradient-to-r from-red-600 via-red-400 to-amber-300 transition-all duration-100"
                      style={{
                        width: `${clamp(
                          Math.round(
                            (hud.satakeRemaining /
                              Math.max(1, hud.satakeDuration)) *
                              100,
                          ),
                          0,
                          100,
                        )}%`,
                      }}
                    />
                  </div>
                  <span>{Math.ceil(hud.satakeRemaining)}s</span>
                </div>
              )}

              {/* 4b. දළ ගාන (Tusks Collected Counter Badge — Mission 2 only when සාටකේ is active) */}
              {((hud.level === 2 && (TEMP_UNLOCK_ALL_LEVELS || clearedLevels.includes(1))) || hud.tusksCollected > 0) && (
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#2a170c]/95 border-2 border-amber-400/75 text-yellow-100 text-[11px] sm:text-xs md:text-sm font-extrabold whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                  style={{fontFamily: THEME.displayFont}}>
                  <TuskIcon className="w-5 h-4 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" />
                  <span>දළ {hud.tusksCollected}</span>
                </div>
              )}

              {/* 4c. Carrying Bear Badge (Level 3) */}
              {hud.carryingBear && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-950/95 border-2 border-amber-400 text-amber-100 text-[10px] sm:text-xs font-extrabold whitespace-nowrap animate-pulse shadow-[0_0_16px_rgba(245,158,11,0.55)]">
                  <span>🐻 වලහා අතේ</span>
                  <span className="hidden sm:inline text-yellow-300">(B / Q)</span>
                </div>
              )}
            </div>

            {/* Right HUD Group: Wave & Score Crest Banner + Wooden Shield Menu Button */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* 5. මට්ටම / රැල්ල / ලකුණු (Wave & Score PNG Banner) */}
              <div className="relative shrink-0 [container-type:inline-size] h-9 [@media(min-width:768px)_and_(min-height:540px)]:h-[52px] lg:h-[60px] aspect-[532/218] select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                <img
                  src="assets/ui/hud_wave_banner.webp"
                  alt="මට්ටම සහ ලකුණු"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                <div className="absolute left-[15%] right-[15%] top-[24%] bottom-[24%] flex flex-col items-center justify-center leading-tight">
                  <span
                    className="font-extrabold text-amber-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] whitespace-nowrap"
                    style={{fontFamily: THEME.displayFont, fontSize: '6cqw', lineHeight: 1.1}}>
                    ම{hud.level}·රැ{hud.wave}/{hud.totalWaves} • {hud.levelShortName}
                  </span>
                  <span
                    className="font-extrabold text-yellow-300 drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.95)] whitespace-nowrap"
                    style={{fontFamily: THEME.displayFont, fontSize: '8.5cqw', lineHeight: 1.1}}>
                    ලකුණු {gameState.score}
                  </span>
                </div>
              </div>

              {/* 6. මෙනුව (Wooden Shield Menu PNG Button) */}

            <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen((prev) => !prev);
                }}
                aria-label="ක්‍රීඩා මෙනුව"
                title="මෙනුව"
                className="pointer-events-auto relative shrink-0 h-8 [@media(min-width:768px)_and_(min-height:540px)]:h-12 lg:h-14 aspect-[189/210] cursor-pointer transition-transform hover:scale-105 active:scale-95 drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] focus:outline-none">
                <img
                  src="assets/ui/hud_menu_btn.webp"
                  alt="මෙනුව"
                  draggable={false}
                  className="w-full h-full object-contain"
                />
              </button>
            </div>
          </div>
        )}

        {/* Non-blocking Transient Wave Banner (fluid screen-responsive sizing on mobile & desktop) */}
        {assetsReady &&
          gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isHowToPlayOpen &&
          hud.bannerText && (
            <div
              className="absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none max-w-[calc(100%-16px)] truncate rounded-full bg-[#1a0f08]/90 border border-amber-400/70 text-amber-200 font-extrabold tracking-wide shadow-[0_4px_16px_rgba(0,0,0,0.8)] text-center leading-tight"
              style={{
                top: 'clamp(42px, 11dvh, 76px)',
                fontSize: 'clamp(9px, 1.55vw, 14px)',
                padding: 'clamp(3px, 0.7dvh, 6px) clamp(10px, 2vw, 18px)',
              }}>
              {hud.bannerText}
            </div>
          )}

      </div>

      {/* TWO-THUMB MOBILE TOUCH CONTROLS (sibling outside canvas; hidden automatically on mouse/keyboard) */}
      {assetsReady &&
        showTouchControls &&
        gameState.status === 'PLAYING' &&
        !isGameMenuOpen &&
        !isHowToPlayOpen && (
          <div className="fixed inset-0 z-30 pointer-events-none">
            <FloatingStick
              touch={touchRef}
              radius={Math.round(
                getConfig('stickRadiusPx') *
                  SENSITIVITY_PRESETS[sensitivity].stickRadiusMult,
              )}
              axis="xy"
              className="w-[42%] max-w-[200px] h-[46%] max-h-[190px] min-h-[120px]"
              style={{
                left: 'max(6px, env(safe-area-inset-left, 0px))',
                bottom: 'max(8px, env(safe-area-inset-bottom, 0px))',
              }}
            />

            <div
              className="absolute flex flex-wrap justify-end items-end gap-2 max-w-[calc(50%-16px)]"
              style={{
                right: 'max(10px, env(safe-area-inset-right, 0px))',
                bottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
              }}>
              {hud.carryingBear && (
                <TapButton
                  touch={touchRef}
                  name="bear"
                  className="relative shrink-0 w-14 h-14 sm:w-16 sm:h-16 animate-pulse drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]">
                  <img
                    src="assets/ui/btn_bear.webp"
                    alt="වලහා"
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none"
                  />
                </TapButton>
              )}
              <TapButton
                touch={touchRef}
                name="mantra"
                className={`relative shrink-0 w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)] ${
                  hud.mantraCharges <= 0
                    ? 'opacity-50 grayscale'
                    : hud.mantraInRange
                      ? 'animate-pulse drop-shadow-[0_0_14px_rgba(45,212,191,0.95)]'
                      : ''
                }`}>
                <img
                  src="assets/ui/btn_mantra.webp"
                  alt="මන්තර"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-black/85 border border-teal-300 text-[10px] font-extrabold text-teal-100 flex items-center justify-center pointer-events-none">
                  {hud.mantraCharges}
                </span>
              </TapButton>
              <TapButton
                touch={touchRef}
                name="firecracker"
                className={`relative shrink-0 w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)] ${
                  hud.firecrackers <= 0 ? 'opacity-50 grayscale' : ''
                }`}>
                <img
                  src="assets/ui/btn_wedi.webp"
                  alt="වෙඩි"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-black/85 border border-red-300 text-[10px] font-extrabold text-red-100 flex items-center justify-center pointer-events-none">
                  {hud.firecrackers}
                </span>
              </TapButton>
              <TapButton
                touch={touchRef}
                name="wave"
                className={`relative shrink-0 w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)] ${
                  hud.carryingSpeaker
                    ? hud.speakerRemaining <= 0
                      ? 'opacity-40 grayscale'
                      : hud.bassPulseReady
                        ? 'drop-shadow-[0_0_16px_rgba(232,121,249,0.95)]'
                        : 'opacity-60'
                    : ''
                }`}>
                <img
                  src="assets/ui/btn_wave.webp"
                  alt="පන්දම"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                {hud.carryingSpeaker && (
                  <span
                    className={`absolute inset-x-0 bottom-0 mx-auto w-fit px-1.5 rounded-full border text-[9px] font-extrabold pointer-events-none ${
                      hud.speakerRemaining <= 0
                        ? 'bg-red-950/95 border-red-400 text-red-200'
                        : 'bg-fuchsia-900/95 border-fuchsia-300 text-fuchsia-100'
                    }`}>
                    {hud.speakerRemaining <= 0 ? '0%' : 'බේස්'}
                  </span>
                )}
              </TapButton>
            </div>
          </div>
        )}

      {/* START SCREEN OVERLAY — every size is relative to the frame width (cqw) so text always stays inside the wooden board */}
      {gameState.status === 'START' && !autoStartPending && assetsReady && (
        <MenuOverlay tone="neutral" zIndex={40}>
          <div
            className="relative w-[min(96vw,calc(94dvh*1098/805),780px)] aspect-[1098/805] select-none drop-shadow-[0_20px_50px_rgba(0,0,0,0.92)]"
            style={{containerType: 'inline-size'}}>
            <img
              src="assets/ui/start_screen_frame.webp"
              alt="පන්දම: රාත්‍රී පැල රැකීම"
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
            />

            {/* Safe area = inside the dark wood panel, clear of the elephant trunk & corner ropes */}
            <div
              className="absolute flex flex-col items-center justify-around text-center overflow-hidden"
              style={{left: '18.5%', right: '18.5%', top: '42.5%', bottom: '15.5%'}}>
              <div className="flex flex-col items-center w-full">
                <h1
                  className="font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)] w-full"
                  style={{fontFamily: THEME.displayFont, fontSize: 'max(13px, 3.3cqw)', lineHeight: 1.2}}>
                  පන්දම: රාත්‍රී පැල රැකීම
                </h1>
                <p
                  className="text-amber-100/90 font-semibold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] w-full"
                  style={{fontSize: 'max(9px, 1.6cqw)', lineHeight: 1.3, marginTop: '0.3cqw'}}>
                  රාත්‍රී 3ක හේන් රැකීම • අලුයම උදාවන තෙක් වගාවන් රැකගන්න
                </p>
              </div>

              <div
                className="flex items-center justify-center rounded-xl bg-black/40 border border-amber-400/30 font-extrabold text-amber-200 whitespace-nowrap"
                style={{fontSize: 'max(8px, 1.4cqw)', gap: '0.8cqw', padding: '0.5cqw 0.9cqw'}}>
                {[
                  {lvl: 1, label: '1. ගමේ හේන', activeCls: 'bg-amber-400/25 border-amber-300 text-amber-200'},
                  {lvl: 2, label: '2. වැව් ඉවුර', activeCls: 'bg-sky-400/25 border-sky-300 text-sky-200'},
                  {lvl: 3, label: '3. මහ කැලෑව', activeCls: 'bg-emerald-400/25 border-emerald-300 text-emerald-200'},
                ].map((item, idx) => {
                  const unlocked = isLevelUnlocked(item.lvl, clearedLevels);
                  const active = selectedLevel === item.lvl;
                  return (
                    <React.Fragment key={item.lvl}>
                      {idx > 0 && <span className="text-amber-500/70">→</span>}
                      <button
                        type="button"
                        onClick={() => previewLevelOnStart(item.lvl)}
                        className={`rounded-lg border transition-all flex items-center ${
                          active
                            ? `${item.activeCls} shadow-sm`
                            : unlocked
                              ? 'border-transparent text-amber-100/80 hover:text-amber-100 hover:bg-white/10'
                              : 'border-transparent text-amber-100/35 cursor-not-allowed'
                        }`}
                        style={{padding: '0.35cqw 0.9cqw', gap: '0.4cqw'}}>
                        {!unlocked && <Lock style={{width: '1.35cqw', height: '1.35cqw', minWidth: 8}} className="shrink-0" />}
                        <span>{item.label}</span>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>

              <div className="w-full grid grid-cols-2" style={{gap: '1.6cqw'}}>
                <button
                  type="button"
                  onClick={initGame}
                  autoFocus
                  data-testid="start-button"
                  className="w-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 hover:from-yellow-300 hover:via-amber-400 hover:to-orange-400 text-slate-950 font-extrabold shadow-[0_0_20px_rgba(245,158,11,0.45)] transition-all active:scale-[0.97] flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(30px, 4.8cqw)', fontSize: 'max(9px, 1.7cqw)', gap: '0.8cqw', padding: '0 1cqw'}}>
                  <Play style={{width: 'max(11px, 2cqw)', height: 'max(11px, 2cqw)'}} className="shrink-0" />
                  <span>රාත්‍රී මුරය අරඹන්න</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsHowToPlayOpen(true);
                  }}
                  className="w-full rounded-full bg-[#1a0f08]/90 hover:bg-[#2a180d] border border-amber-400/55 text-amber-100 font-bold transition-all active:scale-[0.97] flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(30px, 4.8cqw)', fontSize: 'max(9px, 1.7cqw)', gap: '0.8cqw', padding: '0 1cqw'}}>
                  <HelpCircle style={{width: 'max(11px, 2cqw)', height: 'max(11px, 2cqw)'}} className="shrink-0" />
                  <span>ක්‍රීඩා කරන ආකාරය</span>
                </button>
              </div>

              {(bestScore > 0 || nightsSurvived > 0) && (
                <div
                  className="flex w-full items-center justify-center font-extrabold text-amber-200/95 drop-shadow whitespace-nowrap"
                  style={{fontSize: 'max(8px, 1.45cqw)', gap: '2.5cqw'}}>
                  <span className="flex items-center" style={{gap: '0.5cqw'}}>
                    <Trophy style={{width: '1.7cqw', height: '1.7cqw', minWidth: 9}} className="text-yellow-400" />
                    හොඳම ලකුණු: {bestScore}
                  </span>
                  <span>රැකගත් රාත්‍රී: {nightsSurvived}</span>
                </div>
              )}
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* GAME MENU / PAUSE OVERLAY — wooden board, sizes relative to board width (cqw) */}
      {isGameMenuOpen && gameState.status === 'PLAYING' && (
        <MenuOverlay tone="neutral" zIndex={45}>
          <div
            className="relative w-[min(96vw,calc(94dvh*1135/802),720px)] aspect-[1135/802] select-none drop-shadow-[0_18px_45px_rgba(0,0,0,0.92)]"
            style={{containerType: 'inline-size'}}>
            <img
              src="assets/ui/menu_board_frame.webp"
              alt=""
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
            />
            <div
              className="absolute flex flex-col items-center justify-around overflow-hidden"
              style={{left: '21%', right: '17%', top: '18%', bottom: '19%', gap: '0.8cqw'}}>
              <h2
                className="font-extrabold text-amber-300 text-center drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)]"
                style={{fontFamily: THEME.displayFont, fontSize: 'max(15px, 3.6cqw)', lineHeight: 1.15}}>
                ක්‍රීඩා මෙනුව
              </h2>

              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                }}
                className="w-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 hover:from-yellow-300 hover:to-amber-400 text-slate-950 font-extrabold transition-colors flex items-center justify-center whitespace-nowrap"
                style={{minHeight: 'max(30px, 5.2cqw)', fontSize: 'max(10px, 2cqw)', gap: '0.8cqw'}}>
                <Play style={{width: 'max(12px, 2.4cqw)', height: 'max(12px, 2.4cqw)'}} />
                <span>මුරය දිගටම කරන්න</span>
              </button>

              <div
                className="w-full flex items-center justify-between rounded-xl bg-black/40 border border-amber-400/35"
                style={{padding: '0.6cqw 1.4cqw', gap: '1cqw'}}>
                <span className="font-bold text-amber-200 whitespace-nowrap" style={{fontSize: 'max(9px, 1.7cqw)'}}>
                  සංවේදීතාව:
                </span>
                <div className="flex items-center" style={{gap: '0.6cqw'}}>
                  {(['low', 'medium', 'high'] as const).map((lvl) => {
                    const active = sensitivity === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setSensitivity(lvl);
                          writeStoredSensitivity(lvl);
                        }}
                        className={`rounded-lg font-extrabold transition-colors ${
                          active
                            ? 'bg-amber-400 text-slate-950 shadow-sm'
                            : 'bg-slate-800 text-amber-100/80 hover:bg-slate-700'
                        }`}
                        style={{fontSize: 'max(9px, 1.6cqw)', padding: '0.5cqw 1.5cqw'}}>
                        {SENSITIVITY_PRESETS[lvl].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="w-full grid grid-cols-2" style={{gap: '1cqw'}}>
                {[
                  {
                    key: 'sfx',
                    icon: sfxMuted ? VolumeX : Volume2,
                    label: `ශබ්ද: ${sfxMuted ? 'අක්‍රියයි' : 'සක්‍රියයි'}`,
                    cls: 'bg-slate-800 hover:bg-slate-700 border-amber-400/40 text-amber-100',
                    onClick: () => {
                      const nextMuted = gameAudio.toggleMute();
                      setSfxMuted(nextMuted);
                      if (!nextMuted) gameAudio.playCrispClick();
                    },
                  },
                  {
                    key: 'music',
                    icon: musicMuted ? VolumeX : Volume2,
                    label: `සංගීතය: ${musicMuted ? 'අක්‍රියයි' : 'සක්‍රියයි'}`,
                    cls: 'bg-slate-800 hover:bg-slate-700 border-amber-400/40 text-amber-100',
                    onClick: () => {
                      gameAudio.playCrispClick();
                      setMusicMuted((prev) => !prev);
                    },
                  },
                  {
                    key: 'assist',
                    icon: Shield,
                    label: `සහාය: ${assistOn ? 'සක්‍රියයි' : 'අක්‍රියයි'}`,
                    cls: assistOn
                      ? 'bg-emerald-900/80 border-emerald-400 text-emerald-100'
                      : 'bg-slate-800 hover:bg-slate-700 border-amber-400/40 text-amber-100',
                    onClick: () => {
                      gameAudio.playCrispClick();
                      setAssistOn((prev) => !prev);
                    },
                  },
                  {
                    key: 'help',
                    icon: HelpCircle,
                    label: 'ක්‍රීඩා කරන ආකාරය',
                    cls: 'bg-slate-800 hover:bg-slate-700 border-amber-400/40 text-amber-100',
                    onClick: () => {
                      gameAudio.playCrispClick();
                      setIsHowToPlayOpen(true);
                    },
                  },
                  {
                    key: 'restart',
                    icon: RotateCw,
                    label: 'මට්ටම යළි අරඹන්න',
                    cls: 'bg-slate-800 hover:bg-slate-700 border-amber-400/40 text-amber-100',
                    onClick: () => {
                      gameAudio.playCrispClick();
                      setIsGameMenuOpen(false);
                      startRun(gameStateRef.current.level, levelStartScoreRef.current);
                    },
                  },
                  {
                    key: 'home',
                    icon: Home,
                    label: 'මුල් තිරයට',
                    cls: 'bg-red-950/80 hover:bg-red-900/90 border-red-400/50 text-red-100',
                    onClick: () => {
                      gameAudio.playCrispClick();
                      setIsGameMenuOpen(false);
                      setIsHowToPlayOpen(false);
                      setGameState((prev) => ({...prev, status: 'START'}));
                    },
                  },
                ].map((b) => (
                  <button
                    key={b.key}
                    type="button"
                    onClick={b.onClick}
                    className={`rounded-xl border font-bold flex items-center justify-center whitespace-nowrap overflow-hidden ${b.cls}`}
                    style={{minHeight: 'max(28px, 4.6cqw)', fontSize: 'max(9px, 1.65cqw)', gap: '0.6cqw', padding: '0 0.6cqw'}}>
                    <b.icon style={{width: 'max(11px, 2cqw)', height: 'max(11px, 2cqw)'}} className="shrink-0" />
                    <span>{b.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* HOW TO PLAY OVERLAY — wooden board (stacks above Start or Game Menu), sizes relative to board width (cqw) */}
      {isHowToPlayOpen && (
        <MenuOverlay tone="neutral" zIndex={60}>
          <div
            className="relative w-[min(96vw,calc(94dvh*1135/802),720px)] aspect-[1135/802] select-none drop-shadow-[0_18px_45px_rgba(0,0,0,0.92)]"
            style={{containerType: 'inline-size'}}>
            <img
              src="assets/ui/menu_board_frame.webp"
              alt=""
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
            />
            <div
              className="absolute flex flex-col items-center justify-around overflow-hidden"
              style={{left: '20%', right: '16%', top: '16.5%', bottom: '18.5%', gap: '0.5cqw'}}>
              <h2
                className="font-extrabold text-amber-300 text-center drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)]"
                style={{fontFamily: THEME.displayFont, fontSize: 'max(14px, 3.3cqw)', lineHeight: 1.1}}>
                ක්‍රීඩා කරන ආකාරය
              </h2>

              <div className="w-full flex flex-col" style={{gap: '0.6cqw'}}>
                {[
                  {
                    t: '1. මුර සංචාරය සහ පන්දම වැනීම',
                    d: 'WASD / ඊතල යතුරු (හෝ Touch) මගින් ගමන් කරන්න. අඳුරේ දිලිසෙන අලි ඇස් දුටු විට පන්දම වනන්න (Left Click / Space) — අලියා බිය වී ආපසු දුවයි.',
                    c: 'border-amber-500/30 text-amber-300',
                  },
                  {
                    t: '2. පැල ළඟ තෙල් මුට්ටියෙන් තෙල් පුරවන්න',
                    d: 'පන්දමේ තෙල් අඩු වන විට ආලෝකය අඳුරු වේ. ගිනිමැලය ළඟට ගොස් තෙල් 100% දක්වා පුරවා ගන්න.',
                    c: 'border-amber-500/30 text-amber-300',
                  },
                  {
                    t: '3. තනියන්ට අලි වෙඩි දමන්න',
                    d: 'Right Click / E මගින් අලි වෙඩි විසි කර වල් අලින් (+100) සහ දළ ඇති තනියන් (+250) පලවා හරින්න.',
                    c: 'border-amber-500/30 text-amber-300',
                  },
                  {
                    t: '4. අලි මන්තරය සහ RGB ස්පීකරය',
                    d: 'මන්තර පුස්කොළ එකතු කර අලියෙකු අසලදී Q / F ඔබන්න. USB එක ස්පීකරයට දුන් විට තත්පර 15ක් අලින් පලවා හැරේ!',
                    c: 'border-teal-400/35 text-teal-300',
                  },
                ].map((tip) => (
                  <div
                    key={tip.t}
                    className={`w-full rounded-lg bg-black/45 border ${tip.c.split(' ')[0]}`}
                    style={{padding: '0.5cqw 1.2cqw'}}>
                    <p
                      className={`font-bold ${tip.c.split(' ')[1]}`}
                      style={{fontSize: 'max(9px, 1.6cqw)', lineHeight: 1.2}}>
                      {tip.t}
                    </p>
                    <p className="text-slate-200" style={{fontSize: 'max(8px, 1.4cqw)', lineHeight: 1.25}}>
                      {tip.d}
                    </p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(false);
                }}
                className="w-full rounded-full bg-amber-400 hover:bg-yellow-300 text-slate-950 font-extrabold transition-colors flex items-center justify-center whitespace-nowrap"
                style={{minHeight: 'max(28px, 4.6cqw)', fontSize: 'max(10px, 1.9cqw)', gap: '0.7cqw'}}>
                <X style={{width: 'max(12px, 2.1cqw)', height: 'max(12px, 2.1cqw)'}} />
                <span>වසන්න</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* GAME OVER OVERLAY — every size is relative to the frame width (cqw) so nothing leaves the wooden board */}
      {gameState.status === 'GAME_OVER' && (
        <MenuOverlay tone="danger" zIndex={50}>
          <div
            className="relative w-[min(95vw,calc(92dvh*1115/659),760px)] aspect-[1115/659] select-none drop-shadow-[0_18px_45px_rgba(0,0,0,0.92)]"
            style={{containerType: 'inline-size'}}>
            <img
              src="assets/ui/game_over_frame.webp"
              alt="හේන ඉවරයි — ක්‍රීඩාව අවසන්"
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
            />

            {/* Safe area = inside the dark wood panel, below the elephant & watchman */}
            <div
              className="absolute flex flex-col items-center justify-around overflow-hidden"
              style={{left: '19%', right: '13.5%', top: '41%', bottom: '20.5%'}}>
              <div className="flex flex-col items-center text-center w-full">
                <h1
                  className="font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-400 to-red-400 drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)]"
                  style={{fontFamily: THEME.displayFont, fontSize: 'max(16px, 4.2cqw)', lineHeight: 1.15}}>
                  හේන ඉවරයි!
                </h1>
                <p
                  className="text-amber-100/95 font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] w-full truncate"
                  style={{fontSize: 'max(9px, 1.6cqw)', lineHeight: 1.3}}>
                  වගාව විනාශ විය • {hud.levelName} • රැල්ල {hud.wave}/{hud.totalWaves}
                </p>
              </div>

              <div className="w-full grid grid-cols-3 text-center" style={{gap: '1.2cqw'}}>
                <div className="bg-black/40 border border-amber-400/35 rounded-lg" style={{padding: '0.6cqw 0.4cqw'}}>
                  <div className="text-amber-300/90 font-bold leading-tight" style={{fontSize: 'max(8px, 1.3cqw)'}}>
                    ලකුණු
                  </div>
                  <div
                    className="font-extrabold text-amber-200 leading-tight drop-shadow"
                    style={{fontFamily: THEME.displayFont, fontSize: 'max(12px, 2.5cqw)'}}>
                    {gameState.score}
                  </div>
                </div>
                <div className="bg-black/40 border border-red-400/35 rounded-lg" style={{padding: '0.6cqw 0.4cqw'}}>
                  <div className="text-red-300/90 font-bold leading-tight" style={{fontSize: 'max(8px, 1.3cqw)'}}>
                    අලි / තනියන්
                  </div>
                  <div
                    className="font-extrabold text-red-200 leading-tight drop-shadow"
                    style={{fontFamily: THEME.displayFont, fontSize: 'max(12px, 2.5cqw)'}}>
                    {hud.elephantsChased} / {hud.tuskersChased}
                  </div>
                </div>
                <div className="bg-black/40 border border-yellow-400/35 rounded-lg" style={{padding: '0.6cqw 0.4cqw'}}>
                  <div className="text-amber-300/90 font-bold leading-tight" style={{fontSize: 'max(8px, 1.3cqw)'}}>
                    හොඳම ලකුණු
                  </div>
                  <div
                    className="font-extrabold text-yellow-300 leading-tight drop-shadow"
                    style={{fontFamily: THEME.displayFont, fontSize: 'max(12px, 2.5cqw)'}}>
                    {bestScore}
                  </div>
                </div>
              </div>

              <div className="w-full grid grid-cols-3" style={{gap: '1cqw'}}>
                <button
                  type="button"
                  autoFocus
                  data-testid="start-button"
                  onClick={initGame}
                  className="w-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 hover:from-yellow-300 hover:via-amber-400 hover:to-orange-500 text-slate-950 font-extrabold shadow-[0_0_18px_rgba(245,158,11,0.45)] transition-all active:scale-[0.97] flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(28px, 4.4cqw)', fontSize: 'max(8px, 1.5cqw)', gap: '0.5cqw', padding: '0 0.6cqw'}}>
                  <RotateCw style={{width: 'max(10px, 1.8cqw)', height: 'max(10px, 1.8cqw)'}} className="shrink-0" />
                  <span>නැවත උත්සාහ</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareScore}
                  className="w-full rounded-full bg-emerald-900/90 hover:bg-emerald-800 border border-emerald-400/60 text-emerald-100 font-bold transition-all active:scale-[0.97] flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(28px, 4.4cqw)', fontSize: 'max(8px, 1.5cqw)', gap: '0.5cqw', padding: '0 0.6cqw'}}>
                  <Share2 style={{width: 'max(10px, 1.8cqw)', height: 'max(10px, 1.8cqw)'}} className="shrink-0" />
                  <span>{shareCopied ? 'පිටපත් කළා!' : 'Share කරන්න'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setGameState((prev) => ({...prev, status: 'START'}));
                  }}
                  className="w-full rounded-full bg-[#1a0f08]/90 hover:bg-[#2a180d] border border-amber-400/50 text-amber-100 font-bold transition-all active:scale-[0.97] flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(28px, 4.4cqw)', fontSize: 'max(8px, 1.5cqw)', gap: '0.5cqw', padding: '0 0.6cqw'}}>
                  <Home style={{width: 'max(10px, 1.8cqw)', height: 'max(10px, 1.8cqw)'}} className="shrink-0" />
                  <span>මුල් තිරයට</span>
                </button>
              </div>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* LEVEL COMPLETE OVERLAY — wooden board, sizes relative to board width (cqw) */}
      {gameState.status === 'LEVEL_COMPLETE' && (
        <MenuOverlay tone="victory" zIndex={50}>
          <div
            className="relative w-[min(96vw,calc(94dvh*1135/802),720px)] aspect-[1135/802] select-none drop-shadow-[0_18px_45px_rgba(0,0,0,0.92)]"
            style={{containerType: 'inline-size'}}>
            <img
              src="assets/ui/menu_board_frame.webp"
              alt=""
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
            />
            <div
              className="absolute flex flex-col items-center justify-around overflow-hidden text-center"
              style={{left: '21%', right: '17%', top: '17%', bottom: '19%', gap: '0.6cqw'}}>
              <div className="w-full">
                <h1
                  className="font-extrabold text-emerald-300 drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)]"
                  style={{fontFamily: THEME.displayFont, fontSize: 'max(15px, 3.8cqw)', lineHeight: 1.15}}>
                  අලුයම උදාවිය!
                </h1>
                <p className="text-amber-100/95 font-semibold truncate" style={{fontSize: 'max(9px, 1.7cqw)'}}>
                  {hud.levelName} ආරක්ෂා කළා! • ලකුණු: {gameState.score}
                </p>
              </div>

              {gameState.level === 1 && (
                <div
                  className="w-full rounded-xl bg-gradient-to-r from-red-950/90 via-red-900/80 to-amber-950/90 border-2 border-amber-400/75"
                  style={{padding: '0.7cqw 1.2cqw'}}>
                  <div className="font-extrabold text-amber-300" style={{fontFamily: THEME.displayFont, fontSize: 'max(10px, 1.9cqw)'}}>
                    🧣 නව හැකියාවක්: සාටකේ!
                  </div>
                  <p className="text-amber-100/95 font-medium" style={{fontSize: 'max(8px, 1.4cqw)', lineHeight: 1.25}}>
                    2වන මට්ටමේදී කලාතුරකින් මතුවන <strong>සාටකේ</strong> දාගෙන දළ ඇතුන් අසලට ගිය විගස උන් බිය වී දළ අතුරුදන් වේ!
                  </p>
                </div>
              )}

              {gameState.level === 2 && (
                <div
                  className="w-full rounded-xl bg-gradient-to-r from-amber-950/90 via-orange-950/85 to-amber-950/90 border-2 border-amber-400/75"
                  style={{padding: '0.7cqw 1.2cqw'}}>
                  <div className="font-extrabold text-amber-300" style={{fontFamily: THEME.displayFont, fontSize: 'max(10px, 1.9cqw)'}}>
                    🐻 නව හැකියාවක්: වලහා!
                  </div>
                  <p className="text-amber-100/95 font-medium" style={{fontSize: 'max(8px, 1.4cqw)', lineHeight: 1.25}}>
                    3වන මට්ටමේදී කලාතුරකින් මතුවන <strong>වලහා</strong> අතට ගෙන කැමති තැනක තබන්න — අලි 2කු පලවා හරියි!
                  </p>
                </div>
              )}

              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={() => {
                  const activeLvl = gameState.level;
                  if (!clearedLevelsRef.current.includes(activeLvl)) {
                    const nextCleared = [...clearedLevelsRef.current, activeLvl].sort((a, b) => a - b);
                    clearedLevelsRef.current = nextCleared;
                    writeClearedLevels(nextCleared);
                    setClearedLevels(nextCleared);
                  }
                  const nextLevel = Math.min(totalLevels, activeLvl + 1);
                  startRun(nextLevel, gameState.score);
                }}
                className="w-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold shadow-lg transition-colors flex items-center justify-center whitespace-nowrap overflow-hidden"
                style={{minHeight: 'max(30px, 5cqw)', fontSize: 'max(10px, 1.9cqw)', gap: '0.7cqw', padding: '0 1cqw'}}>
                <Play style={{width: 'max(12px, 2.2cqw)', height: 'max(12px, 2.2cqw)'}} className="shrink-0" />
                <span>
                  ඊළඟ රාත්‍රිය (මට්ටම {Math.min(totalLevels, gameState.level + 1)}:{' '}
                  {getLevelConfig(Math.min(totalLevels, gameState.level + 1)).shortName})
                </span>
              </button>

              <div className="w-full grid grid-cols-2" style={{gap: '1cqw'}}>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    startRun(gameState.level, levelStartScoreRef.current);
                  }}
                  className="rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-emerald-300/50 text-amber-100 font-bold transition-colors flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(28px, 4.4cqw)', fontSize: 'max(9px, 1.65cqw)', gap: '0.6cqw'}}>
                  <RotateCw style={{width: 'max(11px, 2cqw)', height: 'max(11px, 2cqw)'}} className="shrink-0" />
                  <span>යළි ක්‍රීඩා කරන්න</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setGameState((prev) => ({...prev, status: 'START'}));
                  }}
                  className="rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-emerald-300/50 text-amber-100 font-bold transition-colors flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(28px, 4.4cqw)', fontSize: 'max(9px, 1.65cqw)', gap: '0.6cqw'}}>
                  <Home style={{width: 'max(11px, 2cqw)', height: 'max(11px, 2cqw)'}} className="shrink-0" />
                  <span>මුල් තිරයට</span>
                </button>
              </div>

              <div
                className="[@media(max-height:450px)]:hidden w-full flex justify-around font-bold text-amber-100 whitespace-nowrap"
                style={{fontSize: 'max(8px, 1.45cqw)'}}>
                <span>අලි: {hud.elephantsChased}</span>
                <span>තනියන්: {hud.tuskersChased}</span>
                <span>හොඳම: {levelBestScores[gameState.level] ?? gameState.score}</span>
              </div>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* GRAND DAWN CHAMPION VICTORY OVERLAY — wooden board, sizes relative to board width (cqw) */}
      {gameState.status === 'VICTORY' && (
        <MenuOverlay tone="victory" zIndex={50}>
          <div
            className="relative w-[min(96vw,calc(94dvh*1135/802),720px)] aspect-[1135/802] select-none drop-shadow-[0_18px_45px_rgba(0,0,0,0.92)]"
            style={{containerType: 'inline-size'}}>
            <img
              src="assets/ui/menu_board_frame.webp"
              alt=""
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
            />
            <div
              className="absolute flex flex-col items-center justify-around overflow-hidden text-center"
              style={{left: '21%', right: '17%', top: '17%', bottom: '19%', gap: '0.8cqw'}}>
              <div
                className="flex items-center rounded-full bg-yellow-400/15 border border-yellow-300/50 text-yellow-200 font-extrabold"
                style={{fontSize: 'max(9px, 1.6cqw)', gap: '0.6cqw', padding: '0.3cqw 1.6cqw'}}>
                <Trophy style={{width: 'max(10px, 1.8cqw)', height: 'max(10px, 1.8cqw)'}} className="text-yellow-300" />
                <span>සිතියම් 3ම ආරක්ෂා කළා</span>
              </div>

              <div className="w-full">
                <h1
                  className="font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-emerald-300 to-teal-300"
                  style={{fontFamily: THEME.displayFont, fontSize: 'max(16px, 4.2cqw)', lineHeight: 1.15}}>
                  හේන් රැකුමේ ශූරයා!
                </h1>
                <p className="text-amber-100/90 font-semibold" style={{fontSize: 'max(9px, 1.7cqw)', lineHeight: 1.3}}>
                  {hud.levelName} සහ මුළු මුරයම ජයගත්තා! • ලකුණු: {gameState.score}
                </p>
              </div>

              <div className="w-full grid grid-cols-3" style={{gap: '0.9cqw'}}>
                <button
                  type="button"
                  autoFocus
                  data-testid="start-button"
                  onClick={resetGame}
                  className="rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold shadow-lg transition-colors flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(30px, 5cqw)', fontSize: 'max(8px, 1.55cqw)', gap: '0.5cqw', padding: '0 0.6cqw'}}>
                  <RotateCw style={{width: 'max(10px, 1.9cqw)', height: 'max(10px, 1.9cqw)'}} className="shrink-0" />
                  <span>නැවත ක්‍රීඩා</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareScore}
                  className="rounded-full bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-extrabold shadow-lg transition-colors flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(30px, 5cqw)', fontSize: 'max(8px, 1.55cqw)', gap: '0.5cqw', padding: '0 0.6cqw'}}>
                  <Share2 style={{width: 'max(10px, 1.9cqw)', height: 'max(10px, 1.9cqw)'}} className="shrink-0" />
                  <span>{shareCopied ? 'පිටපත් කළා!' : 'Share කරන්න'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setGameState((prev) => ({...prev, status: 'START'}));
                  }}
                  className="rounded-full bg-slate-900/90 hover:bg-slate-800 border border-emerald-300/50 text-amber-100 font-bold transition-colors flex items-center justify-center whitespace-nowrap overflow-hidden"
                  style={{minHeight: 'max(30px, 5cqw)', fontSize: 'max(8px, 1.55cqw)', gap: '0.5cqw', padding: '0 0.6cqw'}}>
                  <Home style={{width: 'max(10px, 1.9cqw)', height: 'max(10px, 1.9cqw)'}} className="shrink-0" />
                  <span>මුල් තිරයට</span>
                </button>
              </div>

              <div className="w-full flex justify-around font-bold text-amber-100 whitespace-nowrap" style={{fontSize: 'max(8px, 1.5cqw)'}}>
                <span>අලි: {hud.elephantsChased}</span>
                <span>තනියන්: {hud.tuskersChased}</span>
                <span>හොඳම: {bestScore}</span>
                <span>රාත්‍රී: {nightsSurvived}</span>
              </div>
            </div>
          </div>
        </MenuOverlay>
      )}
      {/* MOBILE PORTRAIT ROTATE POPUP — sizes relative to frame width (cqw) so text stays inside the board */}
      {assetsReady &&
        showTouchControls &&
        isPortraitViewport &&
        !isRotateHintDismissed && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[70] flex items-center justify-center p-2 bg-[#050812]/90 backdrop-blur-md">
            <div
              className="relative w-[min(94vw,calc(90dvh*1015/614),560px)] aspect-[1015/614] select-none drop-shadow-[0_18px_45px_rgba(0,0,0,0.92)]"
              style={{containerType: 'inline-size'}}>
              <img
                src="assets/ui/rotate_popup_frame.webp"
                alt="දුරකථනය හරස් අතට හරවන්න"
                draggable={false}
                className="w-full h-full object-contain pointer-events-none"
              />

              <div
                className="absolute flex flex-col items-center justify-around text-center overflow-hidden"
                style={{left: '23%', right: '23%', top: '27%', bottom: '22%'}}>
                <div
                  className="relative rounded-xl bg-black/35 border border-amber-400/40 flex items-center justify-center shadow-inner shrink-0"
                  style={{width: '8.5cqw', height: '8.5cqw'}}>
                  <svg
                    viewBox="0 0 48 64"
                    className="text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                    style={{width: '4.6cqw', height: '6cqw', animation: 'phoneRotate90 2.2s ease-in-out infinite'}}
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true">
                    <rect x="8" y="4" width="32" height="56" rx="6" fill="#1e120a" stroke="currentColor" strokeWidth="3" />
                    <rect x="12" y="10" width="24" height="40" rx="2" fill="#f59e0b" fillOpacity="0.22" />
                    <circle cx="24" cy="54.5" r="2" fill="currentColor" />
                  </svg>
                </div>

                <div className="flex flex-col w-full" style={{gap: '0.4cqw'}}>
                  <h2
                    className="font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-300 to-orange-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                    style={{fontFamily: THEME.displayFont, fontSize: 'max(11px, 3.4cqw)', lineHeight: 1.2}}>
                    දුරකථනය හරස් අතට හරවන්න
                  </h2>
                  <p className="text-amber-100/90 drop-shadow" style={{fontSize: 'max(9px, 2cqw)', lineHeight: 1.3}}>
                    හොඳම දසුනට Landscape (හරස්) අතට හරවන්න.
                  </p>
                </div>

                <div className="w-full flex flex-col items-center" style={{gap: '0.8cqw'}}>
                  <button
                    type="button"
                    onClick={async () => {
                      gameAudio.playCrispClick();
                      try {
                        const el = document.documentElement as HTMLElement & {
                          webkitRequestFullscreen?: () => Promise<void>;
                        };
                        if (!document.fullscreenElement) {
                          if (el.requestFullscreen) {
                            await el.requestFullscreen();
                          } else if (el.webkitRequestFullscreen) {
                            await el.webkitRequestFullscreen();
                          }
                        }
                      } catch {
                        // Ignore fullscreen rejection on unsupported browsers (e.g. iOS Safari)
                      }
                      try {
                        const ori = screen.orientation as ScreenOrientation & {
                          lock?: (o: string) => Promise<void>;
                        };
                        if (ori && typeof ori.lock === 'function') {
                          await ori.lock('landscape');
                        }
                      } catch {
                        // Fallback: browser requires manual physical rotation
                      }
                    }}
                    className="w-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-slate-950 font-extrabold shadow-[0_0_18px_rgba(245,158,11,0.45)] transition-all active:scale-[0.97] flex items-center justify-center whitespace-nowrap overflow-hidden"
                    style={{minHeight: 'max(28px, 5.4cqw)', fontSize: 'max(9px, 2.1cqw)', gap: '0.8cqw', padding: '0 1cqw'}}>
                    <RotateCw style={{width: 'max(11px, 2.3cqw)', height: 'max(11px, 2.3cqw)'}} className="shrink-0" />
                    <span>තිරය හරවන්න / Fullscreen</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsRotateHintDismissed(true);
                    }}
                    className="font-bold text-amber-200/80 hover:text-amber-100 underline underline-offset-4 whitespace-nowrap"
                    style={{fontSize: 'max(9px, 1.8cqw)'}}>
                    හරවන්නේ නැතුව ක්‍රීඩා කරන්න
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
