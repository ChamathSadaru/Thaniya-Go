// tslint:disable
/* eslint-disable */
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from 'react';

/**  --- Overlay component ---
 * A full-screen UI overlay component used to display game states
 * such as Start Menus, Pause Screens, Game Over, and Victory screens.
 * It renders a semi-transparent background with a title, optional description,
 * and a primary action button.
 */

export type OverlayTone = 'neutral' | 'danger' | 'victory';

export interface OverlayProps {
  title: string;
  description?: string;
  actionLabel: string;
  onAction: () => void;
  icon?: React.ReactNode;
  tone?: OverlayTone;
  autoFocus?: boolean;
  children?: React.ReactNode;
}

const TONE_CLASS: Record<OverlayTone, string> = {
  neutral: 'bg-black/70',
  danger: 'bg-red-900/80',
  victory: 'bg-emerald-900/80',
};

const BUTTON_CLASS: Record<OverlayTone, string> = {
  neutral: 'hover:bg-yellow-400',
  danger: 'hover:bg-red-400',
  victory: 'hover:bg-emerald-400',
};

/**
 * @param title - The main, large heading text to display (e.g., "GAME OVER").
 * @param description - Optional subtitle text to display below the title (e.g., "Final Score: 42").
 * @param actionLabel - The text to display inside the primary action button (e.g., "PLAY AGAIN").
 * @param onAction - Callback function executed when the user clicks the primary action button.
 * @param icon - Optional React node (like a Lucide icon) rendered inside the action button next to the label.
 * @param tone - The visual theme of the overlay which dictates background and hover colors. Defaults to 'neutral'. ('neutral' | 'danger' | 'victory')
 */
/** Focuses the referenced element on mount to ensure Enter works. */
export function useAutoFocus<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    // Only focus if enabled is true
    if (enabled && ref.current) {
      ref.current.focus();
    }
  }, [enabled]);
  return ref;
}

function isVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = window.getComputedStyle(el);
  return (
    style.visibility !== 'hidden' &&
    style.display !== 'none' &&
    !el.closest('[inert]')
  );
}

function getActiveTvScope(): HTMLElement | null {
  const scopes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-tv-scope]'),
  ).filter(isVisible);
  return scopes.length ? scopes[scopes.length - 1] : null;
}

/**
 * Auto-focuses the primary action button inside an overlay on mount and enables
 * D-pad arrow key focus navigation across focusable controls while cooperating
 * with `tv.tsx` (`useTvFocusRover`, `useTvModalStack`, and `TvScrollArea`).
 */
export function useOverlayFocusNavigation(
  containerRef: RefObject<HTMLElement>,
  autoFocus = true,
): void {
  useEffect(() => {
    const container = containerRef.current;
    if (autoFocus && container) {
      const activeScope = getActiveTvScope();
      const isBlockedByExternalScope =
        activeScope != null &&
        !container.contains(activeScope) &&
        !activeScope.contains(container);
      const active = document.activeElement;
      const alreadyFocusedInside =
        active instanceof HTMLElement &&
        active !== document.body &&
        container.contains(active);
      if (!isBlockedByExternalScope && !alreadyFocusedInside) {
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [data-tv-focusable]',
          ),
        );
        const target =
          container.querySelector<HTMLElement>(
            '[data-testid="start-button"]',
          ) ??
          focusables.find(isVisible) ??
          focusables[0];
        target?.focus();
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const currentContainer = containerRef.current;
      if (!currentContainer) return;
      const isDown = e.key === 'ArrowDown' || e.code === 'ArrowDown';
      const isUp = e.key === 'ArrowUp' || e.code === 'ArrowUp';
      const isRight = e.key === 'ArrowRight' || e.code === 'ArrowRight';
      const isLeft = e.key === 'ArrowLeft' || e.code === 'ArrowLeft';
      if (!isDown && !isUp && !isRight && !isLeft) return;

      const activeScope = getActiveTvScope();
      if (
        activeScope != null &&
        !currentContainer.contains(activeScope) &&
        !activeScope.contains(currentContainer)
      ) {
        return;
      }
      const active = document.activeElement;
      if (
        active &&
        active !== document.body &&
        !(active instanceof HTMLCanvasElement) &&
        !currentContainer.contains(active)
      ) {
        return;
      }

      const scopeRoot =
        activeScope != null && currentContainer.contains(activeScope)
          ? activeScope
          : currentContainer;
      const items = Array.from(
        scopeRoot.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [data-tv-focusable]',
        ),
      ).filter(isVisible);
      if (!items.length) return;

      const isRtl =
        typeof window.getComputedStyle === 'function'
          ? window.getComputedStyle(scopeRoot).direction === 'rtl'
          : (document.documentElement?.dir || '').toLowerCase() === 'rtl';
      const isNext = isDown || (isRtl ? isLeft : isRight);
      const index = active instanceof HTMLElement ? items.indexOf(active) : -1;
      const step = isNext ? 1 : -1;
      const next =
        index < 0
          ? items[0]
          : items[(index + step + items.length) % items.length];
      e.preventDefault();
      next.focus();
      next.scrollIntoView({block: 'nearest'});
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, autoFocus]);
}

/**
 * Opens the referenced `<dialog>` element as a top-layer modal (`showModal()`)
 * and keeps it open while mounted.
 *
 * Sets `closedby="none"` (Chrome 134+, including Android TV WebView) so the
 * browser's `CloseWatcher` does not consume `Escape` / Android TV Back keys or
 * close the dialog on `START` screens, while keeping `cancel` / `close`
 * fallback listeners for engines without `closedby`.
 */
export function useModalDialog(dialogRef: RefObject<HTMLDialogElement>): void {
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let mounted = true;
    dialog.setAttribute('closedby', 'none');
    const openModal = () => {
      if (!mounted || !dialog.isConnected) return;
      if (typeof dialog.showModal === 'function') {
        const isNativeModal =
          typeof dialog.matches === 'function' && dialog.matches(':modal');
        if (dialog.open && !isNativeModal) {
          dialog.removeAttribute('open');
        }
        if (!dialog.open) {
          try {
            dialog.showModal();
          } catch {
            dialog.setAttribute('open', '');
          }
        }
      } else if (!dialog.open) {
        dialog.setAttribute('open', '');
      }
    };
    const handleCancel = (e: Event) => {
      e.preventDefault();
    };
    const handleClose = () => {
      if (mounted && dialog.isConnected && !dialog.open) {
        openModal();
      }
    };
    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    openModal();
    return () => {
      mounted = false;
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      if (dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
        }
      }
    };
  }, [dialogRef]);
}

/**
 * Full-screen terminal state modal (Start Menu, Pause Screen, Game Over, Victory).
 *
 * Renders a native `<dialog>` opened via `showModal()` in the browser top layer
 * so background canvas and HUD elements are automatically marked `inert`.
 * Because `showModal()` places `<dialog>` in the top layer above all CSS
 * `z-index` stacking contexts, pass any secondary buttons or panels (such as a
 * "Quit to Menu" or "How to Play" button) as `children` inside `<Overlay>`—or
 * use `MenuOverlay`—rather than rendering sibling `z-index` elements outside it.
 */
export function Overlay({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  tone = 'neutral',
  autoFocus = true,
  children,
}: OverlayProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useModalDialog(dialogRef);
  useOverlayFocusNavigation(dialogRef, autoFocus);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      data-overlay-container=""
      data-playground-modal="true"
      className={`fixed inset-0 z-50 m-0 p-0 max-w-none max-h-none w-full h-full border-0 text-inherit backdrop:bg-transparent ${TONE_CLASS[tone]} overflow-y-auto touch-auto`}>
      <div className="min-h-full flex flex-col items-center p-4">
        <div className="m-auto flex flex-col items-center w-full max-w-md">
          <h1
            id={titleId}
            className="text-3xl md:text-5xl font-black mb-4 text-yellow-400 text-center">
            {title}
          </h1>
          {description && (
            <p className="text-lg md:text-2xl mb-8 text-center">
              {description}
            </p>
          )}
          <button
            autoFocus={autoFocus}
            onClick={onAction}
            data-testid="start-button"
            className={`bg-white text-black px-6 md:px-8 py-2 md:py-3 rounded-full font-bold text-lg md:text-xl transition-colors flex items-center gap-2 ${BUTTON_CLASS[tone]}`}>
            {icon}
            {actionLabel}
          </button>
          {children}
        </div>
      </div>
    </dialog>
  );
}

export interface MenuOverlayProps {
  children: React.ReactNode;
  tone?: OverlayTone;
  zIndex?: number;
  autoFocus?: boolean;
}

/**
 * A highly resilient menu wrapper that statically decouples scrolling from flexbox alignment.
 * It strictly avoids the clipping bug on mobile by preventing flex justify-center from being assigned
 * to the overflow-y-auto boundary. Plugs seamlessly into the AI's generation workflows.
 * The inner children should provide their own box styling (e.g., w-full max-w-md bg-slate-900 rounded).
 *
 * Kept as a `zIndex`-positioned `<div role="dialog" aria-modal="true" data-playground-modal="true">`
 * (backed by the host modal containment runtime) rather than a top-layer `showModal()` `<dialog>`,
 * so custom settings panels, confirmation `div`s, or toasts with a higher `zIndex` can still stack
 * above `MenuOverlay` without being trapped underneath the browser top layer.
 */
export function MenuOverlay({
  children,
  tone = 'neutral',
  zIndex = 40,
  autoFocus = true,
}: MenuOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fallbackTitleId = useId();
  const [titleId, setTitleId] = useState<string | undefined>(undefined);
  useOverlayFocusNavigation(containerRef, autoFocus);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const heading = container.querySelector<HTMLElement>(
      'h1, h2, h3, [role="heading"]',
    );
    if (heading && heading.textContent?.trim()) {
      if (!heading.id) {
        heading.id = fallbackTitleId;
      }
      setTitleId(heading.id);
    } else {
      setTitleId(undefined);
    }
  }, [children, fallbackTitleId]);

  useLayoutEffect(() => {
    const previousActive =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : null;
    return () => {
      if (previousActive && previousActive.isConnected) {
        previousActive.focus();
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-label={titleId ? undefined : 'Game menu'}
      data-overlay-container=""
      data-playground-modal="true"
      className={`absolute inset-0 ${TONE_CLASS[tone]} overflow-y-auto touch-auto`}
      style={{zIndex}}>
      <div className="min-h-full flex flex-col items-center p-4">
        <div className="m-auto w-full max-w-md flex flex-col items-center">
          {children}
        </div>
      </div>
    </div>
  );
}

/** Actions that can be triggered by the user. */
export type InputAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'confirm'
  | 'cancel'
  | 'tap';

/** Represents the state of the pointer (mouse or touch). */
export interface PointerState {
  /** The X coordinate of the pointer. */
  x: number;
  /** The Y coordinate of the pointer. */
  y: number;
  /** Whether the pointer is currently pressed down. */
  down: boolean;
}

/** A snapshot of the input state at a specific frame. */
export interface InputSnapshot {
  /** Map of actions to their active state. */
  actions: Record<InputAction, boolean>;
  /** The current state of the pointer. */
  pointer: PointerState;
}

interface LogicalSize {
  width: number;
  height: number;
}

interface AndroidTvWindow extends Window {
  /** Injected by Android TV WebView when the host handles the Back key. */
  canHandleBackKey?: boolean;
}

const ACTION_KEYS: Record<string, InputAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  A: 'left',
  KeyA: 'left',
  d: 'right',
  D: 'right',
  KeyD: 'right',
  w: 'up',
  W: 'up',
  KeyW: 'up',
  s: 'down',
  S: 'down',
  KeyS: 'down',
  Enter: 'confirm',
  ' ': 'confirm',
  Space: 'confirm',
  Escape: 'cancel',
};

/**
 * Initializes all input actions to a default 'false' state.
 */
const createEmptyActions = (): Record<InputAction, boolean> => ({
  left: false,
  right: false,
  up: false,
  down: false,
  confirm: false,
  cancel: false,
  tap: false,
});

/**
 * Calculates the pointer's logical X/Y coordinates on the canvas.
 */
const getPointerPosition = (
  event: PointerEvent,
  canvas: HTMLCanvasElement,
  logicalSize?: LogicalSize,
): {x: number; y: number} => {
  const rect = canvas.getBoundingClientRect();
  const width = logicalSize?.width ?? rect.width;
  const height = logicalSize?.height ?? rect.height;
  const x = (event.clientX - rect.left) * (width / rect.width);
  const y = (event.clientY - rect.top) * (height / rect.height);
  return {x, y};
};

/**
 * Hook to capture and manage user input (keyboard and pointer).
 * @param canvasRef Reference to the game canvas element.
 * @param enabled Whether input capture is enabled.
 * @param logicalSize Optional logical size of the canvas for coordinate scaling.
 * @returns A mutable ref containing the current input snapshot.
 */
export const useInput = (
  canvasRef: RefObject<HTMLCanvasElement>,
  enabled = true,
  logicalSize?: LogicalSize,
): MutableRefObject<InputSnapshot> => {
  const inputRef = useRef<InputSnapshot>({
    actions: createEmptyActions(),
    pointer: {x: 0, y: 0, down: false},
  });

  useEffect(() => {
    if (!enabled) {
      inputRef.current.actions = createEmptyActions();
      inputRef.current.pointer = {x: 0, y: 0, down: false};
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const action = ACTION_KEYS[event.key] ?? ACTION_KEYS[event.code];
      if (!action) return;
      const isArrowOrSpace =
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(
          event.key,
        ) ||
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(
          event.code,
        );
      const isEscapeWithHandshake =
        (event.key === 'Escape' || event.code === 'Escape') &&
        Boolean((window as AndroidTvWindow).canHandleBackKey);
      if (isEscapeWithHandshake) {
        event.preventDefault();
      } else if (isArrowOrSpace) {
        const active = document.activeElement;
        const isUiControlFocused =
          active instanceof HTMLElement &&
          active.matches(
            'button:not([disabled]), [data-tv-focusable], input, select, textarea',
          );
        const hasVisibleOverlayOrModal = Array.from(
          document.querySelectorAll<HTMLElement>(
            '[data-overlay-container], [data-tv-scope]',
          ),
        ).some(isVisible);
        if (!isUiControlFocused && !hasVisibleOverlayOrModal) {
          event.preventDefault();
        }
      }
      inputRef.current.actions[action] = true;
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const action = ACTION_KEYS[event.key] ?? ACTION_KEYS[event.code];
      if (!action) return;
      inputRef.current.actions[action] = false;
    };

    const canvas = canvasRef.current;
    const handlePointerDown = (event: PointerEvent) => {
      if (!canvas) return;
      try {
        if (
          canvas.isConnected &&
          typeof canvas.setPointerCapture === 'function'
        ) {
          canvas.setPointerCapture(event.pointerId);
        }
      } catch {
        // Ignore InvalidStateError from synthetic or stale pointerIds.
      }
      inputRef.current.pointer = {
        ...getPointerPosition(event, canvas, logicalSize),
        down: true,
      };
      inputRef.current.actions.tap = true;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!canvas) return;
      inputRef.current.pointer = {
        ...getPointerPosition(event, canvas, logicalSize),
        down: inputRef.current.pointer.down,
      };
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!canvas) return;
      try {
        if (
          typeof canvas.releasePointerCapture === 'function' &&
          canvas.hasPointerCapture(event.pointerId)
        ) {
          canvas.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore InvalidStateError when pointer capture was already lost.
      }
      inputRef.current.pointer = {
        ...getPointerPosition(event, canvas, logicalSize),
        down: false,
      };
      inputRef.current.actions.tap = false;
    };

    const handleBlur = () => {
      inputRef.current.actions = createEmptyActions();
      if (inputRef.current.pointer) {
        inputRef.current.pointer.down = false;
      }
      inputRef.current.actions.tap = false;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleBlur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (canvas) {
      canvas.addEventListener('pointerdown', handlePointerDown);
      canvas.addEventListener('pointermove', handlePointerMove);
      canvas.addEventListener('pointerup', handlePointerUp);
      canvas.addEventListener('pointercancel', handlePointerUp);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      if (canvas) {
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('pointercancel', handlePointerUp);
      }
    };
  }, [canvasRef, enabled]);

  return inputRef;
};

/**
 * audio.ts — procedural sound effects via the Web Audio API.
 *
 * No asset files, no network: every sound is synthesized on the fly. Import the
 * shared `gameAudio` singleton, insert required SFX methods, and call them:
 *
 *   import { gameAudio } from './utils/helper';
 *
 *   // After inserting playArcadeLaser:
 *   gameAudio.playArcadeLaser();         // on shoot
 *
 * Autoplay: browsers block audio until the first user gesture. This module
 * unlocks itself on the first pointer/key/touch event, and every play call also
 * resumes the context — so it is safe to call any method at any time; calls made
 * before the first interaction simply no-op instead of throwing.
 *
 * Volume & mute are global (master): gameAudio.setVolume(0.4),
 * gameAudio.toggleMute().
 */

interface Beat {
  ctx: AudioContext;
  out: GainNode;
  now: number;
}

const ASSET_CACHE_NAME = 'thaniya-go-assets-v2';

/**
 * Fetches a local/CORS-safe asset via the browser Cache API so first-time
 * downloads are persisted across reloads and subsequent loads are instant.
 */
export async function fetchWithPersistentCache(
  url: string,
): Promise<Response | null> {
  if (typeof fetch !== 'function') return null;
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await window.caches.open(ASSET_CACHE_NAME);
      const hit = await cache.match(url);
      if (hit && hit.ok) {
        return hit;
      }
      const res = await fetch(url);
      if (res.ok) {
        void cache.put(url, res.clone()).catch(() => {});
        return res;
      }
      return null;
    }
  } catch {
    // Fall back to direct fetch if Cache API is blocked/unavailable
  }
  try {
    const res = await fetch(url);
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxMaster: GainNode | null = null;
  private muted = false; // SFX muted
  private volume = 0.85; // master volume, 0..1
  private partyGain: GainNode | null = null;
  private partyFilter: BiquadFilterNode | null = null;
  private partyPanner: StereoPannerNode | null = null;
  private partySource: AudioBufferSourceNode | null = null;
  private partySessionId = 0;
  private partyIntervalId: number | null = null;
  private partyEndTime = 0;
  private partyPaused = false;
  private partyHasTarget = false;
  private mantraSource: AudioBufferSourceNode | null = null;
  private gameOverSource: AudioBufferSourceNode | null = null;
  private gameOverSessionId = 0;
  private audioBuffers = new Map<string, AudioBuffer>();
  private audioBufferPromises = new Map<string, Promise<AudioBuffer | null>>();

  private static readonly MANTRA_SFX_URL = 'assets/sfx/mantharaya.mp3';
  private static readonly USB_SPEAKER_SFX_URL = 'assets/sfx/usb_sound.mp3';
  private static readonly GAME_OVER_SFX_URL = 'assets/sfx/game_over.mp3';
  private static readonly BEAR_SFX_URL = 'assets/sfx/bear.mp3';

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('playground-mute', (e: Event) => {
        const customEvent = e as CustomEvent<{muted?: boolean}>;
        if (typeof customEvent.detail?.muted === 'boolean') {
          this.setMuted(customEvent.detail.muted);
        }
      });
    }
  }

  // --- Context lifecycle -----------------------------------------------------

  /**
   * Lazily create the AudioContext + master gain on first use. Returns null when
   * Web Audio is unavailable (e.g. during SSR), in which case all play calls
   * become no-ops.
   */
  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;

    const Ctor =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!Ctor) {
      console.warn('[audio] Web Audio API not supported');
      return null;
    }

    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.sfxMaster = this.ctx.createGain();
    this.master.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    this.sfxMaster.gain.setValueAtTime(
      this.muted ? 0 : 1,
      this.ctx.currentTime,
    );
    this.sfxMaster.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.attachUnlock();
    // Preload custom MP3 SFX buffers in the background
    void this.loadAudioBuffer(GameAudio.MANTRA_SFX_URL);
    void this.loadAudioBuffer(GameAudio.USB_SPEAKER_SFX_URL);
    void this.loadAudioBuffer(GameAudio.GAME_OVER_SFX_URL);
    return this.ctx;
  }

  private async loadAudioBuffer(url: string): Promise<AudioBuffer | null> {
    const cached = this.audioBuffers.get(url);
    if (cached) return cached;
    const inflight = this.audioBufferPromises.get(url);
    if (inflight) return inflight;

    const ctx = this.ensure();
    if (!ctx || typeof fetch !== 'function') return null;

    const promise = fetchWithPersistentCache(url)
      .then((res) => {
        if (!res) throw new Error(`Failed to fetch ${url}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.audioBuffers.set(url, decoded);
        return decoded;
      })
      .catch((err) => {
        console.warn(`[audio] Failed to load ${url}:`, err);
        this.audioBufferPromises.delete(url);
        return null;
      });

    this.audioBufferPromises.set(url, promise);
    return promise;
  }

  /** Resume the context on the first user gesture (one-shot). */
  private attachUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      void this.ctx?.resume().catch(() => {});
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock);
  }

  /** Manually resume the context — call from a click handler if needed. */
  resume() {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {});
  }

  /** Prepare to play a one-shot. Returns null when muted or unavailable. */
  private begin(): Beat | null {
    const ctx = this.ensure();
    const out = this.sfxMaster;
    if (!ctx || !out || this.muted) return null;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return {ctx, out, now: ctx.currentTime};
  }

  // --- Master controls -------------------------------------------------------

  /** Set master volume (0..1). Affects SFX. */
  setVolume(v: number) {
    if (!Number.isFinite(v)) return;
    this.volume = Math.max(0, Math.min(1, v));
    if (
      this.master &&
      this.ctx &&
      !this.muted &&
      Number.isFinite(this.ctx.currentTime)
    ) {
      this.master.gain.setValueAtTime(
        this.volume,
        Math.max(0, this.ctx.currentTime),
      );
    }
  }

  /** Toggle global SFX mute. Returns the new muted state. */
  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.sfxMaster && this.ctx && Number.isFinite(this.ctx.currentTime)) {
      this.sfxMaster.gain.setValueAtTime(
        muted ? 0 : 1,
        Math.max(0, this.ctx.currentTime),
      );
    }
  }

  getMuteState(): boolean {
    return this.muted;
  }

  // --- Synthesis helpers -----------------------------------------------------

  /** Schedule one enveloped oscillator. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private blip(
    b: Beat,
    at: number,
    o: {
      freq: number;
      freqTo?: number;
      dur: number;
      type?: OscillatorType;
      gain?: number;
      glide?: 'exp' | 'lin';
    },
  ) {
    if (
      !Number.isFinite(at) ||
      !Number.isFinite(o.freq) ||
      !Number.isFinite(o.dur) ||
      o.dur <= 0
    ) {
      return;
    }
    const {ctx, out} = b;
    const startAt = Math.max(0, at);
    const dur = o.dur;
    const isLinear = (o.glide ?? 'exp') === 'lin';
    const startFreq = isLinear ? o.freq : Math.max(1, o.freq);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = o.type ?? 'square';
    osc.frequency.setValueAtTime(startFreq, startAt);
    if (o.freqTo !== undefined && Number.isFinite(o.freqTo)) {
      if (isLinear) {
        osc.frequency.linearRampToValueAtTime(o.freqTo, startAt + dur);
      } else {
        // Exponential ramps cannot target <= 0.
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(1, o.freqTo),
          startAt + dur,
        );
      }
    }

    const peak =
      o.gain !== undefined && Number.isFinite(o.gain)
        ? Math.max(0.0001, o.gain)
        : 0.15;
    g.gain.setValueAtTime(peak, startAt);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    osc.connect(g);
    g.connect(out);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.02);
  }

  /** Schedule a filtered white-noise burst (impacts, explosions). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private noiseBurst(
    b: Beat,
    at: number,
    o: {dur: number; gain?: number; from?: number; to?: number},
  ) {
    if (!Number.isFinite(at) || !Number.isFinite(o.dur) || o.dur <= 0) {
      return;
    }
    const {ctx, out} = b;
    const startAt = Math.max(0, at);
    const dur = o.dur;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const fromFreq =
      o.from !== undefined && Number.isFinite(o.from)
        ? Math.max(1, o.from)
        : 1000;
    const toFreq =
      o.to !== undefined && Number.isFinite(o.to) ? Math.max(1, o.to) : 80;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(fromFreq, startAt);
    filter.frequency.exponentialRampToValueAtTime(toFreq, startAt + dur);

    const peak =
      o.gain !== undefined && Number.isFinite(o.gain)
        ? Math.max(0.0001, o.gain)
        : 0.18;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, startAt);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(startAt);
    src.stop(startAt + dur);
  }

  /** Small random multiplier so rapid-fire sounds don't feel robotic. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private vary(amount = 0.05): number {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  // --- Sound effects ---------------------------------------------------------

  /** Generic one-shot tone — escape hatch for custom blips. */
  playTone(o: {
    type?: OscillatorType;
    freq: number;
    freqTo?: number;
    dur?: number;
    gain?: number;
  }) {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: o.type,
      freq: o.freq,
      freqTo: o.freqTo,
      dur: o.dur ?? 0.15,
      gain: o.gain,
    });
  }

  // INSERT_SFX_HERE
  playHoverMicroTone() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.02);
    this.blip(b, b.now, {type: 'sine', freq: 880 * v, dur: 0.03, gain: 0.05});
  }

  playShieldBlock() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'sine',
      freq: 100 * v,
      freqTo: 30 * v,
      dur: 0.2,
      gain: 0.22,
    });
    this.noiseBurst(b, b.now, {dur: 0.15, gain: 0.14, from: 500, to: 100});
  }

  /** Multi-pulse night cricket trill for atmospheric Sri Lankan chena ambience. */
  playNightCricket() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.06);
    const baseFreq = 4050 * v;
    const pulses = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < pulses; i++) {
      const t = b.now + i * 0.042;
      this.blip(b, t, {
        type: 'sine',
        freq: baseFreq,
        freqTo: baseFreq * 0.96,
        dur: 0.024,
        gain: 0.026,
      });
      this.blip(b, t, {
        type: 'triangle',
        freq: baseFreq * 1.045,
        dur: 0.022,
        gain: 0.014,
      });
    }
  }

  /** Rich filtered fire-whoosh and ember crackle when waving the pandama torch. */
  playTorchWhoosh(hasFuel: boolean) {
    const b = this.begin();
    if (!b) return;
    const {ctx, out, now} = b;
    const v = this.vary(0.08);
    const dur = hasFuel ? 0.24 : 0.15;

    // Bandpass-filtered sweeping fire whoosh
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.6, now);
    bp.frequency.setValueAtTime((hasFuel ? 420 : 280) * v, now);
    bp.frequency.exponentialRampToValueAtTime((hasFuel ? 1550 : 760) * v, now + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(240, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(hasFuel ? 0.26 : 0.14, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(now);
    src.stop(now + dur + 0.01);

    // Warm torch body thrum
    this.blip(b, now, {
      type: 'triangle',
      freq: (hasFuel ? 290 : 185) * v,
      freqTo: 85,
      dur: 0.16,
      gain: hasFuel ? 0.14 : 0.08,
    });

    // Subtle ember crackles
    if (hasFuel) {
      for (let i = 0; i < 3; i++) {
        this.noiseBurst(b, now + 0.03 + i * 0.045, {
          dur: 0.025,
          gain: 0.07,
          from: 4200,
          to: 1600,
        });
      }
    }
  }

  /** Sizzling fuse spark bursts for thrown Ali Wedi firecrackers. */
  playAliWediFuse() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.1);
    for (let i = 0; i < 4; i++) {
      this.noiseBurst(b, b.now + i * 0.045, {
        dur: 0.035,
        gain: 0.085,
        from: 6500 * v,
        to: 2400 * v,
      });
    }
    this.blip(b, b.now, {
      type: 'sine',
      freq: 720 * v,
      freqTo: 360 * v,
      dur: 0.12,
      gain: 0.07,
    });
  }

  /** Sharp firecracker whip-crack + deep jungle bass boom on Ali Wedi detonation. */
  playAliWediBlast() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.06);
    // Sharp whip crack transient
    this.noiseBurst(b, b.now, {
      dur: 0.09,
      gain: 0.34,
      from: 7200 * v,
      to: 1200 * v,
    });
    this.blip(b, b.now, {
      type: 'square',
      freq: 640 * v,
      freqTo: 75 * v,
      dur: 0.07,
      gain: 0.18,
    });
    // Heavy sub-bass thump & echo boom
    this.blip(b, b.now + 0.015, {
      type: 'sine',
      freq: 145 * v,
      freqTo: 28 * v,
      dur: 0.42,
      gain: 0.36,
    });
    this.noiseBurst(b, b.now + 0.04, {
      dur: 0.45,
      gain: 0.24,
      from: 950,
      to: 75,
    });
  }

  /** Brassy elephant trumpet + earth rumble. */
  playElephantTrumpet(isTusker: boolean) {
    const b = this.begin();
    if (!b) return;
    const {ctx, out, now} = b;
    const v = this.vary(0.05);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';

    const fStart = (isTusker ? 175 : 250) * v;
    const fPeak = (isTusker ? 430 : 620) * v;
    const fEnd = (isTusker ? 270 : 390) * v;

    osc1.frequency.setValueAtTime(fStart, now);
    osc1.frequency.exponentialRampToValueAtTime(fPeak, now + 0.09);
    osc1.frequency.exponentialRampToValueAtTime(fPeak * 0.94, now + 0.22);
    osc1.frequency.exponentialRampToValueAtTime(fEnd, now + 0.42);

    osc2.frequency.setValueAtTime(fStart * 0.5, now);
    osc2.frequency.exponentialRampToValueAtTime(fPeak * 0.5, now + 0.09);
    osc2.frequency.exponentialRampToValueAtTime(fEnd * 0.5, now + 0.42);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isTusker ? 760 : 1050, now);
    filter.Q.setValueAtTime(2.4, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isTusker ? 0.26 : 0.22, now + 0.04);
    g.gain.setValueAtTime(isTusker ? 0.22 : 0.18, now + 0.24);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.47);
    osc2.stop(now + 0.47);

    // Underlying chest rumble
    this.blip(b, now, {
      type: 'sine',
      freq: (isTusker ? 115 : 155) * v,
      freqTo: 42,
      dur: 0.34,
      gain: 0.18,
    });
  }

  /** Deep heavy elephant stomp rumble. */
  playElephantStomp() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.06);
    this.blip(b, b.now, {
      type: 'sine',
      freq: 98 * v,
      freqTo: 28 * v,
      dur: 0.2,
      gain: 0.24,
    });
    this.noiseBurst(b, b.now, {dur: 0.14, gain: 0.12, from: 260, to: 55});
  }

  /** Cozy campfire refuel warmth + oil crackle. */
  playCampfireRefuelWarmth() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.03);
    const notes = [293.66, 440.0, 587.33, 880.0];
    notes.forEach((f, idx) => {
      this.blip(b, b.now + idx * 0.065, {
        type: 'sine',
        freq: f * v,
        dur: 0.24,
        gain: 0.09,
      });
    });
    this.noiseBurst(b, b.now, {dur: 0.18, gain: 0.06, from: 1800, to: 500});
  }

  /** Distinct pickup chime by pickup category. */
  playPickupChime(kind: 'wedi' | 'mantra' | 'aliya') {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.03);
    if (kind === 'mantra') {
      [523.25, 659.25, 987.77, 1318.51].forEach((f, idx) => {
        this.blip(b, b.now + idx * 0.055, {
          type: 'triangle',
          freq: f * v,
          dur: 0.24,
          gain: 0.11,
        });
      });
      return;
    }
    if (kind === 'aliya') {
      [659.25, 880.0, 1318.51].forEach((f, idx) => {
        this.blip(b, b.now + idx * 0.06, {
          type: 'sine',
          freq: f * v,
          dur: 0.22,
          gain: 0.13,
        });
      });
      return;
    }
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.blip(b, b.now + idx * 0.05, {
        type: 'sine',
        freq: f * v,
        dur: 0.16,
        gain: 0.1,
      });
    });
  }

  /**
   * Suspends or resumes the underlying AudioContext so active SFX (including mantharaya.mp3)
   * stay cleanly synchronized when the Game Menu / How-To-Play pauses gameplay.
   */
  setAudioPaused(paused: boolean): void {
    if (!this.ctx) return;
    try {
      if (paused && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      } else if (!paused && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio context state errors
    }
  }

  /**
   * Plays custom assets/sfx/bear.mp3 when a placed bear roars to scare away elephants.
   * Returns audio duration in seconds and invokes `onEnded` when the roar finishes.
   */
  playBearRoar(onEnded?: () => void): number {
    const cached = this.audioBuffers.get(GameAudio.BEAR_SFX_URL);
    const b = this.begin();
    if (!b) {
      return cached && Number.isFinite(cached.duration) ? cached.duration : 1.6;
    }
    const {ctx, out} = b;
    let endedFired = false;
    const fireEnded = () => {
      if (endedFired) return;
      endedFired = true;
      onEnded?.();
    };
    const playBuffer = (buf: AudioBuffer) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(1.0, Math.max(0, ctx.currentTime));
      src.connect(g);
      g.connect(out);
      src.onended = () => {
        try {
          g.disconnect();
        } catch {
          // Ignore
        }
        fireEnded();
      };
      src.start(0);
    };
    if (cached) {
      playBuffer(cached);
      return Math.max(0.6, cached.duration);
    }
    void this.loadAudioBuffer(GameAudio.BEAR_SFX_URL).then((buf) => {
      if (buf) playBuffer(buf);
      else fireEnded();
    });
    return 1.6;
  }

  /**
   * Plays custom assets/sfx/mantharaya.mp3 for Ali Mantharaya.
   * Returns the audio duration in seconds (or a fallback duration while loading/muted)
   * and invokes `onEnded` as soon as the mantra audio finishes playing.
   */
  playAliMantharayaMantra(onEnded?: () => void): number {
    const cached = this.audioBuffers.get(GameAudio.MANTRA_SFX_URL);
    const b = this.begin();
    if (!b) {
      return cached && Number.isFinite(cached.duration) ? cached.duration : 2.5;
    }
    const {ctx, out} = b;
    let endedFired = false;
    const fireEnded = () => {
      if (endedFired) return;
      endedFired = true;
      onEnded?.();
    };

    const playBuffer = (buf: AudioBuffer) => {
      if (this.mantraSource) {
        try {
          this.mantraSource.stop();
          this.mantraSource.disconnect();
        } catch {
          // Ignore already stopped source
        }
        this.mantraSource = null;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(1.0, Math.max(0, ctx.currentTime));
      src.connect(g);
      g.connect(out);
      src.onended = () => {
        if (this.mantraSource === src) this.mantraSource = null;
        try {
          g.disconnect();
        } catch {
          // Ignore
        }
        fireEnded();
      };
      this.mantraSource = src;
      src.start(0);
    };

    if (cached) {
      playBuffer(cached);
      return Math.max(0.5, cached.duration);
    }

    void this.loadAudioBuffer(GameAudio.MANTRA_SFX_URL).then((buf) => {
      if (buf) {
        playBuffer(buf);
      } else {
        window.setTimeout(fireEnded, 600);
      }
    });
    return 10;
  }

  /** Heavy double stampede thud when hypnotized elephant spooks other elephants. */
  playStampedeThud() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.08);
    this.blip(b, b.now, {
      type: 'sine',
      freq: 120 * v,
      freqTo: 34 * v,
      dur: 0.14,
      gain: 0.22,
    });
    this.blip(b, b.now + 0.075, {
      type: 'sine',
      freq: 105 * v,
      freqTo: 30 * v,
      dur: 0.16,
      gain: 0.19,
    });
    this.noiseBurst(b, b.now, {dur: 0.14, gain: 0.11, from: 420, to: 90});
  }

  /** Playful cartoon boing, cheeky honk, and frantic scurry when a hypnotized elephant bumps another. */
  playCartoonBoingHonk() {
    const b = this.begin();
    if (!b) return;
    const {ctx, out, now} = b;
    const v = this.vary(0.07);

    // 1. Springy cartoon BOING with wobbly vibrato
    const boing = ctx.createOscillator();
    const boingLfo = ctx.createOscillator();
    const boingLfoGain = ctx.createGain();
    const boingGain = ctx.createGain();

    boing.type = 'sine';
    boing.frequency.setValueAtTime(170 * v, now);
    boing.frequency.exponentialRampToValueAtTime(590 * v, now + 0.11);
    boing.frequency.exponentialRampToValueAtTime(340 * v, now + 0.2);
    boing.frequency.exponentialRampToValueAtTime(510 * v, now + 0.28);

    boingLfo.type = 'sine';
    boingLfo.frequency.setValueAtTime(28, now);
    boingLfoGain.gain.setValueAtTime(42, now);
    boingLfo.connect(boingLfoGain);
    boingLfoGain.connect(boing.frequency);

    boingGain.gain.setValueAtTime(0.001, now);
    boingGain.gain.linearRampToValueAtTime(0.24, now + 0.02);
    boingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);

    boing.connect(boingGain);
    boingGain.connect(out);
    boing.start(now);
    boingLfo.start(now);
    boing.stop(now + 0.32);
    boingLfo.stop(now + 0.32);

    // 2. Cheeky surprised cartoon HONK
    const honk = ctx.createOscillator();
    const honkFilter = ctx.createBiquadFilter();
    const honkGain = ctx.createGain();
    honk.type = 'sawtooth';
    honk.frequency.setValueAtTime(380 * v, now + 0.05);
    honk.frequency.exponentialRampToValueAtTime(840 * v, now + 0.13);
    honk.frequency.exponentialRampToValueAtTime(490 * v, now + 0.24);

    honkFilter.type = 'bandpass';
    honkFilter.frequency.setValueAtTime(1250, now + 0.05);
    honkFilter.Q.setValueAtTime(2.6, now + 0.05);

    honkGain.gain.setValueAtTime(0.001, now + 0.05);
    honkGain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    honkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    honk.connect(honkFilter);
    honkFilter.connect(honkGain);
    honkGain.connect(out);
    honk.start(now + 0.05);
    honk.stop(now + 0.27);

    // 3. Rapid comical scurry pitter-patter
    const scurryFreqs = [420, 520, 640, 790];
    scurryFreqs.forEach((f, idx) => {
      this.blip(b, now + 0.14 + idx * 0.042, {
        type: 'triangle',
        freq: f * v,
        freqTo: f * 1.18 * v,
        dur: 0.036,
        gain: 0.095,
      });
    });
  }

  /** Crisp USB plug-in confirmation chime when docking a USB at the RGB Party Speaker. */
  playUsbPlugInChime() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.02);
    // Crisp digital USB insert click + ascending RGB arpeggio
    this.blip(b, b.now, {type: 'sine', freq: 1120 * v, dur: 0.03, gain: 0.14});
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      this.blip(b, b.now + 0.04 + idx * 0.048, {
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        freq: f * v,
        dur: 0.18,
        gain: 0.11,
      });
    });
    // Warm speaker power-on bass thump
    this.blip(b, b.now + 0.05, {
      type: 'sine',
      freq: 135,
      freqTo: 48,
      dur: 0.22,
      gain: 0.24,
    });
  }

  /** Clean resolving chime when the RGB Party Speaker docks back and torch is retrieved. */
  playSpeakerReturnChime() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.02);
    [783.99, 659.25, 523.25].forEach((f, idx) => {
      this.blip(b, b.now + idx * 0.055, {
        type: 'sine',
        freq: f * v,
        dur: 0.16,
        gain: 0.1,
      });
    });
  }

  /** Punchy beat-drop RGB bass pulse triggered on Wave/Space/Click while carrying the speaker. */
  playBassDropPulse() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.04);
    // Deep punchy 808-style bass drop
    this.blip(b, b.now, {
      type: 'sine',
      freq: 165 * v,
      freqTo: 36 * v,
      dur: 0.34,
      gain: 0.34,
    });
    this.blip(b, b.now, {
      type: 'triangle',
      freq: 240 * v,
      freqTo: 62 * v,
      dur: 0.22,
      gain: 0.18,
    });
    // Bright neon synth chord stab
    [392.0, 493.88, 587.33, 783.99].forEach((f) => {
      this.blip(b, b.now + 0.01, {
        type: 'sawtooth',
        freq: f * v,
        dur: 0.18,
        gain: 0.06,
      });
    });
    this.noiseBurst(b, b.now, {
      dur: 0.08,
      gain: 0.14,
      from: 4200,
      to: 700,
    });
  }

  /**
   * Plays custom assets/sfx/usb_sound.mp3 in a loop while carrying the RGB Party Speaker.
   * Routed through a lowpass filter and StereoPannerNode steered by aimAngle and cone target presence.
   */
  startPartySpeakerMusic(durationSec = 15, initialAimAngle = 0) {
    const ctx = this.ensure();
    const out = this.sfxMaster;
    if (!ctx || !out) return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

    this.stopPartySpeakerMusic();
    const sessionId = ++this.partySessionId;

    const now = ctx.currentTime;
    const partyGain = ctx.createGain();
    const partyFilter = ctx.createBiquadFilter();
    partyFilter.type = 'lowpass';
    partyFilter.frequency.setValueAtTime(5500, now);
    partyFilter.Q.setValueAtTime(0.8, now);

    const initialPan = Math.max(-0.45, Math.min(0.45, Math.cos(initialAimAngle) * 0.45));
    let partyPanner: StereoPannerNode | null = null;
    if (typeof ctx.createStereoPanner === 'function') {
      partyPanner = ctx.createStereoPanner();
      partyPanner.pan.setValueAtTime(initialPan, now);
      partyGain.connect(partyFilter);
      partyFilter.connect(partyPanner);
      partyPanner.connect(out);
    } else {
      partyGain.connect(partyFilter);
      partyFilter.connect(out);
    }

    partyGain.gain.setValueAtTime(this.partyPaused ? 0 : 0.85, now);
    this.partyGain = partyGain;
    this.partyFilter = partyFilter;
    this.partyPanner = partyPanner;
    this.partyHasTarget = false;
    this.partyEndTime = now + Math.max(2, durationSec);

    const startSource = (buf: AudioBuffer) => {
      if (this.partySessionId !== sessionId || !this.partyGain || !this.ctx) {
        return;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(this.partyGain);
      this.partySource = src;
      src.start(0);
    };

    const cached = this.audioBuffers.get(GameAudio.USB_SPEAKER_SFX_URL);
    if (cached) {
      startSource(cached);
    } else {
      void this.loadAudioBuffer(GameAudio.USB_SPEAKER_SFX_URL).then((buf) => {
        if (buf) startSource(buf);
      });
    }

    const tick = () => {
      if (!this.ctx || !this.partyGain || this.partySessionId !== sessionId) {
        this.stopPartySpeakerMusic();
        return;
      }
      if (this.ctx.currentTime >= this.partyEndTime) {
        this.stopPartySpeakerMusic();
      }
    };

    this.partyIntervalId = window.setInterval(tick, 100);
  }

  /** Steers StereoPannerNode by cos(aimAngle)*0.45 and boosts lowpass/volume when elephants are in cone. */
  updatePartySpeakerAudio(aimAngle: number, hasTargetInCone: boolean) {
    if (!this.ctx || !this.partyGain || this.partyPaused) return;
    const now = Math.max(0, this.ctx.currentTime);
    if (!Number.isFinite(now)) return;

    if (this.partyPanner) {
      const targetPan = Math.max(-0.45, Math.min(0.45, Math.cos(aimAngle) * 0.45));
      this.partyPanner.pan.setTargetAtTime(targetPan, now, 0.04);
    }
    if (this.partyFilter) {
      this.partyFilter.frequency.setTargetAtTime(
        hasTargetInCone ? 14000 : 5500,
        now,
        0.06,
      );
    }
    if (this.partyHasTarget !== hasTargetInCone) {
      this.partyHasTarget = hasTargetInCone;
    }
    this.partyGain.gain.setTargetAtTime(
      hasTargetInCone ? 1.1 : 0.85,
      now,
      0.06,
    );
  }

  /** Extends the active party speaker loop cleanly if paused/resumed. */
  extendPartySpeakerMusic(durationSec = 15, aimAngle = 0) {
    if (!this.ctx || !this.partyGain || this.partyIntervalId === null) {
      this.startPartySpeakerMusic(durationSec, aimAngle);
      return;
    }
    this.partyEndTime = Math.max(
      this.partyEndTime,
      this.ctx.currentTime + Math.max(2, durationSec),
    );
  }

  setPartySpeakerPaused(paused: boolean) {
    this.partyPaused = paused;
    if (this.partyGain && this.ctx && Number.isFinite(this.ctx.currentTime)) {
      this.partyGain.gain.setTargetAtTime(
        paused ? 0 : this.partyHasTarget ? 1.1 : 0.85,
        Math.max(0, this.ctx.currentTime),
        0.02,
      );
    }
  }

  stopPartySpeakerMusic() {
    this.partySessionId += 1;
    if (this.partyIntervalId !== null) {
      window.clearInterval(this.partyIntervalId);
      this.partyIntervalId = null;
    }
    if (this.partySource) {
      try {
        this.partySource.stop();
        this.partySource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.partySource = null;
    }
    if (this.partyPanner) {
      try {
        this.partyPanner.disconnect();
      } catch {
        // Ignore already disconnected node
      }
      this.partyPanner = null;
    }
    if (this.partyFilter) {
      try {
        this.partyFilter.disconnect();
      } catch {
        // Ignore already disconnected node
      }
      this.partyFilter = null;
    }
    if (this.partyGain) {
      try {
        if (this.ctx && Number.isFinite(this.ctx.currentTime)) {
          this.partyGain.gain.setValueAtTime(0, Math.max(0, this.ctx.currentTime));
        }
        this.partyGain.disconnect();
      } catch {
        // Ignore already disconnected node
      }
      this.partyGain = null;
    }
    this.partyEndTime = 0;
    this.partyHasTarget = false;
  }

  /** Plays custom assets/sfx/game_over.mp3 on a continuous loop during Game Over. */
  startGameOverMusic() {
    const ctx = this.ensure();
    const out = this.sfxMaster;
    if (!ctx || !out) return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

    this.stopGameOverMusic();
    const sessionId = ++this.gameOverSessionId;

    const startSource = (buf: AudioBuffer) => {
      if (this.gameOverSessionId !== sessionId || !this.ctx || !this.sfxMaster) {
        return;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.95, Math.max(0, this.ctx.currentTime));
      src.connect(g);
      g.connect(this.sfxMaster);
      src.onended = () => {
        if (this.gameOverSource === src) this.gameOverSource = null;
        try {
          g.disconnect();
        } catch {
          // Ignore
        }
      };
      this.gameOverSource = src;
      src.start(0);
    };

    const cached = this.audioBuffers.get(GameAudio.GAME_OVER_SFX_URL);
    if (cached) {
      startSource(cached);
    } else {
      void this.loadAudioBuffer(GameAudio.GAME_OVER_SFX_URL).then((buf) => {
        if (buf) startSource(buf);
      });
    }
  }

  /** Stops the looping Game Over audio immediately. */
  stopGameOverMusic() {
    this.gameOverSessionId += 1;
    if (this.gameOverSource) {
      try {
        this.gameOverSource.stop();
        this.gameOverSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.gameOverSource = null;
    }
  }

  playCrispClick() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {type: 'sine', freq: 1200 * v, dur: 0.015, gain: 0.1});
  }

  playConfirmSelect() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {type: 'sine', freq: 523.25 * v, dur: 0.1, gain: 0.08});
    this.blip(b, b.now + 0.08, {
      type: 'sine',
      freq: 783.99 * v,
      dur: 0.15,
      gain: 0.1,
    });
  }

  playErrorBuzz() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 150 * v,
      dur: 0.2,
      gain: 0.08,
    });
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 159 * v,
      dur: 0.2,
      gain: 0.08,
    });
  }

  playJumpLandingThud() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'sine',
      freq: 140 * v,
      freqTo: 35 * v,
      dur: 0.16,
      gain: 0.15,
    });
    this.noiseBurst(b, b.now, {dur: 0.12, gain: 0.08, from: 300, to: 60});
  }

  playFootstepWood() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'triangle',
      freq: 180 * v,
      freqTo: 60 * v,
      dur: 0.09,
      gain: 0.1,
    });
    this.noiseBurst(b, b.now, {dur: 0.04, gain: 0.05, from: 800, to: 300});
  }

  playGunshotBlast() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'sine',
      freq: 120 * v,
      freqTo: 40 * v,
      dur: 0.15,
      gain: 0.2,
    });
    this.noiseBurst(b, b.now, {
      dur: 0.08,
      gain: 0.15,
      from: 4000 * v,
      to: 1000 * v,
    });
  }

  playChiptuneExplosion() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.noiseBurst(b, b.now, {dur: 0.4, gain: 0.2, from: 1000, to: 100});
    this.blip(b, b.now, {
      type: 'triangle',
      freq: 160 * v,
      freqTo: 30 * v,
      dur: 0.35,
      gain: 0.25,
    });
  }

  playMeleePunch() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'triangle',
      freq: 140 * v,
      freqTo: 30 * v,
      dur: 0.15,
      gain: 0.18,
    });
    this.noiseBurst(b, b.now, {dur: 0.08, gain: 0.1, from: 600, to: 80});
  }

  playCoinPickup() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'square',
      freq: 987.77 * v,
      dur: 0.1,
      gain: 0.08,
    });
    this.blip(b, b.now + 0.08, {
      type: 'square',
      freq: 1318.51 * v,
      dur: 0.2,
      gain: 0.08,
    });
  }

  playPowerupChime() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.06, {
        type: 'sine',
        freq: freq * v,
        dur: 0.15,
        gain: 0.06,
      });
    });
  }

  playLevelUpStinger() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.07, {
        type: 'sine',
        freq: freq * v,
        dur: 0.25,
        gain: 0.06,
      });
    });
    const tailTime = notes.length * 0.07;
    this.noiseBurst(b, b.now + tailTime, {
      dur: 0.8,
      gain: 0.05,
      from: 3000,
      to: 6000,
    });
    for (let i = 0; i < 5; i++) {
      this.blip(b, b.now + tailTime + i * 0.1, {
        type: 'sine',
        freq: (2000 + i * 500) * this.vary(0.1),
        dur: 0.2,
        gain: 0.03,
      });
    }
  }

  playVictoryFanfare() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.1, {
        type: 'sawtooth',
        freq: freq * v,
        dur: 0.4,
        gain: 0.06,
      });
      this.blip(b, b.now + i * 0.1, {
        type: 'sine',
        freq: freq * v,
        dur: 0.4,
        gain: 0.04,
      });
    });
    const chordTime = notes.length * 0.1;
    notes.forEach((freq) => {
      this.blip(b, b.now + chordTime, {
        type: 'triangle',
        freq: freq * v,
        dur: 0.8,
        gain: 0.06,
      });
    });
  }

  playDefeatMotif() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [311.13, 261.63, 246.94, 196.0];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.15, {
        type: 'sawtooth',
        freq: freq * v,
        dur: 0.3,
        gain: 0.08,
      });
      this.blip(b, b.now + i * 0.15, {
        type: 'sine',
        freq: freq * 0.5 * v,
        dur: 0.35,
        gain: 0.06,
      });
    });
  }

  playGeneralDamage() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {type: 'sawtooth', freq: 180, dur: 0.1, gain: 0.22});
    this.blip(b, b.now + 0.1, {
      type: 'sawtooth',
      freq: 90,
      dur: 0.15,
      gain: 0.22,
    });
  }
}

/** Shared singleton — import and use anywhere. */
export const gameAudio = new GameAudio();

// ============================================================================
// GENERAL UTILITIES & MATH HELPERS
// ============================================================================

export const clamp = (value: number, min: number, max: number): number => {
  return Math.max(min, Math.min(max, value));
};

export const shuffle = <T,>(items: T[]): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const formatTime = (seconds: number): string => {
  const clamped = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(clamped / 60);
  const remaining = clamped % 60;
  return `${minutes}:${remaining.toString().padStart(2, '0')}`;
};

export const prepareCanvas = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void => {
  const scale = window.devicePixelRatio || 1;
  const displayWidth = Math.floor(width * scale);
  const displayHeight = Math.floor(height * scale);

  if (
    ctx.canvas.width !== displayWidth ||
    ctx.canvas.height !== displayHeight
  ) {
    ctx.canvas.width = displayWidth;
    ctx.canvas.height = displayHeight;
  }

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
};

export const createFixedStepper = (stepMs: number, maxSubSteps = 5) => {
  let lastTime = 0;
  let accumulator = 0;

  return (time: number, onStep: (deltaSeconds: number) => void): void => {
    if (lastTime === 0) {
      lastTime = time;
      return;
    }

    const frameMs = Math.min(time - lastTime, stepMs * maxSubSteps);
    lastTime = time;
    accumulator += frameMs;

    let steps = 0;
    while (accumulator >= stepMs && steps < maxSubSteps) {
      onStep(stepMs / 1000);
      accumulator -= stepMs;
      steps += 1;
    }
  };
};

/**
 * A 2D coordinate representing a position in the game world.
 */
export interface Position {
  x: number;
  y: number;
}

/**
 * An entity within the game.
 */
export interface Entity extends Position {
  id: string;
  type: string;
  width: number;
  height: number;
  vx: number;
  vy: number;
  [key: string]: any; // Allow flexible properties
}

/**
 * The current phase of the game.
 */
export type GamePhase =
  | 'START'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_OVER'
  | 'VICTORY'
  | 'LEVEL_COMPLETE';

/**
 * The overall state of the game.
 */
export interface GameState {
  status: GamePhase;
  score: number;
  level: number;
  timer?: number;
  moves?: number;
  lives?: number;
  [key: string]: any; // Allow flexible properties
}

/**
 * The music track to be used in the game.
 */
export interface MusicTrack {
  name: string;
  url: string;
  description: string;
}

declare global {
  interface Window {
    PlaygroundSDK: any;
  }
}

/**
 * Configuration for a sprite sheet.
 */
export interface SpriteConfig {
  url: string;
  frameWidth?: number;
  frameHeight?: number;
  frameCount?: number;
}

/**
 * Preloads all assets defined in the manifest.
 * Returns a dictionary of loaded images (keyed by manifest ID) and a loading state.
 *
 * WARNING: Generated sprites already have transparent backgrounds removed server-side.
 * Do not run client-side `ctx.getImageData()` loops to strip backgrounds. If you ever
 * call `ctx.getImageData()`, wrap it in `try / catch` and fall back to raw `ctx.drawImage()`
 * in case an external asset fell back to `no-cors` loading.
 */
export function useAssets(
  manifest: Record<string, string>,
  extraWarmUrls: ReadonlyArray<string> = [],
  lazyManifest: Record<string, string> = {},
  lazyWarmUrls: ReadonlyArray<string> = [],
) {
  const [assets, setAssets] = useState<Record<string, HTMLImageElement | null>>(
    {},
  );
  const [isReady, setIsReady] = useState(false);
  const [loadedCount, setLoadedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(
    () => Object.keys(manifest).length + extraWarmUrls.length,
  );

  // Stringify inputs to prevent infinite re-renders if inline objects/arrays are passed
  const manifestStr = JSON.stringify(manifest);
  const extraStr = JSON.stringify(extraWarmUrls);
  const lazyManifestStr = JSON.stringify(lazyManifest);
  const lazyWarmStr = JSON.stringify(lazyWarmUrls);

  useEffect(() => {
    let cancelled = false;
    const currentManifest = JSON.parse(manifestStr) as Record<string, string>;
    const warmUrls = JSON.parse(extraStr) as string[];
    const entries = Object.entries(currentManifest);
    const total = entries.length + warmUrls.length;
    setTotalCount(total);
    setLoadedCount(0);

    if (total === 0) {
      setIsReady(true);
      return;
    }

    let completed = 0;
    const loadedAssets: Record<string, HTMLImageElement | null> = {};
    const objectUrlsToRevoke: string[] = [];

    const markOneDone = () => {
      if (cancelled) return;
      completed += 1;
      setLoadedCount(completed);
      if (completed >= total) {
        setAssets({...loadedAssets});
        setIsReady(true);
      }
    };

    const loadImageFromSrc = (
      id: string,
      src: string,
      fallbackUrl?: string,
    ) => {
      const img = new Image();
      let retried = false;
      if (!src.startsWith('blob:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        const finish = () => {
          loadedAssets[id] = img;
          markOneDone();
        };
        if (typeof img.decode === 'function') {
          img.decode().then(finish).catch(finish);
        } else {
          finish();
        }
      };
      img.onerror = () => {
        if (!retried && fallbackUrl) {
          retried = true;
          img.removeAttribute('crossorigin');
          img.src = fallbackUrl;
          return;
        }
        if (!retried && !src.startsWith('blob:')) {
          retried = true;
          img.removeAttribute('crossorigin');
          img.src = src;
          return;
        }
        console.warn(`[AssetPreloader] Failed to load asset: ${id} at ${src}`);
        loadedAssets[id] = null;
        markOneDone();
      };
      img.src = src;
    };

    entries.forEach(([id, url]) => {
      const isRelativeLocal = !/^https?:\/\//i.test(url);
      if (isRelativeLocal) {
        void fetchWithPersistentCache(url)
          .then((res) => (res ? res.blob() : null))
          .then((blob) => {
            if (cancelled) return;
            if (blob && blob.size > 0) {
              const objUrl = URL.createObjectURL(blob);
              objectUrlsToRevoke.push(objUrl);
              loadImageFromSrc(id, objUrl, url);
            } else {
              loadImageFromSrc(id, url);
            }
          })
          .catch(() => {
            if (!cancelled) loadImageFromSrc(id, url);
          });
      } else {
        loadImageFromSrc(id, url);
      }
    });

    warmUrls.forEach((url) => {
      void fetchWithPersistentCache(url).finally(() => {
        markOneDone();
      });
    });

    return () => {
      cancelled = true;
      objectUrlsToRevoke.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // Ignore
        }
      });
    };
  }, [manifestStr, extraStr]);

  // Silently preload Level 2/3 assets and non-critical audio after core assets are ready
  useEffect(() => {
    if (!isReady) return;
    let cancelled = false;
    const lazyEntries = Object.entries(
      JSON.parse(lazyManifestStr) as Record<string, string>,
    );
    const lazyWarm = JSON.parse(lazyWarmStr) as string[];
    const objectUrlsToRevoke: string[] = [];

    // Clean up stale v1 cache containing old heavy PNGs
    if (typeof caches !== 'undefined') {
      void caches.delete('thaniya-go-assets-v1').catch(() => {});
    }

    const loadLazyImage = (id: string, src: string, fallbackUrl?: string) => {
      const img = new Image();
      let retried = false;
      if (!src.startsWith('blob:')) img.crossOrigin = 'anonymous';
      img.onload = () => {
        const commit = () => {
          if (!cancelled) {
            setAssets((prev) => ({...prev, [id]: img}));
          }
        };
        if (typeof img.decode === 'function') {
          img.decode().then(commit).catch(commit);
        } else {
          commit();
        }
      };
      img.onerror = () => {
        if (!retried && fallbackUrl) {
          retried = true;
          img.removeAttribute('crossorigin');
          img.src = fallbackUrl;
          return;
        }
        if (!retried && !src.startsWith('blob:')) {
          retried = true;
          img.removeAttribute('crossorigin');
          img.src = src;
        }
      };
      img.src = src;
    };

    lazyEntries.forEach(([id, url]) => {
      const isRelativeLocal = !/^https?:\/\//i.test(url);
      if (isRelativeLocal) {
        void fetchWithPersistentCache(url)
          .then((res) => (res ? res.blob() : null))
          .then((blob) => {
            if (cancelled) return;
            if (blob && blob.size > 0) {
              const objUrl = URL.createObjectURL(blob);
              objectUrlsToRevoke.push(objUrl);
              loadLazyImage(id, objUrl, url);
            } else {
              loadLazyImage(id, url);
            }
          })
          .catch(() => {
            if (!cancelled) loadLazyImage(id, url);
          });
      } else {
        loadLazyImage(id, url);
      }
    });

    lazyWarm.forEach((url) => {
      void fetchWithPersistentCache(url).catch(() => {});
    });

    return () => {
      cancelled = true;
      objectUrlsToRevoke.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // Ignore
        }
      });
    };
  }, [isReady, lazyManifestStr, lazyWarmStr]);

  const progress =
    totalCount > 0 ? Math.min(100, Math.round((loadedCount / totalCount) * 100)) : 100;

  return {assets, isReady, progress, loadedCount, totalCount};
}

/**
 * Safely draws an entire image asset on the canvas. If the asset failed to load,
 * falls back to rendering a primitive geometric shape to prevent crashing.
 *
 * Note: Draws from top-left (consistent with standard Canvas drawImage).
 *
 * WARNING: This draws the WHOLE source image (5-arg drawImage) and does not support
 * frame extraction. For animated spritesheets, use the `html-sprite-renderer` skill
 * (`SpriteRenderer` class) instead.
 */
export function drawAsset(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  fallbackDraw: (ctx: CanvasRenderingContext2D) => void,
) {
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    fallbackDraw(ctx);
  }
}

/**
 * Robust background drawing function.
 * If a background image is provided, it draws it covering the full canvas width and height.
 * If camera coordinates are provided, it can optionally do parallax scrolling.
 * If the image fails to load, it falls back to a solid color.
 */
export function drawBackground(
  ctx: CanvasRenderingContext2D,
  bgImg: HTMLImageElement | null | undefined,
  canvasWidth: number,
  canvasHeight: number,
  fallbackColor = '#222222',
  camX = 0,
  camY = 0,
) {
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    // Parallax logic: scroll the background slightly slower than the camera
    const parallaxFactor = 0.5;
    const bgX = (camX * parallaxFactor) % canvasWidth;
    const bgY = (camY * parallaxFactor) % canvasHeight;

    // Draw a 2x2 grid of the background image to ensure the whole screen is covered during scrolling
    ctx.drawImage(bgImg, -bgX, -bgY, canvasWidth, canvasHeight);
    ctx.drawImage(bgImg, -bgX + canvasWidth, -bgY, canvasWidth, canvasHeight);
    ctx.drawImage(bgImg, -bgX, -bgY + canvasHeight, canvasWidth, canvasHeight);
    ctx.drawImage(
      bgImg,
      -bgX + canvasWidth,
      -bgY + canvasHeight,
      canvasWidth,
      canvasHeight,
    );
  } else {
    // Fallback to solid color
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }
}

const MOBILE_MAX_WIDTH_PX = 768;
const MOBILE_LANDSCAPE_MAX_WIDTH_PX = 960;
const MOBILE_LANDSCAPE_MAX_HEIGHT_PX = 540;

function computeIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const ua =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    );
  const isIpadOs =
    /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const hasTouch =
    (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;
  const touchPhoneLandscape =
    hasTouch &&
    window.innerWidth <= MOBILE_LANDSCAPE_MAX_WIDTH_PX &&
    window.innerHeight <= MOBILE_LANDSCAPE_MAX_HEIGHT_PX;
  const small = window.innerWidth < MOBILE_MAX_WIDTH_PX;
  return ua || isIpadOs || coarsePointer || touchPhoneLandscape || small;
}

/**
 * Detects mobile/touch devices, including landscape phone viewports in
 * Chrome DevTools touch emulation without activating on full-size touch
 * laptops. Reacts to viewport resize, orientation changes, and DevTools
 * touch-emulation media query changes.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(computeIsMobile);

  useEffect(() => {
    const update = () => {
      setIsMobile(computeIsMobile());
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;
    mql?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mql?.removeEventListener?.('change', update);
    };
  }, []);

  return isMobile;
}
