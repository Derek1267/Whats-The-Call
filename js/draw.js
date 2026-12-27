// Draws a moment of a play as SVG. The same drawing is used on the board, in thumbnails, in show mode and in downloads.
import { SPORTS, isBall, middle, ours, seen, surface } from './sports.js';
import { ballAt, along, isRead, watched } from './engine.js';
import { clamp, dist, esc, lerp, readable, r2 } from './util.js';

export const FONT = 'Figtree, Arial, Helvetica, sans-serif';
const M = p => 'M' + p.map(q => r2(q[0]) + ' ' + r2(q[1])).join('L');
// Your team always plays up the board, with your own goal at the bottom. The attack goes up in the numbers, so when your team defends the whole picture turns half way round.
const flip = play => play.side === 'd';
export const onScreen = (play, q) => { const [x, y] = seen(play, q); return play.rot ? [-y, x] : [x, y]; };
// The same for a direction, and the other way round, from the screen to the field.
export const wayOn = (play, [x, y]) => { const k = flip(play) ? -1 : 1; return play.rot ? [-y * k, x * k] : [x * k, y * k]; };
export const wayOff = (play, [x, y]) => { const k = flip(play) ? -1 : 1; return play.rot ? [y * k, -x * k] : [x * k, y * k]; };
const angle = play => (play.rot ? 90 : 0) + (flip(play) ? 180 : 0);
export const turn = play => angle(play) ? ` rotate(${-angle(play)})` : '';
export const box = play => { let [x, y, w, h] = SPORTS[play.sport].views[play.view].box; if (flip(play)) { const [a, b] = middle(play); x = 2 * a - x - w; y = 2 * b - y - h; } return play.rot ? { x: -y - h, y: x, w: h, h: w } : { x, y, w, h }; };
export const viewBox = play => { const b = box(play); return `${b.x} ${b.y} ${b.w} ${b.h}`; };
// Players get bigger when the board is small, so numbers stay readable on a phone, but not so big that a scrum or a lineout covers itself.
const room = new WeakMap();
function spacing(play) { // how close the quarter of players standing nearest to each other are
  const was = room.get(play); if (was?.at === play.at && was.n === play.players.length) return was.d;
  const near = play.players.map(p => Math.min(99, ...play.players.filter(q => q !== p).map(q => Math.hypot(p.x - q.x, p.y - q.y)))).sort((a, b) => a - b), d = near[near.length >> 2] ?? 99;
  room.set(play, { at: play.at, n: play.players.length, d }); return d;
}
export const radius = (play, scale) => { const { r, grow = 1.3 } = SPORTS[play.sport]; return scale ? clamp(11 / scale, r, Math.max(r, Math.min(r * grow, spacing(play) * .62))) : r; };
// How big the number or letters on a player are: as big as fit.
export const letters = (l, r) => r * (l.length > 2 ? .78 : l.length < 2 ? 1.2 : +l ? 1.14 : 1);
const up = (play, x, y) => angle(play) ? `rotate(${-angle(play)} ${r2(x)} ${r2(y)})` : '';

const fields = {}; // the empty field for each sport, look and view, so it is only written out once
export const field = play => { const s = SPORTS[play.sport], area = s.views[play.view].area || s.area, svg = fields[play.sport + play.surface + area.name] ??= area(surface(play)); return flip(play) ? `<g transform="${half(play)}">${svg}</g>` : svg; }; // both ends look the same, so the words on it stay upright

function part(tr, a, b) { const out = [along(tr, a)]; tr.cum.forEach((c, i) => { if (c > a && c < b) out.push(tr.poly[i]); }); out.push(along(tr, b)); return out; }
function head(p, r, col) {
  const e = p[p.length - 1]; let i = p.length - 2; while (i > 0 && dist(p[i], e) < r * .5) i--;
  const a = Math.atan2(e[1] - p[i][1], e[0] - p[i][0]), q = (d, o) => [e[0] + d * Math.cos(a) - o * Math.sin(a), e[1] + d * Math.sin(a) + o * Math.cos(a)];
  return { a, q, svg: `<path d="${M([q(r * .15, 0), q(-r * .8, r * .52), q(-r * .55, 0), q(-r * .8, -r * .52)])}Z" fill="${col}"/>` };
}
function moveLine(play, tr, a, r, col) {
  const T = SPORTS[play.sport].acts[a.type], w = r * .21; if (tr.len < r * 1.1) return '';
  const from = r * 1.12, end = tr.len; let p = part(tr, from, end), d = M(p), extra = '';
  if (T.style === 'twin') { // two lines side by side: at full speed
    const n = Math.max(2, Math.ceil((end - from) / (r * .5))), o = r * .2, two = [[], []];
    for (let i = 0; i <= n; i++) { const s = from + Math.max(0, end - from - r * .75) * i / n, c = along(tr, s), e = along(tr, s + .05), b = along(tr, s - .05), l = dist(e, b) || 1, nx = -(e[1] - b[1]) / l * o, ny = (e[0] - b[0]) / l * o; two[0].push([c[0] + nx, c[1] + ny]); two[1].push([c[0] - nx, c[1] - ny]); }
    return `<path d="${M(two[0])}${M(two[1])}" fill="none" stroke="${col}" stroke-width="${w * .82}" stroke-linejoin="round" stroke-linecap="round"/>${head(p, r * 1.12, col).svg}`;
  }
  if (T.style === 'zig') {
    const n = Math.max(2, Math.round((end - from) / (r * .6))), z = [];
    for (let i = 0; i <= n * 6; i++) { const s = from + (end - from - r * 1.1) * i / (n * 6), c = along(tr, s), e = along(tr, s + .05), b = along(tr, s - .05), l = dist(e, b) || 1, o = Math.sin(i / 6 * Math.PI) * r * .34; z.push([c[0] - (e[1] - b[1]) / l * o, c[1] + (e[0] - b[0]) / l * o]); }
    d = M([...z, along(tr, end - r * .4)]);
  }
  const h = head(p, r, col);
  if (T.style === 'tee') extra = `<path d="${M([h.q(0, r), h.q(0, -r)])}" stroke="${col}" stroke-width="${w * 1.5}" stroke-linecap="round"/>`;
  else if (T.style === 'hit') extra = `<path d="${M([h.q(r * .55, r * .55), h.q(-r * .55, -r * .55)])}${M([h.q(-r * .55, r * .55), h.q(r * .55, -r * .55)])}" stroke="${col}" stroke-width="${w * 1.4}" stroke-linecap="round"/>`;
  else extra = h.svg;
  if (T.style !== 'zig') d = M(part(tr, from, Math.max(from, end - (T.style === 'tee' ? 0 : r * .5))));
  return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="${T.style === 'dots' ? 'butt' : 'round'}" ${T.style === 'dots' ? `stroke-dasharray="${r * .28} ${r * .3}"` : ''}/>${extra}`;
}
// Where somebody goes by themselves: small dots, with a point at the end.
function drift(l, r, col) {
  const pts = l.filter((p, i) => i % 3 === 0 || i === l.length - 1), cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i], pts[i - 1])); const tr = { poly: pts, cum, len: cum[cum.length - 1] }; if (tr.len < r * 1.6) return '';
  const p = part(tr, r * 1.12, tr.len); return `<path d="${M(part(tr, r * 1.12, Math.max(r * 1.12, tr.len - r * .6)))}" fill="none" stroke="${col}" stroke-width="${r * .17}" stroke-linecap="round" stroke-dasharray="0 ${r2(r * .42)}"/>${head(p, r * .8, col).svg}`;
}
export function ballCurve(f, r) {
  const L = dist(f.A, f.B) || 1, k = f.high ? Math.min(L * .16, r * 5) * (f.B[0] >= f.A[0] ? -1 : 1) : 0, out = [];
  const n = [-(f.B[1] - f.A[1]) / L, (f.B[0] - f.A[0]) / L];
  for (let i = 0; i <= 20; i++) { const t = i / 20, h = 4 * t * (1 - t) * k * -1; out.push([f.A[0] + (f.B[0] - f.A[0]) * t - n[0] * h, f.A[1] + (f.B[1] - f.A[1]) * t - n[1] * h]); }
  return out;
}
function ballLine(f, r, col) {
  const poly = ballCurve(f, r), cum = [0]; for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + dist(poly[i], poly[i - 1]));
  const tr = { poly, cum, len: cum[20] }; if (tr.len < r * 2.4) return '';
  const p = part(tr, r * 1.15, tr.len - r * 1.2), h = head(p, r, col);
  return `<path d="${M(part(tr, r * 1.15, tr.len - r * 1.6))}" fill="none" stroke="${col}" stroke-width="${r * .21}" stroke-dasharray="${r * .75} ${r * .4}"/>${h.svg}`;
}
// One player, drawn around 0, 0. Your team are circles and the other team are squares, so colour is never the only difference.
function token(p, r, play, o) {
  const own = p.team === ours(play), col = own ? play.off : play.dfn, ink = readable('#1e1036', col, 3.4), fs = letters(p.l, r);
  const shape = own ? `<circle class="pin" r="${r}"` : `<rect class="pin" x="${-r * .92}" y="${-r * .92}" width="${r * 1.84}" height="${r * 1.84}" rx="${r * .42}"`;
  return `${o.ring ? `<circle class="ring" r="${r * 1.42}" fill="none" stroke="#f5b400" stroke-width="${r * .2}"/>` : ''}${o.eye ? `<circle class="ring" r="${r * 1.75}" fill="#f5b400" fill-opacity=".16" stroke="#f5b400" stroke-width="${r * .17}" stroke-dasharray="${r * .5} ${r * .32}"/>` : ''}${shape} fill="${col}" stroke="#1e1036" stroke-width="${r * .14}"/><text text-anchor="middle" y="${r2(fs * .355)}" font-size="${r2(fs)}" font-weight="700" fill="${ink}">${esc(p.l)}</text>`;
}
const wide = s => [...s].reduce((n, c) => n + (/[iIjlftr1 .,'’-]/.test(c) ? .36 : /[mwMW@]/.test(c) ? .92 : /[A-Z0-9]/.test(c) ? .7 : .59), 0); // about how wide a name is, in letters
// How far a name has to slide so the side of the board does not cut it off. side is the left and right edge.
export const slide = (play, x, y, half, [a, b]) => { const [s] = onScreen(play, [x, y]); return half * 2 > b - a ? 0 : r2(Math.max(0, a + half - s) + Math.min(0, b - half - s)); };
// Names go below your team and above the other one. In a crowd a name tries the other side, then left and right, then one line further out. It looks for a spot that is
// clear at the start and at the end of the step, so it stays put while the play runs. If there is none, it hides until there is room.
const TOP = .78, LOW = .24, NEXT = 1.08;
const onDot = (T, r, [x, y]) => Math.abs(x - T.x) < T.half + r * .8 && y + r * .8 > T.t && y - r * .8 < T.b, onName = (T, U, r) => Math.abs(U.x - T.x) < T.half + U.half && U.t < T.b - r * .1 && U.b > T.t + r * .1;
function tags(play, c, r, fs, side, eye, top) {
  const named = play.players.filter(p => p.name), key = [r, fs, ...side, eye, top, ...named.map(p => p.id + p.team + p.name)].join('|'); if (c.tags?.key === key) return c.tags.map;
  const bx = box(play), mine = ours(play), rank = p => p.id === top ? 0 : p.team === mine ? 1 : 2, map = new Map(), when = [c.start, c.end].map(at => ({ at, dots: play.players.map(p => [p.id, onScreen(play, at[p.id])]), put: [] }));
  for (const p of named.sort((a, b) => rank(a) - rank(b))) {
    const half = wide(p.name) * fs / 2 + r * .15, far = p.id === eye ? .34 : 0, at = when.map(w => onScreen(play, w.at[p.id])), ys = at.map(q => q[1]), beside = r * (1.2 + far) + half;
    const under = r * (1.6 + far) + fs * .72, over = -r * (1.51 + far) - fs * .22, low = bx.y + bx.h - Math.max(...ys) - fs * .26, high = bx.y - Math.min(...ys) + fs * .82, D = Math.min(under, low), U = Math.max(over, high);
    const down = [D >= r * (1.5 + far) && D, under + fs * NEXT <= low && under + fs * NEXT], up = [U <= -r * (1.25 + far) && U, over - fs * NEXT >= high && over - fs * NEXT], [a, b] = p.team === mine ? [down, up] : [up, down], 
      wing = d => at.every(([x]) => x + d - half >= side[0] && x + d + half <= side[1]) && [fs * .35, d], tries = [a[0], b[0], wing(beside), wing(-beside), a[1]].filter(v => v !== false).map(v => Array.isArray(v) ? v : [v, 0]); if (!tries.length) tries.push([p.team === mine ? over : under, 0]);
    const spot = ([y, lean], n) => ({ x: at[n][0] + (lean || slide(play, ...when[n].at[p.id], half, side)), half, t: at[n][1] + y - fs * TOP, b: at[n][1] + y + fs * LOW }), free = tries.map(v => when.map((w, n) => { const T = spot(v, n); return w.dots.every(([id, q]) => id === p.id || !onDot(T, r, q)) && w.put.every(U => !onName(T, U, r)); }));
    let k = free.findIndex(f => f[0] && f[1]); const tight = k < 0; if (tight) k = Math.max(0, free.findIndex(f => f[0] || f[1])); map.set(p.id, { y: tries[k][0], lean: r2(tries[k][1]), half, tight: tight && rank(p) > 0 }); when.forEach((w, n) => { if (free[k][n] || !rank(p)) w.put.push(spot(tries[k], n)); });
  }
  c.tags = { key, map }; return map;
}
// Which of the names in a crowd have to wait right now. Works on the pieces below and on what a board has drawn.
export function crowd(play, toks, r, fs) {
  if (!toks.some(k => k.tight)) return; const spot = k => { const [x, y] = onScreen(play, [k.x, k.y]); return { x: x + k.nx, half: k.half, t: y + k.ny - fs * TOP, b: y + k.ny + fs * LOW }; }, put = toks.filter(k => k.half && !k.tight).map(spot);
  for (const k of toks) if (k.tight) { const T = spot(k); k.hide = toks.some(q => q !== k && onDot(T, r, onScreen(play, [q.x, q.y]))) || put.some(U => onName(T, U, r)); if (!k.hide) put.push(T); }
}
function ballSvg(play, r) {
  const b = SPORTS[play.sport], k = Math.max(b.ball, r * .44);
  if (b.puck) return `<g transform="rotate(-18)"><path d="M${-k * 1.25} ${-k * .22}V${k * .34}A${k * 1.25} ${k * .62} 0 0 0 ${k * 1.25} ${k * .34}V${-k * .22}" fill="#c98f00" stroke="#1e1036" stroke-width="${k * .2}" stroke-linejoin="round"/><ellipse cy="${-k * .22}" rx="${k * 1.25}" ry="${k * .62}" fill="#f5b400" stroke="#1e1036" stroke-width="${k * .2}"/></g>`;
  if (b.round) { const pt = (a, d) => `${r2(k * d * Math.sin(a * Math.PI / 5))} ${r2(-k * d * Math.cos(a * Math.PI / 5))}`, five = [0, 2, 4, 6, 8]; return `<circle r="${k}" fill="#f5b400" stroke="#1e1036" stroke-width="${k * .2}"/><path d="M${five.map(a => pt(a, .44)).join('L')}Z" fill="#1e1036"/><path d="${five.map(a => `M${pt(a, .4)}L${pt(a, .95)}`).join('')}" stroke="#1e1036" stroke-width="${k * .14}"/>`; }
  return b.ovalBall ? `<ellipse rx="${k * 1.25}" ry="${k * .8}" transform="rotate(-35)" fill="#f5b400" stroke="#1e1036" stroke-width="${k * .22}"/><path d="M${-k * .5} ${k * .36}L${k * .5} ${-k * .36}" stroke="#1e1036" stroke-width="${k * .18}"/>` : `<circle r="${k}" fill="#f5b400" stroke="#1e1036" stroke-width="${k * .22}"/><path d="M${-k} 0H${k}M0 ${-k}V${k}" stroke="#1e1036" stroke-width="${k * .14}"/>`;
}
// Where to draw the ball. It sits at the holder's hand, leaves from the hand and is caught in the hand, with no jumps in between.
const soft = p => { const v = clamp(p, 0, 1); return v * v * (3 - 2 * v); };
export function ballPos(play, c, t, r) {
  const b = ballAt(c, t); if (!b) return null;
  const d = r * .92 * (flip(play) ? -1 : 1), hand = ([x, y], k) => [x + d * k, y + (play.rot ? d : -d) * k], out = ([x, y], k = 1) => ({ x, y, k });
  if (b.hold) { const at = hand(b.at, 1); return out(b.up ? lerp(b.up, at, soft((t - b.t0) * c.dur / .2)) : at); }
  if (!b.fly) return out(b.at);
  const f = b.fly, path = ballCurve(f, r), p = clamp((t - f.t0) / (f.t1 - f.t0), 0, 1), i = Math.min(19, Math.floor(p * 20));
  return out(hand(lerp(path[i], path[i + 1], p * 20 - i), f.close ? 1 : Math.max(1 - soft(p / .25), f.to ? soft((p - .75) / .25) : 0)), 1 + b.h * .55);
}
function mark(m, play, r, col, sel) {
  const at = `data-m="${m.id}"`, ring = sel ? `stroke="#f5b400"` : '';
  if (m.type === 'zone') return `<g ${at}><ellipse cx="${m.x}" cy="${m.y}" rx="${m.w / 2}" ry="${m.h / 2}" fill="${m.col}" fill-opacity=".22" stroke="${m.col}" stroke-width="${r * .13}" stroke-dasharray="${r * .5} ${r * .3}"/>${m.text ? `<text x="${m.x}" y="${m.y}" transform="${up(play, m.x, m.y)}" text-anchor="middle" dominant-baseline="central" font-size="${r * 1.15}" font-weight="700" fill="${col}">${esc(m.text)}</text>` : ''}${sel ? `<ellipse cx="${m.x}" cy="${m.y}" rx="${m.w / 2 + r * .2}" ry="${m.h / 2 + r * .2}" fill="none" ${ring} stroke-width="${r * .15}"/>` : ''}</g>`;
  if (m.type === 'cone') return `<g ${at} transform="translate(${m.x} ${m.y})${turn(play)}"><path d="M0 ${-r * .8}L${r * .65} ${r * .55}H${-r * .65}Z" fill="${m.col}" ${ring || 'stroke="#1e1036"'} stroke-width="${r * .16}" stroke-linejoin="round"/></g>`;
  return `<text ${at} x="${m.x}" y="${m.y}" transform="${up(play, m.x, m.y)}" text-anchor="middle" dominant-baseline="central" font-size="${r * 1.35}" font-weight="700" fill="${readable(m.col, surface(play).floor)}" ${sel ? `text-decoration="underline"` : ''}>${esc(m.text || 'Note')}</text>`;
}

// A moment of the play in pieces: the lines, each player and the ball.
// o: t (moment in the step, 0 to 1), sel (id), group (ids), focus (player id), mini, edit, scale, side (left and right edge), bad (ids to flag), secret (players only), blind (no ring on the defender to watch)
export function layers(play, C, i, o = {}) {
  const c = C[i], s = play.steps[i], sf = surface(play), r = o.mini ? SPORTS[play.sport].r * 1.12 : radius(play, o.scale), t = o.t || 0;
  const ink = readable('#ffffff', sf.floor), gold = readable('#f5b400', sf.floor, 1.5), bad = new Set(o.bad || []);
  const eye = o.mini || o.blind ? null : isRead(play, i) && t >= 1 ? play.steps[i].read : watched(play, i);
  const mine = a => !o.focus || a.pid === o.focus || a.to === o.focus, own = ours(play);
  let marks = '', lines = '', over = '';
  for (const m of [...play.marks, ...s.marks]) marks += mark(m, play, r, ink, o.sel === m.id || !!o.group?.includes(m.id));
  for (const a of s.acts) {
    const ball = isBall(play.sport, a.type), P = play.players.find(p => p.id === a.pid), f = c.flights[a.id];
    const base = readable(P.team === own ? play.off : play.dfn, sf.floor), col = bad.has(a.id) ? '#ff3d5a' : ball ? gold : base;
    const body = ball ? f ? ballLine(f, r, col) : '' : c.acts[a.pid] === a ? moveLine(play, c.tracks[a.pid], a, r, col) : '';
    const glow = o.sel === a.id && !o.mini;
    lines += `<g data-a="${a.id}" class="ln" opacity="${mine(a) ? P.team !== own && !glow && !o.focus ? .7 : 1 : .14}">${glow ? `<path d="${M(ball ? ballCurve(f, r) : c.tracks[a.pid].poly)}" fill="none" stroke="#f5b400" stroke-opacity=".45" stroke-width="${r * .85}" stroke-linecap="round" stroke-linejoin="round"/>` : ''}${body}</g>`;
  }
  // When your team defends, the ones without a line of their own show where they go by themselves.
  if (own === 'd' && c.run) for (const p of play.players) { const l = p.team === own && c.run.path[p.id]; if (l && dist(l[0], l[l.length - 1]) > r * 1.6) lines += `<g class="ln" opacity="${o.focus ? o.focus === p.id ? 1 : .14 : .6}">${drift(l, r, readable(play.off, sf.floor))}</g>`; }
  if (o.edit) for (const p of play.players) if (p.team === own && c.tracks[p.id]) { const e = c.end[p.id]; over += `<circle class="ghost" cx="${r2(e[0])}" cy="${r2(e[1])}" r="${r}" fill="${play.off}" fill-opacity=".14"/>`; }
  const bx = box(play), side = o.side || [bx.x, bx.x + bx.w], fs = o.scale ? Math.max(r * .95, 12 / o.scale) : r * .95, picked = o.focus || (play.players.some(p => p.id === o.sel) ? o.sel : null), names = play.names && !o.mini ? tags(play, c, r, fs, side, eye, picked) : null;
  const toks = [...play.players].sort((a, b) => (a.team === own) - (b.team === own)).map(p => {
    const [x, y] = c.at(p.id, t), k = { id: p.id, x, y, dim: o.focus && o.focus !== p.id && p.id !== eye, svg: token(p, r, play, { ring: o.sel === p.id || o.focus === p.id || o.group?.includes(p.id), eye: p.id === eye }) };
    const n = names?.get(p.id); if (n) { k.name = `<text text-anchor="middle" font-size="${r2(fs)}" font-weight="700" fill="${ink}" stroke="${sf.floor}" stroke-width="${r2(fs * .23)}" paint-order="stroke">${esc(p.name)}</text>`; k.half = n.half; k.lean = n.lean; k.nx = n.lean || slide(play, x, y, n.half, side); k.ny = r2(n.y); k.tight = n.tight; }
    return k;
  });
  crowd(play, toks, r, fs); const b = ballPos(play, c, t, r); return { fs, lines: o.secret ? '' : marks + over + lines, toks, // the quiz keeps the answer to itself
     ball: b && { ...b, svg: ballSvg(play, r) } };
}
// The same thing as one drawing, for thumbnails and downloads.
export function scene(play, C, i, o = {}) {
  const l = layers(play, C, i, o), t = turn(play), b = l.ball;
  return `<g opacity="${o.playing ? .5 : 1}">${l.lines}</g>${l.toks.map(k => `<g transform="translate(${r2(k.x)} ${r2(k.y)})${t}"${k.dim ? ' opacity=".22"' : ''}>${k.svg}${k.name && !k.hide ? `<g transform="translate(${k.nx} ${k.ny})">${k.name}</g>` : ''}</g>`).join('')}${b ? `<g transform="translate(${r2(b.x)} ${r2(b.y)}) scale(${r2(b.k)})${t}">${b.svg}</g>` : ''}`;
}
const half = play => flip(play) ? `rotate(180 ${middle(play).join(' ')})` : '';
export const wrap = (play, inner, attrs = '', back = surface(play).out) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox(play)}" ${/preserveAspect/.test(attrs) ? '' : `preserveAspectRatio="${play.rot ? 'xMaxYMid' : 'xMidYMin'} meet"`} font-family="${FONT}" style="background:${back}" ${attrs}><g ${angle(play) ? `transform="${play.rot ? 'rotate(90) ' : ''}${half(play)}"` : ''}>${inner}</g></svg>`;
export const picture = (play, C, i, o = {}) => wrap(play, field(play) + scene(play, C, i, o), o.attrs || '');
