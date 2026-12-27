export const GAME_SURFACE_ATTR = 'data-game-focus-surface';

const BLOCKED_SCROLL_AND_UI_KEYS = new Set([
  ' ',
  'Spacebar',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  '/',
  "'",
  'Backspace',
]);

const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

export function isTextInputElement(target: EventTarget | null): boolean {
  if (!target || typeof Element === 'undefined' || !(target instanceof Element)) {
    return false;
  }
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  if (tag === 'INPUT') {
    const inputType = ((target as HTMLInputElement).type || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(inputType);
  }
  if (target instanceof HTMLElement && target.isContentEditable) {
    return true;
  }
  return Boolean(target.closest('[contenteditable="true"], [contenteditable=""]'));
}

export function isInteractiveInsideGame(
  target: EventTarget | null,
  surfaceEl: Element | null,
): boolean {
  if (!surfaceEl || !target || typeof Element === 'undefined' || !(target instanceof Element)) {
    return false;
  }
  if (!surfaceEl.contains(target) || target === surfaceEl) {
    return false;
  }
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""], button, a, summary, [role="button"], [role="link"], iframe',
    ),
  );
}

export function isFocusInsideGameSurface(
  activeElement?: Element | null,
): boolean {
  if (typeof document === 'undefined' && activeElement === undefined) {
    return false;
  }
  const el = activeElement === undefined ? document.activeElement : activeElement;
  if (!el || typeof Element === 'undefined' || !(el instanceof Element)) {
    return false;
  }
  return Boolean(el.closest(`[${GAME_SURFACE_ATTR}="true"]`));
}

export interface KeyGuardDecision {
  preventDefault: boolean;
  shouldReleaseGameFocus: boolean;
}

export function evaluateGameSurfaceKeyDown(params: {
  key: string;
  code?: string;
  focusInGameSurface: boolean;
  activeElementIsEditable: boolean;
  activeElementIsSurfaceRoot: boolean;
}): KeyGuardDecision {
  const {
    key,
    code = '',
    focusInGameSurface,
    activeElementIsEditable,
    activeElementIsSurfaceRoot,
  } = params;

  if (!focusInGameSurface || activeElementIsEditable) {
    return {preventDefault: false, shouldReleaseGameFocus: false};
  }

  if (key === 'Escape') {
    return {preventDefault: false, shouldReleaseGameFocus: true};
  }

  if (key === 'Tab') {
    return {preventDefault: true, shouldReleaseGameFocus: false};
  }

  if (BLOCKED_SCROLL_AND_UI_KEYS.has(key) || code === 'Space') {
    return {preventDefault: true, shouldReleaseGameFocus: false};
  }

  if (key === 'Enter' && activeElementIsSurfaceRoot) {
    return {preventDefault: true, shouldReleaseGameFocus: false};
  }

  return {preventDefault: false, shouldReleaseGameFocus: false};
}
