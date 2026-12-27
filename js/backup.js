// One file with everything in it: plays and their voice notes, line-ups, rosters, call sheets and practices.
// Opening it only adds. When the same play or practice is already here, the newer one stays.
import { clean } from './engine.js';
import { SPORTS } from './sports.js';
import { team } from './team.js';
import * as store from './store.js';
import * as voice from './voice.js';
import { isId } from './util.js';

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, list = v => Array.isArray(v) ? v.slice(0, 500) : [];
export async function everything() {
  const plays = store.allPlays(), voices = {}; for (const p of plays) { const v = await voice.packed(p); if (Object.keys(v).length) voices[p.id] = v; }
  const keep = Object.fromEntries(['roster', 'calls', 'me', 'best'].map(k => [k, store.recall(k, {})]));
  return new Blob([JSON.stringify({ site: "What's the call?", everything: 1, plays, voice: voices, lineups: store.lineups(), plans: store.recall('plans', []), ...keep })], { type: 'application/json' });
}
export async function bringBack(d) {
  const have = new Map(store.allPlays().map(p => [p.id, p])), voices = obj(d.voice), n = { play: 0, 'line-up': 0, roster: 0, practice: 0 }, full = () => { throw new Error('This browser has no room left for all of it.'); };
  const plays = list(d.plays).flatMap(p => { try { return [clean(p)]; } catch { return []; } }).filter(p => !(have.get(p.id)?.at >= p.at)); n.play = plays.length; if (plays.length && !store.addPlays(plays)) full();
  for (const p of plays) { await voice.dropAll(p.id); await voice.keepAll(p.id, voice.unpacked(voices[p.id], p)); }
  n['line-up'] = store.addLineups(list(d.lineups));
  const plans = list(store.recall('plans', [])), at = new Map(plans.map(p => [p?.id, +p?.at || 0])), more = list(d.plans).filter(p => p && isId(p.id) && SPORTS[p.sport] && Array.isArray(p.blocks) && !(at.get(p.id) >= (+p.at || 0)));
  if (more.length) { const ids = new Set(more.map(p => p.id)); if (!store.remember('plans', [...more, ...plans.filter(p => !ids.has(p?.id))])) full(); n.practice = more.length; }
  const rosters = obj(d.roster), mine = { ...obj(store.recall('roster', {})) }; for (const s of Object.keys(SPORTS)) if (list(rosters[s]?.players).length && !team(s).players.length) { mine[s] = rosters[s]; n.roster++; } if (n.roster && !store.remember('roster', mine)) full();
  const right = { calls: Array.isArray, me: v => typeof v === 'string' && v.length < 25, best: v => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) };
  for (const k in right) store.remember(k, { ...Object.fromEntries(Object.entries(obj(d[k])).filter(([, v]) => right[k](v))), ...obj(store.recall(k, {})) }); // what is already picked here stays
  const words = Object.entries(n).filter(([, c]) => c).map(([w, c]) => `${c} ${w}${c > 1 ? 's' : ''}`); return words.length ? `${words.join(', ').replace(/, ([^,]*)$/, ' and $1')} added.` : 'Everything in that file is already here.';
}
