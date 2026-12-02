// Screenshot scenes for ?shot=start|play|end&seed=N. Each scene builds its frame from the
// real game rules (a seeded board, a real word path, real scoring) and then freezes the
// timers, so the screenshot is exactly what a player sees mid-game.
import { COLS, ROWS, dropLetter, emptyBoard, findWordPath, selectionWord } from './board.js';
import { WORDS, makeRng } from './words.js';

const GOLDEN_POOL = ['A', 'E', 'I', 'O', 'R', 'S', 'T', 'L', 'N'];
// A word ending in each letter, so the play scene can show a real chain requirement.
const END_WORDS = {
  A: 'sea', B: 'web', C: 'magic', D: 'bird', E: 'stone', F: 'leaf', G: 'song',
  H: 'fish', I: 'ski', K: 'book', L: 'ball', M: 'drum', N: 'rain', O: 'hero',
  P: 'ship', R: 'star', S: 'glass', T: 'cat', U: 'glue', V: 'love', W: 'snow',
  Y: 'play', Z: 'jazz',
};

function seedBoard(seed, drops, goldenLetter) {
  const rng = makeRng(seed);
  const grid = emptyBoard();
  for (let i = 0; i < drops; i += 1) dropLetter(grid, rng, goldenLetter);
  return { grid, rng };
}

export function stageShot(name, seed) {
  const goldenLetter = GOLDEN_POOL[seed % GOLDEN_POOL.length];
  if (name === 'play') {
    const { grid, rng } = seedBoard(seed, 26, goldenLetter);
    let selection = findWordPath(grid, WORDS) || [];
    // A seeded board always holds a word, but fall back to a fresh seed if not.
    let tries = 0;
    let board = grid;
    while (!selection && tries < 20) {
      tries += 1;
      const retry = seedBoard(seed + tries * 97, 26, goldenLetter);
      board = retry.grid;
      selection = findWordPath(board, WORDS) || [];
    }
    const word = selection.length ? selectionWord(board, selection) : '';
    const first = word ? word[0].toUpperCase() : null;
    const lastWord = first && END_WORDS[first] ? END_WORDS[first] : null;
    return {
      screen: 'play',
      grid: board,
      selection,
      score: 320,
      level: 2,
      target: 550,
      timeLeft: 41,
      lives: 3,
      chain: lastWord ? 2 : 1,
      lastWord,
      found: [
        { word: 'stone', points: 250 },
        { word: 'rain', points: 160 },
        { word: 'glass', points: 250 },
      ],
      bestWord: 'stone',
      bestPoints: 250,
      goldenLetter,
      rng,
    };
  }
  if (name === 'end') {
    const { grid, rng } = seedBoard(seed + 5, 18, goldenLetter);
    return {
      screen: 'over',
      grid,
      selection: [],
      score: 1240,
      level: 3,
      target: 900,
      timeLeft: 0,
      lives: 2,
      chain: 4,
      lastWord: 'wonder',
      found: [
        { word: 'stone', points: 250 },
        { word: 'energy', points: 360 },
        { word: 'wonder', points: 360 },
        { word: 'rain', points: 160 },
        { word: 'glass', points: 250 },
      ],
      bestWord: 'energy',
      bestPoints: 360,
      goldenLetter,
      rng,
      won: true,
    };
  }
  // start (default): a lightly filled board behind the title + how-to-play overlay.
  const { grid, rng } = seedBoard(seed, 12, goldenLetter);
  return {
    screen: 'title',
    grid,
    selection: [],
    score: 0,
    level: 1,
    target: 250,
    timeLeft: 75,
    lives: 3,
    chain: 1,
    lastWord: null,
    found: [],
    bestWord: null,
    bestPoints: 0,
    goldenLetter,
    rng,
  };
}

export { COLS, ROWS };
