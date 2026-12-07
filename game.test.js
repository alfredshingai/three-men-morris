import assert from "node:assert/strict";
import test from "node:test";

import { Game, findWinningLine, isAdjacent } from "./game.js";

function play(game, moves) {
  for (const index of moves) {
    const result = game.click(index);
    assert.equal(result.changed, true, `expected move ${index} to be accepted`);
  }
}

function move(game, from, to) {
  const selected = game.click(from);
  assert.equal(selected.changed, true, `expected piece ${from} to be selected`);
  assert.equal(game.selected, from);
  const moved = game.click(to);
  assert.equal(moved.changed, true, `expected move ${from} -> ${to} to be accepted`);
  return moved;
}

function movementGame(board, current = "X") {
  const game = new Game();
  game.board = [...board];
  game.phase = "movement";
  game.current = current;
  game.placed = { X: 3, O: 3 };
  game.selected = null;
  game.winner = null;
  game.winningLine = null;
  game.reason = null;
  game.lastMove = null;
  game.positionCounts = Object.create(null);
  game.recordPosition();
  return game;
}

test("new game starts with X placing", () => {
  const game = new Game();
  assert.equal(game.phase, "placement");
  assert.equal(game.current, "X");
  assert.equal(game.status, "X's turn — place a piece (3 left).");
  assert.deepEqual(game.board, Array(9).fill(null));
});

test("placement win ends the game", () => {
  const game = new Game();
  play(game, [0, 3, 1, 4, 2]);
  assert.equal(game.winner, "X");
  assert.equal(game.phase, "over");
  assert.deepEqual(game.winningLine, [0, 1, 2]);
  assert.equal(game.score.X, 1);
});

test("after six placements, the first player moves first", () => {
  const game = new Game();
  play(game, [0, 3, 1, 4, 6, 7]);
  assert.equal(game.phase, "movement");
  assert.equal(game.current, "X");
  assert.equal(game.selected, null);
  assert.equal(game.winner, null);
});

test("a piece slides to an adjacent empty square", () => {
  const game = new Game();
  play(game, [0, 3, 1, 4, 6, 7]);

  assert.equal(game.click(1).changed, true);
  assert.equal(game.selected, 1);
  assert.deepEqual(game.legalTargets.toSorted((a, b) => a - b), [2]);

  assert.equal(game.click(2).changed, true);
  assert.equal(game.board[1], null);
  assert.equal(game.board[2], "X");
  assert.equal(game.current, "O");
  assert.equal(game.selected, null);
});

test("non-adjacent moves are rejected", () => {
  const game = new Game();
  play(game, [0, 3, 1, 4, 6, 7]);
  game.click(1);

  const result = game.click(8);
  assert.equal(result.changed, false);
  assert.match(result.hint, /adjacent/);
  assert.equal(game.board[1], "X");
  assert.equal(game.board[8], null);
  assert.equal(game.selected, 1);
});

test("you cannot move your opponent's piece", () => {
  const game = new Game();
  play(game, [0, 3, 1, 4, 6, 7]);

  const result = game.click(3);
  assert.equal(result.changed, false);
  assert.match(result.hint, /opponent/);
});

test("movement requires selecting a piece first", () => {
  const game = new Game();
  play(game, [0, 3, 1, 4, 6, 7]);

  const result = game.click(2);
  assert.equal(result.changed, false);
  assert.match(result.hint, /Select/);
});

test("clicking a selected piece deselects it", () => {
  const game = new Game();
  play(game, [0, 3, 1, 4, 6, 7]);

  game.click(1);
  assert.equal(game.selected, 1);
  game.click(1);
  assert.equal(game.selected, null);
});

test("movement can win the game", () => {
  const game = movementGame(["X", null, "X", "O", "X", "O", null, "O", null]);
  move(game, 4, 1);
  assert.equal(game.winner, "X");
  assert.deepEqual(game.winningLine, [0, 1, 2]);
  assert.equal(game.phase, "over");
  assert.equal(game.score.X, 1);
});

test("threefold repetition is a draw", () => {
  const game = movementGame(["X", null, "X", "O", null, "O", "X", null, "O"]);
  const cycle = [
    [0, 1],
    [3, 4],
    [1, 0],
    [4, 3],
  ];

  for (let round = 0; round < 2; round += 1) {
    for (const [from, to] of cycle) {
      move(game, from, to);
    }
  }

  assert.equal(game.winner, "draw");
  assert.equal(game.reason, "repetition");
  assert.equal(game.phase, "over");
  assert.equal(game.score.draw, 1);
});

test("hasLegalMove detects blocked pieces", () => {
  const game = movementGame(["X", "X", "X", "O", "O", "O", null, null, null]);
  assert.equal(game.hasLegalMove("X"), false);
  assert.equal(game.hasLegalMove("O"), true);
});

test("reset keeps scores and clears the board", () => {
  const game = new Game();
  play(game, [0, 3, 1, 4, 2]);
  game.reset();
  assert.equal(game.score.X, 1);
  assert.equal(game.phase, "placement");
  assert.equal(game.current, "X");
  assert.deepEqual(game.board, Array(9).fill(null));
});

test("resetScores clears the scoreboard", () => {
  const game = new Game();
  play(game, [0, 3, 1, 4, 2]);
  game.resetScores();
  assert.deepEqual(game.score, { X: 0, O: 0, draw: 0 });
});

test("isAdjacent covers orthogonal neighbors only", () => {
  assert.equal(isAdjacent(4, 1), true);
  assert.equal(isAdjacent(4, 3), true);
  assert.equal(isAdjacent(4, 5), true);
  assert.equal(isAdjacent(4, 7), true);
  assert.equal(isAdjacent(4, 0), false);
  assert.equal(isAdjacent(4, 2), false);
  assert.equal(isAdjacent(4, 6), false);
  assert.equal(isAdjacent(4, 8), false);
  assert.equal(isAdjacent(0, 1), true);
  assert.equal(isAdjacent(0, 3), true);
  assert.equal(isAdjacent(0, 2), false);
  assert.equal(isAdjacent(0, 8), false);
});

test("findWinningLine finds rows, columns, and diagonals", () => {
  const row = ["X", "X", "X", null, null, null, null, null, null];
  const column = ["O", null, null, "O", null, null, "O", null, null];
  const diagonal = ["X", null, null, null, "X", null, null, null, "X"];
  assert.deepEqual(findWinningLine(row, "X"), [0, 1, 2]);
  assert.deepEqual(findWinningLine(column, "O"), [0, 3, 6]);
  assert.deepEqual(findWinningLine(diagonal, "X"), [0, 4, 8]);
  assert.equal(findWinningLine(row, "O"), null);
});
