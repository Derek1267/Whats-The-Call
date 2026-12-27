// Moves every defender who has no line of their own, the way they would in a game: they come up together, slide with the ball, close it down, help each other and chase back.
// It goes through one step at a time in about 30 small moves a second, and works from what the attack and the ball do. Nothing is left to chance, so a play always looks the same.
// compute() in js/engine.js asks for this. A line that somebody draws for a defender always wins over it, and a defender who moves by themselves never takes the ball.
import { SPORTS } from './sports.js';
import { clamp, hypot } from './util.js';

const HZ = 30, { min, max, abs, sign } = Math;
const gap = (a, b) => hypot(a.x - b.x, a.y - b.y);
const best = (list, cost) => { let out = null, low = 1e9; for (const p of list) { const c = cost(p); if (c < low) { low = c; out = p; } } return out; };
const middle = l => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
// From one point towards another: a share of the way, or a set distance that never goes past it.
const part = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
const step = (a, b, d) => part(a, b, min(d, gap(a, b) * .5) / (gap(a, b) || 1));
// Sends a defender somewhere, at most this fast.
const go = (p, to, fast) => { p.to = to; p.fast = fast; };

// How fast each sport's defenders speed up, and how close two people can get.
const PACE = { basketball: 11, rugby: 7.5, football: 9, hockey: 26, soccer: 8 };

export function react(play, c, dur, before) {
  const S = SPORTS[play.sport], n = max(6, Math.round(dur * HZ)), dt = dur / n, mem = before ? JSON.parse(JSON.stringify(before.mem)) : {}, r = S.r, near = r * 1.9;
  const all = play.players.map(p => { const [x, y] = c.start[p.id], [vx, vy] = before?.v[p.id] || [0, 0]; return { id: p.id, l: p.l, team: p.team, auto: c.auto.has(p.id), moves: !c.auto.has(p.id) && !!c.acts[p.id], act: c.acts[p.id], x, y, vx, vy, was: { x, y }, home: { x: p.x, y: p.y } }; });
  all.forEach((p, k) => { p.n = k; });
  const by = Object.fromEntries(all.map(p => [p.id, p])), men = all.filter(p => p.auto), path = Object.fromEntries(men.map(p => [p.id, [[p.x, p.y]]]));
  const w = { play, S, r, dt, dur, mem, by, men, o: all.filter(p => p.team === 'o'), d: all.filter(p => p.team === 'd'), L: S.los[play.view], ball: null, t: 0, first: !before };
  const [bx, byy, bw, bh] = S.views[play.view].box, area = S.views[play.view].area, pad = r * 1.15, x0 = max(area ? bx + 1.5 : 0, bx) + r * .5, x1 = min(area ? bx + bw - 1.5 : S.W, bx + bw) - r * .5, y0 = max(0, byy) + r * .4, y1 = byy + bh - pad;
  const think = BRAIN[play.sport];
  for (let k = 1; k <= n; k++) {
    const t = w.t = k / n;
    for (const p of all) if (p.moves) { const [x, y] = c.at(p.id, t); p.vx = (x - p.x) / dt; p.vy = (y - p.y) / dt; p.x = x; p.y = y; }
    w.ball = ballNow(w, c, t); if (w.ball && (k % 2 || k === n)) { w.dt = k === n && n % 2 ? dt : dt * 2; for (const p of men) { p.to = null; p.fast = 0; } think(w); } // where to go is decided fifteen times a second
    for (const p of men) {
      const to = p.to || p, dx = to.x - p.x, dy = to.y - p.y, far = hypot(dx, dy), A = PACE[play.sport], v = far < .02 ? 0 : min(p.fast, Math.sqrt(1.3 * A * far), far / .2), ax = (far ? dx / far * v : 0) - p.vx, ay = (far ? dy / far * v : 0) - p.vy, a = hypot(ax, ay), q = a > A * dt ? A * dt / a : 1;
      p.vx += ax * q; p.vy += ay * q; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    // Nobody runs through anybody. Whoever follows a drawn line has the right of way.
    for (let i = 0; i < 2; i++) for (let a = 0; a < men.length; a++) for (let j = 0; j < all.length; j++) {
      const p = men[a], q = all[j], dx = p.x - q.x, dy = p.y - q.y; if (dx >= near || dx <= -near || dy >= near || dy <= -near || q === p || q.auto && q.n < p.n) continue; const d = hypot(dx, dy); if (d >= near) continue;
      const push = min(near - d, S.max * dt * (q.auto ? .7 : .35)) * (q.auto ? .5 : 1), ux = d ? dx / d : 1, uy = d ? dy / d : 0; p.x += ux * push; p.y += uy * push; if (q.auto) { q.x -= ux * push; q.y -= uy * push; }
      const into = (p.vx - q.vx) * ux + (p.vy - q.vy) * uy; if (into < 0) { p.vx -= ux * into * .6; p.vy -= uy * into * .6; }
    }
    for (const p of men) { p.x = clamp(p.x, x0, x1); p.y = clamp(p.y, y0, y1); path[p.id].push([p.x, p.y]); }
  }
  return { n, path, mem, v: Object.fromEntries(all.map(p => [p.id, p.auto ? [p.vx, p.vy] : [0, 0]])) };
}

// The ball right now: with somebody, on its way (then ex, ey is where it will come down and eta is how long that takes) or loose.
function ballNow(w, c, t) {
  const s = c.segs.find(s => t < s.t1) || c.segs[c.segs.length - 1]; if (!s) return null;
  if (s.hold) { const p = w.by[s.hold]; return { x: p.x, y: p.y, vx: p.vx, vy: p.vy, by: p, who: p, ex: p.x, ey: p.y }; }
  if (s.rest) return { x: s.rest[0], y: s.rest[1], vx: 0, vy: 0, loose: true, ex: s.rest[0], ey: s.rest[1] };
  const q = clamp((t - s.t0) / (s.t1 - s.t0), 0, 1), secs = (s.t1 - s.t0) * w.dur; return { x: s.A[0] + (s.B[0] - s.A[0]) * q, y: s.A[1] + (s.B[1] - s.A[1]) * q, vx: (s.B[0] - s.A[0]) / secs, vy: (s.B[1] - s.A[1]) / secs, fly: s, who: s.to ? w.by[s.to] : null, ex: s.B[0], ey: s.B[1], eta: (s.t1 - t) * w.dur, high: s.high, shot: s.goal };
}

/* ---------- rugby ----------
   Nobody crosses the offside line until the ball is out. Then the line comes up together and slides with every pass, the wings and the fullback cover behind,
   and once somebody is through, everyone turns and chases. */
function rugby(w) {
  const { mem, ball: b, o, d, men, dt } = w, form = w.play.form;
  if (!mem.kind) {
    mem.kind = /^(scrum|sev3)/.test(form) ? 'scrum' : /^(line|sevl)/.test(form) ? 'line' : /^tap|^sevt/.test(form) ? 'tap' : form === 'sevk' ? 'kick' : 'ruck'; mem.seven = d.length < 10; mem.since = 0; mem.out = false; mem.up = w.play.def === 'up';
    mem.at = { x: b.x, y: b.y }; mem.ry = min(...o.map(p => p.y)) - .6; mem.base = o.filter(p => mem.kind === 'line' ? p.y < mem.ry + 5 : gap(p, b) < (mem.kind === 'scrum' ? 9 : mem.kind === 'tap' ? .1 : 5.2)).map(p => p.id);
    const cx = middle(o.filter(p => mem.base.includes(p.id)).map(p => p.x)); mem.pack = mem.kind === 'scrum' ? d.filter(p => abs(p.x - cx) < 5.6 && p.y > mem.ry - 8).map(p => p.id) : mem.kind === 'line' ? d.filter(p => p.y > mem.ry - 4.6).map(p => p.id) : [];
    const open = d.filter(p => !mem.pack.includes(p.id)), fronts = open.map(p => p.y).sort((a, c) => c - a); mem.deep = open.filter(p => p.y < (fronts[2] ?? 0) - 6).map(p => p.id);
    const row = d.filter(p => !mem.deep.includes(p.id) && !mem.pack.includes(p.id)).sort((a, c) => a.x - c.x); mem.wings = row.length > 3 ? [row[0].id, row[row.length - 1].id] : [];
  }
  if (b.by && mem.had !== b.by.id) { mem.had = b.by.id; mem.got = { x: b.x, y: b.y }; } // where the ball carrier picked it up
  const carrier = b.by, X = b.ex, Y = b.ey, mates = carrier ? o.filter(p => p !== carrier && gap(p, carrier) < 3.6).length : 0, maul = carrier && mates > 3 && mem.kind !== 'scrum';
  if (!mem.out) { if (b.fly ? b.high || !b.to && !b.who || b.who && !mem.base.includes(b.who.id) : carrier && !maul && (!mem.base.includes(carrier.id) || gap(carrier, mem.got) > (mem.kind === 'tap' ? .8 : 2.4))) { mem.out = true; mem.since = 0; } } else mem.since += dt;
  if (maul) mem.ry = min(mem.ry, carrier.y - 4);
  // A tackle makes a ruck, and a new offside line.
  if (carrier?.act?.type === 'carry' && w.t >= carrier.act.t1 - .001 && mem.out) { mem.out = false; mem.kind = 'ruck'; mem.at = { x: b.x, y: b.y }; mem.ry = b.y - 1; mem.base = o.filter(p => gap(p, b) < 4.4).map(p => p.id); mem.pack = []; mem.again = [...d].sort((p, q) => gap(p, b) - gap(q, b)).slice(0, 2).map(p => p.id); }
  const loose = { 7: .1, 6: .35, 8: .3, 9: 0 }, bound = p => mem.pack.includes(p.id) && (!mem.out || mem.since < (mem.kind === 'line' ? .5 : 1) * (loose[p.l] ?? (/^[45]$/.test(p.l) ? .9 : 1.3)));
  const pace = p => mem.seven ? 7.4 : /^[1-5]$/.test(p.l) ? 5.6 : /^[678]$/.test(p.l) ? 6.6 : /^1[145]$/.test(p.l) ? 7.8 : 7.1, back = mem.deep.map(id => w.by[id]).filter(Boolean), line = d.filter(p => !mem.deep.includes(p.id) && !bound(p)).sort((p, q) => p.x - q.x), s = sign(X - mem.at.x) || 1;
  for (const p of men) if (bound(p)) go(p, p.was, 2);
  if (b.high && b.fly || mem.kick && !carrier) { // a kick: the nearest one back gets under it, and the line turns round to help
    mem.kick = true; const under = best(back.length ? [...back, ...line.filter(p => mem.wings.includes(p.id))] : line, p => gap(p, { x: X, y: Y }));
    for (const p of men) if (!bound(p)) go(p, p === under ? { x: X, y: Y - 1.6 } : back.includes(p) ? { x: X + (p.x - X) * .4, y: min(p.y, Y - 8) } : { x: p.x + (X - p.x) * .3, y: max(Y + 2 + abs(p.x - X) * .2, p.y - 14) }, p === under ? 7.2 : back.includes(p) ? 5.6 : 4.8);
    return;
  }
  if (carrier) mem.kick = false;
  if (!mem.out) {
    if (!mem.again) { for (const p of men) if (!bound(p)) go(p, p.was, 3); return; }
    const free = line.filter(p => !mem.again.includes(p.id)), half = mem.at.x; // back on side, filling in from the ruck outwards
    for (const side of [-1, 1]) free.filter(p => (p.x - half) * side >= 0).sort((p, q) => abs(p.x - half) - abs(q.x - half)).forEach((p, k) => { if (p.auto) go(p, { x: half + side * (2.4 + k * (mem.seven ? 8 : 4.4)), y: mem.ry - 1.6 }, 4.6); });
    for (const p of men) if (back.includes(p)) go(p, { x: half + (35 - half) * .3, y: mem.ry - (p.l === '9' ? 7 : 17) }, 5); else if (mem.again.includes(p.id)) go(p, { x: half + (p.id === mem.again[0] ? -.4 : 1.9), y: mem.ry - 1.2 }, 3);
    return;
  }
  const next = line.filter(p => abs(p.x - X) < 9), wall = next.length ? middle(next.map(p => p.y)) : mem.ry;
  mem.broken = !!carrier && carrier.act?.type !== 'carry' && (mem.broken ? Y < wall + 3 : Y < wall - 1.4);
  if (mem.broken) { // the last men back cut the runner off, the nearest few chase, and everyone else turns and gets back in line with the ball
    const chase = men.filter(p => !bound(p) && !back.includes(p)).sort((p, q) => gap(p, b) - gap(q, b));
    for (const p of back) if (p.auto) { const v = pace(p) * .9, lead = clamp(gap(p, b) / v, .1, 1.2); go(p, { x: X + b.vx * lead, y: min(Y + b.vy * lead - 1.6, Y - 1) }, v); }
    chase.forEach((p, k) => { const v = pace(p) * (k < 3 ? 1 : .9), lead = clamp(gap(p, b) / v, .1, 1.3), aim = { x: X + b.vx * lead, y: Y + b.vy * lead }; go(p, k < 3 ? aim : { x: p.x + (aim.x - p.x) * (k < 7 ? .5 : .3), y: aim.y - 1 + k * .5 }, v); });
    return;
  }
  // The line. One takes the ball, those outside take a player each from the inside out, and those inside stay connected and work across.
  const wide = mem.seven ? 7.4 : 4.4, ahead = mem.kind === 'tap' ? 1 : mem.up ? 5.6 : mem.seven ? 1.4 : 2.8, top = mem.ry + ahead + max(0, mem.since - 1.4) * 1.1;
  const on = best(line, p => abs(p.x - X) + max(0, p.y - Y + 1.4) * 5 + max(0, Y - p.y - 14) - (mem.on === p.id ? 1.2 : 0)); if (!on) return; mem.on = on.id;
  const hit = carrier && Y - on.y < 8.5 && (b.vy < -1 || carrier.act?.type === 'carry'), mark = hit ? { x: X + b.vx * .22 - s * .5, y: Y + min(0, b.vy) * .1 - w.r * 1.8 } : { x: X - s * .9, y: min(top, Y - 3) };
  if (on.auto) go(on, mark, hit ? min(7, pace(on)) : mem.up ? 6 : 5.4);
  const front = hit ? max(on.y, min(top, mark.y)) : mark.y;
  for (const side of [-1, 1]) {
    const mine = line.filter(p => p !== on && (p.x - on.x) * side > 0).sort((p, q) => abs(p.x - on.x) - abs(q.x - on.x)), men2 = o.filter(p => p !== b.who && (p.x - X) * side > 1.4 && p.y < Y + 15 && !mem.base.includes(p.id)).sort((p, q) => abs(p.x - X) - abs(q.x - X)), extra = mine.length - men2.length, inside = side !== s && mem.since < 9;
    mine.forEach((p, k) => {
      if (!p.auto) return; const wing = mem.wings.includes(p.id), v = pace(p);
      if (inside && wing && k > 1) { go(p, { x: X - s * (mem.seven ? 20 : 24), y: mem.ry - 8 }, v * .7); return; } // the far wing tucks in and drops, in case of a kick or a break
      const chain = { x: on.x + side * wide * (k + 1), y: front - 1 - k * .35 };
      if (inside) { go(p, { x: side < 0 ? max(p.x, chain.x) : min(p.x, chain.x), y: chain.y }, mem.since < .5 ? v * .75 : v * .8); return; }
      const a = extra > 0 ? men2[k - extra] : men2[k]; if (!a) { go(p, extra > 0 && men2.length ? { x: (on.x + side * wide * (k + 1)), y: chain.y } : { x: side < 0 ? max(p.x, chain.x) : min(p.x, chain.x), y: chain.y }, v * .85); return; }
      const last = extra < 0 && k === mine.length - 1, over = last && men2[k + 1], hang = wing && (men2.indexOf(a) > 1 || over); // one short: hold off and watch two
      go(p, { x: (over ? a.x * .6 + over.x * .4 : a.x) + a.vx * .35 - side * 1.1, y: min(hang ? top - 6 : front + (mem.up ? 1.2 : -.7) * (k + 1), a.y - 3.2) }, v * (hang ? .8 : .86));
    });
  }
  for (const p of back) if (p.auto) go(p, p.l === '9' && !mem.seven ? { x: X - s * 3, y: front - 7 } : { x: clamp(X + s * 5, 12, 58), y: max(12, mem.ry - (abs(X - mem.at.x) > 18 ? 13 : 17)) }, p.l === '9' ? 5.8 : 5.4);
}

/* ---------- basketball ----------
   Man to man: tight on the ball, one pass away in the gap, two passes away with a foot in the key. In a zone everyone slides with the ball and the nearest one takes it. */
function basketball(w) {
  const { mem, ball: b, o, men, d, play } = w, rim = { x: 7.5, y: 1.575 }, B = { x: b.ex, y: b.ey }, on = b.who, inside = (p, k) => step(p, rim, k);
  mem.home ??= Object.fromEntries(d.map(p => [p.id, p.home]));
  if (b.shot) { for (const p of men) { const m = best(o, q => gap(p, q)); go(p, m ? inside(m, 1.25) : p.was, 4); } return; } // find a body and keep it away from the rim
  if (play.follow) {
    for (const p of men) {
      const m = o.find(q => q.l === p.l); if (!m) { go(p, p.was, 3); continue; }
      const seen = { x: m.x + m.vx * .1, y: m.y + m.vy * .1 };
      if (m === on) { const deep = gap(seen, rim) > 9.4; go(p, inside(seen, deep ? 2 : 1.3), b.fly ? 6.2 : 5.5); continue; }
      const far = gap(m, B), help = part(B, rim, .55); let to = step(m, help, far < 6.6 ? 1.7 : 3.2);
      if (gap(m, rim) < 3.6) to = part(part(m, B, min(.5, 1.25 / far)), rim, .1); // close to the rim: stay between them and the ball
      go(p, to, 5.2);
    }
    return;
  }
  if (/^p[12]/.test(play.def)) return press(w, rim, B, inside);
  const slide = { x: clamp((B.x - 7.5) * .36, -2.4, 2.4), y: clamp((B.y - 7.4) * .2, -1.3, 1.6) }, spot = p => { const h = mem.home[p.id] || p.home; return { x: h.x + slide.x, y: max(1, h.y + slide.y) }; };
  const short = d.length < o.length - 1 || d.length < 4, high = gap(B, rim) > 9.6, taker = best(d, p => gap(spot(p), B) + gap(p, B) * .35 - (mem.on === p.id ? .7 : 0)); mem.on = taker?.id;
  for (const p of men) {
    const at = spot(p); if (p === taker) { go(p, high ? part(at, B, .35) : inside(B, 1.3), b.fly ? 6 : 5.2); continue; }
    if (short) { go(p, { x: 7.5 - clamp((B.x - 7.5) * .16, -1, 1), y: 3.4 }, 5); continue; } // outnumbered: one on the ball, the other protects the rim
    const near = best(o.filter(q => q !== on && gap(q, at) < 2.8), q => gap(q, at)), to = near ? part(at, inside(near, 1), .5) : at; go(p, to, 4.8);
  }
}

// A full court press. The nearest two shut the ball in at the side, the next ones stand where it wants to go and the last one stays home. Past halfway everybody runs back into a 2-3.
const BACK23 = { 1: [5.6, 7.6], 2: [9.4, 7.6], 3: [2.8, 4], 4: [12.2, 4], 5: [7.5, 3.6] };
function press(w, rim, B, inside) {
  const { mem, ball: b, o, d, men } = w; if (B.y > 27.4) { for (const p of men) go(p, p.was, 3); return; } // still to come in
  if (B.y < 14.4 || mem.beaten) { mem.beaten = true; const on = best(d, p => gap(p, B)); for (const p of men) { const [x, y] = BACK23[p.l] || [7.5, 4]; go(p, p === on && gap(p, B) < 4 ? inside(B, 1.3) : { x: x + clamp((B.x - 7.5) * .3, -2, 2), y: B.y < 9 ? y : min(y + 1, B.y - 2) }, 6.6); } return; }
  const last = best(d, p => p.home.y), row = d.filter(p => p !== last).sort((p, q) => gap(p, B) - (mem.pair?.includes(p.id) ? 1.5 : 0) - gap(q, B) + (mem.pair?.includes(q.id) ? 1.5 : 0)), side = abs(B.x - 7.5) > 2.6, s = sign(B.x - 7.5) || 1; mem.pair = row.slice(0, 2).map(p => p.id);
  const open = o.filter(q => q !== b.who && q.y < B.y + 1 && q.y > B.y - 13).sort((p, q) => q.y - p.y);
  for (const p of men) {
    if (p === last) { go(p, { x: 7.5 + (B.x - 7.5) * .25, y: clamp(B.y - 15, 4, 11) }, 4.6); continue; }
    const k = row.indexOf(p); if (!k) { go(p, inside(B, 1.2), 5.6); continue; }
    if (k === 1 && side) { go(p, { x: B.x - s * 1.3, y: B.y - .3 }, 5.8); continue; } // the trap
    const m = open[k - (side ? 2 : 1)]; go(p, m ? part(m, B, .28) : { x: p.home.x + (B.x - 7.5) * .4, y: min(p.home.y, B.y - 5) }, 5.6);
  }
}

/* ---------- football ----------
   Before the snap nobody crosses the line. After it the front rushes, linebackers read run or pass, corners stay with their receiver and safeties stay deep, and everyone goes to the ball once it is run or caught. */
const FRONT = /^[ETNG]$/, BACKER = /^[WMSBJ]$/, MID = 26.67;
function football(w) {
  const { mem, ball: b, o, d, men, dt, L, play } = w, flag = /^\d$/.test(d[0]?.l || ''), qb = o.find(p => p.l === 'QB') || o[0], X = b.ex, Y = b.ey, carrier = b.by;
  if (!mem.on) {
    mem.on = true; mem.since = -1; mem.man = {}; const wide = o.filter(p => !/^([LR][TG]|C|QB|FB|TB|RB|HB|LH|RH)$/.test(p.l)).sort((p, q) => abs(q.x - MID) - abs(p.x - MID)), free = new Set(wide);
    if (flag && play.def !== 'flag23') for (const [l, to] of [['1', 'X'], ['2', 'Z'], ['3', o.some(p => p.l === 'RB') ? 'RB' : 'Y'], ['4', 'C']]) { const p = d.find(q => q.l === l), m = o.find(q => q.l === to); if (p && m) mem.man[p.id] = m.id; }
    if (!flag && play.def !== 'cov2') for (const p of d.filter(p => /^(CB|NB|DB)$/.test(p.l)).sort((p, q) => abs(q.x - MID) - abs(p.x - MID))) { const m = best([...free].filter(q => (q.x - MID) * (p.x - MID) > 0), q => gap(p, q)); if (m && gap(p, m) < 16) { mem.man[p.id] = m.id; free.delete(m); } }
    mem.deep = d.filter(p => p.y < L - 9.4).map(p => p.id);
  }
  if (mem.since < 0) { if (!b.fly && carrier?.l === 'C') { // before the snap: somebody who covers a man in motion goes along
    for (const p of men) { const m = w.by[mem.man[p.id]]; go(p, m && abs(m.x - m.home.x) > 2 ? { x: p.home.x + (m.x - m.home.x) * .8, y: p.home.y } : p.was, 5); } return; } mem.since = 0; mem.los = o.reduce((s, p) => /^([LR][TG]|C)$/.test(p.l) ? [...s, [p.id, p.y]] : s, []); }
  mem.since += dt;
  // What it looks like: blockers going forward say run, blockers dropping back say pass.
  const line = mem.los.map(([id, y]) => w.by[id].y - y), fired = line.length ? line.reduce((s, v) => s + v, 0) / line.length : 1, given = carrier && carrier !== qb && carrier.l !== 'C', past = carrier && carrier.y < L - .5, thrown = b.fly && b.who !== qb && Y < L + 2 && b.high, run = given && carrier.y > L - .5 || !!carrier && !given && !b.high && fired < -.35 || b.fly && !b.high && b.who !== qb;
  if (past || (given && carrier.y < L + 3)) mem.live = true;
  const hunt = mem.live && carrier ? [...men].sort((p, q) => gap(p, b) - gap(q, b)) : [];
  const blocked = p => { const m = best(o.filter(q => q.act?.type === 'block' || /^([LR][TG]|C)$/.test(q.l)), q => gap(p, q)); return m && gap(p, m) < w.r * 2.35 && (m.y > p.y - 1 || m.act?.type === 'block'); }, fast = p => FRONT.test(p.l) ? 5.8 : BACKER.test(p.l) ? 6.6 : 7.4;
  for (const p of men) {
    const stuck = blocked(p), v = fast(p), m = w.by[mem.man[p.id]], deep = mem.deep.includes(p.id);
    if (mem.live && carrier) { const lead = clamp(gap(p, b) / v, .1, 1.5), aim = { x: X + b.vx * lead, y: min(Y + b.vy * lead, deep ? Y - 1 : 99) }, k = hunt.indexOf(p); // the nearest four go to the runner, the others cut off the way to the goal line
      go(p, deep && gap(p, b) > 9 ? { x: part(p, aim, .7).x, y: p.y + (aim.y - p.y) * .55 } : k < 4 ? aim : { x: p.x + (aim.x - p.x) * .5, y: min(aim.y - 1.5, p.y + 1) }, stuck ? 1.5 : k < 4 ? v : v * .85); continue; }
    if (thrown && (!m || b.who === m) && gap(p, { x: X, y: Y }) < 6.4 * (b.eta + .9)) { go(p, { x: X + (X > p.x ? -1 : 1) * .6, y: Y - 1.4 }, stuck ? 1.4 : v); continue; } // break on the ball
    if (FRONT.test(p.l) || !flag && play.def === 'd34' && p.l === 'J') { const edge = abs(p.home.x - MID) > 5, to = run && carrier ? carrier : qb; go(p, { x: to.x + (edge && !run ? sign(p.home.x - MID) * 1.4 : 0), y: to.y - .4 }, stuck ? 1.15 : 5.6); continue; }
    if (m) { // stay between them and the goal line, close enough to play the ball
      const mine = m.l === 'C' && gap(m, m.home) < 1.4 && mem.since > .4; if (mine) { go(p, qb, 5.6); continue; }
      const room = clamp(6.4 - mem.since * 2.2, 2.3, 6.4), at = { x: m.x + m.vx * .12 + (m.x < MID ? .8 : -.8), y: min(m.y + m.vy * .15 - room, L - 1.6) }; go(p, at, 7); continue;
    }
    if (deep) { const half = mem.deep.length > 1 ? sign(p.home.x - MID) : 0, mine = o.filter(q => q.y < L - 2 && (!half || (q.x - MID) * half > -3)), top = min(L - 11, ...mine.map(q => q.y + q.vy * .4 - 4.6)), x = mine.length ? middle(mine.map(q => q.x)) : p.home.x; go(p, run && mem.since > .7 ? { x: p.home.x + (X - p.home.x) * .5, y: min(p.home.y + 5, L - 6) } : { x: p.home.x + (x - p.home.x) * .5, y: min(p.home.y, top) }, run ? 5.4 : 6.4); continue; }
    if (mem.since < .35) { go(p, { x: p.home.x, y: p.home.y + .5 }, 2); continue; }
    if (run && !flag) { go(p, { x: p.home.x + ((carrier || b).x + (carrier?.vx || 0) * .5 - p.home.x) * .75, y: min(L - 1.2, p.home.y + 3) }, stuck ? 1.6 : 5.6); continue; } // fill the gap in front of the runner
    const zone = { x: p.home.x + (qb.x - MID) * .3, y: L - (flag ? L - p.home.y + 1 : BACKER.test(p.l) ? 9.4 : 8) }, near = best(o.filter(q => q.y < L - 1 && gap(q, zone) < 6.5), q => gap(q, zone)); go(p, near ? { x: zone.x + (near.x - zone.x) * .7, y: min(zone.y + (near.y - 2.4 - zone.y) * .7, L - 2) } : zone, 5.6);
  }
}

/* ---------- hockey ----------
   The goalie follows the puck. In their own end they keep their shape, move it with the puck and send the nearest one at it. On a rush they back up in front of the puck. */
function hockey(w) {
  const { mem, ball: b, o, d, men, play, S } = w, net = { x: 42.5, y: 11 }, P = { x: b.ex, y: b.ey }, def = play.def, inside = (p, k) => step(p, net, k);
  mem.side = abs(P.x - 42.5) > 5 || !mem.side ? sign(P.x - 42.5) || 1 : mem.side;
  const seen = { x: 42.5 + mem.side * max(.5, abs(P.x - 42.5)), y: P.y }, fake = { players: [{ id: 'b', ...seen }], ball: 'b', view: play.view };
  const left = b.by && b.by.l === 'C' && !mem.moved && gap(b.by, b.by.home) < 3; if (!left) mem.moved = true;
  let key = def === 'face' ? mem.moved ? (P.y < 85 ? 'zone' : 'man') : 'wait' : def; if (/^(own|none|bo)$/.test(key) || !S.defence[key]) key = P.y < 80 ? 'zone' : 'gap'; if (/^(two|one|track)$/.test(key) || (key === 'trap' || /^f/.test(key)) && P.y < 92) key = P.y < 46 && d.length > 3 ? 'zone' : 'gap';
  const spots = /^(zone|f122|f212)$/.test(key) ? Object.fromEntries(S.defence[key].at(w.L, o, play.form, fake).map(p => [p.l, p])) : null, crew = d.filter(p => p.l !== 'G'), taker = best(crew, p => gap(p, P) + max(0, p.y - P.y) * .5 - (mem.on === p.id ? 6 : 0)); mem.on = taker?.id;
  for (const p of men) {
    if (p.l === 'G') { const behind = P.y < net.y + 1, far = gap(P, net) || 1, out = clamp(far * .13, 3.4, 6.4); go(p, behind ? { x: 42.5 + mem.side * 2.6, y: 12.4 } : { x: net.x + (P.x - net.x) / far * out, y: max(12.4, net.y + (P.y - net.y) / far * out) }, 13); continue; }
    if (key === 'wait') { go(p, p.was, 8); continue; }
    if (b.shot) { const m = best(o, q => gap(p, q)); go(p, m && gap(p, m) < 16 ? inside(m, 4.8) : p, 15); continue; } // nobody turns their back: find a stick and tie it up
    if (key === 'gap') { // back up at the speed of the rush, between the puck and the net, and close the gap on the way
      const pair = crew.filter(q => /^[LR]D$/.test(q.l) || crew.length < 3).sort((a, c) => a.x - c.x), k = pair.indexOf(p); if (k < 0) { const m = o.find(q => q.l === S.marks[p.l]) || b; go(p, inside(m, 7), 26); continue; }
      const room = clamp((P.y - 11) * .32, 8, 22), y = max(17, P.y + b.vy * .25 - room); if (pair.length === 1) { const other = best(o.filter(q => q !== b.who && q.y < P.y + 26), q => q.y); go(p, { x: part(part(P, other || P, .42), net, .2).x, y }, 27); continue; }
      const lane = k ? max : min, mid = 42.5 + (P.x - 42.5) * .3; go(p, { x: lane(mid + (k ? 9 : -9), p === taker ? P.x + (42.5 - P.x) * .22 : mid + (k ? 6 : -6)), y: p === taker ? y : y - 3 }, 27); continue;
    }
    if (key === 'man') { const m = o.find(q => q.l === S.marks[p.l]); go(p, m ? inside({ x: m.x + m.vx * .1, y: m.y + m.vy * .1 }, m === b.who ? 5.6 : 6.4) : p.was, 25); continue; }
    if (key === 'trap') { go(p, p === taker && gap(p, P) < 22 ? inside(P, 5.6) : { x: p.home.x + (P.x - 42.5) * .3, y: p.home.y + clamp((P.y - 128) * .3, -8, 10) }, 20); continue; }
    if (key === 'box' || key === 'dia') { // the shape leans towards the puck, and whoever is closest takes away the shot
      const at = { x: p.home.x + (P.x - 42.5) * .26, y: p.home.y + clamp((P.y - 44) * .16, -5, 3) }; go(p, p === taker && P.y > 14 ? part(at, inside(P, 7), .62) : at, p === taker ? 22 : 17); continue;
    }
    const s = spots[p.l] || p.was; let to = { x: s.x, y: s.y }; const foe = key === 'zone' && best(o.filter(q => q !== b.who && q.y < 58), q => gap(q, to)); if (foe && gap(foe, to) < 11) to = part(to, inside(foe, 5), .6);
    if (p === taker && gap(p, P) < (key === 'zone' ? 26 : 34)) to = part(to, inside(P, 5.4), key === 'zone' ? .8 : .9); go(p, to, p === taker ? 26 : 21);
  }
}

/* ---------- soccer ----------
   The team moves as one block. The nearest one closes the ball down, the next one covers behind, the back line stays level and the keeper stays between the ball and the goal. */
function soccer(w) {
  const { mem, ball: b, o, d, men, play, S } = w, goal = { x: 34, y: 0 }, B = { x: b.ex, y: b.ey }, long = { nine: 70, small: 55 }[play.view] || 105, crew = d.filter(p => p.l !== '1'), inside = (p, k) => step(p, goal, k), wall = play.def === 'wall', corner = /^c[zm]$/.test(play.def);
  if (!mem.from) {
    mem.from = { x: b.x, y: b.y }; const row = [...crew].sort((p, q) => p.y - q.y), top = row[0]?.y ?? 0; mem.line = row.slice(0, long < 60 ? 3 : 5).filter(p => p.y < top + 4.5).map(p => p.id);
    if (play.def === 'man' || play.def === 'cm') { mem.man = {}; for (const p of crew) { const m = play.def === 'man' ? o.find(q => q.l === S.marks[p.l]) : best(o.filter(q => !Object.values(mem.man).includes(q.id) && q.x > 0 && q.x < 68), q => gap(q, p)); if (m && gap(m, p) < 9) mem.man[p.id] = m.id; } }
  }
  if (!b.by || gap(b.by, mem.from) > 1.5) mem.moved = true; // a dead ball: they wait until it is played
  const dx = B.x - mem.from.x, dy = B.y - mem.from.y, set = (wall || corner) && !mem.moved, danger = gap(B, goal) < 24;
  const taker = best(crew, p => gap(p, B) + max(0, p.y - B.y) * .7 - (mem.on === p.id ? 1.4 : 0)); mem.on = taker?.id; const cover = best(crew.filter(p => p !== taker), p => gap(p, inside(B, 6)));
  const last = mem.line.map(id => w.by[id]).filter(Boolean), level = clamp(middle(last.map(p => p.home.y)) + dy * .34, 4.6, max(5, B.y - 5)), free = b.loose || b.fly && !b.who; // a ball into space: whoever is nearest goes with the runner
  for (const p of men) {
    if (p.l === '1') { const far = gap(B, goal) || 1, rush = free && far < 20 ? .42 : 0, out = clamp(far * .11, 1.4, 5) + rush * far * .5; go(p, { x: goal.x + (B.x - goal.x) / far * out, y: max(1.2, (B.y - goal.y) / far * out) }, 5); continue; }
    if (set) { go(p, p.was, 2); continue; }
    if (b.shot) { go(p, part(p, { x: 34, y: 5 }, .12), 4); continue; }
    if (corner && b.high && b.fly) { const rank = [...crew].sort((q, z) => gap(q, B) - gap(z, B)).indexOf(p); go(p, rank < 3 ? { x: B.x + (p.home.x - B.x) * .12, y: max(1.6, B.y - 1.4) } : part(p.home, B, .15), 6.4); continue; }
    const m = w.by[mem.man?.[p.id]];
    if (m) { const mark = inside({ x: m.x + m.vx * .1, y: m.y + m.vy * .1 }, m === b.who ? 2.1 : 2.4); go(p, m === b.who ? mark : part(mark, B, .06), 7); continue; }
    if (p === taker && !(high(b) && gap(p, B) > 12)) { go(p, free ? { x: B.x + (34 - B.x) * .05, y: B.y - 1.2 } : inside(B, danger ? 2 : 2.4), 6.6); continue; }
    let to = { x: clamp(p.home.x + dx * .42, 3, 65), y: clamp(p.home.y + dy * .4, 3.4, long - 4) }; if (last.includes(p)) to.y = level + (p.home.y - middle(last.map(q => q.home.y))) * .7;
    if (p === cover) to = part(to, inside(B, 6.4), .45);
    const foe = best(o.filter(q => q !== b.who && q.l !== '1'), q => gap(q, to)); if (foe && gap(foe, to) < (danger ? 7.5 : 5.5)) { const mark = inside({ x: foe.x + foe.vx * .2, y: foe.y + foe.vy * .2 }, 2.4), k = danger ? .7 : .45; to = { x: to.x + (mark.x - to.x) * k, y: last.includes(p) && !danger ? to.y : to.y + (mark.y - to.y) * k }; }
    go(p, to, 5.8);
  }
}
const high = b => b.fly && b.high;

const BRAIN = { rugby, basketball, football, hockey, soccer };
