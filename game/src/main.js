// Chainspell main: game loop, input, scoring, levels, and the ?shot= screenshot scenes.
// The twist: every word after the first must START with the last letter of the previous
// word. The chain multiplier grows with each link; the golden letter doubles a word.
import { COLS, ROWS, canSelect, dropLetter, emptyBoard, removeSelection, selectionHasGolden, selectionWord } from './board.js';
import { isWord, makeRng } from './words.js';
import { buildBoard, renderBoard, renderHud, renderWord, flashBoard, showOverlay, hideOverlay, announce } from './render.js';
import { soundSelect, soundGood, soundBad, soundDrop, soundLevel, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const LEVELS = [
  { target: 250, time: 75, dropMs: 1500 },
  { target: 550, time: 75, dropMs: 1150 },
  { target: 900, time: 75, dropMs: 900 },
];
const GOLDEN_POOL = ['A', 'E', 'I', 'O', 'R', 'S', 'T', 'L', 'N'];
const MIN_WORD = 3;

const state = {
  grid: emptyBoard(),
  selection: [],
  score: 0,
  level: 1,
  target: LEVELS[0].target,
  timeLeft: LEVELS[0].time,
  lives: 3,
  chain: 1,
  lastWord: null,
  found: [],
  bestWord: null,
  bestPoints: 0,
  goldenLetter: 'E',
  screen: 'title',
  running: false,
  rng: makeRng((Date.now() % 100000) + 1),
  dropInMs: LEVELS[0].dropMs,
  won: false,
};

let tickTimer = null;
let lastTick = 0;

function levelConfig() {
  return LEVELS[state.level - 1];
}

function newGoldenLetter() {
  const pool = GOLDEN_POOL.filter((l) => l !== state.goldenLetter);
  state.goldenLetter = pool[Math.floor(state.rng() * pool.length)];
}

function startLevel(level) {
  state.level = level;
  state.target = levelConfig().target;
  state.timeLeft = levelConfig().time;
  state.dropInMs = levelConfig().dropMs;
  state.grid = emptyBoard();
  state.selection = [];
  state.chain = 1;
  state.lastWord = null;
  newGoldenLetter();
  for (let i = 0; i < 8; i += 1) dropLetter(state.grid, state.rng, state.goldenLetter);
  state.screen = 'play';
  state.running = true;
  hideOverlay();
  renderAll();
  announce(`Level ${level}. Target ${state.target} points in ${state.timeLeft} seconds.`);
}

function startGame() {
  state.score = 0;
  state.lives = 3;
  state.found = [];
  state.bestWord = null;
  state.bestPoints = 0;
  state.won = false;
  startLevel(1);
}

function renderAll(feedback, ok) {
  renderBoard(state.grid, state.selection);
  renderHud(state);
  renderWord(selectionWord(state.grid, state.selection), feedback, ok);
}

function stopTimers() {
  if (tickTimer !== null) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

function startTimers() {
  stopTimers();
  lastTick = Date.now();
  tickTimer = setInterval(() => {
    if (!state.running || state.screen !== 'play') return;
    const now = Date.now();
    const elapsed = now - lastTick;
    lastTick = now;
    state.timeLeft -= elapsed / 1000;
    state.dropInMs -= elapsed;
    if (state.dropInMs <= 0) {
      state.dropInMs = levelConfig().dropMs;
      const result = dropLetter(state.grid, state.rng, state.goldenLetter);
      if (result.overflow) {
        state.lives -= 1;
        soundBad();
        if (state.lives <= 0) return endGame(false, 'The board overflowed — out of lives!');
        renderAll('Board full! Lost a ♥ — a column cleared.', false);
      } else {
        soundDrop();
      }
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      if (state.score >= state.target) return levelComplete();
      return endGame(false, 'Time ran out before the target.');
    }
    renderAll();
  }, 100);
}

function wordPoints(word, golden) {
  const base = word.length * word.length * 10;
  return base * state.chain * (golden ? 2 : 1);
}

function submitWord() {
  if (state.screen !== 'play' || !state.running) return;
  const word = selectionWord(state.grid, state.selection);
  if (word.length < MIN_WORD) {
    soundBad();
    flashBoard();
    renderAll(`“${word.toUpperCase() || '…'}” is too short — spell ${MIN_WORD}+ letters.`, false);
    return;
  }
  const need = state.lastWord ? state.lastWord[state.lastWord.length - 1] : null;
  if (need && word[0] !== need) {
    soundBad();
    flashBoard();
    renderAll(`Chain broken! This word must start with “${need.toUpperCase()}”.`, false);
    return;
  }
  if (!isWord(word)) {
    soundBad();
    flashBoard();
    renderAll(`“${word.toUpperCase()}” is not in the word list — try another path.`, false);
    return;
  }
  const golden = selectionHasGolden(state.grid, state.selection);
  const points = wordPoints(word, golden);
  state.score += points;
  state.found.push({ word, points });
  if (points > state.bestPoints) {
    state.bestPoints = points;
    state.bestWord = word;
  }
  const usedChain = state.chain;
  state.lastWord = word;
  state.chain += 1;
  removeSelection(state.grid, state.selection);
  state.selection = [];
  soundGood(usedChain);
  const goldenNote = golden ? ' ⭐ Golden letter ×2!' : '';
  renderAll(`+${points} — “${word.toUpperCase()}”! Chain ×${state.chain}. Next word starts with “${word[word.length - 1].toUpperCase()}”.${goldenNote}`, true);
  announce(`Accepted ${word}, ${points} points.`);
  if (state.score >= state.target) return levelComplete();
}

function levelComplete() {
  state.running = false;
  stopTimers();
  soundLevel();
  if (state.level >= LEVELS.length) return endGame(true, 'You cleared all three levels!');
  const next = state.level + 1;
  state.screen = 'level';
  showOverlay(`
    <h1>🎉 LEVEL ${state.level} CLEAR!</h1>
    <p class="center">Target ${state.target} beaten with <b>${state.score}</b> points.</p>
    <p class="center">Level ${next} is faster, with a new golden letter and a target of ${LEVELS[next - 1].target}.</p>
    <p class="center"><button id="overlay-btn" type="button">Next level →</button></p>`);
  document.getElementById('overlay-btn').addEventListener('click', () => {
    unlockAudio();
    startLevel(next);
    startTimers();
  });
}

function endGame(won, reason) {
  state.running = false;
  state.won = won;
  stopTimers();
  state.screen = 'over';
  const found = state.found.map((f) => f.word.toUpperCase()).join(', ') || '—';
  showOverlay(`
    <h1>${won ? '🏆 YOU WIN!' : '⏰ GAME OVER'}</h1>
    <p class="center">${reason}</p>
    <p class="center">FINAL SCORE</p>
    <p class="center big-score">${state.score}</p>
    <p>Best word: <b>${(state.bestWord || '—').toUpperCase()}</b> (+${state.bestPoints}) · Best chain: ×${Math.max(1, state.chain - 1)}</p>
    <p>Words found (${state.found.length}): ${found}</p>
    <p class="center"><button id="overlay-btn" type="button">↻ Play again</button></p>`);
  document.getElementById('overlay-btn').addEventListener('click', () => {
    unlockAudio();
    startGame();
    startTimers();
  });
  announce(`Game over. Final score ${state.score}.`);
}

function titleOverlay() {
  state.screen = 'title';
  state.running = false;
  showOverlay(`
    <h1>🔗 CHAINSPELL</h1>
    <p class="center"><b>The word game where every word must link to the last.</b></p>
    <ol>
      <li>Letters rain down — <b>click touching tiles</b> to spell a word (3+ letters), then <b>Enter</b>.</li>
      <li><b>The twist:</b> your next word must <b>start with the last letter</b> of the word you just spelled. Chain them and the multiplier grows: ×2, ×3, ×4…</li>
      <li>Words with the <b>⭐ golden letter</b> score double. Long words pay length² × 10.</li>
      <li>Reach the target before time runs out. A full column costs a ♥. Three levels — clear them all!</li>
    </ol>
    <p class="center">Controls: click tiles · <b>Enter</b> submit · <b>Backspace</b> undo · <b>Esc</b> clear · <b>H</b> help</p>
    <p class="center"><button id="overlay-btn" type="button">▶ Play Chainspell</button></p>`);
  document.getElementById('overlay-btn').addEventListener('click', () => {
    unlockAudio();
    startGame();
    startTimers();
  });
}

function helpOverlay() {
  const wasRunning = state.running;
  state.running = false;
  showOverlay(`
    <h2>📖 HOW TO PLAY</h2>
    <ol>
      <li>Letters rain down. <b>Click touching tiles</b> to spell a word (3+ letters).</li>
      <li>Press <b>Enter</b> or <b>Submit</b>. Real words score points.</li>
      <li><b>The twist:</b> your next word must <b>start with the last letter</b> of the word you just spelled — keep the chain going and the multiplier grows!</li>
      <li>Words with the <b>⭐ golden letter</b> score double.</li>
      <li>Reach the target before time runs out. A full column costs a ♥.</li>
    </ol>
    <p class="center">Controls: mouse click tiles · <b>Enter</b> submit · <b>Backspace</b> undo tile · <b>Esc</b> clear · <b>H</b> help</p>
    <p class="center"><button id="overlay-btn" type="button">Back to game</button></p>`);
  document.getElementById('overlay-btn').addEventListener('click', () => {
    hideOverlay();
    state.running = wasRunning && state.screen === 'play';
    if (state.running) startTimers();
  });
}

function onTileClick(pos) {
  if (state.screen !== 'play' || !state.running) return;
  unlockAudio();
  const sel = state.selection;
  if (sel.length && sel[sel.length - 1].row === pos.row && sel[sel.length - 1].col === pos.col) {
    sel.pop();
    renderAll();
    return;
  }
  if (!canSelect(state.grid, sel, pos)) {
    renderAll('Tiles must touch the last tile you picked.', false);
    return;
  }
  sel.push(pos);
  soundSelect();
  renderAll();
}

function undoTile() {
  state.selection.pop();
  renderAll();
}

function bindControls() {
  document.getElementById('btn-submit').addEventListener('click', () => { unlockAudio(); submitWord(); });
  document.getElementById('btn-undo').addEventListener('click', undoTile);
  document.getElementById('btn-clear').addEventListener('click', () => { state.selection = []; renderAll(); });
  document.getElementById('btn-help').addEventListener('click', helpOverlay);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { unlockAudio(); submitWord(); }
    else if (event.key === 'Backspace') { event.preventDefault(); undoTile(); }
    else if (event.key === 'Escape') { state.selection = []; renderAll(); }
    else if (event.key === 'h' || event.key === 'H') helpOverlay();
  });
}

function applyShot(name, seed) {
  const staged = stageShot(name, seed);
  Object.assign(state, staged);
  state.rng = staged.rng;
  state.running = false;
  renderAll();
  if (name === 'play') {
    const word = selectionWord(state.grid, state.selection);
    const points = word.length * word.length * 10 * state.chain;
    const golden = selectionHasGolden(state.grid, state.selection);
    const goldenNote = golden ? ' ⭐ Golden letter ×2!' : '';
    renderWord(word, `+${points} — “${word.toUpperCase()}”! Chain ×${state.chain + 1}. Next word starts with “${word[word.length - 1].toUpperCase()}”.${goldenNote}`, true);
  } else if (name === 'end') {
    endGame(true, 'You cleared all three levels — the chain held to the end!');
  } else {
    titleOverlay();
  }
  announce(`Screenshot scene: ${name}.`);
}

// ---- boot ----
buildBoard(onTileClick);
bindControls();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || '1') || 1;
  applyShot(shot, seed);
} else {
  for (let i = 0; i < 12; i += 1) dropLetter(state.grid, state.rng, state.goldenLetter);
  renderAll();
  titleOverlay();
}
