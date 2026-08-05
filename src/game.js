const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const scoreEl = document.querySelector('#score');
const livesEl = document.querySelector('#lives');
const levelEl = document.querySelector('#level');
const bestEl = document.querySelector('#best');
const questEl = document.querySelector('#quest');
const shieldEl = document.querySelector('#shield');
const messageEl = document.querySelector('#message');
const startButton = document.querySelector('#start');
const pauseButton = document.querySelector('#pause');
const leftButton = document.querySelector('#left');
const rightButton = document.querySelector('#right');

const storageKey = 'lilithKingdomBestScore';
const getBestScore = () => Number.parseInt(localStorage.getItem(storageKey) || '0', 10);
const saveBestScore = (score) => localStorage.setItem(storageKey, String(Math.max(score, getBestScore())));

const state = {
  running: false,
  paused: false,
  score: 0,
  lives: 3,
  level: 1,
  shield: 0,
  speed: 2.4,
  keys: new Set(),
  lilith: { x: 195, y: 560, width: 46, height: 58 },
  falling: [],
  sparkles: [],
  lastSpawn: 0,
  lastTime: 0,
};

const lanes = [58, 126, 195, 264, 332];
const rand = (min, max) => Math.random() * (max - min) + min;

function resetGame() {
  state.running = true;
  state.paused = false;
  state.score = 0;
  state.lives = 3;
  state.level = 1;
  state.shield = 0;
  state.speed = 2.4;
  state.lilith.x = 195;
  state.falling = [];
  state.sparkles = [];
  state.lastSpawn = 0;
  state.lastTime = performance.now();
  messageEl.textContent = 'Collect crystals. Dodge shadow bats. Shields block one hit!';
  startButton.textContent = 'Restart';
  pauseButton.textContent = 'Pause';
  updateHud();
  requestAnimationFrame(loop);
}

function updateHud() {
  scoreEl.textContent = state.score;
  livesEl.textContent = state.lives;
  levelEl.textContent = state.level;
  bestEl.textContent = Math.max(state.score, getBestScore());
  questEl.textContent = `Collect ${state.level * 10} crystals`;
  shieldEl.textContent = state.shield > 0 ? 'On' : 'Off';
}

function addSparkle(x, y, color) {
  for (let i = 0; i < 10; i += 1) {
    state.sparkles.push({ x, y, color, vx: rand(-2, 2), vy: rand(-2.4, 0.8), life: rand(22, 38) });
  }
}

function spawnItem(time) {
  if (time - state.lastSpawn < Math.max(360, 920 - state.score * 10 - state.level * 45)) return;
  const roll = Math.random();
  const type = roll > 0.82 ? 'shield' : roll > 0.34 ? 'crystal' : 'bat';
  state.falling.push({
    type,
    x: lanes[Math.floor(Math.random() * lanes.length)],
    y: -30,
    size: type === 'bat' ? 34 : 24,
    drift: rand(-0.28, 0.28),
  });
  state.lastSpawn = time;
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#24124b');
  gradient.addColorStop(0.58, '#120724');
  gradient.addColorStop(1, '#07030f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255, 233, 170, 0.86)';
  ctx.beginPath();
  ctx.arc(318, 72, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#24124b';
  ctx.beginPath();
  ctx.arc(300, 60, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 34; i += 1) {
    const x = (i * 97) % canvas.width;
    const y = (i * 53) % 300;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#221035';
  [0, 70, 150, 245, 330].forEach((x, index) => {
    const top = 385 - (index % 2) * 36;
    ctx.fillRect(x, top, 64, canvas.height - top);
    ctx.beginPath();
    ctx.moveTo(x - 5, top);
    ctx.lineTo(x + 32, top - 46);
    ctx.lineTo(x + 69, top);
    ctx.closePath();
    ctx.fill();
  });
}

function drawLilith() {
  const { x, y } = state.lilith;
  ctx.save();
  ctx.translate(x, y);

  if (state.shield > 0) {
    ctx.strokeStyle = 'rgba(131, 247, 255, 0.82)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 3, 38, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255, 63, 203, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 42, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5f36d7';
  ctx.beginPath();
  ctx.moveTo(-23, 24);
  ctx.quadraticCurveTo(0, -16, 23, 24);
  ctx.lineTo(15, 47);
  ctx.lineTo(-15, 47);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f4c4aa';
  ctx.beginPath();
  ctx.arc(0, -8, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#21102d';
  ctx.beginPath();
  ctx.arc(-11, -14, 12, Math.PI * 0.7, Math.PI * 1.9);
  ctx.arc(11, -14, 12, Math.PI * 1.1, Math.PI * 0.3);
  ctx.fill();

  ctx.fillStyle = '#fff2a3';
  ctx.beginPath();
  ctx.moveTo(-16, -24);
  ctx.lineTo(-8, -38);
  ctx.lineTo(0, -25);
  ctx.lineTo(8, -38);
  ctx.lineTo(16, -24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2f1645';
  ctx.fillRect(-6, -8, 4, 4);
  ctx.fillRect(6, -8, 4, 4);
  ctx.restore();
}

function drawItem(item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  if (item.type === 'crystal') {
    ctx.fillStyle = '#83f7ff';
    ctx.beginPath();
    ctx.moveTo(0, -item.size);
    ctx.lineTo(item.size * 0.65, 0);
    ctx.lineTo(0, item.size);
    ctx.lineTo(-item.size * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  } else if (item.type === 'shield') {
    ctx.fillStyle = '#fff2a3';
    ctx.beginPath();
    ctx.arc(0, 0, item.size * 0.74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#83f7ff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#5f36d7';
    ctx.fillText('✦', -6, 6);
  } else {
    ctx.fillStyle = '#100616';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(-26, -20, -32, 6);
    ctx.moveTo(8, 0);
    ctx.quadraticCurveTo(26, -20, 32, 6);
    ctx.fill();
    ctx.strokeStyle = '#ff6fe6';
    ctx.stroke();
  }
  ctx.restore();
}

function drawSparkles() {
  state.sparkles.forEach((sparkle) => {
    ctx.fillStyle = sparkle.color;
    ctx.globalAlpha = Math.max(0, sparkle.life / 38);
    ctx.fillRect(sparkle.x, sparkle.y, 3, 3);
  });
  ctx.globalAlpha = 1;
}

function collides(item) {
  const hero = state.lilith;
  return Math.abs(item.x - hero.x) < hero.width / 2 + item.size / 2 && Math.abs(item.y - hero.y) < hero.height / 2 + item.size / 2;
}

function levelUpIfNeeded() {
  const nextLevel = Math.floor(state.score / 10) + 1;
  if (nextLevel > state.level) {
    state.level = nextLevel;
    state.speed += 0.35;
    state.lives = Math.min(5, state.lives + 1);
    messageEl.textContent = `Level ${state.level}! Lilith gained a heart.`;
    addSparkle(state.lilith.x, state.lilith.y - 20, '#fff2a3');
  }
}

function collectItem(item) {
  if (item.type === 'crystal') {
    state.score += 1;
    messageEl.textContent = 'Moon crystal claimed!';
    addSparkle(item.x, item.y, '#83f7ff');
    levelUpIfNeeded();
    saveBestScore(state.score);
  } else if (item.type === 'shield') {
    state.shield = 1;
    messageEl.textContent = 'Royal moon shield equipped!';
    addSparkle(item.x, item.y, '#fff2a3');
  } else if (state.shield > 0) {
    state.shield = 0;
    messageEl.textContent = 'The shield shattered and blocked a shadow bat!';
    addSparkle(item.x, item.y, '#ff6fe6');
  } else {
    state.lives -= 1;
    messageEl.textContent = state.lives > 0 ? 'A shadow bat scratched the royal cape!' : 'The bats overran the moon gate. Try again!';
  }
  updateHud();
}

function update(delta, time) {
  if (state.paused) return;
  spawnItem(time);
  const move = (state.keys.has('ArrowRight') ? 1 : 0) - (state.keys.has('ArrowLeft') ? 1 : 0);
  state.lilith.x = Math.max(26, Math.min(canvas.width - 26, state.lilith.x + move * delta * 0.34));

  state.falling.forEach((item) => {
    item.y += (state.speed + state.score * 0.035) * delta * 0.06;
    item.x += item.drift * delta * 0.06;
  });

  state.sparkles.forEach((sparkle) => {
    sparkle.x += sparkle.vx;
    sparkle.y += sparkle.vy;
    sparkle.vy += 0.08;
    sparkle.life -= 1;
  });
  state.sparkles = state.sparkles.filter((sparkle) => sparkle.life > 0);

  state.falling = state.falling.filter((item) => {
    if (collides(item)) {
      collectItem(item);
      return false;
    }
    return item.y < canvas.height + 40;
  });

  if (state.lives <= 0) {
    state.running = false;
    saveBestScore(state.score);
  }
}

function renderOverlay(title, subtitle) {
  ctx.fillStyle = 'rgba(8, 4, 20, 0.62)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff6ff';
  ctx.font = '800 28px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(title, canvas.width / 2, 292);
  ctx.font = '600 15px system-ui';
  ctx.fillText(subtitle, canvas.width / 2, 324);
}

function render() {
  drawBackground();
  state.falling.forEach(drawItem);
  drawSparkles();
  drawLilith();
  if (state.paused) renderOverlay('Moon Pause', 'Tap Resume when the kingdom calls again');
  else if (!state.running) renderOverlay(state.score ? 'Kingdom Saved?' : 'Ready, Princess?', 'Tap Start to play Lilith\'s moonlit quest');
}

function loop(time) {
  const delta = Math.min(32, time - state.lastTime);
  state.lastTime = time;
  if (state.running) update(delta, time);
  render();
  if (state.running) requestAnimationFrame(loop);
}

function setDirection(direction, active) {
  const key = direction < 0 ? 'ArrowLeft' : 'ArrowRight';
  if (active) state.keys.add(key);
  else state.keys.delete(key);
}

function togglePause() {
  if (!state.running) return;
  state.paused = !state.paused;
  pauseButton.textContent = state.paused ? 'Resume' : 'Pause';
  messageEl.textContent = state.paused ? 'Paused at the moon gate.' : 'Back to the crystal chase!';
  state.lastTime = performance.now();
  if (!state.paused) requestAnimationFrame(loop);
}

startButton.addEventListener('click', resetGame);
pauseButton.addEventListener('click', togglePause);
window.addEventListener('keydown', (event) => {
  if (event.key === ' ') togglePause();
  state.keys.add(event.key);
});
window.addEventListener('keyup', (event) => state.keys.delete(event.key));

leftButton.addEventListener('pointerdown', () => setDirection(-1, true));
leftButton.addEventListener('pointerup', () => setDirection(-1, false));
leftButton.addEventListener('pointerleave', () => setDirection(-1, false));
rightButton.addEventListener('pointerdown', () => setDirection(1, true));
rightButton.addEventListener('pointerup', () => setDirection(1, false));
rightButton.addEventListener('pointerleave', () => setDirection(1, false));

canvas.addEventListener('pointermove', (event) => {
  if (!state.running || event.pressure === 0) return;
  const rect = canvas.getBoundingClientRect();
  state.lilith.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
});

updateHud();
render();
