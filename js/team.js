// Your players for each sport, and who plays where. It stays in this browser: only names put on a play go along when that play is shared.
import { SPORTS, POSITIONS, ours } from './sports.js';
import { sideSize } from './engine.js';
import * as store from './store.js';
import { isHex, isId, uid } from './util.js';

const list = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i)), LINE = ['C', 'LW', 'RW', 'LD', 'RD', 'G'];
// Each sport's line-ups, and the spots in them. Rugby numbers mean something else in sevens, and hockey runs three lines.
export const UNITS = {
  basketball: { full: ['Starters', list(1, 5)] }, rugby: { full: ['15s', list(1, 15)], sevens: ['Sevens', list(1, 7)] }, football: { full: ['Offence', ['QB', 'RB', 'FB', 'X', 'Y', 'Z', 'H', 'LT', 'LG', 'C', 'RG', 'RT']] },
  hockey: { l1: ['Line 1', LINE], l2: ['Line 2', LINE], l3: ['Line 3', LINE] }, soccer: { full: ['First team', list(1, 11)] },
};
const SAME = { football: { TB: 'RB', HB: 'RB', RH: 'RB', LH: 'H', W: 'H', U: 'H' } }; // spots that go by another letter in some formations
const RECEIVERS = { X: 'wide receiver', Y: 'tight end or slot', Z: 'wide receiver', H: 'slot receiver' };
export const spotName = (sport, unit, l) => (sport === 'football' ? RECEIVERS[l] || POSITIONS.offence[l] : POSITIONS[unit === 'sevens' ? 'sevens' : sport][l]) || '';
// Which kinds of player suit each spot, in Headcount's position codes.
const FIT = {
  basketball: { 1: 'G', 2: 'G', 3: 'F', 4: 'F', 5: 'C' }, football: { QB: 'QB', RB: 'RB', X: 'WR', Z: 'WR', Y: 'WR', H: 'WR', C: 'C' }, hockey: { C: 'F', LW: 'F', RW: 'F', LD: 'D', RD: 'D', G: 'G' },
  rugby: { 1: 'PR', 2: 'HK', 3: 'PR', 4: 'LK', 5: 'LK', 6: 'FL', 7: 'FL', 8: 'N8', 9: 'SH', 10: 'FH', 11: 'WG', 12: 'CE', 13: 'CE', 14: 'WG', 15: 'FB' }, sevens: { 1: 'PR', 2: 'HK', 3: 'PR', 4: 'SH', 5: 'FH', 6: 'CE', 7: 'WG FB' },
  soccer: { 1: 'GK', 5: 'DF', 4: 'DF', 3: 'DF', 2: 'DF', 6: 'MF', 8: 'MF', 10: 'MF', 9: 'FW', 11: 'FW MF', 7: 'FW MF' },
};
export const fits = (sport, unit, l, p) => !!p.pos && (FIT[unit === 'sevens' ? 'sevens' : sport][l] || '').split(' ').includes(p.pos);

/* ---------- keeping it ---------- */
const str = (v, n) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/\s+/g, ' ').trim().slice(0, n), numOf = v => v === null || v === '' || v === undefined || !(+v >= 0) ? null : Math.min(999, Math.round(+v));
const player = p => ({ id: isId(p.id) ? p.id : uid(), first: str(p.first, 24), last: str(p.last, 24), num: numOf(p.num), pos: str(p.pos, 4).toUpperCase(), posName: str(p.posName, 24), sub: p.sub === true });
export const HOW = { first: 'First name', last: 'Last name', initial: 'First name and initial', num: 'Number and first name' };
export function team(sport) {
  const r = (store.recall('roster', {}) || {})[sport] || {}, players = (Array.isArray(r.players) ? r.players : []).slice(0, 80).map(player).filter(p => p.first || p.last), ids = new Set(players.map(p => p.id)), units = UNITS[sport];
  const spots = Object.fromEntries(Object.entries(units).map(([u, [, ls]]) => [u, Object.fromEntries(ls.map(l => [l, r.spots?.[u]?.[l]]).filter(([, id]) => ids.has(id)))]));
  return { name: str(r.name, 40), colour: isHex(r.colour) ? r.colour.toLowerCase() : '', colourOn: r.colourOn !== false, how: HOW[r.how] ? r.how : 'first', on: r.on !== false, unit: units[r.unit] ? r.unit : Object.keys(units)[0], players, spots };
}
export const saveTeam = (sport, t) => store.remember('roster', { ...(store.recall('roster', {}) || {}), [sport]: t });
export const full = p => [p.first, p.last].filter(Boolean).join(' ');
export const placed = t => new Set(Object.values(t.spots).flatMap(s => Object.values(s))).size;

/* ---------- names on the board ---------- */
// There is room for 20 letters. A longer name keeps its last part, and the parts before it become initials.
export function short(s) {
  s = s.trim(); while ([...s].length > 20) { const w = s.split(/([\s-]+)/), k = w.findIndex((x, i) => i % 2 === 0 && i < w.length - 1 && x.length > 2); if (k < 0) return [...s].slice(0, 20).join(''); w[k] = w[k][0] + '.'; s = w.join(''); } return s;
}
export function shown(p, all, how) {
  const first = p.first || p.last, initial = p.first && p.last ? `${first} ${p.last[0]}.` : first; if (how === 'last') return short(p.last || p.first); if (how === 'num') return short(`${p.num ?? ''} ${first}`); if (how === 'initial') return short(initial);
  return short(all.some(q => q !== p && q.first && q.first.toLowerCase() === p.first.toLowerCase()) ? initial : first); // two of the same name get their initial
}
const unitOf = (play, t) => play.sport === 'rugby' ? sideSize(play) === 7 ? 'sevens' : 'full' : t.unit;
// Writes the names on a play. With blanks, players who already have a name keep it. Gives back how many it wrote.
export function putNames(play, blanks) {
  const t = team(play.sport), by = new Map(t.players.map(p => [p.id, p])), spots = t.spots[unitOf(play, t)] || {}, same = play.side === 'd' ? {} : SAME[play.sport] || {}, us = play.players.filter(q => q.team === ours(play)), had = us.some(q => q.name), used = new Set(), later = []; let n = 0;
  const give = (q, p) => { used.add(p.id); if (blanks && q.name) return; q.name = shown(p, t.players, t.how); n++; };
  for (const q of us) { const p = play.sport === 'football' && play.side === 'd' ? null : by.get(spots[q.l]); if (p && !used.has(p.id)) give(q, p); else if (same[q.l]) later.push(q); } for (const q of later) { const p = by.get(spots[same[q.l]]); if (p && !used.has(p.id)) give(q, p); }
  if (n) play.names = true; if (n && t.colour && t.colourOn && !(blanks && had)) { play.off = t.colour; if (near(play.off, play.dfn)) play.dfn = near(play.off, '#ff6b7d') ? '#ffffff' : '#ff6b7d'; } return n;
}
const near = (a, b) => { const [p, q] = [a, b].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); return Math.hypot(...p.map((v, i) => v - q[i])) < 90; };

/* ---------- getting players in ---------- */
// One player on each line, with the number at either end: "9 Sam Park", "Sam Park #9" or just "Sam Park".
export function typed(text) {
  return text.split(/[\n;]+/).map(l => {
    const s = l.replace(/[\t,]+/g, ' ').trim(), a = /^#?\s*(\d{1,3})[\s.):-]+(.+)$/.exec(s), b = a ? null : /^(.+?)[\s:-]+#?\s*(\d{1,3})$/.exec(s), name = (a ? a[2] : b ? b[1] : s).replace(/^[\s.):-]+/, '').trim(); if (!/\p{L}/u.test(name)) return null;
    const [first, ...rest] = name.split(/\s+/); return player({ first, last: rest.join(' '), num: a ? a[1] : b ? b[2] : null });
  }).filter(Boolean).slice(0, 80);
}
const key = p => full(p).toLowerCase();
// Adds or updates players by name, so someone who is already here keeps their spot.
export function merge(t, incoming, only) {
  const old = new Map(t.players.map(p => [key(p), p])), seen = new Set(), next = []; for (const p of incoming) { const k = key(p), was = old.get(k); if (seen.has(k)) continue; seen.add(k); next.push(was ? { ...was, ...p, id: was.id, num: p.num ?? was.num, pos: p.pos || was.pos, posName: p.posName || was.posName } : { ...p, id: uid() }); }
  t.players = (only ? next : [...t.players.filter(p => !seen.has(key(p))), ...next]).slice(0, 80); const ids = new Set(t.players.map(p => p.id)); for (const s of Object.values(t.spots)) for (const l in s) if (!ids.has(s[l])) delete s[l]; return t;
}
// Puts people in the empty spots, by position, or by number where the number is the position. Regulars go before subs.
export function fill(sport, t) {
  const numbers = sport === 'rugby' || (sport === 'soccer' && !t.players.some(p => p.pos)), used = new Set(sport === 'rugby' ? [] : Object.values(t.spots).flatMap(s => Object.values(s))), line = [...t.players].sort((a, b) => a.sub - b.sub);
  for (const [u, [, ls]] of Object.entries(UNITS[sport])) { const s = t.spots[u], here = sport === 'rugby' ? new Set(Object.values(s)) : used; for (const l of ls) { if (s[l]) continue; if (sport === 'hockey' && l === 'G' && t.spots.l1.G) { s.G = t.spots.l1.G; continue; } const p = line.find(p => !here.has(p.id) && fits(sport, u, l, p)) || (numbers && u === 'full' && line.find(p => !here.has(p.id) && !p.pos && p.num === +l)); if (p) { s[l] = p.id; here.add(p.id); } } }
  return t;
}

/* ---------- from Headcount ---------- */
// Its code is "hc1." and a small JSON object. It can arrive in a link or pasted with other words around it.
export function decode(text) {
  const m = /hc1\.([A-Za-z0-9_-]+)/.exec(String(text || '').slice(0, 2e5)); if (!m) return null; let o; try { o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch { throw new Error('That code is cut short. Copy all of it and try again.'); }
  if (o?.kind !== 'roster') throw new Error('That code is not a roster. In Headcount, tap Send roster and copy the code there.'); if (o.v !== 1 || !Array.isArray(o.players)) throw new Error('That roster comes from a newer Headcount. Refresh this page and try again.');
  const players = o.players.slice(0, 80).filter(p => p && typeof p === 'object').map(p => ({ ...player(p), was: str(p.id, 24) })).filter(p => p.first || p.last), slots = (Array.isArray(o.lineup?.slots) ? o.lineup.slots : []).slice(0, 60).map(s => ({ short: str(s?.short, 20), id: str(s?.id, 24) })).filter(s => s.short && s.id);
  return { name: str(o.team?.name, 40), sport: str(o.team?.sport, 20).toLowerCase(), format: str(o.team?.format, 12), colour: isHex(o.team?.home) ? o.team.home.toLowerCase() : '', players, form: str(o.lineup?.name, 20), slots };
}
// Headcount's soccer spots, left to right from the back, as the numbers on this pitch.
const SOCCER = {
  '4-4-2': 'GK1 LB3 CB5 CB4 RB2 LM11 CM6 CM8 RM7 ST10 ST9', '4-3-3': 'GK1 LB3 CB5 CB4 RB2 CM10 DM6 CM8 LW11 ST9 RW7', '3-5-2': 'GK1 CB6 CB5 CB4 LWB3 CM10 DM8 CM7 RWB2 ST11 ST9', '4-2-3-1': 'GK1 LB3 CB5 CB4 RB2 DM6 DM8 LW11 AM10 RW7 ST9', '5-3-2': 'GK1 LWB3 CB5 CB6 CB4 RWB2 CM10 CM8 CM7 ST11 ST9',
  '2-3-1': 'GK1 D5 D4 M11 M8 M7 ST9', '3-2-1': 'GK1 D3 D4 D2 M10 M8 ST9', '2-2-2': 'GK1 D5 D4 M10 M8 ST11 ST9', '1-2-1': 'GK1 D4 M11 M7 ST9', '2-1-1': 'GK1 D5 D4 M8 ST9',
};
function spotsOf(d) { // [unit, spot, their id] for everyone in the line-up that came along
  const out = [], put = (u, l, s) => { if (l && !out.some(o => o[0] === u && o[1] === l)) out.push([u, l, s.id]); }, { sport, slots } = d;
  if (sport === 'rugby') for (const s of slots) { if (d.format === '7s') put('sevens', { 1: '1', 2: '2', 3: '3', 9: '4', 10: '5', 12: '6', 11: '7' }[s.short], s); else put('full', UNITS.rugby.full[1].includes(s.short) && s.short, s); }
  if (sport === 'basketball') for (const s of slots) put('full', (d.format === '3v3' ? { G: '1', F: '2', C: '3' } : { PG: '1', SG: '2', SF: '3', PF: '4', C: '5' })[s.short], s);
  if (sport === 'football') { const w = slots.filter(s => s.short === 'WR'), to = [[], ['X'], ['X', 'Z'], ['X', 'Y', 'Z'], ['X', 'H', 'Y', 'Z']][Math.min(4, w.length)]; for (const s of slots) put('full', s.short === 'WR' ? to[w.indexOf(s)] : ['QB', 'C', 'RB'].includes(s.short) && s.short, s); }
  if (sport === 'hockey') for (const s of slots) { const m = /^(Line|Pair) ([123]) (LW|C|RW|LD|RD)$/.exec(s.short); if (m) put('l' + m[2], m[3], s); else if (s.short === 'Goalie') for (const u of ['l1', 'l2', 'l3']) put(u, 'G', s); }
  if (sport === 'soccer') { const left = (SOCCER[d.form] || SOCCER[{ '7v7': '2-3-1', '5v5': '1-2-1' }[d.format] || '4-3-3']).split(' ').map(x => /^(\D+)(\d+)$/.exec(x).slice(1)); for (const s of slots) { const k = left.findIndex(([c]) => c === s.short); if (k >= 0) put('full', left.splice(k, 1)[0][1], s); } }
  return out;
}
export function bring(d) {
  const t = team(d.sport), of = new Map(d.players.map(p => [p.was, key(p)])); merge(t, d.players.map(({ was, ...p }) => p), true); if (d.name) t.name = d.name; if (d.colour) t.colour = d.colour;
  const by = new Map(t.players.map(p => [key(p), p.id])), put = spotsOf(d); for (const u of new Set(put.map(x => x[0]))) t.spots[u] = {}; for (const [u, l, id] of put) { const now = by.get(of.get(id)); if (now) t.spots[u][l] = now; } if (d.sport === 'rugby' && put.length) t.unit = put[0][0];
  return fill(d.sport, t);
}
export const canPlay = sport => !!SPORTS[sport];
