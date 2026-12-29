const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const livesEl = document.getElementById('lives');
const shieldStatusEl = document.getElementById('shieldStatus');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreEl = document.getElementById('finalScore');
const finalHighScoreEl = document.getElementById('finalHighScore');

const CEILING = 52;
const FLOOR = canvas.height - 52;

let gameRunning = false;
let score = 0;
let highScore = localStorage.getItem('gravityShiftHighScore') || 0;
highScoreEl.textContent = highScore;

let lives = 3;
let speed = 5.2;
let frameCount = 0;
let invulnTimer = 0;
let hasShield = false;

const player = {
  x: 150,
  y: FLOOR - 36,
  size: 36,
  vy: 0,
  gravityDir: 1, // 1 = down, -1 = up
  color: '#38bdf8'
};

let obstacles = [];
let orbs = [];
let shields = [];
let particles = [];
let bgStars = Array.from({ length: 45 }, () => ({
  x: Math.random() * canvas.width,
  y: CEILING + Math.random() * (FLOOR - CEILING),
  size: Math.random() * 2 + 1,
  speed: Math.random() * 1.5 + 0.5
}));

function spawnParticles(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      life: 1,
      color
    });
  }
}

function flipGravity() {
  if (!gameRunning) return;
  player.gravityDir *= -1;
  player.vy = player.gravityDir * 6.5;
  spawnParticles(
    player.x + player.size / 2,
    player.gravityDir === -1 ? player.y + player.size : player.y,
    '#38bdf8',
    6
  );
}

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) {
    e.preventDefault();
    if (!gameRunning && !startScreen.classList.contains('hidden')) {
      startGame();
    } else if (!gameRunning && !gameOverScreen.classList.contains('hidden')) {
      startGame();
    } else {
      flipGravity();
    }
  }
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  flipGravity();
});

function startGame() {
  gameRunning = true;
  score = 0;
  lives = 3;
  speed = 5.2;
  frameCount = 0;
  invulnTimer = 0;
  hasShield = false;
  player.y = FLOOR - player.size;
  player.vy = 0;
  player.gravityDir = 1;
  obstacles = [];
  orbs = [];
  shields = [];
  particles = [];
  updateHUD();
  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  requestAnimationFrame(gameLoop);
}

function updateHUD() {
  scoreEl.textContent = Math.floor(score);
  livesEl.textContent = '❤️'.repeat(Math.max(0, lives));
  shieldStatusEl.style.display = hasShield ? 'block' : 'none';
  if (Math.floor(score) > highScore) {
    highScore = Math.floor(score);
    localStorage.setItem('gravityShiftHighScore', highScore);
    highScoreEl.textContent = highScore;
  }
}

function spawnEntities() {
  // Laser hazards
  if (frameCount % Math.max(48, Math.floor(85 - speed * 3)) === 0) {
    const isTop = Math.random() < 0.5;
    const height = 95 + Math.random() * 115;
    obstacles.push({
      x: canvas.width + 20,
      y: isTop ? CEILING : FLOOR - height,
      w: 28,
      h: height
    });
  }
  // Energy Orb (Bonus score)
  if (frameCount % 65 === 0) {
    const lane = Math.random() < 0.5 ? CEILING + 45 : FLOOR - 45;
    orbs.push({
      x: canvas.width + 20,
      y: lane,
      r: 11
    });
  }
  // Green Shield (rare spawn)
  if (frameCount % 480 === 240 && !hasShield) {
    const midY = (CEILING + FLOOR) / 2 + (Math.random() - 0.5) * 140;
    shields.push({
      x: canvas.width + 20,
      y: midY,
      r: 14
    });
  }
}

function rectIntersect(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function gameOver() {
  gameRunning = false;
  finalScoreEl.textContent = Math.floor(score);
  finalHighScoreEl.textContent = highScore;
  gameOverScreen.classList.remove('hidden');
}

function update() {
  frameCount++;
  score += 0.12;
  speed = Math.min(10.5, 5.2 + score * 0.006);

  if (invulnTimer > 0) invulnTimer--;

  // Player gravity physics
  player.vy += player.gravityDir * 1.15;
  player.y += player.vy;

  if (player.y < CEILING) {
    player.y = CEILING;
    player.vy = 0;
  } else if (player.y + player.size > FLOOR) {
    player.y = FLOOR - player.size;
    player.vy = 0;
  }

  spawnEntities();

  // Move background stars
  bgStars.forEach(s => {
    s.x -= s.speed * (speed / 5);
    if (s.x < 0) {
      s.x = canvas.width;
      s.y = CEILING + Math.random() * (FLOOR - CEILING);
    }
  });

  // Obstacles
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.x -= speed;

    if (rectIntersect(player.x, player.y, player.size, player.size, o.x, o.y, o.w, o.h)) {
      if (hasShield) {
        hasShield = false;
        spawnParticles(o.x + o.w / 2, player.y + player.size / 2, '#4ade80', 18);
        obstacles.splice(i, 1);
        invulnTimer = 40;
        continue;
      } else if (invulnTimer <= 0) {
        lives--;
        invulnTimer = 60;
        spawnParticles(player.x + player.size / 2, player.y + player.size / 2, '#f43f5e', 20);
        obstacles.splice(i, 1);
        if (lives <= 0) {
          updateHUD();
          gameOver();
          return;
        }
        continue;
      }
    }
    if (o.x + o.w < 0) obstacles.splice(i, 1);
  }

  // Energy Orbs
  for (let i = orbs.length - 1; i >= 0; i--) {
    const orb = orbs[i];
    orb.x -= speed;
    const dx = (player.x + player.size / 2) - orb.x;
    const dy = (player.y + player.size / 2) - orb.y;
    if (Math.hypot(dx, dy) < player.size / 2 + orb.r) {
      score += 15;
      spawnParticles(orb.x, orb.y, '#facc15', 10);
      orbs.splice(i, 1);
      continue;
    }
    if (orb.x + orb.r < 0) orbs.splice(i, 1);
  }

  // Shields
  for (let i = shields.length - 1; i >= 0; i--) {
    const sh = shields[i];
    sh.x -= speed;
    const dx = (player.x + player.size / 2) - sh.x;
    const dy = (player.y + player.size / 2) - sh.y;
    if (Math.hypot(dx, dy) < player.size / 2 + sh.r) {
      hasShield = true;
      spawnParticles(sh.x, sh.y, '#4ade80', 14);
      shields.splice(i, 1);
      continue;
    }
    if (sh.x + sh.r < 0) shields.splice(i, 1);
  }

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.035;
    if (p.life <= 0) particles.splice(i, 1);
  }

  updateHUD();
}

function draw() {
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Scrolling stars
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  bgStars.forEach(s => {
    ctx.fillRect(s.x, s.y, s.size, s.size);
  });

  // Neon Ceiling & Floor
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, CEILING);
  ctx.fillRect(0, FLOOR, canvas.width, canvas.height - FLOOR);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, CEILING);
  ctx.lineTo(canvas.width, CEILING);
  ctx.moveTo(0, FLOOR);
  ctx.lineTo(canvas.width, FLOOR);
  ctx.stroke();

  // Laser Obstacles
  obstacles.forEach(o => {
    ctx.fillStyle = '#f43f5e';
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 12;
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(o.x + 8, o.y, o.w - 16, o.h);
  });
  ctx.shadowBlur = 0;

  // Orbs
  orbs.forEach(orb => {
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 12;
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  // Shields
  shields.forEach(sh => {
    ctx.beginPath();
    ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#4ade80';
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  // Player
  if (invulnTimer % 8 < 4) {
    ctx.fillStyle = player.color;
    ctx.shadowColor = player.color;
    ctx.shadowBlur = 14;
    ctx.fillRect(player.x, player.y, player.size, player.size);

    // Cube eye
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#020617';
    const eyeY = player.gravityDir === 1 ? player.y + 18 : player.y + 8;
    ctx.fillRect(player.x + 20, eyeY, 8, 8);
  }

  // Shield ring when active
  if (hasShield) {
    ctx.beginPath();
    ctx.arc(player.x + player.size / 2, player.y + player.size / 2, player.size * 0.8, 0, Math.PI * 2);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Particles
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
  });
  ctx.globalAlpha = 1;
}

function gameLoop() {
  if (!gameRunning) return;
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

draw();