export type PlayerId = string;

export interface GameState {
  turn: number;
  activePlayerIndex: number;
  positions: Record<PlayerId, number>;
  winner: PlayerId | null;
}

export class RaceGame {
  private readonly state: GameState;
  private readonly players: string[];

  constructor(players: string[]) {
    if (players.length < 2) throw new Error('At least two players are required');
    this.players = [...players];
    this.state = {
      turn: 1,
      activePlayerIndex: 0,
      positions: Object.fromEntries(players.map((player) => [player, 0])),
      winner: null,
    };
  }

  snapshot(): GameState {
    return structuredClone(this.state);
  }

  move(accountId: string, distance: number): GameState {
    if (this.state.winner) throw new Error('Game is already complete');
    if (!Number.isInteger(distance) || distance < 1 || distance > 3) {
      throw new Error('Move distance must be an integer from 1 to 3');
    }
    const current = this.players[this.state.activePlayerIndex];
    if (accountId !== current) throw new Error('It is not this player’s turn');
    const position = (this.state.positions[accountId] ?? 0) + distance;
    this.state.positions[accountId] = position;
    if (position >= 10) {
      this.state.winner = accountId;
    } else {
      this.state.activePlayerIndex = (this.state.activePlayerIndex + 1) % this.players.length;
      this.state.turn += 1;
    }
    return this.snapshot();
  }
}
