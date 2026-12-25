// Popeye Brick — tüm sabitler tek merkezde.
// Yeni tuğla = BRICKS'e bir satır, yeni güç = POWERS'a bir satır, yeni dünya = WORLDS'e bir satır.
// Oyun mantığı ve çizim bu tabloları okur; başka yerde sayı değiştirmek gerekmez.

import { deviceLanguage } from './lang/index.js';

// Oyun sürümü (her değişiklikte artırılır; Android sürüm adı da buradan okunur)
export const META = { surum: '1.0.0', ad: 'Popeye Brick' };

// ==================== REKLAM (AdMob) ====================
export const AD_CONFIG = {
  appId: 'ca-app-pub-7983529419004158~2762984305',
  interstitialId: 'ca-app-pub-7983529419004158/4838804108',          // geçiş
  rewardedInterstitialId: 'ca-app-pub-7983529419004158/1310301833',  // ödüllü geçiş (kısa)
  rewardedId: 'ca-app-pub-7983529419004158/1314171261',              // düz ödüllü (uzun)
  isTestMode: false,
  interstitialCooldown: 70, // iki geçiş reklamı arası en az (sn)
  afterRewardQuiet: 45,     // ödüllü reklamdan sonra geçiş reklamı çıkmayan süre (sn)
};

export const DEFAULT_SETTINGS = { lang: deviceLanguage(), muted: false, musicOff: false };

// ==================== ALAN (mantıksal birim; ekrana ölçeklenir) ====================
// Dikey oyun. Üstte gösterge bandı, ortada oyun alanı, altta deniz ve dokunmatik tuş bandı.
export const FIELD = {
  W: 390, H: 700,
  left: 15, right: 375,   // yan duvarların iç kenarı
  top: 66,                // üst direğin alt kenarı
  paddleY: 572,           // Popeye'nin başının üstündeki tahtanın üst kenarı (topun sektiği çizgi)
  seaY: 606,              // deniz yüzeyi: top bunun altına düşerse kaybolur
  barY: 640,              // dokunmatik tuş bandının başı
};
export const FIXED_DT = 1 / 60;
export const SUBSTEPS = 4;   // top fiziği her karede bu kadar alt adımda (hızlı topta delip geçmesin)

export const GRID = { cols: 12, rows: 16, w: 30, h: 16, x0: 15, y0: 100 };

export const PADDLE = {
  w: 66, h: 7,
  speed: 620,          // klavye / tuşla kayma hızı (birim/sn)
  grow: 1.55, shrink: 0.68,
  minW: 40, maxW: 120,
  maxAngle: 62,        // kenardan sekince dikeyden en fazla açı (derece)
};

export const BALL = {
  r: 6.5,
  speed: 300,          // 1. bölüm başlangıç hızı (birim/sn)
  speedPerLevel: 2.6,  // her bölümde artan
  speedMax: 520,
  accel: 3.2,          // bölüm içinde her saniye artan
  slowMul: 0.66,
  minVy: 0.26,         // yatay sıkışmayı önler: hız vektörünün dikey payı en az
  maxBalls: 9,
};

export const LIVES = { start: 3, max: 6, extraEvery: 25000 };

// ==================== TUĞLALAR ====================
// hp: vuruş sayısı (Infinity = kırılmaz), score: kırınca puan, drop: güç düşürme şansına ek,
// kind: çizim türü (render.js BRICK_DRAW). Renkli tuğlalar 'a'..'h' karakterleriyle desenlerde.
export const BRICK_COLORS = {
  a: '#e8473a', b: '#f2902c', c: '#f6cf3b', d: '#6ac04b', e: '#3cc2d6', f: '#3a7fe0', g: '#9a5ad6', h: '#f2f0e4',
};
export const BRICKS = {
  plank: { hp: 1, score: 50, drop: 0, kind: 'plank' },                 // renkli tahta sandık
  iron: { hp: 2, score: 80, drop: 0.04, kind: 'iron', hpPerWorld: 0.5 }, // demir kuşaklı sandık (dünya ilerledikçe sertleşir)
  steel: { hp: Infinity, score: 0, drop: 0, kind: 'steel' },           // kırılmaz çelik levha
  tnt: { hp: 1, score: 120, drop: 0, kind: 'tnt', blast: 1 },           // patlayınca çevresindeki 8 kareyi kırar
  chest: { hp: 1, score: 300, drop: 1, kind: 'chest' },                 // hazine sandığı: her zaman güç düşürür
};
// Desen karakteri -> tuğla türü
export const PATTERN_KEYS = { S: 'iron', X: 'steel', T: 'tnt', C: 'chest' };

// ==================== GÜÇLER ====================
// time: süre (sn, 0 = anında), weight: düşme olasılık ağırlığı, bad: kötü güç, color: kapsül rengi.
export const POWERS = [
  { id: 'spinach', time: 22, weight: 18, color: '#3ea845' },   // tekne büyür
  { id: 'multi', time: 0, weight: 15, color: '#3a7fe0' },      // her top üçe ayrılır
  { id: 'cannon', time: 12, weight: 11, color: '#d8432f' },    // tekneden gülle atılır
  { id: 'anchor', time: 20, weight: 11, color: '#7a8796' },    // top tekneye yapışır, dokununca fırlar
  { id: 'calm', time: 16, weight: 12, color: '#5ec7e8' },      // top yavaşlar
  { id: 'fire', time: 9, weight: 8, color: '#ff8a1f' },        // top tuğlaları delip geçer
  { id: 'net', time: 18, weight: 9, color: '#e6c37a' },        // güvenlik ağı: bir topu kurtarır
  { id: 'life', time: 0, weight: 3, color: '#ff5a8a' },        // +1 can
  { id: 'shrink', time: 12, weight: 7, color: '#6b4a8a', bad: true }, // tekne küçülür
];
export const POWER_DROP = 0.13;    // kırılan tuğla başına temel düşürme şansı
export const POWER_FALL = 115;     // düşme hızı (birim/sn)
export const CANNON = { every: 0.42, speed: 560, r: 3.6 };

// ==================== MARTILAR (uçan engel) ====================
export const GULL = { firstAt: 14, every: [11, 20], max: 2, speed: 62, score: 150, fromWorld: 0 };

// ==================== DÜNYALAR ====================
// Her dünya 10 bölüm. sky: gökyüzü, sea: deniz, sun: güneş/ay, frame: duvar ahşabı, night: yıldız + fener ışığı,
// weather: 'rain' | 'snow' | null, palette: bu dünyada desenlerin kullandığı renkli tuğla harfleri.
export const WORLDS = [
  { id: 'harbor', sky: ['#5fb8f0', '#d8f2ff'], sea: ['#2f8fd6', '#1a5fa6'], sun: '#ffe36b', frame: '#9a6436', palette: 'abcdef', weather: null },
  { id: 'sunset', sky: ['#f6834f', '#ffd9a0'], sea: ['#d0714f', '#6d3a6e'], sun: '#fff1a8', frame: '#7d4a2c', palette: 'abcfgh', weather: null },
  { id: 'tropic', sky: ['#38c8e8', '#e9fbff'], sea: ['#1fc1c2', '#0d7f9c'], sun: '#fff07a', frame: '#b07b44', palette: 'bcdegh', weather: null },
  { id: 'storm', sky: ['#1b2440', '#4a5a7e'], sea: ['#25426a', '#0e1d36'], sun: '#e8eefc', frame: '#5a4a3e', palette: 'aefgh', weather: 'rain', night: true },
  { id: 'arctic', sky: ['#9cc7ef', '#f2f9ff'], sea: ['#5f9fd0', '#2c5f94'], sun: '#fffbe0', frame: '#8a8f9a', palette: 'efgh', weather: 'snow' },
  { id: 'cove', sky: ['#1a1036', '#5b3d8c'], sea: ['#3b2f78', '#140c34'], sun: '#ffe9b0', frame: '#4b3224', palette: 'abcdefgh', weather: null, night: true },
];
export const LEVELS_PER_WORLD = 10;
export const LEVEL_COUNT = WORLDS.length * LEVELS_PER_WORLD;

export const worldOf = (n) => Math.min(WORLDS.length - 1, Math.floor((n - 1) / LEVELS_PER_WORLD));
export const levelLabel = (n) => `${worldOf(n) + 1}-${((n - 1) % LEVELS_PER_WORLD) + 1}`;
