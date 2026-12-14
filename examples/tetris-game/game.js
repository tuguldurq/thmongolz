import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  Bag,
  clearLines,
  collides,
  createBoard,
  createPiece,
  lockPiece,
  rotate,
} from './src/game-core.js';

const COLORS = ['', '#59dce8', '#f4d34d', '#a875ff', '#ff944d', '#4f7cff', '#6bdc77', '#ff5f75'];
const canvas = document.querySelector('#board');
const context = canvas.getContext('2d');
const holdCanvas = document.querySelector('#hold-canvas');
const nextCanvas = document.querySelector('#next-canvas');
const overlay = document.querySelector('#game-overlay');
const status = document.querySelector('#status');
const scoreElement = document.querySelector('#score');
const linesElement = document.querySelector('#lines');
const levelElement = document.querySelector('#level');
const pauseButton = document.querySelector('#pause-button');
const cell = 30;

let state = createState();
let lastTime = 0;
let accumulator = 0;
let platformConfig = null;
let rankedRun = null;
let resultSubmitted = false;
let startedAt = 0;

async function loadPlatform() {
  try {
    const response = await fetch('./platform-config.json');
    if (!response.ok) return;
    platformConfig = await response.json();
    await loadLeaderboard();
  } catch {
    platformConfig = null;
  }
}

async function startRankedRun() {
  if (!platformConfig?.ranked) return true;
  try {
    const response = await fetch(`${platformConfig.apiBase}/games/${platformConfig.gameId}/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) {
      const problem = await response.json().catch(() => ({}));
      throw new Error(problem.detail || 'Unable to start ranked run');
    }
    rankedRun = await response.json();
    resultSubmitted = false;
    return true;
  } catch (error) {
    platformConfig = null;
    status.textContent = `${error.message}. Continuing as guest.`;
    return true;
  }
}

async function submitRankedResult() {
  if (!platformConfig?.ranked || !rankedRun || resultSubmitted) return;
  resultSubmitted = true;
  try {
    const response = await fetch(`${platformConfig.apiBase}/game-runs/${rankedRun.runId}/results`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        runToken: rankedRun.runToken,
        score: state.score,
        durationSeconds: Math.max(1, Math.floor((Date.now() - startedAt) / 1000)),
        metadata: { lines: state.lines, level: state.level },
      }),
    });
    if (!response.ok) {
      const problem = await response.json().catch(() => ({}));
      throw new Error(problem.detail || 'Unable to save score');
    }
    const result = await response.json();
    status.textContent = `Score saved. ${result.points} points earned.`;
    await loadLeaderboard();
  } catch (error) {
    status.textContent = error.message;
  }
}

async function loadLeaderboard() {
  if (!platformConfig?.gameId) return;
  const list = document.querySelector('#leaderboard-list');
  try {
    const response = await fetch(
      `${platformConfig.apiBase}/games/${platformConfig.gameId}/leaderboard?period=all&limit=10`,
    );
    if (!response.ok) throw new Error('Unable to load rankings');
    const result = await response.json();
    list.replaceChildren(
      ...(result.items.length
        ? result.items.map((entry) => {
            const item = document.createElement('li');
            item.innerHTML = `<span>#${entry.rank}</span><strong></strong><em>${entry.score.toLocaleString()}</em>`;
            item.querySelector('strong').textContent = entry.displayName;
            return item;
          })
        : [Object.assign(document.createElement('li'), { textContent: 'No ranked scores yet.' })]),
    );
  } catch {
    list.textContent = 'Rankings unavailable.';
  }
}

function createState() {
  const bag = new Bag();
  return {
    board: createBoard(),
    bag,
    piece: createPiece(bag.next()),
    queue: [bag.next(), bag.next(), bag.next()],
    held: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    running: false,
    paused: false,
    over: false,
  };
}

function spawn() {
  state.piece = createPiece(state.queue.shift());
  state.queue.push(state.bag.next());
  state.canHold = true;
  if (collides(state.board, state.piece)) endGame();
}

function reset() {
  state = createState();
  accumulator = 0;
  updateHud();
  draw();
  showOverlay(
    'READY?',
    'Stack. Clear. Survive.',
    'Use the arrow keys or touch controls to play.',
    'Start game',
  );
}

async function start() {
  if (state.over) state = createState();
  if (!(await startRankedRun())) return;
  state.running = true;
  state.paused = false;
  overlay.classList.add('hidden');
  pauseButton.textContent = 'Pause';
  status.textContent = 'Game started';
  lastTime = performance.now();
  startedAt = Date.now();
  updateHud();
}

function togglePause() {
  if (!state.running || state.over) return;
  state.paused = !state.paused;
  pauseButton.textContent = state.paused ? 'Resume' : 'Pause';
  if (state.paused) {
    showOverlay('PAUSED', 'Take a breath.', 'Press P or Resume when you are ready.', 'Resume');
  } else {
    overlay.classList.add('hidden');
    lastTime = performance.now();
  }
}

function showOverlay(label, title, copy, button) {
  document.querySelector('#overlay-label').textContent = label;
  document.querySelector('#overlay-title').textContent = title;
  document.querySelector('#overlay-copy').textContent = copy;
  document.querySelector('#start-button').textContent = button;
  overlay.classList.remove('hidden');
}

function endGame() {
  state.running = false;
  state.over = true;
  status.textContent = `Game over. Score ${state.score}`;
  showOverlay(
    'GAME OVER',
    `${state.score.toLocaleString()} points`,
    `You cleared ${state.lines} line${state.lines === 1 ? '' : 's'}.`,
    'Play again',
  );
  void submitRankedResult();
}

function stepDown() {
  if (!state.running || state.paused || state.over) return;
  if (!collides(state.board, state.piece, state.piece.x, state.piece.y + 1)) {
    state.piece.y += 1;
    return;
  }
  lock();
}

function lock() {
  state.board = lockPiece(state.board, state.piece);
  const result = clearLines(state.board);
  state.board = result.board;
  if (result.cleared) {
    state.score += [0, 100, 300, 500, 800][result.cleared] * state.level;
    state.lines += result.cleared;
    state.level = Math.floor(state.lines / 10) + 1;
  }
  spawn();
  updateHud();
}

function move(direction) {
  if (!state.running || state.paused || state.over) return;
  if (!collides(state.board, state.piece, state.piece.x + direction, state.piece.y)) {
    state.piece.x += direction;
  }
  draw();
}

function turn() {
  if (!state.running || state.paused || state.over) return;
  const matrix = rotate(state.piece.matrix);
  for (const offset of [0, -1, 1, -2, 2]) {
    if (!collides(state.board, state.piece, state.piece.x + offset, state.piece.y, matrix)) {
      state.piece.matrix = matrix;
      state.piece.x += offset;
      draw();
      return;
    }
  }
}

function hardDrop() {
  if (!state.running || state.paused || state.over) return;
  let distance = 0;
  while (!collides(state.board, state.piece, state.piece.x, state.piece.y + 1)) {
    state.piece.y += 1;
    distance += 1;
  }
  state.score += distance * 2;
  lock();
  draw();
}

function hold() {
  if (!state.running || state.paused || state.over || !state.canHold) return;
  const outgoing = state.piece.type;
  if (state.held === null) {
    state.held = outgoing;
    spawn();
  } else {
    const replacement = createPiece(state.held);
    state.held = outgoing;
    state.piece = replacement;
    if (collides(state.board, state.piece)) endGame();
  }
  state.canHold = false;
  draw();
}

function drawBlock(target, x, y, size, color, alpha = 1) {
  target.globalAlpha = alpha;
  target.fillStyle = color;
  target.fillRect(x + 1, y + 1, size - 2, size - 2);
  target.fillStyle = 'rgba(255,255,255,.22)';
  target.fillRect(x + 3, y + 3, size - 6, 3);
  target.fillRect(x + 3, y + 3, 3, size - 6);
  target.globalAlpha = 1;
}

function drawPiece(target, piece, offsetX = 0, offsetY = 0, size = cell, alpha = 1) {
  piece.matrix.forEach((row, rowIndex) => {
    row.forEach((value, columnIndex) => {
      if (value) {
        drawBlock(
          target,
          (piece.x + offsetX + columnIndex) * size,
          (piece.y + offsetY + rowIndex) * size,
          size,
          COLORS[piece.type + 1],
          alpha,
        );
      }
    });
  });
}

function draw() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#070a10';
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < BOARD_HEIGHT; y += 1) {
    for (let x = 0; x < BOARD_WIDTH; x += 1) {
      const value = state.board[y][x];
      context.fillStyle = '#0d111a';
      context.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
      if (value) drawBlock(context, x * cell, y * cell, cell, COLORS[value]);
    }
  }
  if (!state.over) {
    const ghost = { ...state.piece };
    while (!collides(state.board, ghost, ghost.x, ghost.y + 1)) ghost.y += 1;
    drawPiece(context, ghost, 0, 0, cell, 0.2);
    drawPiece(context, state.piece);
  }
  drawHold();
  drawNext();
}

function drawPreview(targetCanvas, piece, x, y, size = 20) {
  const target = targetCanvas.getContext('2d');
  const width = piece.matrix[0].length;
  const height = piece.matrix.length;
  const startX = x - (width * size) / 2;
  const startY = y - (height * size) / 2;
  piece.matrix.forEach((row, rowIndex) => {
    row.forEach((value, columnIndex) => {
      if (value) {
        drawBlock(
          target,
          startX + columnIndex * size,
          startY + rowIndex * size,
          size,
          COLORS[piece.type + 1],
        );
      }
    });
  });
}

function drawHold() {
  const target = holdCanvas.getContext('2d');
  target.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
  if (state.held !== null) drawPreview(holdCanvas, createPiece(state.held), 60, 45);
}

function drawNext() {
  const target = nextCanvas.getContext('2d');
  target.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  state.queue.slice(0, 3).forEach((type, index) => {
    drawPreview(nextCanvas, createPiece(type), 60, 38 + index * 78);
  });
}

function updateHud() {
  scoreElement.textContent = state.score.toLocaleString();
  linesElement.textContent = String(state.lines);
  levelElement.textContent = String(state.level);
}

function loop(timestamp) {
  const elapsed = timestamp - lastTime;
  lastTime = timestamp;
  if (state.running && !state.paused && !state.over) {
    accumulator += elapsed;
    const delay = Math.max(90, 780 - (state.level - 1) * 65);
    while (accumulator >= delay) {
      stepDown();
      accumulator -= delay;
    }
    draw();
  }
  requestAnimationFrame(loop);
}

function act(action) {
  if (action === 'left') move(-1);
  if (action === 'right') move(1);
  if (action === 'rotate') turn();
  if (action === 'down') {
    stepDown();
    if (state.running && !state.over) state.score += 1;
    updateHud();
  }
  if (action === 'hold') hold();
  if (action === 'drop') hardDrop();
  draw();
}

document.addEventListener('keydown', (event) => {
  const actions = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowDown: 'down',
    ArrowUp: 'rotate',
    x: 'rotate',
    X: 'rotate',
    ' ': 'drop',
    Shift: 'hold',
    c: 'hold',
    C: 'hold',
  };
  if (actions[event.key]) {
    event.preventDefault();
    act(actions[event.key]);
  }
  if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
    event.preventDefault();
    togglePause();
  }
});

document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => act(button.dataset.action));
});
document.querySelector('#start-button').addEventListener('click', () => {
  if (state.paused) togglePause();
  else void start();
});
document.querySelector('#restart-button').addEventListener('click', () => {
  reset();
  void start();
});
pauseButton.addEventListener('click', togglePause);

reset();
void loadPlatform();
requestAnimationFrame(loop);
