const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const waveEl = document.getElementById('wave');
const comboEl = document.getElementById('combo');
const hpBar = document.getElementById('hp-bar');
const empBar = document.getElementById('emp-bar');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreEl = document.getElementById('finalScore');
const finalWaveEl = document.getElementById('finalWave');
const highScoreEl = document.getElementById('highScore');

// --- Web Audio API Synth SFX (Zero MP3 needed!) ---
let audioCtx = null;
function playSound(type) {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;

  if (type === 'shoot') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.06);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.start(now);
    osc.stop(now + 0.06);
  } else if (type === 'explode') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.16);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.start(now);
    osc.stop(now + 0.16);
  } else if (type === 'dash') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.12);
  } else if (type === 'emp') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.45);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.start(now);
    osc.stop(now + 0.45);
  } else if (type === 'hit') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.linearRampToValueAtTime(60, now + 0.14);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.start(now);
    osc.stop(now + 0.14);
  }
}

// --- Game State ---
let gameRunning = false;
let score = 0;
let highScore = Number(localStorage.getItem('cyberArenaHighScore')) || 0;
let wave = 1;
let combo = 1;
let comboTimer = 0;
let empEnergy = 0;
let shake = 0;
let frameCount = 0;
let waveKills = 0;
let waveTarget = 12;

const keys = {};
const mouse = { x: canvas.width / 2, y: canvas.height / 2 };

let player, bullets, enemies, particles, texts, shockwaves, trails, pickups;

function resetState() {
  score = 0;
  wave = 1;
  combo = 1;
  comboTimer = 0;
  empEnergy = 35;
  shake = 0;
  frameCount = 0;
  waveKills = 0;
  waveTarget = 12;

  player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    r: 16,
    speed: 4.8,
    hp: 100,
    maxHp: 100,
    angle: 0,
    dashCd: 0,
    dashTime: 0,
    dashVx: 0,
    dashVy: 0,
    invuln: 0
  };

  bullets = [];
  enemies = [];
  particles = [];
  texts = [];
  shockwaves = [];
  trails = [];
  pickups = [];
}

function startGame() {
  resetState();
  gameRunning = true;
  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  updateHUD();
  requestAnimationFrame(gameLoop);
}

// --- Controls ---
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space' && gameRunning) {
    e.preventDefault();
    triggerDash();
  }
  if ((e.code === 'KeyE' || e.code === 'KeyQ') && gameRunning) {
    triggerEMP();
  }
});
window.addEventListener('keyup', (e) => (keys[e.code] = false));

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
  mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (gameRunning) triggerEMP();
});

function triggerDash() {
  if (player.dashCd > 0) return;
  let dx = 0, dy = 0;
  if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

  if (dx === 0 && dy === 0) {
    dx = Math.cos(player.angle);
    dy = Math.sin(player.angle);
  } else {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
  }

  player.dashVx = dx * 14;
  player.dashVy = dy * 14;
  player.dashTime = 12;
  player.dashCd = 55;
  player.invuln = 18;
  shake = Math.max(shake, 4);
  playSound('dash');
  spawnParticles(player.x, player.y, '#00f0ff', 10);
}

function triggerEMP() {
  if (empEnergy < 100) return;
  empEnergy = 0;
  shake = 18;
  playSound('emp');
  shockwaves.push({ x: player.x, y: player.y, r: 10, maxR: 460, alpha: 1 });
  addText(player.x, player.y - 30, 'EMP OVERDRIVE!', '#00f0ff', 1.4);

  for (let i = enemies.length - 1; i >= 0; i--) {
    const en = enemies[i];
    if (Math.hypot(en.x - player.x, en.y - player.y) < 460) {
      damageEnemy(en, i, 999);
    }
  }
  updateHUD();
}

function spawnParticles(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = Math.random() * 5.5 + 1.5;
    particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 1,
      size: Math.random() * 4 + 2,
      color
    });
  }
}

function addText(x, y, text, color, scale = 1) {
  texts.push({ x, y, text, color, life: 1, scale });
}

function spawnEnemy() {
  const side = Math.floor(Math.random() * 4);
  let x, y;
  if (side === 0) { x = Math.random() * canvas.width; y = -30; }
  else if (side === 1) { x = canvas.width + 30; y = Math.random() * canvas.height; }
  else if (side === 2) { x = Math.random() * canvas.width; y = canvas.height + 30; }
  else { x = -30; y = Math.random() * canvas.height; }

  const roll = Math.random();
  let type = 'chaser';
  let r = 16, hp = 2 + Math.floor(wave * 0.4), spd = 1.9 + wave * 0.12, color = '#ff2a85';

  if (roll > 0.78 && wave >= 2) {
    type = 'tank';
    r = 25;
    hp = 6 + wave * 1.2;
    spd = 1.15 + wave * 0.06;
    color = '#a855f7';
  } else if (roll < 0.25 && wave >= 2) {
    type = 'runner';
    r = 12;
    hp = 1 + Math.floor(wave * 0.2);
    spd = 3.1 + wave * 0.14;
    color = '#facc15';
  }

  enemies.push({ x, y, r, hp, maxHp: hp, speed: spd, color, type });
}

function damageEnemy(en, index, dmg) {
  en.hp -= dmg;
  if (en.hp <= 0) {
    enemies.splice(index, 1);
    playSound('explode');
    spawnParticles(en.x, en.y, en.color, 18);
    shake = Math.max(shake, en.type === 'tank' ? 8 : 4);

    combo = Math.min(12, combo + 1);
    comboTimer = 150;
    const pts = (en.type === 'tank' ? 50 : en.type === 'runner' ? 30 : 20) * combo;
    score += pts;
    empEnergy = Math.min(100, empEnergy + (en.type === 'tank' ? 14 : 6));
    waveKills++;

    addText(en.x, en.y, `+${pts}`, en.color, 1);

    // Chance to drop Health Pickup
    if (Math.random() < 0.12 && player.hp < player.maxHp) {
      pickups.push({ x: en.x, y: en.y, r: 9, life: 450 });
    }

    // Advance Wave
    if (waveKills >= waveTarget) {
      wave++;
      waveKills = 0;
      waveTarget = Math.floor(waveTarget * 1.35) + 4;
      addText(canvas.width / 2, canvas.height / 2 - 40, `WAVE ${wave}!`, '#facc15', 1.8);
      empEnergy = Math.min(100, empEnergy + 25);
    }
  }
}

function updateHUD() {
  scoreEl.textContent = score;
  waveEl.textContent = wave;
  comboEl.textContent = `x${combo}`;
  hpBar.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  empBar.style.width = `${empEnergy}%`;
}

function gameOver() {
  gameRunning = false;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('cyberArenaHighScore', highScore);
  }
  finalScoreEl.textContent = score;
  finalWaveEl.textContent = wave;
  highScoreEl.textContent = highScore;
  gameOverScreen.classList.remove('hidden');
}

function update() {
  frameCount++;
  if (shake > 0) shake *= 0.86;
  if (comboTimer > 0) {
    comboTimer--;
    if (comboTimer === 0) combo = 1;
  }

  // Player Movement
  if (player.dashCd > 0) player.dashCd--;
  if (player.invuln > 0) player.invuln--;

  if (player.dashTime > 0) {
    player.dashTime--;
    player.x += player.dashVx;
    player.y += player.dashVy;
    trails.push({ x: player.x, y: player.y, r: player.r, alpha: 0.6 });
  } else {
    let dx = 0, dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      player.x += (dx / len) * player.speed;
      player.y += (dy / len) * player.speed;
    }
  }

  player.x = Math.max(player.r, Math.min(canvas.width - player.r, player.x));
  player.y = Math.max(player.r, Math.min(canvas.height - player.r, player.y));
  player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

  // Auto-fire
  const fireRate = Math.max(6, 11 - Math.floor(wave / 3));
  if (frameCount % fireRate === 0) {
    bullets.push({
      x: player.x + Math.cos(player.angle) * 20,
      y: player.y + Math.sin(player.angle) * 20,
      vx: Math.cos(player.angle) * 12,
      vy: Math.sin(player.angle) * 12,
      r: 5
    });
    playSound('shoot');
  }

  // Spawn enemies
  const spawnRate = Math.max(18, 52 - wave * 3.5);
  if (frameCount % Math.floor(spawnRate) === 0) {
    spawnEnemy();
  }

  // Update bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    if (b.x < -20 || b.x > canvas.width + 20 || b.y < -20 || b.y > canvas.height + 20) {
      bullets.splice(i, 1);
      continue;
    }
    for (let j = enemies.length - 1; j >= 0; j--) {
      const en = enemies[j];
      if (Math.hypot(b.x - en.x, b.y - en.y) < b.r + en.r) {
        bullets.splice(i, 1);
        damageEnemy(en, j, 1);
        spawnParticles(b.x, b.y, '#00f0ff', 4);
        break;
      }
    }
  }

  // Update enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    const en = enemies[i];
    const ang = Math.atan2(player.y - en.y, player.x - en.x);
    en.x += Math.cos(ang) * en.speed;
    en.y += Math.sin(ang) * en.speed;

    if (Math.hypot(player.x - en.x, player.y - en.y) < player.r + en.r && player.invuln <= 0) {
      player.hp -= en.type === 'tank' ? 22 : 14;
      player.invuln = 35;
      shake = 12;
      playSound('hit');
      spawnParticles(player.x, player.y, '#ef4444', 16);
      combo = 1;
      if (player.hp <= 0) {
        updateHUD();
        gameOver();
        return;
      }
    }
  }

  // Update pickups
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.life--;
    if (Math.hypot(player.x - p.x, player.y - p.y) < player.r + p.r + 12) {
      player.hp = Math.min(player.maxHp, player.hp + 20);
      addText(p.x, p.y, '+20 HP', '#22c55e', 1.1);
      pickups.splice(i, 1);
      continue;
    }
    if (p.life <= 0) pickups.splice(i, 1);
  }

  // Update effects
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.032;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i];
    t.y -= 1;
    t.life -= 0.025;
    if (t.life <= 0) texts.splice(i, 1);
  }
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.r += 22;
    sw.alpha -= 0.045;
    if (sw.alpha <= 0) shockwaves.splice(i, 1);
  }
  for (let i = trails.length - 1; i >= 0; i--) {
    trails[i].alpha -= 0.08;
    if (trails[i].alpha <= 0) trails.splice(i, 1);
  }

  updateHUD();
}

function drawGrid() {
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.07)';
  ctx.lineWidth = 1;
  const size = 50;
  for (let x = 0; x < canvas.width; x += size) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += size) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function draw() {
  ctx.save();
  if (shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  ctx.fillStyle = '#03050c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // Shockwaves
  shockwaves.forEach(sw => {
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 240, 255, ${sw.alpha})`;
    ctx.lineWidth = 6;
    ctx.stroke();
  });

  // Pickups
  pickups.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e';
    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  // Dash trails
  trails.forEach(tr => {
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 240, 255, ${tr.alpha * 0.4})`;
    ctx.fill();
  });

  // Bullets
  bullets.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  // Enemies
  enemies.forEach(en => {
    ctx.fillStyle = en.color;
    ctx.shadowColor = en.color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    if (en.type === 'tank') {
      ctx.rect(en.x - en.r, en.y - en.r, en.r * 2, en.r * 2);
    } else if (en.type === 'runner') {
      ctx.moveTo(en.x, en.y - en.r);
      ctx.lineTo(en.x + en.r, en.y + en.r);
      ctx.lineTo(en.x - en.r, en.y + en.r);
      ctx.closePath();
    } else {
      ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
    }
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  // Player
  if (player.invuln % 6 < 3) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-14, -12);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Particles
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1;

  // Floating texts
  texts.forEach(t => {
    ctx.globalAlpha = Math.max(0, t.life);
    ctx.fillStyle = t.color;
    ctx.font = `900 ${Math.floor(15 * t.scale)}px 'Segoe UI', sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(t.text, t.x, t.y);
  });
  ctx.globalAlpha = 1;

  ctx.restore();
}

function gameLoop() {
  if (!gameRunning) return;
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// Initial background draw
resetState();
draw();