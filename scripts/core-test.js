'use strict';

const assert = require('node:assert/strict');
const Core = require('../shared/core.js');

const slightOverlapTiles = [
  { id: 0, layer: 0, x: 0, y: 0, removed: false },
  { id: 1, layer: 1, x: 0.999, y: 0, removed: false },
  { id: 2, layer: 1, x: 1, y: 0, removed: false }
];
const slightOverlapBlockers = Core.buildBlockers(slightOverlapTiles);
assert.deepEqual(slightOverlapBlockers[1], [0], 'any positive card overlap blocks the lower card');
assert.deepEqual(slightOverlapBlockers[2], [], 'cards that only touch edges do not block each other');
assert.equal(Core.isFree(slightOverlapTiles[1], slightOverlapTiles, slightOverlapBlockers), false,
  'a barely covered card cannot be selected');
assert.equal(Core.isSlotFailed(Core.SLOT_CAP - 1), false, 'six occupied slots are still playable');
assert.equal(Core.isSlotFailed(Core.SLOT_CAP), true, 'the game fails as soon as all seven slots remain occupied');

const cfg = Core.levelConfig(2);
assert.deepEqual(cfg, {
  types: 15, perType: 6, layers: 5, cols: 7, rows: 8, total: 90, tension: 0.25
}, 'level 2 keeps the intended hard-mode configuration');
const board = Core.makeLevel({ ...cfg, seed: 73129 });

assert.ok(board, 'level generation succeeds');
assert.equal(board.total, cfg.total, 'reserve piles do not change level size');
assert.equal(board.piles.length, 2, 'level has two hidden reserve piles');
assert.ok(board.piles.every(pile => pile.length > 1), 'each reserve pile reveals cards one at a time');

const pileIds = new Set(board.piles.flat());
assert.equal(pileIds.size, board.piles.reduce((n, pile) => n + pile.length, 0), 'each tile belongs to at most one pile');
for (const pile of board.piles) {
  assert.equal(Core.isFree(board.tiles[pile[0]], board.tiles, board.blockers), true, 'top reserve card is playable');
  for (let i = 1; i < pile.length; i++) {
    assert.deepEqual(board.blockers[pile[i]], [pile[i - 1]], 'each reserve card is blocked by the card above it');
    assert.equal(Core.isFree(board.tiles[pile[i]], board.tiles, board.blockers), false, 'covered reserve card is hidden from play');
  }
}

const counts = new Map();
for (const tile of board.tiles) counts.set(tile.type, (counts.get(tile.type) || 0) + 1);
assert.ok([...counts.values()].every(count => count % 3 === 0), 'all tile types remain triple-matched');

const removed = new Set();
const solutionSlot = new Array(cfg.types).fill(0);
let solutionSlotUsed = 0;
for (const id of board.seq) {
  const tile = board.tiles[id];
  assert.equal(Core.isFree(tile, board.tiles.map(t => ({ ...t, removed: removed.has(t.id) })), board.blockers), true,
    'the generated clear path never selects a covered tile');
  removed.add(id);
  solutionSlot[tile.type]++;
  solutionSlotUsed++;
  if (solutionSlot[tile.type] === 3) {
    solutionSlot[tile.type] = 0;
    solutionSlotUsed -= 3;
  }
  assert.equal(Core.isSlotFailed(solutionSlotUsed), false, 'the generated solution never fills all seven slots');
}
assert.equal(removed.size, board.total, 'generated clear path includes every field and reserve card');

for (let seed = 1; seed <= 64; seed++) {
  assert.ok(Core.makeLevel({ ...cfg, seed: seed * 104729 }), 'hard level generation is stable across seeds');
}

console.log('Core gameplay tests passed');
