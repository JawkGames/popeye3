// Ekran çizimi. Oyun alanı mantıksal 390 x 700 birimdir; ekrana sığacak en büyük ölçekle ortalanır.
// Alanın dışında kalan kısım aynı sahneyle (gök, deniz) dolar. Statik katmanlar önbelleğe çizilir:
// arka plan (dünya başına), sandık görselleri (tür + renk + hasar), ana menü sahnesi.

import { FIELD, GRID, BALL, POWERS, BRICK_COLORS, WORLDS, worldOf } from './config.js';
import { FONT, prep, circ } from './cizim/lib.js';
import { drawBackdrop, drawSea, drawLogo } from './cizim/sahne.js';
import { brickKey, drawBrick, drawBoat, drawCan, drawPower, drawPowerBadge, drawGull, drawShot, drawNet, BRICK_DRAW } from './cizim/nesneler.js';

const POWER_BY_ID = Object.fromEntries(POWERS.map((p) => [p.id, p]));
const MENU_ROWS = ['aaaaaaaaaaaa', 'bbbbbbbbbbbb', 'cccc.TT.cccc', 'dddddddddddd', 'eeeSeeeeSeee', 'ffffffffffff'];

export class Render {
  constructor(canvas) {
    this.cv = canvas;
    this.c = canvas.getContext('2d');
    this.t = (k) => k;
    this.onLayout = null;
    this.world = -1;
    this.bricks = new Map();
    this.flashT = 0;
    this.nextBolt = 6;
    this.resize();
  }

  setTranslator(fn) { this.t = fn; }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.max(1, window.innerWidth), H = Math.max(1, window.innerHeight);
    this.dpr = dpr;
    this.W = W; this.H = H;
    this.cv.width = Math.round(W * dpr);
    this.cv.height = Math.round(H * dpr);
    this.k = Math.min(W / FIELD.W, H / FIELD.H);
    this.ox = (W - FIELD.W * this.k) / 2;
    this.oy = (H - FIELD.H * this.k) / 2;
    // ekranın kapladığı mantıksal alan
    this.x0 = -this.ox / this.k; this.x1 = (W - this.ox) / this.k;
    this.y0 = -this.oy / this.k; this.y1 = (H - this.oy) / this.k;
    this.bricks.clear();
    this.bg = null;
    this.menuBg = null;
    if (this.onLayout) this.onLayout({ x: this.ox, y: this.oy, w: FIELD.W * this.k, h: FIELD.H * this.k, k: this.k });
  }

  toField(cx, cy) { return { x: (cx - this.ox) / this.k, y: (cy - this.oy) / this.k }; }

  onLevel(game) {
    const w = worldOf(game.level);
    if (w !== this.world) { this.world = w; this.bg = null; }
  }

  // ---------- önbellekler ----------
  _layer(fn) {
    const cv = document.createElement('canvas');
    cv.width = this.cv.width; cv.height = this.cv.height;
    const c = cv.getContext('2d');
    c.setTransform(this.dpr * this.k, 0, 0, this.dpr * this.k, this.dpr * this.ox, this.dpr * this.oy);
    fn(c);
    return cv;
  }

  _brickSprite(b) {
    const key = brickKey(b);
    let s = this.bricks.get(key);
    if (!s) {
      const sc = this.k * this.dpr;
      s = document.createElement('canvas');
      s.width = Math.ceil(GRID.w * sc); s.height = Math.ceil(GRID.h * sc);
      const c = s.getContext('2d');
      c.scale(s.width / GRID.w, s.height / GRID.h);
      drawBrick(c, GRID.w, GRID.h, b, BRICK_COLORS);
      this.bricks.set(key, s);
    }
    return s;
  }

  _field(c, sx = 0, sy = 0) {
    c.setTransform(this.dpr * this.k, 0, 0, this.dpr * this.k, this.dpr * (this.ox + sx * this.k), this.dpr * (this.oy + sy * this.k));
  }

  // ==================== OYUN ====================
  draw(g) {
    const c = this.c, t = g.time, W = WORLDS[this.world];
    if (!this.bg) this.bg = this._layer((cc) => drawBackdrop(cc, this.world, this.x0, this.x1, this.y0, this.y1));
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.bg, 0, 0);
    const sh = g.shake > 0 ? g.shake : 0;
    this._field(c, (Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    prep(c);

    // sandıklar
    for (const b of g.bricks) {
      if (b.dead) continue;
      c.drawImage(this._brickSprite(b), b.x, b.y, GRID.w, GRID.h);
      if (b.flash > 0) { c.globalAlpha = Math.min(1, b.flash * 6) * 0.7; c.fillStyle = '#ffffff'; c.fillRect(b.x + 1, b.y + 1, GRID.w - 2, GRID.h - 2); c.globalAlpha = 1; }
    }
    // martılar
    for (const m of g.gulls) { c.save(); c.translate(m.x, m.y); drawGull(c, m.ph, m.vx, m.down); c.restore(); }
    // güç kapsülleri
    for (const d of g.drops) { c.save(); c.translate(d.x, d.y); drawPower(c, d.id, POWER_BY_ID[d.id].color, d.t); c.restore(); }
    // gülleler
    for (const s of g.shots) { c.save(); c.translate(s.x, s.y); drawShot(c); c.restore(); }
    // konserveler (iz + kendisi)
    const fire = g.powerOn('fire');
    for (const b of g.balls) {
      if (!b.stuck && b.trail.length > 4) {
        c.save();
        for (let i = 2; i < b.trail.length; i += 2) {
          c.globalAlpha = (1 - i / b.trail.length) * (fire ? 0.55 : 0.22);
          circ(c, b.trail[i], b.trail[i + 1], BALL.r * (1 - i / b.trail.length * 0.6), fire ? '#ff9a2a' : '#ffffff', 0);
        }
        c.restore();
      }
      c.save(); c.translate(b.x, b.y); drawCan(c, BALL.r, b.spin, fire); c.restore();
    }
    // tekne + Popeye + tahta
    const p = g.paddle;
    if (g.state !== 'dying') {
      c.save();
      c.translate(p.x, FIELD.paddleY);
      drawBoat(c, {
        w: p.w, t, bounce: p.bounce, flash: p.flash, bob: Math.sin(t * 2.2) * 1.2,
        cannon: g.powerOn('cannon'), anchor: g.powerOn('anchor'), spinach: g.powerOn('spinach'), cheer: g.state === 'clearing',
      });
      c.restore();
    }
    drawSea(c, W, this.x0, this.x1, this.y1, t, W.id === 'storm' ? 1.8 : 1);
    if (g.netCharges > 0) drawNet(c, FIELD.left, FIELD.right, FIELD.seaY - 2, t);
    this._fx(c, g.fx);
    this._weather(c, W, t);
    this._powerBar(c, g);
    if (g.serving && g.state === 'play') this._hint(c, t);
  }

  _fx(c, list) {
    for (const f of list) {
      const a = 1 - f.t / f.life;
      c.globalAlpha = Math.max(0, a);
      switch (f.kind) {
        case 'chip':
          c.save(); c.translate(f.x, f.y); c.rotate(f.rot);
          c.fillStyle = f.color; c.fillRect(-2.2 * f.s, -1.4 * f.s, 4.4 * f.s, 2.8 * f.s);
          c.strokeStyle = 'rgba(30,18,10,0.7)'; c.lineWidth = 0.5; c.strokeRect(-2.2 * f.s, -1.4 * f.s, 4.4 * f.s, 2.8 * f.s);
          c.restore(); break;
        case 'feather':
          c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.fillStyle = '#ffffff';
          c.beginPath(); c.ellipse(0, 0, 3.2 * f.s, 1.1 * f.s, 0, 0, Math.PI * 2); c.fill(); c.restore(); break;
        case 'star':
          c.fillStyle = f.color; c.beginPath(); c.arc(f.x, f.y, 2.2 * f.s, 0, Math.PI * 2); c.fill(); break;
        case 'drop':
          c.fillStyle = f.color; c.beginPath(); c.arc(f.x, f.y, 1.8 * f.s, 0, Math.PI * 2); c.fill(); break;
        case 'ring':
          c.strokeStyle = f.color; c.lineWidth = 3 * a; c.beginPath(); c.arc(f.x, f.y, f.r * (f.t / f.life), 0, Math.PI * 2); c.stroke(); break;
        case 'ripple':
          c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.4;
          c.beginPath(); c.ellipse(f.x, f.y, f.r * (f.t / f.life) + 4, (f.r * (f.t / f.life) + 4) * 0.25, 0, 0, Math.PI * 2); c.stroke(); break;
        case 'text':
          c.font = `900 11px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.lineWidth = 3; c.strokeStyle = '#1c1512'; c.strokeText(f.text, f.x, f.y); c.fillStyle = f.color; c.fillText(f.text, f.x, f.y); break;
        default:
          c.fillStyle = f.color; c.fillRect(f.x - 1.2, f.y - 1.2, 2.4, 2.4);
      }
    }
    c.globalAlpha = 1;
  }

  _weather(c, W, t) {
    if (W.weather === 'rain') {
      c.save(); c.strokeStyle = 'rgba(200,220,255,0.35)'; c.lineWidth = 1; c.beginPath();
      const span = this.x1 - this.x0, hgt = this.y1 - this.y0;
      for (let i = 0; i < 70; i++) {
        const x = this.x0 + ((i * 53.7 + t * 60) % span), y = this.y0 + ((i * 97.1 + t * 520) % hgt);
        c.moveTo(x, y); c.lineTo(x - 3, y + 12);
      }
      c.stroke(); c.restore();
      // şimşek
      this.nextBolt -= 1 / 60;
      if (this.nextBolt <= 0) { this.flashT = 0.25; this.nextBolt = 6 + Math.random() * 8; }
      if (this.flashT > 0) {
        this.flashT -= 1 / 60;
        c.fillStyle = `rgba(235,240,255,${Math.max(0, this.flashT) * 1.4})`;
        c.fillRect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0);
      }
    } else if (W.weather === 'snow') {
      c.save(); c.fillStyle = 'rgba(255,255,255,0.8)';
      const span = this.x1 - this.x0, hgt = this.y1 - this.y0;
      for (let i = 0; i < 50; i++) {
        const x = this.x0 + ((i * 71.3 + Math.sin(t + i) * 12 + t * 10) % span + span) % span, y = this.y0 + ((i * 43.9 + t * 38) % hgt);
        c.beginPath(); c.arc(x, y, 1 + (i % 3) * 0.6, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
  }

  /** Etkin güçler: üst kirişin altında simge + kalan süre halkası */
  _powerBar(c, g) {
    let i = 0;
    for (const p of POWERS) {
      const left = g.timers[p.id] || 0;
      if (!p.time || left <= 0) continue;
      const x = FIELD.left + 14 + i * 20, y = FIELD.top + 12;
      c.save(); c.translate(x, y); c.scale(0.95, 0.95); drawPowerBadge(c, p.id, p.color); c.restore();
      c.strokeStyle = '#fff6c8'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, 8.6, -Math.PI / 2, -Math.PI / 2 + (left / p.time) * Math.PI * 2); c.stroke();
      i++;
    }
  }

  _hint(c, t) {
    const a = 0.65 + Math.sin(t * 5) * 0.35;
    c.save();
    c.globalAlpha = a;
    c.font = `900 17px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#1c1512';
    const y = FIELD.paddleY - 60;
    c.strokeText(this.t('ready'), FIELD.W / 2, y);
    c.fillStyle = '#ffe36b'; c.fillText(this.t('ready'), FIELD.W / 2, y);
    c.restore();
  }

  // ==================== ANA MENÜ ====================
  drawMenu(t) {
    const c = this.c;
    if (!this.menuBg) {
      this.menuBg = this._layer((cc) => {
        drawBackdrop(cc, 0, this.x0, this.x1, this.y0, this.y1);
        MENU_ROWS.forEach((row, r) => row.split('').forEach((ch, col) => {
          if (ch === '.') return;
          cc.save();
          cc.translate(GRID.x0 + col * GRID.w, 140 + r * GRID.h);
          const type = ch === 'T' ? 'tnt' : ch === 'S' ? 'iron' : 'plank';
          BRICK_DRAW[type](cc, GRID.w, GRID.h, { color: BRICK_COLORS[ch] || '#c08a52', dmg: 0 });
          cc.restore();
        }));
        drawLogo(cc, FIELD.W / 2, Math.max(this.y0 + 12, 20), 50);
      });
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.menuBg, 0, 0);
    this._field(c);
    prep(c);
    const bx = 195 + Math.sin(t * 1.25) * 140, by = 470 + Math.cos(t * 2.5) * 55;
    c.save(); c.translate(bx, by); c.scale(1.5, 1.5); drawCan(c, BALL.r, t * 6, false); c.restore();
    c.save();
    c.translate(195 + Math.sin(t * 1.25 + 0.4) * 60, FIELD.paddleY);
    drawBoat(c, { w: 84, t, cheer: true, bob: Math.sin(t * 2) * 1.2 });
    c.restore();
    drawSea(c, WORLDS[0], this.x0, this.x1, this.y1, t);
  }
}
