// The plays page: start a new play, open one of your own, or pick one from the library.
import { SPORTS, defaultDef } from './sports.js';
import { LEVELS, LIBRARY } from './plays.js';
import { everyoneOn, newPlay, setFormation } from './engine.js';
import { Board, calm, fade } from './board.js';
import * as store from './store.js';
import { esc } from './util.js';

export default kit => {
  const { $, S, sports, seg, levelTag, choices, paint, fill, pic, gently } = kit; let el, board, every = false;

  /* ---------- a new play ---------- */
  // What was picked for each sport. The set-up of the side with the ball decides the other one, until someone picks that too.
  const kept = {}, now = () => kept[S.sport] ??= { side: 'o', form: Object.keys(SPORTS[S.sport].offence)[0], def: '' };
  const other = () => { const n = now(); return n.def || defaultDef(S.sport, n.form); };
  function made() {
    const { side, form } = now(), own = form.startsWith('my:'), p = newPlay(S.sport, own ? 'empty' : form, own ? 'none' : other(), 'New play', side); if (own) kit.applyLineup(p, form.slice(3)); else kit.toForm(p, form);
    if (!own) setFormation(p, 'd', other()); everyoneOn(p); return p;
  }
  function set() {
    const { side, form } = now(), s = SPORTS[S.sport], d = side === 'd', own = form.startsWith('my:'), pick = (id, name, list) => `<label class="field"><span>${name}</span><select id="${id}">${list}</select></label>`;
    const att = pick('startform', d ? 'Their formation' : 'Your formation', choices(S.sport, s.offence, form, true, { side })), def = pick('startdef', d ? 'Your defence' : 'Their defence', own ? '<option value="">As it was saved</option>' : choices(S.sport, s.defence, other(), false, { side }));
    return `<div class="freshset"><h2>New play</h2><div class="field"><span>Your team is on</span>${seg('n-side', [['o', 'Attack'], ['d', 'Defence']], side)}</div>${d ? def + att : att + def}<button class="btn gold tall" data-act="new">Start drawing</button></div>`;
  }
  // The board beside it shows the set-up, and the players walk to their new spots.
  function preview(soft) { board ??= new Board($('#fresh')); board.load(made()); board.t = 0; board.draw(soft); }

  /* ---------- tiles ---------- */
  const tiles = new Map(); // each one is made once and then moved around
  function tile(key, make) { if (!tiles.has(key)) { const t = document.createElement('template'); t.innerHTML = make(); tiles.set(key, t.content.firstElementChild); } return tiles.get(key); }
  const libTile = e => tile(e.id, () => `<button class="tile lib" data-act="look" data-id="${e.id}">${pic(() => e.play)}<b>${esc(e.name)}</b><small>${e.side === 'd' ? `<em>Defence</em>, ${e.kind.charAt(0).toLowerCase() + e.kind.slice(1)}` : e.kind}${e.read ? ', with a read' : ''}</small>${levelTag(e)}</button>`);
  const myTile = p => tile(`${p.id} ${p.at}`, () => `<button class="tile" data-act="open" data-id="${esc(p.id)}">${pic(p)}<b>${esc(p.name)}</b><small>${SPORTS[p.sport].name}, ${p.steps.length} step${p.steps.length > 1 ? 's' : ''}</small></button>`);
  // Puts tiles in a list. One that only moves a little slides to its new place, and the rest fade in.
  function arrange(box, els) {
    const spot = e => [e.offsetLeft, e.offsetTop], was = new Map([...box.children].map(e => [e, spot(e)])); if (els.length === was.size && els.every((e, i) => e === box.children[i])) return;
    box.replaceChildren(...els); fill(box); if (calm.matches || !was.size) return;
    const at = els.map(spot); els.forEach((e, i) => { const a = was.get(e), b = at[i]; if (!a || Math.abs(a[1] - b[1]) > e.offsetHeight * 1.3) fade(e, 220); else if (a[0] !== b[0] || a[1] !== b[1]) e.animate([{ transform: `translate(${a[0] - b[0]}px, ${a[1] - b[1]}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.3, .75, .25, 1)' }); });
  }

  /* ---------- my plays ---------- */
  function mine() {
    const all = store.allPlays(), keys = new Set(all.map(p => `${p.id} ${p.at}`)), few = 8; for (const k of tiles.keys()) if (k.includes(' ') && !keys.has(k)) tiles.delete(k);
    $('#mineband').hidden = !all.length; arrange($('#mine'), (every ? all : all.slice(0, few)).map(myTile)); const b = $('[data-act=n-every]'); b.hidden = all.length <= few; b.textContent = every ? 'Show fewer' : `Show all ${all.length}`;
  }

  /* ---------- the library ---------- */
  const lib = { q: '', side: '', level: 0, kind: '' }, here = () => LIBRARY.filter(e => e.sport === S.sport), kinds = () => [...new Set(here().filter(e => !lib.side || e.side === lib.side).map(e => e.kind))];
  function list() {
    const { q, side, level, kind } = lib, words = q.toLowerCase().split(/\s+/).filter(Boolean), all = here();
    const l = all.filter(e => (!side || e.side === side) && (!level || e.level === level) && (!kind || e.kind === kind) && words.every(w => `${e.name} ${e.kind} ${e.why} ${LEVELS[e.level]} ${e.side === 'd' ? 'defence' : 'attack'}`.toLowerCase().includes(w)));
    // empty tiles hold the space of the plays that do not match, so the page never jumps while someone searches
    arrange($('#ready'), [...l.map(libTile), ...all.slice(l.length).map((e, i) => tile('hole' + i, () => '<div class="tile lib hole" aria-hidden="true"><span class="pic"></span></div>'))]); $('#none').hidden = l.length > 0;
    $('#libcount').textContent = l.length === all.length ? `${all.length} plays` : `${l.length} of ${all.length} plays`;
  }

  /* ---------- the page ---------- */
  function draw(soft) {
    if (!kinds().includes(lib.kind)) lib.kind = ''; const opt = (v, n, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${n}</option>`;
    paint(el, `<div class="wrap pg"><div class="ph with"><div><h1>Plays</h1><p>Draw your own, or start from one of ours.</p></div><div class="pha"><button class="btn quiet" data-act="tolib">Play library</button><button class="btn quiet" data-act="openplay">Open a play</button></div></div>
      ${sports('', S.sport)}
      <section class="card fresh" aria-label="New play">${set()}<div id="fresh" data-keep aria-hidden="true"></div></section>
      <section class="band" id="mineband" hidden><div class="sech"><h2>My plays</h2><button class="btn quiet sm" data-act="n-every"></button></div><div class="tiles" id="mine" data-keep></div></section>
      <section class="band" id="libband"><div class="sech"><h2>Play library</h2><span class="muted" id="libcount" role="status" data-keep></span></div><p class="muted">Popular plays for amateur and junior teams, explained in plain words.</p>
        <div class="libbar">${seg('n-lib', [['', 'All'], ['o', 'Attack'], ['d', 'Defence']], lib.side)}<input type="search" id="libq" placeholder="Search plays" aria-label="Search plays" autocomplete="off" enterkeyhint="search" value="${esc(lib.q)}">
          <select id="liblevel" aria-label="Level">${['Every level', ...LEVELS.slice(1)].map((l, i) => opt(i, l, i === lib.level)).join('')}</select><select id="libkind" aria-label="Situation">${opt('', 'Every situation', !lib.kind) + kinds().map(k => opt(k, esc(k), k === lib.kind)).join('')}</select></div>
        <div class="shelf"><div class="tiles" id="ready" data-keep></div><div id="none" hidden data-keep><p>No plays match that.</p><button class="btn quiet" data-act="n-clear">Show every play</button></div></div></section></div>`, 'plays');
    preview(soft); mine(); list();
  }
  const to = id => $(id).scrollIntoView({ behavior: gently() });
  document.addEventListener('change', e => {
    const { id, value: v } = e.target; if (id === 'liblevel') { lib.level = +v; list(); } else if (id === 'libkind') { lib.kind = v; list(); }
    else if (id === 'startform') { now().form = v; now().def = SPORTS[S.sport].defence[now().def] && now().side === 'd' ? now().def : ''; draw(true); } else if (id === 'startdef') { now().def = v; draw(true); }
  });
  document.addEventListener('input', e => { if (e.target.id === 'libq') { lib.q = e.target.value; list(); } });

  return {
    // part: where on the page to go, from an address such as #library, #mine, #defence or #rugby
    open(box, part) { el = box; board?.quit(); board = null; if (part === 'defence') lib.side = 'd'; draw(); if (part === 'mine' && !$('#mineband').hidden) $('#mineband').scrollIntoView(); else if (part && part !== 'mine') $('#libband').scrollIntoView(); },
    leave() { board?.quit(); board = null; }, sport() { draw(false); }, again: () => draw(),
    act: {
      'n-side': b => { now().side = b.dataset.v; now().def = ''; draw(false); }, new: () => kit.begin(made()), 'n-every': () => { every = !every; mine(); }, 'n-lib': b => { lib.side = b.dataset.v; draw(); }, tolib: () => to('#libband'),
      'n-clear': () => { Object.assign(lib, { q: '', side: '', level: 0, kind: '' }); draw(); },
    },
  };
};
