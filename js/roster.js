// The roster page: bring your players in, say who plays where, and their names go on the plays you draw.
import { SPORTS } from './sports.js';
import { newPlay } from './engine.js';
import { Board } from './board.js';
import * as store from './store.js';
import { HOW, UNITS, bring, canPlay, decode, fill, fits, full, merge, placed, putNames, saveTeam, spotName, team, typed } from './team.js';
import { esc } from './util.js';

const SHOW = { basketball: 'four', rugby: 'tap', sevens: 'sevens', football: 'spread', hockey: 'five', soccer: 'f433' }; // a set-up with room for the names

export default kit => {
  const { $, S, cap, sports, paint, open, shut, toast, dlg } = kit; let el, t = null, board = null, pending = null, at = null;
  const save = () => { if (!saveTeam(S.sport, t)) toast('This browser is not letting the roster save.'); draw(); }, many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  const byNumber = l => [...l].sort((a, b) => (a.num ?? 1e4) - (b.num ?? 1e4) || full(a).localeCompare(full(b))), called = p => `${p.num ?? ''} ${full(p)}`.trim(), mine = () => store.allPlays().filter(p => p.sport === S.sport);

  /* ---------- the page ---------- */
  function spot(l) {
    const all = byNumber(t.players), on = t.spots[t.unit][l], good = all.filter(p => fits(S.sport, t.unit, l, p)), rest = all.filter(p => !good.includes(p)), o = p => `<option value="${p.id}" ${p.id === on ? 'selected' : ''}>${esc(called(p))}</option>`;
    return `<label class="spot" data-key="${l}"><span class="bdg o" style="--c:#ffffff">${l}</span><span>${cap(spotName(S.sport, t.unit, l))}</span><select data-spot="${l}"><option value="">Nobody</option>${good.length && rest.length ? `<optgroup label="Plays there">${good.map(o).join('')}</optgroup><optgroup label="Everyone else">${rest.map(o).join('')}</optgroup>` : all.map(o).join('')}</select></label>`;
  }
  function draw() {
    const units = Object.entries(UNITS[S.sport]), has = t.players.length > 0, plays = mine().length;
    paint(el, `<div class="wrap pg"><div class="ph"><h1>Roster</h1><p>Your own players, on every play you draw.</p></div>${sports('', S.sport)}
      <div class="book"><div class="bookset"><section class="card"><h2>${has ? 'Add players' : 'Bring in your players'}</h2><label class="field"><span>One on each line, with their number</span><textarea id="r-text" rows="4" placeholder="9 Sam Park&#10;10 Jo Diaz" autocomplete="off" spellcheck="false"></textarea></label><button class="btn gold tall" data-act="r-add">Add them</button>
          <p class="muted small">Is your team in Headcount? Open its roster and tap Send roster. The link opens here, or paste the code in the box above.</p></section>
        ${has ? `<section class="card"><h2>On your plays</h2><label class="field"><span>Under each number</span><select id="r-how">${Object.entries(HOW).map(([k, n]) => `<option value="${k}" ${k === t.how ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <div><label class="tog"><span>Put names on new plays</span><input type="checkbox" data-act="r-tog" data-v="on" ${t.on ? 'checked' : ''}></label>${t.colour ? `<label class="tog"><span><i class="dot" style="--c:${t.colour}"></i>Use our team colour</span><input type="checkbox" data-act="r-tog" data-v="colourOn" ${t.colourOn ? 'checked' : ''}></label>` : ''}</div>
          <button class="btn quiet" data-act="r-all" ${plays && placed(t) ? '' : 'disabled'}>${plays ? `Put them on my ${plays === 1 ? 'saved play' : `${plays} saved plays`}` : 'No saved plays yet'}</button><p class="muted small">The roster stays in this browser. Names on a play go along when you share it.</p></section>` : ''}</div>
      <div class="line"><section class="card"><div class="sech"><h2>${esc(t.name) || 'Who plays where'}</h2><button class="btn quiet sm" data-act="r-fill" ${t.players.some(p => p.pos) || (has && S.sport === 'rugby') ? '' : 'hidden'}>Fill empty spots</button></div>
          ${units.length > 1 ? `<div class="seg" role="group">${units.map(([k, [n]]) => `<button data-act="r-unit" data-v="${k}" aria-pressed="${k === t.unit}">${n}</button>`).join('')}</div>` : ''}
          <div class="rboard" id="r-board" data-keep></div>${has ? `<div class="spots">${UNITS[S.sport][t.unit][1].map(spot).join('')}</div>` : '<p class="muted">Add your players first. Then pick who plays where, and their names show up here.</p>'}</section>
        ${has ? `<section class="card"><div class="sech"><h2>${many(t.players.length, 'player')}</h2><button class="btn quiet sm" data-act="r-clear">Clear the roster</button></div><div class="mrows">${byNumber(t.players).map(p => `<div class="mrow" data-key="${p.id}"><b class="num">${p.num ?? ''}</b><button data-act="r-edit" data-id="${p.id}" title="Change this player"><b>${esc(full(p))}</b><small>${[p.posName, p.sub && 'sub'].filter(Boolean).map(x => esc(x)).join(', ') || 'Tap to change'}</small></button>${kit.binButton('Remove ' + esc(full(p)), `data-act="r-off" data-id="${p.id}"`)}</div>`).join('')}</div></section>` : ''}</div></div></div>`, 'roster');
    peek();
  }
  // The board shows the names just as they will look on a play.
  function peek() {
    const f = SHOW[t.unit] || SHOW[S.sport], p = newPlay(S.sport, f, 'none'); kit.toForm(p, f); p.def = 'none'; p.players = p.players.filter(q => q.team === 'o'); if (SPORTS[S.sport].views.own) { p.view = 'own'; p.rot = 0; } if (S.sport === 'soccer') { const ys = p.players.map(q => q.y), a = Math.min(...ys), b = Math.max(...ys); for (const q of p.players) q.y = 57 + (q.y - a) / (b - a) * 45; } /* the whole team at our own end, so it can be read */ p.name = 'Your line-up'; saveTeam(S.sport, t); putNames(p); const same = board?.el.isConnected; if (!same) { board?.quit(); board = new Board($('#r-board')); } board.load(p); board.draw(same);
  }

  /* ---------- players coming in ---------- */
  function take(text) {
    let d; try { d = decode(text); } catch (e) { toast(e.message); return false; }
    if (!d) { if (/hc1\.|#roster=/.test(text)) { toast('That code is cut short. Copy all of it and try again.'); return false; } const l = typed(text); if (!l.length) { toast('Type a name or paste a code first.'); return false; } const was = t.players.length; fill(S.sport, merge(t, l)); save(); const n = t.players.length - was; toast(n ? `${many(n, 'player')} added.` : 'Those players were here already. Their numbers are up to date.'); return true; }
    if (!canPlay(d.sport)) { toast(d.sport ? `There is no ${d.sport} on this site yet.` : 'That roster does not say which sport it is for.'); return false; } if (!d.players.length) { toast('That roster has no players in it.'); return false; }
    pending = d; const now = team(d.sport).players.length, l = byNumber(d.players);
    open(esc(d.name) || 'Your roster', `<p>${many(l.length, 'player')} for ${SPORTS[d.sport].name.toLowerCase()}${d.slots.length ? ', with a line-up' : ''}.${now ? ` ${now === 1 ? 'The player' : `The ${now} players`} here now will be swapped for these.` : ''}</p><p class="names">${l.map(p => esc(called(p))).join(', ')}</p><div class="two"><button class="btn quiet" data-act="close">Not now</button><button class="btn gold" data-act="r-use">Use this roster</button></div>`); return true;
  }
  function use() {
    const d = pending; if (!d) return; pending = null; shut(); t = bring(d); S.sport = d.sport; store.remember('sport', S.sport); save(); scrollTo(0, 0); const n = placed(t); toast(`${many(t.players.length, 'player')} in, ${n} with a spot.`);
  }
  // Two people never share a spot: whoever was there takes the spot the new one came from.
  function seat(l, id) { const s = t.spots[t.unit], from = Object.keys(s).find(k => s[k] === id), was = s[l]; if (id) s[l] = id; else delete s[l]; if (from && from !== l) { if (was) s[from] = was; else delete s[from]; } if (S.sport === 'hockey' && l === 'G') for (const u of Object.values(t.spots)) if (!u.G || u.G === was) { if (id) u.G = id; else delete u.G; } save(); }
  addEventListener('change', e => { const { id, value, dataset } = e.target; if (S.page !== 'roster') return; if (dataset?.spot) seat(dataset.spot, value || null); if (id === 'r-how') { t.how = value; save(); } });
  dlg.addEventListener('submit', e => { if (e.target.id !== 'r-form') return; e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)), p = t.players.find(p => p.id === at), first = v.first.trim(), last = v.last.trim(); if (!p || !(first || last)) { toast('Give them a name first.'); return; } Object.assign(p, { first: first || last, last: first ? last : '', num: /^\d+$/.test(v.num.trim()) ? +v.num : null }); shut(); save(); });

  const load = () => { t = team(S.sport); draw(); };
  return {
    // arg: the code from a Headcount link, or text pasted under Open a play
    open(box, arg) { el = box; board?.quit(); board = null; load(); if (typeof arg === 'string') take(arg); }, leave() { board?.quit(); board = null; }, sport: load, again: draw,
    act: {
      'r-add': () => { const e = $('#r-text'); if (take(e.value)) e.value = ''; else e.focus(); }, 'r-use': use, 'r-unit': b => { t.unit = b.dataset.v; save(); }, 'r-tog': b => { t[b.dataset.v] = b.checked; save(); }, 'r-fill': () => { const n = placed(t); fill(S.sport, t); save(); const more = placed(t) - n; toast(more ? `${more} more ${more === 1 ? 'player has' : 'players have'} a spot.` : 'Nobody left fits an empty spot. Pick them yourself.'); },
      'r-off': b => { const p = t.players.find(p => p.id === b.dataset.id); t.players = t.players.filter(q => q !== p); for (const s of Object.values(t.spots)) for (const l in s) if (s[l] === p.id) delete s[l]; save(); toast(`${full(p)} is off the roster.`); },
      'r-edit': b => { const p = t.players.find(p => p.id === b.dataset.id); at = p.id; open('Change this player', `<form id="r-form" class="pled"><label class="field"><span>First name</span><input type="text" name="first" maxlength="24" value="${esc(p.first)}" autocomplete="off"></label><label class="field"><span>Last name</span><input type="text" name="last" maxlength="24" value="${esc(p.last)}" autocomplete="off"></label><label class="field"><span>Number</span><input type="text" name="num" inputmode="numeric" maxlength="3" value="${p.num ?? ''}" autocomplete="off"></label><button class="btn gold tall span">Save</button></form>`); },
      'r-clear': () => open('Clear the roster?', `<p>All ${many(t.players.length, 'player')} for ${SPORTS[S.sport].name.toLowerCase()} go. Names already on your plays stay.</p><div class="two"><button class="btn quiet" data-act="close">Keep them</button><button class="btn danger" data-act="r-empty">Clear it</button></div>`), 'r-empty': () => { saveTeam(S.sport, {}); shut(); load(); scrollTo(0, 0); },
      'r-all': () => { const n = mine().length; open(n === 1 ? 'Put them on your play?' : `Put them on ${n} plays?`, `<p>Every spot with a player gets that player's name${t.colour && t.colourOn ? ', and your team gets its colour' : ''}. Other names stay as they are.</p><div class="two"><button class="btn quiet" data-act="close">Not now</button><button class="btn gold" data-act="r-go">Put them on</button></div>`); },
      'r-go': () => { let n = 0; for (const p of mine()) if (putNames(p)) { store.savePlay(p); n++; } if (S.play?.sport === S.sport) putNames(S.play); shut(); toast(n ? `Names are on ${many(n, 'play')} now.` : 'None of your plays use those spots.'); },
    },
  };
};
