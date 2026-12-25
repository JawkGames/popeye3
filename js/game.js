// Oyun mantığı: tekne, ıspanak konserveleri (toplar), sandıklar, güçler, gülleler, martılar, efekt parçacıkları.
// Sayılar config.js tablolarından okunur. Çizim render.js'te, arayüz ui.js'te.

import {
  FIELD, GRID, PADDLE, BALL, LIVES, BRICKS, BRICK_COLORS, POWERS, POWER_DROP, POWER_FALL, CANNON, GULL, SUBSTEPS,
  LEVEL_COUNT, WORLDS, worldOf,
} from './config.js';
import { getLevel } from './levels.js';
import { ads } from './ads.js';

const POWER_BY_ID = Object.fromEntries(POWERS.map((p) => [p.id, p]));
const POWER_TOTAL = POWERS.reduce((s, p) => s + p.weight, 0);
const DEG = Math.PI / 180;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Game {
  constructor({ save, audio, input, render, ui }) {
    Object.assign(this, { save, audio, input, render, ui });
    this.inLevel = false;
    this.paused = false;
    this.time = 0;
    this.fx = [];
    this.shake = 0;
  }

  get world() { return worldOf(this.level); }
  get worldSpec() { return WORLDS[this.world]; }
  powerOn(id) { return (this.timers[id] || 0) > 0; }

  // ==================== bölüm akışı ====================
  newGame(level = 1) {
    this.score = 0;
    this.lives = LIVES.start;
    this.nextLife = LIVES.extraEvery;
    this.startLevel(level);
  }

  continueFrom(cp) {
    this.score = cp.score || 0;
    this.lives = Math.max(1, cp.lives || LIVES.start);
    this.nextLife = (Math.floor(this.score / LIVES.extraEvery) + 1) * LIVES.extraEvery;
    this.startLevel(cp.level || 1);
  }

  startLevel(n) {
    this.level = Math.max(1, Math.min(LEVEL_COUNT, n));
    this.levelStartScore = this.score;
    this.levelStartLives = this.lives;
    this.save.setCheckpoint({ level: this.level, score: this.score, lives: this.lives });
    const { bricks } = getLevel(this.level);
    this.bricks = bricks;
    this.grid = Array.from({ length: GRID.rows }, () => new Array(GRID.cols).fill(null));
    for (const b of bricks) {
      b.x = GRID.x0 + b.c * GRID.w;
      b.y = GRID.y0 + b.r * GRID.h;
      b.flash = 0;
      if (b.r < GRID.rows) this.grid[b.r][b.c] = b;
    }
    this.remaining = bricks.filter((b) => b.hp !== Infinity).length;
    this.levelScore = 0;
    this.levelTime = 0;
    this.lastHit = 0;
    this.inLevel = true;
    this.paused = false;
    this.state = 'play';
    this.fx.length = 0;
    this.gulls = [];
    this.gullTimer = GULL.firstAt;
    this.blasts = [];
    this.render.onLevel(this);
    this.audio.music('w' + this.world);
    this.audio.play('warp', 0.6);
    this._resetServe();
    this.ui.levelBanner(this);
  }

  _resetServe() {
    this.paddle = { x: (FIELD.left + FIELD.right) / 2, w: PADDLE.w, vx: 0, flash: 0, bounce: 0 };
    this.timers = {};
    this.netCharges = 0;
    this.drops = [];
    this.shots = [];
    this.cannonT = 0;
    this.combo = 0;
    this.balls = [this._newBall(true)];
    this.serving = true;
  }

  _newBall(stuck) {
    return { x: this.paddle.x, y: FIELD.paddleY - BALL.r - 0.5, vx: 0, vy: 0, stuck, offset: 0, spin: 0, trail: [] };
  }

  /** Kayıptan sonra / reklamla devam: canları verip aynı tuğlalarla sürdür */
  continueHere() {
    this.lives = LIVES.start;
    this.state = 'play';
    this.inLevel = true;
    this.paused = false;
    this._resetServe();
    this.audio.music('w' + this.world);
  }

  restartLevel() {
    this.score = this.levelStartScore;
    this.lives = Math.max(LIVES.start, this.levelStartLives);
    this.startLevel(this.level);
  }

  quit() {
    this.inLevel = false;
    this.state = 'idle';
    this.audio.music('menu');
  }

  // ==================== güncelleme ====================
  update(dt) {
    this.time += dt;
    if (!this.inLevel || this.paused) return;
    this._updateFx(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 18);
    if (this.state === 'dying') {
      this.stateT -= dt;
      if (this.stateT <= 0) this._afterDeath();
      return;
    }
    if (this.state === 'clearing') {
      this.stateT -= dt;
      this._updatePaddle(dt);
      if (this.stateT <= 0) this._finishLevel();
      return;
    }
    if (this.state !== 'play') return;

    this.levelTime += dt;
    for (const k of Object.keys(this.timers)) if (this.timers[k] > 0) this.timers[k] = Math.max(0, this.timers[k] - dt);
    if (this.timers.net === 0 && this.netCharges) this.netCharges = 0;

    this._updatePaddle(dt);
    if (this.input.fire) this._launch();

    const speed = this._ballSpeed();
    const h = dt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS && this.state === 'play'; s++) {
      for (let i = this.balls.length - 1; i >= 0; i--) {
        if (this.state !== 'play') break;
        const b = this.balls[i];
        if (b) this._stepBall(b, h, speed);
      }
    }
    if (this.state !== 'play') return;
    this.balls = this.balls.filter((b) => !b.lost);
    for (const b of this.balls) {
      b.spin += dt * (b.stuck ? 0 : 9);
      b.trail.unshift(b.x, b.y);
      if (b.trail.length > 16) b.trail.length = 16;
    }
    if (!this.balls.length) { this._lifeLost(); return; }

    this._updateBlasts(dt);
    this._updateDrops(dt);
    this._updateShots(dt);
    this._updateGulls(dt);
    for (const b of this.bricks) if (b.flash > 0) b.flash -= dt;
  }

  _ballSpeed() {
    const base = Math.min(BALL.speedMax, BALL.speed + (this.level - 1) * BALL.speedPerLevel + this.levelTime * BALL.accel);
    return base * (this.powerOn('calm') ? BALL.slowMul : 1);
  }

  _paddleTargetW() {
    let w = PADDLE.w;
    if (this.powerOn('spinach')) w *= PADDLE.grow;
    if (this.powerOn('shrink')) w *= PADDLE.shrink;
    return clamp(w, PADDLE.minW, PADDLE.maxW);
  }

  _updatePaddle(dt) {
    const p = this.paddle;
    p.w += (this._paddleTargetW() - p.w) * Math.min(1, dt * 10);
    const half = p.w / 2, lo = FIELD.left + half, hi = FIELD.right - half;
    const before = p.x;
    if (this.input.pointerX != null) {
      p.x += (clamp(this.input.pointerX, lo, hi) - p.x) * Math.min(1, dt * 28);
    } else if (this.input.axis) {
      p.x += this.input.axis * PADDLE.speed * dt;
    }
    p.x = clamp(p.x, lo, hi);
    p.vx = (p.x - before) / Math.max(dt, 1e-4);
    if (p.flash > 0) p.flash -= dt;
    if (p.bounce > 0) p.bounce = Math.max(0, p.bounce - dt * 5);
    for (const b of this.balls) if (b.stuck) { b.x = p.x + b.offset; b.y = FIELD.paddleY - BALL.r - 0.5; }
  }

  _launch() {
    let any = false;
    for (const b of this.balls) {
      if (!b.stuck) continue;
      const off = this.serving ? rand(-18, 18) : clamp(b.offset / (this.paddle.w / 2), -1, 1) * PADDLE.maxAngle * 0.8;
      const s = this._ballSpeed();
      b.vx = Math.sin(off * DEG) * s;
      b.vy = -Math.cos(off * DEG) * s;
      b.stuck = false;
      any = true;
    }
    if (any) {
      this.serving = false;
      this.audio.blip(67, 0.09, 'triangle', 0.22, 12);
      this.ui.hideHint();
    }
  }

  // ---------- top ----------
  _stepBall(b, h, speed) {
    if (b.stuck) return;
    const r = BALL.r;
    const prevY = b.y;
    b.x += b.vx * h;
    b.y += b.vy * h;
    // yan duvarlar ve üst direk
    if (b.x - r < FIELD.left) { b.x = FIELD.left + r; b.vx = Math.abs(b.vx); this._wallTick(); }
    else if (b.x + r > FIELD.right) { b.x = FIELD.right - r; b.vx = -Math.abs(b.vx); this._wallTick(); }
    if (b.y - r < FIELD.top) { b.y = FIELD.top + r; b.vy = Math.abs(b.vy); this._wallTick(); }
    // tekne
    const p = this.paddle;
    if (b.vy > 0 && prevY + r <= FIELD.paddleY + 6 && b.y + r >= FIELD.paddleY && b.y - r < FIELD.paddleY + PADDLE.h
      && b.x > p.x - p.w / 2 - r && b.x < p.x + p.w / 2 + r) {
      this._paddleHit(b, speed);
    }
    // güvenlik ağı
    if (this.netCharges > 0 && b.vy > 0 && b.y + r >= FIELD.seaY - 2) {
      b.y = FIELD.seaY - 2 - r;
      b.vy = -Math.abs(b.vy);
      this.netCharges--;
      if (!this.netCharges) this.timers.net = 0;
      this.audio.play('shield', 0.8);
      this.ui.toast(this.ui.t('netSaved'));
      this._burst(b.x, FIELD.seaY, 14, '#e6c37a', 160);
    }
    // denize düştü
    if (b.y - r > FIELD.seaY + 6) {
      b.lost = true;
      this.audio.splash();
      this._splash(b.x);
      return;
    }
    this._brickCollide(b);
    this._gullCollide(b);
    // hızı sabitle, yataylaşmayı önle
    const s = Math.hypot(b.vx, b.vy) || 1;
    let vx = b.vx / s, vy = b.vy / s;
    if (Math.abs(vy) < BALL.minVy) {
      vy = Math.sign(vy || -1) * BALL.minVy;
      vx = Math.sign(vx || 1) * Math.sqrt(1 - vy * vy);
    }
    b.vx = vx * speed;
    b.vy = vy * speed;
  }

  _wallTick() {
    this.audio.blip(55, 0.035, 'triangle', 0.1);
    if (this.levelTime - this.lastHit > 8) this._jitter(4);
  }

  /** Topların yönünü birkaç derece boz (sonsuz döngüye girmesin) */
  _jitter(deg) {
    for (const b of this.balls) {
      if (b.stuck) continue;
      const a = rand(-deg, deg) * DEG, c = Math.cos(a), s = Math.sin(a);
      const vx = b.vx * c - b.vy * s, vy = b.vx * s + b.vy * c;
      b.vx = vx; b.vy = vy;
    }
  }

  _paddleHit(b, speed) {
    const p = this.paddle;
    const off = clamp((b.x - p.x) / (p.w / 2), -1, 1);
    let a = off * PADDLE.maxAngle * DEG;
    // uzun süre hiçbir sandığa değmediyse (aynı yolda dönüyorsa) açıyı biraz boz
    if (this.levelTime - this.lastHit > 8) a += rand(-12, 12) * DEG;
    b.vx = Math.sin(a) * speed + p.vx * 0.06;
    b.vy = -Math.cos(a) * speed;
    b.y = FIELD.paddleY - r0();
    p.bounce = 1;
    this.combo = 0;
    if (this.powerOn('anchor')) {
      b.stuck = true;
      b.offset = clamp(b.x - p.x, -p.w / 2 + 4, p.w / 2 - 4);
      this.audio.play('shield', 0.5);
    } else this.audio.blip(60, 0.08, 'triangle', 0.25, 5);
  }

  _brickCollide(b) {
    const r = BALL.r;
    const c0 = Math.floor((b.x - r - GRID.x0) / GRID.w), c1 = Math.floor((b.x + r - GRID.x0) / GRID.w);
    const r0_ = Math.floor((b.y - r - GRID.y0) / GRID.h), r1 = Math.floor((b.y + r - GRID.y0) / GRID.h);
    let best = null, bestArea = 0, bestOx = 0, bestOy = 0;
    for (let rr = Math.max(0, r0_); rr <= Math.min(GRID.rows - 1, r1); rr++) {
      for (let cc = Math.max(0, c0); cc <= Math.min(GRID.cols - 1, c1); cc++) {
        const k = this.grid[rr][cc];
        if (!k) continue;
        // daire-dikdörtgen kesişmesi
        const nx = clamp(b.x, k.x, k.x + GRID.w), ny = clamp(b.y, k.y, k.y + GRID.h);
        if ((b.x - nx) ** 2 + (b.y - ny) ** 2 > r * r) continue;
        const ox = Math.min(b.x + r, k.x + GRID.w) - Math.max(b.x - r, k.x);
        const oy = Math.min(b.y + r, k.y + GRID.h) - Math.max(b.y - r, k.y);
        const area = ox * oy;
        if (this.powerOn('fire') && k.hp !== Infinity) { k.hp = 1; this.hitBrick(k, 'fire'); continue; }
        if (area > bestArea) { best = k; bestArea = area; bestOx = ox; bestOy = oy; }
      }
    }
    if (!best) return;
    const cx = best.x + GRID.w / 2, cy = best.y + GRID.h / 2;
    if (bestOx < bestOy) {
      const dir = b.x < cx ? -1 : 1;
      b.vx = dir * Math.abs(b.vx);
      b.x += dir * bestOx;
    } else {
      const dir = b.y < cy ? -1 : 1;
      b.vy = dir * Math.abs(b.vy);
      b.y += dir * bestOy;
    }
    this.hitBrick(best, 'ball');
  }

  /** Bir tuğlaya vuruş. src: 'ball' | 'fire' | 'shot' | 'blast' */
  hitBrick(k, src) {
    if (!k || k.dead) return;
    if (k.hp === Infinity) {
      k.flash = 0.12;
      this._jitter(3);
      this.audio.play('shield', 0.45, rand(0.95, 1.1));
      this._burst(k.x + GRID.w / 2, k.y + GRID.h / 2, 4, '#dfe7f2', 90);
      return;
    }
    this.lastHit = this.levelTime;
    k.hp -= 1;
    if (k.hp > 0) {
      k.flash = 0.14;
      this.audio.blip(52 + Math.min(12, this.combo), 0.06, 'square', 0.12);
      this._burst(k.x + GRID.w / 2, k.y + GRID.h / 2, 4, '#b8c0c8', 90);
      return;
    }
    this._destroy(k, src);
  }

  _destroy(k, src) {
    const spec = BRICKS[k.type];
    k.dead = true;
    this.grid[k.r][k.c] = null;
    this.remaining--;
    this.combo++;
    const pts = Math.round((spec.score + this.world * 10) * (1 + Math.min(10, this.combo - 1) * 0.1));
    this._addScore(pts, k.x + GRID.w / 2, k.y + GRID.h / 2);
    const col = k.color ? BRICK_COLORS[k.color] : (k.type === 'tnt' ? '#c8432e' : k.type === 'chest' ? '#e0a83a' : '#8a6a46');
    this._burst(k.x + GRID.w / 2, k.y + GRID.h / 2, src === 'blast' ? 6 : 10, col, 150, 'chip');
    if (k.type === 'tnt') {
      this.audio.play('boom', 0.9);
      this.shake = Math.max(this.shake, 6);
      this._ring(k.x + GRID.w / 2, k.y + GRID.h / 2, 44, '#ffb347');
      this.blasts.push({ k, t: 0.09 });
    } else if (k.type === 'chest') {
      this.audio.play('gem', 0.9);
    } else {
      this.audio.blip(64 + Math.min(14, this.combo), 0.07, 'square', 0.13);
    }
    if (Math.random() < spec.drop + POWER_DROP) this._spawnDrop(k.x + GRID.w / 2, k.y + GRID.h / 2);
    if (this.remaining <= 0) this._levelCleared();
  }

  _updateBlasts(dt) {
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const bl = this.blasts[i];
      bl.t -= dt;
      if (bl.t > 0) continue;
      this.blasts.splice(i, 1);
      const R = BRICKS.tnt.blast;
      for (let dr = -R; dr <= R; dr++) for (let dc = -R; dc <= R; dc++) {
        const rr = bl.k.r + dr, cc = bl.k.c + dc;
        if (rr < 0 || cc < 0 || rr >= GRID.rows || cc >= GRID.cols || (!dr && !dc)) continue;
        const n = this.grid[rr][cc];
        if (n && n.hp !== Infinity) { n.hp = 1; this.hitBrick(n, 'blast'); }
      }
    }
  }

  _addScore(pts, x, y) {
    this.score += pts;
    this.levelScore += pts;
    this.save.setHiScore(this.score);
    if (x != null) this.fx.push({ kind: 'text', x, y, vy: -40, t: 0, life: 0.8, text: '+' + pts, color: '#fff6c8' });
    if (this.score >= this.nextLife) {
      this.nextLife += LIVES.extraEvery;
      this._gainLife();
    }
  }

  _gainLife() {
    if (this.lives >= LIVES.max) return;
    this.lives++;
    this.audio.play('life', 0.9);
    this.ui.toast(this.ui.t('extraLife'));
  }

  // ---------- güçler ----------
  _spawnDrop(x, y) {
    let roll = Math.random() * POWER_TOTAL, pick = POWERS[0];
    for (const p of POWERS) { roll -= p.weight; if (roll <= 0) { pick = p; break; } }
    if (pick.id === 'life' && this.lives >= LIVES.max) pick = POWER_BY_ID.spinach;
    this.drops.push({ x, y, id: pick.id, t: 0 });
  }

  _updateDrops(dt) {
    const p = this.paddle;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      if (!d) continue;
      d.t += dt;
      d.y += POWER_FALL * dt;
      if (d.y > FIELD.paddleY - 9 && d.y < FIELD.paddleY + PADDLE.h + 6 && Math.abs(d.x - p.x) < p.w / 2 + 11) {
        this.drops.splice(i, 1);
        this.applyPower(d.id);
        continue;
      }
      if (d.y > FIELD.seaY + 14) this.drops.splice(i, 1);
    }
  }

  applyPower(id) {
    const spec = POWER_BY_ID[id];
    if (!spec) return;
    this.paddle.flash = 0.35;
    this._addScore(100);
    if (spec.bad) this.audio.play('wobble', 0.8); else this.audio.play('pickup', 0.85);
    if (spec.time) this.timers[id] = spec.time;
    if (id === 'spinach') this.timers.shrink = 0;
    if (id === 'shrink') this.timers.spinach = 0;
    if (id === 'multi') this._split();
    if (id === 'net') this.netCharges = 1;
    if (id === 'fire') this.audio.play('fire', 0.6);
    if (id === 'life') this._gainLife();
    this.ui.toast(this.ui.t('p.' + id)[0], spec.color);
  }

  _split() {
    const s = this._ballSpeed();
    for (const b of this.balls) if (b.stuck) { b.stuck = false; b.vx = 0; b.vy = -s; }
    const add = [];
    for (const b of this.balls) {
      for (const da of [-24, 24]) {
        if (this.balls.length + add.length >= BALL.maxBalls) break;
        const a = Math.atan2(b.vx, -b.vy) + da * DEG;
        add.push({ ...b, trail: [], vx: Math.sin(a) * s, vy: -Math.abs(Math.cos(a)) * s });
      }
    }
    this.balls.push(...add);
    this.serving = false;
  }

  _updateShots(dt) {
    if (this.powerOn('cannon')) {
      this.cannonT -= dt;
      if (this.cannonT <= 0) {
        this.cannonT = CANNON.every;
        const p = this.paddle;
        for (const s of [-1, 1]) this.shots.push({ x: p.x + s * (p.w / 2 - 7), y: FIELD.paddleY - 6 });
        this.audio.play('harpoon', 0.35, 1.4);
      }
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      if (!s || this.state !== 'play') break;
      s.y -= CANNON.speed * dt;
      let gone = s.y < FIELD.top;
      const rr = Math.floor((s.y - GRID.y0) / GRID.h), cc = Math.floor((s.x - GRID.x0) / GRID.w);
      if (!gone && rr >= 0 && rr < GRID.rows && cc >= 0 && cc < GRID.cols && this.grid[rr][cc]) {
        this.hitBrick(this.grid[rr][cc], 'shot');
        gone = true;
      }
      if (!gone) for (const g of this.gulls) if (!g.down && Math.hypot(g.x - s.x, g.y - s.y) < 14) { this._gullDown(g); gone = true; break; }
      if (gone) { this.shots.splice(i, 1); this._burst(s.x, s.y, 3, '#ffd27a', 80); }
    }
  }

  // ---------- martılar ----------
  _updateGulls(dt) {
    if (this.world >= GULL.fromWorld) {
      this.gullTimer -= dt;
      if (this.gullTimer <= 0 && this.gulls.filter((g) => !g.down).length < GULL.max) {
        this.gullTimer = rand(GULL.every[0], GULL.every[1]);
        const dir = Math.random() < 0.5 ? 1 : -1;
        const lowest = this.bricks.reduce((m, k) => (k.dead ? m : Math.max(m, k.y + GRID.h)), GRID.y0);
        const y = clamp(lowest + rand(30, 110), 150, 470);
        this.gulls.push({ x: dir > 0 ? FIELD.left - 20 : FIELD.right + 20, y, y0: y, vx: dir * GULL.speed * rand(0.8, 1.25), ph: rand(0, 6), down: false, vy: 0, life: 22 });
      }
    }
    for (let i = this.gulls.length - 1; i >= 0; i--) {
      const g = this.gulls[i];
      g.ph += dt * 6;
      if (g.down) {
        g.vy += 600 * dt;
        g.y += g.vy * dt;
        g.x += g.vx * dt * 0.3;
        if (g.y > FIELD.seaY + 10) { this.gulls.splice(i, 1); this._splash(g.x, 0.6); }
        continue;
      }
      g.life -= dt;
      g.x += g.vx * dt;
      g.y = g.y0 + Math.sin(g.ph * 0.35) * 26;
      if ((g.x < FIELD.left + 14 && g.vx < 0) || (g.x > FIELD.right - 14 && g.vx > 0)) {
        if (g.life > 0) g.vx = -g.vx;
        else if (g.x < FIELD.left - 30 || g.x > FIELD.right + 30) this.gulls.splice(i, 1);
      }
    }
  }

  _gullCollide(b) {
    for (const g of this.gulls) {
      if (g.down) continue;
      const dx = b.x - g.x, dy = b.y - g.y;
      if (dx * dx + dy * dy > (BALL.r + 12) ** 2) continue;
      const d = Math.hypot(dx, dy) || 1;
      const s = Math.hypot(b.vx, b.vy);
      b.vx = (dx / d) * s;
      b.vy = (dy / d) * s;
      this._gullDown(g);
      return;
    }
  }

  _gullDown(g) {
    g.down = true;
    g.vy = -160;
    this.audio.play('squash', 0.7);
    this._burst(g.x, g.y, 10, '#ffffff', 140, 'feather');
    this._addScore(GULL.score, g.x, g.y);
  }

  // ---------- can kaybı / bölüm sonu ----------
  _lifeLost() {
    this.lives--;
    this.state = 'dying';
    this.stateT = 1.3;
    this.drops.length = 0;
    this.shots.length = 0;
    this.timers = {};
    this.netCharges = 0;
    this.audio.play('die', 0.8);
  }

  _afterDeath() {
    if (this.lives <= 0) {
      this.state = 'over';
      this.audio.stopMusic();
      this.audio.play('gameover', 0.8);
      this.save.setHiScore(this.score);
      this.ui.showGameOver(this);
      return;
    }
    this.state = 'play';
    this._resetServe();
    this.ui.showHint();
  }

  _levelCleared() {
    if (this.state !== 'play') return;
    this.state = 'clearing';
    this.stateT = 1.4;
    for (const b of this.balls) { b.vx = 0; b.vy = 0; b.stuck = true; b.offset = b.x - this.paddle.x; }
    this.balls.length = Math.min(this.balls.length, 1);
    this.drops.length = 0;
    this.shots.length = 0;
    for (const g of this.gulls) if (!g.down) this._gullDown(g);
    this.audio.stopMusic();
    this.audio.play('clear', 0.9);
    for (let i = 0; i < 5; i++) this._burst(rand(60, 330), rand(120, 320), 16, ['#ffd34d', '#ff6b5a', '#5ec7e8', '#7ad35a'][i % 4], 220, 'star');
  }

  _finishLevel() {
    this.state = 'done';
    this.save.levelDone(this.level, this.levelScore);
    if (this.level >= LEVEL_COUNT) {
      this.save.clearCheckpoint();
      this.audio.play('victory', 0.9);
      this.ui.showVictory(this);
      return;
    }
    this.save.setCheckpoint({ level: this.level + 1, score: this.score, lives: this.lives });
    this.ui.showClear(this);
  }

  /** Bölüm sonu: x2 ödülü */
  doubleLevelScore() {
    this._addScore(this.levelScore);
    this.save.setCheckpoint({ level: this.level + 1, score: this.score, lives: this.lives });
  }

  async nextLevel() {
    await ads.maybeInterstitial();
    this.startLevel(this.level + 1);
  }

  // ==================== efektler ====================
  _burst(x, y, n, color, sp, kind = 'spark') {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(sp * 0.3, sp);
      this.fx.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.2, t: 0, life: rand(0.45, 0.9), color, rot: rand(0, 6), vr: rand(-12, 12), s: rand(0.7, 1.3) });
    }
    if (this.fx.length > 420) this.fx.splice(0, this.fx.length - 420);
  }

  _ring(x, y, r, color) { this.fx.push({ kind: 'ring', x, y, r, t: 0, life: 0.35, color }); }

  _splash(x, k = 1) {
    for (let i = 0; i < 14 * k; i++) {
      this.fx.push({ kind: 'drop', x: x + rand(-6, 6), y: FIELD.seaY, vx: rand(-70, 70), vy: rand(-260, -90) * k, t: 0, life: 0.8, color: '#dff4ff', s: rand(0.6, 1.2) });
    }
    this.fx.push({ kind: 'ripple', x, y: FIELD.seaY + 4, t: 0, life: 0.9, r: 30 * k });
  }

  _updateFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.t += dt;
      if (f.t >= f.life) { this.fx.splice(i, 1); continue; }
      if (f.vx != null) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.kind !== 'text') f.vy += (f.kind === 'feather' ? 140 : 520) * dt;
        if (f.kind === 'feather') f.vx *= 1 - dt * 3;
        if (f.rot != null) f.rot += f.vr * dt;
      }
    }
  }
}

const r0 = () => BALL.r + 0.5;
