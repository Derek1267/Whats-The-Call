// Squeezes a whole play into a short code, for links and QR codes, and opens it again.
import { SPORTS } from './sports.js';
import { FINE, clean } from './engine.js';
import { LIBRARY, library } from './plays.js';
import { uid } from './util.js';

// Words that plays use a lot are written as one or two bytes. Only ever add to the end, or links people already sent stop working.
const WORDS = 'pass|half|full|2|3|4|5|1|shot|7|own|6|9|8|11|10|dribble|screen|run|decoy|carry|red|basketball|rugby|football|hockey|soccer|C|LD|12|13|14|15|RD|kick|LW|box|flag|cut|lob|route|motion|block|hand|snap|skate|dump|cross|RW|E|CB|rush|mid|nine|small|purple|real|white|#ffffff|#ff6b7d|#a884ff|#7b3fe4|#f5b400|#ff7a3d|#3ecf8e|#4db8ff|#2356d8|#1e1036|X|Y|Z|QB|G|none|Against man|LT|LG|RG|RT|T|N|W|M|FS|SS|empty|Open play|Pass|Attack|man|H|RB|Set piece|Run|S|two|Inbounds|Flag|NB|Rush|Breakout|seven|five|FB|TB|Kicks|In the zone|Power play|Corners|Free kicks|z23|z32|z122|box1|z131|line|ten|up|mirror|d43|d34|nickel|dime|d44|d52|d62|cov2|flag23|zone|dia|one|face|bo|f122|f212|trap|b442|b433|b451|same|press|cz|cm|wall|four|horns|high|low14|twobig|stack|side|break3|three|ruck|ruckL|scrum|lineout|scrumM|scrumR|line7|lineoutR|tap|sevens|sev3|spread|trips|iform|ace|pistol|wide5|tripsL|bunch|bunchL|pro|twinsI|twinsR|wingt|bone|dtight|goal|seven3|flagT|flagTL|flagB|flagBL|flagI|flagS|flag0|cycle|cycleL|umb|p131|over|overL|faceR|faceL|fc122|fc212|rush3|rush2|centre|regroup|out|outR|setup|dfaceL|dfaceR|ot|att|att442|cornR|cornL|fkC|fkR|fkL|throwR|throwL|goalk|f433|f442|f4231|f352|n323|n332|s231|s321|d121|d22|small0|Fast break|Against a zone|Sevens|Face-off|Forecheck|Throw-ins|Build-up|Small-sided|slide|closeout|boxout|tackle|jackal|drop|cover|check|lane|sevm|sevl|sevt|sevk|recv|break5|inb|back3|p1211|p221|track|Against a press|Man to man|Zone|Screens|Rebounds|Press|Counter|Kick-off|Overtime|Penalty kill'.split('|');
const MARKS = ['zone', 'text', 'cone'], VERSION = 1;

class Writer {
  bytes = [];
  num(v) { v = Math.max(0, Math.round(v)); while (v > 127) { this.bytes.push(v & 127 | 128); v = Math.floor(v / 128); } this.bytes.push(v); }
  both(v) { this.num(v < 0 ? -v * 2 - 1 : v * 2); } // above or below zero
  text(t) { t = String(t ?? ''); if (!t) { this.num(0); return; } const k = WORDS.indexOf(t); if (k >= 0) { this.num(k + 2); return; } const u = new TextEncoder().encode(t); this.num(1); this.num(u.length); for (const b of u) this.bytes.push(b); }
}
class Reader {
  at = 0;
  constructor(bytes) { this.bytes = bytes; }
  num() { let v = 0, k = 1; for (;;) { const b = this.bytes[this.at++]; if (b === undefined) throw new Error('Not a play'); v += (b & 127) * k; if (b < 128) return v; k *= 128; } }
  both() { const v = this.num(); return v % 2 ? -(v + 1) / 2 : v / 2; }
  text() { const k = this.num(); if (!k) return ''; if (k > 1) return WORDS[k - 2] ?? ''; const n = this.num(), u = this.bytes.subarray(this.at, this.at += n); if (u.length < n) throw new Error('Not a play'); return new TextDecoder().decode(u); }
  list(max, f) { const n = this.num(); if (n > max) throw new Error('Not a play'); return Array.from({ length: n }, (_, i) => f(i)); }
}

function pack(p, light) {
  const o = new Writer(), q = FINE[p.sport], whole = v => Math.round(v / q), index = new Map(p.players.map((m, i) => [m.id, i])), types = [...new Set(p.steps.flatMap(s => s.acts.map(a => a.type)))];
  const spot = (x, y, from) => { const to = [whole(x), whole(y)]; o.both(to[0] - from[0]); o.both(to[1] - from[1]); return to; };
  const mark = m => { o.num(MARKS.indexOf(m.type)); spot(m.x, m.y, [0, 0]); if (m.type === 'zone') { o.num(whole(m.w)); o.num(whole(m.h)); } o.text(m.type === 'cone' ? '' : m.text); o.text(m.col); };
  o.num(VERSION); [p.sport, p.view, p.name, p.form, p.def, p.kind, p.surface, p.off, p.dfn].forEach(t => o.text(t)); o.num((p.rot ? 1 : 0) + (p.names ? 2 : 0) + (p.follow ? 4 : 0) + (p.react ? 0 : 8) + (p.side === 'd' ? 16 : 0));
  const tips = light ? [] : p.tips; o.num(tips.length); tips.forEach(t => o.text(t));
  const last = []; let from = [0, 0]; o.num(p.players.length); for (const m of p.players) { o.num((m.team === 'd' ? 1 : 0) + (m.name ? 2 : 0) + (m.job ? 4 : 0)); o.text(m.l); if (m.name) o.text(m.name); if (m.job) o.text(m.job); last.push(from = spot(m.x, m.y, from)); }
  o.num(p.ball ? index.get(p.ball) + 2 : p.ballAt ? 1 : 0); if (!p.ball && p.ballAt) spot(...p.ballAt, [0, 0]);
  o.num(types.length); types.forEach(t => o.text(t)); o.num(p.marks.length); p.marks.forEach(mark); o.num(p.steps.length);
  p.steps.forEach((s, i) => {
    o.num(i ? i - p.steps.findIndex(x => x.id === s.prev) : 0); o.num(s.dur * 20); o.num(s.read ? index.get(s.read) + 1 : 0); o.text(s.when); o.text(s.note); o.num(s.acts.length);
    for (const a of s.acts) { // each point is written as the way from the point before it
      const ball = SPORTS[p.sport].acts[a.type].ball, timed = a.t0 == null ? 0 : a.t0 === 0 && a.t1 === 1 ? 1 : 2, who = index.get(a.pid), pts = a.pts || [];
      o.num(types.indexOf(a.type) + (a.curve ? 16 : 0) + timed * 32); o.num(who); o.num(a.to ? index.get(a.to) + 1 : 0); o.num(pts.length); let at = last[who]; for (const t of pts) at = spot(t[0], t[1], at); if (pts.length && !ball) last[who] = at; if (timed === 2) { o.num(a.t0 * 100); o.num(a.t1 * 100); }
    }
    o.num(s.marks.length); s.marks.forEach(mark);
  });
  return new Uint8Array(o.bytes);
}
function unpack(bytes) {
  const r = new Reader(bytes); if (r.num() !== VERSION) throw new Error('This code is from a newer version of the site.');
  const [sport, view, name, form, def, kind, surface, off, dfn] = Array.from({ length: 9 }, () => r.text()), q = FINE[sport]; if (!q) throw new Error('Not a play');
  const flags = r.num(), part = v => Math.round(v * q * 100) / 100, spot = from => [from[0] + r.both(), from[1] + r.both()], real = s => s.map(part), tips = r.list(6, () => r.text());
  const mark = () => { const type = MARKS[r.num()], [x, y] = real(spot([0, 0])), size = type === 'zone' ? { w: part(r.num()), h: part(r.num()) } : {}; return { id: uid(), type, x, y, ...size, text: r.text(), col: r.text() }; };
  const last = [], seen = {}; let from = [0, 0]; const players = r.list(40, () => {
    const f = r.num(), team = f & 1 ? 'd' : 'o', l = r.text(), m = { team, l, name: f & 2 ? r.text() : '', job: f & 4 ? r.text() : '' }; last.push(from = spot(from)); [m.x, m.y] = real(from);
    let id = /^[a-z0-9]{1,3}$/i.test(l) ? team + l : uid(); if (seen[id]) id += '_' + ++seen[id]; else seen[id] = 1; return { ...m, id };
  });
  const b = r.num(), ballAt = b === 1 ? real(spot([0, 0])) : null, types = r.list(16, () => r.text()), marks = r.list(40, mark), steps = [];
  r.list(40, i => {
    const s = { id: uid(), prev: i ? steps[i - r.num()]?.id : (r.num(), null), dur: r.num() / 20 }, read = r.num(); Object.assign(s, { read: players[read - 1]?.id || null, when: r.text(), note: r.text() }); steps.push(s);
    s.acts = r.list(80, () => {
      const f = r.num(), who = r.num(), to = r.num(), type = types[f & 15], timed = f >> 5, a = { id: uid(), type, pid: players[who]?.id, curve: !!(f & 16) }; if (to) a.to = players[to - 1]?.id;
      let at = last[who]; const pts = r.list(60, () => { at = spot(at); return real(at); }); if (pts.length) { a.pts = pts; if (!SPORTS[sport].acts[type]?.ball) last[who] = at; } [a.t0, a.t1] = timed === 2 ? [r.num() / 100, r.num() / 100] : timed ? [0, 1] : [null, null]; return a;
    });
    s.marks = r.list(40, mark);
  });
  return clean({ sport, view, name, form, def, kind, surface, off, dfn, rot: flags & 1, names: !!(flags & 2), follow: !!(flags & 4), react: !(flags & 8), side: flags & 16 ? 'd' : 'o', tips, players, ball: b > 1 ? players[b - 2]?.id : null, ballAt, marks, steps, at: Date.now() });
}

/* ---------- bytes as text ---------- */
const pipe = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
const small = async u => { const d = await pipe(u, new CompressionStream('deflate-raw')), z = d.length < u.length; return new Uint8Array([z ? 1 : 0, ...(z ? d : u)]); };
const big = u => u[0] ? pipe(u.subarray(1), new DecompressionStream('deflate-raw')) : u.subarray(1);
const b64 = u => btoa(Array.from(u, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// The characters a QR code can hold in the least space, without the ones a web address cannot have. Two bytes become three characters.
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-./:';
const b43 = u => { let s = ''; for (let i = 0; i < u.length; i += 2) { let v = i + 1 < u.length ? u[i] * 256 + u[i + 1] : u[i]; for (let k = i + 1 < u.length ? 3 : 2; k; k--) { s += ABC[v % 43]; v = Math.floor(v / 43); } } return s; };
const un43 = s => { const out = []; for (let i = 0; i < s.length; i += 3) { const c = [...s.slice(i, i + 3)].map(x => ABC.indexOf(x)); if (c.includes(-1)) throw new Error('Not a play'); const v = c.reduceRight((n, x) => n * 43 + x, 0); if (c.length === 3) out.push(v >> 8 & 255, v & 255); else out.push(v & 255); } return new Uint8Array(out); };

const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
// A play straight from the library only needs its name.
const fromLibrary = p => { const e = LIBRARY.find(e => e.id === p.id); if (e) return e; const u = pack(p); return LIBRARY.find(e => e.sport === p.sport && e.name === p.name && same(u, pack(e.play))); };
// The code for a play. For a QR code it is written in the characters that take the least room, and leaves out the coaching points.
export async function toCode(p, qr) {
  await library().catch(() => {}); const e = fromLibrary(p); if (e) return 'lib.' + e.id.slice(6); const u = await small(pack(p, qr)); return qr ? 'Q1.' + b43(u) : 'c1.' + b64(u);
}
// Opens a link, a code, or an older code from before they were short.
export async function fromCode(text) {
  const code = String(text).trim().replace(/^.*[#&]play=/s, '').split('&')[0]; if (!code || code.length > 60000) throw new Error('Not a play');
  if (code.startsWith('lib.')) { await library(); const e = LIBRARY.find(e => e.id === 'ready_' + code.slice(4)); if (!e) throw new Error('Not a play'); return e.play; }
  if (code.startsWith('c1.')) return unpack(await big(un64(code.slice(3)))); if (code.startsWith('Q1.')) return unpack(await big(un43(code.slice(3))));
  return clean(JSON.parse(new TextDecoder().decode(await pipe(un64(code), new DecompressionStream('deflate-raw')))));
}
// Who a link is for: "#me=RW&play=..." opens on that player's own job.
export const forWho = text => { const m = /[&#]me=([^&]*)/.exec(String(text)); if (!m) return ''; try { return decodeURIComponent(m[1]).slice(0, 3); } catch { return ''; } };
