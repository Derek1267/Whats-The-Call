// The front page, and the first file the site runs. A real play goes on the big board, stops at the read and asks what the call is.
// Everything else starts from js/app.js, which comes once this page has settled, or the moment someone presses something that needs it.
import { SPORTS } from './sports.js';
import { compute, isRead, jobs, kids, sentence } from './engine.js';
import { box, field, picture, radius, scene, wrap } from './draw.js';
import { Board, calm, fade, put } from './board.js';
import { build } from './make.js';
import * as plays from './library/first.js';
import { ICON, lineIcon } from './icons.js';
import { dist, esc, r2 } from './util.js';

const page = document.documentElement, home = document.querySelector('#home'), $ = s => home.querySelector(s), $$ = s => [...home.querySelectorAll(s)];
const read = k => { try { return JSON.parse(localStorage.getItem('whatsthecall.' + k)); } catch { return null; } };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- the plays ---------- */
// Who you are in each sport and what you could do when the play stops at the read, in the order of the play's own options. Then the step the three pictures show, and whose job.
const SHOW = {
  basketball: { d: plays.pickAndRoll, me: '1', am: '1, the point guard', say: ['Pass to 5', 'Keep it'], step: 1, job: '5' },
  rugby: { d: plays.cutBack, me: '10', am: '10, the fly-half', say: ['Switch with 12', 'Go wide to 13'], step: 1, job: '12' },
  football: { d: plays.slantAndFlat, me: 'QB', am: 'the quarterback', say: ['Slant to X', 'Flat to H'], step: 0, job: 'X' },
  hockey: { d: plays.twoOnOne, me: 'LW', am: 'the left wing', say: ['Pass across', 'Shoot'], step: 1, job: 'RW' },
  soccer: { d: plays.throughBall, me: '10', am: '10, in midfield', say: ['Play it in behind', 'Into 9\'s feet'], step: 1, job: '11' },
}, ORDER = Object.keys(SHOW), casts = {};
const make = s => { const p = build(s, SHOW[s].d), b = box(p); p.rot = b.h > b.w ? 1 : 0; return p; }; // a rink lies on its side here
function cast(s) {
  if (casts[s]) return casts[s]; const play = make(s), at = play.steps.findIndex((x, i) => isRead(play, i)); play.players.find(p => p.team === 'o' && p.l === SHOW[s].me).name = 'You'; play.names = true;
  return casts[s] = { ...SHOW[s], play, C: compute(play), at, ways: kids(play, at), turn: 0 };
}

/* ---------- the big board ---------- */
let sport = SHOW[read('sport')] ? read('sport') : 'basketball', stays = !!SHOW[read('sport')]; // it goes from sport to sport until someone has picked one
let open = false, seen = true, moving = !calm.matches, phase = 'run', next = null, raf = 0;
const going = () => open && seen && moving;
// Waits, but only while someone is looking.
function wait(ms, then, each) { next = { ms, left: ms, then, each }; tick(); }
function tick() {
  let was = performance.now(); const f = now => {
    if (!next || !going()) return; next.left -= Math.min(100, Math.max(0, now - was)); was = now; next.each?.(Math.max(0, next.left / next.ms));
    if (next.left > 0) raf = requestAnimationFrame(f); else { const { then } = next; next = null; then(); }
  }; cancelAnimationFrame(raf); raf = requestAnimationFrame(f);
}
const stage = new Board($('#stage'), { step: say, choose: ask, draw: lean, state: () => { if (phase === 'told' && !stage.running && stage.t >= 1 && stage.next == null) wait(2600, onward); } });
const write = (sel, html) => { const e = $(sel); if (put(e, html)) fade(e, 220); };
// Every line of text has its own fixed place, so nothing moves while the words change.
function say() { const c = cast(sport); write('#asksay', phase === 'ask' ? `${esc(cap(c.play.steps[c.ways[c.turn]].when))}. <span>What's the call?</span>` : esc(c.play.steps[stage.i].note)); }
function head(html, cls = '') { $('#askhead').className = cls; write('#askhead', html); }
function answers(on, right, picked) {
  const c = cast(sport); $$('[data-on=answer]').forEach((b, i) => {
    const mark = right == null ? '' : i === right ? 'yes' : i === picked ? 'no' : 'rest'; b.className = 'btn ' + mark; b.setAttribute('aria-disabled', !on); put(b.firstElementChild, mark === 'yes' ? ICON.check : mark === 'no' ? ICON.close : ''); put(b.lastElementChild, esc(c.say[i]));
  });
}
const clock = k => { $('#clock').style.transform = `scaleX(${r2(k)})`; };
// Puts a sport on the board. Where someone has asked for less motion it goes straight to the question.
function deal(s) {
  sport = s; const c = cast(s); phase = 'run'; next = null; clock(0); $('#stage').classList.remove('asking'); stage.stop(); stage.pick = {}; stage.load(c.play, c.C); $$('.sports [data-on]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === s));
  head(`<b>${esc(c.play.name)}</b><span>You are ${esc(c.am)}.</span>`); answers(false); if (!moving) { stage.i = c.at; stage.t = 1; ask(); return; } stage.go(0); if (going()) stage.start();
}
function ask() { phase = 'ask'; $('#stage').classList.add('asking'); answers(true); stage.draw(); say(); if (moving) wait(9000, () => tell(null), clock); }
function tell(picked) {
  const c = cast(sport), right = c.turn, way = c.ways[right], [word, cls] = picked == null ? ['Here\'s the call.', ''] : picked === right ? ['That\'s the call.', 'yes'] : ['Not this time.', 'no'];
  phase = 'told'; next = null; clock(0); $('#stage').classList.remove('asking'); answers(false, right, picked); head(`<b>${word}</b>`, cls); if (picked != null) $('#heard').textContent = `${word} ${c.play.steps[way].note}`;
  if (moving) stage.choose(way); else { stage.pick[c.play.steps[c.at].id] = c.play.steps[way].id; stage.go(way, 1); }
}
// The next time round, the defender does the other thing.
function onward() { const c = cast(sport); c.turn = 1 - c.turn; deal(stays ? sport : ORDER[(ORDER.indexOf(sport) + 1) % ORDER.length]); }
// At the question, an arrow shows which way the defender is about to go.
function lean() {
  if (!stage.toks) return; let g = stage.toks.previousElementSibling; if (!g.matches('.leans')) { stage.gone.insertAdjacentHTML('afterend', '<g class="leans"></g>'); g = stage.gone.nextElementSibling; }
  const c = cast(sport), l = phase === 'ask' && c.C[c.ways[c.turn]].tracks[c.play.steps[c.at].read]?.poly; if (!l) { put(g, ''); return; }
  const r = stage.r, a = l[0], z = l[l.length - 1], d = dist(a, z) || 1, end = Math.max(d, r * 4), x = (z[0] - a[0]) / d, y = (z[1] - a[1]) / d, at = (k, o = 0) => `${r2(a[0] + x * k - y * o)} ${r2(a[1] + y * k + x * o)}`;
  put(g, `<path class="lean" d="M${at(r * 2)}L${at(end)}M${at(end - r * .75, r * .7)}L${at(end)}L${at(end - r * .75, -r * .7)}" fill="none" stroke="${c.play.dfn}" stroke-width="${r2(r * .34)}" stroke-linecap="round" stroke-linejoin="round"/>`);
}
function hold() { const b = $('[data-on=hold]'), word = moving ? 'Pause' : 'Play'; put(b, moving ? ICON.pause : ICON.play); b.setAttribute('aria-label', word); b.title = word; }

/* ---------- one play, three ways to see it ---------- */
function ways() {
  const { job, step: i } = SHOW[sport], play = make(sport), C = compute(play), P = play.players.find(p => p.team === 'o' && p.l === job), line = play.steps[i].acts.find(a => a.pid === P.id && a.pts), A = SPORTS[sport].acts;
  const scale = $('#way1').clientWidth / box(play).w || 0, r = radius(play, scale), still = { attrs: 'aria-hidden="true"' }, dot = ([x, y]) => `<circle cx="${x}" cy="${y}" r="${r2(r * .42)}" fill="#f5b400" stroke="#1e1036" stroke-width="${r2(r * .12)}"/>`;
  put($('#way1'), wrap(play, field(play) + scene(play, C, i, { scale, blind: true, sel: line.id }) + line.pts.map(dot).join(''), still.attrs)); put($('#way2'), wrap(play, field(play) + scene(play, C, i, { scale, blind: true, t: .6, playing: true }), still.attrs)); put($('#way3'), picture(play, C, i, { ...still, scale, blind: true, focus: P.id }));
  const kinds = Object.entries(A).filter(([, a]) => !a.d), some = [...kinds.filter(([, a]) => !a.ball).slice(0, 3), kinds.find(([, a]) => a.name === 'Pass')];
  put($('#waytools'), some.map(([k, a]) => `<span class="${k === line.type ? 'on' : ''}">${lineIcon(a)}${a.name}</span>`).join('')); put($('#wayjob'), `<span class="bdg" style="--c:#fff">${esc(P.l)}</span><span>${esc(sentence(jobs(play, C, P.id)[i]))}</span>`);
}

// The five fields, each with its own play on it, drawn once someone is near them.
new IntersectionObserver((l, o) => { if (l.some(e => e.isIntersecting)) { o.disconnect(); for (const e of $$('[data-field]')) { const p = make(e.dataset.field); put(e, picture(p, compute(p), 0, { mini: true, attrs: 'aria-hidden="true"' })); fade(e, 220); } } }, { rootMargin: '400px' }).observe($('.fields'));

/* ---------- the same phase from both sides ---------- */
const SIDES = { o: plays.handsToTheEdge, d: plays.drift }, sides = {}; let duel, side = 'o', near = false;
function face(v) {
  side = v; sides[v] ??= build('rugby', SIDES[v]); duel ??= new Board($('#duel'), { step: () => write('#duelsay', esc(duel.play.steps[duel.i].note)) }); duel.loop = true; duel.stop(); duel.load(sides[v]); duel.go(0); write('#duelname', esc(sides[v].name));
  $$('[data-on=side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); if (open && near && moving) duel.start();
}

/* ---------- pressing things ---------- */
const ON = {
  sport: b => { stays = true; const v = b.dataset.v, again = v === sport && phase !== 'run'; if (again) cast(v).turn = 1 - cast(v).turn; try { localStorage.setItem('whatsthecall.sport', JSON.stringify(v)); } catch { /* it is asked again next time */ } front.picked?.(v); deal(v); ways(); },
  answer: b => { if (phase === 'ask') tell(+b.dataset.v); },
  hold: () => { moving = !moving; hold(); if (moving) front.start(); else rest(); },
  side: b => face(b.dataset.v),
};
home.addEventListener('click', e => { const b = e.target.closest('[data-on]'); if (b) ON[b.dataset.on](b); });
const rest = () => { cancelAnimationFrame(raf); stage.stop(); duel?.stop(); };
// app.js starts and stops this page as people come and go, hears which sport they pick here, and presses again what was pressed before it was ready.
export const front = {
  picked: null, get sport() { return sport; }, stop() { open = false; rest(); },
  ready() { page.removeEventListener('click', want); page.classList.remove('waiting'); const b = pressed; pressed = null; return b; },
  start(s) { open = true; if (s) stays = true; if (!stage.play || (s && s !== sport)) { deal(s || sport); ways(); } else if (going()) { if (next) tick(); else if (phase !== 'ask') stage.start(); } if (near && moving) duel?.start(); },
};
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!open) return; if (seen) front.start(); else { cancelAnimationFrame(raf); stage.stop(); } }, { threshold: .2 }).observe($('#stage'));
new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !duel) face('o'); else if (near && open && moving) duel.start(); else duel?.stop(); }, { rootMargin: '80px' }).observe($('#duel'));
hold(); if (!page.classList.contains('away')) {
  if (!document.hidden) await new Promise(ok => requestAnimationFrame(() => setTimeout(ok))); // the page itself is drawn first, and then the board starts
  front.start(); page.classList.remove('other');
}

/* ---------- the rest of the site ---------- */
// Everything else starts from js/app.js. It comes once this page has settled, right away when the address opens something else, and the moment someone is about to press something that needs it.
let pressed = window.early?.button, coming = null;
const site = () => coming ??= (window.rest?.(), import('./app.js').catch(() => {
  coming = pressed = null; page.classList.remove('waiting', 'away'); front.start(); const t = document.querySelector('#toast'); t.textContent = 'The rest of the site did not load. Check your connection, then try again.'; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 6000);
}));
const want = e => { const b = e.target.closest('[data-act]'); if (!b || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); pressed = b; page.classList.add('waiting'); site(); };
page.removeEventListener('click', window.early); page.addEventListener('click', want); for (const n of ['pointerover', 'pointerdown', 'focusin']) page.addEventListener(n, e => { if (e.target.closest?.('[data-act]')) site(); }, { passive: true });
for (const n of ['hashchange', 'popstate']) addEventListener(n, () => site());
if (pressed?.dataset.on) { const b = pressed; pressed = null; b.click(); } else if (pressed) page.classList.add('waiting');
if (pressed || page.classList.contains('away')) site(); else (async () => {
  if (navigator.connection?.saveData) return; if (document.readyState !== 'complete') await new Promise(ok => addEventListener('load', ok)); await new Promise(ok => window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 2000 }) : setTimeout(ok, 300)); site();
})();
// The first stop of the Tab key: past the links at the top, to whatever page is open.
document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); const m = document.querySelector('main:not([hidden])'); m.tabIndex = -1; m.focus(); });
// This page may have come from the copy on the device, see sw.js. When the site turns out to be newer, show that right away, unless someone is already using the page: then it is there next time.
if (!window.claude?.use && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.addEventListener('message', e => {
  if (e.data !== 'new' || window.used || performance.now() > 15000) return;
  try { if (Date.now() - sessionStorage.getItem('whatsthecall.swapped') < 60000) return; sessionStorage.setItem('whatsthecall.swapped', Date.now()); } catch { return; } // once a minute at most
  location.reload();
});
