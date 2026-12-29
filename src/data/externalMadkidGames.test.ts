import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES} from './games';
import {MADKID_EMBED_GAMES} from './externalMadkidGames';
import {isTournamentEligibleGame} from '../utils/tournament';

const EXPECTED_SLUGS = [
  'sudoku-com-sudoku-puzzle',
  'real-drum-electronic-drums-set',
  'snake-run-race-3d',
  'mekorama',
  'cannibals-and-missionaries',
  'river-crossing-iq-iq-test',
  'number-master-run-and-merge',
  'meowdoku-brain-puzzle-games',
  '3d-tennis',
  'arrows-puzzle-escape',
  'arrow-puzzle-tap-puzzle-games',
  'drive-for-speed-simulator',
  'buca-fun-satisfying-game',
  'catjong-purrfect-empire',
  'fishing-inc',
  'golf-orbit-oneshot-golf-games',
  'seashine',
  'kitchen-craze-restaurant-game',
  'idle-guy-life-simulator',
  'bridge-builder-adventure',
  'bridge-builder-simulator',
  'bridge-construction-simulator',
  'build-a-bridge',
  'brain-on-dot-physics',
  'machinery-physics-puzzle',
  'idle-coffee-shop-3d',
  'seaside-match',
  'mahjong-infinite',
  'mahjong-adventures',
  'stranger-cases-mystery-escape',
  'cinderella-dress-up-girl-games',
  'arabian-princess-dress-up-game',
  'dress-up-games-for-girls',
  'unicorn-dress-up-girls-games',
  '2-for-2-connect-the-numbers',
  '1010-block-puzzle-game',
  'keep-on-mining-worlds',
  'cat-slide-tiles',
  'pegidle',
  'holyday-city-tycoon',
  'merge-cake-merge-cooking',
  'keep-on-mining',
  'heroes-of-chess',
  'doctor-dash-hospital-game',
  'doctor-911-hospital-simulator',
  'tennis-bits',
  'cake-sort-3d-color-puzzle',
  'word-search-word-puzzle',
  'color-escape-unblock-jam',
  'surgeon-doctor-virtual-job-simulator',
  'cute-nail-art-designs-game-3d',
  'dollhouse-room-design-games',
  'fashion-nail-art-designs-game',
  'fashion-dress-up-game',
  'witchy-business-witchcraft-simulator',
  'cozy-organizer-stress-free-fun',
  'lost-but-found-job-simulator',
  'ship-inc-packaging-simulator',
  'cats-and-cups-barista-simulator',
  'wildlife-match-3-puzzle',
  'animal-drop-safari-match-3',
  'blob-line-colorful-puzzle-game',
  'gully-cricket-game',
  'happy-farm-day-farm-empire-idle-tycoon',
  'farm-peace-farming-game',
  'lots-of-things-2-hidden-object-game',
  'vacation-paradise-alaska-hidden-object-fun',
  'sweet-home-look-and-find-2-hidden-object-fun',
  'lots-of-things-hidden-object',
  'octomaze-logic-puzzle-game',
];

test('all 70 MadKidGames titles exist in GAMES with embed URLs, thumbnails, and credits', () => {
  assert.equal(MADKID_EMBED_GAMES.length, 70);

  for (const slug of EXPECTED_SLUGS) {
    const found = GAMES.find((g) => g.id === `ext-mk-${slug}`);
    assert.ok(found, `Missing MadKidGames entry for slug: ${slug}`);
    assert.equal(found.externalUrl, `https://www.madkidgames.com/full/${slug}`);
    assert.ok(
      found.coverImage?.startsWith('https://www.madkidgames.com/files/thumbnails/'),
      `Missing thumbnail cover for ${slug}`,
    );
    assert.equal(found.sourceLabel, 'madkidgames.com');
    assert.equal(found.collectionCredit, 'madkidgames.com');
    assert.equal(isTournamentEligibleGame(found), false);
  }
});
