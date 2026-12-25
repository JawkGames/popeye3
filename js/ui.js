// Arayüz (HTML katmanı): ana menü, gösterge (HUD), dokunmatik tuşlar, duraklatma, bölüm sonu, oyun bitti, bölümler, dil penceresi.
// Tüm pencereler tek "panel" kalıbından açılır; düğmeler data-act ile act() içindeki eylemlere bağlanır.

import { LEVELS_PER_WORLD, WORLDS, POWERS, META, levelLabel, worldOf } from './config.js';
import { LANGUAGES } from './lang/index.js';
import { ads } from './ads.js';
import { drawPowerBadge } from './cizim/nesneler.js';
import { drawPopeyeHead } from './cizim/popeye.js';
import { prep } from './cizim/lib.js';

const $ = (id) => document.getElementById(id);
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const SPK = '<path d="M3 9v6h4l5 4V5L7 9H3z"/>';
const W1 = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"';
const ICON = {
  sound: [
    svg(`${SPK}<path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" ${W1}/>`),
    svg(`${SPK}<path d="M19.5 6v6.6a2 2 0 1 1-1.5-1.9V6z"/><path d="M14.5 5l8 12" ${W1}/>`),
    svg(`${SPK}<path d="M16 9l5 6M21 9l-5 6" ${W1}/>`),
  ],
  pause: svg('<rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/>'),
  full: svg(`<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" ${W1}/>`),
  globe: svg(`<circle cx="12" cy="12" r="9" ${W1}/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" ${W1}/>`),
  film: svg('<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9.2v5.6l5-2.8z" fill="#fff"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z"/>'),
  close: svg(`<path d="M6 6l12 12M18 6L6 18" ${W1}/>`),
  lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/>'),
  left: svg('<path d="M15.5 4.5L7 12l8.5 7.5z"/>'),
  right: svg('<path d="M8.5 4.5L17 12l-8.5 7.5z"/>'),
  anchor: svg(`<circle cx="12" cy="5" r="2.2" ${W1}/><path d="M12 7.2V21M7.5 10.5h9M4.5 13.5c0 4.2 3.4 7.5 7.5 7.5s7.5-3.3 7.5-7.5" ${W1}/>`),
};

const urlCache = new Map();
/** Kodla çizilen simgeyi resim adresine çevirir (bir kez) */
function drawnURL(key, draw, scale = 104) {
  if (!urlCache.has(key)) {
    const cv = document.createElement('canvas');
    cv.width = 112; cv.height = 112;
    const c = cv.getContext('2d');
    prep(c);
    c.translate(56, 56);
    c.scale(scale, scale);
    draw(c);
    let url = '';
    try { url = cv.toDataURL(); } catch (_) { /* yok say */ }
    urlCache.set(key, url);
  }
  return urlCache.get(key);
}
const lifeURL = () => drawnURL('life', (c) => drawPopeyeHead(c));
const powerURL = (p) => drawnURL(`p:${p.id}`, (c) => drawPowerBadge(c, p.id, p.color), 7.4);
const fmt = (n) => Math.round(n).toLocaleString('en-US');

export class UI {
  constructor({ save, audio, loc, input }) {
    this.save = save;
    this.audio = audio;
    this.loc = loc;
    this.input = input;
    this.game = null;
    this.panel = null;   // açık pencerenin adı
    this.hud = {};       // HUD'da en son gösterilen değerler (yalnızca değişince yazılır)
    this.busy = false;   // reklam gösterilirken düğmeler kilitli
    this.t = (k, v) => this.loc.t(k, v);
  }

  bind(game) {
    this.game = game;
    $('btnPause').innerHTML = ICON.pause;
    for (const id of ['btnFs', 'btnFsMenu']) $(id).innerHTML = ICON.full;
    $('btnLang').innerHTML = ICON.globe;
    $('btnL').innerHTML = ICON.left;
    $('btnR').innerHTML = ICON.right;
    $('btnFire').innerHTML = ICON.anchor;
    this.refreshSound();
    $('credit').textContent = `Jawk Games · v${META.surum}`;

    const on = (id, fn) => $(id).addEventListener('click', () => { this.audio.unlock(); this.audio.play('click', 0.6); fn(); });
    on('btnPlay', () => this.startGame(() => game.newGame(1)));
    on('btnContinue', () => { const cp = this.save.checkpoint; if (cp) this.startGame(() => game.continueFrom(cp)); });
    on('btnLevels', () => this.open('levels'));
    on('btnHowto', () => this.open('howto'));
    on('btnLang', () => this.open('lang'));
    on('btnSoundMenu', () => this.cycleSound());
    on('btnSound', () => this.cycleSound());
    on('btnFs', () => this.fullscreen());
    on('btnFsMenu', () => this.fullscreen());
    on('btnPause', () => this.pause());
    $('modal').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || this.busy) return;
      this.audio.unlock();
      this.audio.play('click', 0.6);
      this.act(b.dataset.act, b.dataset.arg);
    });
    this.input.onPause = () => { if (this.panel === 'pause') this.close(); else this.pause(); };
    this.input.onFullscreen = () => this.fullscreen();
    this.applyTexts();
  }

  /** Oyun alanının ekrandaki yeri: HUD ve dokunmatik tuşlar bu dikdörtgene oturur */
  layout(r) {
    const st = $('stage').style;
    st.left = `${r.x}px`; st.top = `${r.y}px`; st.width = `${r.w}px`; st.height = `${r.h}px`;
    st.setProperty('--u', `${r.h / 100}px`);
  }

  applyTexts() {
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = this.t(el.dataset.i18n); });
    this.hud = {};
  }

  // ==================== ortak ====================
  refreshSound() {
    const s = this.audio.soundState;
    $('btnSound').innerHTML = ICON.sound[s];
    $('btnSoundMenu').innerHTML = ICON.sound[s];
  }

  cycleSound() {
    this.audio.cycleSound();
    this.save.touch();
    this.refreshSound();
  }

  /** Tam ekran (tarayıcıda; uygulamada zaten tam ekran). Dikey oyun: dikey kalır. */
  fullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    const p = el.requestFullscreen ? el.requestFullscreen() : null;
    if (p && p.then) p.then(() => { try { screen.orientation.lock('portrait').catch(() => {}); } catch (_) { /* desteklenmiyor */ } }).catch(() => {});
  }

  toast(text, color) {
    const el = document.createElement('div');
    el.className = 'toast';
    if (color) el.style.background = `linear-gradient(180deg, #fffbe6 0%, ${color} 140%)`;
    el.textContent = text;
    $('toasts').appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }

  banner(lines, ms) {
    const el = $('banner');
    el.innerHTML = lines.map((l, i) => `<div class="b${i}">${l}</div>`).join('');
    el.classList.remove('hidden', 'show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => el.classList.add('hidden'), ms);
  }

  showHint() {}
  hideHint() {}

  // ==================== ekranlar ====================
  showMenu() {
    this.close(true);
    this.game.quit();
    this.input.enabled = false;
    $('hud').classList.add('hidden');
    $('touch').classList.add('hidden');
    $('banner').classList.add('hidden');
    $('menu').classList.remove('hidden');
    $('btnContinue').classList.toggle('hidden', !this.save.checkpoint);
  }

  startGame(fn) {
    this.close(true);
    $('menu').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('touch').classList.remove('hidden');
    this.input.reset();
    this.input.enabled = true;
    this.hud = {};
    fn();
  }

  levelBanner(g) {
    const w = g.world;
    this.banner([this.t(`w.${w}`), `${this.t('level')} ${levelLabel(g.level)}`], 1600);
  }

  updateHud(g) {
    const h = this.hud;
    if (h.score !== g.score) { h.score = g.score; $('hudScore').textContent = fmt(g.score); }
    if (h.best !== this.save.hiScore) { h.best = this.save.hiScore; $('hudBest').textContent = `${this.t('best')} ${fmt(this.save.hiScore)}`; }
    if (h.lives !== g.lives) {
      h.lives = g.lives;
      $('hudLives').innerHTML = `<img alt="" src="${lifeURL()}">`.repeat(Math.max(0, g.lives));
    }
    if (h.level !== g.level) { h.level = g.level; $('hudLevel').textContent = levelLabel(g.level); }
  }

  // ==================== pencereler ====================
  open(name, html) {
    this.panel = name;
    const body = html || this[`_${name}`]();
    $('panel').className = `panel p-${name}`;
    $('panel').innerHTML = body;
    $('modal').classList.remove('hidden');
    if (this.game.inLevel) this.game.paused = true;
    this.input.reset();
  }

  close(silent) {
    if (!this.panel && silent) return;
    this.panel = null;
    $('modal').classList.add('hidden');
    $('panel').innerHTML = '';
    if (this.game && this.game.inLevel) this.game.paused = false;
  }

  pause() {
    const g = this.game;
    if (!g.inLevel || this.panel || g.state === 'over' || g.state === 'done') return;
    this.open('pause');
  }

  _head(title, closable = true) {
    return `<div class="head"><h2>${title}</h2>${closable ? `<button class="ico x" data-act="close">${ICON.close}</button>` : ''}</div>`;
  }

  _pause() {
    const t = this.t;
    return `${this._head(t('paused'), false)}
      <div class="stack">
        <button class="btn big" data-act="close">${t('resume')}</button>
        <button class="btn" data-act="restart">${t('restart')}</button>
        <button class="btn" data-act="menu">${t('menu')}</button>
      </div>`;
  }

  _levels() {
    const t = this.t, un = this.save.unlocked;
    let html = this._head(t('levels'));
    html += '<div class="worlds">';
    WORLDS.forEach((W, w) => {
      html += `<div class="wrow"><div class="wname" style="background:linear-gradient(180deg, ${W.sky[0]}, ${W.sea[1]})">${w + 1} · ${t(`w.${w}`)}</div><div class="wst">`;
      for (let s = 0; s < LEVELS_PER_WORLD; s++) {
        const n = w * LEVELS_PER_WORLD + s + 1, locked = n > un;
        html += locked ? `<button class="lv locked" disabled>${ICON.lock}</button>` : `<button class="lv" data-act="level" data-arg="${n}">${levelLabel(n)}</button>`;
      }
      html += '</div></div>';
    });
    return `${html}</div>`;
  }

  _howto() {
    const t = this.t;
    const steps = t('h').map((line, i) => `<li><b class="num">${i + 1}</b><span>${line}</span></li>`).join('');
    const powers = POWERS.map((p) => `<div class="pw"><img alt="" src="${powerURL(p)}"><div><b>${t(`p.${p.id}`)[0]}</b><p>${t(`p.${p.id}`)[1]}</p></div></div>`).join('');
    return `${this._head(t('howto'))}<div class="scroll"><ol class="how">${steps}</ol><div class="pws">${powers}</div></div>`;
  }

  _lang() {
    const cur = this.loc.lang;
    return `${this._head(this.t('language'))}<div class="langs">${LANGUAGES.map((l) => `<button class="lang${l.code === cur ? ' cur' : ''}" data-act="lang" data-arg="${l.code}"><i>${l.flag}</i>${l.name}</button>`).join('')}</div>`;
  }

  showClear(g) {
    const t = this.t, w = worldOf(g.level);
    const rows = () => `<div class="rows"><div><span>${t('levelScore')}</span><b>${fmt(g.levelScore)}</b></div>
      <div><span>${t('total')}</span><b>${fmt(g.score)}</b></div></div>`;
    this.open('clear', `${this._head(t('clear'), false)}<div class="sub">${t(`w.${w}`)} · ${levelLabel(g.level)}</div>
      <div id="clrRows">${rows()}</div>
      <div class="stack">
        ${g.levelScore > 0 ? `<button class="btn ad short" data-act="x2">${ICON.play}<span>${t('x2')}</span><small>${t('adShort')}</small></button>` : ''}
        <button class="btn big" data-act="next">${t('next')}</button>
        <button class="btn ghost" data-act="menu">${t('menu')}</button>
      </div>`);
    this._rows = rows;
  }

  showGameOver(g) {
    const t = this.t;
    this.open('over', `${this._head(t('gameover'), false)}<div class="sub">${t('score')} ${fmt(g.score)} · ${t('level')} ${levelLabel(g.level)}</div>
      <div class="stack">
        <button class="btn ad big" data-act="here">${ICON.film}<span>${t('contHere')}</span><small>${t('adLong')}</small></button>
        <button class="btn" data-act="restart">${t('contLevel')}</button>
        <button class="btn ghost" data-act="menu">${t('menu')}</button>
      </div>`);
  }

  showVictory(g) {
    const t = this.t;
    this.open('victory', `${this._head(t('victory'), false)}<div class="sub">${t('victorySub')}</div>
      <div class="rows"><div><span>${t('total')}</span><b>${fmt(g.score)}</b></div></div>
      <div class="stack"><button class="btn big" data-act="again">${t('playAgain')}</button><button class="btn" data-act="menu">${t('menu')}</button></div>`);
  }

  // ==================== düğme eylemleri ====================
  /** Ödüllü reklam gösterir; ödül kazanıldıysa true */
  async reward(long) {
    this.busy = true;
    $('modal').classList.add('busy');
    const ok = await (long ? ads.showRewarded() : ads.showRewardedInterstitial());
    this.busy = false;
    $('modal').classList.remove('busy');
    if (!ok) this.toast(this.t('adFail'));
    return ok;
  }

  async act(name, arg) {
    const g = this.game;
    switch (name) {
      case 'close': this.close(); break;
      case 'menu': this.showMenu(); break;
      case 'restart': this.startGame(() => g.restartLevel()); break;
      case 'level': this.startGame(() => g.newGame(Number(arg))); break;
      case 'again': this.startGame(() => g.newGame(1)); break;
      case 'lang':
        if (await this.loc.setLanguage(arg)) { this.save.settings.lang = arg; this.save.touch(); this.applyTexts(); }
        this.close();
        break;
      case 'x2':
        if (await this.reward(false)) {
          g.doubleLevelScore();
          const b = $('panel').querySelector('[data-act="x2"]');
          if (b) b.remove();
          $('clrRows').innerHTML = this._rows();
        }
        break;
      case 'next':
        this.busy = true;
        this.close(true);
        g.paused = true;
        await g.nextLevel();
        this.busy = false;
        break;
      case 'here':
        if (await this.reward(true)) { this.close(true); g.continueHere(); }
        break;
      default: break;
    }
  }
}

