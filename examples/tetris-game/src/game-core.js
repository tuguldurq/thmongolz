export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

export const SHAPES = [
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

export function createBoard() {
  return Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(0));
}

export function createPiece(type) {
  const matrix = SHAPES[type].map((row) => [...row]);
  return {
    type,
    matrix,
    x: Math.floor((BOARD_WIDTH - matrix[0].length) / 2),
    y: 0,
  };
}

export function collides(board, piece, x = piece.x, y = piece.y, matrix = piece.matrix) {
  return matrix.some((row, rowIndex) =>
    row.some(
      (cell, columnIndex) =>
        cell &&
        (x + columnIndex < 0 ||
          x + columnIndex >= BOARD_WIDTH ||
          y + rowIndex >= BOARD_HEIGHT ||
          (y + rowIndex >= 0 && board[y + rowIndex][x + columnIndex] !== 0)),
    ),
  );
}

export function rotate(matrix) {
  return matrix[0].map((_, column) => matrix.map((row) => row[column]).reverse());
}

export function lockPiece(board, piece) {
  const next = board.map((row) => [...row]);
  piece.matrix.forEach((row, rowIndex) => {
    row.forEach((cell, columnIndex) => {
      if (cell) next[piece.y + rowIndex][piece.x + columnIndex] = piece.type + 1;
    });
  });
  return next;
}

export function clearLines(board) {
  const remaining = board.filter((row) => row.some((cell) => cell === 0));
  const cleared = BOARD_HEIGHT - remaining.length;
  return {
    board: [
      ...Array.from({ length: cleared }, () => Array(BOARD_WIDTH).fill(0)),
      ...remaining,
    ],
    cleared,
  };
}

export class Bag {
  constructor(random = Math.random) {
    this.random = random;
    this.items = [];
  }

  next() {
    if (!this.items.length) {
      this.items = SHAPES.map((_, index) => index);
      for (let index = this.items.length - 1; index > 0; index -= 1) {
        const target = Math.floor(this.random() * (index + 1));
        [this.items[index], this.items[target]] = [this.items[target], this.items[index]];
      }
    }
    return this.items.pop();
  }
}
