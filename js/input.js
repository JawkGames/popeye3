// Girdi: parmakla sürükleme (tekne parmağı izler), dokunmatik ok + çapa tuşları, klavye.
// Oyun her karede: axis (-1..1), pointerX (alan birimi ya da null), fire (bu karede basıldı mı) okur.

const KEYS_LEFT = ['ArrowLeft', 'KeyA'];
const KEYS_RIGHT = ['ArrowRight', 'KeyD'];
const KEYS_FIRE = ['Space', 'ArrowUp', 'KeyW', 'Enter'];

export class Input {
  constructor() {
    this.keys = new Set();
    this.btnL = false;
    this.btnR = false;
    this.pointerX = null;    // sürüklenen parmağın alan x'i
    this.fire = false;       // bu karede fırlatma / atış isteği
    this.fireHeld = false;
    this.toField = null;     // render.js verir: ekran -> alan koordinatı
    this._drag = null;
    this.onPause = null;
    this.onFullscreen = null;
    this.enabled = false;
  }

  attach({ canvas, left, right, fire }) {
    const hold = (el, on) => {
      const down = (e) => { e.preventDefault(); on(true); el.classList.add('on'); };
      const up = () => { on(false); el.classList.remove('on'); };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    };
    hold(left, (v) => { this.btnL = v; });
    hold(right, (v) => { this.btnR = v; });
    hold(fire, (v) => { if (v && this.enabled) this.fire = true; this.fireHeld = v; });

    canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled || !this.toField) return;
      const p = this.toField(e.clientX, e.clientY);
      this._drag = { id: e.pointerId, x0: p.x, t0: performance.now(), moved: 0 };
      this.pointerX = p.x;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this._drag || e.pointerId !== this._drag.id) return;
      const p = this.toField(e.clientX, e.clientY);
      this._drag.moved = Math.max(this._drag.moved, Math.abs(p.x - this._drag.x0));
      this.pointerX = p.x;
    });
    const end = (e) => {
      if (!this._drag || e.pointerId !== this._drag.id) return;
      // Kısa dokunuş = fırlat (sürükleme değil)
      if (this._drag.moved < 12 && performance.now() - this._drag.t0 < 350 && this.enabled) this.fire = true;
      this._drag = null;
      this.pointerX = null;
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyO') { if (this.onFullscreen) this.onFullscreen(); return; }
      if (e.code === 'Escape' || e.code === 'KeyP') { if (this.onPause) this.onPause(); return; }
      if (KEYS_FIRE.includes(e.code) && !e.repeat && this.enabled) this.fire = true;
      if ([...KEYS_LEFT, ...KEYS_RIGHT, ...KEYS_FIRE].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.reset());
  }

  get axis() {
    const l = this.btnL || KEYS_LEFT.some((k) => this.keys.has(k));
    const r = this.btnR || KEYS_RIGHT.some((k) => this.keys.has(k));
    return (r ? 1 : 0) - (l ? 1 : 0);
  }

  get fireDown() { return this.fireHeld || KEYS_FIRE.some((k) => this.keys.has(k)); }

  endFrame() { this.fire = false; }

  reset() {
    this.keys.clear();
    this.btnL = this.btnR = this.fireHeld = false;
    this.fire = false;
    this._drag = null;
    this.pointerX = null;
  }
}
