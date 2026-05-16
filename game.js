const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const distanceEl = document.getElementById("distance");
const bestEl = document.getElementById("best");
const statusEl = document.getElementById("status");
const restartButton = document.getElementById("restart");

const keys = new Set();
const bestKey = "smooth-rooftop-best";
const gravity = 2100;
const jumpVelocity = -760;
const holdLift = -1120;
const groundBase = 430;

const runner = {
  x: 190,
  y: 0,
  width: 34,
  height: 52,
  vy: 0,
  grounded: false,
  hold: 0
};

let rooftops = [];
let clouds = [];
let particles = [];
let distance = 0;
let speed = 280;
let gameOver = false;
let lastTime = performance.now();

function random(min, max) {
  return min + Math.random() * (max - min);
}

function reset() {
  distance = 0;
  speed = 280;
  gameOver = false;
  rooftops = [];
  particles = [];
  clouds = Array.from({ length: 7 }, () => ({ x: random(0, canvas.width), y: random(40, 160), w: random(70, 150), s: random(10, 28) }));

  let x = -60;
  for (let i = 0; i < 8; i += 1) {
    const width = i === 0 ? 420 : random(160, 300);
    const top = i === 0 ? groundBase : random(320, 440);
    rooftops.push({ x, width, top, color: i % 2 ? "#26394d" : "#2e4e5d" });
    x += width + random(70, 130);
  }

  runner.y = rooftops[0].top - runner.height;
  runner.vy = 0;
  runner.grounded = true;
  runner.hold = 0;
  updateHud();
}

function best() {
  return Number(localStorage.getItem(bestKey) || 0);
}

function updateHud() {
  const meters = Math.floor(distance / 10);
  distanceEl.textContent = `${meters} m`;
  bestEl.textContent = `${Math.max(best(), meters)} m`;
  statusEl.textContent = gameOver ? "Fell!" : "Run";
}

function saveBest() {
  const meters = Math.floor(distance / 10);
  if (meters > best()) localStorage.setItem(bestKey, String(meters));
}

function queueJump() {
  if (gameOver) {
    reset();
    return;
  }
  if (!runner.grounded) return;
  runner.vy = jumpVelocity;
  runner.grounded = false;
  runner.hold = 0.16;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function update(dt) {
  if (gameOver) return;

  speed = 280 + Math.min(distance * 0.02, 180);
  const dx = speed * dt;
  distance += dx;

  for (const roof of rooftops) roof.x -= dx;
  for (const cloud of clouds) {
    cloud.x -= cloud.s * dt;
    if (cloud.x + cloud.w < 0) cloud.x = canvas.width + random(20, 120);
  }

  if (rooftops[0].x + rooftops[0].width < -80) {
    rooftops.shift();
    const last = rooftops[rooftops.length - 1];
    rooftops.push({
      x: last.x + last.width + random(72, 145),
      width: random(150, 295),
      top: Math.max(300, Math.min(445, last.top + random(-85, 85))),
      color: Math.random() > 0.5 ? "#26394d" : "#2e4e5d"
    });
  }

  if ((keys.has("Space") || keys.has("KeyW") || keys.has("ArrowUp")) && runner.hold > 0 && runner.vy < 0) {
    runner.vy += holdLift * dt;
    runner.hold -= dt;
  }

  const previousBottom = runner.y + runner.height;
  runner.vy += gravity * dt;
  runner.y += runner.vy * dt;
  runner.grounded = false;

  const feet = { x: runner.x + 4, y: runner.y + runner.height - 2, width: runner.width - 8, height: 8 };
  for (const roof of rooftops) {
    if (rectsOverlap(feet, { x: roof.x, y: roof.top, width: roof.width, height: 18 }) && previousBottom <= roof.top + 12 && runner.vy >= 0) {
      runner.y = roof.top - runner.height;
      runner.vy = 0;
      runner.grounded = true;
    }
  }

  if (runner.y > canvas.height + 100) {
    gameOver = true;
    saveBest();
  }
  updateHud();
}

function drawRunner() {
  const x = runner.x;
  const y = runner.y;
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.beginPath();
  ctx.ellipse(x + 17, y + runner.height + 8, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2f7bff";
  ctx.fillRect(x + 6, y + 20, 22, 28);
  ctx.fillStyle = "#d6a072";
  ctx.fillRect(x + 8, y + 4, 18, 18);
  ctx.fillStyle = "#2b1d16";
  ctx.fillRect(x + 6, y, 22, 8);
  ctx.fillStyle = "#151a24";
  ctx.fillRect(x + 7, y + 46, 7, 12);
  ctx.fillRect(x + 22, y + 46, 7, 12);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#75c9ff");
  sky.addColorStop(1, "#1c2a45");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const cloud of clouds) {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(cloud.x, cloud.y, cloud.w, 18);
    ctx.fillRect(cloud.x + 20, cloud.y - 12, cloud.w * 0.45, 18);
  }

  for (const roof of rooftops) {
    ctx.fillStyle = roof.color;
    ctx.fillRect(roof.x, roof.top, roof.width, canvas.height - roof.top);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(roof.x, roof.top, roof.width, 8);
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    for (let x = roof.x + 18; x < roof.x + roof.width - 20; x += 36) {
      ctx.fillRect(x, roof.top + 36, 14, 20);
      ctx.fillRect(x, roof.top + 78, 14, 20);
    }
  }

  drawRunner();

  if (gameOver) {
    ctx.fillStyle = "rgba(0,0,0,0.58)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 50px monospace";
    ctx.textAlign = "center";
    ctx.fillText("FELL!", canvas.width / 2, 230);
    ctx.font = "900 22px monospace";
    ctx.fillText("Press Space to restart", canvas.width / 2, 278);
  }
}

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

restartButton.addEventListener("click", reset);
window.addEventListener("keydown", (event) => {
  if (["Space", "ArrowUp"].includes(event.code)) event.preventDefault();
  if (!keys.has(event.code) && ["Space", "KeyW", "ArrowUp"].includes(event.code)) queueJump();
  keys.add(event.code);
});
window.addEventListener("keyup", (event) => keys.delete(event.code));
canvas.addEventListener("pointerdown", queueJump);

reset();
requestAnimationFrame(loop);
