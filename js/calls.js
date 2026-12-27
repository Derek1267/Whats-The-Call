// The call sheet: the plays a team runs, in order. The playbook, the wristbands and game day all use it,
// so a number means the same play on a wrist, on paper and on the sideline.
import { LIBRARY, LEVELS } from './plays.js';
import { SPORTS } from './sports.js';
import { ICON } from './icons.js';
import * as store from './store.js';
import { esc } from './util.js';

export const inLib = id => LIBRARY.find(e => e.id === id);
export const find = id => inLib(id)?.play || store.allPlays().find(p => p.id === id);
const kept = () => store.recall('calls', {}), OTHER = 'More plays';
export const chosen = sport => Array.isArray(kept()[sport]);
// Until someone picks, it is their own plays, or the first plays in the library if they have none yet.
export function calls(sport) {
  const ids = kept()[sport], mine = store.allPlays().filter(p => p.sport === sport); if (!Array.isArray(ids)) return together(mine.length ? mine.reverse() : LIBRARY.filter(e => e.sport === sport && e.level === 1).map(e => e.play));
  return ids.map(id => inLib(id)?.play || mine.find(p => p.id === id)).filter(Boolean);
}
export const setCalls = (sport, plays) => store.remember('calls', { ...kept(), [sport]: plays.map(p => p.id) });
export const kindOf = p => p.side === 'd' ? 'Defence' : p.kind || inLib(p.id)?.kind || OTHER;
const together = plays => grouped(plays).flatMap(([, l]) => l.map(x => x.p));
// Grouped by situation, in the order they first come up. Numbers follow the call sheet.
export function grouped(plays) { const m = new Map(); plays.forEach((p, i) => { const k = kindOf(p); if (!m.has(k)) m.set(k, []); m.get(k).push({ p, n: i + 1 }); }); return [...m].sort((a, b) => (a[0] === OTHER) - (b[0] === OTHER)); }

/* ---------- putting the sheet together ---------- */
// Rows with a number, the name, and buttons to move a play up, down or off the sheet.
export const rows = (plays, kit) => (grouped(plays).flatMap(([, l]) => l.map(x => x.n)).every((n, i) => n === i + 1) ? '' : '<button class="btn quiet wide" data-act="c-sort" data-key="sort">Put situations together</button>') + plays.map((p, i) => `<div class="crow" data-key="${p.id}"><b class="num">${i + 1}</b><div><b>${esc(p.name)}</b><small>${esc(kindOf(p))}</small></div><button class="ib sm" data-act="c-up" data-v="${i}" aria-label="Move ${esc(p.name)} up" title="Up" ${i ? '' : 'disabled'}>${ICON.up}</button><button class="ib sm" data-act="c-down" data-v="${i}" aria-label="Move ${esc(p.name)} down" title="Down" ${i < plays.length - 1 ? '' : 'disabled'}>${ICON.down}</button>${kit.binButton('Take ' + esc(p.name) + ' off the sheet', `data-act="c-off" data-v="${i}"`)}</div>`).join('');
// The window for choosing plays. Tapping one puts it at the end of the sheet, or takes it off.
export function pick(kit, sport) {
  const { open, pic, paint, fill, $ } = kit, mine = store.allPlays().filter(p => p.sport === sport), lib = LIBRARY.filter(e => e.sport === sport), kind = e => e.side === 'd' ? 'Defence' : e.kind, kinds = [...new Set(lib.map(kind))];
  const card = p => `<button class="pickt" data-act="c-pick" data-id="${p.id}">${pic(p)}<span><b>${esc(p.name)}</b><small>${inLib(p.id) ? LEVELS[inLib(p.id).level] : `${p.steps.length} step${p.steps.length > 1 ? 's' : ''}`}</small></span><i>${ICON.check}</i></button>`, sect = (h, l) => l.length ? `<h3>${h}</h3><div class="picks">${l.map(card).join('')}</div>` : '';
  open(`Pick your ${SPORTS[sport].name.toLowerCase()} plays`, sect('My plays', mine) + kinds.map(k => sect(k, lib.filter(e => kind(e) === k).map(e => e.play))).join('') + '<div class="lookfoot"><button class="btn gold" data-act="close" id="c-done"></button><button class="btn quiet" data-act="c-none">Clear them all</button></div>', true);
  pick.sport = sport; marks();
}
function marks() { const l = calls(pick.sport), at = new Map(l.map((p, i) => [p.id, i + 1])); document.querySelectorAll('.pickt').forEach(e => { const n = at.get(e.dataset.id); e.setAttribute('aria-pressed', !!n); }); const b = document.querySelector('#c-done'); if (b) b.textContent = l.length ? `Done, ${l.length} play${l.length > 1 ? 's' : ''}` : 'Done'; }
// What the buttons above do, on whichever page they are.
export function acts({ S, again }) {
  const move = (from, to) => { const l = calls(S.sport), [p] = l.splice(from, 1); if (to != null) l.splice(to, 0, p); setCalls(S.sport, l); again(); };
  return {
    'c-sort': () => { setCalls(S.sport, together(calls(S.sport))); again(); },
    'c-up': b => move(+b.dataset.v, b.dataset.v - 1), 'c-down': b => move(+b.dataset.v, +b.dataset.v + 1), 'c-off': b => move(+b.dataset.v),
    'c-pick': b => { const l = calls(pick.sport), { id } = b.dataset, k = l.findIndex(p => p.id === id); if (k >= 0) l.splice(k, 1); else l.push(find(id)); setCalls(pick.sport, l); marks(); again(); }, 'c-none': () => { setCalls(pick.sport, []); marks(); again(); },
  };
}
