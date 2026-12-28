import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBgmPatternForGame,
  getSemitoneShiftForGame,
  midiToFrequency,
  selectBgmThemeForGame,
} from './bgm';

test('selectBgmThemeForGame assigns appropriate moods per game category and tool games', () => {
  assert.equal(selectBgmThemeForGame({id: 'tool-convert-file', category: 'vo-tri'}), 'studio');
  assert.equal(selectBgmThemeForGame({id: 'tool-pick-color', category: 'vo-tri'}), 'studio');
  assert.equal(selectBgmThemeForGame({id: 'tool-remove-bg', category: 'vo-tri'}), 'studio');

  assert.equal(selectBgmThemeForGame({id: 'bam-nut-vo-tri', category: 'vo-tri'}), 'vo-tri');
  assert.equal(selectBgmThemeForGame({id: 'ran-san-moi', category: 'phan-xa'}), 'arcade');
  assert.equal(selectBgmThemeForGame({id: 'tro-choi-2048', category: 'xep-hinh'}), 'puzzle');
  assert.equal(selectBgmThemeForGame({id: 'vong-quay', category: 'may-rui'}), 'lucky');
  assert.equal(selectBgmThemeForGame({id: 'co-caro', category: 'hai-nguoi'}), 'versus');
  assert.equal(selectBgmThemeForGame({id: 'cls-duck-race', category: 'lop-hoc'}), 'classroom');
  assert.equal(selectBgmThemeForGame({id: 'pop-it', category: 'asmr'}), 'asmr');
});

test('ASMR games keep soft ambient masterGain and zero semitone shift', () => {
  const asmr = getBgmPatternForGame({id: 'mua-cua-so-asmr', category: 'asmr'});
  const arcade = getBgmPatternForGame({id: 'ran-san-moi', category: 'phan-xa'});
  assert.equal(asmr.theme, 'asmr');
  assert.equal(asmr.semitoneShift, 0);
  assert.ok(asmr.pattern.masterGain < arcade.pattern.masterGain);
  assert.ok(asmr.pattern.bpm < arcade.pattern.bpm);
});

test('semitone shift is deterministic per game id', () => {
  assert.equal(getSemitoneShiftForGame('bam-nut-vo-tri'), getSemitoneShiftForGame('bam-nut-vo-tri'));
  assert.ok(Math.abs(midiToFrequency(69) - 440) < 0.001);
  assert.ok(Math.abs(midiToFrequency(81) - 880) < 0.001);
});

test('every theme pattern defines equal-length lead and bass arrays', () => {
  const samples = [
    {id: 'bam-nut-vo-tri', category: 'vo-tri'},
    {id: 'ran-san-moi', category: 'phan-xa'},
    {id: 'tro-choi-2048', category: 'xep-hinh'},
    {id: 'vong-quay', category: 'may-rui'},
    {id: 'co-caro', category: 'hai-nguoi'},
    {id: 'cls-duck-race', category: 'lop-hoc'},
    {id: 'pop-it', category: 'asmr'},
    {id: 'tool-convert-file', category: 'vo-tri'},
  ] as const;

  for (const sample of samples) {
    const {pattern} = getBgmPatternForGame(sample);
    assert.equal(pattern.leadNotes.length, pattern.bassNotes.length);
    if (pattern.chords) {
      assert.equal(pattern.chords.length, pattern.leadNotes.length);
    }
    assert.ok(pattern.bpm >= 60 && pattern.bpm <= 140);
    assert.ok(pattern.masterGain > 0 && pattern.masterGain <= 0.2);
  }
});
