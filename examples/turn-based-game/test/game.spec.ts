import { describe, expect, it } from 'vitest';
import { RaceGame } from '../src/game.js';

describe('reference turn-based game', () => {
  it('enforces server-authoritative turn and movement limits', () => {
    const game = new RaceGame(['one', 'two']);
    expect(() => game.move('two', 1)).toThrow('not this player');
    expect(() => game.move('one', 4)).toThrow('from 1 to 3');
    game.move('one', 3);
    expect(game.snapshot()).toMatchObject({
      turn: 2,
      activePlayerIndex: 1,
      positions: { one: 3, two: 0 },
      winner: null,
    });
  });

  it('publishes a deterministic winner state', () => {
    const game = new RaceGame(['one', 'two']);
    game.move('one', 3);
    game.move('two', 3);
    game.move('one', 3);
    game.move('two', 3);
    game.move('one', 3);
    game.move('two', 3);
    const result = game.move('one', 3);
    expect(result.winner).toBe('one');
  });
});
