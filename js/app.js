// Moving between pages, the editor, the team view and the dialogs. The front page is js/start.js, which loads this file. The other pages are in their own files.
import { SHAPES, SPORTS, SPORT_IDS, SURFACES, defaultDef, isBall, ours, theirs } from './sports.js';
import { across, flipX } from './setup.js';
import { LEVELS, LIBRARY, library, ofLibrary } from './plays.js';
import { apart, autoWhen, checks, clean, compute, describe, everyoneOn, isRead, jobs, keepSides, kids, newStep, optionLetter, order, parent, plain, position, prune, route, said, sentence, setFormation, setView, sideSize, simplify, stepName, tall, tidy, turnAround, watched, whenText, who } from './engine.js';
import { ballCurve, box as shown, picture, radius, wayOff } from './draw.js';
import { Board, calm, fade, put } from './board.js';
import { ICON, SPORT_ICON, lineIcon } from './icons.js';
import { morph } from './morph.js';
import * as store from './store.js';
import * as offline from './offline.js';
import * as voice from './voice.js';
import { front } from './start.js';
import { placed, putNames, team } from './team.js';
import { clamp, dist, esc, r2, uid } from './util.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement, dlg = $('#dlg');
const copy = v => JSON.parse(JSON.stringify(v)), cap = s => s.charAt(0).toUpperCase() + s.slice(1), gently = () => calm.matches ? 'auto' : 'smooth';
const S = { view: '', page: '', sport: SPORTS[store.recall('sport')] ? store.recall('sport') : 'basketball', play: null, C: null, i: 0, tool: 'move', sel: null, tab: 'step', pick: {}, group: [], side: '', lines: 'o', shTeam: 'o', shAt: 'mid', notes: new Map(), undo: [], redo: [] };

const EXTRA = { zone: ['Zone', 'Drag to draw an area to attack or cover.'], text: ['Note', 'Tap where you want the note.'], cone: ['Cone', 'Tap to drop a cone.'], erase: ['Erase', 'Tap a line, a note or a player to remove it.'] };
const COLS = { '#ffffff': 'White', '#a884ff': 'Lilac', '#7b3fe4': 'Purple', '#f5b400': 'Gold', '#ff6b7d': 'Pink', '#ff7a3d': 'Orange', '#3ecf8e': 'Green', '#4db8ff': 'Sky blue', '#2356d8': 'Blue', '#1e1036': 'Night' };
const playLabel = b => b.running ? ICON.pause + '<span>Pause</span>' : ICON.play + '<span>Play</span>';

// Messages sit inside an open dialog, because a dialog covers everything else on the page.
const note = $('#toast'); let noteT;
let warned = 0; // bad news about saving stays up, whatever is said right after it
function toast(m) { if (/^This browser is not letting/.test(m)) warned = Date.now(); else if (Date.now() - warned < 2000) return; const into = dlg.open ? dlg : document.body; if (note.parentElement !== into) into.append(note); note.textContent = m; note.getBoundingClientRect(); note.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => note.classList.remove('on'), 3200); }

// Fills part of the page. The same thing as last time is updated in place, anything else is swapped and fades in.
function paint(el, html, key = '') {
  if (el.key === key && el.html === html) return; const same = el.key === key && el.firstChild; el.key = key; el.html = html;
  if (same) morph(el, html); else el.innerHTML = html;
}
// Little pictures of plays are drawn a few at a time once the page has painted, so opening a list never holds things up.
const draws = new Map(), queue = []; let drawing = false;
const pic = (play, i = 0, C) => { const k = uid(); draws.set(k, () => { const p = typeof play === 'function' ? play() : play; return picture(p, C || compute(p), i, { mini: true, attrs: 'aria-hidden="true"' }); }); return `<span class="pic" data-pic="${k}"></span>`; };
function fill(root) {
  for (const e of root.querySelectorAll('[data-pic]')) { queue.push([e, draws.get(e.dataset.pic)]); draws.delete(e.dataset.pic); e.removeAttribute('data-pic'); }
  if (!drawing && queue.length) { drawing = true; requestAnimationFrame(some); }
}
function some() {
  const until = performance.now() + 6; do { const [e, f] = queue.shift(); e.innerHTML = f(); fade(e, 180); } while (queue.length && performance.now() < until);
  if (queue.length) requestAnimationFrame(some); else drawing = false;
}

/* ---------- moving around ----------
   Every page is a step in the browser's history, so Back, or a swipe back on a phone, goes to the page before
   instead of leaving the site, and a reload opens the same thing again. The pages have an address too, such as #quiz. */
const PAGES = { plays: ['plays', 'Plays'], plan: ['planner', 'Practice planner'], quiz: ['quiz', 'Quiz'], print: ['playbook', 'Playbook'], roster: ['roster', 'Roster'], game: ['gameday', 'Game day'] };
const WHERE = { home: ['home'], sample: ['show'], ...Object.fromEntries(Object.entries(PAGES).map(([id, [at]]) => [at, [id]])), ...Object.fromEntries(['library', 'defence', 'mine', ...SPORT_IDS].map(part => [part, ['plays', part]])) };
const SAMPLE = { basketball: 'ready_pnr', rugby: 'ready_switch', football: 'ready_slant', hockey: 'ready_two', soccer: 'ready_thru' }, TITLE = document.title;
const url = (at, id) => location.pathname + location.search + (at === 'page' ? '#' + PAGES[id][0] : ''), title = name => { document.title = name ? `${name} | What's the call?` : TITLE; };
addEventListener('notsaved', () => toast('This browser is not letting the site save. Share what you want to keep.'), { once: true });
const pickSport = s => { S.sport = s; store.remember('sport', s); }; front.picked = s => { S.sport = s; };
// How far down each page someone was. Back returns them there, and so does a reload.
const DEPTHS = 'whatsthecall.depths', spot = () => S.view === 'page' ? S.page : S.view, depths = new Map((() => { try { return JSON.parse(sessionStorage.getItem(DEPTHS)) || []; } catch { return []; } })());
addEventListener('pagehide', () => { try { sessionStorage.setItem(DEPTHS, JSON.stringify([...depths, [spot(), scrollY]])); } catch { /* then it starts at the top */ } });
let going = 0; // counts moves, so a page that was slow to load never takes over from one opened after it
function view(at) {
  const first = !S.view; going++; if (!first) depths.set(spot(), scrollY); if (S.view === 'edit' && at !== 'show') $('#panel').scrollTop = 0;
  if (at !== 'home') front.stop(); if (at !== 'edit') { board.stop(); taping?.stop(); } if (at !== 'show') { showing?.quit(); showing = null; voice.hush(); } if (at !== 'page' && S.page) { mods[S.page].leave?.(); S.page = ''; }
  S.view = at; root.classList.remove('away', 'other'); root.classList.toggle('moved', !first); $('#home').hidden = at !== 'home'; $('#editor').hidden = at !== 'edit'; $('#show').hidden = at !== 'show'; $('#page').hidden = at !== 'page';
  if (at === 'edit' && !LIBRARY.length) library().then(() => { if (S.view === 'edit') panel(); }, () => { /* then the library's situations are not in the list */ });
  document.body.classList.toggle('editing', at === 'edit'); document.body.classList.toggle('showing', at === 'show'); if (!first) scrollTo(0, 0);
}
// Once a page is up: its name in the browser's tab, its link marked in the menu, where someone was on it, and the keyboard and screen readers start from its heading.
let arrived = false;
function arrive(name, moved) {
  title(name); $('.skip').href = '#' + $('main:not([hidden])').id; $$('.nav a, .foot nav a').forEach(a => { if (S.view === 'page' && a.hash.slice(1) === PAGES[S.page][0]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (moved && depths.has(spot()) && (arrived || S.view !== 'home')) scrollTo(0, depths.get(spot())); if (arrived) setTimeout(() => { const m = $('main:not([hidden])'), h = m.querySelector('h1') || m; if (dlg.open || m.contains(document.activeElement)) return; h.tabIndex = -1; h.focus({ preventScroll: true }); }); arrived = true;
}
const isLink = () => !store.hosted && /^#(me=[^&]*&)?(play|roster)=/.test(location.hash);
const here = () => ({ edit: S.play?.id, show: S.showPlay?.id, page: S.page })[S.view];
let latest = null; const behind = () => latest ? [...(latest.under || []), { at: latest.at, id: latest.id }].slice(-30) : []; // the step before an address that someone typed
// guest: someone else's play, or one from the library. how: 'back' returns to that step if it is behind this one, and 'instead' takes the place of this one, or returns to the one just before if that is the same.
function visit(at, id, guest, how) {
  try {
    const now = history.state?.at ? history.state : null, n = now?.under.length, k = now && how ? now.under.findLastIndex((u, i) => u.at === at && u.id === id && (how === 'back' || i === n - 1)) : -1; if (k >= 0) { history.go(k - n); return; }
    latest = now || latest; const same = now && (how === 'instead' || (at === now.at && id === now.id)), to = { at, id, guest, under: same ? now.under : behind() };
    if (now && !same) history.pushState(to, '', url(at, id)); else history.replaceState(to, '', url(at, id)); latest = to;
  } catch { /* some previews do not allow it, and the page works without it */ }
}
// Goes where an address says: a link on the site, or one that someone typed.
function follow(at) {
  const [to, part] = WHERE[at] || []; if (!to) return false; if (S.view === 'home') S.sport = front.sport; if (SPORTS[part]) pickSport(part);
  if (to === 'home') home(); else if (to === 'show') sample(); else page(to, part); return true;
}
async function sample() { const n = ++going, ok = await wait(library()); if (n !== going) return; if (ok) show(inLibrary(SAMPLE[S.sport]), true); else if (!S.view) home(); }
const work = () => { view('edit'); refresh(true); arrive(S.play.name); };
async function reopen(to) { // what Back, Forward and a reload land on
  const { at, id, guest } = to || {}, n = going; if (ofLibrary(id)) { await library().catch(() => {}); if (n !== going) return true; } if (at === 'home') { home(true); return true; } if (at === 'page' && PAGES[id]) { page(id, undefined, true); return true; } const last = store.lastOpen(), p = id && [S.play, ...store.allPlays(), last, LIBRARY.find(e => e.id === id)?.play].find(p => p?.id === id); if (!p) return false;
  if (at === 'show') { if (!guest && p !== S.play) load(p); show(p, guest, true); } else if (at !== 'edit') return false; else if (p === S.play) work(); else edit(p, 0, true);
  return true;
}
async function openLink(under) {
  const at = location.hash, stay = to => { try { history.replaceState(to, '', to?.at === 'show' ? undefined : url(to?.at, to?.id)); latest = to; } catch { /* fine without */ } };
  if (at.startsWith('#roster=')) { stay({ at: 'page', id: 'roster', under }); shut(); page('roster', at, true); return true; }
  const codes = await bring('codes'); if (!codes) return false;
  if (/play=lib\./.test(at) && !await wait(library())) return false;
  try { const p = await codes.fromCode(at); shut(); show(p, true, true, codes.forWho(at)); stay({ at: 'show', id: p.id, guest: true, under }); return true; }
  catch { stay(latest && { ...latest, under }); toast('That link does not open a play. Ask for it again.'); return false; }
}
addEventListener('popstate', async ({ state: to }) => {
  if (!to?.at) return; latest = to; // nothing there yet: an address that someone typed, see below
  if (S.view === 'page' && to.at === 'page' && to.id === S.page) { if (!to.deep) { shut(); mods[S.page].back?.(); } return; }
  if (isLink() || (to.at === S.view && to.id === here())) return; shut(); if (!await reopen(to)) home(true);
});
addEventListener('hashchange', () => {
  if (isLink()) { openLink(history.state?.under || behind()); return; } if (history.state?.at) return;
  shut(); if (!follow(location.hash.slice(1)) && latest) try { history.replaceState({ ...latest, under: behind() }, '', url(latest.at, latest.id)); } catch { /* fine without */ }
});

/* ---------- the other pages: game day, practice planner, quiz, printing and the roster ---------- */
// The front page can do without these files, so they come after it (see the end of this file), or the moment something needs them. LISTS: the ones that need the play library too.
const LISTS = ['plays', 'game', 'plan', 'quiz', 'print'], FILES = { plays: './browse.js', game: './gameday.js', plan: './planner.js', quiz: './quiz.js', print: './playbook.js', roster: './roster.js', video: './video.js', codes: './codes.js', qr: './qr.js', backup: './backup.js' }, mods = {}, coming = {};
const wait = job => { root.classList.add('waiting'); return job.catch(() => { toast('That did not load. Check your connection and try again.'); return null; }).finally(() => root.classList.remove('waiting')); };
const bring = name => coming[name] ??= wait(Promise.all([import(FILES[name]), LISTS.includes(name) && library()]).then(([m]) => m)).then(m => { if (!m) coming[name] = null; return m; });
// A page gets the shared helpers below, and gives back what it does when opened, when left, and for each of its buttons.
async function part(name) {
  if (mods[name]) return mods[name]; const m = await bring(name); if (!m) return null;
  if (!mods[name]) { mods[name] = m.default(kit); Object.assign(ACT, mods[name].act); } return mods[name];
}
async function page(name, arg, moved, how) {
  const n = ++going, m = await part(name); if (!m || n !== going) return; if (!moved) visit('page', name, undefined, how); if (S.page && S.page !== name) mods[S.page].leave?.(); view('page'); S.page = name; $('#page').className = name; m.open($('#page'), arg, moved); arrive(PAGES[name][1], moved);
}
// A call on the sideline, a quiz or a running practice fills the screen. That is one more step, so Back closes it and lands on its page.
function deeper() { const now = history.state; try { if (now?.at === 'page' && !now.deep) history.pushState({ ...now, deep: true, under: [...(now.under || []), { at: now.at, id: now.id }] }, ''); } catch { /* its own button closes it */ } }
const up = () => { if (history.state?.deep) history.back(); else mods[S.page]?.back?.(); };

/* ---------- pieces that more than one page uses ---------- */
const levelTag = e => `<span class="lv l${e.level}">${LEVELS[e.level]}</span>`;
const sports = (cls, on) => `<div class="sportbox"><div class="seg sports ${cls}" role="group" aria-label="Sport">${SPORT_IDS.map(s => `<button data-act="sport" data-v="${s}" ${on ? `aria-pressed="${s === on}"` : ''}>${SPORT_ICON[s]}<span>${SPORTS[s].name}</span></button>`).join('')}</div></div>`;
function home(moved) {
  if (S.view === 'home') { scrollTo({ top: 0, behavior: gently() }); return; } const first = !S.view; if (!moved) visit('home'); view('home'); fresh(); front.start(first ? '' : store.recall('sport')); arrive('', moved);
}
const fresh = () => { root.classList.toggle('back', store.allPlays().length > 0); mods[S.page]?.again?.(); }; // after a play is added or gone
// A library play up close: watch it, read why it works, then use it.
let looking = null;
function look(id) {
  const e = LIBRARY.find(e => e.id === id), p = e.play, C = compute(p), say = p.steps.map((s, i) => [whenText(p, C, i), s.note].filter(Boolean).join(': '));
  open(esc(e.name), `<div class="look2"><div><div id="lookboard" style="--ar: ${r2(shown(p).w / shown(p).h)}"></div><div class="lookbar"><button class="btn playb" data-act="lookplay"></button><div id="looknote" class="stack">${say.map(t => `<p>${esc(t)}</p>`).join('')}</div></div></div>
    <div class="looktext"><div class="tags">${levelTag(e)}${e.side === 'd' ? '<span class="lv ld">Defence</span>' : ''}</div><h3>Why it works</h3><p>${esc(e.why)}</p><h3>Coach these</h3><ul>${e.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></div>
    <h3>Step by step</h3><ol class="looksteps">${p.steps.map((s, i) => `<li><button data-act="lookstep" data-v="${i}">${pic(p, i, C)}<b>${stepName(p, i)}${optionLetter(p, i) ? '. ' + esc(whenText(p, C, i)) : ''}</b><span>${esc(s.note)}</span></button></li>`).join('')}</ol>
    <div class="lookfoot"><button class="btn gold" data-act="open-ready" data-id="${id}">Use this play</button><button class="btn quiet" data-act="show-ready" data-id="${id}">Show the team</button></div>`, true);
  const mark = sel => $$(sel).forEach((l, i) => l.classList.toggle('on', i === looking.i));
  looking = new Board($('#lookboard'), { step: () => { mark('#looknote p'); mark('.looksteps li'); }, state: () => put($('[data-act=lookplay]'), playLabel(looking)) });
  looking.load(p, C); looking.go(0); looking.on.state(); if (!calm.matches) looking.start();
}

/* ---------- editor ---------- */
const board = new Board($('#board'), {
  opts: () => ({ edit: !board.running, sel: board.running ? null : S.sel, group: board.running ? [] : S.group, bad: S.bad }),
  draw: overlay, tick: progress, step: () => { S.i = board.i; steps(); if (!board.running || S.tab === 'step') panel(); }, state: transport,
});
const tight = matchMedia('(max-width: 600px), (max-height: 500px) and (min-width: 560px)'); // no room for step pictures
tight.addEventListener('change', () => steps());
function load(play, i = 0) {
  if (S.notesFor !== play.id) { S.notesFor = play.id; S.notes = new Map(); voice.notesOf(play.id).then(n => { if (S.notesFor === play.id && n.size) { S.notes = n; panel(); } }); }
  Object.assign(S, { play, sport: play.sport, side: '', i, sel: null, tool: 'move', undo: [], redo: [], tab: 'step', pick: {}, group: [] }); $('#pname').value = play.name; store.keepOpen(play);
}
function edit(play, i, moved) {
  load(play, i); if (!moved) visit('edit', play.id); if (S.view === 'edit') $('#panel').scrollTop = 0; work();
}
function refresh(all) {
  const p = S.play; if (S.side !== p.side) { S.side = p.side; S.lines = S.shTeam = ours(p); if (SPORTS[p.sport].acts[S.tool]) S.tool = 'move'; } S.i = Math.min(S.i, p.steps.length - 1); if (taping && taping.step !== p.steps[S.i].id) taping.stop(); if (S.sel) S.group = []; else { const ok = new Set([...p.players, ...p.marks, ...p.steps[S.i].marks].map(x => x.id)); S.group = S.group.filter(id => ok.has(id)); }
  S.C = compute(p); if (parent(p, S.i) >= 0) S.pick[p.steps[S.i].prev] = p.steps[S.i].id; board.pick = S.pick; S.checks = checks(p, S.C); S.bad = S.checks.filter(c => c.i === S.i && c.id).map(c => c.id);
  board.stop(); board.load(p, S.C, S.i); board.t = 0; board.draw(true);
  $('#undo').disabled = !S.undo.length; $('#redo').disabled = !S.redo.length;
  if (all) { tools(); bar(); transport(); } steps(); panel();
}
const keep = () => { S.play.at = Date.now(); root.classList.add('back'); if (!store.savePlay(S.play)) toast('This browser is not letting the play save. Use Share to keep a copy.'); };
let before = null;
const begin = () => { before = JSON.stringify(S.play); };
function commit(all) {
  tidy(S.play); const n = prune(S.play); if (before === JSON.stringify(S.play)) { before = null; refresh(all); return; }
  S.undo.push(before); if (S.undo.length > 80) S.undo.shift(); S.redo = []; before = null; keep(); refresh(all);
  if (n) toast(`Took out ${n} ball line${n > 1 ? 's' : ''} from players who no longer have the ball.`);
}
const change = (fn, all) => { begin(); fn(S.play); commit(all); };
function step(from, to) { if (!from.length) return; to.push(JSON.stringify(S.play)); S.play = clean(JSON.parse(from.pop())); S.sel = null; keep(); $('#pname').value = S.play.name; title(S.play.name); refresh(true); }

const menu = (id, opts, v) => `<select data-set="${id}">${opts.map(([k, n]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
const wantsView = (sport, form) => SPORTS[sport].offence[form]?.view;
const viewMenu = p => menu('view', Object.entries(SPORTS[p.sport].views).filter(([k, v]) => !v.area || k === p.view || k === wantsView(p.sport, p.form)).map(([k, v]) => [k, said(p, v.name)]), p.view);
const lookMenu = p => menu('surface', Object.entries(SURFACES).map(([k, v]) => [k, k === 'real' ? SPORTS[p.sport].real || 'Grass' : v.name]), p.surface);
const speeds = () => `<div class="seg speed" role="group" aria-label="Speed">${[.5, 1, 1.5].map(v => `<button data-act="speed" data-v="${v}" aria-pressed="${board.speed === v}">${v}x</button>`).join('')}</div>`;
function tools() {
  const A = SPORTS[S.play.sport].acts, b = (id, name, icon, tip, cls = '') => `<button class="tool ${cls}" data-act="tool" data-v="${id}" aria-pressed="${S.tool === id}" title="${esc(tip)}">${icon}<span>${name}</span></button>`;
  // Lines for the attack and lines for the defence share one space, so nothing below them moves when they trade places.
  const set = t => { const l = Object.entries(A).filter(([, a]) => !!a.d === (t === 'd')); return [l.length, `<div class="lset" ${t === S.lines ? '' : 'inert'}>${l.map(([k, a]) => b(k, a.name, lineIcon(a), a.tip, a.ball ? 'ball' : '')).join('')}</div>`]; }, [n, att] = set('o'), [m, def] = set('d'), on = S.lines === 'd', name = on ? 'Lines for the defence. Press for the attack.' : 'Lines for the attack. Press for the defence.';
  const box = $('#tools'); paint(box, b('move', 'Move', ICON.move, 'Drag players, line ends and notes.') + `<hr><button class="tool whose" data-act="whose" title="${name}"><span class="${on ? '' : 'on'}">Attack</span><span class="${on ? 'on' : ''}">Defence</span><i class="sr">${name}</i></button><div class="lsets" style="--n:${Math.max(n, m)}">${att}${def}</div><hr>` + Object.entries(EXTRA).map(([k, [n, t]]) => b(k, n, ICON[k], t)).join(''), S.play.sport); requestAnimationFrame(() => slide(box, box.querySelector('[aria-pressed=true]')));
}
// The tools and the steps scroll where they do not all fit. The chosen one slides into sight, and an end with more to see fades out.
const down = box => box.scrollHeight > box.clientHeight + 1;
function edges(box) {
  const y = down(box), at = y ? box.scrollTop : box.scrollLeft, end = y ? box.scrollHeight - box.clientHeight : box.scrollWidth - box.clientWidth;
  box.classList.toggle('down', y); box.classList.toggle('more-a', at > 1); box.classList.toggle('more-z', at < end - 1);
}
function slide(box, on, first) {
  const y = down(box), at = y ? box.scrollTop : box.scrollLeft, p = on.getBoundingClientRect(), q = box.getBoundingClientRect(), a = y ? p.top - q.top + at - box.clientTop : p.left - q.left + at - box.clientLeft, to = clamp(at, a + (y ? on.offsetHeight - box.clientHeight : on.offsetWidth - box.clientWidth) + 34, Math.max(0, a - 34));
  if (Math.abs(to - at) > 1) box.scrollTo({ [y ? 'top' : 'left']: to, behavior: first ? 'auto' : gently() }); edges(box);
}
const strips = new ResizeObserver(l => l.forEach(e => edges(e.target))); for (const e of [$('#tools'), $('#steps')]) { strips.observe(e); e.addEventListener('scroll', () => edges(e), { passive: true }); }
function bar() {
  const p = S.play, t = p.rot ? 'Turn upright' : 'Turn sideways';
  paint($('#bar'), `<label class="pickbox"><span>View</span>${viewMenu(p)}</label><label class="pickbox"><span>Look</span>${lookMenu(p)}</label><button class="ib" data-act="turn" aria-pressed="${!!p.rot}" aria-label="${t}" title="${t}">${ICON.turn}</button>`);
}
function transport() {
  if (S.view !== 'edit') return;
  paint($('#transport'), `<button class="ib" data-act="rewind" aria-label="Back to the start" title="Back to the start">${ICON.back}</button><button class="btn playb" data-act="playpause">${playLabel(board)}</button><button class="ib" data-act="loop" aria-pressed="${!!board.loop}" aria-label="Repeat" title="Repeat">${ICON.loop}</button>${speeds()}<p id="tip" class="muted">${esc(tip())}</p>`);
}
const tip = () => S.tool === 'move' ? S.i ? 'Drag a player to change where they finish the step before.' : 'Drag players into place. Drag a box around several to move them together.' : SPORTS[S.play.sport].acts[S.tool]?.tip || EXTRA[S.tool][1];
let bars = [], barAt = 0;
function steps() {
  if (S.view !== 'edit') return; const p = S.play, path = route(p, S.i, S.pick), box = $('#steps'), first = box.key !== p.id;
  paint(box, path.map(i => `<button class="step" data-key="${p.steps[i].id}" data-act="step" data-v="${i}" aria-pressed="${i === S.i}"><span class="pic" data-keep></span><span class="sn">${stepName(p, i)}</span><i data-keep></i></button>${isRead(p, i) ? forkCard(i) : ''}`).join('') + `<button class="step add" data-act="addstep">${ICON.plus}<span>Add step</span></button>`, p.id);
  const l = [...box.querySelectorAll('.step:not(.add)')]; bars = l.map(e => e.lastElementChild); barAt = path.indexOf(S.i); progress();
  if (!tight.matches) path.forEach((i, n) => put(l[n].firstElementChild, picture(p, S.C, i, { mini: true, attrs: 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"' })));
  requestAnimationFrame(() => slide(box, l[barAt], first));
}
function forkCard(i) {
  const p = S.play, on = route(p, S.i, S.pick), w = p.players.find(q => q.id === p.steps[i].read);
  return `<div class="fork" data-key="f${p.steps[i].id}"><b>${w ? `Read ${esc(w.l)}` : 'Read'}</b><div>${kids(p, i).map((x, n) => `<button data-act="step" data-v="${x}" aria-pressed="${on.includes(x)}" aria-label="${esc(whenText(p, S.C, x))}" title="${esc(whenText(p, S.C, x))}">${'ABCD'[n]}</button>`).join('')}</div></div>`;
}
function progress() { bars.forEach((e, n) => { const v = n < barAt ? 1 : n > barAt ? 0 : board.t; if (e.v !== v) { e.v = v; e.style.transform = `scaleX(${v})`; } }); }

/* ---------- side panel ---------- */
const act = id => S.play.steps[S.i].acts.find(a => a.id === id), marks = () => [...S.play.marks, ...S.play.steps[S.i].marks], pl = id => S.play.players.find(p => p.id === id);
const mine_ = p => p.team === ours(S.play), badge = p => `<span class="bdg ${mine_(p) ? 'o' : 'd'}" style="--c:${mine_(p) ? S.play.off : S.play.dfn}">${esc(p.l)}</span>`;
const them = play => play.side === 'd' ? 'the attack' : 'the defence'; // the side that is not yours, in words
const seg = (name, opts, v) => `<div class="seg" role="group">${opts.map(([k, n]) => `<button data-act="${name}" data-v="${k}" aria-pressed="${k === v}">${n}</button>`).join('')}</div>`;
const slider = (id, label, v, lo, hi, st, out) => `<label class="sl"><span>${label}</span><input type="range" data-live="${id}" min="${lo}" max="${hi}" step="${st}" value="${v}" style="--p:${r2((v - lo) / (hi - lo))}"><output>${out}</output></label>`;
const sec = t => t.toFixed(1) + ' s';
// A voice note for the step: record, listen, record again or remove. The row is as high in every state.
let taping = null;
function voiceRow() {
  const st = S.play.steps[S.i], n = S.notes.get(st.id), b = (a, t, i) => `<button class="ib sm" data-act="${a}" aria-label="${t}" title="${t}">${ICON[i]}</button>`;
  if (taping?.step === st.id) return `<div class="vrow live" data-key="live"><button class="btn danger" data-act="v-stop">${ICON.stop}Stop</button><div class="meter"><i id="vlevel" data-keep></i></div><output id="vtime" data-keep>0:00</output></div>`;
  if (n) return `<div class="vrow" data-key="note"><button class="btn quiet" data-act="v-play">${ICON.play}Play voice note</button><output>${voice.clock(n.secs)}</output>${b('v-rec', 'Record it again', 'mic')}${binButton('Remove the voice note', 'data-act="v-del"')}</div>`;
  return `<div class="vrow" data-key="none"><button class="btn quiet" data-act="v-rec" ${voice.canRecord() ? '' : 'disabled title="This browser cannot record sound"'}>${ICON.mic}Record a voice note</button></div>`;
}
async function tape(b) {
  if (taping || b.disabled) return; const play = S.play, step = play.steps[S.i].id; voice.hush(); b.disabled = true;
  try {
    const stop = await voice.record((s, loud) => { const t = $('#vtime'), l = $('#vlevel'); if (t) t.textContent = voice.clock(s); if (l) l.style.transform = `scaleX(${Math.min(1, loud * 1.6)})`; }, async note => {
      taping = null; if (note) { if (S.play === play) S.notes.set(step, note); try { await voice.keep(play.id, step, note); if (!saved(play.id)) keep(); } catch { toast('This browser is not letting the voice note save.'); } } else toast('That was too short to save. Hold on a little longer.'); if (S.play === play) panel();
    }); taping = { step, stop };
    if (S.view !== 'edit' || S.play?.steps[S.i]?.id !== step) stop();
  } catch (e) { toast(e.message); } b.disabled = false; panel();
}
const binButton = (what, attrs) => `<button class="ib sm" ${attrs} aria-label="${what}" title="${what}">${ICON.bin}</button>`;
function inspector() {
  const p = S.play, st = p.steps[S.i], P = pl(S.sel), a = act(S.sel), m = marks().find(m => m.id === S.sel), T = SPORTS[p.sport].acts;
  if (S.group.length) {
    const g = S.group.map(pl).filter(Boolean), t = new Set(g.map(q => q.team)), n = S.group.length;
    return `<div class="insh"><h3>${n} ${g.length === n ? 'players' : 'things'} selected</h3>${binButton('Remove them all', 'data-act="delgroup"')}</div>
      <p class="muted">Drag any one of them to move the whole group${S.i ? '' : ', lines and all'}.</p>
      ${t.size > 1 ? seg('narrow', [[ours(p), 'Just your team'], [theirs(p), `Just ${them(p)}`]], '') : '<div class="gap"></div>'}
      <div class="two even"><button class="btn quiet" data-act="flipgroup">Flip group</button><button class="btn quiet" data-act="saveshape" ${g.length > 1 ? '' : 'disabled'}>Save as shape</button></div>`;
  }
  if (P) {
    const c = S.C[S.i], has = c.from.hold === P.id, j = jobs(p, S.C, P.id)[S.i], alone = c.run?.path[P.id];
    return `<div class="insh">${badge(P)}<h3>${mine_(P) ? `Your ${position(p, P) || 'player'}` : position(p, P) ? `Their ${position(p, P)}` : P.team === 'd' ? 'Defender' : 'Their player'}</h3>${binButton('Remove player', 'data-act="delsel"')}</div>
      <div class="two"><label class="field"><span>Label</span><input type="text" data-live="p.l" maxlength="3" value="${esc(P.l)}"></label><label class="field"><span>Name</span><input type="text" data-live="p.name" maxlength="20" value="${esc(P.name)}" placeholder="Optional"></label></div>
      <label class="field"><span>Reminder for this player</span><input type="text" data-live="p.job" maxlength="200" value="${esc(P.job)}" placeholder="Stay wide until the pass"></label>
      <div class="insf"><p class="muted small">${alone ? `Moves by themselves. ${j.length ? esc(sentence(j)) + ' ' : ''}Draw a line to decide for them.` : j.length ? esc(sentence(j)) : 'Holds their spot this step.'}</p>${S.i === 0 ? `<button class="btn quiet sm" data-act="giveball" ${has ? 'disabled' : ''}>${has ? 'Has the ball' : 'Give the ball'}</button>` : ''}</div>`;
  }
  if (a) {
    const f = S.C[S.i].flights[a.id], t0 = f ? f.t0 : a.t0, t1 = f ? f.t1 : a.t1, ball = isBall(p.sport, a.type), same = Object.entries(T).filter(([, x]) => !!x.ball === ball && !!x.d === !!T[a.type].d && !x.goal && !x.close && !(x.spot && a.to) && !(!x.spot && ball && !a.to));
    return `<div class="insh">${badge(pl(a.pid))}<h3>${esc(describe(p, S.C, S.i, a))}</h3>${binButton('Remove line', 'data-act="delsel"')}</div>
      ${same.some(([k]) => k === a.type) && same.length > 1 ? seg('acttype', same.map(([k, x]) => [k, x.name]), a.type) : '<div class="gap"></div>'}
      ${slider('a.t0', 'Starts', t0, 0, .95, .01, sec(t0 * st.dur))}${slider('a.t1', 'Finishes', t1, .05, 1, .01, sec(t1 * st.dur))}
      ${ball ? !a.to ? '<div class="gap"></div>' : '<p class="muted small gap">The ball meets the receiver wherever they are at that moment.</p>' : seg('curve', [['1', 'Curved'], ['0', 'Straight cuts']], a.curve ? '1' : '0')}`;
  }
  if (m) return `<div class="insh"><h3>${EXTRA[m.type][0]}</h3>${binButton('Remove', 'data-act="delsel"')}</div>
      ${m.type === 'cone' ? '<div class="gapf"></div>' : `<label class="field"><span>Text</span><input type="text" id="marktext" data-live="m.text" maxlength="80" value="${esc(m.text)}" placeholder="${m.type === 'zone' ? 'Optional' : 'Note'}"></label>`}
      ${swatches('m.col', m.col)}<label class="tog"><span>Show on every step</span><input type="checkbox" data-act="everystep" ${p.marks.includes(m) ? 'checked' : ''}></label>`;
  return `<div class="empty"><h3>${stepName(S.play, S.i)}</h3><p class="muted">${esc(tip())}</p><p class="muted small">Tap any player or line to change it.</p><div class="two even"><button class="btn quiet" data-act="all" data-v="${ours(p)}">Select my team</button><button class="btn quiet" data-act="all" data-v="${theirs(p)}">Select ${p.side === 'd' ? 'attack' : 'defence'}</button></div></div>`;
}
const swatches = (id, v) => `<div class="sws">${Object.entries(COLS).map(([c, n]) => `<button class="sw" style="--c:${c}" data-act="col" data-id="${id}" data-v="${c}" aria-pressed="${c === v}" aria-label="${n}" title="${n}"></button>`).join('')}</div>`;
// One team, 1 to 15 in order so everyone finds their number. Positions with letters stay in line-up order.
const side = (p, t) => p.players.filter(q => q.team === t).sort((a, b) => (+a.l || 99) - (+b.l || 99));
// formation lists: your own first, then full sides and small-sided games, or by where on the rink or pitch they are
function choices(sport, o, v, own, play = {}) {
  const mine = own ? store.lineups(sport).filter(l => l.kind === 'full') : [], item = ([k, f]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(said(play, f.name))}</option>`, all = Object.entries(o), [big, small] = SPORTS[sport].sides || ['Ready made', 'Ready made'], grp = (n, l) => l.length ? `<optgroup label="${said(play, n)}">${l.map(item).join('')}</optgroup>` : '', under = f => f.in || (f.g ? small : big);
  return grp('My line-ups', mine.map(l => ['my:' + l.id, l])) + [...new Set(all.map(([, f]) => under(f)))].map(n => grp(n, all.filter(([, f]) => under(f) === n))).join('');
}
// Where a one-click shape puts one team's players right now, as [label, x, y] on the field.
function spots(h, t) {
  const p = S.play, s = SPORTS[p.sport], L = s.los[p.view], d = t === 'd', left = S.shAt === (p.side === 'd' ? 'right' : 'left'), right = S.shAt === (p.side === 'd' ? 'left' : 'right'); if (p.sport === 'basketball') return h.at.map(q => ({ ...q, x: h.x + q.x }));
  if (s.fixed) { // a rink or a soccer pitch: most shapes have one right place, or two if they have a side
    const [vx, vy, vw, vh] = s.views[p.view].box, up = p.sport === 'hockey' || h.fixed, rows = h.at.map(q => ({ ...q, y: up ? q.y : d ? L - q.y : L + q.y })), pad = s.r * 1.6, at = h.side && left ? across(s.W, rows, s.pairs) : d && !up ? flipX(s.W, rows) : rows, k = s.views[p.view].area ? (vw - 2 * s.views[p.view].edge) / (s.W - 12) : 1, mid = vx + vw / 2;
    return at.map(q => ({ ...q, x: k === 1 ? q.x : mid + (q.x - mid) * k, y: clamp(q.y, vy + (up ? 0 : pad), vy + vh - pad) }));
  }
  let cx = h.x, sg = 1, k = 1; if (p.sport === 'rugby' ? right : left && h.x > s.W / 2 + 6) sg = -1;
  const xs = h.at.map(q => q.x * sg), lo = Math.min(...xs), hi = Math.max(...xs);
  if (p.sport === 'football') {
    if (sg < 0) cx = s.W - h.x;
    if (p.view === 'flag') { const [x, , w] = s.views.flag.box, a = x + 3.4, z = x + w - 3.4; if (hi - lo > z - a) k = .5625; cx = clamp(cx, a - lo * k, z - hi * k); } // 30 yards wide, not 53
  } else cx = h.touch ? right ? s.W - h.x : h.x : clamp(s.W * (left ? .25 : right ? .75 : .5), Math.min(s.W / 2, 2.5 - lo), Math.max(s.W / 2, s.W - 2.5 - hi));
  return h.at.map(q => {
    let { l, x, y } = q; if (h.pack && +l < 6) x = cx + x * (d ? -1 : 1); else x = cx + x * sg * k; // the front five always line up on their own left and right
    if (h.touch && !y && d) return { l, x: right ? s.W - 3 : 3, y: L - 2 };
    if (h.wing === l) l = (x > cx) === d ? '11' : '14'; // the left wing is on their own left
    return { l, x, y: d ? L - y : p.view === 'flag' ? Math.min(L + y, 68.6) : L + y };
  });
}
function shapeBox() {
  const p = S.play, s = SPORTS[p.sport], own = store.lineups(p.sport).filter(l => l.kind === 'shape'), size = sideSize(p), fits = h => s.fixed ? !h.views || h.views.includes(p.view) : h.g ? h.g === size : !(h.line && p.view === 'flag') && !(p.sport === 'rugby' && size === 7 && h.at.length > 6), list = Object.entries(SHAPES[p.sport]).filter(([, h]) => fits(h) && (S.shTeam === 'both' ? h.both : !h.team || h.team === S.shTeam));
  const dots = (rows, team) => { if (p.side === 'd') rows = rows.map(q => ({ x: -q.x, y: -q.y })); const xs = rows.map(q => q.x), ys = rows.map(q => q.y), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), r = s.r * 1.05, W = Math.max(w + r * 3, (h + r * 3) * 1.7), H = W / 1.7; return `<svg viewBox="${[(Math.max(...xs) + Math.min(...xs) - W) / 2, (Math.max(...ys) + Math.min(...ys) - H) / 2, W, H].map(r2).join(' ')}" aria-hidden="true">${rows.map(q => `<circle cx="${r2(q.x)}" cy="${r2(q.y)}" r="${r2(Math.max(r, W / 26))}" fill="${team === ours(p) ? p.off : p.dfn}" stroke="#1e1036" stroke-width="${r2(r * .15)}"/>`).join('')}</svg>`; };
  return `<section class="shapes"><h3>Make a shape</h3><p class="muted small">Moves players into place in one click, on any step. Then drag to put the whole thing where you want it.</p>
    ${seg('shteam', [[ours(p), 'My team'], [theirs(p), p.side === 'd' ? 'Attack' : 'Defence'], ...(p.sport === 'rugby' ? [['both', 'Both']] : [])], S.shTeam)}
    ${p.sport === 'basketball' ? '' : p.sport !== 'rugby' ? seg('shat', [['left', 'Left side'], ['right', 'Right side']], S.shAt === 'left' ? 'left' : 'right') : seg('shat', [['left', 'Left'], ['mid', 'Middle'], ['right', 'Right']], S.shAt)}
    <div class="shgrid">${list.map(([k, h]) => `<button data-act="shape" data-v="${k}">${dots(spots(h, S.shTeam), S.shTeam)}<span>${h.name}</span></button>`).join('')}${own.map(l => `<button data-act="myshape" data-v="${l.id}">${dots(l.players, l.players[0].team)}<span>${esc(l.name)}</span></button>`).join('')}</div></section>`;
}
// Puts players on their marks, using the ones already on the field first. Works on any step.
function placeUnit(team, marks) {
  const p = S.play, s = SPORTS[p.sport], c = S.C[S.i], at = q => c.start[q.id] || [q.x, q.y], spot = q => ({ x: at(q)[0], y: at(q)[1] }), away = (q, r) => dist(at(q), [r.x, r.y]);
  const rows = marks.map(r => ({ ...r, team })); if (s.hoop && team === 'd') apart(p, rows, p.players.filter(q => q.team === 'o').map(spot));
  const mates = p.players.filter(q => q.team === team), used = new Set(), picked = S.group.join() === S.auto ? [] : S.group.map(pl).filter(q => q && q.team === team), pool = picked.length >= rows.length ? picked : mates, take = q => { if (q) used.add(q.id); return q; };
  // when two players share a label, such as the corners, the closer one goes
  const who = rows.map(r => take(pool.filter(q => q.l === r.l && !used.has(q.id)).sort((a, b) => Math.abs(at(a)[0] - r.x) - Math.abs(at(b)[0] - r.x))[0]));
  // a full side does not get an extra player. The closest one who is free to move steps in, but never the quarterback or the offensive line,
  // and nobody leaves the line of scrimmage while someone else can go.
  const L = p.sport === 'football' && team === 'o' ? s.los[p.view] + 1.7 : -99, cost = (q, r) => away(q, r) + (at(q)[1] < L ? 100 : 0); let n = mates.length; rows.forEach((r, k) => {
    if (who[k]) return; const line = /^([LR][TG]|[ETNG])$/, full = n >= (p.sport === 'football' && line.test(r.l) ? 11 : sideSize(p));
    who[k] = pool === picked ? take(pool.find(q => !used.has(q.id))) : full && take(mates.filter(q => !used.has(q.id) && !(p.sport === 'football' && /^(QB|C|[LR][TG])$/.test(q.l))).sort((a, b) => cost(a, r) - cost(b, r))[0]); if (!who[k]) n++;
  });
  const was = who.map(q => q && at(q)), ids = rows.map((r, k) => {
    const q = who[k]; if (q) { putPlayer(q.id, [r2(r.x), r2(r.y)], true); return q.id; }
    const add = { id: uid(), team, l: r.l, name: r.name || '', job: '', x: r2(r.x), y: r2(r.y) }; p.players.push(add); return add.id;
  });
  // In the line-up, a teammate who is now covered makes room. In football they swap sides with whoever took their place.
  if (!S.i) for (const q of mates) {
    const on = ids.includes(q.id) ? -1 : rows.findIndex(r => away(q, r) < s.r * 1.6); if (on < 0) continue; const rest = p.players.filter(x => x.team === team && x !== q), far = was.filter(Boolean).sort((a, b) => dist(a, [q.x, q.y]) - dist(b, [q.x, q.y]));
    const x = p.sport === 'football' && [was[on], ...far].filter(Boolean).map(o => o[0]).find(x => rest.every(t => Math.hypot(t.x - x, t.y - q.y) >= s.r * 1.9)); if (x) q.x = r2(x); else apart(p, [q], rest);
  }
  return ids;
}
function makeShape(teams, rowsFor, name) {
  S.sel = null; S.tool = 'move'; change(p => {
    S.group = teams.flatMap(t => placeUnit(t, rowsFor(t)));
    if (!S.i && SPORTS[p.sport].hoop && teams[0] === 'o') apart(p, p.players.filter(q => q.team === 'd'), p.players.filter(q => q.team === 'o')); // the defence makes room for them
  }, true); S.auto = S.group.join(); toast(`${name} set. Drag any of them to move the group.`); // the next shape does not take these players, because nobody picked them by hand
}
function readBox() {
  const p = S.play, i = S.i, k = kids(p, i), full = k.length >= 4;
  if (k.length < 2) return `<section class="read" data-key="read"><h3>What if ${them(p)} ${p.side === 'd' ? 'changes it' : 'reacts'}?</h3><p class="muted small">Pick ${p.side === 'd' ? 'one of their players' : 'a defender'} to watch, then draw one answer for each thing they might do next.</p><button class="btn wide" data-act="addread">Add a read after this step</button></section>`;
  return `<section class="read" data-key="read"><h3>The read after this step</h3><label class="field"><span>Who to watch</span>${menu('read', [['', 'Nobody in particular'], ...side(p, theirs(p)).map(q => [q.id, cap(who(p, q.id))])], p.steps[i].read || '')}</label>
    <div class="opts">${k.map((x, n) => `<button data-act="step" data-v="${x}"><b>${'ABCD'[n]}</b><span>${esc(whenText(p, S.C, x))}</span></button>`).join('')}</div><button class="btn quiet wide" data-act="addread" ${full ? 'disabled' : ''}>Add another option</button></section>`;
}
const allClear = p => p.side === 'd' ? `Every ${p.sport === 'hockey' ? 'line is a speed people can skate' : 'run is a speed people can hit'}.` : ({
  rugby: 'No forward passes, nobody offside at a kick, and every run is a speed people can hit.', basketball: 'Every cut is a speed people can hit.',
  hockey: 'Nobody is over the blue line before the puck, and every line is a speed people can skate.', soccer: 'Nobody is offside when the ball is played, and every run is a speed people can hit.',
  football: `${p.players.filter(q => q.team === 'o').length === 11 ? 'Legal formation, and every' : 'Every'} route is a speed people can hit.`,
}[p.sport]);
function stepTab() {
  const p = S.play, st = p.steps[S.i], T = SPORTS[p.sport], C = S.C[S.i], opt = optionLetter(p, S.i), eye = watched(p, S.i);
  const rows = st.acts.filter(a => C.flights[a.id] || C.acts[a.pid] === a).map(a => { const f = C.flights[a.id]; return { a, t0: f ? f.t0 : a.t0, t1: f ? f.t1 : a.t1 }; }).sort((x, y) => mine_(pl(y.a.pid)) - mine_(pl(x.a.pid)) || x.t0 - y.t0);
  return `<div class="col"><div class="ins" data-key="${S.group.length ? 'group' : S.sel || 'none'}">${inspector()}</div>
      ${opt ? `<section data-key="when"><label class="field"><span>This happens if</span><input type="text" data-live="s.when" maxlength="80" value="${esc(st.when)}" placeholder="${esc(autoWhen(p, S.C, S.i))}"></label><p class="muted small">${eye ? `Draw where ${esc(who(p, eye))} goes and this fills itself in. Type over it if you want your own words.` : `Pick who to watch on the step before, or type what ${them(p)} does.`}</p></section>` : ''}
      <section data-key="say"><label class="field"><span>What to say on ${stepName(p, S.i).replace('S', 's')}</span><textarea data-live="s.note" maxlength="400" rows="3" placeholder="One line your players will read">${esc(st.note)}</textarea></label>${voiceRow()}
      ${slider('s.dur', 'Step length', st.dur, .5, 8, .1, sec(st.dur))}</section></div>
    <div class="col"><section data-key="time"><h3>Timing</h3>${rows.length ? `<div class="rows">${rows.map(({ a, t0, t1 }) => `<div class="trow ${a.id === S.sel ? 'on' : ''}" data-key="t${a.id}"><button data-act="pick" data-id="${a.id}">${badge(pl(a.pid))}<span>${T.acts[a.type].name}</span></button><div class="bar" data-bar="${a.id}"><i class="${isBall(p.sport, a.type) ? 'ball' : mine_(pl(a.pid)) ? 'o' : 'd'}" style="left:${r2(t0 * 100)}%;width:${r2((t1 - t0) * 100)}%"></i></div></div>`).join('')}</div>` : '<p class="muted">Lines you draw show up here. Drag a bar to change when it happens.</p>'}</section>
      ${readBox()}
      <section data-key="check"><h3>Play check</h3>${S.checks.length ? `<div class="probs">${S.checks.map(c => `<button data-act="prob" data-i="${c.i}" data-id="${c.id || ''}"><b>${stepName(p, c.i)}</b><span>${esc(c.text)}</span></button>`).join('')}</div>` : `<p class="good">${allClear(p)}</p>`}</section>
      <section class="two"><button class="btn quiet" data-act="clearstep" ${st.acts.length + st.marks.length ? '' : 'disabled'}>Clear lines</button><button class="btn quiet" data-act="insstep">Insert step after</button><button class="btn danger span" data-act="delstep" ${p.steps.length > 1 && !(S.i === 0 && isRead(p, 0)) ? '' : 'disabled'}>${opt ? `Delete option ${opt}` : 'Delete step'}</button></section></div>`;
}
function playersTab() {
  const p = S.play, list = t => side(p, t).map(q => { const n = esc(who(p, q.id)); return `<div class="prow ${q.id === S.sel ? 'on' : ''}" data-key="p${q.id}"><button data-act="pickp" data-id="${q.id}" aria-label="Select ${n}">${badge(q)}</button><input type="text" data-live="name:${q.id}" value="${esc(q.name)}" maxlength="20" placeholder="${cap(position(p, q) || 'name')}" aria-label="Name for ${esc(q.l)}">${binButton('Remove ' + n, `data-act="delp" data-id="${q.id}"`)}</div>`; }).join('');
  return `<div class="col all"><label class="tog"><span>Show names on the board</span><input type="checkbox" data-act="names" ${p.names ? 'checked' : ''}></label><button class="btn quiet wide" data-act="${placed(team(p.sport)) ? 'myroster' : 'toroster'}">${placed(team(p.sport)) ? 'Put my roster on this play' : 'Bring in my roster'}</button></div>
    <div class="col"><section><div class="sech"><h3>Your team</h3><button class="btn quiet sm" data-act="addp" data-v="${ours(p)}">Add player</button></div><div class="rows">${list(ours(p)) || '<p class="muted">Nobody yet.</p>'}</div></section></div>
    <div class="col"><section><div class="sech"><h3>${p.side === 'd' ? 'Their attack' : 'Defence'}</h3><button class="btn quiet sm" data-act="addp" data-v="${theirs(p)}">Add ${p.side === 'd' ? 'attacker' : 'defender'}</button></div><div class="rows">${list(theirs(p)) || `<p class="muted">Nobody yet. Pick a ${p.side === 'd' ? 'formation' : 'defence'} under Set up, or add them one at a time.</p>`}</div></section></div>`;
}
const situations = p => [...new Set([...LIBRARY.filter(e => e.sport === p.sport && e.side === p.side).map(e => e.kind), 'Late game', ...(p.kind ? [p.kind] : [])])];
function setupTab() {
  const p = S.play, T = SPORTS[p.sport], pick = (id, o, v) => `<select data-set="${id}">${o[v] ? '' : '<option value="own" selected>My own set-up</option>'}${choices(p.sport, o, v, id === 'form', p)}</select>`, d = p.side === 'd', form = `<label class="field"><span>${d ? 'Their formation' : 'Your formation'}</span>${pick('form', T.offence, p.form)}</label>`, def = `<label class="field"><span>${d ? 'Your defence' : 'Their defence'}</span>${pick('def', T.defence, p.def)}</label>`;
  return `<div class="col"><section><div class="field"><span>Your team is on</span>${seg('side', [['o', 'Attack'], ['d', 'Defence']], p.side)}</div>${d ? def + form : form + def}<div class="two"><button class="btn quiet" data-act="savelineup">Save line-up</button><button class="btn quiet" data-act="lineups">My line-ups</button></div><p class="muted small">Changing either one moves those players to their starting spots. Undo puts them back.</p><label class="tog"><span>The defence moves by itself</span><input type="checkbox" data-act="react" ${p.react ? 'checked' : ''}></label><p class="muted small">Defenders react to the ball and to who has it, like in a game. Draw a line for one and they do that instead.</p>${T.hoop ? `<label class="tog"><span>Defenders follow their player</span><input type="checkbox" data-act="follow" ${p.follow ? 'checked' : ''}></label><p class="muted small">Man to man. ${T.marks ? 'Each one takes whoever plays across from them.' : 'Matched by number.'}</p>` : ''}</section>
      <section class="onboard"><h3>The ${T.place}</h3><div class="two"><label class="field"><span>View</span>${viewMenu(p)}</label><label class="field"><span>Look</span>${lookMenu(p)}</label></div><button class="btn quiet wide" data-act="turn">${p.rot ? 'Turn it upright' : 'Turn it sideways'}</button><div class="onspeed">${speeds()}</div></section>
      ${shapeBox()}</div>
    <div class="col"><section><label class="field"><span>Situation</span>${menu('kind', [['', 'Not set'], ...situations(p).map(k => [k, k])], p.kind)}</label><p class="muted small">Game day, the wristbands and the playbook sort your plays by this.</p>
      <label class="field"><span>Coaching points</span><textarea data-live="tips" maxlength="960" rows="4" placeholder="One on each line, up to 6">${esc(p.tips.join('\n'))}</textarea></label></section>
      <section><h3>Your team's colour</h3>${swatches('off', p.off)}</section><section><h3>${d ? 'Their colour' : 'Defence colour'}</h3>${swatches('dfn', p.dfn)}</section>
      <section><h3>Flip</h3><button class="btn quiet wide" data-act="mirror">Flip the play left to right</button><p class="muted small">Same play to the other side, every step included.</p></section></div>`;
}
function panel() {
  if (S.view !== 'edit') return;
  paint($('#tabs'), [['step', 'Step'], ['players', 'Players'], ['setup', 'Set up']].map(([k, n]) => `<button data-act="tab" data-v="${k}" aria-pressed="${k === S.tab}">${n}</button>`).join(''));
  paint($('#panel'), { step: stepTab, players: playersTab, setup: setupTab }[S.tab](), S.tab + S.play.id);
}

/* ---------- drawing on the board ---------- */
const R = () => Math.max(radius(S.play, board.scale), 20 / board.scale);
let drag = null, ghost = '';
function overlay() {
  if (S.view !== 'edit' || !board.svg) return; if (board.running) { put(board.over, ''); return; }
  const a = act(S.sel), r = radius(S.play, board.scale), dot = (x, y, k) => `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r * .42 * k}" fill="#f5b400" ${k < 1 ? 'fill-opacity=".55"' : `stroke="#1e1036" stroke-width="${r * .12}"`}/>`; let s = '';
  if (a?.pts && S.tool === 'move' && S.C[S.i].tracks[a.pid]) [S.C[S.i].start[a.pid], ...a.pts].forEach((p, i, L) => { const q = L[i + 1]; if (q) s += dot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, .7); if (i) s += dot(p[0], p[1], 1); });
  const z = marks().find(m => m.id === S.sel); if (z) s += grips(z).map(([, p]) => dot(p[0], p[1], 1)).join('');
  put(board.over, s + ghost);
}
const nearest = (pt, list, max) => { let b = null, m = max; for (const [k, p] of list) { const d = dist(p, pt); if (d < m) { m = d; b = k; } } return b; };
const hitPlayer = (pt, t = 0) => nearest(pt, S.play.players.map(p => [p.id, t ? S.C[S.i].at(p.id, t) : S.C[S.i].start[p.id]]), R() * 1.15);
function hitOnPath(pt, skip, team) { // a player, or anywhere on the line they run
  const c = S.C[S.i], list = []; for (const p of S.play.players) if (p.id !== skip && (!team || p.team === team)) { list.push([p.id, c.start[p.id]]); c.tracks[p.id]?.poly.forEach((q, i, L) => { list.push([p.id, q]); if (i) for (let k = 1; k < 8; k++) list.push([p.id, [q[0] + (L[i - 1][0] - q[0]) * k / 8, q[1] + (L[i - 1][1] - q[1]) * k / 8]]); }); }
  return nearest(pt, list, R() * 1.5);
}
function hitLine(pt) {
  const c = S.C[S.i], seg = (p, a, b) => { const l = dist(a, b) ** 2 || 1, t = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l, 0, 1); return dist(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); };
  let b = null, m = Math.max(radius(S.play, board.scale) * .7, 11 / board.scale); for (const a of S.play.steps[S.i].acts) { const f = c.flights[a.id], poly = f ? ballCurve(f, radius(S.play, board.scale)) : c.acts[a.pid] === a ? c.tracks[a.pid].poly : []; for (let i = 1; i < poly.length; i++) { const d = seg(pt, poly[i - 1], poly[i]); if (d < m) { m = d; b = a.id; } } } return b;
}
function hitMark(pt) {
  const r = R(), on = m => {
    const dx = pt[0] - m.x, dy = pt[1] - m.y; if (m.type === 'zone') return (dx / (m.w / 2 + .3)) ** 2 + (dy / (m.h / 2 + .3)) ** 2 < 1; if (m.type === 'cone') return Math.hypot(dx, dy) < r;
    const [along, across] = S.play.rot ? [dy, dx] : [dx, dy]; return Math.abs(along) < Math.max(r, (m.text || 'Note').length * r * .4) && Math.abs(across) < r;
  }; return [...marks()].reverse().find(on)?.id;
}
const inside = pt => { const b = SPORTS[S.play.sport].views[S.play.view].box; return [r2(clamp(pt[0], b[0] + .3, b[0] + b[2] - .3)), r2(clamp(pt[1], b[1] + .3, b[1] + b[3] - .3))]; };
const rect = d => [Math.min(d.from[0], d.to[0]), Math.min(d.from[1], d.to[1]), Math.abs(d.from[0] - d.to[0]), Math.abs(d.from[1] - d.to[1])];
const live = () => { S.C = compute(S.play); board.C = S.C; board.draw(); };
// Moving a player on a later step changes where the step before leaves them.
function putPlayer(id, pt, alone) {
  const p = pl(id), s = SPORTS[S.play.sport];
  if (!S.i) { const d = [pt[0] - p.x, pt[1] - p.y]; if (s.rigid && !alone) for (const a of S.play.steps[0].acts) if (a.pid === id && a.pts && !s.acts[a.type].ball) a.pts = a.pts.map(q => [r2(q[0] + d[0]), r2(q[1] + d[1])]); p.x = pt[0]; p.y = pt[1]; return; }
  const st = S.play.steps[parent(S.play, S.i)], a = st.acts.find(a => a.pid === id && !isBall(S.play.sport, a.type));
  if (a) a.pts[a.pts.length - 1] = pt; else st.acts.push({ id: uid(), type: plain(S.play.sport, p.team), pid: id, pts: [pt], curve: s.curve, t0: 0, t1: 1 });
}
// Lines for the attack only suit the side with the ball, and the other way round. Drawn for the wrong side, a line turns into the plain one for that side.
function suits(type, pid) {
  const T = SPORTS[S.play.sport].acts, c = S.C[S.i], ball = pl(c.from.hold || c.to.hold)?.team, team = pl(pid).team; if (!ball || !!T[type].d === (team !== ball)) return type;
  const other = plain(S.play.sport, T[type].d ? 'o' : 'd'); toast(`${T[type].name} is a line for the ${T[type].d ? 'defence' : 'attack'}, so this one is a ${T[other].name.toLowerCase()}.`); return other;
}
function addBall(type, pid, to, pt) {
  const s = SPORTS[S.play.sport], T = s.acts[type], st = S.play.steps[S.i], c = S.C[S.i], had = Object.keys(c.flights).length, a = { id: uid(), type, pid };
  if (to) a.to = to; else if (!T.goal) a.pts = [pt];
  const L = dist(c.at(pid, .5), to ? c.at(to, .8) : T.goal || pt), fl = clamp(L / (s.passV * (T.high ? .8 : 1) * st.dur), .1, .5); let t0 = had ? c.last + .06 : c.tracks[pid] ? .5 : .12;
  if (type === 'snap') t0 = had ? t0 : 0;
  if (T.close) { a.t0 = null; a.t1 = null; } else { a.t0 = t0; a.t1 = t0 + fl; }
  st.acts.push(a);
  if (a.t1 > .98) { const k = .96 / a.t1; for (const b of st.acts) if (isBall(S.play.sport, b.type) && b.t0 != null) { b.t0 *= k; b.t1 *= k; } }
  S.sel = a.id;
}
function setTime(a, t0, t1) { // ball lines keep their order
  if (isBall(S.play.sport, a.type)) { const f = Object.values(S.C[S.i].flights).sort((x, y) => x.t0 - y.t0), k = f.findIndex(x => x.id === a.id), lo = f[k - 1]?.t1 ?? 0, hi = f[k + 1]?.t0 ?? 1; t0 = clamp(t0, lo, hi - .04); t1 = clamp(t1, t0 + .04, hi); }
  else { t0 = clamp(t0, 0, .95); t1 = clamp(t1, t0 + .05, 1); } a.t0 = r2(t0 * 10) / 10; a.t1 = r2(t1 * 10) / 10;
}
const grips = m => m.type !== 'zone' ? [] : [['e', [m.x + m.w / 2, m.y]], ['w', [m.x - m.w / 2, m.y]], ['s', [m.x, m.y + m.h / 2]], ['n', [m.x, m.y - m.h / 2]]];
function grabGroup(id, pt) {
  const c = S.C[S.i], ids = S.group, P = ids.filter(pl).map(q => [q, [...c.start[q]]]), M = marks().filter(m => ids.includes(m.id)).map(m => [m, m.x, m.y]), all = [...P.map(q => q[1]), ...M.map(m => [m[1], m[2]])], b = SPORTS[S.play.sport].views[S.play.view].box;
  // on the first step the group's lines travel with it, through the whole play
  const lines = S.i ? [] : S.play.steps.flatMap(s => s.acts.filter(a => a.pts && ids.includes(a.pid) && !isBall(S.play.sport, a.type))).map(a => [a, a.pts.map(q => [...q])]);
  const lim = k => { const v = all.map(q => q[k]), lo = b[k] + .3, hi = b[k] + b[k + 2] - .3; return [Math.min(0, lo - Math.min(...v)), Math.max(0, hi - Math.max(...v))]; };
  return { kind: 'group', id, from: pt, P, M, lines, lx: lim(0), ly: lim(1) };
}
function moveGroup(d, dx, dy) {
  dx = clamp(dx, ...d.lx); dy = clamp(dy, ...d.ly); for (const [id, q] of d.P) putPlayer(id, [r2(q[0] + dx), r2(q[1] + dy)], true);
  for (const [m, x, y] of d.M) { m.x = r2(x + dx); m.y = r2(y + dy); } for (const [a, pts] of d.lines) a.pts = pts.map(q => [r2(q[0] + dx), r2(q[1] + dy)]);
}
function grabMark(id, pt) { S.sel = id; S.tab = 'step'; begin(); const k = marks().find(x => x.id === id); drag = { kind: 'mark', m: k, off: [k.x - pt[0], k.y - pt[1]] }; board.draw(); }
const el = $('#board'); let finger = null; // one finger draws, any others are ignored
el.addEventListener('pointerdown', e => {
  if (e.button || !S.play || drag) return; e.preventDefault(); document.activeElement?.blur(); let pt = board.pt(e);
  if (board.running || board.t) { S.i = board.i; S.sel = hitPlayer(pt, board.t); S.group = []; refresh(); if (S.tool === 'move') return; S.sel = null; } // touching a moving play stops it
  const T = SPORTS[S.play.sport].acts[S.tool], c = S.C[S.i], pid = hitPlayer(pt); el.setPointerCapture(e.pointerId); finger = e.pointerId;
  if (S.tool === 'erase') { const id = pid || hitLine(pt) || hitMark(pt); if (id) { S.sel = id; removeSel(); } return; }
  const held = marks().find(m => m.id === S.sel), grip = held && nearest(pt, grips(held), R() * .8), over = !T?.ball && hitMark(pt);
  if (grip) { begin(); drag = { kind: 'size', m: held, grip, box: { ...held } }; return; }
  if (over && !pid && (EXTRA[S.tool] || over === S.sel)) { grabMark(over, pt); return; }
  if (S.tool === 'cone' || S.tool === 'text') {
    const kind = S.tool; S.tool = 'move'; S.tab = 'step';
    change(p => { const q = inside(pt), m = { id: uid(), type: kind, x: q[0], y: q[1], w: 1, h: 1, text: '', col: kind === 'cone' ? '#ff7a3d' : '#ffffff' }; p.steps[S.i].marks.push(m); S.sel = m.id; }, true); if (kind === 'text') $('#marktext')?.focus({ preventScroll: true }); return;
  }
  if (S.tool === 'zone') { begin(); const m = { id: uid(), type: 'zone', x: pt[0], y: pt[1], w: .5, h: .5, text: '', col: '#a884ff' }; S.play.steps[S.i].marks.push(m); S.sel = m.id; drag = { kind: 'zone', from: pt, m }; return; }
  if (T?.ball) {
    const has = c.to.hold; if (!has) { toast(c.to.dead ? 'The shot is up. Add a step to keep going.' : 'Nobody has the ball at this point. Give it to a player first.'); return; }
    if (T.goal) { if (pid && pid !== has) toast(`${cap(who(S.play, has))} has the ball right now, so they take the shot.`); change(() => addBall(S.tool, has)); return; }
    const near = hitOnPath(pt, null, null); if (near && near !== has && dist(pt, c.end[has]) > R() * 1.5 && dist(pt, c.start[has]) > R() * 1.5) { toast(`${cap(who(S.play, has))} has the ball at this point. Start the line there.`); return; }
    drag = { kind: 'ball', pid: has, pt }; return;
  }
  if (T) {
    const ends = S.play.steps[S.i].acts.filter(a => a.type === S.tool && c.acts[a.pid] === a), ext = pid ? null : nearest(pt, ends.map(a => [a.id, c.end[a.pid]]), R() * 1.2);
    if (!pid && !ext) { const l = hitLine(pt); if (over) { grabMark(over, pt); return; } if (l) { S.sel = l; S.tool = 'move'; refresh(true); return; } toast('Start on a player, then drag.'); return; }
    begin(); drag = { kind: 'line', pid: pid || act(ext).pid, ext, raw: [ext ? c.end[act(ext).pid] : c.start[pid]] }; return;
  }
  const a = act(S.sel);
  if (a?.pts && !isBall(S.play.sport, a.type)) { const L = [c.start[a.pid], ...a.pts], m = R() * .8; let k = nearest(pt, a.pts.map((p, i) => [i + 1, p]), m); if (k) { begin(); drag = { kind: 'bend', a, k: k - 1 }; return; } k = nearest(pt, a.pts.map((p, i) => [i + 1, [(p[0] + L[i][0]) / 2, (p[1] + L[i][1]) / 2]]), m * .7); if (k && pid !== a.pid) { begin(); drag = { kind: 'bend', a, k: k - 1, add: true, from: pt }; return; } }
  const gid = S.group.length && (S.group.includes(pid) ? pid : S.group.includes(over) ? over : null);
  if (pid && e.shiftKey) { S.group = S.group.includes(pid) ? S.group.filter(x => x !== pid) : [...S.group, ...(pl(S.sel) ? [S.sel] : []), pid]; S.sel = null; refresh(); return; }
  if (gid) { begin(); drag = grabGroup(gid, pt); return; }
  if (pid) { S.group = []; begin(); drag = { kind: 'player', pid, from: pt, off: [c.start[pid][0] - pt[0], c.start[pid][1] - pt[1]] }; return; }
  const l = hitLine(pt); if (l) {
    const same = l === S.sel, a = act(l); if (!same) { S.sel = l; S.tab = 'step'; refresh(); }
    if (isBall(S.play.sport, a.type)) { if (!SPORTS[S.play.sport].acts[a.type].goal) { drag = { kind: 'aim', a, from: pt, pid: a.pid }; } return; }
    const L = [c.start[a.pid], ...a.pts]; let k = 0, best = 1e9; for (let i = 1; i < L.length; i++) { const d = dist(pt, L[i - 1]) + dist(pt, L[i]) - dist(L[i - 1], L[i]); if (d < best) { best = d; k = i - 1; } }
    begin(); drag = { kind: 'bend', a, k, add: true, from: pt }; return;
  }
  if (over) { grabMark(over, pt); return; }
  S.sel = null; S.group = []; refresh(); drag = { kind: 'marquee', from: pt, to: pt };
});
// Moves are handled once per screen refresh, however fast the mouse or finger reports them. A line drawn by hand keeps every point.
let last = null, frame = 0;
const flush = () => { cancelAnimationFrame(frame); frame = 0; const e = last; last = null; if (e) moved(e); };
el.addEventListener('pointermove', e => {
  if (drag ? e.pointerId !== finger : e.pointerType !== 'mouse' || !S.play || board.running) return;
  if (drag?.kind === 'line') for (const q of e.getCoalescedEvents?.() || []) trail(inside(board.pt(q)));
  last = e; frame ||= requestAnimationFrame(flush);
});
const trail = pt => { if (dist(pt, drag.raw[drag.raw.length - 1]) > radius(S.play, board.scale) * .25) drag.raw.push(pt); };
function moved(e) {
  const raw = board.pt(e); if (!drag) { const now = S.tool !== 'move' ? 'crosshair' : hitPlayer(raw) ? 'grab' : hitLine(raw) || hitMark(raw) ? 'pointer' : 'default'; if (el.style.cursor !== now) el.style.cursor = now; return; }
  const pt = inside(raw), r = radius(S.play, board.scale), c = S.C[S.i];
  if (drag.kind === 'group') { if (!drag.moved && dist(raw, drag.from) * board.scale < 5) return; drag.moved = true; moveGroup(drag, raw[0] - drag.from[0], raw[1] - drag.from[1]); live(); }
  else if (drag.kind === 'marquee') { drag.to = raw; const [x, y, w, h] = rect(drag); S.group = [...S.play.players.filter(p => { const q = c.start[p.id]; return q[0] > x && q[0] < x + w && q[1] > y && q[1] < y + h; }), ...marks().filter(m => m.x > x && m.x < x + w && m.y > y && m.y < y + h)].map(q => q.id); ghost = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#a884ff" fill-opacity=".18" stroke="#a884ff" stroke-width="${r * .14}"/>`; board.draw(); }
  else if (drag.kind === 'player') { if (!drag.moved && dist(raw, drag.from) * board.scale < 5) return; drag.moved = true; S.sel = drag.pid; putPlayer(drag.pid, inside([raw[0] + drag.off[0], raw[1] + drag.off[1]])); live(); }
  else if (drag.kind === 'bend') { if (drag.add) { if (dist(raw, drag.from) * board.scale < 4) return; drag.a.pts.splice(drag.k, 0, pt); drag.add = false; } drag.a.pts[drag.k] = pt; live(); }
  else if (drag.kind === 'mark') { const q = inside([raw[0] + drag.off[0], raw[1] + drag.off[1]]); drag.m.x = q[0]; drag.m.y = q[1]; live(); }
  else if (drag.kind === 'size') { const b = drag.box, g = drag.grip, h = g === 'e' || g === 'w', c0 = h ? b.x : b.y, far = g === 'e' || g === 's' ? c0 - (h ? b.w : b.h) / 2 : c0 + (h ? b.w : b.h) / 2, p = h ? pt[0] : pt[1], sz = Math.max(r * 1.5, Math.abs(p - far)), mid = r2(far + (g === 'e' || g === 's' ? sz : -sz) / 2); if (h) { drag.m.w = r2(sz); drag.m.x = mid; } else { drag.m.h = r2(sz); drag.m.y = mid; } live(); }
  else if (drag.kind === 'zone') { const f = drag.from; Object.assign(drag.m, { x: r2((f[0] + pt[0]) / 2), y: r2((f[1] + pt[1]) / 2), w: r2(Math.max(.5, Math.abs(pt[0] - f[0]))), h: r2(Math.max(.5, Math.abs(pt[1] - f[1]))) }); live(); }
  else if (drag.kind === 'line') { trail(pt); ghost = `<path d="M${drag.raw.map(p => p.join(' ')).join('L')}" fill="none" stroke="#f5b400" stroke-width="${r * .22}" stroke-linecap="round" stroke-linejoin="round"/>`; board.draw(); }
  else if (drag.kind === 'ball' || drag.kind === 'aim') { if (drag.kind === 'aim' && !drag.moved && dist(raw, drag.from) * board.scale < 6) return; drag.moved = true; drag.pt = pt; const to = hitOnPath(raw, drag.pid, pl(drag.pid).team), f = c.at(drag.pid, c.last || (c.tracks[drag.pid] ? .5 : 0)); drag.to = to; ghost = `<path d="M${f.join(' ')}L${pt.join(' ')}" stroke="#f5b400" stroke-width="${r * .22}" stroke-dasharray="${r * .7} ${r * .4}"/>` + (to ? [c.start[to], ...(c.tracks[to] ? [c.end[to]] : [])].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${r * 1.45}" fill="none" stroke="#f5b400" stroke-width="${r * .2}"/>`).join('') : ''); board.draw(); }
}
const finish = e => {
  if (!drag || e.pointerId !== finger) return; flush(); const d = drag, s = SPORTS[S.play.sport]; drag = null; ghost = ''; const r = radius(S.play, board.scale);
  if (e.type === 'pointercancel') { if (before) { S.play = clean(JSON.parse(before)); before = null; } refresh(); return; }
  if (d.kind === 'marquee') { if (S.group.length === 1 && pl(S.group[0])) { S.sel = S.group[0]; S.group = []; } if (S.group.length || S.sel) S.tab = S.tab === 'setup' ? 'setup' : 'step'; refresh(); return; }
  if (d.kind === 'group') { if (!d.moved) { S.group = []; S.sel = d.id; S.tab = 'step'; } commit(); return; }
  if (d.kind === 'player') { S.sel = d.pid; if (!d.moved) S.tab = 'step'; commit(); }
  else if (d.kind === 'zone') { if (d.m.w < r && d.m.h < r) { d.m.w = r2(r * 5); d.m.h = r2(r * 3.6); } S.tool = 'move'; S.tab = 'step'; commit(true); }
  else if (d.kind === 'bend' || d.kind === 'mark' || d.kind === 'size') commit();
  else if (d.kind === 'aim') { if (!d.moved) return; const spot = s.acts[d.a.type].spot; if (!d.to && !spot) { refresh(); toast('Let go on a teammate, or on the line they run.'); return; } S.sel = d.a.id; change(() => { const a = act(S.sel); if (spot) a.pts = [d.pt]; else a.to = d.to; }); }
  else if (d.kind === 'line') {
    const L = d.raw.reduce((n, p, i) => i ? n + dist(p, d.raw[i - 1]) : 0, 0); if (L < r * 1.3) { S.sel = d.ext || d.pid; before = null; refresh(); if (!d.ext) toast('Keep dragging to draw the line.'); return; }
    const pts = simplify(d.raw, r * (s.curve ? .3 : .5)).slice(1), st = S.play.steps[S.i];
    if (d.ext) { act(d.ext).pts.push(...pts); S.sel = d.ext; }
    else { const type = suits(S.tool, d.pid); st.acts = st.acts.filter(a => a.pid !== d.pid || isBall(S.play.sport, a.type)); const a = { id: uid(), type, pid: d.pid, pts, curve: s.curve, t0: 0, t1: 1 }; st.acts.push(a); S.sel = a.id; }
    commit();
  } else if (d.kind === 'ball') {
    const T = s.acts[S.tool]; if (!d.to && !T.spot) { refresh(); toast('Let go on a teammate, or on the line they run.'); return; }
    if (dist(d.pt, S.C[S.i].at(d.pid, 0)) < r && !d.to) { refresh(); return; } change(() => addBall(S.tool, d.pid, T.spot ? null : d.to, d.pt));
  }
};
el.addEventListener('pointerup', finish); el.addEventListener('pointercancel', finish);
el.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // a finger on the board only ever draws: no zoom, no magnifier, no flick that eats the next tap
function removeSel() {
  const id = S.sel; if (!id) return; S.sel = null;
  change(p => { if (p.players.some(q => q.id === id)) p.players = p.players.filter(q => q.id !== id); else { p.steps[S.i].acts = p.steps[S.i].acts.filter(a => a.id !== id); p.steps[S.i].marks = p.steps[S.i].marks.filter(m => m.id !== id); p.marks = p.marks.filter(m => m.id !== id); } });
}
function removeGroup() { const ids = new Set(S.group); S.group = []; change(p => { p.players = p.players.filter(q => !ids.has(q.id)); p.marks = p.marks.filter(m => !ids.has(m.id)); p.steps[S.i].marks = p.steps[S.i].marks.filter(m => !ids.has(m.id)); }); }

/* ---------- show the team ----------
   Everyone sees the coach's words for each step. A player who says who they are only sees and hears their own job, and the site remembers who they are. */
let showing = null;
const mePlays = sport => store.recall('me', {})[sport] || '', iPlay = (sport, l) => store.remember('me', { ...store.recall('me', {}), [sport]: l });
// Rows of round buttons, one for each player, filled as evenly as they can be. extra: how many spaces the button for everyone takes.
const evenly = (n, extra = 2) => [6, 7, 5].sort((a, b) => (a - (n + extra) % a) % a - (b - (n + extra) % b) % b)[0];
const chips = (play, team, on, every = 'Everyone', a = 'focus') => `<div class="chips" style="--n:${evenly(team.length, every ? 2 : 0)}">${every ? `<button class="chip all" data-act="${a}" data-id="" aria-pressed="${!on}">${every}</button>` : ''}${team.map(p => `<button class="chip" data-act="${a}" data-id="${p.id}" aria-pressed="${p.id === on}" title="${esc([p.name, cap(position(play, p) || 'player')].filter(Boolean).join(', '))}">${esc(p.l)}</button>`).join('')}</div>`;
const stepTitle = (p, C, i) => stepName(p, i) + (optionLetter(p, i) ? '. ' + whenText(p, C, i) : '');
function show(play, visitor, moved, me) {
  if (!moved) visit('show', play.id, !!visitor); const from = history.state?.at === 'show' && history.state.under?.at(-1)?.at === 'page'; if (visitor) store.keepOpen(play); view('show'); S.visitor = !!visitor; S.showPlay = play; const C = compute(play), team = side(play, ours(play));
  const first = team.find(p => p.l === (me || (visitor && mePlays(play.sport))))?.id || null;
  $('#show').innerHTML = `<div class="shead"><h1 class="${play.name.length > 28 ? 'wordy' : ''}">${esc(play.name)}</h1>${visitor || !from ? `<button class="btn quiet" data-act="unshow">${visitor ? '<span class="long">Make my own copy</span><span class="short">My own copy</span>' : 'Back to editing'}</button>` : ''}${from ? '<button class="btn quiet" data-act="goback">Back</button>' : visitor ? '<button class="btn quiet" data-act="leave">Front page</button>' : ''}</div>
    <div class="stageb" id="showboard"></div>
    <div class="sdock"><div id="choose" hidden></div><div class="scontrols"><button class="ib" data-act="s-prev" aria-label="Previous step" title="Previous step">${ICON.back}</button><button class="btn gold playb" data-act="s-play"></button><div class="seg" role="group" aria-label="Speed">${[.5, 1].map(v => `<button data-act="s-speed" data-v="${v}" aria-pressed="${v === 1}">${v === 1 ? 'Full speed' : 'Walk it'}</button>`).join('')}</div><button class="ib" data-act="s-sound"></button></div></div>
    <div class="sside"><section id="whoami"></section><ol id="sjobs"></ol><div class="two sfoot"><button class="btn quiet" data-act="s-quiz">${ICON.quiz}Quiz me</button><button class="btn quiet" data-act="s-share">${ICON.share}Send this</button></div></div>`;
  // Everyone: a button for each player. One player: their name and their job right now, in big letters. All their jobs share one space, so nothing moves from step to step.
  const face = () => {
    const P = play.players.find(p => p.id === showing.focus), J = P && jobs(play, C, P.id);
    paint($('#whoami'), P ? `<div class="meline"><span class="bdg o" style="--c:${play.off}">${esc(P.l)}</span><div><h2>${esc(P.name) || 'Your job'}</h2><p>${esc(cap(position(play, P) || 'player'))}</p></div><button class="btn quiet sm" data-act="focus" data-id="">Everyone</button></div>
      ${P.job ? `<p class="rem"><b>Remember</b><span>${esc(P.job)}</span></p>` : ''}<div class="now stack">${play.steps.map((s, i) => `<p><b>${esc(stepTitle(play, C, i))}</b><span>${esc(J[i].length ? sentence(J[i]) : 'Hold your spot.')}</span></p>`).join('')}</div>`
      : `<h2>Who are you?</h2>${chips(play, team, null)}`, P ? P.id : 'all');
  };
  const list = () => {
    const f = showing.focus, J = f && jobs(play, C, f); $$('#whoami .now > p').forEach((e, i) => e.classList.toggle('on', i === showing.i));
    // steps past a read stay hidden until someone makes it
    const path = showing.path, at = path.indexOf(showing.i), stop = path.findIndex((i, n) => n >= at && isRead(play, i)), ahead = stop < 0 ? path : path.slice(0, stop + 1), w = stop >= 0 && play.steps[path[stop]].read;
    paint($('#sjobs'), ahead.map(i => `<li data-key="${play.steps[i].id}" class="${i === showing.i ? 'on' : ''}"><button data-act="s-step" data-v="${i}"><b>${esc(stepTitle(play, C, i))}</b><span>${esc(f ? J[i].length ? sentence(J[i]) : 'Hold your spot.' : play.steps[i].note || 'Watch the board.')}</span></button></li>`).join('') + (stop < 0 ? '' : `<li class="next" data-key="next"><b>Then read ${w ? esc(who(play, w)) : them(play)}</b><span>${kids(play, path[stop]).length} ways it can go</span></li>`));
    // keep the current step in sight where the list scrolls on its own
    const side = $('#show .sside'), on = $('#sjobs .on'); if (!on || side.scrollHeight <= side.clientHeight + 2) return; const a = on.getBoundingClientRect(), b = side.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom - 12) side.scrollTo({ top: side.scrollTop + a.top - b.top - 12, behavior: gently() });
  };
  const choose = () => { const w = play.steps[showing.i].read, el = $('#choose'); el.innerHTML = `<h2>What does ${w ? esc(who(play, w)) : them(play)} do?</h2><div>${kids(play, showing.i).map(k => `<button class="btn gold" data-act="pickread" data-v="${k}">${esc(cap(play.steps[k].when || autoWhen(play, C, k)))}</button>`).join('')}</div>`; asking(true); place(); };
  // Where the question lies over the board, it goes to the end that hides fewer players, and never covers the one it asks about.
  const place = () => {
    const el = $('#choose'), b = $('#showboard').getBoundingClientRect(), w = play.steps[mine.i].read; if (el.hidden) return; el.style.translate = ''; const a = el.getBoundingClientRect(), up = b.top + 12 - a.top; if (up > -20 || a.top > b.bottom - 8 || a.left > b.right - 8) return;
    const hides = dy => [...mine.on_].reduce((n, [id, g]) => { const q = g.getBoundingClientRect(); return n + (q.bottom > a.top + dy && q.top < a.bottom + dy && q.right > a.left && q.left < a.right ? id === w ? 20 : 1 : 0); }, 0);
    if (hides(up) < hides(0)) el.style.translate = `0 ${up}px`;
  };
  const asking = on => { $('#choose').hidden = !on; $('#show').classList.toggle('asking', on); };
  // Sound: the coach's own voice where a step has a recording, otherwise the words, or this player's job, read out loud. The play waits until the talking is done.
  let notes = new Map(), talk = 0; const mine = showing = new Board($('#showboard'), { step: () => { asking(false); list(); tell(); }, choose, wait: () => talk > 0, state: () => { put($('[data-act=s-play]'), playLabel(mine)); if (!mine.running) { talk = 0; voice.hush(); } } });
  const tell = async () => {
    talk = 0; if (!mine.loud || !mine.running) { voice.hush(); return; } const { i, focus: f } = mine, now = talk = performance.now(), J = f && jobs(play, C, f)[i];
    const how = await voice.say(notes.get(play.steps[i].id), f ? `${whenText(play, C, i)}. ${J.length ? sentence(J) : 'Hold your spot.'}` : [whenText(play, C, i), play.steps[i].note].filter(Boolean).join('. '));
    if (talk === now) talk = 0; if (how === 'blocked' && showing === mine && mine.loud) { mine.sound(false); toast('Tap the speaker for sound.'); }
  };
  mine.sound = on => { mine.loud = on; const b = $('[data-act=s-sound]'); put(b, on ? ICON.sound : ICON.mute); b.setAttribute('aria-pressed', on); b.title = on ? 'Sound is on' : 'Sound is off'; b.setAttribute('aria-label', b.title); tell(); };
  mine.list = list; mine.face = face; mine.place = place; mine.focus = first; mine.load(play, C); mine.sound(store.recall('sound') === true); face(); mine.go(0); mine.on.state(); if (!calm.matches) mine.start();
  arrive(play.name); voice.notesOf(play.id).then(n => { if (showing !== mine || !n.size) return; notes = n; if (store.recall('sound') == null) mine.sound(true); });
}

// Opens the team view for any play: one of the person's own can be edited from there, and one from the library can be copied.
function watch(play, me) { const mine = !!saved(play.id); if (mine && S.play?.id !== play.id) load(play); show(mine ? S.play : play, !mine, false, me); }

addEventListener('resize', () => setTimeout(() => { if (S.view === 'show') showing?.place(); }, 80));

/* ---------- dialogs ---------- */
// The page behind a dialog stays still, and stays as wide as it was where that hides a scrollbar.
const hold = on => { const d = document.documentElement; if (on) d.style.setProperty('--bar', innerWidth - d.clientWidth + 'px'); document.body.classList.toggle('held', on); };
function open(title, body, wide) {
  looking?.quit(); looking = null; dlg.className = wide ? 'wide' : ''; dlg.innerHTML = `<div class="dh"><h2 id="dlg-title">${title}</h2><button class="ib sm" data-act="close" aria-label="Close">${ICON.close}</button></div><div class="db">${body}</div>`;
  if (dlg.open) { dlg.scrollTop = 0; fade(dlg.lastElementChild); } else { hold(true); dlg.showModal(); } fill(dlg);
}
const shut = () => { if (dlg.open) { dlg.close(); hold(false); } };
dlg.addEventListener('close', () => { looking?.quit(); looking = null; hold(false); document.body.append(note); });
const row = (h, p, a, b, off = '') => `<div class="opt"><div><h3>${h}</h3><p>${p}</p></div><button class="btn quiet" data-act="${a}" ${off}>${b}</button></div>`;
// Everything about sending one play: a link or QR code for everyone or for one player, a video, pictures, and a file with the voice notes in it.
let sending = null;
const linkTo = (code, me) => `${store.site}#${me ? `me=${encodeURIComponent(me)}&` : ''}play=${code}`;
function share(play, me, i = 0) {
  sending = { play, me: me || '', i }; const team = side(play, ours(play)), lib = LIBRARY.find(e => e.id === play.id)?.play === play;
  open('Share this play', `<div class="sendto"><div class="qrbox" id="qr"></div><div class="sendside"><label class="field"><span>Who is it for?</span><select id="sendme"><option value="">Everyone</option>${team.map(p => `<option value="${p.id}" ${p.id === me ? 'selected' : ''}>${esc([p.l, p.name || position(play, p)].filter(Boolean).join(', '))}</option>`).join('')}</select></label>
      <p class="muted small" id="sendsay"></p><button class="btn" data-act="copylink">${store.hosted ? 'Copy code' : 'Copy link'}</button><button class="btn quiet" data-act="dl-qr">Save QR code</button></div></div>` +
    row('Video', 'The play with its instructions, for the group chat.', 'videoopts', 'Make video') + row('Picture', `${stepName(play, i)} as it looks on the board.`, 'dl-step', 'Save picture') + row('Play sheet', 'Every step on one white page.', 'dl-sheet', 'Save sheet') +
    (lib ? '' : row('Play file', 'The whole play with your voice notes inside, to open on another device.', 'dl-file', 'Save file')) + row('Playbook', 'Pages and wristband cards with as many plays as you like.', 'toprint', 'Print plays'));
  makeQr();
}
async function makeQr() {
  const { play, me } = sending, l = play.players.find(p => p.id === me)?.l || ''; const [codes, { qr, qrSvg } = {}] = await Promise.all([bring('codes'), bring('qr')]); if (!codes || !qr) return;
  const [code, dense] = await Promise.all([codes.toCode(play), codes.toCode(play, true)]); if (!sending || sending.play !== play || sending.me !== me || !$('#qr')) return;
  sending.link = linkTo(code, l); sending.text = store.hosted ? code : sending.link; sending.qr = qr(linkTo(dense, l)); $('#qr').innerHTML = sending.qr ? qrSvg(sending.qr, 'role="img" aria-label="QR code for this play"') : '<p>This play is too long for a QR code. The link still works.</p>';
  $('#sendsay').textContent = store.hosted ? 'The QR code starts working once the site has its own address. Until then, copy the code and paste it under Open a play.' : l ? `Opens the play on ${l}'s own job.` : 'Opens the play with a button for each player\'s job.'; $('[data-act=dl-qr]').disabled = !sending.qr;
}
function openPlay() {
  open('Open a play', `<form class="codef flat" data-form="code"><label class="field"><span>From a link or a code</span><input type="text" id="code" autocomplete="off" placeholder="Paste it here"></label><button class="btn">Open</button></form>
    <div class="opt"><div><h3>From a file</h3><p>A play someone saved with Share, or a copy of everything.</p></div><button class="btn quiet" data-act="pickfile">Pick a file</button></div><input type="file" id="playfile" accept=".json,application/json" hidden>
    <div class="opt flat"><div><h3>From a QR code</h3><p>Point your phone's camera at it and tap the link that comes up.</p></div></div>`);
}
// Every page and tool in one place, for screens with no room for the links at the top.
function pages() {
  const card = (icon, name, text) => `${ICON[icon]}<b>${name}</b><small>${text}</small>`, link = (id, icon, text) => `<a class="kit" href="#${PAGES[id][0]}" data-act="go">${card(icon, PAGES[id][1], text)}</a>`, press = (act, ...c) => `<button class="kit" data-act="${act}">${card(...c)}</button>`;
  open('Menu', `<div class="kits">${link('plays', 'draw', 'Draw your own, or pick one from the library.')}${press('plays', 'mark', 'My plays', 'Everything you have saved.')}${link('plan', 'plan', 'Timed practices built from your plays.')}${link('quiz', 'quiz', 'Where do you go next? Test yourself on the plays.')}
    ${link('print', 'print', 'Print your plays, or cards for a wristband.')}${link('roster', 'team', 'Your own players, on every play you draw.')}${link('game', 'whistle', 'Big buttons for every situation, on the sideline.')}${press('openplay', 'open', 'Open a play', 'From a link, a code or a file.')}</div>`);
}
function myPlays() {
  const l = store.allPlays();
  open('My plays', (l.length ? `<div class="saved">${l.map(p => `<div class="save"><button data-act="open" data-id="${p.id}">${pic(p)}<b>${esc(p.name)}</b><small>${SPORTS[p.sport].name}</small></button><div><button class="ib sm" data-act="dup" data-id="${p.id}" aria-label="Copy ${esc(p.name)}" title="Copy">${ICON.copy}</button>${binButton('Delete ' + esc(p.name), `data-act="ask-del" data-id="${p.id}"`)}</div></div>`).join('')}</div>` : '<p class="muted">Nothing saved yet. Plays save here on their own as soon as you change something.</p>') +
    `<button class="btn quiet" data-act="openplay">${ICON.open}Open a play someone sent you</button>` + (offline.can ? row('Use it with no signal', offline.APPLE && !offline.onHome() ? 'For fields with no internet. On an iPhone it also keeps Safari from clearing your plays.' : 'Keep the site on this device, for fields with no internet.', 'offline', 'Set it up') : '') +
    row('Keep a copy of everything', 'Plays, voice notes, line-ups, rosters and practices in one file. Open it on any device to carry on there.', 'saveall', 'Save file'));
}
function nameIt(kind) {
  open(kind === 'full' ? 'Save this line-up' : 'Save this shape', `<p class="muted">${kind === 'full' ? 'Saves where everyone is standing on this step, both teams, with names. Find it under Formation in any new play.' : 'Saves these players as a shape you can drop into any play in one click.'}</p><form class="codef flat" data-form="lineup" data-kind="${kind}"><label class="field"><span>Name</span><input type="text" id="lname" maxlength="40" autocomplete="off" required placeholder="${kind === 'full' ? 'Our first line-up' : 'Our pod'}"></label><button class="btn">Save</button></form>`); $('#lname').focus();
}
function myLineups() {
  const l = store.lineups(S.view === 'edit' ? S.play.sport : null);
  open('My line-ups', l.length ? `<div class="rows lrows">${l.map(x => `<div class="lrow"><div><b>${esc(x.name)}</b><small>${SPORTS[x.sport].name}, ${x.players.length} players, ${x.kind === 'full' ? 'line-up' : 'shape'}</small></div>${binButton('Delete ' + esc(x.name), `data-act="del-lineup" data-id="${x.id}"`)}</div>`).join('')}</div>` : '<p class="muted">None yet. Put players where you want them, then press Save line-up. Or select a few players and press Save as shape.</p>');
}
function applyLineup(p, id) {
  const l = store.lineups().find(l => l.id === id); if (!l) return; if (SPORTS[p.sport].fixed && SPORTS[p.sport].views[l.view]) setView(p, l.view); else if (p.sport === 'football' && l.flag !== (p.view === 'flag')) setView(p, l.flag ? 'flag' : 'half');
  const L = SPORTS[p.sport].los[p.view], teams = new Set(l.players.map(q => q.team));
  p.players = [...p.players.filter(q => !teams.has(q.team)), ...l.players.map(q => ({ id: q.id, team: q.team, l: q.l, name: q.name, job: '', x: r2(q.x), y: r2(q.y + L) }))]; p.form = 'own'; if (teams.has('d')) p.def = 'own'; p.ball = l.players.some(q => q.id === l.ball) ? l.ball : null; p.ballAt = p.ball ? null : [SPORTS[p.sport].W / 2, L || 7];
}
// A play file is saved with the person's own plays, voice notes and all. A copy of everything adds whatever is missing here.
async function openFile(f) {
  if (!f) return; let d; try { if (f.size > 200e6) throw 0; d = JSON.parse(await f.text()); } catch { toast('That file does not hold a play.'); return; }
  if (d?.everything) { try { const said = await (await import('./backup.js')).bringBack(d); fresh(); myPlays(); toast(said); } catch (e) { toast(e?.message || 'That file would not open.'); } return; }
  try { const { play, notes } = voice.fromFile(d), p = own(play); store.savePlay(p); await voice.keepAll(p.id, notes); fresh(); show(p, true); shut(); toast(`${p.name} is in My plays now.`); }
  catch { toast('That file does not hold a play.'); }
}
const busy = async (b, fn) => { const t = b.textContent; b.disabled = true; try { await fn(b); } catch (e) { toast(e?.message || 'That did not work. Try again.'); } b.disabled = false; if (b.textContent !== t) b.textContent = t; };

/* ---------- actions ---------- */
function addStep(after) {
  if (S.play.steps.length >= 40) return toast('40 steps is the most a play can have.'); S.sel = null;
  change(p => { const me = p.steps[after], n = newStep(p.sport); p.steps.forEach(s => { if (s.prev === me.id) s.prev = n.id; }); n.read = me.read; n.prev = me.id; me.read = null; p.steps.push(n); order(p); S.i = p.steps.indexOf(n); }); transport();
}
const own = p => { const c = copy(p); c.id = uid(); c.at = Date.now(); return clean(c); };
const withNames = p => { if (team(p.sport).on) putNames(p, true); return p; }; // your roster on a play that has no names yet
const inLibrary = id => LIBRARY.find(e => e.id === id).play, saved = id => store.allPlays().find(p => p.id === id);
// A new formation brings its own view: a flag field, our own end of the rink, or the whole court for a fast break. Long views lie on their side.
function toForm(p, v) {
  const s = SPORTS[p.sport], want = wantsView(p.sport, v) || (s.marks || s.views[p.view].area ? 'half' : p.view); if (p.view !== want) { const was = tall(p.sport, p.view); setView(p, want); if (tall(p.sport, want)) p.rot = 1; else if (was) p.rot = 0; }
  setFormation(p, 'o', v);
}
const pickTool = t => { S.tool = t; if (t !== 'move') { S.sel = null; S.group = []; } if (board.running || board.t) refresh(true); else { tools(); transport(); panel(); board.draw(); } };
const ACT = {
  home: () => home(), go: b => { shut(); follow(b.hash.slice(1)); }, menu: pages, undo: () => step(S.undo, S.redo), redo: () => step(S.redo, S.undo), plays: myPlays, close: shut,
  sport: b => { pickSport(b.dataset.v); mods[S.page]?.sport?.(); }, look: b => look(b.dataset.id), lookplay: () => looking.toggle(),
  lookstep: b => { const i = +b.dataset.v, r = parent(looking.play, i); if (r >= 0) looking.pick[looking.play.steps[r].id] = looking.play.steps[i].id; looking.go(i); looking.start(); dlg.scrollTo({ top: 0, behavior: gently() }); },
  'open-ready': b => { edit(withNames(own(inLibrary(b.dataset.id)))); shut(); }, 'show-ready': b => { show(inLibrary(b.dataset.id), true); shut(); },
  open: b => { const p = saved(b.dataset.id); if (p) edit(p); shut(); },
  myroster: () => { let n = 0; change(p => { n = putNames(p); }); toast(n ? `${n} name${n === 1 ? '' : 's'} on the board.` : 'Nobody on your roster has one of these spots yet.'); }, toroster: () => page('roster'),
  dup: b => { const { id } = b.dataset, p = own(saved(id)); p.name = (p.name + ' copy').slice(0, 60); store.savePlay(p); voice.copyAll(id, p.id); myPlays(); fresh(); },
  'ask-del': b => { const p = saved(b.dataset.id); open('Delete this play?', `<p>${esc(p.name)} will be gone from this browser for good.</p><div class="two"><button class="btn quiet" data-act="plays">Keep it</button><button class="btn danger" data-act="del" data-id="${p.id}">Delete</button></div>`); },
  del: async b => { const { id } = b.dataset; store.removePlay(id); voice.dropAll(id); if (S.view === 'edit' && S.play.id === id) { await page('plays', undefined, false, 'instead'); S.play = null; } fresh(); myPlays(); },
  tool: b => pickTool(b.dataset.v), whose: () => { S.lines = S.lines === 'd' ? 'o' : 'd'; if (SPORTS[S.play.sport].acts[S.tool]) pickTool('move'); else tools(); }, side: b => change(p => { p.side = b.dataset.v; if (p.kind && !situations({ ...p, kind: '' }).includes(p.kind)) p.kind = ''; }, true), react: b => change(p => { p.react = b.checked; }), tab: b => { $('#panel').scrollTop = 0; S.tab = b.dataset.v; panel(); },
  playpause: () => { S.sel = null; board.toggle(); if (!board.running) panel(); },
  rewind: () => { S.i = 0; S.sel = null; refresh(); }, loop: () => { board.loop = !board.loop; transport(); }, speed: b => { board.speed = +b.dataset.v; transport(); panel(); },
  step: b => { S.i = +b.dataset.v; S.sel = null; refresh(); transport(); },
  addstep: () => { const r = route(S.play, S.i, S.pick); addStep(r[r.length - 1]); }, insstep: () => addStep(S.i), follow: b => change(p => { p.follow = b.checked; }),
  addread: () => {
    if (S.play.steps.length >= 39) return toast('40 steps is the most a play can have.'); S.sel = null; S.tool = 'move';
    change(p => {
      const me = p.steps[S.i], n = kids(p, S.i).length, made = Array.from({ length: n ? 1 : 2 }, () => Object.assign(newStep(p.sport), { prev: me.id })); p.steps.push(...made);
      if (!me.read) { const c = S.C[S.i], at = c.to.hold ? c.end[c.to.hold] : c.to.rest || [0, 0], d = p.players.filter(q => q.team === theirs(p)).sort((a, b) => dist(c.end[a.id], at) - dist(c.end[b.id], at))[0]; me.read = d?.id || null; }
      order(p); S.i = p.steps.indexOf(made[0]); S.pick[me.id] = made[0].id;
    }, true);
    const w = watched(S.play, S.i); toast(w ? `Option ${optionLetter(S.play, S.i)}: draw what ${who(S.play, w)} does, then your answer.` : `Draw what ${them(S.play)} does, then your answer.`);
  },
  delstep: () => { S.sel = null; change(p => { const me = p.steps[S.i], up = parent(p, S.i); let gone = [me.id]; if (optionLetter(p, S.i)) for (const s of p.steps) { if (gone.includes(s.prev)) gone.push(s.id); } else p.steps.forEach(s => { if (s.prev === me.id) s.prev = me.prev; }); if (up >= 0 && gone.length === 1 && me.read && !optionLetter(p, S.i)) p.steps[up].read = me.read; p.steps = p.steps.filter(s => !gone.includes(s.id)); order(p); S.i = Math.max(0, up); }); transport(); }, clearstep: () => { S.sel = null; change(p => { p.steps[S.i].acts = []; p.steps[S.i].marks = []; }); },
  delsel: removeSel, pick: b => { S.sel = b.dataset.id; refresh(); }, pickp: b => { S.sel = b.dataset.id; S.tab = 'step'; refresh(); }, delp: b => { S.sel = b.dataset.id; removeSel(); },
  prob: b => { S.i = +b.dataset.i; S.sel = b.dataset.id || null; refresh(); transport(); $('#panel').scrollTo({ top: 0, behavior: gently() }); },
  'v-rec': tape, 'v-stop': () => taping?.stop(), 'v-play': () => voice.say(S.notes.get(S.play.steps[S.i].id)), 'v-del': () => { voice.hush(); const { id } = S.play.steps[S.i]; S.notes.delete(id); voice.drop(S.play.id, id).catch(() => {}); panel(); },
  giveball: () => change(p => { p.ball = S.sel; p.ballAt = null; }),
  acttype: b => change(() => { act(S.sel).type = b.dataset.v; }), curve: b => change(() => { act(S.sel).curve = b.dataset.v === '1'; }),
  col: b => change(p => { const k = b.dataset.id; if (k === 'm.col') marks().find(m => m.id === S.sel).col = b.dataset.v; else p[k] = b.dataset.v; }),
  everystep: () => change(p => { const st = p.steps[S.i], m = marks().find(m => m.id === S.sel); if (p.marks.includes(m)) { p.marks = p.marks.filter(x => x !== m); st.marks.push(m); } else { st.marks = st.marks.filter(x => x !== m); p.marks.push(m); } }),
  all: b => { S.sel = null; S.tool = 'move'; S.group = S.play.players.filter(q => q.team === b.dataset.v).map(q => q.id); refresh(true); if (!S.group.length) toast('Nobody there yet. Pick a formation or a defence under Set up.'); },
  narrow: b => { S.group = S.group.filter(id => pl(id)?.team === b.dataset.v); refresh(); }, delgroup: removeGroup,
  flipgroup: () => change(p => { const ids = S.group, c = S.C[S.i], P = ids.filter(pl), xs = [...P.map(q => c.start[q][0]), ...marks().filter(m => ids.includes(m.id)).map(m => m.x)], mid = Math.min(...xs) + Math.max(...xs), at = P.map(q => [q, [...c.start[q]]]); for (const [q, s] of at) putPlayer(q, [r2(mid - s[0]), s[1]], true); marks().forEach(m => { if (ids.includes(m.id)) m.x = r2(mid - m.x); }); if (!S.i) p.steps.forEach(s => s.acts.forEach(a => { if (a.pts && ids.includes(a.pid) && !isBall(p.sport, a.type)) a.pts.forEach(q => { q[0] = r2(mid - q[0]); }); })); if (!S.i) keepSides(p, P.map(pl)); }),
  shteam: b => { S.shTeam = b.dataset.v; panel(); }, shat: b => { S.shAt = b.dataset.v; panel(); },
  shape: b => { const h = SHAPES[S.play.sport][b.dataset.v]; makeShape(S.shTeam === 'both' ? ['o', 'd'] : [S.shTeam], t => spots(h, t), h.name); },
  myshape: b => { const l = store.lineups().find(l => l.id === b.dataset.v), L = SPORTS[S.play.sport].los[S.play.view], ts = [...new Set(l.players.map(q => q.team))]; makeShape(ts, t => l.players.filter(q => q.team === t).map(q => ({ ...q, y: q.y + L })), l.name); },
  saveshape: () => nameIt('shape'), savelineup: () => nameIt('full'), lineups: myLineups,
  'del-lineup': b => { store.removeLineup(b.dataset.id); myLineups(); if (S.view === 'edit') panel(); else fresh(); },
  names: b => change(p => { p.names = b.checked; }), turn: () => change(p => { p.rot = p.rot ? 0 : 1; }, true),
  addp: b => change(p => { const t = b.dataset.v, n = p.players.filter(q => q.team === t), s = SPORTS[p.sport], v = s.views[p.view].box; let l = 1; while (n.some(q => q.l === String(l))) l++; let x = s.W * .5, y = clamp((s.los[p.view] || 7) + (t === 'o' ? s.r * 5 : -s.r * 3), v[1] + 2, v[1] + v[3] - 2); while (p.players.some(q => dist([q.x, q.y], [x, y]) < s.r * 2.2)) { x += s.r * 2.4; if (x > Math.min(s.W, v[0] + v[2]) - s.r) { x = Math.max(0, v[0]) + s.r * 2; y += s.r * 2.4; } } const q = { id: uid(), team: t, l: String(l), name: '', job: '', x: r2(x), y: r2(y) }; p.players.push(q); S.sel = q.id; }),
  mirror: () => { change(turnAround); $('#pname').value = S.play.name; },
  leave: () => home(), goback: () => history.back(), show: () => show(S.play), unshow: async () => { if (S.visitor) { const from = S.showPlay, p = withNames(own(from)); await voice.copyAll(from.id, p.id).catch(() => {}); edit(p); keep(); } else { visit('edit', S.play.id, false, 'back'); work(); } },
  's-play': () => showing.toggle(), pickread: b => showing.choose(+b.dataset.v), 's-prev': () => showing.go(showing.t > .15 ? showing.i : Math.max(0, parent(showing.play, showing.i))), 's-step': b => { showing.go(+b.dataset.v); showing.start(); },
  's-speed': b => { showing.speed = +b.dataset.v; $$('[data-act=s-speed]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  focus: b => { const P = showing.play.players.find(p => p.id === b.dataset.id); showing.focus = P?.id || null; iPlay(showing.play.sport, P?.l || ''); showing.draw(); showing.face(); showing.list(); $('#show .sside').scrollTo({ top: 0 }); },
  's-sound': () => { showing.sound(!showing.loud); store.remember('sound', showing.loud); }, 's-share': () => share(S.showPlay, showing.focus), 's-quiz': () => page('quiz', { play: S.showPlay, me: showing.focus, guest: S.visitor }),
  send: () => share(S.play, null, S.i), openplay: openPlay, pickfile: () => $('#playfile').click(),
  copylink: b => busy(b, async () => { const { play, me } = sending, l = play.players.find(p => p.id === me)?.l; await store.copyText(sending.text ? Promise.resolve(sending.text) : bring('codes').then(m => m.toCode(play)).then(c => store.hosted ? c : linkTo(c, l))); toast('Copied.'); }),
  'dl-qr': b => busy(b, async () => store.saveFile(store.fileName(sending.play.name + ' qr', 'png'), await store.qrPng(sending.qr, sending.play.name))),
  'dl-step': b => busy(b, async () => store.saveFile(store.fileName(`${sending.play.name} ${stepName(sending.play, sending.i)}`, 'png'), await store.stepPng(sending.play, sending.i))),
  'dl-sheet': b => busy(b, async () => store.saveFile(store.fileName(sending.play.name + ' sheet', 'png'), await store.sheetPng(sending.play))),
  saveall: b => busy(b, async () => store.saveFile(`whats-the-call-${new Date().toLocaleDateString('en-CA')}.json`, await (await import('./backup.js')).everything())), offline: () => offline.show(kit), 'o-tab': b => offline.tab(b.dataset.v), 'o-add': b => busy(b, async () => { if (await offline.install()) { shut(); toast('Added. Look for it with your other apps.'); } }),
  'dl-file': b => busy(b, async () => store.saveFile(store.fileName(sending.play.name, 'play.json'), await voice.playFile(sending.play))),
  toprint: () => { const { play } = sending; shut(); page('print', { add: play.id }); }, videoopts: async () => { const m = await part('video'); if (m) m.open(sending); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b?.href) { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); } if (b && !b.disabled) ACT[b.dataset.act]?.(b); if (e.target === dlg) shut(); }); // a link opened in a new tab is left to the browser
document.addEventListener('submit', async e => {
  e.preventDefault(); const { form, kind } = e.target.dataset;
  if (form === 'lineup') {
    const p = S.play, c = S.C[S.i], L = SPORTS[p.sport].los[p.view], list = kind === 'full' ? p.players : S.group.map(pl).filter(Boolean), name = $('#lname').value.trim(); if (!name) return;
    const ok = store.saveLineup({ id: uid(), kind, sport: p.sport, name, flag: p.view === 'flag', view: p.view, ball: c.from.hold || null, players: list.map(q => ({ id: q.id, team: q.team, l: q.l, name: q.name, x: r2(c.start[q.id][0]), y: r2(c.start[q.id][1] - L) })) }); shut(); panel(); toast(ok ? `${name} saved.` : 'This browser is not letting it save.');
  }
  if (form === 'code') { const text = $('#code').value; if (/#roster=|\bhc1\./.test(text)) { shut(); page('roster', text); return; } const codes = await bring('codes'); if (!codes) return; try { const p = await codes.fromCode(text); show(p, true, false, codes.forWho(text)); shut(); } catch { toast('That link or code does not open a play. Copy the whole thing and try again.'); } }
});
document.addEventListener('change', e => {
  const t = e.target, v = t.value, k = t.dataset?.set; if (t.id === 'sendme') { sending.me = v; sending.text = ''; makeQr(); return; } if (t.id === 'playfile') { openFile(t.files[0]); return; }
  if (k && v !== 'own') change(p => {
    S.sel = null; if (k === 'view') setView(p, v); else if (k === 'read') p.steps[S.i].read = v || null; else if (k === 'def') setFormation(p, 'd', v); else if (k !== 'form') p[k] = v;
    else if (v.startsWith('my:')) applyLineup(p, v.slice(3)); else { const was = [wantsView(p.sport, p.form), sideSize(p)].join(), own = p.side === 'd' && p.def; toForm(p, v); const stays = own && SPORTS[p.sport].defence[own] && !SPORTS[p.sport].marks && was === [wantsView(p.sport, v), sideSize(p)].join(); if (p.def !== 'none' || !p.players.some(q => q.team === 'd')) setFormation(p, 'd', stays ? own : defaultDef(p.sport, v)); } // your own defence stays the one you picked where it can
    if (/^(view|form|def)$/.test(k)) { const was = p.view; everyoneOn(p); if (k === 'def' && p.view !== was) { const n = said(p, SPORTS[p.sport].views[p.view].name).toLowerCase(); toast(`Now showing ${/^(our|their)/.test(n) ? '' : 'the '}${n}, so everyone fits.`); } }
  }, true);
  if ((t.dataset?.live || t.id === 'pname') && before) commit();
});
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset?.live; if (!k && t.id !== 'pname') return;
  if (!before) begin(); const p = S.play, st = p.steps[S.i]; if (t.type === 'range') t.style.setProperty('--p', (t.value - t.min) / (t.max - t.min));
  if (t.id === 'pname') { p.name = t.value.trim() || 'New play'; title(p.name); return; }
  if (k.startsWith('name:')) pl(k.slice(5)).name = t.value; else if (k === 's.note') { st.note = t.value; return; } else if (k === 's.when') { st.when = t.value.replace(/^if /i, ''); return; }
  else if (k === 'tips') { p.tips = t.value.split('\n').map(l => l.trim().slice(0, 160)).filter(Boolean).slice(0, 6); return; }
  else if (k === 's.dur') { st.dur = +t.value; t.nextElementSibling.textContent = sec(st.dur); return; }
  else if (k[0] === 'p') pl(S.sel)[k.slice(2)] = t.value;
  else if (k === 'm.text') marks().find(m => m.id === S.sel).text = t.value;
  else if (k[0] === 'a') { const a = act(S.sel), f = S.C[S.i].flights[a.id]; let t0 = f ? f.t0 : a.t0, t1 = f ? f.t1 : a.t1; k === 'a.t0' ? (t0 = +t.value, t1 = Math.max(t1, t0 + .05)) : (t1 = +t.value, t0 = Math.min(t0, t1 - .05)); setTime(a, t0, t1); t.nextElementSibling.textContent = sec((k === 'a.t0' ? a.t0 : a.t1) * st.dur); }
  live();
});
// timing bars: drag the middle to slide, the ends to stretch
let barDrag = null;
$('#panel').addEventListener('pointerdown', e => { const b = e.target.closest('[data-bar]'); if (!b || barDrag) return; e.preventDefault(); const a = act(b.dataset.bar), f = S.C[S.i].flights[a.id], w = b.getBoundingClientRect(), t0 = f ? f.t0 : a.t0, t1 = f ? f.t1 : a.t1, x = (e.clientX - w.left) / w.width, edge = Math.min(10 / w.width, (t1 - t0) / 3); begin(); barDrag = { a, w: w.width, x: e.clientX, t0, t1, el: b.firstElementChild, part: x < t0 + edge ? 'a' : x > t1 - edge ? 'b' : 'm' }; b.classList.add('held'); b.setPointerCapture(e.pointerId); });
$('#panel').addEventListener('pointermove', e => { const d = barDrag; if (!d) return; let k = (e.clientX - d.x) / d.w; if (d.part === 'm') { k = clamp(k, -d.t0, 1 - d.t1); setTime(d.a, d.t0 + k, d.t1 + k); } else if (d.part === 'a') setTime(d.a, Math.min(d.t0 + k, d.t1 - .05), d.t1); else setTime(d.a, d.t0, Math.max(d.t1 + k, d.t0 + .05)); d.el.style.left = d.a.t0 * 100 + '%'; d.el.style.width = (d.a.t1 - d.a.t0) * 100 + '%'; live(); });
for (const n of ['pointerup', 'pointercancel']) $('#panel').addEventListener(n, () => { if (barDrag) { S.sel = barDrag.a.id; barDrag.el.parentElement.classList.remove('held'); barDrag = null; commit(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !dlg.open && /INPUT|TEXTAREA/.test(e.target.tagName)) { e.target.blur(); return; }
  if (dlg.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = e.key, go = k === ' ' && e.target.tagName !== 'BUTTON'; if (go && S.view === 'page') { if (mods[S.page]?.space?.()) e.preventDefault(); } else if (go && S.view !== 'home') { e.preventDefault(); ACT[S.view === 'show' ? 's-play' : 'playpause'](); }
  if (S.view !== 'edit') return;
  if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'z') { e.preventDefault(); ACT[e.shiftKey ? 'redo' : 'undo'](); }
  else if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'a') { e.preventDefault(); S.sel = null; S.group = S.play.players.map(q => q.id); S.tool = 'move'; refresh(true); }
  else if (k === 'Delete' || k === 'Backspace') { if (!S.group.length && !S.sel) return; e.preventDefault(); if (S.group.length) removeGroup(); else removeSel(); }
  else if (k === 'Escape') { S.sel = null; S.group = []; S.tool = 'move'; refresh(true); }
  else if (k.startsWith('Arrow')) {
    const [x, y] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k], q = SPORTS[S.play.sport].r * .4, [dx, dy] = wayOff(S.play, [x * q, y * q]); e.preventDefault();
    if (S.group.length) { const g = grabGroup(null, [0, 0]); change(() => moveGroup(g, dx, dy)); }
    else if (pl(S.sel)) { const c = S.C[S.i].start[S.sel], id = S.sel; change(() => putPlayer(id, inside([c[0] + dx, c[1] + dy]))); }
    else if (x) { const r = route(S.play, S.i, S.pick); S.i = r[clamp(r.indexOf(S.i) + x, 0, r.length - 1)]; refresh(); transport(); }
  }
});

$('#undo').innerHTML = ICON.undo; $('#redo').innerHTML = ICON.redo;
const kit = { $, $$, S, dlg, board, cap, gently, paint, fill, pic, toast, open, shut, row, busy, chips, evenly, side, them, stepTitle, playLabel, sports, levelTag, seg, choices, show, watch, share, edit, own, saved, inLibrary, page, part, binButton, mePlays, iPlay, linkTo, look, deeper, up, toForm, applyLineup, begin: p => { edit(withNames(p)); keep(); }, again: () => mods[S.page]?.again?.() };
async function boot(data) {
  if (isLink() && await openLink([])) return;
  try { if (data?.view === 'edit') { edit(clean(data.play), data.i | 0); return; } if (data?.view === 'page' && PAGES[data.page]) { await page(data.page, undefined, true); return; } } catch { /* start fresh */ }
  if (!await reopen(history.state) && !follow(location.hash.slice(1))) home();
}
const wake = async data => { try { await boot(data); } finally { front.ready()?.click(); } }; // something pressed before the site was ready
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ view: S.view, page: S.page, play: S.play, i: S.i })); if (hot?.ready) hot.ready(wake); else wake(hot?.data);
// Once the browser has a moment, the other files come one by one, so every page opens at once. The copy for the next visit is made last. Someone who saves data gets each file when they need it.
(async () => {
  if (navigator.connection?.saveData) return; if (document.readyState !== 'complete') await new Promise(ok => addEventListener('load', ok)); await new Promise(ok => window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 3000 }) : setTimeout(ok, 500));
  await library().catch(() => {}); for (const f of Object.values(FILES)) await import(f).catch(() => { /* it is asked for again when it is needed */ }); offline.start();
})();
