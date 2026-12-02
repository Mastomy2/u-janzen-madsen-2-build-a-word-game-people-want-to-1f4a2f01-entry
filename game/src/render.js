// Chainspell renderer: the board is real DOM buttons (big, readable letters), the HUD,
// chain panel and words-found list update from the game state. No canvas, no images.
import { COLS, ROWS, keyOf } from './board.js';

const $ = (id) => document.getElementById(id);

export function buildBoard(onTileClick) {
  const board = $('board');
  board.innerHTML = '';
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tile empty';
      btn.dataset.row = String(r);
      btn.dataset.col = String(c);
      btn.setAttribute('role', 'gridcell');
      btn.addEventListener('click', () => onTileClick({ row: r, col: c }));
      board.appendChild(btn);
    }
  }
}

export function renderBoard(grid, selection) {
  const selected = new Map(selection.map((p, i) => [keyOf(p.row, p.col), i + 1]));
  document.querySelectorAll('#board .tile').forEach((btn) => {
    const r = Number(btn.dataset.row);
    const c = Number(btn.dataset.col);
    const tile = grid[r][c];
    const order = selected.get(keyOf(r, c));
    btn.className = 'tile' + (tile ? '' : ' empty') + (tile && tile.golden ? ' golden' : '') + (order ? ' selected' : '');
    if (tile) {
      btn.textContent = tile.letter;
      if (order) {
        const tag = document.createElement('span');
        tag.className = 'order';
        tag.textContent = String(order);
        btn.appendChild(tag);
      }
      btn.setAttribute('aria-label', `Tile ${tile.letter}${tile.golden ? ', golden' : ''}${order ? `, selected ${order}` : ''}`);
    } else {
      btn.textContent = '';
      btn.setAttribute('aria-label', 'Empty cell');
    }
  });
}

export function renderHud(state) {
  $('hud-level').textContent = String(state.level);
  $('hud-score').textContent = String(state.score);
  $('hud-target').textContent = String(state.target);
  $('hud-time').textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
  $('hud-time').classList.toggle('warn', state.timeLeft <= 10);
  $('hud-lives').textContent = '♥'.repeat(state.lives) + '♡'.repeat(Math.max(0, 3 - state.lives));
  $('golden-letter').textContent = state.goldenLetter;
  const need = state.lastWord ? state.lastWord[state.lastWord.length - 1] : null;
  $('chain-need').innerHTML = need
    ? `Next word must start with: <b>${need}</b>`
    : 'Next word must start with: <b>—</b>';
  $('chain-status').textContent = state.lastWord
    ? `Last word: “${state.lastWord.toUpperCase()}”. Chain it!`
    : 'Spell any word to start the chain!';
  $('chain-mult').textContent = `Chain ×${state.chain}`;
  $('found-count').textContent = String(state.found.length);
  $('best-word').textContent = state.bestWord
    ? `Best word: ${state.bestWord.toUpperCase()} (+${state.bestPoints})`
    : 'Best word: —';
  const list = $('found-list');
  list.innerHTML = '';
  [...state.found].slice(-8).reverse().forEach((entry) => {
    const li = document.createElement('li');
    const name = document.createElement('b');
    name.textContent = entry.word.toUpperCase();
    const pts = document.createElement('span');
    pts.className = 'pts';
    pts.textContent = `+${entry.points}`;
    li.appendChild(name);
    li.appendChild(pts);
    list.appendChild(li);
  });
}

export function renderWord(currentWord, feedback, ok) {
  $('current-word').textContent = currentWord || '—';
  const fb = $('feedback');
  fb.textContent = feedback || '';
  fb.className = ok === true ? 'good' : ok === false ? 'bad' : '';
}

export function flashBoard() {
  const board = $('board');
  board.classList.remove('shake');
  void board.offsetWidth;
  board.classList.add('shake');
}

export function showOverlay(html) {
  const overlay = $('overlay');
  $('overlay-card').innerHTML = html;
  overlay.classList.remove('hidden');
}

export function hideOverlay() {
  $('overlay').classList.add('hidden');
}

export function announce(message) {
  $('status').textContent = message;
}
