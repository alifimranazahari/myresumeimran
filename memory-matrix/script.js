const gridEl = document.getElementById('grid');
const levelEl = document.getElementById('level');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const statusText = document.getElementById('status-text');
const startBtn = document.getElementById('start-btn');

let level = 1;
let score = 0;
let lives = 3;
let gridSize = 3;
let pattern = [];
let playerPicks = [];
let isShowing = false;
let gameActive = false;

function updateHUD() {
  levelEl.textContent = level;
  scoreEl.textContent = score;
  livesEl.textContent = '❤️'.repeat(Math.max(0, lives));
}

function getGridSize(lvl) {
  if (lvl <= 2) return 3; // 3x3
  if (lvl <= 6) return 4; // 4x4
  return 5;               // 5x5
}

function startGame() {
  level = 1;
  score = 0;
  lives = 3;
  gameActive = true;
  startBtn.disabled = true;
  startBtn.textContent = 'PLAYING...';
  updateHUD();
  nextRound();
}

function nextRound() {
  gridSize = getGridSize(level);
  const totalTiles = gridSize * gridSize;
  const patternCount = Math.min(totalTiles - 2, 3 + Math.floor(level * 0.8));

  pattern = [];
  playerPicks = [];

  // Pick random tiles for the pattern
  while (pattern.length < patternCount) {
    const rand = Math.floor(Math.random() * totalTiles);
    if (!pattern.includes(rand)) pattern.push(rand);
  }

  buildGrid(gridSize);
  showPattern();
}

function buildGrid(size) {
  gridEl.innerHTML = '';
  gridEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;

  for (let i = 0; i < size * size; i++) {
    const tile = document.createElement('div');
    tile.classList.add('tile');
    tile.dataset.index = i;
    tile.addEventListener('click', () => handleTileClick(tile, i));
    gridEl.appendChild(tile);
  }
}

function showPattern() {
  isShowing = true;
  statusText.style.color = '#38bdf8';
  statusText.textContent = 'Watch the neon pattern...';

  const tiles = document.querySelectorAll('.tile');
  const showDuration = Math.max(700, 1400 - level * 55);

  setTimeout(() => {
    pattern.forEach(idx => tiles[idx].classList.add('active'));

    setTimeout(() => {
      pattern.forEach(idx => tiles[idx].classList.remove('active'));
      isShowing = false;
      statusText.style.color = '#4ade80';
      statusText.textContent = `Your turn! Find ${pattern.length} tiles.`;
    }, showDuration);
  }, 500);
}

function handleTileClick(tile, index) {
  if (!gameActive || isShowing || playerPicks.includes(index)) return;

  if (pattern.includes(index)) {
    tile.classList.add('correct');
    playerPicks.push(index);
    score += 10;
    updateHUD();

    const remaining = pattern.length - playerPicks.length;
    if (remaining > 0) {
      statusText.textContent = `Correct! ${remaining} more ${remaining === 1 ? 'tile' : 'tiles'} left.`;
    } else {
      isShowing = true;
      score += level * 20;
      level++;
      updateHUD();
      statusText.style.color = '#facc15';
      statusText.textContent = 'Great job! Getting ready for the next level...';
      setTimeout(nextRound, 1100);
    }
  } else {
    tile.classList.add('wrong');
    lives--;
    updateHUD();

    if (lives <= 0) {
      gameOver();
    } else {
      statusText.style.color = '#f43f5e';
      statusText.textContent = 'Oops, wrong tile! Be careful.';
      setTimeout(() => tile.classList.remove('wrong'), 450);
    }
  }
}

function gameOver() {
  gameActive = false;
  isShowing = true;
  statusText.style.color = '#f43f5e';
  statusText.textContent = `Game over! Final score: ${score} (Level ${level})`;
  startBtn.disabled = false;
  startBtn.textContent = 'PLAY AGAIN';

  // Reveal the actual answer
  const tiles = document.querySelectorAll('.tile');
  pattern.forEach(idx => {
    if (!playerPicks.includes(idx)) {
      tiles[idx].classList.add('active');
    }
  });
}

// Initial empty grid display
buildGrid(3);