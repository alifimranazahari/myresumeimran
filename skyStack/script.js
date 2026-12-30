const c = document.getElementById('c'), x = c.getContext('2d');
const H = 34, BASE = 470;
let state = 'start', blocks, falling, bits, moving, dir, camera, combo, last = 0, endAt = 0, best = 0;
try { best = Number(localStorage.getItem('skyStackBest')) || 0; } catch (e) {}

const color = i => `hsl(${(i * 24 + 330) % 360} 90% 62%)`;
const score = () => blocks.length - 1;

function reset() {
  blocks = [{ x: 310, w: 280 }];
  falling = []; bits = []; camera = 0; combo = 0; dir = 1;
  next();
}

// New block slides in from alternate sides
function next() {
  const w = blocks[blocks.length - 1].w;
  dir = blocks.length % 2 ? 1 : -1;
  moving = { x: dir === 1 ? 0 : 900 - w, w };
}

function tap() {
  if (state !== 'play') {
    if (performance.now() - endAt < 600) return;
    reset(); state = 'play'; return;
  }
  const top = blocks[blocks.length - 1];
  const y = BASE - blocks.length * H;
  let diff = moving.x - top.x;

  if (Math.abs(diff) >= moving.w) {          // missed completely
    falling.push({ x: moving.x, y, w: moving.w, v: 0, i: blocks.length });
    state = 'over'; endAt = performance.now();
    if (score() > best) {
      best = score();
      try { localStorage.setItem('skyStackBest', best); } catch (e) {}
    }
    return;
  }

  if (Math.abs(diff) < 7) {                  // perfect drop
    diff = 0; combo++;
    if (combo >= 3) moving.w = Math.min(280, moving.w + 14);
    for (let i = 0; i < 30; i++) {
      bits.push({ x: top.x + Math.random() * top.w, y, vx: (Math.random() - .5) * 6,
        vy: -Math.random() * 6, life: 1, i });
    }
    blocks.push({ x: top.x, w: moving.w });
  } else {                                   // cut off the extra part
    combo = 0;
    const w = moving.w - Math.abs(diff);
    falling.push({ x: diff > 0 ? top.x + top.w : moving.x, y, w: Math.abs(diff), v: 0, i: blocks.length });
    blocks.push({ x: diff > 0 ? moving.x : top.x, w });
  }
  next();
}

function update(dt) {
  if (state === 'play') {
    moving.x += dir * Math.min(5 + score() * .18, 11) * dt;
    if (moving.x + moving.w > 900) { moving.x = 900 - moving.w; dir = -1; }
    if (moving.x < 0) { moving.x = 0; dir = 1; }
  }
  const goal = Math.max(0, blocks.length * H - 250);
  camera += (goal - camera) * Math.min(1, .1 * dt);
  falling.forEach(f => { f.v += .6 * dt; f.y += f.v * dt; });
  falling = falling.filter(f => f.y + camera < 600);
  bits.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += .25 * dt; b.life -= .025 * dt; });
  bits = bits.filter(b => b.life > 0);
}

function block(bx, by, w, i) {
  x.fillStyle = color(i);
  x.fillRect(bx, by, w, H);
  x.strokeStyle = '#161032'; x.lineWidth = 3;
  x.strokeRect(bx, by, w, H);
}

function text(t, ty, size, fill = '#fff') {
  x.font = `800 ${size}px sans-serif`;
  x.fillStyle = fill; x.textAlign = 'center';
  x.fillText(t, 450, ty);
}

function draw() {
  const sky = x.createLinearGradient(0, 0, 0, 506);
  sky.addColorStop(0, `hsl(${(235 + score() * 4) % 360} 60% 18%)`);
  sky.addColorStop(1, `hsl(${(280 + score() * 4) % 360} 60% 45%)`);
  x.fillStyle = sky;
  x.fillRect(0, 0, 900, 506);

  x.save();
  x.translate(0, camera);
  blocks.forEach((b, i) => block(b.x, BASE - i * H, b.w, i));
  falling.forEach(f => block(f.x, f.y, f.w, f.i));
  if (state === 'play') block(moving.x, BASE - blocks.length * H, moving.w, blocks.length);
  bits.forEach(b => {
    x.globalAlpha = Math.max(0, b.life);
    x.fillStyle = color(b.i); x.fillRect(b.x, b.y, 7, 7);
  });
  x.globalAlpha = 1;
  x.restore();

  if (state === 'play') {
    text(score(), 70, 54);
    if (combo > 0) text(`PERFECT x${combo}`, 110, 26, '#ffd60a');
    return;
  }
  x.fillStyle = 'rgba(22,16,50,.8)'; x.fillRect(0, 0, 900, 506);
  text(state === 'over' ? 'TOWER FELL!' : 'SKY STACK', 180, 60, '#ff6bb5');
  text(state === 'over' ? `Height ${score()}  |  Best ${best}` : 'Stack the blocks as high as you can', 260, 26);
  text('Click, tap or press SPACE', 330, 24, '#35e08a');
}

function loop(now) {
  const dt = Math.min((now - last) / 16.67, 3) || 1;
  last = now;
  update(dt); draw();
  requestAnimationFrame(loop);
}

c.addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) tap(); }
});

reset();
requestAnimationFrame(loop);