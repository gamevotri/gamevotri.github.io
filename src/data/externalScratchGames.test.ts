import assert from 'node:assert/strict';
import test from 'node:test';
import {GAMES} from './games';
import {SCRATCH_EMBED_GAMES, SCRATCH_LOGIN_JOIN_URL} from './externalScratchGames';

test('all 59 Scratch games are registered in GAMES with /embed URLs and unique IDs', () => {
  assert.equal(SCRATCH_EMBED_GAMES.length, 59);
  assert.equal(SCRATCH_LOGIN_JOIN_URL, 'https://scratch.mit.edu/join');
  assert.ok(
    GAMES.some(
      (g) =>
        g.id === 'scratch-cube-v0-19' &&
        g.title === 'Cube v0.19' &&
        g.externalUrl === 'https://scratch.mit.edu/projects/948573479/embed',
    ),
  );
  assert.ok(
    GAMES.some(
      (g) =>
        g.id === 'scratch-clockz-puzzle-game' &&
        g.title === 'Clockz - Puzzle Game' &&
        g.externalUrl === 'https://scratch.mit.edu/projects/1445402401/embed',
    ),
  );

  const ids = new Set<string>();
  for (const game of SCRATCH_EMBED_GAMES) {
    assert.ok(!ids.has(game.id), `Duplicate ID ${game.id}`);
    ids.add(game.id);
    assert.ok(
      game.externalUrl?.startsWith('https://scratch.mit.edu/projects/') &&
        game.externalUrl.endsWith('/embed'),
      `Invalid Scratch embed URL for ${game.id}: ${game.externalUrl}`,
    );
    assert.equal(game.sourceLabel, 'scratch.mit.edu');
    const inCatalog = GAMES.find((g) => g.id === game.id);
    assert.ok(inCatalog, `${game.id} missing from GAMES`);
  }
});

test('Minecraft, Roblox, Among Us, and Animal Crossing Scratch games include unofficial game labels', () => {
  const byId = new Map(GAMES.map((g) => [g.id, g]));

  const minecraftIds = [
    'scratch-paper-minecraft',
    'scratch-minecraft-2d-end-city-update',
    'scratch-minecraft-platformer',
    'scratch-minecraft-only-up',
    'scratch-minecraft-clicker',
    'scratch-minecraft-platformer-3',
    'scratch-minecraft-run',
    'scratch-minecraft-ish-mmo',
    'scratch-minecraft-a-platformer-4',
  ];
  for (const id of minecraftIds) {
    assert.equal(byId.get(id)?.unofficialNotice, 'Based on Minecraft, not an official game');
  }

  const amongIds = [
    'scratch-among-platformer-1',
    'scratch-among-platformer-2',
    'scratch-among-platformer-3',
    'scratch-among-platformer-4',
  ];
  for (const id of amongIds) {
    assert.equal(byId.get(id)?.unofficialNotice, 'Based on Among Us, not an official game');
  }

  const robloxIds = [
    'scratch-roblox-3d-obby',
    'scratch-roblox-3d-obby-2',
    'scratch-roblox-multiplayer-obby',
    'scratch-roblox-obby-asmr',
    'scratch-doors-scratch',
    'scratch-roblox-online-scratch',
  ];
  for (const id of robloxIds) {
    assert.equal(byId.get(id)?.unofficialNotice, 'Based on Roblox, not an official game');
  }

  const animalCrossingIds = [
    'scratch-animal-crossing-scratch',
    'scratch-animal-crossing-villager-maker',
  ];
  for (const id of animalCrossingIds) {
    assert.equal(byId.get(id)?.unofficialNotice, 'Based on Animal Crossing, not an official game');
  }
});
