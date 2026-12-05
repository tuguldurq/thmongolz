import { ThemongolzServer } from '@themongolz/server-sdk';
import { RaceGame } from './game.js';

export interface AcceptPlayerInput {
  credential: string;
}

export class ReferenceServer {
  private readonly games = new Map<string, RaceGame>();

  constructor(private readonly platform: ThemongolzServer) {}

  async accept(input: AcceptPlayerInput): Promise<string> {
    const identity = await this.platform.introspect(input.credential);
    const game = this.games.get(identity.sessionId);
    if (!game)
      this.games.set(identity.sessionId, new RaceGame([identity.accountId, 'pending-player']));
    return identity.sessionId;
  }

  move(sessionId: string, accountId: string, distance: number) {
    const game = this.games.get(sessionId);
    if (!game) throw new Error('Session was not accepted by this server');
    return game.move(accountId, distance);
  }
}
