// CS2 Clone — Main Game Engine
'use strict';

// ── Constants ──────────────────────────────────────────────────────────────
const CANVAS_W = 1024;
const CANVAS_H = 768;

const MAX_ROUNDS = 30;
const HALF_ROUNDS = MAX_ROUNDS / 2;
const FREEZE_TIME = 15;     // seconds (buy phase)
const ROUND_END_DELAY = 5;  // seconds after round over

// Economy
const ECON = {
  kill:          300,
  bombPlant:     300,
  bombDefuse:    300,
  roundWin:      3250,
  roundLoss:     [1400, 1900, 2400, 2900, 3400], // loss bonus streak
  maxMoney:      16000,
  startMoney:    800,
  survivorBonus: 0,
};

// Round outcomes
const OUTCOME = {
  T_ELIMINATED: 'T_ELIMINATED',
  CT_ELIMINATED: 'CT_ELIMINATED',
  BOMB_EXPLODE:  'BOMB_EXPLODE',
  BOMB_DEFUSE:   'BOMB_DEFUSE',
  TIME_UP:       'TIME_UP',
};

// ── Game state ─────────────────────────────────────────────────────────────
let canvas, ctx;
let lastTime = 0;
let animFrame = null;
let gameState = 'menu'; // 'menu' | 'teamselect' | 'playing' | 'gameover'

let playerTeam = 'CT';
let humanPlayer = null;
let entities    = [];   // all Player instances
let bullets     = [];   // { x, y, angle, weapon, shooter, dist, maxDist }
let effects     = [];   // visual effects
let bomb        = null;

let round = {
  current: 1,
  max: MAX_ROUNDS,
  phase: 'freeze',     // 'freeze' | 'live' | 'end'
  timer: FREEZE_TIME,
  endDelay: 0,
  outcome: null,
};

let score = { CT: 0, T: 0 };
let lossStreak = { CT: 0, T: 0 };

// Input
const keys   = {};
let mouseX   = CANVAS_W / 2;
let mouseY   = CANVAS_H / 2;
let mouseDown = false;
let buyMenuOpen = false;
let plantKey = false;
let defuseKey = false;

// Camera (for centering on player)
let camX = 0, camY = 0;

// Round announce
let announceText = '';
let announceTimer = 0;

// ── DOM refs ───────────────────────────────────────────────────────────────
let elMenu, elTeamSelect, elGameOver, elBuyMenu, elRoundAnnounce;
let elScoreCT, elScoreT, elWinner, elFinalScore;

// ── Init ───────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  canvas = document.getElementById('game-canvas');
  ctx    = canvas.getContext('2d');

  elMenu         = document.getElementById('menu');
  elTeamSelect   = document.getElementById('team-select');
  elGameOver     = document.getElementById('game-over');
  elBuyMenu      = document.getElementById('buy-menu');
  elRoundAnnounce = document.getElementById('round-announce');

  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mouseup',   onMouseUp);
  canvas.addEventListener('wheel',     onWheel);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown',   onKeyDown);
  window.addEventListener('keyup',     onKeyUp);

  // Pointer lock
  canvas.addEventListener('click', () => {
    if (gameState === 'playing') canvas.requestPointerLock();
  });
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement) {
      // Unlock — open buy menu or just pause
    }
  });

  document.getElementById('btn-play').addEventListener('click', () => showTeamSelect());
  document.getElementById('btn-ct').addEventListener('click',   () => startGame('CT'));
  document.getElementById('btn-t').addEventListener('click',    () => startGame('T'));
  document.getElementById('btn-restart').addEventListener('click', () => showTeamSelect());
  document.getElementById('btn-menu').addEventListener('click', () => showMenu());

  showMenu();
});

// ── Screen management ─────────────────────────────────────────────────────
function showMenu() {
  gameState = 'menu';
  stopGame();
  setScreen('menu');
}

function showTeamSelect() {
  setScreen('team-select');
}

function setScreen(id) {
  ['menu','team-select','game-over'].forEach(s => {
    document.getElementById(s).classList.toggle('hidden', s !== id);
  });
}

// ── Game start ─────────────────────────────────────────────────────────────
function startGame(team) {
  playerTeam = team;
  setScreen('none'); // hide all screens
  document.getElementById('game-over').classList.add('hidden');
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('team-select').classList.add('hidden');

  score = { CT: 0, T: 0 };
  lossStreak = { CT: 0, T: 0 };
  round.current = 1;
  gameState = 'playing';

  initRound(true);
  requestAnimationFrame(loop);
}

function stopGame() {
  if (animFrame) { cancelAnimationFrame(animFrame); animFrame = null; }
}

// ── Round management ───────────────────────────────────────────────────────
function initRound(isFirst = false) {
  entities = [];
  bullets  = [];
  effects  = [];
  bomb     = new Bomb();
  HUD._killfeed = [];

  buyMenuOpen = false;
  elBuyMenu.classList.remove('visible');

  // Determine spawn sides (teams switch at half)
  const switched = round.current > HALF_ROUNDS;
  const tTeam = switched ? 'CT' : 'T';
  const ctTeam = switched ? 'T' : 'CT';

  // Spawn 5 T, 5 CT total
  const BOT_COUNT = 4; // 4 bots per team + 1 human

  // T spawns
  const tSpawns = spreadSpawns(MAP.spawnT, 5);
  // CT spawns
  const ctSpawns = spreadSpawns(MAP.spawnCT, 5);

  let botIdCounter = 1;

  // Spawn human player
  const humanSpawns = playerTeam === 'T' ? tSpawns : ctSpawns;
  humanPlayer = new Player({
    id: 'human',
    team: playerTeam,
    isBot: false,
    x: humanSpawns[0].x,
    y: humanSpawns[0].y,
  });
  if (!isFirst) {
    humanPlayer.money = Math.min(ECON.maxMoney, humanPlayer.money || ECON.startMoney);
  }
  entities.push(humanPlayer);

  // Spawn bots for player's team
  for (let i = 1; i <= BOT_COUNT; i++) {
    const sp = humanSpawns[i] || humanSpawns[0];
    const bot = new Player({
      id: `bot_${botIdCounter++}`,
      team: playerTeam,
      isBot: true,
      x: sp.x + (Math.random()-0.5)*20,
      y: sp.y + (Math.random()-0.5)*20,
    });
    entities.push(bot);
  }

  // Spawn enemy bots
  const enemyTeam = playerTeam === 'T' ? 'CT' : 'T';
  const enemySpawns = playerTeam === 'T' ? ctSpawns : tSpawns;
  for (let i = 0; i < 5; i++) {
    const sp = enemySpawns[i] || enemySpawns[0];
    const bot = new Player({
      id: `bot_${botIdCounter++}`,
      team: enemyTeam,
      isBot: true,
      x: sp.x + (Math.random()-0.5)*20,
      y: sp.y + (Math.random()-0.5)*20,
    });
    entities.push(bot);
  }

  // Assign bomb to random T-side bot
  const tEntities = entities.filter(e => e.team === 'T');
  if (tEntities.length > 0) {
    const carrier = tEntities[Math.floor(Math.random() * tEntities.length)];
    bomb.assignCarrier(carrier);
  }

  // Round timer
  round.phase = 'freeze';
  round.timer = FREEZE_TIME;
  round.outcome = null;

  // Announce round
  announceRound(`ROUND ${round.current}`);

  buildBuyMenu();
}

function spreadSpawns(zone, count) {
  const out = [];
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const cellW = zone.w / cols;
  const cellH = zone.h / rows;
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    out.push({
      x: zone.x + col * cellW + cellW/2,
      y: zone.y + row * cellH + cellH/2,
    });
  }
  return out;
}

// ── Main loop ──────────────────────────────────────────────────────────────
function loop(timestamp) {
  if (gameState !== 'playing') return;
  animFrame = requestAnimationFrame(loop);

  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  update(dt);
  render();
}

function update(dt) {
  // Round timer
  if (round.phase === 'freeze') {
    round.timer -= dt;
    if (round.timer <= 0) {
      round.phase = 'live';
      round.timer = 115; // 1:55 live time
      announceRound('GO!');
    }
  } else if (round.phase === 'live') {
    round.timer -= dt;
    if (round.timer <= 0 && !bomb.planted) {
      endRound(OUTCOME.TIME_UP);
    }
  } else if (round.phase === 'end') {
    round.endDelay -= dt;
    if (round.endDelay <= 0) nextRound();
  }

  // Human input → move
  if (humanPlayer && humanPlayer.alive && round.phase !== 'freeze') {
    const dx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    const dy = (keys['s'] || keys['arrowdown']  ? 1 : 0) - (keys['w'] || keys['arrowup']   ? 1 : 0);
    humanPlayer.move(dx, dy, dt);
  }

  // Update all entities; bot update returns bullet shots
  for (const e of entities) {
    const shots = e.update(dt, keys, bullets, entities, bomb);
    if (shots && shots.length > 0 && round.phase === 'live') {
      spawnBullets(shots);
    }
  }

  // Aim player at mouse (world space)
  if (humanPlayer && humanPlayer.alive) {
    const wx = mouseX + camX;
    const wy = mouseY + camY;
    humanPlayer.angle = Math.atan2(wy - humanPlayer.y, wx - humanPlayer.x);
  }

  // Shoot
  if (mouseDown && humanPlayer && humanPlayer.alive && round.phase === 'live' && !buyMenuOpen) {
    const shots = humanPlayer.shoot();
    if (shots) spawnBullets(shots);
  }

  // Plant / Defuse
  if (humanPlayer && humanPlayer.alive && round.phase === 'live') {
    if (plantKey && humanPlayer.hasBomb) {
      bomb.startPlant(humanPlayer);
    } else {
      bomb.stopPlant();
    }

    if (defuseKey && humanPlayer.team === 'CT' && bomb.planted) {
      bomb.startDefuse(humanPlayer);
    } else if (!defuseKey) {
      if (bomb.defuser === humanPlayer) bomb.stopDefuse();
    }
  }

  // Update bomb
  bomb.update(dt, entities,
    (site) => { addEffect(bomb.x, bomb.y, 'explosion'); endRound(OUTCOME.BOMB_EXPLODE); },
    (site) => { endRound(OUTCOME.BOMB_DEFUSE); }
  );

  // Bot plants & defuses
  for (const e of entities) {
    if (!e.isBot || !e.alive || round.phase !== 'live') continue;
    if (e.team === 'T' && e.hasBomb) {
      const site = MAP.inSite(e.x, e.y);
      if (site) bomb.startPlant(e);
    }
    if (e.team === 'CT' && bomb.planted && !bomb.defused) {
      const dist = Math.hypot(e.x - bomb.x, e.y - bomb.y);
      if (dist < 50) bomb.startDefuse(e);
    }
  }

  // Update bullets
  updateBullets(dt);

  // Update effects
  effects = effects.filter(ef => {
    ef.life -= dt;
    return ef.life > 0;
  });

  // Camera — follow player (offset so player is centered)
  if (humanPlayer) {
    const targetCX = humanPlayer.x - CANVAS_W / 2;
    const targetCY = humanPlayer.y - CANVAS_H / 2;
    camX += (targetCX - camX) * Math.min(1, dt * 8);
    camY += (targetCY - camY) * Math.min(1, dt * 8);
    camX = Math.max(0, Math.min(MAP_W - CANVAS_W, camX));
    camY = Math.max(0, Math.min(MAP_H - CANVAS_H, camY));
  }

  // HUD killfeed
  HUD.updateKillfeed(dt);

  // Announce timer
  if (announceTimer > 0) {
    announceTimer -= dt;
    elRoundAnnounce.classList.toggle('visible', announceTimer > 0);
  }

  // Check elimination
  if (round.phase === 'live') checkElimination();
}

function updateBullets(dt) {
  const speed = 1400; // px/s
  const newBullets = [];

  for (const b of bullets) {
    b.dist += speed * dt;
    b.x += Math.cos(b.angle) * speed * dt;
    b.y += Math.sin(b.angle) * speed * dt;

    if (b.dist > b.maxDist) continue;
    if (b.x < 0 || b.x > MAP_W || b.y < 0 || b.y > MAP_H) continue;

    // Wall hit
    let hitWall = false;
    for (const w of MAP.walls) {
      if (b.x >= w.x && b.x <= w.x+w.w && b.y >= w.y && b.y <= w.y+w.h) {
        addEffect(b.x, b.y, 'bullethole');
        hitWall = true;
        break;
      }
    }
    if (hitWall) continue;

    // Entity hit
    let hit = false;
    for (const e of entities) {
      if (!e.alive || e === b.shooter) continue;
      if (e.team === b.shooter.team) continue; // no FF
      const dist = Math.hypot(e.x - b.x, e.y - b.y);
      if (dist < PLAYER_R + 4) {
        // Damage calc
        const weapon = b.weapon;
        let dmg = weapon.damage;
        // Headshot (random 20% chance)
        const isHead = Math.random() < 0.20;
        if (isHead) dmg = Math.floor(dmg * weapon.headshot_mult);
        // Armor
        if (e.armor > 0) dmg = Math.floor(dmg * (1 - 0.5 * (1 - weapon.armor_pen)));
        // Range falloff
        const falloff = Math.max(0.5, 1 - b.dist / (weapon.range * 2));
        dmg = Math.floor(dmg * falloff);

        e.takeDamage(dmg);
        addEffect(b.x, b.y, 'blood');

        if (!e.alive) {
          onKill(b.shooter, e, weapon);
        }

        hit = true;
        break;
      }
    }
    if (!hit) newBullets.push(b);
  }

  bullets = newBullets;
}

function spawnBullets(shots) {
  for (const s of shots) {
    bullets.push({
      x: s.x, y: s.y,
      angle: s.angle,
      weapon: s.weapon,
      shooter: s.shooter,
      dist: 0,
      maxDist: s.weapon.melee ? s.weapon.range : s.weapon.range,
    });
  }
}

function onKill(killer, victim, weapon) {
  const killerName = killer.isBot ? `${killer.team}-Bot` : 'You';
  const victimName = victim.isBot ? `${victim.team}-Bot` : 'You';
  HUD.addKill(killerName, victimName, weapon.name);

  // Economy
  killer.money = Math.min(ECON.maxMoney, killer.money + ECON.kill);

  // Drop bomb if carrier killed
  if (victim.hasBomb) {
    victim.hasBomb = false;
    // Bomb stays on ground (carrier = null, position already set)
    bomb.carrier = null;
  }
}

function checkElimination() {
  const tAlive  = entities.filter(e => e.team === 'T'  && e.alive).length;
  const ctAlive = entities.filter(e => e.team === 'CT' && e.alive).length;
  if (tAlive === 0  && !bomb.planted) endRound(OUTCOME.T_ELIMINATED);
  if (ctAlive === 0 && !bomb.planted) endRound(OUTCOME.CT_ELIMINATED);
  if (tAlive === 0  && bomb.planted) {
    // Bomb is planted — wait for it to explode or CT defuse, unless no CT left
    if (ctAlive === 0) endRound(OUTCOME.BOMB_EXPLODE);
  }
}

function endRound(outcome) {
  if (round.phase === 'end') return;
  round.phase = 'end';
  round.endDelay = ROUND_END_DELAY;
  round.outcome = outcome;

  let winTeam, msg;

  switch (outcome) {
    case OUTCOME.T_ELIMINATED:
      winTeam = 'CT'; msg = 'CT WIN — Terrorists Eliminated'; break;
    case OUTCOME.CT_ELIMINATED:
      winTeam = 'T';  msg = 'T WIN — Counter-Terrorists Eliminated'; break;
    case OUTCOME.BOMB_EXPLODE:
      winTeam = 'T';  msg = 'T WIN — Bomb Detonated'; break;
    case OUTCOME.BOMB_DEFUSE:
      winTeam = 'CT'; msg = 'CT WIN — Bomb Defused'; break;
    case OUTCOME.TIME_UP:
      winTeam = 'CT'; msg = 'CT WIN — Time Up'; break;
    default: winTeam = 'CT'; msg = 'Round Over';
  }

  score[winTeam]++;
  announceRound(msg, winTeam === 'CT' ? '#5bc8f5' : '#f5a623');

  // Economy
  const loseTeam = winTeam === 'CT' ? 'T' : 'CT';
  for (const e of entities) {
    const won = e.team === winTeam;
    const base = won ? ECON.roundWin : ECON.roundLoss[Math.min(lossStreak[e.team], 4)];
    e.money = Math.min(ECON.maxMoney, e.money + base);
  }
  lossStreak[winTeam] = 0;
  lossStreak[loseTeam]++;

  // Bomb plant bonus
  if (outcome === OUTCOME.BOMB_EXPLODE || bomb.planted) {
    for (const e of entities) {
      if (e.team === 'T') e.money = Math.min(ECON.maxMoney, e.money + ECON.bombPlant);
    }
  }
  if (outcome === OUTCOME.BOMB_DEFUSE) {
    for (const e of entities) {
      if (e.team === 'CT') e.money = Math.min(ECON.maxMoney, e.money + ECON.bombDefuse);
    }
  }

  // Check game over
  if (score.CT >= Math.ceil(MAX_ROUNDS / 2) || score.T >= Math.ceil(MAX_ROUNDS / 2)) {
    round.endDelay = 2;
    setTimeout(showGameOver, 2000);
  }
}

function nextRound() {
  round.current++;
  if (round.current > MAX_ROUNDS) {
    showGameOver(); return;
  }
  // Half-time team switch handled in initRound via round.current
  initRound(false);
}

function showGameOver() {
  gameState = 'gameover';
  const winner = score.CT > score.T ? 'CT' : 'T';
  const label = winner === 'CT' ? 'Counter-Terrorists Win' : 'Terrorists Win';
  document.getElementById('winner-text').textContent = label;
  document.getElementById('winner-text').className = 'winner ' + winner.toLowerCase();
  document.getElementById('final-score').textContent = `${score.CT} : ${score.T}`;
  document.getElementById('game-over').classList.remove('hidden');
}

function announceRound(text, color = '#fff') {
  elRoundAnnounce.textContent = text;
  elRoundAnnounce.style.color = color;
  elRoundAnnounce.classList.add('visible');
  announceTimer = 2.5;
}

// ── Render ─────────────────────────────────────────────────────────────────
function render() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Map
  MAP.draw(ctx);

  // Bullets (tracer lines)
  ctx.lineWidth = 1.5;
  for (const b of bullets) {
    const len = 20;
    ctx.strokeStyle = b.weapon.bullet_color || '#ff0';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(b.x - Math.cos(b.angle)*len, b.y - Math.sin(b.angle)*len);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Effects
  for (const ef of effects) {
    const alpha = ef.life / ef.maxLife;
    ctx.globalAlpha = alpha;
    if (ef.type === 'blood') {
      ctx.fillStyle = '#cc0000';
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r * alpha, 0, Math.PI*2);
      ctx.fill();
    } else if (ef.type === 'bullethole') {
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, 3, 0, Math.PI*2);
      ctx.fill();
    } else if (ef.type === 'explosion') {
      ctx.fillStyle = `rgba(255,100,0,${alpha})`;
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r * (2 - alpha), 0, Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Bomb
  bomb.draw(ctx);

  // Entities (bots behind player)
  const sorted = [...entities].sort(e => e === humanPlayer ? 1 : -1);
  for (const e of sorted) {
    e.draw(ctx, e === humanPlayer);
  }

  ctx.restore();

  // Freeze-time overlay
  if (round.phase === 'freeze') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.font = 'bold 22px Arial';
    ctx.fillStyle = '#f5a623';
    ctx.textAlign = 'center';
    ctx.fillText(`BUY TIME — ${Math.ceil(round.timer)}s   [B] to open shop`, CANVAS_W/2, 90);
    ctx.textAlign = 'left';
  }

  // Round timer
  if (round.phase === 'live') {
    const mins = Math.floor(round.timer / 60);
    const secs = Math.floor(round.timer % 60);
    const timeStr = `${mins}:${secs.toString().padStart(2,'0')}`;
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = round.timer < 20 ? '#f44336' : '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(timeStr, CANVAS_W/2, 56);
  }

  // Dead overlay
  if (humanPlayer && !humanPlayer.alive) {
    ctx.fillStyle = 'rgba(180,0,0,0.25)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.font = 'bold 36px Arial';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('YOU DIED', CANVAS_W/2, CANVAS_H/2 - 20);
    ctx.font = '18px Arial';
    ctx.fillStyle = '#aaa';
    ctx.fillText('Spectating round...', CANVAS_W/2, CANVAS_H/2 + 20);
  }

  // HUD
  if (humanPlayer) {
    HUD.draw(ctx, humanPlayer, round, score, entities, bomb);
  }

  // Buy menu
  if (buyMenuOpen) renderBuyMenu();
}

// ── Effects ────────────────────────────────────────────────────────────────
function addEffect(x, y, type) {
  effects.push({ x, y, type, life: type === 'explosion' ? 0.8 : 0.5, maxLife: type === 'explosion' ? 0.8 : 0.5, r: type === 'explosion' ? 80 : 6 });
}

// ── Input handlers ─────────────────────────────────────────────────────────
function onMouseMove(e) {
  if (document.pointerLockElement === canvas) {
    mouseX += e.movementX;
    mouseY += e.movementY;
    mouseX = Math.max(0, Math.min(CANVAS_W, mouseX));
    mouseY = Math.max(0, Math.min(CANVAS_H, mouseY));
  } else {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
  }
}

function onMouseDown(e) {
  if (e.button === 0) mouseDown = true;
  if (e.button === 2 && humanPlayer) {
    // Right click: cycle weapon
    humanPlayer.switchWeapon(1);
  }
}

function onMouseUp(e) {
  if (e.button === 0) mouseDown = false;
}

function onWheel(e) {
  if (!humanPlayer) return;
  humanPlayer.switchWeapon(e.deltaY > 0 ? 1 : -1);
}

function onKeyDown(e) {
  const key = e.key.toLowerCase();
  keys[key] = true;

  if (gameState !== 'playing') return;

  if (key === 'b') toggleBuyMenu();
  if (key === 'r' && humanPlayer && humanPlayer.alive) humanPlayer.reload();
  if (key === 'f') plantKey = true;
  if (key === 'e') defuseKey = true;
  if (key === 'escape') { buyMenuOpen = false; elBuyMenu.classList.remove('visible'); }

  // Weapon slots 1-5
  if (key >= '1' && key <= '5') {
    const idx = parseInt(key) - 1;
    if (humanPlayer && idx < humanPlayer.weapons.length) {
      humanPlayer.weaponIndex = idx;
      humanPlayer._syncAmmo();
    }
  }
}

function onKeyUp(e) {
  const key = e.key.toLowerCase();
  keys[key] = false;
  if (key === 'f') plantKey = false;
  if (key === 'e') { defuseKey = false; if (bomb && bomb.defuser === humanPlayer) bomb.stopDefuse(); }
}

// ── Buy menu ───────────────────────────────────────────────────────────────
function toggleBuyMenu() {
  if (round.phase !== 'freeze') return;
  buyMenuOpen = !buyMenuOpen;
  elBuyMenu.classList.toggle('visible', buyMenuOpen);
}

function buildBuyMenu() {
  if (!humanPlayer) return;
  const team = humanPlayer.team;

  elBuyMenu.innerHTML = `
    <h3>Buy Menu</h3>
    <div class="money-display">$${humanPlayer.money.toLocaleString()}</div>
    <div id="buy-categories"></div>
    <div class="buy-close">Press B or ESC to close</div>
  `;

  const cat = document.getElementById('buy-categories');

  const addCategory = (label, items) => {
    const div = document.createElement('div');
    div.className = 'buy-category';
    div.innerHTML = `<h4>${label}</h4><div class="buy-grid"></div>`;
    const grid = div.querySelector('.buy-grid');

    for (const id of items) {
      const def = WEAPONS[id];
      if (!def) continue;
      if (def.team !== 'ANY' && def.team !== team) continue;

      const owned = humanPlayer.weapons.some(w => w.id === id);
      const canAfford = humanPlayer.money >= def.price;
      const el = document.createElement('div');
      el.className = 'buy-item' + (owned ? ' owned' : !canAfford ? ' disabled' : '');
      el.innerHTML = `<span class="item-name">${def.name}</span><span class="item-price">$${def.price}</span>`;
      if (!owned && canAfford) {
        el.addEventListener('click', () => {
          if (humanPlayer.buyWeapon(id)) {
            buildBuyMenu();
          }
        });
      }
      grid.appendChild(el);
    }
    cat.appendChild(div);
  };

  addCategory('Pistols', ['p250', 'deagle']);
  if (team === 'T') {
    addCategory('Rifles', ['galil', 'ak47']);
    addCategory('SMGs', ['mac10', 'mp5']);
  } else {
    addCategory('Rifles', ['famas', 'm4a1']);
    addCategory('SMGs', ['mp5']);
  }
  addCategory('Snipers', ['awp']);
  addCategory('Heavy', ['nova']);
}

function renderBuyMenu() {
  // Buy menu is rendered as HTML overlay — just keep money updated
  const moneyEl = elBuyMenu.querySelector('.money-display');
  if (moneyEl && humanPlayer) moneyEl.textContent = '$' + humanPlayer.money.toLocaleString();
}
