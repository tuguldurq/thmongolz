import { ThemongolzClient } from '@themongolz/sdk';

const form = document.querySelector<HTMLFormElement>('#config');
const game = document.querySelector<HTMLElement>('#game');
const state = document.querySelector<HTMLElement>('#state');
const sessionLabel = document.querySelector<HTMLElement>('#session');
const move = document.querySelector<HTMLButtonElement>('#move');
const events = document.querySelector<HTMLElement>('#events');
const error = document.querySelector<HTMLElement>('#error');

if (!form || !game || !state || !sessionLabel || !move || !events || !error) {
  throw new Error('Reference game markup is incomplete');
}

form.addEventListener('submit', (event) => {
  void start(event);
});

async function start(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form!).entries());
  try {
    error!.textContent = '';
    form!.querySelector('button')!.disabled = true;
    state!.textContent = 'Authenticating…';
    const client = new ThemongolzClient({
      baseUrl: new URL('/api/v1', window.location.origin).toString(),
    });
    await client.login(String(values.email), String(values.password));
    const lobby = await client.createLobby({
      gameId: String(values.gameId),
      gameVersionId: String(values.gameVersionId),
      regionId: String(values.regionId),
      visibility: 'PUBLIC',
      maxPlayers: 2,
    });
    await client.setReady(lobby.id, true);
    const ticket = await client.enqueue(lobby.id);
    state!.textContent = 'Waiting for a second ready player…';
    game!.hidden = false;

    const deadline = Date.now() + 180_000;
    let match = ticket;
    while (match.status === 'QUEUED' && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      match = await client.matchmakingStatus(ticket.ticketId);
    }
    if (match.status !== 'MATCHED' || !match.sessionId) {
      throw new Error(`Matchmaking finished as ${match.status}`);
    }
    state!.textContent = 'Matched. Requesting secure session…';
    await client.sessionCredentials(match.sessionId);
    sessionLabel!.textContent = match.sessionId;

    const realtime = client.realtime();
    await realtime.connect();
    realtime.subscribe(match.sessionId);
    realtime.on('turn.action', (envelope) => {
      events!.textContent = JSON.stringify(envelope, null, 2);
      state!.textContent = `Sequence ${String(envelope.sequence)} received`;
    });
    move!.addEventListener('click', () => {
      realtime.publish('turn.action', { distance: 1 });
    });
    state!.textContent = 'Ready for a turn';
  } catch (cause) {
    error!.textContent = cause instanceof Error ? cause.message : 'Reference game failed';
    form!.querySelector('button')!.disabled = false;
  }
}
