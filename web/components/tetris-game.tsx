'use client';

import { Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, body } from '@/lib/api';
import './tetris-game.css';

type Cell = number | null;
type Board = Cell[][];
type Matrix = number[][];
type Piece = { matrix: Matrix; x: number; y: number; color: number };
type GameState = {
  board: Board;
  piece: Piece;
  queue: Piece[];
  held: Piece | null;
  canHold: boolean;
  score: number;
  lines: number;
  level: number;
  paused: boolean;
  over: boolean;
  started: boolean;
};
type RankedRun = { runId: string; runToken: string; clientStartedAt: number };
type LobbyMember = {
  accountId: string;
  displayName: string;
  status: 'READY' | 'NOT_READY';
  score: number;
  lines: number;
  level: number;
  board: number[][] | null;
  finishedAt: string | null;
};
type Lobby = {
  id: string;
  gameId: string;
  gameVersionId: string;
  ownerAccountId: string;
  visibility: 'PUBLIC' | 'PRIVATE';
  status: 'OPEN' | 'ACTIVE' | 'MATCHING' | 'ALLOCATING' | 'CLOSED';
  maxPlayers: number;
  inviteCode: string | null;
  members: LobbyMember[];
};

const WIDTH = 10;
const HEIGHT = 20;
const SHAPES: Matrix[] = [
  [[1, 1, 1, 1]],
  [
    [1, 1],
    [1, 1],
  ],
  [
    [0, 1, 0],
    [1, 1, 1],
  ],
  [
    [1, 0, 0],
    [1, 1, 1],
  ],
  [
    [0, 0, 1],
    [1, 1, 1],
  ],
  [
    [0, 1, 1],
    [1, 1, 0],
  ],
  [
    [1, 1, 0],
    [0, 1, 1],
  ],
];

function emptyBoard(): Board {
  return Array.from({ length: HEIGHT }, () => Array<Cell>(WIDTH).fill(null));
}

function randomPiece(): Piece {
  const index = Math.floor(Math.random() * SHAPES.length);
  return pieceAt(index);
}

function pieceAt(index: number): Piece {
  const matrix = SHAPES[index];
  return {
    matrix,
    x: Math.floor((WIDTH - matrix[0].length) / 2),
    y: 0,
    color: index + 1,
  };
}

function initialState(): GameState {
  return {
    board: emptyBoard(),
    piece: pieceAt(0),
    queue: [pieceAt(1), pieceAt(2)],
    held: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    paused: true,
    over: false,
    started: false,
  };
}

function collides(board: Board, piece: Piece, x = piece.x, y = piece.y, matrix = piece.matrix) {
  return matrix.some((row, rowIndex) =>
    row.some(
      (cell, columnIndex) =>
        cell !== 0 &&
        (x + columnIndex < 0 ||
          x + columnIndex >= WIDTH ||
          y + rowIndex >= HEIGHT ||
          (y + rowIndex >= 0 && board[y + rowIndex][x + columnIndex] !== null)),
    ),
  );
}

function lockAndClear(state: GameState): GameState {
  const board = state.board.map((row) => [...row]);
  state.piece.matrix.forEach((row, rowIndex) =>
    row.forEach((cell, columnIndex) => {
      if (cell) board[state.piece.y + rowIndex][state.piece.x + columnIndex] = state.piece.color;
    }),
  );
  const remaining = board.filter((row) => row.some((cell) => cell === null));
  const cleared = HEIGHT - remaining.length;
  const nextBoard = [
    ...Array.from({ length: cleared }, () => Array<Cell>(WIDTH).fill(null)),
    ...remaining,
  ];
  const lines = state.lines + cleared;
  const piece = state.queue[0] ?? randomPiece();
  const queue = [...state.queue.slice(1), randomPiece()];
  return {
    board: nextBoard,
    piece,
    queue,
    held: state.held,
    canHold: true,
    score: state.score + [0, 100, 300, 500, 800][cleared] * state.level,
    lines,
    level: Math.floor(lines / 10) + 1,
    paused: false,
    over: collides(nextBoard, piece),
    started: true,
  };
}

function stepDown(state: GameState): GameState {
  if (!state.started || state.paused || state.over) return state;
  if (!collides(state.board, state.piece, state.piece.x, state.piece.y + 1)) {
    return { ...state, piece: { ...state.piece, y: state.piece.y + 1 } };
  }
  return lockAndClear(state);
}

function rotate(matrix: Matrix): Matrix {
  return matrix[0].map((_, index) => matrix.map((row) => row[index]).reverse());
}

function displayBoard(game: GameState): Board {
  const display = game.board.map((row) => [...row]);
  game.piece.matrix.forEach((row, rowIndex) =>
    row.forEach((cell, columnIndex) => {
      const y = game.piece.y + rowIndex;
      const x = game.piece.x + columnIndex;
      if (cell && y >= 0 && y < HEIGHT && x >= 0 && x < WIDTH) display[y][x] = game.piece.color;
    }),
  );
  return display;
}

export function TetrisGame({ gameId, gameVersionId }: { gameId: string; gameVersionId: string }) {
  const [game, setGame] = useState(initialState);
  const [authenticated, setAuthenticated] = useState(false);
  const [accountId, setAccountId] = useState('');
  const [rankedRun, setRankedRun] = useState<RankedRun | null>(null);
  const [message, setMessage] = useState('');
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const submittedRun = useRef('');
  const lobbyActive = useRef(false);
  const opponent = lobby?.members.find((member) => member.accountId !== accountId);
  const currentMember = lobby?.members.find((member) => member.accountId === accountId);

  useEffect(() => {
    let active = true;
    void fetch('/api/session')
      .then(async (response) => {
        const session = (await response.json()) as {
          authenticated: boolean;
          account?: { id: string };
        };
        if (active) setAuthenticated(session.authenticated);
        if (active) setAccountId(session.account?.id ?? '');
      })
      .catch(() => {
        if (active) setAuthenticated(false);
      });
    return () => {
      active = false;
    };
  }, [gameId]);

  useEffect(() => {
    if (!lobby) return;
    const timer = window.setInterval(() => {
      void api<Lobby>(`lobbies/${lobby.id}`)
        .then((next) => {
          setLobby((previous) => ({
            ...next,
            inviteCode: next.inviteCode ?? previous?.inviteCode ?? null,
          }));
          if (next.status === 'ACTIVE' && !lobbyActive.current) {
            lobbyActive.current = true;
            submittedRun.current = '';
            setGame({ ...initialState(), paused: false, started: true });
          }
        })
        .catch(() => undefined);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lobby?.id]);

  useEffect(() => {
    if (!lobby || lobby.status !== 'ACTIVE' || !game.started) return;
    const timer = window.setTimeout(() => {
      const board = displayBoard(game);
      void api<Lobby>(`lobbies/${lobby.id}/members/me/progress`, {
        method: 'PATCH',
        body: body({
          score: game.score,
          lines: game.lines,
          level: game.level,
          board: board.map((row) => row.map((cell) => cell ?? 0)),
          finished: game.over,
        }),
      })
        .then(setLobby)
        .catch(() => undefined);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [game, lobby?.id, lobby?.status]);

  const move = useCallback((offset: number) => {
    setGame((state) => {
      if (
        !state.started ||
        state.paused ||
        state.over ||
        collides(state.board, state.piece, state.piece.x + offset)
      ) {
        return state;
      }
      return { ...state, piece: { ...state.piece, x: state.piece.x + offset } };
    });
  }, []);

  const turn = useCallback(() => {
    setGame((state) => {
      if (!state.started || state.paused || state.over) return state;
      const matrix = rotate(state.piece.matrix);
      const offsets = [0, -1, 1, -2, 2];
      for (const offset of offsets) {
        if (!collides(state.board, state.piece, state.piece.x + offset, state.piece.y, matrix)) {
          return { ...state, piece: { ...state.piece, matrix, x: state.piece.x + offset } };
        }
      }
      return state;
    });
  }, []);

  const drop = useCallback(() => {
    setGame((state) => {
      if (!state.started || state.paused || state.over) return state;
      let landed = state;
      while (!collides(landed.board, landed.piece, landed.piece.x, landed.piece.y + 1)) {
        landed = { ...landed, piece: { ...landed.piece, y: landed.piece.y + 1 } };
      }
      return lockAndClear(landed);
    });
  }, []);

  const hold = useCallback(() => {
    setGame((state) => {
      if (!state.started || state.paused || state.over || !state.canHold) return state;
      const outgoing = pieceAt(state.piece.color - 1);
      if (state.held) {
        const piece = state.held;
        if (collides(state.board, piece)) return state;
        return { ...state, piece, held: outgoing, canHold: false };
      }
      const piece = state.queue[0] ?? randomPiece();
      return {
        ...state,
        piece,
        queue: [...state.queue.slice(1), randomPiece()],
        held: outgoing,
        canHold: false,
      };
    });
  }, []);

  useEffect(() => {
    const timer = window.setInterval(
      () => setGame((state) => (state.started ? stepDown(state) : state)),
      Math.max(120, 760 - (game.level - 1) * 65),
    );
    return () => window.clearInterval(timer);
  }, [game.level]);

  useEffect(() => {
    if (!game.over || !rankedRun || submittedRun.current === rankedRun.runId) return;
    submittedRun.current = rankedRun.runId;
    const durationSeconds = Math.max(
      1,
      Math.min(86_400, Math.floor((Date.now() - rankedRun.clientStartedAt) / 1000)),
    );
    void api(`ranked-runs/${rankedRun.runId}/results`, {
      method: 'POST',
      body: body({
        runToken: rankedRun.runToken,
        score: game.score,
        lines: game.lines,
        level: game.level,
        durationSeconds,
      }),
    })
      .then(() => {
        setMessage(`Ranked score saved: ${game.score.toLocaleString()} points.`);
      })
      .catch((cause: unknown) =>
        setMessage(cause instanceof Error ? cause.message : 'Unable to save ranked score'),
      );
  }, [game.lines, game.level, game.over, game.score, rankedRun]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const handled = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' ', 'Shift', 'p', 'P'];
      if (!handled.includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') move(-1);
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowUp') turn();
      if (event.key === 'ArrowDown') setGame(stepDown);
      if (event.key === ' ') drop();
      if (event.key === 'Shift') hold();
      if (event.key.toLowerCase() === 'p') {
        setGame((state) => (state.over ? state : { ...state, paused: !state.paused }));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drop, hold, move, turn]);

  const display = displayBoard(game);

  function startGuest() {
    submittedRun.current = '';
    setRankedRun(null);
    setMessage('');
    setGame({ ...initialState(), paused: false, started: true });
  }

  async function startRanked() {
    setMessage('');
    try {
      const run = await api<{ runId: string; runToken: string }>(`games/${gameId}/ranked-runs`, {
        method: 'POST',
      });
      submittedRun.current = '';
      setRankedRun({ ...run, clientStartedAt: Date.now() });
      setGame({ ...initialState(), paused: false, started: true });
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Unable to start ranked game');
    }
  }

  function createLobby(visibility: 'PUBLIC' | 'PRIVATE') {
    lobbyActive.current = false;
    setMessage('');
    return api<Lobby>('lobbies', {
      method: 'POST',
      body: body({
        gameId,
        gameVersionId,
        regionId: 'sea-sin-1',
        visibility,
        maxPlayers: 2,
      }),
    })
      .then(async (created) => {
        const state = await api<Lobby>(`lobbies/${created.id}`);
        setLobby({ ...state, inviteCode: created.inviteCode });
        setShowJoinRoom(false);
      })
      .catch((cause: unknown) =>
        setMessage(cause instanceof Error ? cause.message : 'Unable to create room'),
      );
  }

  async function quickMatch() {
    if (!authenticated) {
      setMessage('Sign in to play 1v1.');
      return;
    }
    try {
      const rooms = await api<Lobby[]>(
        `lobbies?gameId=${encodeURIComponent(gameId)}&regionId=sea-sin-1`,
      );
      if (rooms[0]) {
        const joined = await api<Lobby>(`lobbies/${rooms[0].id}/members`, {
          method: 'POST',
          body: body({}),
        });
        setLobby(joined);
        lobbyActive.current = false;
      } else {
        await createLobby('PUBLIC');
      }
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Unable to find an opponent');
    }
  }

  async function joinPrivateRoom() {
    const [lobbyId, inviteCode] = roomCode.trim().split('|');
    if (!lobbyId || !inviteCode) {
      setMessage('Room code must include the room ID and invite code.');
      return;
    }
    try {
      const joined = await api<Lobby>(`lobbies/${lobbyId}/members`, {
        method: 'POST',
        body: body({ inviteCode }),
      });
      setLobby(joined);
      lobbyActive.current = false;
      setShowJoinRoom(false);
      setMessage('');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Unable to join room');
    }
  }

  async function setRoomReady(ready: boolean) {
    if (!lobby) return;
    try {
      const next = await api<Lobby>(`lobbies/${lobby.id}/members/me`, {
        method: 'PATCH',
        body: body({ ready }),
      });
      setLobby((previous) => ({
        ...next,
        inviteCode: next.inviteCode ?? previous?.inviteCode ?? null,
      }));
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Unable to update ready state');
    }
  }

  async function startRoom() {
    if (!lobby) return;
    try {
      const started = await api<Lobby>(`lobbies/${lobby.id}/start`, { method: 'POST' });
      lobbyActive.current = true;
      setLobby((previous) => ({
        ...started,
        inviteCode: started.inviteCode ?? previous?.inviteCode ?? null,
      }));
      setGame({ ...initialState(), paused: false, started: true });
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Unable to start room');
    }
  }

  async function leaveRoom() {
    if (lobby) {
      await api(`lobbies/${lobby.id}/members/me`, { method: 'DELETE' }).catch(() => undefined);
    }
    setLobby(null);
    lobbyActive.current = false;
    setGame(initialState());
    setMessage('');
  }

  async function exitMode() {
    if (lobby) {
      await api(`lobbies/${lobby.id}/members/me`, { method: 'DELETE' }).catch(() => undefined);
    }
    setLobby(null);
    setRankedRun(null);
    setShowJoinRoom(false);
    setRoomCode('');
    setMessage('');
    submittedRun.current = '';
    lobbyActive.current = false;
    setGame(initialState());
  }

  return (
    <section
      className={`tetris-game panel ${game.started ? 'playing' : 'setup'}`}
      id="play"
      aria-label="Tetris game"
    >
      {!game.started && !lobby && (
        <div className="mode-actions">
          <div>
            <span className="eyebrow">Choose a mode</span>
            <h3>How do you want to play?</h3>
          </div>
          <div className="mode-action-list">
            <button className="mode-action" onClick={startGuest}>
              <strong>Solo</strong>
              <span>Practice without saving a score</span>
            </button>
            {authenticated ? (
              <button className="mode-action primary" onClick={startRanked}>
                <strong>Ranked</strong>
                <span>Save points to the leaderboard</span>
              </button>
            ) : (
              <Link className="mode-action primary" href="/login">
                <strong>Ranked</strong>
                <span>Sign in to save points</span>
              </Link>
            )}
            <button className="mode-action" onClick={quickMatch}>
              <strong>1v1</strong>
              <span>Find a player in the queue</span>
            </button>
            <button
              className="mode-action"
              onClick={() =>
                authenticated
                  ? void createLobby('PRIVATE')
                  : setMessage('Sign in to create a room.')
              }
            >
              <strong>Create room</strong>
              <span>Share an invite with a friend</span>
            </button>
            <button
              className="mode-action"
              onClick={() =>
                authenticated ? setShowJoinRoom(true) : setMessage('Sign in to join a room.')
              }
            >
              <strong>Join room</strong>
              <span>Enter a private invitation</span>
            </button>
          </div>
          {showJoinRoom && (
            <div className="room-code-form">
              <label>
                Paste room invitation
                <input
                  value={roomCode}
                  onChange={(event) => setRoomCode(event.target.value)}
                  placeholder="room-id|invite-code"
                />
              </label>
              <button className="button" onClick={joinPrivateRoom}>
                Join
              </button>
            </div>
          )}
          {message && <p className="tetris-message">{message}</p>}
        </div>
      )}
      {lobby && lobby.status !== 'ACTIVE' && (
        <div className="mode-actions room-waiting">
          <div>
            <span className="eyebrow">1v1 room</span>
            <h3>Waiting for players</h3>
          </div>
          <span>
            Players {lobby.members.length}/{lobby.maxPlayers}
          </span>
          {lobby.members.map((member) => (
            <span key={member.accountId}>
              {member.displayName} · {member.status === 'READY' ? 'Ready' : 'Waiting'}
            </span>
          ))}
          {lobby.inviteCode && (
            <label>
              Share invitation
              <input
                aria-label="Room invitation"
                readOnly
                value={`${lobby.id}|${lobby.inviteCode}`}
                onFocus={(event) => event.currentTarget.select()}
              />
            </label>
          )}
          <div className="tetris-start-actions">
            <button
              className="button secondary"
              onClick={() => void setRoomReady(currentMember?.status !== 'READY')}
            >
              {currentMember?.status === 'READY' ? 'Not ready' : 'Ready'}
            </button>
            {lobby.ownerAccountId === accountId && (
              <button
                className="button"
                disabled={
                  lobby.members.length !== 2 ||
                  lobby.members.some((member) => member.status !== 'READY')
                }
                onClick={startRoom}
              >
                Start match
              </button>
            )}
            <button className="button secondary" onClick={leaveRoom}>
              Exit room
            </button>
          </div>
        </div>
      )}
      <div className="tetris-stage">
        <div className="tetris-board">
          {display.flat().map((cell, index) => (
            <span className={cell ? `tetris-cell color-${cell}` : 'tetris-cell'} key={index} />
          ))}
          {game.started && (game.paused || game.over) && (
            <div className="tetris-overlay">
              <strong>{game.over ? 'Game over' : 'Paused'}</strong>
              <button
                className="button"
                onClick={() => {
                  if (!game.over) {
                    setGame((state) => ({ ...state, paused: false }));
                  } else if (rankedRun) {
                    void startRanked();
                  } else {
                    setGame({ ...initialState(), paused: false, started: true });
                  }
                }}
              >
                {game.over ? 'Play again' : 'Resume'}
              </button>
              {game.over && (
                <button className="button secondary" onClick={() => void exitMode()}>
                  Exit mode
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <aside className="tetris-console">
        <div>
          <span className="eyebrow">Arcade mode</span>
          <h2>Tetris</h2>
          <p>Clear rows before the stack reaches the top.</p>
        </div>
        <div className="tetris-score">
          <div>
            <span>Score</span>
            <strong>{game.score.toLocaleString()}</strong>
          </div>
          <div>
            <span>Lines</span>
            <strong>{game.lines}</strong>
          </div>
          <div>
            <span>Level</span>
            <strong>{game.level}</strong>
          </div>
        </div>
        <div className="piece-previews">
          <div>
            <span>Hold</span>
            <PiecePreview piece={game.held} emptyLabel="Shift" />
          </div>
          <div>
            <span>Next 2</span>
            <div className="next-pieces">
              <PiecePreview piece={game.queue[0] ?? null} />
              <PiecePreview piece={game.queue[1] ?? null} />
            </div>
          </div>
        </div>
        <div className="tetris-actions">
          <button
            className="button secondary"
            disabled={!game.started || game.over}
            onClick={() => setGame((state) => ({ ...state, paused: !state.paused }))}
          >
            {game.paused ? <Play size={16} /> : <Pause size={16} />}
            {game.paused ? 'Resume' : 'Pause'}
          </button>
          <button
            className="button secondary"
            disabled={!game.started}
            onClick={() => (rankedRun ? void startRanked() : startGuest())}
          >
            <RotateCcw size={16} /> Restart
          </button>
          {game.started && (
            <button className="button secondary" onClick={() => void exitMode()}>
              Exit mode
            </button>
          )}
        </div>
        <div className="tetris-help">
          <span>← → Move</span>
          <span>↑ Rotate</span>
          <span>↓ Soft drop</span>
          <span>Space Hard drop</span>
          <span>Shift Hold / swap</span>
          <span>P Pause</span>
        </div>
        <div className="touch-controls">
          <button aria-label="Move left" onClick={() => move(-1)}>
            ←
          </button>
          <button aria-label="Rotate" onClick={turn}>
            <RotateCw size={18} />
          </button>
          <button aria-label="Move right" onClick={() => move(1)}>
            →
          </button>
          <button aria-label="Soft drop" onClick={() => setGame(stepDown)}>
            ↓
          </button>
          <button className="touch-drop" aria-label="Hard drop" onClick={drop}>
            DROP
          </button>
          <button className="touch-hold" aria-label="Hold piece" onClick={hold}>
            HOLD
          </button>
        </div>

        {message && game.started && <p className="tetris-message">{message}</p>}
        {lobby?.status === 'ACTIVE' && (
          <div className="opponent-card">
            <strong>{opponent?.displayName || 'Waiting for opponent'}</strong>
            <span>{opponent?.score ?? 0} points</span>
            <div className="opponent-board">
              {(opponent?.board ?? Array.from({ length: 20 }, () => Array(10).fill(0)))
                .flat()
                .map((cell, index) => (
                  <span className={cell ? `mini-cell color-${cell}` : 'mini-cell'} key={index} />
                ))}
            </div>
          </div>
        )}
      </aside>
    </section>
  );
}

function PiecePreview({
  piece,
  emptyLabel = 'Empty',
}: {
  piece: Piece | null;
  emptyLabel?: string;
}) {
  if (!piece) return <div className="piece-preview empty">{emptyLabel}</div>;
  return (
    <div
      className="piece-preview"
      style={{ gridTemplateColumns: `repeat(${piece.matrix[0].length}, 1fr)` }}
    >
      {piece.matrix.flat().map((cell, index) => (
        <span className={cell ? `preview-cell color-${piece.color}` : 'preview-cell'} key={index} />
      ))}
    </div>
  );
}
