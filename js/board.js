// A board that can run a play. It keeps the field, players and ball it has already drawn and only touches what changed,
// so a play runs smoothly on a phone, and players glide to a new spot instead of jumping.
import { compute, isRead, route } from './engine.js';
import { ballPos, box, crowd, field, layers, radius, slide, turn, wayOn, wrap } from './draw.js';
import { clamp, esc, r2 } from './util.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const fade = (el, ms = 200) => { if (!calm.matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }); };
const GLIDE = { duration: 300, easing: 'cubic-bezier(.3, .75, .25, 1)' };
const group = (cls, into) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', cls); into.append(g); return g; };
export const put = (g, html) => { if (g.html === html) return false; g.innerHTML = g.html = html; return true; };
const moveTo = (g, v) => { if (g.spot !== v) { g.setAttribute('transform', v); g.spot = v; } };

export class Board {
  constructor(el, on = {}) {
    this.el = el; this.on = on; this.speed = 1; this.t = 0; this.i = 0; this.hold = 0; this.pick = {}; this.scale = 1; this.w = this.h = 0;
    // The browser says how big the board is, so drawing never has to stop and measure the page.
    this.size = new ResizeObserver(([e]) => { this.w = e.contentRect.width; this.h = e.contentRect.height; if (this.play) this.draw(); }); this.size.observe(el);
  }
  quit() { this.stop(); this.size.disconnect(); }
  load(play, C, i = 0) { this.play = play; this.C = C || compute(play); this.i = Math.min(i, play.steps.length - 1); }
  get path() { return route(this.play, this.i, this.pick); }
  get next() { const p = this.path; return p[p.indexOf(this.i) + 1] ?? null; }
  asks() { return this.on.choose && isRead(this.play, this.i); }
  choose(i) { this.pick[this.play.steps[i].prev] = this.play.steps[i].id; this.stop(); this.i = i; this.t = 0; this.start(); }

  /* ---------- drawing ---------- */
  // The empty field, with layers on top for lines, players, the ball and whatever the editor adds.
  lay(key, soft) {
    const old = this.svg; this.key = key; this.el.insertAdjacentHTML('beforeend', wrap(this.play, field(this.play), 'class="field" role="img"')); this.svg = this.el.lastElementChild;
    const g = this.svg.firstElementChild; this.lines = group('lines', g); this.gone = group('gone', g); this.toks = group('toks', g); this.ball = group('ballwrap', g); group('in', this.ball); this.over = group('over', g); this.on_ = new Map(); this.bp = null;
    for (const e of [...this.el.children]) if (e !== this.svg && e !== old) e.remove();
    if (!old) return; if (!soft) { old.remove(); return; }
    old.setAttribute('class', 'field old'); old.setAttribute('aria-hidden', 'true'); const a = old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out' }); a.onfinish = a.oncancel = () => old.remove();
  }
  // Slides something from where it was to where it is now. Its own transform is already the new spot.
  glide(g, x, y, k = 1) {
    const e = g.firstElementChild, now = e.run?.playState === 'running' ? new DOMMatrixReadOnly(getComputedStyle(e).transform) : { e: 0, f: 0 }, [a, b] = wayOn(this.play, [x, y]);
    const from = [a / k + now.e, b / k + now.f]; e.run?.cancel(); if (Math.hypot(...from) > .05) e.run = e.animate([{ transform: `translate(${from[0]}px, ${from[1]}px)` }, { transform: 'translate(0px, 0px)' }], GLIDE);
  }
  draw(soft) {
    const p = this.play, key = [p.sport, p.view, p.surface, p.rot, p.side].join(), b = box(p), glide = soft && !calm.matches; if (!this.w || !this.h) return;
    this.scale = Math.min(this.w / b.w, this.h / b.h); this.r = radius(p, this.scale); this.turn = turn(p);
    const w = this.w / this.scale, x0 = p.rot ? b.x + b.w - w : b.x + (b.w - w) / 2; this.side = [x0, x0 + w];
    const fresh = key !== this.key; if (fresh) this.lay(key, glide); this.svg.setAttribute('aria-label', p.name);
    const l = layers(p, this.C, this.i, { t: this.t, scale: this.scale, side: this.side, focus: this.focus, ...(this.on.opts?.() || {}) }), seen = new Set(), step = p.steps[this.i].id, turned = step !== this.step; this.step = step; this.fs = l.fs;
    this.lines.classList.toggle('faint', !!this.running); if (put(this.lines, l.lines) && glide && turned && !fresh) fade(this.lines, 220);
    l.toks.forEach((k, n) => {
      seen.add(k.id); let g = this.on_.get(k.id); const add = !g;
      if (add) { g = group('tok', this.toks); g.dataset.p = k.id; group('in', g); this.on_.set(k.id, g); }
      if (this.toks.children[n] !== g) this.toks.insertBefore(g, this.toks.children[n] || null);
      const e = g.firstElementChild, was = g.nm && [g.nx, g.ny]; put(e, k.name ? `${k.svg}<g class="nm">${k.name}</g>` : k.svg); g.nm = k.name ? e.lastElementChild : null; g.half = k.half; g.nx = k.nx; g.ny = k.ny; g.lean = k.lean; g.tight = k.tight; g.classList.toggle('dim', !!k.dim);
      if (g.nm) { moveTo(g.nm, `translate(${k.nx} ${k.ny})`); g.nm.classList.toggle('away', !!k.hide); if (glide && !fresh && !add && was && (was[0] !== k.nx || was[1] !== k.ny)) g.nm.animate([{ transform: `translate(${was[0]}px, ${was[1]}px)` }, { transform: `translate(${k.nx}px, ${k.ny}px)` }], GLIDE); }
      moveTo(g, `translate(${r2(k.x)} ${r2(k.y)})${this.turn}`);
      if (!glide || fresh) g.firstElementChild.run?.cancel(); else if (add) fade(g.firstElementChild, 240); else this.glide(g, g.x - k.x, g.y - k.y); g.x = k.x; g.y = k.y;
    });
    for (const [id, g] of this.on_) if (!seen.has(id)) { this.on_.delete(id); if (!glide) { g.remove(); continue; } this.gone.append(g); const a = g.animate([{ opacity: 1 }, { opacity: 0 }], 180); a.onfinish = a.oncancel = () => g.remove(); }
    const q = l.ball, was = this.bp; this.ball.style.display = q ? '' : 'none'; this.bp = q;
    if (q) { put(this.ball.firstElementChild, q.svg); moveTo(this.ball, `translate(${r2(q.x)} ${r2(q.y)}) scale(${r2(q.k)})${this.turn}`); if (glide && was && !fresh) this.glide(this.ball, was.x - q.x, was.y - q.y, q.k); else this.ball.firstElementChild.run?.cancel(); }
    this.on.draw?.();
  }
  // One frame of the animation: players and ball only.
  move() {
    if (!this.svg) return; const c = this.C[this.i]; for (const [id, g] of this.on_) { const [x, y] = c.at(id, this.t); g.x = x; g.y = y; moveTo(g, `translate(${r2(x)} ${r2(y)})${this.turn}`); if (g.nm) moveTo(g.nm, `translate(${g.nx = g.lean || slide(this.play, x, y, g.half, this.side)} ${g.ny})`); }
    const all = [...this.on_.values()]; if (all.some(g => g.tight)) { crowd(this.play, all, this.r, this.fs); for (const g of all) if (g.tight) g.nm.classList.toggle('away', !!g.hide); }
    const q = ballPos(this.play, c, this.t, this.r); if (q) { this.bp = q; moveTo(this.ball, `translate(${r2(q.x)} ${r2(q.y)}) scale(${r2(q.k)})${this.turn}`); }
    this.on.tick?.();
  }
  pt(e) { const m = this.svg.firstElementChild.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [q.x, q.y]; }

  /* ---------- playing ---------- */
  go(i, t = 0) { this.stop(); this.i = clamp(i, 0, this.play.steps.length - 1); this.t = t; this.draw(true); this.on.step?.(); }
  start() {
    if (this.running) return;
    if (this.t >= 1) { if (this.asks()) { this.on.choose(); return; } this.i = this.next ?? 0; this.t = 0; }
    this.running = true; this.hold = .35; this.draw(true); this.on.step?.(); this.on.state?.();
    let was = performance.now(); const f = now => { if (!this.running) return; const dt = Math.min(.1, Math.max(0, now - was) / 1000); was = now; this.tick(dt * this.speed); this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f);
  }
  tick(dt) {
    if (this.hold > 0) { this.hold -= dt; return; }
    if (this.t >= 1) {
      if (this.on.wait?.()) return; // someone is still talking about this step
      if (this.asks()) { this.stop(); this.draw(); this.on.choose(); return; }
      const n = this.next; if (n != null) this.i = n; else if (this.loop) this.i = 0; else { this.stop(); this.draw(); return; }
      this.t = 0; this.hold = this.i ? .15 : .5; this.draw(true); this.on.step?.(); this.on.tick?.(); return;
    }
    this.t = Math.min(1, this.t + dt / this.play.steps[this.i].dur); this.move();
    if (this.t >= 1) this.hold = this.asks() ? .05 : this.next == null ? .9 : .4;
  }
  stop() { const r = this.running; this.running = false; cancelAnimationFrame(this.raf); if (r) this.on.state?.(); }
  toggle() { if (this.running) { this.stop(); this.draw(); } else this.start(); }
}
