// Oyun nesnelerinin kodla çizimi (mantıksal birimde; çağıran ölçekler):
// sandıklar (BRICK_DRAW tablosu), tekne + Popeye, ıspanak konservesi, güç kapsülleri (POWER_ICON tablosu), martı, gülle, ağ.

import { INK, TAU, fs, ell, circ, rr, rrPath, poly, line, star, tone, rgba, seeded, prep } from './lib.js';
import { drawPopeye } from './popeye.js';

const L = 1.1; // kenar çizgisi kalınlığı (birim)

// ==================== SANDIKLAR ====================
// Her çizici (c, w, h, o) alır: o = { color, dmg (0..1 hasar), world }
function crateBase(c, w, h, fill, dark) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, tone(fill, 0.28));
  g.addColorStop(0.5, fill);
  g.addColorStop(1, tone(fill, -0.22));
  rr(c, 0.6, 0.6, w - 1.2, h - 1.2, 2.4, g, L, dark);
}

function planks(c, w, h, col) {
  // tahta damarları
  c.save();
  rrPath(c, 1.2, 1.2, w - 2.4, h - 2.4, 2);
  c.clip();
  c.globalAlpha = 0.28;
  line(c, 1, h * 0.5, w - 1, h * 0.5, tone(col, -0.55), 0.8);
  const R = seeded(Math.round(w * 13 + h));
  for (let i = 0; i < 4; i++) {
    const y = 2.5 + R() * (h - 5);
    line(c, 3 + R() * 5, y, w * (0.4 + R() * 0.5), y + 0.4, tone(col, -0.4), 0.45);
  }
  c.globalAlpha = 0.35;
  rr(c, 2, 1.6, w - 4, 2.2, 1, '#ffffff', 0);
  c.restore();
  // köşe çivileri
  for (const x of [3.4, w - 3.4]) for (const y of [3.4, h - 3.4]) circ(c, x, y, 0.85, tone(col, -0.5), 0);
}

function cracks(c, w, h, dmg) {
  if (dmg <= 0) return;
  c.save();
  c.lineWidth = 0.7;
  c.strokeStyle = 'rgba(30,18,10,0.85)';
  c.beginPath();
  c.moveTo(w * 0.35, 1); c.lineTo(w * 0.45, h * 0.45); c.lineTo(w * 0.38, h * 0.7);
  c.moveTo(w * 0.45, h * 0.45); c.lineTo(w * 0.6, h * 0.55);
  if (dmg > 0.4) { c.moveTo(w * 0.8, h - 1); c.lineTo(w * 0.7, h * 0.5); c.lineTo(w * 0.78, h * 0.25); }
  c.stroke();
  c.restore();
}

export const BRICK_DRAW = {
  plank(c, w, h, o) {
    crateBase(c, w, h, o.color, INK);
    planks(c, w, h, o.color);
  },
  iron(c, w, h, o) {
    crateBase(c, w, h, '#b07a45', INK);
    planks(c, w, h, '#b07a45');
    // demir kuşaklar
    for (const x of [w * 0.2, w * 0.8]) {
      const g = c.createLinearGradient(x - 2, 0, x + 2, 0);
      g.addColorStop(0, '#5d6874'); g.addColorStop(0.5, '#c9d3de'); g.addColorStop(1, '#4c5662');
      rr(c, x - 2.3, 0.6, 4.6, h - 1.2, 0.8, g, 0.8);
      circ(c, x, 3.4, 0.8, '#2a3038', 0);
      circ(c, x, h - 3.4, 0.8, '#2a3038', 0);
    }
    cracks(c, w, h, o.dmg);
  },
  steel(c, w, h) {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#eef3f8'); g.addColorStop(0.45, '#9aa6b4'); g.addColorStop(0.55, '#c3ccd6'); g.addColorStop(1, '#66717e');
    rr(c, 0.6, 0.6, w - 1.2, h - 1.2, 1.6, g, L);
    rr(c, 2.4, 2.4, w - 4.8, h - 4.8, 1, null, 0.5, 'rgba(40,48,58,0.45)');
    for (const x of [3.6, w - 3.6]) for (const y of [3.6, h - 3.6]) { circ(c, x, y, 1.1, '#56606c', 0); circ(c, x - 0.3, y - 0.3, 0.45, '#ffffff', 0); }
    c.save(); c.globalAlpha = 0.5; line(c, w * 0.3, 2, w * 0.18, h - 2, '#ffffff', 1.2); c.restore();
  },
  tnt(c, w, h) {
    // yatık barut fıçısı
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e2593c'); g.addColorStop(0.5, '#b8321f'); g.addColorStop(1, '#7c1d12');
    rr(c, 1, 0.6, w - 2, h - 1.2, 6.5, g, L);
    for (const x of [w * 0.24, w * 0.76]) rr(c, x - 1.4, 0.8, 2.8, h - 1.6, 1, '#3a2a22', 0);
    rr(c, w * 0.34, h * 0.28, w * 0.32, h * 0.44, 1.5, '#f6e7c4', 0.7);
    c.fillStyle = INK;
    c.font = `900 ${h * 0.36}px Arial Black, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('TNT', w / 2, h / 2 + 0.3);
    c.save(); c.globalAlpha = 0.35; rr(c, 4, 1.6, w - 8, 2, 1, '#ffffff', 0); c.restore();
  },
  chest(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#a8663a'); g.addColorStop(1, '#6a3a1e');
    rr(c, 0.6, 0.6, w - 1.2, h - 1.2, 3, g, L);
    rr(c, 0.6, 0.6, w - 1.2, h * 0.42, 3, '#b8743f', L);
    for (const x of [3, w - 3]) rr(c, x - 1.3, 0.8, 2.6, h - 1.6, 0.8, '#f1c14a', 0.6);
    rr(c, 1, h * 0.38, w - 2, 2, 0.6, '#f1c14a', 0.6);
    rr(c, w / 2 - 2.6, h * 0.3, 5.2, 6, 1.2, '#ffd84d', 0.7);
    circ(c, w / 2, h * 0.3 + 3, 0.8, INK, 0);
    c.save(); c.globalAlpha = 0.6; star(c, w * 0.78, 3, 2.2, 0.6, 4, 0.3, '#fffbe0', 0); c.restore();
  },
};

/** Tuğla görünüm anahtarı (önbellek için): tür + renk + hasar kademesi */
export function brickKey(b) {
  const dmg = b.maxHp > 1 && b.hp !== Infinity ? Math.round((1 - b.hp / b.maxHp) * 3) : 0;
  return `${b.type}|${b.color || ''}|${dmg}`;
}

export function drawBrick(c, w, h, b, colors) {
  prep(c);
  const dmg = b.maxHp > 1 && b.hp !== Infinity ? 1 - b.hp / b.maxHp : 0;
  const draw = b.type === 'plank' ? BRICK_DRAW.plank : BRICK_DRAW[b.type];
  draw(c, w, h, { color: b.color ? colors[b.color] : '#c08a52', dmg });
}

// ==================== TEKNE + POPEYE + TAHTA (raket) ====================
// Popeye küçük teknesinde durur, başının üstünde uzun bir tahta taşır: konserve bu tahtadan seker.
// Başlangıç (0, 0) = tahtanın üst kenarının ortası. o: { w, t, cannon, anchor, spinach, cheer, bounce, flash, bob }
export const BOAT = { w: 60, top: 36, h: 16, popeyeY: 26.5, popeyeS: 44 };

export function drawBoat(c, o) {
  prep(c);
  const w = o.w, half = w / 2, t = o.t || 0, bob = o.bob || 0;
  // tekne gövdesi
  c.save();
  c.translate(0, bob);
  const bh = BOAT.w / 2, top = BOAT.top, hh = BOAT.h;
  // Popeye (gövdesi küpeştenin arkasında kalır)
  c.save();
  c.translate(0, BOAT.popeyeY - (o.bounce || 0) * 2.5);
  c.scale(BOAT.popeyeS, BOAT.popeyeS);
  drawPopeye(c, { view: 'front', walk: 0, moving: false, time: o.cheer ? t : 0, cheer: true });
  c.restore();
  const hull = () => {
    c.beginPath();
    c.moveTo(-bh - 5, top);
    c.lineTo(bh + 5, top);
    c.quadraticCurveTo(bh + 1, top + hh * 0.9, bh - 10, top + hh);
    c.lineTo(-bh + 10, top + hh);
    c.quadraticCurveTo(-bh - 1, top + hh * 0.9, -bh - 5, top);
    c.closePath();
  };
  const g = c.createLinearGradient(0, top, 0, top + hh);
  g.addColorStop(0, '#c9874c');
  g.addColorStop(1, '#7a4524');
  hull();
  c.fillStyle = g; c.fill();
  c.save();
  hull(); c.clip();
  c.globalAlpha = 0.3;
  for (let y = top + 4; y < top + hh; y += 4) line(c, -bh - 5, y, bh + 5, y, '#3a200f', 0.7);
  c.globalAlpha = 1;
  rr(c, -bh - 6, top + hh - 5, BOAT.w + 12, 3, 0, '#d8432f', 0);
  c.restore();
  hull(); c.lineWidth = L * 1.3; c.strokeStyle = INK; c.stroke();
  rr(c, -bh - 6, top - 2.2, BOAT.w + 12, 3.6, 1.8, '#f3ead2', L);
  // can simidi
  const lx = bh - 8, ly = top + 6;
  circ(c, lx, ly, 3.6, '#ffffff', L);
  c.save(); c.lineWidth = 2.2; c.strokeStyle = '#e8473a'; c.beginPath(); c.arc(lx, ly, 3.6, -0.4, 0.4); c.stroke(); c.beginPath(); c.arc(lx, ly, 3.6, 2.7, 3.5); c.stroke(); c.restore();
  circ(c, lx, ly, 1.6, '#8a5a32', 0);
  c.restore();

  // tahta (raket)
  const pg = c.createLinearGradient(0, 0, 0, 7);
  pg.addColorStop(0, o.spinach ? '#8ff07c' : '#e3b076');
  pg.addColorStop(1, o.spinach ? '#2f8f35' : '#9a6232');
  if (o.spinach) { c.save(); c.globalAlpha = 0.35 + Math.sin(t * 8) * 0.12; rr(c, -half - 3, -3, w + 6, 13, 5, '#b6ff8a', 0); c.restore(); }
  rr(c, -half, 0, w, 7, 3, pg, L);
  c.save();
  c.globalAlpha = 0.35;
  line(c, -half + 4, 3.6, half - 4, 3.6, '#4a2810', 0.6);
  rr(c, -half + 3, 0.9, w - 6, 1.6, 0.8, '#ffffff', 0);
  c.restore();
  for (const x of [-half + 4, half - 4]) circ(c, x, 3.5, 0.9, '#4a2810', 0);
  if (o.flash > 0) { c.save(); c.globalAlpha = Math.min(1, o.flash * 3); rr(c, -half, 0, w, 7, 3, '#fffbe0', 0); c.restore(); }
  // güç süsleri
  if (o.cannon) for (const s of [-1, 1]) {
    rr(c, s * (half - 7) - 2.8, -8, 5.6, 9, 1.6, '#2d2f36', L);
    circ(c, s * (half - 7), -8, 2.2, '#111', 0);
  }
  if (o.anchor) {
    c.save(); c.translate(0, 3.6); c.lineWidth = 1.3; c.strokeStyle = '#1f2c48';
    c.beginPath(); c.moveTo(0, -2.6); c.lineTo(0, 2.4); c.moveTo(-1.8, -1.4); c.lineTo(1.8, -1.4); c.stroke();
    c.beginPath(); c.arc(0, 0.2, 2.2, 0.25, Math.PI - 0.25); c.stroke();
    c.restore();
  }
}

// ==================== ISPANAK KONSERVESİ (top) ====================
export function drawCan(c, r, spin, fire) {
  prep(c);
  c.save();
  c.rotate(Math.sin(spin) * 0.5);
  const w = r * 1.7, h = r * 2.05;
  if (fire) {
    c.save(); c.globalAlpha = 0.7;
    circ(c, 0, 0, r * 1.7, 'rgba(255,140,30,0.35)', 0);
    circ(c, 0, 0, r * 1.25, 'rgba(255,220,80,0.45)', 0);
    c.restore();
  }
  const g = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, '#8d97a3'); g.addColorStop(0.35, '#eef2f6'); g.addColorStop(1, '#6f7884');
  rr(c, -w / 2, -h / 2, w, h, 1.6, g, 0.9);
  const lg = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  lg.addColorStop(0, '#2c8a33'); lg.addColorStop(0.4, '#5fd15a'); lg.addColorStop(1, '#1f6a27');
  rr(c, -w / 2, -h * 0.28, w, h * 0.56, 0, lg, 0.6);
  // yaprak
  c.save(); c.translate(0, 0.2); c.rotate(-0.5);
  ell(c, 0, 0, r * 0.46, r * 0.22, '#d9f7b0', 0);
  c.restore();
  ell(c, 0, -h / 2, w / 2, r * 0.28, '#dfe5ec', 0.7);
  c.restore();
}

// ==================== GÜÇ KAPSÜLLERİ ====================
const ICON = {
  spinach(c) { c.save(); c.rotate(-0.5); ell(c, 0, 0, 3.6, 1.7, '#dbffbc', 0.6); line(c, -3, 0, 3, 0, '#2c7a30', 0.5); c.restore(); },
  multi(c) { for (const [x, y] of [[-2.6, 1.4], [2.6, 1.4], [0, -2.2]]) circ(c, x, y, 1.6, '#e9f6ff', 0.5); },
  cannon(c) { circ(c, -1.2, 0.8, 2.3, '#24262c', 0.5); rr(c, -0.6, -2.8, 4.6, 2.6, 0.8, '#24262c', 0.5); },
  anchor(c) {
    c.lineWidth = 1.1; c.strokeStyle = '#f4f8ff';
    c.beginPath(); c.moveTo(0, -3.4); c.lineTo(0, 3); c.moveTo(-2, -1.8); c.lineTo(2, -1.8); c.stroke();
    c.beginPath(); c.arc(0, 0.5, 2.8, 0.2, Math.PI - 0.2); c.stroke();
  },
  calm(c) { c.lineWidth = 1.1; c.strokeStyle = '#ffffff'; for (const y of [-1.4, 1.6]) { c.beginPath(); c.moveTo(-3.6, y); c.quadraticCurveTo(-1.8, y - 1.6, 0, y); c.quadraticCurveTo(1.8, y + 1.6, 3.6, y); c.stroke(); } },
  fire(c) { c.beginPath(); c.moveTo(0, -3.8); c.quadraticCurveTo(3.4, -0.4, 2.2, 2.2); c.quadraticCurveTo(0, 4.2, -2.2, 2.2); c.quadraticCurveTo(-3.2, -0.6, 0, -3.8); fs(c, '#ffe066', 0.5); circ(c, 0, 1.4, 1.1, '#fff7d6', 0); },
  net(c) { c.lineWidth = 0.7; c.strokeStyle = '#5a3a1a'; for (let i = -3; i <= 3; i += 2) { line(c, i, -3, i, 3, '#5a3a1a', 0.7); line(c, -3, i, 3, i, '#5a3a1a', 0.7); } },
  life(c) { c.beginPath(); c.moveTo(0, 3.2); c.bezierCurveTo(-4.6, 0, -2.6, -3.8, 0, -1.6); c.bezierCurveTo(2.6, -3.8, 4.6, 0, 0, 3.2); fs(c, '#ffffff', 0.5); },
  shrink(c) { c.lineWidth = 1.2; c.strokeStyle = '#f2e6ff'; c.beginPath(); c.moveTo(-3.6, 0); c.lineTo(-0.8, 0); c.moveTo(-2, -1.4); c.lineTo(-0.8, 0); c.lineTo(-2, 1.4); c.moveTo(3.6, 0); c.lineTo(0.8, 0); c.moveTo(2, -1.4); c.lineTo(0.8, 0); c.lineTo(2, 1.4); c.stroke(); },
};

export function drawPower(c, id, color, t) {
  prep(c);
  const pulse = 1 + Math.sin(t * 8) * 0.05;
  c.save();
  c.scale(pulse, pulse);
  const g = c.createLinearGradient(0, -5.5, 0, 5.5);
  g.addColorStop(0, tone(color, 0.35)); g.addColorStop(1, tone(color, -0.3));
  rr(c, -10, -5.6, 20, 11.2, 5.6, g, 1);
  c.save(); c.globalAlpha = 0.45; rr(c, -7.5, -4.4, 15, 2.6, 1.3, '#ffffff', 0); c.restore();
  (ICON[id] || (() => {}))(c);
  c.restore();
}

/** Arayüz için güç simgesi (yuvarlak), ±7 birim */
export function drawPowerBadge(c, id, color) {
  prep(c);
  circ(c, 0, 0, 7, color, 1);
  c.save(); c.globalAlpha = 0.4; ell(c, -1.5, -3, 4, 1.8, '#ffffff', 0); c.restore();
  (ICON[id] || (() => {}))(c);
}

// ==================== MARTI ====================
export function drawGull(c, flap, dir, down) {
  prep(c);
  c.save();
  c.scale(dir < 0 ? -1 : 1, 1);
  if (down) c.rotate(1.2);
  const wy = Math.sin(flap) * 6;
  const wing = (s) => {
    c.beginPath();
    c.moveTo(-1, -1);
    c.quadraticCurveTo(-5, -4 - wy * s, -12, -1 - wy * s * 1.4);
    c.quadraticCurveTo(-6, 1, -1, 1.5);
    fs(c, s > 0 ? '#ffffff' : '#e4e9ef', 0.8);
    line(c, -12, -1 - wy * s * 1.4, -9, -0.4 - wy * s, '#2a2f36', 1.2);
  };
  wing(-0.7);
  ell(c, 0, 0, 7, 3.6, '#ffffff', 0.8);
  circ(c, 6, -2.2, 3, '#ffffff', 0.8);
  poly(c, [[8.6, -2.6], [12.6, -1.4], [8.6, -0.8]], '#ffc23a', 0.6);
  circ(c, 6.8, -2.8, 0.7, INK, 0);
  if (down) { line(c, 5.6, -3.6, 7.8, -1.8, INK, 0.6); line(c, 7.8, -3.6, 5.6, -1.8, INK, 0.6); }
  c.save(); c.scale(-1, 1); c.translate(2, 0); wing(1); c.restore();
  c.restore();
}

// ==================== GÜLLE + AĞ ====================
export function drawShot(c) {
  circ(c, 0, 0, 3.6, '#24262c', 0.8);
  circ(c, -1, -1, 1, '#9aa3ae', 0);
}

export function drawNet(c, x0, x1, y, t) {
  prep(c);
  c.save();
  c.lineWidth = 1.2;
  c.strokeStyle = '#e6c37a';
  c.beginPath();
  for (let x = x0; x <= x1; x += 6) c.lineTo(x, y + Math.sin(x * 0.12 + t * 3) * 1.2);
  c.stroke();
  c.globalAlpha = 0.55;
  for (let x = x0; x < x1; x += 10) line(c, x, y, x + 5, y + 6, '#e6c37a', 0.8);
  c.globalAlpha = 1;
  for (let x = x0 + 20; x < x1; x += 50) circ(c, x, y + Math.sin(x * 0.12 + t * 3) * 1.2, 2.6, '#ff6b4a', 0.8);
  c.restore();
}

export { rgba };
