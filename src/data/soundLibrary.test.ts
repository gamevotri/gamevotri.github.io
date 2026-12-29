import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES} from './games';
import {SOUND_CREDITS, SOUND_LIBRARY_ENTRIES} from './soundLibrary';
import {ASMR_SAMPLE_URLS, type SampleKey} from '../lib/asmrAudio';
import type {BgmThemeId} from '../lib/bgm';
import type {SoundEffect} from '../lib/sound';

const EXPECTED_SFX: Array<SoundEffect | 'combo-note'> = [
  'click',
  'pop',
  'combo',
  'combo-note',
  'error',
  'win',
  'tick',
  'merge',
  'eat',
  'jump',
  'land',
  'coin',
  'impact',
  'shatter',
  'levelup',
  'whoosh',
  'bonk',
  'sparkle',
];

const EXPECTED_BGM_THEMES: BgmThemeId[] = [
  'vo-tri',
  'arcade',
  'puzzle',
  'lucky',
  'versus',
  'classroom',
  'asmr',
  'studio',
];

test('Kho âm thanh Game Vô Tri is registered in GAMES with exact title', () => {
  const entry = GAMES.find((g) => g.id === 'kho-am-thanh');
  assert.ok(entry, 'Missing kho-am-thanh in GAMES');
  assert.equal(entry.title, 'Kho âm thanh Game Vô Tri');
  assert.equal(entry.category, 'asmr');
  assert.equal(entry.externalUrl, undefined);
});

test('SOUND_LIBRARY_ENTRIES covers 100% of ASMR MP3s, Web Audio SFX, and BGM themes with credits', () => {
  const asmrKeys = Object.keys(ASMR_SAMPLE_URLS) as SampleKey[];
  const mp3Entries = SOUND_LIBRARY_ENTRIES.filter(
    (entry): entry is Extract<(typeof SOUND_LIBRARY_ENTRIES)[number], {kind: 'asmr' | 'ambient'}> =>
      entry.kind === 'asmr' || entry.kind === 'ambient',
  );
  const sfxEntries = SOUND_LIBRARY_ENTRIES.filter(
    (entry): entry is Extract<(typeof SOUND_LIBRARY_ENTRIES)[number], {kind: 'sfx'}> =>
      entry.kind === 'sfx',
  );
  const bgmEntries = SOUND_LIBRARY_ENTRIES.filter(
    (entry): entry is Extract<(typeof SOUND_LIBRARY_ENTRIES)[number], {kind: 'bgm'}> =>
      entry.kind === 'bgm',
  );

  // Every ASMR/Ambient MP3 sample is represented
  assert.equal(mp3Entries.length, asmrKeys.length);
  const mappedSampleKeys = new Set(mp3Entries.map((e) => e.sampleKey));
  for (const key of asmrKeys) {
    assert.ok(mappedSampleKeys.has(key), `Missing ASMR sample in sound library: ${key}`);
  }

  // Every Web Audio SFX effect is represented
  assert.equal(sfxEntries.length, EXPECTED_SFX.length);
  const mappedSfx = new Set(sfxEntries.map((e) => e.sfxEffect));
  for (const effect of EXPECTED_SFX) {
    assert.ok(mappedSfx.has(effect), `Missing SFX preset in sound library: ${effect}`);
  }

  // Every BGM theme is represented
  assert.equal(bgmEntries.length, EXPECTED_BGM_THEMES.length);
  const mappedBgm = new Set(bgmEntries.map((e) => e.bgmTheme));
  for (const theme of EXPECTED_BGM_THEMES) {
    assert.ok(mappedBgm.has(theme), `Missing BGM theme in sound library: ${theme}`);
  }

  // Total 122 unique entries with valid credits
  assert.equal(SOUND_LIBRARY_ENTRIES.length, 122);
  const ids = new Set(SOUND_LIBRARY_ENTRIES.map((e) => e.id));
  assert.equal(ids.size, SOUND_LIBRARY_ENTRIES.length);

  for (const entry of SOUND_LIBRARY_ENTRIES) {
    assert.ok(entry.name.trim().length > 0, `Empty name on ${entry.id}`);
    assert.ok(entry.codeLabel.trim().length > 0, `Empty codeLabel on ${entry.id}`);
    assert.ok(SOUND_CREDITS[entry.creditId], `Invalid creditId on ${entry.id}: ${entry.creditId}`);
    assert.ok(SOUND_CREDITS[entry.creditId].label.trim().length > 0);
    assert.ok(SOUND_CREDITS[entry.creditId].license.trim().length > 0);
  }
});
