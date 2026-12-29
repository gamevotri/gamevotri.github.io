import type {GameCategory} from '../types';
import {getSharedAudio} from './sound';

export type BgmThemeId =
  | 'vo-tri'
  | 'arcade'
  | 'puzzle'
  | 'lucky'
  | 'versus'
  | 'classroom'
  | 'asmr'
  | 'studio';

export interface BgmGameDescriptor {
  id: string;
  category: GameCategory;
  externalUrl?: string;
}

export interface BgmPattern {
  bpm: number;
  stepsPerBeat: number;
  masterGain: number;
  filterHz: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  leadDecayRatio: number;
  bassDecayRatio: number;
  leadNotes: ReadonlyArray<number | null>;
  bassNotes: ReadonlyArray<number | null>;
  chords?: ReadonlyArray<ReadonlyArray<number> | null>;
  softPulseSteps?: ReadonlyArray<number>;
}

const THEME_PATTERNS: Record<BgmThemeId, BgmPattern> = {
  'vo-tri': {
    // Playful, quirky major pentatonic bounce (C major)
    bpm: 112,
    stepsPerBeat: 2,
    masterGain: 0.15,
    filterHz: 2100,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadDecayRatio: 0.72,
    bassDecayRatio: 0.85,
    leadNotes: [
      72, 76, 79, 76, 84, null, 79, 76,
      74, 79, 81, 79, 76, null, 72, null,
      72, 76, 79, 84, 83, 81, 79, 76,
      74, 72, 74, 76, 72, null, null, null,
    ],
    bassNotes: [
      48, null, 55, null, 48, null, 55, null,
      50, null, 55, null, 43, null, 55, null,
      45, null, 52, null, 41, null, 48, null,
      43, null, 55, null, 48, null, 55, null,
    ],
    softPulseSteps: [0, 4, 8, 12, 16, 20, 24, 28],
  },
  arcade: {
    // Energetic upward reflex pulse (A minor / Dorian)
    bpm: 126,
    stepsPerBeat: 2,
    masterGain: 0.14,
    filterHz: 2400,
    leadWave: 'triangle',
    bassWave: 'triangle',
    leadDecayRatio: 0.65,
    bassDecayRatio: 0.75,
    leadNotes: [
      69, 72, 76, 72, 79, 76, 72, 76,
      67, 71, 74, 71, 76, 74, 71, null,
      65, 69, 72, 76, 77, 76, 72, 69,
      67, 71, 74, 76, 79, null, 76, null,
    ],
    bassNotes: [
      45, 45, 57, 45, 45, 45, 57, 45,
      43, 43, 55, 43, 43, 43, 55, 43,
      41, 41, 53, 41, 41, 41, 53, 41,
      43, 43, 55, 43, 43, 55, 43, null,
    ],
    softPulseSteps: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
  },
  puzzle: {
    // Warm Rhodes-style chill progression (Fmaj7 - Em7 - Dm7 - Cmaj7)
    bpm: 88,
    stepsPerBeat: 2,
    masterGain: 0.14,
    filterHz: 1550,
    leadWave: 'sine',
    bassWave: 'sine',
    leadDecayRatio: 1.15,
    bassDecayRatio: 1.25,
    leadNotes: [
      72, null, 76, 77, null, 76, 72, null,
      71, null, 74, 76, null, 74, 71, null,
      69, null, 72, 74, null, 72, 69, null,
      67, null, 72, 76, null, 74, 72, null,
    ],
    bassNotes: [
      41, null, null, null, 48, null, null, null,
      40, null, null, null, 47, null, null, null,
      38, null, null, null, 45, null, null, null,
      48, null, null, null, 43, null, null, null,
    ],
    chords: [
      [53, 57, 60, 64], null, null, null, null, null, null, null,
      [52, 55, 59, 62], null, null, null, null, null, null, null,
      [50, 53, 57, 60], null, null, null, null, null, null, null,
      [48, 52, 55, 59], null, null, null, null, null, null, null,
    ],
  },
  lucky: {
    // Whimsical carnival / wheel-show groove (G major)
    bpm: 114,
    stepsPerBeat: 2,
    masterGain: 0.14,
    filterHz: 2200,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadDecayRatio: 0.78,
    bassDecayRatio: 0.9,
    leadNotes: [
      71, 74, 79, null, 78, 79, 83, null,
      81, 79, 76, 74, 76, null, 74, null,
      71, 74, 79, 83, 86, null, 83, 81,
      79, 76, 74, 76, 79, null, null, null,
    ],
    bassNotes: [
      43, null, 50, null, 43, null, 50, null,
      48, null, 55, null, 50, null, 57, null,
      43, null, 50, null, 47, null, 54, null,
      48, null, 50, null, 43, null, 50, null,
    ],
    softPulseSteps: [0, 4, 8, 12, 16, 20, 24, 28],
  },
  versus: {
    // Crisp competitive 2P / 4P drive (D minor)
    bpm: 128,
    stepsPerBeat: 2,
    masterGain: 0.14,
    filterHz: 2300,
    leadWave: 'triangle',
    bassWave: 'triangle',
    leadDecayRatio: 0.62,
    bassDecayRatio: 0.7,
    leadNotes: [
      74, null, 77, 74, 81, null, 79, 77,
      76, 74, 72, 74, 77, null, 76, null,
      74, null, 77, 81, 86, null, 84, 81,
      79, 77, 76, 74, 74, null, null, null,
    ],
    bassNotes: [
      38, 50, 38, 50, 38, 50, 38, 50,
      36, 48, 36, 48, 36, 48, 36, 48,
      34, 46, 34, 46, 34, 46, 34, 46,
      33, 45, 36, 48, 38, 50, 38, null,
    ],
    softPulseSteps: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
  },
  classroom: {
    // Bright cheerful classroom marimba (C major)
    bpm: 102,
    stepsPerBeat: 2,
    masterGain: 0.13,
    filterHz: 1950,
    leadWave: 'sine',
    bassWave: 'sine',
    leadDecayRatio: 0.85,
    bassDecayRatio: 0.95,
    leadNotes: [
      72, null, 76, 79, 76, null, 72, null,
      74, null, 77, 81, 79, null, 74, null,
      76, null, 79, 84, 81, null, 79, null,
      77, 76, 74, 72, 72, null, null, null,
    ],
    bassNotes: [
      48, null, 55, null, 48, null, 55, null,
      41, null, 48, null, 43, null, 50, null,
      45, null, 52, null, 41, null, 48, null,
      43, null, 55, null, 48, null, null, null,
    ],
  },
  asmr: {
    // Ultra-soft slow ambient harmonic pad — complements real ASMR tactile SFX without drowning them out
    bpm: 64,
    stepsPerBeat: 1,
    masterGain: 0.07,
    filterHz: 920,
    leadWave: 'sine',
    bassWave: 'sine',
    leadDecayRatio: 2.2,
    bassDecayRatio: 2.8,
    leadNotes: [
      72, null, null, 76, null, null, 79, null,
      null, 76, null, null, 74, null, null, null,
    ],
    bassNotes: [
      48, null, null, null, 45, null, null, null,
      41, null, null, null, 43, null, null, null,
    ],
    chords: [
      [60, 64, 67], null, null, null,
      [57, 60, 64], null, null, null,
      [53, 57, 60], null, null, null,
      [55, 59, 62], null, null, null,
    ],
  },
  studio: {
    // Subtle lo-fi utility studio chill beat for the 3 Tools Vô Tri games
    bpm: 84,
    stepsPerBeat: 2,
    masterGain: 0.11,
    filterHz: 1400,
    leadWave: 'sine',
    bassWave: 'sine',
    leadDecayRatio: 1.05,
    bassDecayRatio: 1.15,
    leadNotes: [
      71, null, 74, null, 76, null, 74, null,
      69, null, 72, null, 74, null, null, null,
      67, null, 71, null, 74, null, 72, null,
      69, null, 67, null, 67, null, null, null,
    ],
    bassNotes: [
      40, null, null, 47, 40, null, null, null,
      45, null, null, 52, 45, null, null, null,
      43, null, null, 50, 43, null, null, null,
      45, null, null, 43, 40, null, null, null,
    ],
    chords: [
      [52, 55, 59, 62], null, null, null, null, null, null, null,
      [57, 60, 64, 67], null, null, null, null, null, null, null,
      [55, 59, 62, 66], null, null, null, null, null, null, null,
      [57, 60, 64, 67], null, null, null, null, null, null, null,
    ],
  },
};

const SEMITONE_OFFSETS = [-2, 0, 2, 3, 5] as const;

export function selectBgmThemeForGame(game: Pick<BgmGameDescriptor, 'id' | 'category'>): BgmThemeId {
  if (game.id.startsWith('tool-')) return 'studio';
  switch (game.category) {
    case 'asmr':
      return 'asmr';
    case 'lop-hoc':
      return 'classroom';
    case 'hai-nguoi':
      return 'versus';
    case 'phan-xa':
      return 'arcade';
    case 'xep-hinh':
      return 'puzzle';
    case 'may-rui':
      return 'lucky';
    case 'vo-tri':
    default:
      return 'vo-tri';
  }
}

export function getSemitoneShiftForGame(gameId: string): number {
  let hash = 0;
  for (let i = 0; i < gameId.length; i++) {
    hash = (hash * 31 + gameId.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % SEMITONE_OFFSETS.length;
  return SEMITONE_OFFSETS[idx];
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function getBgmPatternForGame(game: Pick<BgmGameDescriptor, 'id' | 'category'>): {
  theme: BgmThemeId;
  pattern: BgmPattern;
  semitoneShift: number;
} {
  const theme = selectBgmThemeForGame(game);
  return {
    theme,
    pattern: THEME_PATTERNS[theme],
    semitoneShift: theme === 'asmr' ? 0 : getSemitoneShiftForGame(game.id),
  };
}

// ---------------------------------------------------------------------------
// Live Web Audio Lookahead Scheduler
// ---------------------------------------------------------------------------

interface ActiveBgmRuntime {
  gameId: string;
  theme: BgmThemeId;
  pattern: BgmPattern;
  semitoneShift: number;
  bgmGain: GainNode;
  filter: BiquadFilterNode;
  stepIndex: number;
  nextNoteTime: number;
  timerId: number | null;
  shouldPlay: boolean;
}

let runtime: ActiveBgmRuntime | null = null;
let unlockAttached = false;
let visibilityAttached = false;
let lastOptions: {
  game: BgmGameDescriptor | null;
  muted: boolean;
  bgmMuted: boolean;
} = {
  game: null,
  muted: false,
  bgmMuted: false,
};

const LOOKAHEAD_SEC = 0.16;
const TICK_MS = 45;

function stepDurationSeconds(pattern: BgmPattern): number {
  return 60 / pattern.bpm / pattern.stepsPerBeat;
}

function scheduleStep(rt: ActiveBgmRuntime, ctx: AudioContext, stepTime: number): void {
  const {pattern, semitoneShift, filter} = rt;
  const totalSteps = pattern.leadNotes.length;
  const idx = rt.stepIndex % totalSteps;
  const stepSec = stepDurationSeconds(pattern);

  const scheduleVoice = (
    midi: number,
    wave: OscillatorType,
    peakGain: number,
    durationSec: number,
    attackSec = 0.016,
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(midiToFrequency(midi + semitoneShift), stepTime);

    gain.gain.setValueAtTime(0.0001, stepTime);
    gain.gain.linearRampToValueAtTime(peakGain, stepTime + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, stepTime + Math.max(attackSec + 0.04, durationSec));

    osc.connect(gain);
    gain.connect(filter);
    osc.start(stepTime);
    osc.stop(stepTime + Math.max(attackSec + 0.06, durationSec + 0.04));
  };

  const leadMidi = pattern.leadNotes[idx];
  if (typeof leadMidi === 'number') {
    const isAmbient = rt.theme === 'asmr';
    scheduleVoice(
      leadMidi,
      pattern.leadWave,
      isAmbient ? 0.22 : 0.24,
      stepSec * pattern.leadDecayRatio,
      isAmbient ? 0.18 : 0.015,
    );
  }

  const bassMidi = pattern.bassNotes[idx];
  if (typeof bassMidi === 'number') {
    const isAmbient = rt.theme === 'asmr';
    scheduleVoice(
      bassMidi,
      pattern.bassWave,
      isAmbient ? 0.24 : 0.28,
      stepSec * pattern.bassDecayRatio,
      isAmbient ? 0.25 : 0.02,
    );
  }

  const chord = pattern.chords?.[idx];
  if (chord && chord.length > 0) {
    const isAmbient = rt.theme === 'asmr';
    for (const note of chord) {
      scheduleVoice(
        note,
        'sine',
        isAmbient ? 0.12 : 0.11,
        stepSec * (isAmbient ? 3.2 : 5.5),
        isAmbient ? 0.45 : 0.08,
      );
    }
  }

  if (pattern.softPulseSteps && pattern.softPulseSteps.includes(idx)) {
    // Gentle tonal brush tick instead of harsh noise burst
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const isDownbeat = idx % 4 === 0;
    osc.frequency.setValueAtTime(isDownbeat ? 115 : 220, stepTime);
    osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 52 : 120, stepTime + 0.055);
    g.gain.setValueAtTime(0.0001, stepTime);
    g.gain.linearRampToValueAtTime(isDownbeat ? 0.16 : 0.07, stepTime + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, stepTime + 0.065);
    osc.connect(g);
    g.connect(filter);
    osc.start(stepTime);
    osc.stop(stepTime + 0.08);
  }
}

function runSchedulerTick(): void {
  if (!runtime || !runtime.shouldPlay) return;
  if (typeof document !== 'undefined' && document.hidden) return;

  const shared = getSharedAudio();
  if (!shared) return;
  const {ctx} = shared;

  if (ctx.state !== 'running') {
    runtime.nextNoteTime = ctx.currentTime + 0.04;
    return;
  }

  // Catch up cleanly if browser throttled background timer
  if (runtime.nextNoteTime < ctx.currentTime - 0.15) {
    runtime.nextNoteTime = ctx.currentTime + 0.03;
  }

  const stepSec = stepDurationSeconds(runtime.pattern);
  while (runtime.nextNoteTime < ctx.currentTime + LOOKAHEAD_SEC) {
    scheduleStep(runtime, ctx, runtime.nextNoteTime);
    runtime.nextNoteTime += stepSec;
    runtime.stepIndex = (runtime.stepIndex + 1) % runtime.pattern.leadNotes.length;
  }
}

function detachUnlockListeners(): void {
  if (!unlockAttached || typeof window === 'undefined') return;
  unlockAttached = false;
  window.removeEventListener('pointerdown', handleUserUnlock, true);
  window.removeEventListener('keydown', handleUserUnlock, true);
  window.removeEventListener('touchstart', handleUserUnlock, true);
}

function hasUserActivation(): boolean {
  if (typeof navigator === 'undefined') return true;
  const nav = navigator as Navigator & {userActivation?: {hasBeenActive?: boolean}};
  if (!nav.userActivation) return true;
  return Boolean(nav.userActivation.hasBeenActive);
}

function handleUserUnlock(): void {
  detachUnlockListeners();
  if (
    !lastOptions.game ||
    lastOptions.game.externalUrl ||
    lastOptions.game.id === 'kho-am-thanh' ||
    lastOptions.muted ||
    lastOptions.bgmMuted
  ) {
    return;
  }
  const shared = getSharedAudio();
  if (!shared) return;
  if (!runtime || runtime.gameId !== lastOptions.game.id) {
    syncGameBgm(lastOptions);
    return;
  }
  if (shared.ctx.state === 'suspended') {
    shared.ctx
      .resume()
      .then(() => {
        if (runtime && runtime.shouldPlay) {
          runtime.nextNoteTime = shared.ctx.currentTime + 0.03;
          runSchedulerTick();
        }
      })
      .catch(() => {});
  } else if (runtime.shouldPlay) {
    runtime.nextNoteTime = shared.ctx.currentTime + 0.03;
    runSchedulerTick();
  }
}

function ensureUnlockListeners(): void {
  if (unlockAttached || typeof window === 'undefined') return;
  unlockAttached = true;
  window.addEventListener('pointerdown', handleUserUnlock, {capture: true, passive: true});
  window.addEventListener('keydown', handleUserUnlock, {capture: true, passive: true});
  window.addEventListener('touchstart', handleUserUnlock, {capture: true, passive: true});
}

function handleVisibilityChange(): void {
  if (!runtime) return;
  const shared = getSharedAudio();
  if (!shared) return;
  const {ctx} = shared;
  const now = ctx.currentTime;
  if (document.hidden) {
    runtime.bgmGain.gain.cancelScheduledValues(now);
    runtime.bgmGain.gain.setTargetAtTime(0.0001, now, 0.05);
  } else if (runtime.shouldPlay && lastOptions.game && !lastOptions.muted && !lastOptions.bgmMuted) {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    runtime.nextNoteTime = now + 0.05;
    runtime.bgmGain.gain.cancelScheduledValues(now);
    runtime.bgmGain.gain.setTargetAtTime(runtime.pattern.masterGain, now, 0.12);
    runSchedulerTick();
  }
}

function ensureVisibilityListener(): void {
  if (visibilityAttached || typeof document === 'undefined') return;
  visibilityAttached = true;
  document.addEventListener('visibilitychange', handleVisibilityChange);
}

export function stopGameBgm(): void {
  detachUnlockListeners();
  if (!runtime) return;
  const current = runtime;
  runtime = null;
  current.shouldPlay = false;
  if (current.timerId !== null && typeof window !== 'undefined') {
    window.clearInterval(current.timerId);
    current.timerId = null;
  }
  const shared = getSharedAudio();
  if (shared) {
    const now = shared.ctx.currentTime;
    try {
      current.bgmGain.gain.cancelScheduledValues(now);
      current.bgmGain.gain.setTargetAtTime(0.0001, now, 0.04);
    } catch {
      // Ignore audio teardown errors
    }
  }
  window.setTimeout(() => {
    try {
      current.filter.disconnect();
      current.bgmGain.disconnect();
    } catch {
      // Ignore already disconnected nodes
    }
  }, 220);
}

export function syncGameBgm(options: {
  game: BgmGameDescriptor | null;
  muted: boolean;
  bgmMuted: boolean;
}): void {
  lastOptions = options;
  const {game, muted, bgmMuted} = options;

  if (!game || game.externalUrl || game.id === 'kho-am-thanh' || muted || bgmMuted) {
    stopGameBgm();
    return;
  }

  if (typeof window === 'undefined') return;

  if (!hasUserActivation()) {
    stopGameBgm();
    ensureUnlockListeners();
    return;
  }

  const shared = getSharedAudio();
  if (!shared) return;
  const {ctx, compressor} = shared;

  const {theme, pattern, semitoneShift} = getBgmPatternForGame(game);

  if (runtime && runtime.gameId === game.id && runtime.theme === theme) {
    runtime.shouldPlay = true;
    const now = ctx.currentTime;
    runtime.bgmGain.gain.cancelScheduledValues(now);
    runtime.bgmGain.gain.setTargetAtTime(pattern.masterGain, now, 0.1);
    if (ctx.state === 'suspended') {
      ensureUnlockListeners();
    }
    return;
  }

  stopGameBgm();

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = pattern.filterHz;
  filter.Q.value = 0.85;

  const bgmGain = ctx.createGain();
  const now = ctx.currentTime;
  bgmGain.gain.setValueAtTime(0.0001, now);
  bgmGain.gain.linearRampToValueAtTime(pattern.masterGain, now + 0.24);

  filter.connect(bgmGain);
  bgmGain.connect(compressor);

  const nextRuntime: ActiveBgmRuntime = {
    gameId: game.id,
    theme,
    pattern,
    semitoneShift,
    bgmGain,
    filter,
    stepIndex: 0,
    nextNoteTime: now + 0.06,
    timerId: null,
    shouldPlay: true,
  };

  nextRuntime.timerId = window.setInterval(runSchedulerTick, TICK_MS);
  runtime = nextRuntime;

  ensureVisibilityListener();
  if (ctx.state === 'suspended') {
    ensureUnlockListeners();
  } else {
    runSchedulerTick();
  }
}

export function getBgmStateSnapshot(): {
  activeGameId: string | null;
  theme: BgmThemeId | null;
  playing: boolean;
} {
  if (!runtime || !runtime.shouldPlay) {
    return {activeGameId: null, theme: null, playing: false};
  }
  return {
    activeGameId: runtime.gameId,
    theme: runtime.theme,
    playing: true,
  };
}

/** Audition any BGM theme directly inside Kho âm thanh Game Vô Tri. */
export function previewBgmTheme(theme: BgmThemeId, muted: boolean): boolean {
  if (muted || typeof window === 'undefined') {
    stopGameBgm();
    return false;
  }
  if (runtime && runtime.gameId === `preview-${theme}` && runtime.shouldPlay) {
    stopGameBgm();
    return false;
  }
  const shared = getSharedAudio();
  if (!shared) return false;
  const {ctx, compressor} = shared;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const pattern = THEME_PATTERNS[theme];
  stopGameBgm();

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = pattern.filterHz;
  filter.Q.value = 0.85;

  const bgmGain = ctx.createGain();
  const now = ctx.currentTime;
  bgmGain.gain.setValueAtTime(0.0001, now);
  bgmGain.gain.linearRampToValueAtTime(pattern.masterGain, now + 0.16);

  filter.connect(bgmGain);
  bgmGain.connect(compressor);

  const nextRuntime: ActiveBgmRuntime = {
    gameId: `preview-${theme}`,
    theme,
    pattern,
    semitoneShift: 0,
    bgmGain,
    filter,
    stepIndex: 0,
    nextNoteTime: now + 0.04,
    timerId: null,
    shouldPlay: true,
  };
  nextRuntime.timerId = window.setInterval(runSchedulerTick, TICK_MS);
  runtime = nextRuntime;
  ensureVisibilityListener();
  runSchedulerTick();
  return true;
}

