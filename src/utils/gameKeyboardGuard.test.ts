import assert from 'node:assert/strict';
import test from 'node:test';
import {evaluateGameSurfaceKeyDown} from './gameKeyboardGuard';

test('does not block keys when focus is outside the game surface', () => {
  assert.deepEqual(
    evaluateGameSurfaceKeyDown({
      key: ' ',
      code: 'Space',
      focusInGameSurface: false,
      activeElementIsEditable: false,
      activeElementIsSurfaceRoot: false,
    }),
    {preventDefault: false, shouldReleaseGameFocus: false},
  );
});

test('allows typing normally inside editable inputs within a game', () => {
  for (const key of [' ', 'ArrowLeft', 'Backspace', 'Tab', 'Enter', '/']) {
    assert.deepEqual(
      evaluateGameSurfaceKeyDown({
        key,
        code: key === ' ' ? 'Space' : '',
        focusInGameSurface: true,
        activeElementIsEditable: true,
        activeElementIsSurfaceRoot: false,
      }),
      {preventDefault: false, shouldReleaseGameFocus: false},
    );
  }
});

test('blocks page scroll, Tab escape, and browser shortcuts while focused on game screen', () => {
  for (const [key, code] of [
    [' ', 'Space'],
    ['ArrowUp', 'ArrowUp'],
    ['ArrowDown', 'ArrowDown'],
    ['ArrowLeft', 'ArrowLeft'],
    ['ArrowRight', 'ArrowRight'],
    ['PageDown', 'PageDown'],
    ['Home', 'Home'],
    ['End', 'End'],
    ['Tab', 'Tab'],
    ['/', 'Slash'],
    ['Backspace', 'Backspace'],
  ]) {
    assert.deepEqual(
      evaluateGameSurfaceKeyDown({
        key,
        code,
        focusInGameSurface: true,
        activeElementIsEditable: false,
        activeElementIsSurfaceRoot: true,
      }),
      {preventDefault: true, shouldReleaseGameFocus: false},
    );
  }
});

test('blocks Enter on surface root but allows Enter on interactive child controls', () => {
  assert.deepEqual(
    evaluateGameSurfaceKeyDown({
      key: 'Enter',
      code: 'Enter',
      focusInGameSurface: true,
      activeElementIsEditable: false,
      activeElementIsSurfaceRoot: true,
    }),
    {preventDefault: true, shouldReleaseGameFocus: false},
  );
  assert.deepEqual(
    evaluateGameSurfaceKeyDown({
      key: 'Enter',
      code: 'Enter',
      focusInGameSurface: true,
      activeElementIsEditable: false,
      activeElementIsSurfaceRoot: false,
    }),
    {preventDefault: false, shouldReleaseGameFocus: false},
  );
});

test('signals game focus release when pressing Escape', () => {
  assert.deepEqual(
    evaluateGameSurfaceKeyDown({
      key: 'Escape',
      code: 'Escape',
      focusInGameSurface: true,
      activeElementIsEditable: false,
      activeElementIsSurfaceRoot: true,
    }),
    {preventDefault: false, shouldReleaseGameFocus: true},
  );
});
