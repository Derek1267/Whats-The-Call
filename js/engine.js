// Turns a play (players + steps of drawn lines) into positions over time.
// A line's end is where that player starts the next step, so drawing the play is animating it.
import { POSITIONS, SPORTS, defaultDef, isBall, ours, place, seen, theirs } from './sports.js';
import { react } from './defence.js';
import { clamp, dist, lerp, uid, r2, isHex } from './util.js';

/* ---------- lines ---------- */
function smooth(p) {
  if (p.length < 3) return p;
  const out = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    for (let k = 1; k <= 12; k++) { const t = k / 12, u = t * t, v = u * t; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v))); }
  }
  return out;
}
export function track(start, act) {
  const poly = act.curve ? smooth([start, ...act.pts]) : [start, ...act.pts], cum = [0];
  for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + dist(poly[i], poly[i - 1]));
  return { poly, cum, len: cum[cum.length - 1] };
}
export function along(tr, d) {
  if (d <= 0) return tr.poly[0]; if (d >= tr.len) return tr.poly[tr.poly.length - 1];
  let i = 1; while (tr.cum[i] < d) i++;
  return lerp(tr.poly[i - 1], tr.poly[i], (d - tr.cum[i - 1]) / (tr.cum[i] - tr.cum[i - 1] || 1));
}
// Drops points that don't change the shape of a freehand line.
export function simplify(p, tol) {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], L = dist(a, b); let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = L ? Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L : dist(a, p[i]); if (d > m) { m = d; k = i; } }
  return m > tol ? [...simplify(p.slice(0, k + 1), tol).slice(0, -1), ...simplify(p.slice(k), tol)] : [a, b];
}
const ease = p => p <= 0 ? 0 : p >= 1 ? 1 : p * .55 + (p * p * (3 - 2 * p)) * .45;

/* ---------- steps and reads ----------
   Steps form a tree. step.prev is the step before it; a step with two or more steps after it is a read,
   where step.read is the defender to watch and each option's step.when says what they did.
   The list is kept in order: a step, then everything after its first option, then the next option. */
export const kids = (play, i) => play.steps.reduce((l, s, k) => s.prev === play.steps[i].id ? [...l, k] : l, []);
export const parent = (play, i) => play.steps.findIndex(s => s.id === play.steps[i].prev);
export function route(play, i, pick = {}) {
  const out = [i]; for (let k = parent(play, i); k >= 0; k = parent(play, k)) out.unshift(k);
  for (let k = kids(play, i); k.length;) { const n = k.find(x => play.steps[x].id === pick[play.steps[out[out.length - 1]].id]) ?? k[0]; out.push(n); k = kids(play, n); }
  return out;
}
export const optionLetter = (play, i) => { const p = parent(play, i), k = p < 0 ? [] : kids(play, p); return k.length > 1 ? 'ABCD'[k.indexOf(i)] : ''; };
export function stepName(play, i) { let n = 0, s = ''; for (let k = i; k >= 0; k = parent(play, k)) { n++; s = optionLetter(play, k) + s; } return `Step ${n}${s}`; }
export const isRead = (play, i) => kids(play, i).length > 1;
export const watched = (play, i) => { const p = parent(play, i); return p >= 0 && isRead(play, p) ? play.steps[p].read : null; };
// "defender 5 goes to the right elbow", written from what is drawn unless the coach typed their own.
export function autoWhen(play, C, i) {
  const id = watched(play, i), P = id && play.players.find(p => p.id === id); if (!P) return 'option ' + optionLetter(play, i);
  const a = C[i].acts[id], f = C[i].start[id], e = C[i].end[id], [u, v] = [f, e].map(q => seen(play, q)), dx = v[0] - u[0], dy = v[1] - u[1];
  if (P.team === 'o') { const g = Object.values(C[i].flights).find(k => play.steps[i].acts.some(b => b.id === k.id && b.pid === id)); if (g?.to) return `${who(play, id)} passes to ${who(play, g.to)}`; if (!a) return `${who(play, id)} stays put`; } // the one to watch has the ball, or runs
  return `${who(play, id)} ${a ? named(play) ? 'goes' + place(play, f, e, f, P.team) : [dy > 1 ? 'comes up' : dy < -1 ? 'drops off' : '', Math.abs(dx) > 1.5 ? `slides ${dx < 0 ? 'left' : 'right'}` : ''].filter(Boolean).join(' and ') || 'holds their spot' : play.follow && match(play, P) ? 'stays on their player' : 'stays put'}`;
}
export const whenText = (play, C, i) => optionLetter(play, i) ? 'If ' + (play.steps[i].when || autoWhen(play, C, i)) : '';
export function order(play) {
  const L = play.steps, out = [], ids = new Set(L.map(s => s.id)); L.forEach((s, i) => { if (!i) s.prev = null; else if (!s.prev || !ids.has(s.prev) || s.prev === s.id) s.prev = L[i - 1].id; });
  const add = s => { if (out.includes(s)) return; out.push(s); L.forEach(k => { if (k.prev === s.id) add(k); }); }; add(L[0]); play.steps = out;
  out.forEach((s, i) => { if (!isRead(play, i)) s.read = null; if (!optionLetter(play, i)) s.when = ''; });
}
// Who a defender marks: the same number, or in hockey and soccer whoever plays across from them.
const match = (play, d) => { const l = SPORTS[play.sport].marks?.[d.l] || d.l; return play.players.find(p => p.team === 'o' && p.l === l); };
const named = play => SPORTS[play.sport].spots && !SPORTS[play.sport].views[play.view].area; // this view has names for its spots, such as the slot

/* ---------- the whole play over time ---------- */
// still leaves out how the defence moves by itself, for small pictures that only show the start.
export function compute(play, still) {
  const S = SPORTS[play.sport], out = [];
  let pos = Object.fromEntries(play.players.map(p => [p.id, [p.x, p.y]]));
  let ball = play.ball && pos[play.ball] ? { hold: play.ball } : { rest: play.ballAt || null };
  for (const step of play.steps) {
    const back = step.prev && out[play.steps.findIndex(s => s.id === step.prev)];
    if (back) { pos = back.end; ball = back.to.dead ? { rest: back.to.rest } : back.to; }
    const start = pos, tracks = {}, acts = {}, auto = new Set(), alive = play.react && play.players.find(p => p.id === ball?.hold)?.team !== 'd'; let run = null;
    for (const a of step.acts) if (!isBall(play.sport, a.type) && start[a.pid]) { tracks[a.pid] = track(start[a.pid], a); acts[a.pid] = a; }
    if (alive) for (const p of play.players) if (p.team === 'd' && !acts[p.id]) auto.add(p.id);
    const own = (id, t) => { const a = acts[id]; return a ? along(tracks[id], ease((t - a.t0) / (a.t1 - a.t0 || .01)) * tracks[id].len) : start[id]; };
    // man to man defenders shadow their player, a beat behind and between them and the hoop, net or goal
    const shadow = {}; if (play.follow && S.hoop && !alive) for (const d of play.players) if (d.team === 'd' && !acts[d.id]) { const m = match(play, d); if (m && acts[m.id]) shadow[d.id] = m.id; }
    const guard = p => { const L = dist(p, S.hoop) || 1; return lerp(p, S.hoop, Math.min(S.gap, L * .45) / L); };
    const at = (id, t) => { if (auto.has(id)) { if (!run) return start[id]; const q = clamp(t, 0, 1) * run.n, k = Math.min(run.n - 1, Math.floor(q)); return lerp(run.path[id][k], run.path[id][k + 1], q - k); } const m = shadow[id]; if (!m) return own(id, t); const lag = Math.min(.18, .25 / step.dur), k = clamp(t * 1.6, 0, 1); return lerp(start[id], guard(own(m, Math.max(0, t - lag) + (t >= 1 ? lag * .5 : t > .8 ? lag * .5 * (t - .8) / .2 : 0))), k); };
    // hand offs with no set time happen where the two players are closest
    const when = a => {
      if (a.t0 != null) return [a.t0, a.t1];
      let b = 0, m = 1e9; for (let i = 0; i <= 40; i++) { const d = dist(at(a.pid, i / 40), at(a.to, i / 40)); if (d < m - .05) { m = d; b = i / 40; } }
      return [clamp(b - .04, 0, .92), clamp(b + .04, .08, 1)];
    };
    const segs = [], flights = {}, bad = [], from = ball;
    let cur = ball, t = 0, up = null; // up: where a loose ball was picked up from
    const list = step.acts.filter(a => isBall(play.sport, a.type)).map(a => ({ a, w: when(a) })).sort((x, y) => x.w[0] - y.w[0]);
    for (const it of [...list, null]) {
      let t0 = it ? Math.max(it.w[0], t) : 1;
      if (cur.rest && !cur.dead) {
        grab: for (let i = Math.ceil(t * 60); i <= t0 * 60; i++) for (const p of play.players) if (!auto.has(p.id) && dist(at(p.id, i / 60), cur.rest) < S.near) {
          segs.push({ t0: t, t1: i / 60, rest: cur.rest }); up = cur.rest; cur = { hold: p.id }; t = i / 60; break grab;
        }
      }
      if (!it) { if (cur.hold || cur.rest) segs.push({ t0: t, t1: 1.01, ...(cur.hold ? { hold: cur.hold, up } : { rest: cur.rest }) }); break; }
      const a = it.a; if (cur.hold !== a.pid || (a.to && !start[a.to])) { bad.push(a.id); continue; }
      const t1 = clamp(Math.max(it.w[1], t0 + .03), 0, 1), A = at(a.pid, t0), goal = S.acts[a.type].goal;
      const B = a.to ? at(a.to, t1) : goal || a.pts[0];
      if (t0 > t) segs.push({ t0: t, t1: t0, hold: a.pid, up }); up = null;
      const f = { t0, t1, A, B, high: !!S.acts[a.type].high, close: !!S.acts[a.type].close, goal: !!goal, to: a.to, id: a.id }; segs.push(f); flights[a.id] = f;
      cur = a.to ? { hold: a.to } : { rest: B, dead: !!goal }; t = t1;
    }
    if (alive && !still) run = react(play, { start, at, acts, segs, auto }, step.dur, back?.run);
    pos = Object.fromEntries(play.players.map(p => [p.id, at(p.id, 1)]));
    out.push({ run, start, end: pos, tracks, acts, at, segs, flights, bad, from, to: cur, last: t, dur: step.dur });
    ball = cur.dead ? { rest: cur.rest } : cur;
  }
  return out;
}
export function ballAt(c, t) {
  const s = c.segs.find(s => t < s.t1) || c.segs[c.segs.length - 1]; if (!s) return null;
  if (s.hold) return { at: c.at(s.hold, t), hold: s.hold, h: 0, up: s.up, t0: s.t0 };
  if (s.rest) return { at: s.rest, h: 0 };
  const p = clamp((t - s.t0) / (s.t1 - s.t0), 0, 1); return { at: lerp(s.A, s.B, p), h: 4 * p * (1 - p) * (s.high ? 1 : .25), fly: s };
}
// Ball lines only make sense from whoever holds the ball. Remove the ones an edit has broken.
export function prune(play) {
  let n = 0;
  for (let guard = 0; guard < 60; guard++) {
    const bad = compute(play, true).flatMap(c => c.bad); if (!bad.length) break;
    for (const s of play.steps) { const k = s.acts.length; s.acts = s.acts.filter(a => a.id !== bad[0]); n += k - s.acts.length; }
  }
  return n;
}

/* ---------- words ---------- */
// Two defenders can share a label, such as the corners, so they become "the left CB" and "the right CB".
export const who = (play, id) => {
  const p = play.players.find(p => p.id === id); if (!p) return ''; if (p.name) return `${p.l} ${p.name}`; const mine = p.team === ours(play); if (mine && p.team === 'o') return p.l;
  const at = q => seen(play, [q.x, q.y])[0], k = play.players.filter(q => q.team === p.team && q.l === p.l).sort((a, b) => at(a) - at(b)), n = k.indexOf(p);
  return k.length === 2 ? `the ${n ? 'right' : 'left'} ${p.l}` : k.length === 3 ? `the ${['left', 'middle', 'right'][n]} ${p.l}` : mine ? p.l : p.team === 'o' ? `their ${p.l}` : `defender ${p.l}`;
};
// What a player's label stands for, in words. A label the site does not know has none.
export function position(play, p) {
  const S = SPORTS[play.sport], own = (p.team === 'd' && play.def !== 'same' ? S.defence[play.def] : S.offence[play.form])?.pos; // a few set-ups use a number for another position
  if (play.sport !== 'football') return own?.[p.l] || POSITIONS[play.sport === 'rugby' && sideSize(play) === 7 ? 'sevens' : play.sport][p.l] || '';
  if (p.team === 'd') return p.l === 'S' && SPORTS.football.los[play.view] - p.y > 9 ? 'safety' : POSITIONS.defence[p.l] || (+p.l ? 'defender' : '');
  if (!/^[XYZHU]$/.test(p.l)) return POSITIONS.offence[p.l] || '';
  const mates = play.players.filter(q => q.team === 'o' && q !== p), gap = q => Math.abs(q.x - p.x), mid = SPORTS.football.W / 2, out = q => (q.x - mid) * Math.sign(p.x - mid);
  if (tight(play.players, p)) return 'tight end';
  if (mates.some(q => gap(q) < 4 && (/^[LR]T$/.test(q.l) || tight(play.players, q)))) return p.l === 'H' ? 'H-back' : 'wingback';
  return mates.some(q => out(q) > out(p) + .5) ? 'slot receiver' : 'wide receiver';
}
// On the line of scrimmage, right next to the tackle.
const tight = (all, p) => /^[XYZHU]$/.test(p.l) && all.some(q => q.team === 'o' && /^[LR]T$/.test(q.l) && Math.abs(q.y - p.y) < 1 && Math.abs(q.x - p.x) < 7);
export function describe(play, C, i, a) {
  const T = SPORTS[play.sport].acts[a.type], c = C[i];
  if (T.ball) return T.verb + (a.to ? ` to ${who(play, a.to)}` : T.goal ? '' : place(play, c.flights[a.id]?.A || [0, 0], a.pts[0], [0, 0]).replace(' to ', ' towards '));
  const p = [c.start[a.pid], ...a.pts], w = place(play, p[0], p[p.length - 1], p[p.length - 2], play.players.find(p => p.id === a.pid)?.team);
  return T.verb + (T.at != null ? w.replace(' to ', T.at ? ' at ' : ' ') : T.style === 'tee' ? '' : w);
}
// The same for somebody who moves by themselves: "Slide to the left elbow".
export function drifts(play, C, i, id) {
  const c = C[i], l = c.run?.path[id], P = play.players.find(p => p.id === id); if (!l || !P || dist(l[0], l[l.length - 1]) < SPORTS[play.sport].r * 1.6) return '';
  const T = Object.values(SPORTS[play.sport].acts).find(t => t.d), w = place(play, l[0], l[l.length - 1], l[Math.max(0, l.length - 12)], P.team); return T.verb + (T.at != null ? w.replace(' to ', ' ') : w);
}
export function jobs(play, C, id) {
  const T = SPORTS[play.sport];
  return play.steps.map((s, i) => {
    const c = C[i], items = [];
    for (const a of s.acts) {
      if (a.pid === id) items.push([isBall(play.sport, a.type) ? c.flights[a.id]?.t0 ?? 1 : a.t0, describe(play, C, i, a)]);
      else if (a.to === id) items.push([c.flights[a.id]?.t1 ?? 1, `${play.players.find(p => p.id === a.pid)?.team !== play.players.find(p => p.id === id)?.team ? Math.hypot(c.flights[a.id]?.B[0] - c.flights[a.id]?.A[0], c.flights[a.id]?.B[1] - c.flights[a.id]?.A[1]) < T.r * 3.4 ? 'Take the ball' : 'Intercept the pass' : a.type === 'snap' ? 'Take the snap' : a.type === 'hand' ? 'Take the hand off' : T.acts[a.type].get || T.get || 'Catch it'} from ${who(play, a.pid)}`]);
    }
    for (const g of c.segs) if (g.hold === id && g.up && T.pick) items.push([g.t0, T.pick]); // a kick, a dump or a pass into space
    if (play.side === 'd' && !items.length) { const w = drifts(play, C, i, id); if (w) items.push([0, w]); }
    return items.sort((a, b) => a[0] - b[0]).map(x => x[1]);
  });
}
export const sentence = j => j.map((x, i) => i ? x[0].toLowerCase() + x.slice(1) : x).join(', then ') + '.';
export const caption = (play, C, i) => [stepName(play, i), [whenText(play, C, i), play.steps[i].note].filter(Boolean).join(': ')].filter(Boolean).join('. ').replace('..', '.');

/* ---------- checks ---------- */
const MOST = { football: 11, rugby: 15, basketball: 5, hockey: 6, soccer: 11 };
// How many players a side has in this play. Flag, 7 on 7 and sevens have fewer.
export const sideSize = p => SPORTS[p.sport].offence[p.form]?.g || ({ flag: 5, nine: 9, small: 7 }[p.view]) || ( p.form === 'own' && p.sport === 'rugby' && p.players.filter(q => q.team === 'o').length === 7 ? 7 : MOST[p.sport]);
export function checks(play, C) {
  const S = SPORTS[play.sport], out = [], L = S.los[play.view];
  play.steps.forEach((s, i) => {
    const c = C[i], fwd = [];
    for (const a of s.acts) {
      const tr = c.tracks[a.pid];
      if (tr && c.acts[a.pid] === a) {
        const v = tr.len / (s.dur * (a.t1 - a.t0 || .01));
        if (v > S.max) out.push({ i, id: a.id, text: `${cap(who(play, a.pid))} would need to ${S.go || 'run'} ${Math.round(v)} ${S.unit}/s. Give the step more time or shorten the line.` });
      }
      const f = c.flights[a.id], way = play.players.find(p => p.id === a.pid)?.team === 'd' ? -1 : 1; // after a turnover the other side attacks the other way
      if (f && S.backwards && a.type === 'pass' && (f.B[1] - f.A[1]) * way < -.35) out.push({ i, id: a.id, text: `Forward pass: ${who(play, a.pid)} to ${who(play, a.to)}. The catch needs to be level or behind.` });
      if (f && way > 0 && S.backwards && a.type === 'kick') for (const m of play.players) if (m.team === 'o' && m.id !== a.pid && c.acts[m.id] && c.at(m.id, f.t0)[1] < f.A[1] - .8 && c.end[m.id][1] < c.at(m.id, f.t0)[1] - 1) out.push({ i, id: c.acts[m.id].id, text: `${cap(who(play, m.id))} is in front of the kicker. Chasers start level with the ball or behind it.` });
      if (f && way > 0 && play.sport === 'football' && a.type === 'pass' && f.B[1] < f.A[1]) { if (f.A[1] < L - .5) out.push({ i, id: a.id, text: `${cap(who(play, a.pid))} throws forward from past the line of scrimmage.` }); fwd.push(a); }
    }
    if (fwd.length > 1) out.push({ i, id: fwd[1].id, text: 'Two forward passes on one play.' });
    if (play.sport === 'hockey' && play.side !== 'd') out.push(...overBlue(play, c).map(m => ({ i, id: c.acts[m.id]?.id, text: `Offside: ${who(play, m.id)} is over the blue line before the puck. Hold up, or send the puck in sooner.` })));
    if (play.sport === 'soccer' && play.side !== 'd') for (const f of Object.values(c.flights)) { const m = behind(play, c, f); if (m) out.push({ i, id: f.id, text: `Offside: ${who(play, m.id)} is behind their last line when the ball is played. Start the run a little later.` }); }
  });
  const most = MOST[play.sport];
  for (const [t, n] of play.side === 'd' ? [['d', 'Your team has'], ['o', 'The other team has']] : [['o', 'Your team has'], ['d', 'The defence has']]) { const k = play.players.filter(p => p.team === t).length; if (k > most) out.push({ i: 0, text: `${n} ${k} players. The most you can have is ${most}${play.sport === 'hockey' ? ', with the goalie' : ''}.` }); }
  if (play.sport === 'football') { const o = play.players.filter(p => p.team === 'o'), n = o.filter(p => p.y < L + 1.7).length; if (o.length === 11 && n < 7) out.push({ i: 0, text: `Only ${n} on the line of scrimmage. You need 7.` }); }
  return out;
}
// Hockey: anyone of ours past the blue line at the moment the puck crosses it, except whoever carries it in.
function overBlue(play, c) {
  let was = 0; for (let t = 0; t <= 60; t++) {
    const b = ballAt(c, t / 60), y = b?.at[1]; if (b == null) return []; if (t && was > 75 && y <= 75 && !(b.hold && play.players.find(p => p.id === b.hold)?.team === 'd')) return play.players.filter(p => p.team === 'o' && p.id !== b.hold && c.at(p.id, t / 60)[1] < 72.4);
    was = y;
  } return [];
}
// Soccer: whoever the ball is played to, if they are in the other half, ahead of the ball and past the second last opponent as it leaves.
function behind(play, c, f) {
  const S = SPORTS.soccer, long = { nine: 70 }[play.view] || 105, from = play.players.find(p => c.segs.some(s => s === f) && p.id === play.steps.flatMap(s => s.acts).find(a => a.id === f.id)?.pid);
  if (['small'].includes(play.view) || from?.team !== 'o' || S.acts[play.steps.flatMap(s => s.acts).find(a => a.id === f.id).type].goal || f.A[1] < 1 || f.A[0] < 0 || f.A[0] > S.W) return null; // no offside on a small pitch, a corner or a throw-in
  const line = play.players.filter(p => p.team === 'd').map(p => c.at(p.id, f.t0)[1]).sort((a, b) => a - b)[1], next = c.segs[c.segs.indexOf(f) + 1], after = c.segs.slice(c.segs.indexOf(f) + 1).find(s => s.hold), id = f.to || (next && after?.up ? after.hold : null), m = play.players.find(p => p.id === id);
  if (line == null || !m || m.team !== 'o') return null; const y = c.at(m.id, f.t0)[1]; return y < long / 2 && y < f.A[1] - .3 && y < line - .35 ? m : null;
}
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- making and cleaning plays ---------- */
export const newStep = (sport, acts = [], note = '', dur) => ({ id: uid(), prev: null, when: '', read: null, note, dur: dur || SPORTS[sport].dur, acts, marks: [] });
export function setFormation(play, team, key) {
  const S = SPORTS[play.sport], L = S.los[play.view], o = play.players.filter(p => p.team === 'o'), f = (team === 'o' ? S.offence : S.defence)[key]; if (!f) return;
  const seen = {}, made = f.at(L, o, play.form, play).map(p => { let id = team + p.l; if (seen[id]) id += '_' + ++seen[id]; else seen[id] = 1; const old = play.players.find(q => q.id === id); return { id, team, l: p.l, name: old?.name || '', job: old?.job || '', x: r2(p.x), y: r2(p.y) }; });
  if (S.views[play.view].area) { const fit = narrow(S.views[play.view], made); for (const p of made) p.x = fit(p.x); }
  if (play.sport === 'football') for (const p of made) p.y = Math.max(p.y, 1.6); // two yards out there is no room for a deep safety
  if (S.hoop && team === 'd' && (key !== 'man' || S.marks)) apart(play, made, o); // a zone can land right on top of an attacker
  if (play.sport === 'football' && team === 'd' && !/^flag/.test(key) && strongLeft(o)) for (const p of made) p.x = r2(53.34 - p.x); // the nickel, Sam and the strong safety go to the busier side
  if (play.sport === 'rugby' && team === 'd') for (const p of made) { const rest = [...o, ...made].filter(q => q !== p); if (rest.some(q => dist([p.x, p.y], [q.x, q.y]) < S.r * 1.15)) apart(play, [p], rest); } // some pairs of set-ups put two people on one spot
  play.players = team === 'o' ? [...made, ...play.players.filter(p => p.team === 'd')] : [...o, ...made];
  play[team === 'o' ? 'form' : 'def'] = key; if (team === 'd') play.follow = key === 'man';
  if (team === 'o' || f.ball) { play.ball = f.ball ? team + f.ball : null; play.ballAt = f.ball ? null : [S.W / 2, L || 7]; } // on a forecheck the other team starts with the puck
  tidy(play);
}
// Is the offence heavier on the left? The tight end decides, then the receivers.
function strongLeft(o) {
  const mid = SPORTS.football.W / 2, side = l => l.reduce((n, p) => n + Math.sign(p.x - mid), 0), ends = side(o.filter(p => tight(o, p))); return ends ? ends < 0 : side(o.filter(p => Math.abs(p.x - mid) > 7)) < -1;
}
// A view that is much longer than it is wide, such as a full pitch. Those are easier to see lying on their side.
export const tall = (sport, v) => { const [, , w, h] = SPORTS[sport].views[v].box; return h > w * 1.3; };
export function newPlay(sport, form, def = defaultDef(sport, form), name = 'New play', side = 'o') {
  const view = SPORTS[sport].offence[form]?.view || 'half', play = { v: 1, id: uid(), at: Date.now(), name, sport, side, view, rot: tall(sport, view) ? 1 : 0, surface: 'purple', off: '#ffffff', dfn: '#ff6b7d', names: true, follow: false, react: true, kind: SPORTS[sport].offence[form]?.kind || '', tips: [], form, def, players: [], ball: null, ballAt: null, steps: [newStep(sport)], marks: [] };
  setFormation(play, 'o', form); setFormation(play, 'd', def); return play;
}
// Everything sits on a fine grid: 5 or 10 cm, a tenth of a yard or a fifth of a foot. Links use the same grid, so whoever opens one sees exactly the same play, moving defence and all.
export const FINE = { basketball: .05, rugby: .1, football: .1, hockey: .2, soccer: .1 };
function onGrid(play) {
  const q = FINE[play.sport], g = v => r2(Math.round(v / q) * q), at = p => { p.x = g(p.x); p.y = g(p.y); }, pt = p => { p[0] = g(p[0]); p[1] = g(p[1]); };
  play.players.forEach(at); play.marks.forEach(at); if (play.ballAt) pt(play.ballAt);
  for (const s of play.steps) { s.dur = Math.round(s.dur * 20) / 20; s.marks.forEach(at); for (const a of s.acts) { a.pts?.forEach(pt); if (a.t0 != null) { a.t0 = r2(a.t0); a.t1 = r2(a.t1); } } }
}
// Lines belonging to players who are gone go too.
export function tidy(play) {
  onGrid(play);
  const ids = new Set(play.players.map(p => p.id)); for (const s of play.steps) s.acts = s.acts.filter(a => ids.has(a.pid) && (!a.to || ids.has(a.to)));
  for (const s of play.steps) if (s.read && !ids.has(s.read)) s.read = null;
  if (play.ball && !ids.has(play.ball)) { play.ball = null; play.ballAt = [SPORTS[play.sport].W / 2, SPORTS[play.sport].los[play.view] || 7]; }
}
export function shift(play, dy) {
  if (!dy) return; const m = p => { p[1] = r2(p[1] + dy); };
  play.players.forEach(p => { p.y = r2(p.y + dy); }); if (play.ballAt) m(play.ballAt);
  for (const s of play.steps) { s.acts.forEach(a => a.pts?.forEach(m)); s.marks.forEach(k => { k.y += dy; }); } play.marks.forEach(k => { k.y += dy; });
}
// Some players keep their own side when a play is turned around: the left wing and the left tackle are still on the left. So do props and locks in a scrum.
// The two trade spots, lines and jobs, and keep their own number and name. Gives back the pairs that traded.
export function keepSides(play, list = play.players) {
  const ids = {}, traded = [], to = id => ids[id] || id;
  for (const t of ['o', 'd']) {
    const get = l => list.find(p => p.team === t && p.l === l), next = (a, b) => get(a) && get(b) && Math.abs(get(a).y - get(b).y) < .5 && Math.abs(get(a).x - get(b).x) < 3;
    const pairs = [...(SPORTS[play.sport].pairs || [])]; if (play.sport === 'rugby' && next('1', '2') && next('2', '3')) pairs.push(['1', '3'], ...(next('4', '5') ? [['4', '5']] : []));
    for (const [l, r] of pairs) {
      const a = get(l), b = get(r); if (!a && !b || !(a && b) && list !== play.players) continue; traded.push([l, r]);
      if (a && b) { ids[a.id] = b.id; ids[b.id] = a.id; [a.x, b.x, a.y, b.y, a.job, b.job] = [b.x, a.x, b.y, a.y, b.job, a.job]; } else (a || b).l = a ? r : l; // only one of them is in this play
    }
  }
  for (const s of play.steps) { for (const a of s.acts) { a.pid = to(a.pid); if (a.to) a.to = to(a.to); } if (s.read) s.read = to(s.read); } if (play.ball) play.ball = to(play.ball);
  return traded;
}
// Swaps left and right in a sentence, and the numbers that traded sides. "Right into them" and "nobody left" are not sides, and "3 on 2" and "5 m" are not players.
export function turned(text, traded = []) {
  const other = {}; for (const [a, b] of traded) { other[a] = b; other[b] = a; }
  return String(text || '').replace(/\b(?:left|right|[LR][TGHWD]|\d{1,2})\b/gi, (w, at, all) => {
    const low = w.toLowerCase(), before = all.slice(0, at), after = all.slice(at + w.length), prev = (before.match(/([\w']+)\s+$/) || [])[1]?.toLowerCase() || '', next = (after.match(/^\s+([\w']+)/) || [])[1]?.toLowerCase() || '', the = /^(the|your|my|our|their|his|her|its|to|on|from|far|near|hard)$/.test(prev);
    if (low !== 'left' && low !== 'right') return !other[w] || /^(\s*(%|m|metres?|yards?|yds?|s|secs?|seconds?|minutes?|man|men|phases?|points?|times)\b|\s+(on|v)\s+\d|[.:]\d)/i.test(after) || /(\d\s+(on|v)\s+|\d[.:])$/i.test(before) ? w : other[w];
    if (/^-(foot|hander)/.test(after) || (low === 'left' ? /^(alone|over|out|open|free|unmarked|by|with|for|before|until)$/.test(next) || /^(is|are|was|were|be|been|no|one|nobody|anyone|anybody|someone|somebody|time|seconds?|minutes?|metres?|yards?|players?|defenders?|men|man|space|gap|hole|room|ones?)$/.test(prev)
      : the ? /^(time|moment|spot|place|way|call|one|man|person|player|pass|play|read|answer|option|angle|depth|speed|distance|height|idea|choice|order|line)$/.test(next) : /^(all|is|are|was|not|be|that's)$/.test(prev) || /\b(get|gets|time|do|make)\s+it\s+$/i.test(before) || /^(into|at|away|now|before|after|behind|past|through|over|up|on|off|back|there|here|in|by|beside|next|as|when|until|where|under|inside|outside|onto|against)$/.test(next) || /^\s+to\s+((the|an?|your|my|our|their|his|her|its)\b|\d|[A-Z]{1,2}\b)/.test(after))) return w;
    const x = low === 'left' ? 'right' : 'left'; return w === w.toUpperCase() ? x.toUpperCase() : w[0] === w[0].toUpperCase() ? cap(x) : x;
  });
}
// Set-ups and views are named from the attack's end. For a team that defends they read the other way: left is right, and the attacking zone is their own end.
const HOME = { 'Attacking zone': 'Our own end', 'Attacking half': 'Our own half', 'Our own end': 'Their end', 'Our own half': 'Their half', 'In front of their net': 'In front of our net', 'In front of their goal': 'In front of our goal', 'Inside the 22': 'Inside our 22', 'Around the box': 'Around our box' };
export const said = (play, name) => play.side !== 'd' || !name ? name : turned(HOME[name] || name.replace(/^Own end/, 'Their end'));
// The line a player follows when nobody picked a kind: a plain run for the side with the ball, a slide for the side without it.
export const plain = (sport, team) => { const A = SPORTS[sport].acts; return Object.keys(A).find(k => !A[k].ball && !!A[k].d === (team === 'd')); };
// The whole play to the other side: players, lines, notes, words, and the formation's name.
export function turnAround(play) {
  const W = SPORTS[play.sport].W, f = q => { q[0] = r2(W - q[0]); }, m = q => { q.x = r2(W - q.x); }, forms = SPORTS[play.sport].offence;
  play.players.forEach(m); play.marks.forEach(m); if (play.ballAt) f(play.ballAt); for (const s of play.steps) { s.acts.forEach(a => a.pts?.forEach(f)); s.marks.forEach(m); }
  const traded = keepSides(play), say = t => turned(t, traded); play.name = say(play.name); for (const p of play.players) p.job = say(p.job); for (const s of play.steps) { s.note = say(s.note); s.when = say(s.when); } for (const k of [...play.marks, ...play.steps.flatMap(s => s.marks)]) k.text = say(k.text);
  const name = turned(forms[play.form]?.name); play.form = Object.keys(forms).find(k => forms[k].name === name) || play.form;
}
// Moves anyone in the list who is on top of somebody else to the nearest free spot. In basketball a defender ends up no further from the basket,
// and in the other sports nobody steps over the line.
export function apart(play, list, others) {
  const S = SPORTS[play.sport], { hoop, r } = S, gap = r * (hoop ? 2 : 1.9), far = (x, y) => Math.hypot(x - hoop[0], y - hoop[1]), done = [...others], [, top, , high] = S.views[play.view].box, low = top + high - r, [lo, , w] = S.views[play.view].area ? S.views[play.view].box : [-1, 0, S.W + 2], jump = r > 2 ? .6 : .15;
  for (const p of list) {
    const { x, y } = p, d = p.team === 'd', free = (X, Y) => done.every(q => Math.hypot(q.x - X, q.y - Y) >= gap); let best = 99;
    const look = give => {
      const fine = (X, Y) => hoop ? !d || far(X, Y) <= Math.max(far(x, y), give) + .1 : d ? Y <= y + .05 : Y >= y - .05;
      for (let k = jump; k < Math.max(4, r * 6.5); k += jump) for (let a = 0; a < 24; a++) {
        const X = x + k * Math.cos(a * Math.PI / 12), Y = y + k * Math.sin(a * Math.PI / 12), cost = k + (hoop && d ? far(X, Y) * .3 : 0); if (cost < best - 1e-6 && X > lo + 2 && X < lo + w - 2 && Y >= .6 && Y <= low && fine(X, Y) && free(X, Y)) { best = cost; p.x = r2(X); p.y = r2(Y); }
      }
    };
    if (!free(x, y)) { look(0); if (best === 99 && S.fixed) look(r * 4); } // right at the goal there may be no room behind, so then a step forward is fine too
    done.push(p);
  }
  return list;
}
// On a rink or a pitch a set-up can stand on a part that is not on show. Then a bigger part comes up, and nobody is left off the board or behind someone else.
export function everyoneOn(play) {
  const S = SPORTS[play.sport], { r } = S, all = play.players; if (!S.fixed || !all.length) return;
  const pad = r * 1.6, over = v => { const [x, y, w, h] = S.views[v].box; return Math.max(...all.map(p => Math.max(x + pad - p.x, p.x + pad - x - w, y + pad - p.y, p.y + pad - y - h))); };
  if (!S.views[play.view].area && over(play.view) > r) { play.view = Object.keys(S.views).find(v => v === 'rush' && over(v) <= r) || 'full'; play.rot = tall(play.sport, play.view) ? 1 : 0; }
  const [x, y, w, h] = S.views[play.view].box; for (const p of all) { p.x = r2(clamp(p.x, x + pad, x + w - pad)); p.y = r2(clamp(p.y, y + pad, y + h - pad)); }
  const close = all.filter((p, i) => all.slice(0, i).some(q => Math.hypot(p.x - q.x, p.y - q.y) < r * 1.3)); if (close.length) apart(play, close, all.filter(p => !close.includes(p)));
}
// A flag field or a small pitch is narrower. If anyone would stand outside it, the wide players all come in by the same share, so nobody lands on top of a teammate.
function narrow(v, all) {
  const [x, , w] = v.box, mid = x + w / 2, edge = w / 2 - v.edge, near = edge * .66, far = Math.max(0, ...all.map(p => Math.abs(p.x - mid))); if (far <= edge) return n => n;
  return n => { const d = Math.abs(n - mid); return r2(mid + Math.sign(n - mid) * Math.min(edge, d < near ? d : near + (d - near) * (edge - near) / (far - near))); };
}
// Changing the view keeps everyone the same distance from the line. A rink, a pitch or a court stays where it is, so there the players
// only move if the new view would leave them out: together, and by as little as it takes.
export function setView(play, v) {
  const S = SPORTS[play.sport], old = play.view, to = S.views[v]; if (v === old) return;
  if (S.fixed) {
    const [, y, , h] = to.box, pad = S.r * 1.6, lo = y + pad, hi = y + h - pad, ys = play.players.map(p => p.y); if (play.ballAt) ys.push(play.ballAt[1]); play.view = v;
    if (ys.some(q => q < y + S.r * .5 || q > y + h - S.r * .5)) {
      const a = Math.min(...ys), b = Math.max(...ys); shift(play, r2(b - a > hi - lo ? (lo + hi - a - b) / 2 : a < lo ? lo - a : hi - b));
      for (const p of play.players) p.y = r2(clamp(p.y, lo, hi)); if (play.ballAt) play.ballAt[1] = clamp(play.ballAt[1], lo, hi); apart(play, play.players.slice(1), play.players.slice(0, 1));
    }
  } else { shift(play, S.los[v] - S.los[old]); play.view = v; for (const p of play.players) p.y = Math.max(p.y, 1.6); for (const s of play.steps) for (const a of s.acts) a.pts?.forEach(q => { q[1] = Math.max(q[1], 1); }); }
  if (!to.area) return;
  const [x, y, w, h] = to.box, near = narrow(to, play.players), fit = n => r2(clamp(near(n), x + to.edge, x + w - to.edge)), all = [...play.marks, ...play.players]; if (play.ballAt) play.ballAt[0] = fit(play.ballAt[0]);
  for (const s of play.steps) { all.push(...s.marks); for (const a of s.acts) a.pts?.forEach(q => { q[0] = fit(q[0]); }); } for (const m of all) { m.x = fit(m.x); m.y = Math.min(m.y, y + h - 1.4); }
}
// Checks a play that comes from a link, a file or storage before anything uses it.
export function clean(d) {
  const S = SPORTS[d?.sport]; if (!S) throw new Error('Not a play');
  const num = (v, a, b, z) => Number.isFinite(+v) && v !== null ? clamp(+v, a, b) : z, str = (v, n) => String(v ?? '').slice(0, n), ok = s => /^[a-z0-9_]{1,24}$/i.test(s);
  const pt = p => [num(p?.[0], -10, S.W + 10, 5), num(p?.[1], -10, S.H + 10, 5)];
  const mark = m => ({ id: ok(m.id) ? m.id : uid(), type: ['zone', 'text', 'cone'].includes(m.type) ? m.type : 'cone', x: num(m.x, -10, S.W + 10, 5), y: num(m.y, -10, S.H + 10, 5), w: num(m.w, .5, S.W, 4), h: num(m.h, .5, S.H, 3), text: str(m.text, 80), col: isHex(m.col) ? m.col : '#f5b400' });
  const play = {
    v: 1, id: ok(d.id) ? d.id : uid(), at: num(d.at, 0, 1e14, 0), name: str(d.name, 60) || 'New play', sport: d.sport, side: d.side === 'd' ? 'd' : 'o', view: S.views[d.view] ? d.view : 'half', rot: d.rot ? 1 : 0,
    surface: ['purple', 'real', 'white'].includes(d.surface) ? d.surface : 'purple', off: isHex(d.off) ? d.off : '#ffffff', dfn: isHex(d.dfn) ? d.dfn : '#ff6b7d', names: d.names !== false, follow: d.follow === true, react: d.react !== false, kind: str(d.kind, 40), tips: (Array.isArray(d.tips) ? d.tips : []).slice(0, 6).map(t => str(t, 160)).filter(Boolean),
    form: S.offence[d.form] ? d.form : 'own', def: S.defence[d.def] ? d.def : 'own',
    players: (d.players || []).slice(0, 40).filter(p => ok(p.id)).map(p => ({ id: p.id, team: p.team === 'd' ? 'd' : 'o', l: str(p.l, 3), name: str(p.name, 20), job: str(p.job, 200), x: num(p.x, -10, S.W + 10, 5), y: num(p.y, -10, S.H + 10, 5) })),
    ball: d.ball && ok(d.ball) ? d.ball : null, ballAt: d.ballAt ? pt(d.ballAt) : null, marks: (d.marks || []).slice(0, 40).map(mark),
    steps: (d.steps || []).slice(0, 40).map(s => ({
      id: ok(s.id) ? s.id : uid(), prev: s.prev && ok(s.prev) ? s.prev : null, when: str(s.when, 80), read: s.read && ok(s.read) ? s.read : null, note: str(s.note, 400), dur: num(s.dur, .5, 10, S.dur), marks: (s.marks || []).slice(0, 40).map(mark),
      acts: (s.acts || []).slice(0, 60).filter(a => S.acts[a.type] && ok(a.pid) && (!a.to || ok(a.to))).map(a => {
        const B = S.acts[a.type], o = { id: ok(a.id) ? a.id : uid(), type: a.type, pid: a.pid }, auto = B.close && a.t0 == null;
        if (B.ball) { if (a.to) o.to = a.to; else if (!B.goal) o.pts = [pt(a.pts?.[0])]; } else { o.pts = (a.pts?.length ? a.pts : [[5, 5]]).slice(0, 60).map(pt); o.curve = !!a.curve; }
        o.t0 = auto ? null : num(a.t0, 0, .97, 0); o.t1 = auto ? null : num(a.t1, o.t0 + .03, 1, 1); return o;
      }),
    })),
  };
  if (!play.steps.length) play.steps = [newStep(play.sport)];
  play.players = play.players.filter((p, i, a) => a.findIndex(q => q.id === p.id) === i);
  play.steps = play.steps.filter((s, i, a) => a.findIndex(q => q.id === s.id) === i); order(play); tidy(play); prune(play); return play;
}
