// tslint:disable
/* eslint-disable */
import React, {useEffect, useRef, useState} from 'react';

export interface TouchState {
  stickX: number; // raw -1..1 (shape in loop)
  stickY: number;
  stickActive: boolean;
  held: Record<string, boolean>;
  taps: Record<string, number>;
  usingTouch: boolean;
}

const isCoarsePointer = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ?? false);

export const createTouchState = (
  usingTouch = isCoarsePointer(),
): TouchState => ({
  stickX: 0,
  stickY: 0,
  stickActive: false,
  held: {},
  taps: {},
  usingTouch,
});

export function shapeStick(x: number, y: number, deadZone = 0.14, expo = 1.5) {
  const r = Math.hypot(x, y);
  if (r <= deadZone) return {x: 0, y: 0};
  const k = Math.pow(Math.min(1, (r - deadZone) / (1 - deadZone)), expo) / r;
  return {x: x * k, y: y * k};
}

export function approach(
  current: number,
  target: number,
  rate: number,
  dt: number,
) {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export function useTouchMode(
  touch: React.MutableRefObject<TouchState>,
): boolean {
  const [showTouchControls, setShowTouchControls] = useState(isCoarsePointer);

  useEffect(() => {
    touch.current.usingTouch = isCoarsePointer();
    let deferredTouch: boolean | null = null;
    let flushTimer = 0;

    const clearDeferred = () => {
      deferredTouch = null;
      if (flushTimer) {
        window.clearTimeout(flushTimer);
        flushTimer = 0;
      }
    };

    const clearActiveTouches = () => {
      Object.assign(touch.current, {
        stickX: 0,
        stickY: 0,
        stickActive: false,
        held: {},
        taps: {},
      });
    };

    const onPointerDown = (e: PointerEvent) => {
      const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
      touch.current.usingTouch = isTouch;
      if (!isTouch) clearActiveTouches();
      const inModal = (e.target as Element | null)?.closest?.(
        '[data-playground-modal="true"], [data-overlay-container], dialog, [role="dialog"]',
      );
      if (inModal) {
        if (flushTimer) {
          window.clearTimeout(flushTimer);
          flushTimer = 0;
        }
        deferredTouch = isTouch;
        return;
      }
      clearDeferred();
      setShowTouchControls(isTouch);
    };

    const flushNow = () => {
      if (deferredTouch === null) return;
      const next = deferredTouch;
      clearDeferred();
      if (!next) clearActiveTouches();
      setShowTouchControls(next);
    };

    const scheduleFallbackFlush = () => {
      if (deferredTouch === null) return;
      if (flushTimer) window.clearTimeout(flushTimer);
      flushTimer = window.setTimeout(flushNow, 120);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.isComposing ||
        e.keyCode === 229 ||
        el?.isContentEditable ||
        el?.closest?.('input, textarea, select')
      ) {
        return;
      }
      if (
        e.key === 'Unidentified' ||
        e.key.startsWith('AudioVolume') ||
        e.key.startsWith('Media')
      ) {
        return;
      }
      clearDeferred();
      touch.current.usingTouch = false;
      clearActiveTouches();
      setShowTouchControls(false);
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('click', flushNow, false);
    window.addEventListener('pointerup', scheduleFallbackFlush, true);
    window.addEventListener('pointercancel', scheduleFallbackFlush, true);
    window.addEventListener('blur', flushNow);
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      clearDeferred();
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('click', flushNow, false);
      window.removeEventListener('pointerup', scheduleFallbackFlush, true);
      window.removeEventListener('pointercancel', scheduleFallbackFlush, true);
      window.removeEventListener('blur', flushNow);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [touch]);

  return showTouchControls;
}

const showPressed = (el: HTMLElement, pressed: boolean) => {
  el.style.opacity = pressed ? '0.92' : '';
  el.style.transform = pressed ? 'scale(0.94)' : '';
};

export function FloatingStick({
  touch,
  radius = 58,
  axis = 'xy',
  className = '',
  style,
}: {
  touch: React.MutableRefObject<TouchState>;
  radius?: number;
  axis?: 'xy' | 'x';
  className?: string;
  style?: React.CSSProperties;
}) {
  const pointerId = useRef<number | null>(null);
  const origin = useRef({x: 0, y: 0});
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);

  const setActiveVisual = (active: boolean) => {
    if (baseRef.current) {
      baseRef.current.style.opacity = active ? '0.9' : '';
      baseRef.current.style.borderColor = active
        ? 'rgba(253, 224, 71, 0.95)'
        : '';
    }
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate(0px, 0px)';
    }
  };

  const centerStick = () => {
    Object.assign(touch.current, {stickX: 0, stickY: 0, stickActive: false});
    setActiveVisual(false);
  };

  useEffect(
    () => () => {
      Object.assign(touch.current, {stickX: 0, stickY: 0, stickActive: false});
    },
    [touch],
  );

  const release = (e: React.PointerEvent) => {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    if (
      e.currentTarget.isConnected &&
      typeof e.currentTarget.releasePointerCapture === 'function'
    ) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore stale pointer release failures
      }
    }
    centerStick();
    if (baseRef.current) {
      Object.assign(baseRef.current.style, {
        left: '58px',
        top: 'calc(100% - 58px)',
      });
    }
  };

  return (
    <div
      className={`absolute touch-none select-none pointer-events-auto ${className}`}
      style={{WebkitTouchCallout: 'none', WebkitUserSelect: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (pointerId.current !== null && pointerId.current !== e.pointerId) {
          // Newest primary touch wins without leaving stale capture
        }
        pointerId.current = e.pointerId;
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore pointer capture failures
          }
        }
        origin.current = {x: e.clientX, y: e.clientY};
        const rect = e.currentTarget.getBoundingClientRect();
        const half = 56;
        if (baseRef.current) {
          const cx = Math.max(
            half,
            Math.min(Math.max(half, rect.width - half), e.clientX - rect.left),
          );
          const cy = Math.max(
            half,
            Math.min(
              Math.max(half, rect.height - half),
              e.clientY - rect.top,
            ),
          );
          baseRef.current.style.left = `${cx}px`;
          baseRef.current.style.top = `${cy}px`;
        }
        Object.assign(touch.current, {stickX: 0, stickY: 0, stickActive: true});
        setActiveVisual(true);
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pointerId.current) return;
        const dx = e.clientX - origin.current.x;
        const dy = axis === 'x' ? 0 : e.clientY - origin.current.y;
        const len = Math.hypot(dx, dy);
        const safeRadius = Math.max(36, radius);
        const norm = len > 0 ? Math.min(1, len / safeRadius) : 0;
        const dirX = len > 0 ? dx / len : 0;
        const dirY = len > 0 ? dy / len : 0;
        touch.current.stickX = dirX * norm;
        touch.current.stickY = dirY * norm;
        if (knobRef.current) {
          // Keep visual knob neatly inside the 112px ring even when logical drag radius is wider
          const visualRadius = Math.min(safeRadius, 46);
          const vx = dirX * norm * visualRadius;
          const vy = dirY * norm * visualRadius;
          knobRef.current.style.transform = `translate(${vx}px, ${vy}px)`;
        }
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}>
      <div
        ref={baseRef}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full opacity-75 drop-shadow-[0_6px_14px_rgba(0,0,0,0.8)] transition-opacity duration-100"
        style={{left: '58px', top: 'calc(100% - 58px)'}}>
        <img
          src="assets/ui/joystick_base.webp"
          alt=""
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none"
        />
        <div
          ref={knobRef}
          className="absolute left-1/2 top-1/2 -ml-6 -mt-6 w-12 h-12 rounded-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]">
          <img
            src="assets/ui/joystick_knob.webp"
            alt=""
            draggable={false}
            className="w-full h-full object-contain pointer-events-none select-none"
          />
        </div>
      </div>
    </div>
  );
}

export function TapButton({
  touch,
  name,
  className = '',
  children,
}: {
  touch: React.MutableRefObject<TouchState>;
  name: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const pointerId = useRef<number | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(
    () => () => {
      pointerId.current = null;
      if (btnRef.current) {
        showPressed(btnRef.current, false);
      }
    },
    [],
  );

  const unpress = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerId.current !== null && e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    if (
      e.currentTarget.isConnected &&
      typeof e.currentTarget.releasePointerCapture === 'function'
    ) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore stale pointer release failures
      }
    }
    showPressed(e.currentTarget, false);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      className={`touch-none select-none pointer-events-auto opacity-65 transition-transform duration-75 ${className}`}
      style={{WebkitTouchCallout: 'none', WebkitUserSelect: 'none'}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerId.current = e.pointerId;
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore pointer capture failures
          }
        }
        touch.current.taps[name] = (touch.current.taps[name] ?? 0) + 1;
        showPressed(e.currentTarget, true);
        try {
          navigator.vibrate?.(10);
        } catch {
          // Ignore unsupported vibration
        }
      }}
      onPointerUp={unpress}
      onPointerCancel={unpress}
      onLostPointerCapture={unpress}>
      {children}
    </button>
  );
}

export function useTouchReset(
  touch: React.MutableRefObject<TouchState>,
  resetKey?: unknown,
  showTouchControls?: boolean,
  isGameMenuOpen?: boolean,
) {
  useEffect(() => {
    touch.current = createTouchState(touch.current.usingTouch);
  }, [touch, resetKey, isGameMenuOpen]);

  useEffect(() => {
    if (showTouchControls === false) {
      touch.current = createTouchState(touch.current.usingTouch);
    }
  }, [touch, showTouchControls]);

  useEffect(() => {
    const reset = () => {
      touch.current = createTouchState(touch.current.usingTouch);
    };
    const onVisibility = () => {
      if (document.hidden) reset();
    };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [touch]);
}
