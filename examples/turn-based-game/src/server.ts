import { ThemongolzServer } from '@themongolz/server-sdk';
import { RaceGame } from './game.js';

export interface AcceptPlayerInput {
  credential: string;
}

export class ReferenceServer {
  private readonly games = new Map<string, RaceGame>();
  private readonly players = new Map<string, string[]>();

  constructor(private readonly platform: ThemongolzServer) {}

  async accept(input: AcceptPlayerInput): Promise<string> {
    const identity = await this.platform.introspect(input.credential);
    const players = this.players.get(identity.sessionId) ?? [];
    if (!players.includes(identity.accountId)) players.push(identity.accountId);
    this.players.set(identity.sessionId, players);
    if (players.length === 2) this.games.set(identity.sessionId, new RaceGame(players));
    return identity.sessionId;
  }

  move(sessionId: string, accountId: string, distance: number) {
    const game = this.getGame(sessionId);
    return game.move(accountId, distance);
  }

  snapshot(sessionId: string) {
    return this.getGame(sessionId).snapshot();
  }

  metrics() {
    return {
      activeSessions: this.games.size,
      playerCount: [...this.players.values()].reduce((total, players) => total + players.length, 0),
    };
  }

  private getGame(sessionId: string): RaceGame {
    const game = this.games.get(sessionId);
    if (!game) throw new Error('Session is waiting for its second player');
    return game;
  }
}
