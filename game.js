export const PLAYERS = Object.freeze(["X", "O"]);

export const WIN_LINES = Object.freeze([
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]);

export const NEIGHBORS = Object.freeze(
  Array.from({ length: 9 }, (_, index) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    const neighbors = [];
    for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
      for (let colOffset = -1; colOffset <= 1; colOffset += 1) {
        if (rowOffset === 0 && colOffset === 0) continue;
        if (rowOffset !== 0 && colOffset !== 0) continue;
        const nextRow = row + rowOffset;
        const nextCol = col + colOffset;
        if (nextRow >= 0 && nextRow < 3 && nextCol >= 0 && nextCol < 3) {
          neighbors.push(nextRow * 3 + nextCol);
        }
      }
    }
    return Object.freeze(neighbors);
  }),
);

export function otherPlayer(player) {
  return player === "X" ? "O" : "X";
}

export function findWinningLine(board, player) {
  return WIN_LINES.find((line) => line.every((index) => board[index] === player)) ?? null;
}

export function isAdjacent(from, to) {
  return NEIGHBORS[from].includes(to);
}

export class Game {
  constructor() {
    this.score = { X: 0, O: 0, draw: 0 };
    this.reset();
  }

  reset() {
    this.board = Array(9).fill(null);
    this.current = "X";
    this.firstPlayer = "X";
    this.phase = "placement";
    this.placed = { X: 0, O: 0 };
    this.selected = null;
    this.winner = null;
    this.winningLine = null;
    this.reason = null;
    this.lastMove = null;
    this.positionCounts = Object.create(null);
    this.recordPosition();
  }

  resetScores() {
    this.score = { X: 0, O: 0, draw: 0 };
  }

  positionKey() {
    return `${this.board.map((piece) => piece ?? ".").join("")}|${this.current}`;
  }

  recordPosition() {
    const key = this.positionKey();
    const count = (this.positionCounts[key] ?? 0) + 1;
    this.positionCounts[key] = count;
    return count;
  }

  get legalTargets() {
    if (this.phase !== "movement" || this.selected === null) return [];
    if (this.board[this.selected] !== this.current) return [];
    return NEIGHBORS[this.selected].filter((index) => this.board[index] === null);
  }

  hasLegalMove(player = this.current) {
    if (this.phase === "placement") {
      return this.board.some((piece) => piece === null);
    }
    return this.board.some(
      (piece, index) =>
        piece === player && NEIGHBORS[index].some((neighbor) => this.board[neighbor] === null),
    );
  }

  click(index) {
    if (!Number.isInteger(index) || index < 0 || index > 8) {
      return { changed: false, hint: "That square does not exist." };
    }
    if (this.phase === "over") {
      return { changed: false, hint: "The game is over. Start a new game." };
    }
    if (this.phase === "placement") {
      return this.handlePlacement(index);
    }
    return this.handleMovement(index);
  }

  handlePlacement(index) {
    if (this.board[index] !== null) {
      return { changed: false, hint: "That square is already occupied." };
    }

    this.board[index] = this.current;
    this.placed[this.current] += 1;
    this.lastMove = index;

    const line = findWinningLine(this.board, this.current);
    if (line) {
      this.finishWin(this.current, line, "line");
      return { changed: true };
    }

    if (this.placed.X === 3 && this.placed.O === 3) {
      this.phase = "movement";
      this.current = this.firstPlayer;
      this.selected = null;
      const count = this.recordPosition();
      if (!this.hasLegalMove(this.current)) {
        this.finishWin(otherPlayer(this.current), null, "no-moves");
        return { changed: true };
      }
      if (count >= 3) {
        this.finishDraw("repetition");
        return { changed: true };
      }
      return {
        changed: true,
        hint: "All pieces placed. Slide a piece to an adjacent empty square.",
      };
    }

    this.current = otherPlayer(this.current);
    this.recordPosition();
    return { changed: true };
  }

  handleMovement(index) {
    if (this.board[index] === this.current) {
      this.selected = this.selected === index ? null : index;
      return { changed: true };
    }

    if (this.board[index] === null) {
      if (this.selected === null) {
        return { changed: false, hint: "Select one of your pieces first." };
      }
      if (!isAdjacent(this.selected, index)) {
        return { changed: false, hint: "Pieces can only move to an adjacent empty square." };
      }

      const from = this.selected;
      this.board[from] = null;
      this.board[index] = this.current;
      this.selected = null;
      this.lastMove = index;

      const line = findWinningLine(this.board, this.current);
      if (line) {
        this.finishWin(this.current, line, "line");
        return { changed: true };
      }

      this.current = otherPlayer(this.current);
      if (!this.hasLegalMove(this.current)) {
        this.finishWin(otherPlayer(this.current), null, "no-moves");
        return { changed: true };
      }

      const count = this.recordPosition();
      if (count >= 3) {
        this.finishDraw("repetition");
        return { changed: true };
      }
      return { changed: true };
    }

    return { changed: false, hint: "That square is occupied by your opponent." };
  }

  finishWin(player, line, reason) {
    this.winner = player;
    this.winningLine = line;
    this.reason = reason;
    this.phase = "over";
    this.selected = null;
    this.score[player] += 1;
  }

  finishDraw(reason) {
    this.winner = "draw";
    this.reason = reason;
    this.phase = "over";
    this.selected = null;
    this.score.draw += 1;
  }

  get status() {
    if (this.winner === "X" || this.winner === "O") {
      if (this.reason === "no-moves") {
        return `${this.winner} wins — ${otherPlayer(this.winner)} has no legal moves.`;
      }
      return `${this.winner} wins with three in a row!`;
    }
    if (this.winner === "draw") {
      return "Draw — the same position occurred three times.";
    }
    if (this.phase === "placement") {
      const left = 3 - this.placed[this.current];
      return `${this.current}'s turn — place a piece (${left} left).`;
    }
    if (this.selected !== null) {
      return `${this.current}: move the selected piece to a highlighted square.`;
    }
    return `${this.current}'s turn — select a piece to move.`;
  }

  get statusTone() {
    if (this.winner === "X") return "x";
    if (this.winner === "O") return "o";
    if (this.winner === "draw") return "draw";
    return this.current === "X" ? "x" : "o";
  }
}
