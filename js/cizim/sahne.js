// Sahne çizimleri: dünya gökyüzü + ufuk manzarası (SCENERY tablosu), iskele çerçevesi, deniz, logo, kapak ve ikon.
// Hepsi mantıksal birimde (oyun alanı 390 x 700) çizilir; ekranın alan dışındaki kısmı da aynı sahneyle dolar.

import { FIELD, WORLDS, GRID, BRICK_COLORS } from '../config.js';
import { INK, TAU, FONT, prep, circ, ell, rr, poly, line, star, tone, rgba, seeded } from './lib.js';
import { drawPopeye } from './popeye.js';
import { drawBoat, drawCan, BRICK_DRAW } from './nesneler.js';

// ==================== GÖKYÜZÜ ====================
function sky(c, W, x0, x1, y0) {
  const g = c.createLinearGradient(0, y0, 0, FIELD.seaY);
  g.addColorStop(0, W.sky[0]);
  g.addColorStop(1, W.sky[1]);
  c.fillStyle = g;
  c.fillRect(x0, y0, x1 - x0, FIELD.seaY - y0 + 2);
}

function stars(c, x0, x1, y0, n, R) {
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), y = y0 + R() * (FIELD.seaY * 0.6 - y0);
    c.globalAlpha = 0.4 + R() * 0.6;
    circ(c, x, y, 0.5 + R() * 1.1, '#ffffff', 0);
  }
  c.globalAlpha = 1;
}

function sunDisc(c, x, y, r, col, night) {
  c.save();
  const g = c.createRadialGradient(x, y, r * 0.5, x, y, r * 3.2);
  g.addColorStop(0, rgba(col, night ? 0.35 : 0.55));
  g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r * 3.2, 0, TAU); c.fill();
  circ(c, x, y, r, col, 0);
  if (night) { circ(c, x - r * 0.3, y - r * 0.2, r * 0.22, tone(col, -0.12), 0); circ(c, x + r * 0.35, y + r * 0.3, r * 0.15, tone(col, -0.12), 0); }
  c.restore();
}

export function cloud(c, x, y, s, col = '#ffffff', a = 0.9) {
  c.save();
  c.globalAlpha = a;
  ell(c, x, y, s * 1.6, s * 0.55, col, 0);
  ell(c, x - s * 0.55, y - s * 0.3, s * 0.75, s * 0.55, col, 0);
  ell(c, x + s * 0.4, y - s * 0.45, s * 0.9, s * 0.7, col, 0);
  c.restore();
}

// ---------- ufuk manzaraları (dünya başına bir çizici) ----------
const H0 = () => FIELD.seaY; // ufuk çizgisi = deniz yüzeyi
const SCENERY = {
  harbor(c, cx) {
    const y = H0();
    ell(c, cx - 120, y + 4, 150, 34, '#6fa86a', 0);
    ell(c, cx + 150, y + 6, 120, 26, '#5f9a62', 0);
    // deniz feneri
    const lx = cx + 128;
    ell(c, lx, y + 2, 44, 14, '#8a8f8a', 0);
    poly(c, [[lx - 11, y - 6], [lx + 11, y - 6], [lx + 7, y - 92], [lx - 7, y - 92]], '#f4f1ea', 1.2);
    for (const k of [0.25, 0.55]) poly(c, [[lx - 11 + 4 * k * 1.1, y - 6 - 86 * k], [lx + 11 - 4 * k * 1.1, y - 6 - 86 * k], [lx + 10 - 4 * (k + 0.14), y - 6 - 86 * (k + 0.14)], [lx - 10 + 4 * (k + 0.14), y - 6 - 86 * (k + 0.14)]], '#e0453a', 0);
    rr(c, lx - 10, y - 106, 20, 14, 3, '#ffe9a0', 1.2);
    poly(c, [[lx - 12, y - 106], [lx + 12, y - 106], [lx, y - 118]], '#d23a2e', 1.2);
    // iskele evleri
    for (let i = 0; i < 4; i++) {
      const hx = cx - 190 + i * 26, hh = 18 + (i % 2) * 8;
      rr(c, hx, y - hh, 22, hh, 1, ['#e2c89a', '#c6dff0', '#f0b49a', '#d8e8b0'][i], 0.9);
      poly(c, [[hx - 2, y - hh], [hx + 24, y - hh], [hx + 11, y - hh - 10]], '#a8453a', 0.9);
    }
  },
  sunset(c, cx) {
    const y = H0();
    // yelkenli silüeti
    const sx = cx - 110;
    poly(c, [[sx - 34, y - 8], [sx + 34, y - 8], [sx + 24, y + 2], [sx - 26, y + 2]], '#3b2133', 0);
    line(c, sx, y - 8, sx, y - 70, '#3b2133', 2);
    poly(c, [[sx + 2, y - 68], [sx + 30, y - 18], [sx + 2, y - 14]], '#4a2a40', 0);
    poly(c, [[sx - 2, y - 60], [sx - 26, y - 16], [sx - 2, y - 14]], '#4a2a40', 0);
    ell(c, cx + 160, y + 4, 140, 22, '#5a3048', 0);
  },
  tropic(c, cx) {
    const y = H0();
    const ix = cx + 105;
    ell(c, ix, y + 4, 90, 22, '#f3d690', 0);
    ell(c, ix - 30, y + 2, 40, 12, '#e4c27a', 0);
    for (const [px, h, lean] of [[ix - 24, 70, -0.18], [ix + 18, 54, 0.22]]) {
      c.save();
      c.translate(px, y - 4);
      c.rotate(lean);
      c.lineWidth = 5; c.strokeStyle = '#8a5a32'; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-6, -h * 0.5, 0, -h); c.stroke();
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.55;
        c.save(); c.translate(0, -h); c.rotate(a + Math.PI / 2);
        ell(c, 0, -14, 5, 16, '#3c9a3e', 0.8);
        c.restore();
      }
      circ(c, 2, -h + 3, 3, '#7a4a20', 0);
      c.restore();
    }
    ell(c, cx - 150, y + 6, 110, 16, '#7fd0a0', 0);
  },
  storm(c, cx) {
    const y = H0();
    ell(c, cx - 140, y + 6, 160, 40, '#1d2a3e', 0);
    ell(c, cx + 170, y + 8, 120, 30, '#22304a', 0);
    // uzak gemi feneri
    rr(c, cx + 112, y - 60, 8, 56, 1, '#33405a', 0);
    circ(c, cx + 116, y - 64, 5, '#ffe9a0', 0);
  },
  arctic(c, cx) {
    const y = H0();
    for (const [x, w, h] of [[cx - 140, 70, 60], [cx - 80, 40, 34], [cx + 130, 90, 80], [cx + 60, 34, 26]]) {
      poly(c, [[x - w / 2, y + 2], [x - w * 0.2, y - h], [x + w * 0.05, y - h * 0.8], [x + w * 0.25, y - h * 0.95], [x + w / 2, y + 2]], '#f4fbff', 1);
      poly(c, [[x + w * 0.05, y - h * 0.8], [x + w * 0.25, y - h * 0.95], [x + w / 2, y + 2], [x + w * 0.1, y + 2]], '#cfe6f6', 0);
    }
  },
  cove(c, cx) {
    const y = H0();
    // kaya koy
    poly(c, [[cx - 260, y + 4], [cx - 230, y - 90], [cx - 170, y - 120], [cx - 120, y - 60], [cx - 90, y + 4]], '#2a1f40', 0);
    poly(c, [[cx + 90, y + 4], [cx + 140, y - 70], [cx + 200, y - 110], [cx + 260, y + 4]], '#2a1f40', 0);
    // korsan gemisi silüeti
    const sx = cx - 30;
    poly(c, [[sx - 46, y - 12], [sx + 50, y - 12], [sx + 38, y + 2], [sx - 38, y + 2]], '#1a1230', 0);
    for (const [mx, mh] of [[sx - 18, 64], [sx + 16, 78]]) {
      line(c, mx, y - 12, mx, y - 12 - mh, '#1a1230', 2.2);
      rr(c, mx - 15, y - mh + 6, 30, 20, 2, '#2b1f48', 0);
      rr(c, mx - 12, y - mh * 0.55, 24, 16, 2, '#2b1f48', 0);
    }
    circ(c, sx + 16, y - 92, 4, '#ffe9b0', 0);
  },
};

/** Statik arka plan: gökyüzü, güneş/ay, bulutlar, ufuk manzarası, iskele çerçevesi. x0..x1 / y0..y1: ekranın kapladığı mantıksal alan */
export function drawBackdrop(c, worldIdx, x0, x1, y0, y1) {
  const W = WORLDS[worldIdx], R = seeded(worldIdx * 97 + 5), cx = FIELD.W / 2;
  c.save();
  prep(c);
  sky(c, W, x0, x1, y0);
  if (W.night) stars(c, x0, x1, y0, 120, R);
  const sunY = W.id === 'sunset' ? FIELD.seaY - 40 : 150;
  const sunR = W.id === 'sunset' ? 60 : 28;
  if (W.id !== 'storm') sunDisc(c, W.id === 'sunset' ? cx + 40 : cx + 120, sunY, sunR, W.sun, W.night);
  const cloudCol = W.id === 'storm' ? '#55627e' : W.id === 'sunset' ? '#ffc6a0' : W.night ? '#4a3a78' : '#ffffff';
  const nC = W.id === 'storm' ? 14 : 7;
  for (let i = 0; i < nC; i++) cloud(c, x0 + R() * (x1 - x0), y0 + 40 + R() * 320, 14 + R() * 22, cloudCol, W.id === 'storm' ? 0.95 : 0.75);
  (SCENERY[W.id] || (() => {}))(c, cx);
  drawFrame(c, W, y0);
  c.restore();
}

/** İskele çerçevesi: iki yan direk + üst kiriş (oyun alanını çevreler) */
export function drawFrame(c, W, y0 = 0) {
  const col = W.frame, top = FIELD.top, bottom = FIELD.seaY + 18;
  const post = (x, w) => {
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, tone(col, -0.35)); g.addColorStop(0.4, tone(col, 0.18)); g.addColorStop(1, tone(col, -0.4));
    rr(c, x, top - 22, w, bottom - top + 22, 3, g, 1.2);
    for (let y = top + 30; y < bottom; y += 90) {
      rr(c, x - 1.5, y, w + 3, 7, 2, '#c9b07a', 1);
      line(c, x - 1, y + 2.4, x + w + 1, y + 4.6, '#8c7040', 0.8);
    }
  };
  post(0, FIELD.left);
  post(FIELD.right, FIELD.W - FIELD.right);
  const g = c.createLinearGradient(0, top - 20, 0, top);
  g.addColorStop(0, tone(col, 0.2)); g.addColorStop(1, tone(col, -0.3));
  rr(c, -4, top - 20, FIELD.W + 8, 20, 4, g, 1.2);
  c.save(); c.globalAlpha = 0.3;
  for (let x = 10; x < FIELD.W; x += 46) line(c, x, top - 18, x + 18, top - 2, tone(col, -0.5), 0.8);
  c.restore();
  // halat
  c.lineWidth = 2.4; c.strokeStyle = '#d9bf86';
  c.beginPath();
  for (let i = 0; i < 4; i++) { const a = 10 + i * 92.5, b = a + 92.5; c.moveTo(a, top - 4); c.quadraticCurveTo((a + b) / 2, top + 8, b, top - 4); }
  c.stroke();
}

// ==================== DENİZ (canlı) ====================
export function drawSea(c, W, x0, x1, y1, t, rough = 1) {
  const y = FIELD.seaY;
  const g = c.createLinearGradient(0, y, 0, y1);
  g.addColorStop(0, W.sea[0]);
  g.addColorStop(1, W.sea[1]);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x0, y1);
  for (let x = x0; x <= x1 + 8; x += 8) c.lineTo(x, y + Math.sin(x * 0.045 + t * 1.8) * 2.2 * rough + Math.sin(x * 0.11 - t * 2.6) * 1.2 * rough);
  c.lineTo(x1, y1);
  c.closePath();
  c.fill();
  // köpük çizgisi
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.beginPath();
  for (let x = x0; x <= x1 + 8; x += 8) c.lineTo(x, y + Math.sin(x * 0.045 + t * 1.8) * 2.2 * rough + Math.sin(x * 0.11 - t * 2.6) * 1.2 * rough);
  c.stroke();
  // dalga parıltıları
  c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  for (let i = 0; i < 26; i++) {
    const wy = y + 12 + (i % 6) * ((y1 - y - 12) / 6);
    const wx = x0 + (((i * 97.3 + t * (14 + (i % 4) * 6)) % (x1 - x0 + 40)) - 20);
    c.moveTo(wx, wy); c.quadraticCurveTo(wx + 7, wy - 3, wx + 14, wy);
  }
  c.stroke();
}

// ==================== LOGO ====================
export function drawLogo(c, cx, top, size) {
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const row = (str, y, s, c1, c2, rot) => {
    c.save();
    c.translate(cx, y);
    c.rotate(rot);
    c.font = `900 ${s}px ${FONT}`;
    c.shadowColor = 'rgba(20, 10, 4, 0.45)';
    c.shadowBlur = s * 0.22;
    c.shadowOffsetY = s * 0.09;
    c.lineWidth = s * 0.3; c.strokeStyle = INK; c.strokeText(str, 0, s * 0.055);
    c.shadowColor = 'transparent';
    c.lineWidth = s * 0.16; c.strokeStyle = '#fff9e6'; c.strokeText(str, 0, 0);
    const g = c.createLinearGradient(0, -s * 0.48, 0, s * 0.48);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    c.fillStyle = g;
    c.fillText(str, 0, 0);
    c.restore();
  };
  row('POPEYE', top + size * 0.55, size, '#ff734f', '#c9231a', -0.035);
  row('BRICK', top + size * 1.7, size * 1.32, '#fff07a', '#f08910', 0.025);
  c.restore();
}

// ==================== KAPAK (yükleme + ana menü) ====================
const COVER_ROWS = ['aaaaaaaaaaaa', 'bbbbbbbbbbbb', 'cccc.Tc.cccc', 'dddddddddddd', 'eeeSeeeeSeee', 'ffffffffffff'];

/** Kapak sahnesi; W x H piksel tuvale sığdırır. t: saniye */
export function drawCover(c, Wpx, Hpx, t, withLogo = true) {
  const k = Math.max(Wpx / FIELD.W, Hpx / FIELD.H);
  const ox = (Wpx - FIELD.W * k) / 2, oy = (Hpx - FIELD.H * k) / 2;
  const x0 = -ox / k, x1 = (Wpx - ox) / k, y0 = -oy / k, y1 = (Hpx - oy) / k;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.translate(ox, oy);
  c.scale(k, k);
  drawBackdrop(c, 0, x0, x1, y0, y1);
  // sandıklar (logo altında)
  const by = 230;
  COVER_ROWS.forEach((row, r) => row.split('').forEach((ch, col) => {
    if (ch === '.') return;
    c.save();
    c.translate(GRID.x0 + col * GRID.w, by + r * GRID.h);
    const type = ch === 'T' ? 'tnt' : ch === 'S' ? 'iron' : 'plank';
    const draw = BRICK_DRAW[type];
    draw(c, GRID.w, GRID.h, { color: BRICK_COLORS[ch] || '#c08a52', dmg: 0 });
    c.restore();
  }));
  // uçan konserve
  const bx = 195 + Math.sin(t * 1.3) * 110, byy = 420 + Math.cos(t * 2.1) * 60;
  c.save(); c.translate(bx, byy); c.scale(1.6, 1.6); drawCan(c, 6.5, t * 6, false); c.restore();
  // Popeye ve teknesi
  c.save();
  c.translate(195, FIELD.paddleY + Math.sin(t * 2) * 1.5);
  drawBoat(c, { w: 86, t, cheer: true, bob: Math.sin(t * 2) * 1.2 });
  c.restore();
  drawSea(c, WORLDS[0], x0, x1, y1, t);
  if (withLogo) drawLogo(c, FIELD.W / 2, Math.max(y0 + 18, 40), 54);
  c.restore();
}

/** Uygulama ikonu: şeffaf zeminde sevinen Popeye + köşede ıspanak konservesi (S piksel kare). k: figürün kareye oranı */
export function drawIcon(c, S, k = 1, bg = null) {
  c.save();
  prep(c);
  if (bg) { c.fillStyle = bg; c.fillRect(0, 0, S, S); }
  c.translate(S * 0.5, S * (0.5 + 0.06 * k));
  c.scale(S * k * 0.92, S * k * 0.92);
  drawPopeye(c, { view: 'front', walk: 0, moving: false, time: 0, cheer: true });
  c.restore();
  c.save();
  c.translate(S * (0.5 + 0.3 * k), S * (0.5 - 0.27 * k));
  c.scale(S * k * 0.024, S * k * 0.024);
  drawCan(c, 6.5, 0.4, false);
  c.restore();
}
