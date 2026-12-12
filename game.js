// Space Invaders - vanilla canvas game.

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;

const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const levelEl = document.getElementById("level");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startBtn = document.getElementById("start-btn");

const COLS = 11;
const ROWS = 5;
const ALIEN_W = 32;
const ALIEN_H = 22;
const ALIEN_GAP_X = 16;
const ALIEN_GAP_Y = 14;
const PLAYER_W = 44;
const PLAYER_H = 18;
const PLAYER_Y = H - 50;
const BULLET_W = 3;
const BULLET_H = 12;

const keys = new Set();
window.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "Space", "KeyP"].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (e.code === "KeyP" && state.running) state.paused = !state.paused;
});
window.addEventListener("keyup", (e) => keys.delete(e.code));

const state = {
    running: false,
    paused: false,
    over: false,
    score: 0,
    lives: 3,
    level: 1,
    player: null,
    aliens: [],
    bullets: [],
    bombs: [],
    particles: [],
    dir: 1,
    stepTimer: 0,
    stepInterval: 650,
    shootCooldown: 0,
    bombTimer: 0,
    stars: [],
};

function initStars() {
    state.stars = [];
    for (let i = 0; i < 80; i++) {
        state.stars.push({
            x: Math.random() * W,
            y: Math.random() * H,
            s: Math.random() * 1.5 + 0.3,
        });
    }
}

function resetAliens() {
    state.aliens = [];
    const startX = 80;
    const startY = 70;
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            state.aliens.push({
                x: startX + c * (ALIEN_W + ALIEN_GAP_X),
                y: startY + r * (ALIEN_H + ALIEN_GAP_Y),
                row: r,
                alive: true,
                frame: 0,
            });
        }
    }
    state.dir = 1;
    state.stepInterval = Math.max(120, 650 - (state.level - 1) * 80);
    state.stepTimer = 0;
    state.bombTimer = 0;
}

function startGame() {
    state.running = true;
    state.paused = false;
    state.over = false;
    state.score = 0;
    state.lives = 3;
    state.level = 1;
    state.bullets = [];
    state.bombs = [];
    state.particles = [];
    state.player = { x: W / 2 - PLAYER_W / 2, y: PLAYER_Y };
    initStars();
    resetAliens();
    updateHud();
    overlay.classList.add("hidden");
}

function updateHud() {
    scoreEl.textContent = state.score;
    livesEl.textContent = state.lives;
    levelEl.textContent = state.level;
}

function nextLevel() {
    state.level++;
    state.bullets = [];
    state.bombs = [];
    resetAliens();
    updateHud();
}

function endGame(won) {
    state.running = false;
    state.over = true;
    overlayTitle.textContent = won ? "YOU WIN" : "GAME OVER";
    overlayText.textContent = `Final score: ${state.score}`;
    startBtn.textContent = "PLAY AGAIN";
    overlay.classList.remove("hidden");
}

function spawnParticles(x, y, color) {
    for (let i = 0; i < 14; i++) {
        state.particles.push({
            x, y,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            life: 30,
            color,
        });
    }
}

function updatePlayer(dt) {
    const speed = 0.35 * dt;
    if (keys.has("ArrowLeft")) state.player.x -= speed;
    if (keys.has("ArrowRight")) state.player.x += speed;
    state.player.x = Math.max(10, Math.min(W - PLAYER_W - 10, state.player.x));

    state.shootCooldown -= dt;
    if (keys.has("Space") && state.shootCooldown <= 0) {
        state.bullets.push({
            x: state.player.x + PLAYER_W / 2 - BULLET_W / 2,
            y: state.player.y - BULLET_H,
        });
        state.shootCooldown = 380;
    }
}

function updateBullets(dt) {
    const speed = 0.7 * dt;
    for (const b of state.bullets) b.y -= speed;
    state.bullets = state.bullets.filter((b) => b.y + BULLET_H > 0);
}

function updateBombs(dt) {
    const speed = 0.22 * dt;
    for (const b of state.bombs) b.y += speed;
    state.bombs = state.bombs.filter((b) => b.y < H);
}

function updateAliens(dt) {
    state.stepTimer += dt;
    if (state.stepTimer < state.stepInterval) return;
    state.stepTimer = 0;

    const alive = state.aliens.filter((a) => a.alive);
    if (alive.length === 0) {
        nextLevel();
        return;
    }

    // Speed up as aliens die.
    const liveRatio = alive.length / (COLS * ROWS);
    const dynamicStep = Math.max(90, state.stepInterval * (0.3 + 0.7 * liveRatio));
    state.stepInterval = dynamicStep;

    let minX = Infinity, maxX = -Infinity;
    for (const a of alive) {
        if (a.x < minX) minX = a.x;
        if (a.x + ALIEN_W > maxX) maxX = a.x + ALIEN_W;
    }

    const stepX = 12;
    const stepY = 18;
    let drop = false;
    if (state.dir === 1 && maxX + stepX > W - 10) drop = true;
    else if (state.dir === -1 && minX - stepX < 10) drop = true;

    for (const a of state.aliens) {
        if (!a.alive) continue;
        if (drop) a.y += stepY;
        else a.x += stepX * state.dir;
        a.frame = 1 - a.frame;
    }
    if (drop) state.dir *= -1;

    // Check if aliens reached the player.
    for (const a of alive) {
        if (a.y + ALIEN_H >= state.player.y) {
            endGame(false);
            return;
        }
    }
}

function updateAlienFire(dt) {
    state.bombTimer -= dt;
    if (state.bombTimer > 0) return;
    const interval = Math.max(260, 1200 - state.level * 120);
    state.bombTimer = interval * (0.6 + Math.random() * 0.8);

    // Shooters are the lowest alien in each column.
    const bottoms = new Map();
    for (const a of state.aliens) {
        if (!a.alive) continue;
        const col = Math.round((a.x - 80) / (ALIEN_W + ALIEN_GAP_X));
        const cur = bottoms.get(col);
        if (!cur || a.y > cur.y) bottoms.set(col, a);
    }
    const shooters = Array.from(bottoms.values());
    if (shooters.length === 0) return;
    const shooter = shooters[Math.floor(Math.random() * shooters.length)];
    state.bombs.push({
        x: shooter.x + ALIEN_W / 2 - BULLET_W / 2,
        y: shooter.y + ALIEN_H,
    });
}

function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function checkCollisions() {
    // Player bullets vs aliens.
    for (const bullet of state.bullets) {
        const br = { x: bullet.x, y: bullet.y, w: BULLET_W, h: BULLET_H };
        for (const a of state.aliens) {
            if (!a.alive) continue;
            const ar = { x: a.x, y: a.y, w: ALIEN_W, h: ALIEN_H };
            if (rectsOverlap(br, ar)) {
                a.alive = false;
                bullet.dead = true;
                state.score += 10 * (ROWS - a.row);
                spawnParticles(a.x + ALIEN_W / 2, a.y + ALIEN_H / 2, "#0f0");
                updateHud();
                break;
            }
        }
    }
    state.bullets = state.bullets.filter((b) => !b.dead);

    // Bombs vs player.
    const pr = { x: state.player.x, y: state.player.y, w: PLAYER_W, h: PLAYER_H };
    for (const bomb of state.bombs) {
        const br = { x: bomb.x, y: bomb.y, w: BULLET_W, h: BULLET_H };
        if (rectsOverlap(br, pr)) {
            bomb.dead = true;
            state.lives--;
            spawnParticles(state.player.x + PLAYER_W / 2, state.player.y + PLAYER_H / 2, "#f44");
            updateHud();
            if (state.lives <= 0) {
                endGame(false);
                return;
            }
        }
    }
    state.bombs = state.bombs.filter((b) => !b.dead);
}

function updateParticles(dt) {
    for (const p of state.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= dt * 0.06;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
}

function updateStars(dt) {
    for (const s of state.stars) {
        s.y += s.s * 0.03 * dt;
        if (s.y > H) {
            s.y = 0;
            s.x = Math.random() * W;
        }
    }
}

function drawStars() {
    ctx.fillStyle = "#fff";
    for (const s of state.stars) {
        ctx.globalAlpha = Math.min(1, s.s / 1.5);
        ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
}

function drawPlayer() {
    const { x, y } = state.player;
    ctx.fillStyle = "#0f0";
    // Base.
    ctx.fillRect(x, y + 10, PLAYER_W, 8);
    ctx.fillRect(x + 6, y + 4, PLAYER_W - 12, 6);
    // Cannon.
    ctx.fillRect(x + PLAYER_W / 2 - 2, y, 4, 8);
}

function drawAlien(a) {
    const palette = ["#ff3", "#0ff", "#f0f", "#0f0", "#f80"];
    ctx.fillStyle = palette[a.row % palette.length];
    const px = 4;
    // Simple two-frame invader shape, 8x5 pixel grid.
    const framesByRow = [
        [
            "01000010" +
            "00100100" +
            "01111110" +
            "11011011" +
            "10100101",
            "01000010" +
            "10100101" +
            "11111111" +
            "01011010" +
            "10000001",
        ],
        [
            "00011000" +
            "00111100" +
            "01111110" +
            "11011011" +
            "00100100",
            "00011000" +
            "00111100" +
            "11111111" +
            "10100101" +
            "01000010",
        ],
    ];
    const pair = framesByRow[a.row % framesByRow.length];
    const pattern = pair[a.frame];
    for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 8; c++) {
            if (pattern[r * 8 + c] === "1") {
                ctx.fillRect(a.x + c * px, a.y + r * px, px, px);
            }
        }
    }
}

function drawBullets() {
    ctx.fillStyle = "#fff";
    for (const b of state.bullets) ctx.fillRect(b.x, b.y, BULLET_W, BULLET_H);
    ctx.fillStyle = "#f66";
    for (const b of state.bombs) ctx.fillRect(b.x, b.y, BULLET_W, BULLET_H);
}

function drawParticles() {
    for (const p of state.particles) {
        ctx.globalAlpha = Math.max(0, p.life / 30);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 2, 2);
    }
    ctx.globalAlpha = 1;
}

function drawPauseText() {
    ctx.fillStyle = "#0f0";
    ctx.font = "32px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", W / 2, H / 2);
    ctx.textAlign = "left";
}

function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    drawStars();
    if (!state.running && !state.over) return;
    drawPlayer();
    for (const a of state.aliens) {
        if (a.alive) drawAlien(a);
    }
    drawBullets();
    drawParticles();
    // Ground line.
    ctx.fillStyle = "#0f0";
    ctx.fillRect(0, PLAYER_Y + PLAYER_H + 6, W, 2);
    if (state.paused) drawPauseText();
}

let lastTime = 0;
function loop(ts) {
    const dt = Math.min(50, ts - lastTime || 16);
    lastTime = ts;
    if (state.running && !state.paused && !state.over) {
        updateStars(dt);
        updatePlayer(dt);
        updateBullets(dt);
        updateBombs(dt);
        updateAliens(dt);
        updateAlienFire(dt);
        updateParticles(dt);
        checkCollisions();
    } else {
        updateStars(dt);
    }
    draw();
    requestAnimationFrame(loop);
}

startBtn.addEventListener("click", startGame);
initStars();
draw();
requestAnimationFrame(loop);
