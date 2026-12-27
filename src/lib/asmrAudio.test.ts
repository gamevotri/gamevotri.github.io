import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ASMR_AMBIENT_KEYS,
  ASMR_ONESHOT_KEYS,
  ASMR_SAMPLE_URLS,
  clampPlaybackRate,
  frequencyToPlaybackRate,
  playBoxShake,
  playBoxTear,
  playBubblePop,
  playButterSlice,
  playCatHiss,
  playCatPurr,
  playCeramicTap,
  playChalkCut,
  playCoinFlip,
  playCorkTap,
  playCricketChirp,
  playCrush,
  playCrystalBell,
  playCrystalTap,
  playDiceRoll,
  playDuckQuack,
  playFoamCut,
  playFruitSlice,
  playGlassShatter,
  playGlassSqueak,
  playGlassTap,
  playGrassCut,
  playGravelCrunch,
  playKeySwitch,
  playLiquidPour,
  playOceanWave,
  playPaperCrinkle,
  playPaperFlick,
  playPaperFold,
  playPaperRoll,
  playPaperTear,
  playPencilStroke,
  playPianoNote,
  playPopIt,
  playReveal,
  playRubberBoing,
  playRubberChicken,
  playSandRake,
  playSandSlice,
  playSingingBowl,
  playSoapScrub,
  playSoapSlice,
  playSpinnerWhir,
  playSquish,
  playStoneTap,
  playSwitchClick,
  playTapePeel,
  playVelvetBrush,
  playWaterDrop,
  playWaterSpray,
  playWindChime,
  playWoodblock,
  playZipper,
  pourFillToRate,
} from './asmrAudio';

const AUDIO_DIR = path.resolve(process.cwd(), 'public/audio/asmr');

test('every declared ASMR sample file exists on disk and is non-empty MP3', () => {
  const entries = Object.entries(ASMR_SAMPLE_URLS);
  assert.ok(entries.length >= 90);
  for (const [key, filename] of entries) {
    assert.ok(filename.endsWith('.mp3'), `${key} must be an .mp3 file`);
    const fullPath = path.join(AUDIO_DIR, filename);
    assert.equal(fs.existsSync(fullPath), true, `Missing ASMR audio file for ${key}: ${filename}`);
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size > 500, `Audio file too small (${stat.size} bytes): ${filename}`);
  }
});

test('oneshot and ambient key partitions cover every sample key without duplicates', () => {
  const allKeys = Object.keys(ASMR_SAMPLE_URLS);
  const combined = [...ASMR_ONESHOT_KEYS, ...ASMR_AMBIENT_KEYS];
  assert.equal(new Set(combined).size, combined.length);
  assert.equal(combined.length, allKeys.length);
  for (const k of allKeys) {
    assert.ok(
      ASMR_ONESHOT_KEYS.includes(k as keyof typeof ASMR_SAMPLE_URLS) ||
        ASMR_AMBIENT_KEYS.includes(k as keyof typeof ASMR_SAMPLE_URLS),
      `Unclassified key: ${k}`,
    );
  }
});

test('playback rate helpers stay safely clamped for Web Audio', () => {
  assert.equal(clampPlaybackRate(0.1), 0.35);
  assert.equal(clampPlaybackRate(5.0), 2.4);
  assert.equal(clampPlaybackRate(Number.NaN), 1);

  assert.equal(frequencyToPlaybackRate(523.25, 261.625), 2);
  assert.equal(frequencyToPlaybackRate(261.63, 261.63), 1);
  assert.equal(frequencyToPlaybackRate(-10, 261.63), 1);

  assert.ok(pourFillToRate(0) < pourFillToRate(0.5));
  assert.ok(pourFillToRate(0.5) < pourFillToRate(1));
  assert.equal(pourFillToRate(-1), pourFillToRate(0));
  assert.equal(pourFillToRate(4), pourFillToRate(1));
});

test('all play* helpers safely no-op in Node or when muted', () => {
  const calls = [
    () => playBubblePop(false, true),
    () => playKeySwitch(false, 'thock', false),
    () => playSoapSlice(false),
    () => playWoodblock(false, 1.1),
    () => playSingingBowl(false, 432),
    () => playStoneTap(false, 1),
    () => playWaterDrop(false),
    () => playWindChime(false),
    () => playPopIt(false, true),
    () => playSquish(false, 'slime'),
    () => playCeramicTap(false),
    () => playGlassTap(false, 1.2),
    () => playCorkTap(false),
    () => playVelvetBrush(false),
    () => playSandRake(false),
    () => playCrush(false),
    () => playTapePeel(false),
    () => playPencilStroke(false),
    () => playZipper(false),
    () => playPaperTear(false),
    () => playPaperCrinkle(false),
    () => playPaperFold(false),
    () => playPaperRoll(false),
    () => playPaperFlick(false, true),
    () => playFruitSlice(false),
    () => playSandSlice(false),
    () => playChalkCut(false),
    () => playFoamCut(false),
    () => playGravelCrunch(false),
    () => playLiquidPour(false, 0.7),
    () => playWaterSpray(false),
    () => playSoapScrub(false),
    () => playGlassSqueak(false),
    () => playGlassShatter(false),
    () => playCrystalTap(false, 528),
    () => playCrystalBell(false, 659),
    () => playPianoNote(false, 440),
    () => playCricketChirp(false),
    () => playOceanWave(false),
    () => playGrassCut(false),
    () => playCatPurr(false),
    () => playCatHiss(false),
    () => playDuckQuack(false),
    () => playRubberChicken(false),
    () => playSpinnerWhir(false),
    () => playSwitchClick(false),
    () => playCoinFlip(false),
    () => playDiceRoll(false),
    () => playRubberBoing(false),
    () => playButterSlice(false, true),
    () => playBoxTear(false),
    () => playBoxShake(false),
    () => playReveal(true, 'secret'),
  ];
  for (const fn of calls) {
    assert.doesNotThrow(fn);
  }
});
