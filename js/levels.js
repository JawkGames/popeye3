// Bölüm desenleri. Her bölüm 12 sütunluk bir ızgaradır.
//   .  boş          *  dünyanın renk paletinden satıra göre renk     a..h  sabit renk
//   S  demir sandık  X  kırılmaz çelik   T  barut fıçısı   C  hazine sandığı
// Elle çizilen desenler (HAND) + tohumlu üretici (şekil tablosu SHAPES). Her bölüm aynı tohumla hep aynı çıkar.

import { GRID, WORLDS, LEVELS_PER_WORLD, LEVEL_COUNT, worldOf, BRICKS, PATTERN_KEYS } from './config.js';

const HAND = [
  [ // şeritler
    '............',
    '.**********.',
    '.**********.',
    '.**********.',
    '.**********.',
    '.**********.',
  ],
  [ // piramit
    '.....**.....',
    '....****....',
    '...******...',
    '..********..',
    '.**********.',
    '************',
  ],
  [ // çapa
    '.....SS.....',
    '....S..S....',
    '.....SS.....',
    '..********..',
    '.....**.....',
    '.....**.....',
    '.....**.....',
    '.*...**...*.',
    '.**..**..**.',
    '..********..',
    '....****....',
  ],
  [ // kalp
    '.***....***.',
    '*****..*****',
    '************',
    '*****CC*****',
    '.**********.',
    '..********..',
    '...******...',
    '....****....',
    '.....**.....',
  ],
  [ // ıspanak konservesi
    '..SSSSSSSS..',
    '..********..',
    '..dddddddd..',
    '..dhhddhhd..',
    '..ddhhhhdd..',
    '..dddddddd..',
    '..********..',
    '..SSSSSSSS..',
  ],
  [ // dama
    '*.*.*.*.*.*.',
    '.*.*.*.*.*.*',
    '*.*.*T*.*.*.',
    '.*.*.*.*.*.*',
    '*.*.*.*.*.*.',
    'XX..XXXX..XX',
  ],
  [ // yelkenli
    '.....S......',
    '.....S**....',
    '.....S***...',
    '.....S****..',
    '.....S*****.',
    '.....S......',
    'SSSSSSSSSSSS',
    '.**********.',
    '..***CC***..',
  ],
  [ // elmas
    '.....**.....',
    '....*TT*....',
    '...******...',
    '..***CC***..',
    '...******...',
    '....****....',
    '.....**.....',
  ],
  [ // kale
    'X.X.X..X.X.X',
    '************',
    '*SSSSSSSSSS*',
    '*S********S*',
    '*S**TCCT**S*',
    '*S********S*',
    '*SSSSSSSSSS*',
  ],
  [ // balık
    '....*****...',
    '..*********.',
    '.***h******.',
    '***********.',
    '.**********.',
    '..*********.',
    '....*****...',
  ],
  [ // deniz feneri
    '.....aa.....',
    '....hhhh....',
    '.....aa.....',
    '.....hh.....',
    '.....aa.....',
    '....hhhh....',
    '....aaaa....',
    '...SSSSSS...',
    '************',
  ],
  [ // dalgalar
    '**...**...**',
    '.**.**.**.**',
    '..**...**...',
    '............',
    '**...**...**',
    '.**.**.**.**',
    '..**...**...',
    'XX..XXXX..XX',
  ],
];

// Sol yarı (6 sütun) için şekil kuralları: (c, r, R) -> dolu mu. Sağ yarı ayna.
const SHAPES = [
  (c, r) => (c + r) % 3 !== 0,                                   // çapraz şeritler
  (c, r, R) => r < R - Math.abs(5.5 - c) * 0.9,                   // ters piramit
  (c, r) => c % 2 === 0 || r % 3 === 0,                           // sütunlar
  (c, r) => Math.abs(Math.sin((c + r * 0.7) * 0.9)) > 0.35,       // dalga
  (c, r, R) => r === 0 || r === R - 1 || c === 0 || c === 5 || (r % 2 === 0 && c > 1), // çerçeve
  (c, r) => (Math.floor(c / 2) + r) % 2 === 0,                    // büyük dama
  (c, r, R) => Math.hypot(c - 5.5, r - R / 2) < R * 0.55 && Math.hypot(c - 5.5, r - R / 2) > R * 0.2, // halka
  (c, r) => c >= 2 - (r % 3),                                     // basamaklar
  (c, r, R) => r > 0 && (c + r) % 4 !== 1 && r < R,               // ızgara
  (c, r, R) => Math.abs(c - 2.5) + Math.abs(r - R / 2) < R * 0.55, // ikiz elmas
];

function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

function fromHand(rows) {
  return rows.map((row) => (row + '............').slice(0, GRID.cols));
}

function generate(n) {
  const R = rng(n * 7919 + 13);
  const d = (n - 1) / (LEVEL_COUNT - 1);
  const rows = Math.min(GRID.rows - 4, 6 + Math.floor(d * 6) + Math.floor(R() * 3));
  const shape = SHAPES[(n * 3 + Math.floor(R() * SHAPES.length)) % SHAPES.length];
  const out = [];
  for (let r = 0; r < rows; r++) {
    let half = '';
    for (let c = 0; c < 6; c++) half += shape(c, r, rows) ? '*' : '.';
    out.push(half + half.split('').reverse().join(''));
  }
  return out;
}

/** Desen satırlarını tuğla listesine çevirir; zorluk süslemeleri (demir, çelik, fıçı, sandık) burada eklenir. */
function build(n, rows, hand) {
  const w = worldOf(n), W = WORLDS[w], R = rng(n * 104729 + 7);
  const d = (n - 1) / (LEVEL_COUNT - 1);
  const pal = W.palette;
  const shift = Math.floor(R() * pal.length);
  const grid = rows.map((row) => row.split(''));
  // zorluk süslemeleri (simetrik kalsın diye sol yarıda seçilip aynalanır)
  const ironChance = hand ? d * 0.22 : 0.04 + d * 0.3;
  const steelChance = w >= 2 && !hand ? 0.03 + d * 0.05 : 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < 6; c++) {
      if (grid[r][c] !== '*') continue;
      const roll = R();
      let ch = '*';
      if (roll < steelChance && r > 0 && r < grid.length - 1) ch = 'X';
      else if (roll < steelChance + ironChance) ch = 'S';
      grid[r][c] = ch;
      if (grid[r][11 - c] === '*') grid[r][11 - c] = ch;
    }
  }
  // barut fıçıları ve hazine sandığı (elle çizilmiş desende yoksa)
  const flat = rows.join('');
  const filled = [];
  grid.forEach((row, r) => row.forEach((ch, c) => { if (ch === '*') filled.push([r, c]); }));
  const pick = () => filled.splice(Math.floor(R() * filled.length), 1)[0];
  if (!flat.includes('T') && n > 3) for (let i = 0; i < 1 + Math.floor(d * 3) && filled.length > 4; i++) { const p = pick(); grid[p[0]][p[1]] = 'T'; }
  if (!flat.includes('C') && n % 2 === 0 && filled.length > 2) { const p = pick(); grid[p[0]][p[1]] = 'C'; }

  // çelikle tamamen kapanan sandık kalmasın: dört yanı kapalıysa alttaki/yandaki çeliği demire çevir
  const at = (r, c) => (r < 0 ? '.' : r >= grid.length ? '.' : c < 0 || c >= GRID.cols ? 'X' : grid[r][c]);
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < GRID.cols; c++) {
    const ch = grid[r][c];
    if (ch === '.' || ch === 'X') continue;
    const n = [[r + 1, c], [r - 1, c], [r, c - 1], [r, c + 1]];
    if (n.every(([rr, cc]) => at(rr, cc) === 'X')) {
      const open = n.find(([rr, cc]) => cc >= 0 && cc < GRID.cols && rr >= 0 && rr < grid.length);
      if (open) grid[open[0]][open[1]] = 'S';
    }
  }

  const bricks = [];
  grid.forEach((row, r) => row.forEach((ch, c) => {
    if (ch === '.' || ch === ' ') return;
    let type = 'plank', color = null;
    if (PATTERN_KEYS[ch]) type = PATTERN_KEYS[ch];
    else if (ch === '*') color = pal[(r + shift) % pal.length];
    else color = ch;
    const spec = BRICKS[type];
    let hp = spec.hp;
    if (spec.hpPerWorld) hp = Math.round(hp + w * spec.hpPerWorld);
    bricks.push({ c, r, type, color, hp, maxHp: hp });
  }));
  return bricks;
}

/** n: 1..LEVEL_COUNT -> { bricks:[{c,r,type,color,hp,maxHp}] } */
export function getLevel(n) {
  const k = (n - 1) % LEVELS_PER_WORLD, w = worldOf(n);
  let rows, hand = false;
  if (n === 1) { rows = fromHand(HAND[0]); hand = true; }
  else if (k % 3 === 0 || k === LEVELS_PER_WORLD - 1) {
    rows = fromHand(HAND[(w * 4 + Math.floor(k / 3) + 1) % HAND.length]);
    hand = true;
  } else rows = generate(n);
  return { bricks: build(n, rows, hand) };
}
