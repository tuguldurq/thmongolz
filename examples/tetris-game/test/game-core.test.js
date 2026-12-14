import assert from 'node:assert/strict';
import test from 'node:test';
import { Bag, clearLines, collides, createBoard, createPiece, rotate } from '../src/game-core.js';

test('bag emits every tetromino once per bag', () => {
  const bag = new Bag(() => 0.5);
  const pieces = Array.from({ length: 14 }, () => bag.next());
  assert.deepEqual([...new Set(pieces.slice(0, 7))].sort(), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...new Set(pieces.slice(7))].sort(), [0, 1, 2, 3, 4, 5, 6]);
});

test('collision detects board edges and occupied cells', () => {
  const board = createBoard();
  const piece = createPiece(1);
  assert.equal(collides(board, piece, -1), true);
  board[0][piece.x] = 1;
  assert.equal(collides(board, piece), true);
});

test('clearing four rows shifts new empty rows to the top', () => {
  const board = createBoard();
  for (let row = 16; row < 20; row += 1) board[row].fill(1);
  const result = clearLines(board);
  assert.equal(result.cleared, 4);
  assert.deepEqual(result.board[0], Array(10).fill(0));
  assert.deepEqual(result.board[19], Array(10).fill(0));
});

test('rotation preserves shape dimensions for a four-cell line', () => {
  const rotated = rotate([[1, 1, 1, 1]]);
  assert.deepEqual(rotated, [[1], [1], [1], [1]]);
});
