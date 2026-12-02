// Chainspell board: a 7x6 grid where letters stack from the bottom and new letters
// drop into random columns. Selection is a chain of touching tiles (8 directions).
import { drawLetter } from './words.js';

export const COLS = 7;
export const ROWS = 6;

export function emptyBoard() {
  const grid = [];
  for (let r = 0; r < ROWS; r += 1) grid.push(new Array(COLS).fill(null));
  return grid;
}

// A tile is { letter, golden } or null. Rows grow downward: row 0 is the top.
export function columnHeight(grid, col) {
  let n = 0;
  for (let r = ROWS - 1; r >= 0; r -= 1) {
    if (grid[r][col]) n += 1;
    else break;
  }
  return n;
}

export function boardFull(grid) {
  for (let c = 0; c < COLS; c += 1) if (columnHeight(grid, c) < ROWS) return false;
  return true;
}

// Drop one letter into a random non-full column. Returns { row, col, letter, golden, overflow }
// (overflow when every column is full).
export function dropLetter(grid, rng, goldenLetter) {
  const open = [];
  for (let c = 0; c < COLS; c += 1) if (columnHeight(grid, c) < ROWS) open.push(c);
  if (open.length === 0) return { overflow: true };
  const col = open[Math.floor(rng() * open.length)];
  const row = ROWS - 1 - columnHeight(grid, col);
  const letter = drawLetter(rng);
  const golden = letter === goldenLetter;
  grid[row][col] = { letter, golden };
  return { overflow: false, row, col, letter, golden };
}

// After tiles are removed, the tiles above fall down in each column.
export function collapse(grid) {
  for (let c = 0; c < COLS; c += 1) {
    const kept = [];
    for (let r = ROWS - 1; r >= 0; r -= 1) if (grid[r][c]) kept.push(grid[r][c]);
    for (let r = 0; r < ROWS; r += 1) grid[r][c] = null;
    kept.forEach((tile, i) => { grid[ROWS - 1 - i][c] = tile; });
  }
}

export function keyOf(row, col) {
  return `${row},${col}`;
}

export function areAdjacent(a, b) {
  return Math.abs(a.row - b.row) <= 1 && Math.abs(a.col - b.col) <= 1 && !(a.row === b.row && a.col === b.col);
}

// Can `pos` extend the current selection? It must hold a letter, be adjacent to the
// last selected tile, and not already be selected.
export function canSelect(grid, selection, pos) {
  if (!grid[pos.row] || !grid[pos.row][pos.col]) return false;
  if (selection.some((p) => p.row === pos.row && p.col === pos.col)) return false;
  if (selection.length === 0) return true;
  return areAdjacent(selection[selection.length - 1], pos);
}

export function selectionWord(grid, selection) {
  return selection.map((p) => grid[p.row][p.col].letter).join('');
}

export function selectionHasGolden(grid, selection) {
  return selection.some((p) => grid[p.row][p.col].golden);
}

export function removeSelection(grid, selection) {
  selection.forEach((p) => { grid[p.row][p.col] = null; });
  collapse(grid);
}

// Find one spellable word path on the board (used by the ?shot=play scene):
// tries the longest words first so the shown word reads well.
export function findWordPath(grid, wordSet) {
  const byLength = [...wordSet].filter((w) => w.length >= 4).sort((a, b) => b.length - a.length);
  const dirs = [];
  for (let dr = -1; dr <= 1; dr += 1) for (let dc = -1; dc <= 1; dc += 1) if (dr || dc) dirs.push([dr, dc]);
  for (const word of byLength) {
    const upper = word.toUpperCase();
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        if (!grid[r][c] || grid[r][c].letter !== upper[0]) continue;
        const path = search(upper, 0, r, c, new Set());
        if (path) return path;
      }
    }
  }
  return null;
  function search(word, i, r, c, used) {
    if (!grid[r] || !grid[r][c] || grid[r][c].letter !== word[i]) return null;
    const key = keyOf(r, c);
    if (used.has(key)) return null;
    const next = new Set(used);
    next.add(key);
    if (i === word.length - 1) return [{ row: r, col: c }];
    for (const [dr, dc] of dirs) {
      const found = search(word, i + 1, r + dr, c + dc, next);
      if (found) return [{ row: r, col: c }, ...found];
    }
    return null;
  }
}
