import assert from 'node:assert/strict';
import test from 'node:test';
import {EIGHT_GAMES_EMBED} from './external8Games';
import {Y8_EMBED_GAMES} from './externalY8Games';

test('every Y8 game has a real extracted Y8 CDN coverImage URL', () => {
  assert.equal(Y8_EMBED_GAMES.length, 99);
  for (const game of Y8_EMBED_GAMES) {
    assert.ok(game.coverImage?.startsWith('https://cdn2.y8.com/cloudimage/'), `missing coverImage on ${game.id}`);
  }
});

test('all Fireboy & Watergirl games have real extracted cover images', () => {
  assert.equal(EIGHT_GAMES_EMBED.length, 6);
  for (const game of EIGHT_GAMES_EMBED) {
    assert.ok(game.coverImage?.startsWith('https://cdn2.y8.com/cloudimage/'), `missing coverImage on ${game.id}`);
  }
});
