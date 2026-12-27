import {useEffect, useRef, type ReactNode} from 'react';
import {
  evaluateGameSurfaceKeyDown,
  GAME_SURFACE_ATTR,
  isInteractiveInsideGame,
  isTextInputElement,
} from '../utils/gameKeyboardGuard';

interface GameFocusSurfaceProps {
  children: ReactNode;
  className?: string;
  autoFocusKey?: string | boolean;
  ariaLabel?: string;
}

export function GameFocusSurface({
  children,
  className = '',
  autoFocusKey,
  ariaLabel = 'Màn hình trò chơi',
}: GameFocusSurfaceProps) {
  const surfaceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!autoFocusKey) return;
    const el = surfaceRef.current;
    if (!el) return;
    const frame = window.requestAnimationFrame(() => {
      if (document.activeElement !== el && !el.contains(document.activeElement)) {
        el.focus({preventScroll: true});
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [autoFocusKey]);

  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      const surfaceEl = surfaceRef.current;
      if (!surfaceEl) return;

      const activeEl = document.activeElement;
      const focusInGameSurface =
        activeEl === surfaceEl ||
        (activeEl instanceof Element && surfaceEl.contains(activeEl));

      if (!focusInGameSurface) return;

      const activeElementIsEditable =
        isTextInputElement(activeEl) || isTextInputElement(e.target);

      const decision = evaluateGameSurfaceKeyDown({
        key: e.key,
        code: e.code,
        focusInGameSurface,
        activeElementIsEditable,
        activeElementIsSurfaceRoot: activeEl === surfaceEl,
      });

      if (decision.shouldReleaseGameFocus) {
        if (activeEl instanceof HTMLElement && surfaceEl.contains(activeEl)) {
          activeEl.blur();
        }
        return;
      }

      if (decision.preventDefault) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', onWindowKeyDown, {passive: false});
    return () => {
      window.removeEventListener('keydown', onWindowKeyDown);
    };
  }, []);

  const handlePointerDownCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    const surfaceEl = surfaceRef.current;
    if (!surfaceEl) return;

    if (isTextInputElement(e.target)) {
      return;
    }

    if (!isInteractiveInsideGame(e.target, surfaceEl)) {
      surfaceEl.focus({preventScroll: true});
      return;
    }

    // If the user clicked an in-game button (e.g. "Bắt đầu" / "Chơi lại") that
    // unmounts on click, focus falls back to document.body — reclaim focus on
    // the game surface so Space / Arrow keys never scroll the outer page.
    window.requestAnimationFrame(() => {
      const current = document.activeElement;
      if (!current || current === document.body || current === document.documentElement) {
        surfaceEl.focus({preventScroll: true});
      }
    });
  };

  return (
    <div
      ref={surfaceRef}
      tabIndex={-1}
      role="region"
      aria-label={ariaLabel}
      onPointerDownCapture={handlePointerDownCapture}
      {...{[GAME_SURFACE_ATTR]: 'true'}}
      className={`outline-none focus:outline-none ${className}`}
    >
      {children}
    </div>
  );
}
