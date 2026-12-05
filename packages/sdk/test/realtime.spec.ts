import { describe, expect, it } from 'vitest';
import { RealtimeClient, WebSocketLike } from '../src/realtime.js';

class FakeSocket implements WebSocketLike {
  readyState = 1;
  onopen: ((event: unknown) => void) | null = null;
  onclose: ((event: unknown) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  sent: string[] = [];
  send(data: string): void {
    this.sent.push(data);
  }
  close(): void {
    this.readyState = 3;
    this.onclose?.({});
  }
}

describe('RealtimeClient', () => {
  it('subscribes before publishing session-scoped events', async () => {
    const socket = new FakeSocket();
    const client = new RealtimeClient(new URL('wss://api.example.test'), () => socket);
    const connecting = client.connect();
    socket.onopen?.({});
    await connecting;
    client.subscribe('session-id');
    client.publish('turn.action', { move: 'advance' });

    expect(JSON.parse(socket.sent[0] ?? '{}')).toEqual({
      event: 'session.subscribe',
      data: { sessionId: 'session-id' },
    });
    expect(JSON.parse(socket.sent[1] ?? '{}')).toEqual({
      event: 'session.event',
      data: { sessionId: 'session-id', type: 'turn.action', data: { move: 'advance' } },
    });
    client.close();
  });
});
