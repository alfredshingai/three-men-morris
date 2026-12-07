import { Game } from "./game.js";

const STORAGE_KEY = "three-men-morris-score-v1";
const MOVES_KEY = "three-men-morris-show-moves-v1";

const game = new Game();
const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const hintEl = document.getElementById("hint");
const scoreXEl = document.getElementById("score-x");
const scoreOEl = document.getElementById("score-o");
const scoreDrawEl = document.getElementById("score-draw");
const newGameBtn = document.getElementById("new-game");
const resetScoresBtn = document.getElementById("reset-scores");
const rulesToggle = document.getElementById("rules-toggle");
const rulesEl = document.getElementById("rules");
const toggleMovesBtn = document.getElementById("toggle-moves");

const cells = [];
let hintTimer = null;
let showMoves = true;

for (let index = 0; index < 9; index += 1) {
  const cell = document.createElement("button");
  cell.type = "button";
  cell.className = "cell";
  cell.dataset.index = String(index);
  cell.addEventListener("click", () => handleCellClick(index));
  boardEl.append(cell);
  cells.push(cell);
}

function loadScore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const valid = ["X", "O", "draw"].every(
      (key) => Number.isInteger(parsed?.[key]) && parsed[key] >= 0,
    );
    if (valid) game.score = parsed;
  } catch {
    game.score = { X: 0, O: 0, draw: 0 };
  }
}

function saveScore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game.score));
  } catch {
    return;
  }
}

function loadMovesPreference() {
  try {
    const raw = localStorage.getItem(MOVES_KEY);
    if (raw === "true" || raw === "false") showMoves = raw === "true";
  } catch {
    showMoves = true;
  }
}

function saveMovesPreference() {
  try {
    localStorage.setItem(MOVES_KEY, String(showMoves));
  } catch {
    return;
  }
}

function updateMovesButton() {
  toggleMovesBtn.textContent = showMoves ? "Move hints: on" : "Move hints: off";
  toggleMovesBtn.setAttribute("aria-pressed", String(showMoves));
}

function displayStatus() {
  if (game.phase === "movement" && game.selected !== null) {
    if (game.legalTargets.length === 0) {
      return `${game.current}: that piece has no legal moves. Select another piece.`;
    }
    if (!showMoves) {
      return `${game.current}: move the selected piece to an adjacent empty square.`;
    }
  }
  return game.status;
}

function cellLabel(index, piece, isTarget) {
  const row = Math.floor(index / 3) + 1;
  const col = (index % 3) + 1;
  const parts = [`Row ${row}, column ${col}`, piece ?? "empty"];
  if (game.selected === index) parts.push("selected");
  if (isTarget) parts.push("legal move");
  if (game.winningLine?.includes(index)) parts.push("winning line");
  return parts.join(", ");
}

function render() {
  const targets = new Set(showMoves ? game.legalTargets : []);
  boardEl.dataset.turn = game.current;

  cells.forEach((cell, index) => {
    const piece = game.board[index];
    const previousPiece = cell.dataset.piece ?? "";
    cell.textContent = piece ?? "";
    cell.className = "cell";
    if (piece && previousPiece !== piece) {
      cell.classList.add("cell--pop");
      window.setTimeout(() => cell.classList.remove("cell--pop"), 260);
    }
    cell.dataset.piece = piece ?? "";
    if (piece) cell.classList.add(`cell--${piece.toLowerCase()}`);
    if (game.lastMove === index) cell.classList.add("cell--last");
    if (game.selected === index) cell.classList.add("cell--selected");
    if (targets.has(index)) cell.classList.add("cell--target");
    if (game.winningLine?.includes(index)) cell.classList.add("cell--win");
    cell.setAttribute("aria-label", cellLabel(index, piece, targets.has(index)));
    cell.setAttribute("aria-pressed", game.selected === index ? "true" : "false");
    cell.setAttribute("aria-disabled", game.phase === "over" ? "true" : "false");
  });

  statusEl.textContent = displayStatus();
  statusEl.dataset.tone = game.statusTone;
  scoreXEl.textContent = String(game.score.X);
  scoreOEl.textContent = String(game.score.O);
  scoreDrawEl.textContent = String(game.score.draw);
  updateMovesButton();
}

function showHint(text) {
  hintEl.textContent = text;
  hintEl.classList.add("hint--visible");
  window.clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => {
    hintEl.classList.remove("hint--visible");
  }, 2200);
}

function clearHint() {
  window.clearTimeout(hintTimer);
  hintEl.textContent = "";
  hintEl.classList.remove("hint--visible");
}

function handleCellClick(index) {
  const result = game.click(index);
  if (result.hint) {
    showHint(result.hint);
  } else {
    clearHint();
  }
  render();
  if (result.changed) {
    saveScore();
    return;
  }
  const cell = cells[index];
  cell.classList.remove("cell--shake");
  void cell.offsetWidth;
  cell.classList.add("cell--shake");
  window.setTimeout(() => cell.classList.remove("cell--shake"), 300);
}

newGameBtn.addEventListener("click", () => {
  game.reset();
  clearHint();
  render();
});

resetScoresBtn.addEventListener("click", () => {
  game.resetScores();
  saveScore();
  render();
  showHint("Scores reset.");
});

toggleMovesBtn.addEventListener("click", () => {
  showMoves = !showMoves;
  saveMovesPreference();
  render();
  showHint(showMoves ? "Move hints on." : "Move hints off.");
});

rulesToggle.addEventListener("click", () => {
  const isOpening = rulesEl.hidden;
  rulesEl.hidden = !isOpening;
  rulesToggle.setAttribute("aria-expanded", String(isOpening));
  rulesToggle.textContent = isOpening ? "Hide rules" : "Rules";
});

boardEl.addEventListener("keydown", (event) => {
  const index = cells.indexOf(document.activeElement);
  if (index === -1) return;
  const row = Math.floor(index / 3);
  const col = index % 3;
  let nextRow = row;
  let nextCol = col;
  switch (event.key) {
    case "ArrowUp":
      nextRow = (row + 2) % 3;
      break;
    case "ArrowDown":
      nextRow = (row + 1) % 3;
      break;
    case "ArrowLeft":
      nextCol = (col + 2) % 3;
      break;
    case "ArrowRight":
      nextCol = (col + 1) % 3;
      break;
    case "Home":
      nextRow = 0;
      nextCol = 0;
      break;
    case "End":
      nextRow = 2;
      nextCol = 2;
      break;
    default:
      return;
  }
  event.preventDefault();
  cells[nextRow * 3 + nextCol].focus();
});

loadScore();
loadMovesPreference();
render();
