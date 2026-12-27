// Makes QR codes, following the ISO/IEC 18004 standard: any size up to 177 by 177 squares, mixing plain text with the denser letters-and-numbers mode.
const LEVELS = ['L', 'M', 'Q', 'H'], BITS = { L: 1, M: 0, Q: 3, H: 2 };
// For each size, 1 to 40: how many repair bytes each block has, and how many blocks there are.
const REPAIR = {
  L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
};
const BLOCKS = {
  L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
};
const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const lined = v => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, out = [6]; for (let p = v * 4 + 10; out.length < n; p -= step) out.splice(1, 0, p); return out; }; // where the small squares go
const room = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const k = Math.floor(v / 7) + 2; n -= (25 * k - 10) * k - 55; if (v > 6) n -= 36; } return n; }; // bits a size holds before repair
const holds = (v, l) => (room(v) >> 3) - REPAIR[l][v - 1] * BLOCKS[l][v - 1];

/* ---------- the numbers QR repair codes are made of ---------- */
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 285 : 0); } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; }
const times = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
function repair(data, n) {
  const gen = new Uint8Array(n); gen[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { gen[j] = times(gen[j], root); if (j + 1 < n) gen[j] ^= gen[j + 1]; } root = times(root, 2); }
  const out = new Uint8Array(n); for (const b of data) { const f = b ^ out[0]; out.copyWithin(0, 1); out[n - 1] = 0; for (let i = 0; i < n; i++) out[i] ^= times(gen[i], f); } return out;
}

// Splits the text into a part written as it is and a part that fits the denser mode, which only knows capitals, digits and a few signs.
function parts(text) {
  const m = /[0-9A-Z $%*+\-./:]{12,}$/.exec(text), cut = m ? m.index : text.length, out = []; if (cut) out.push({ mode: 4, bytes: new TextEncoder().encode(text.slice(0, cut)) }); if (m) out.push({ mode: 2, chars: text.slice(cut) }); return out;
}
const count = (s, v) => s.mode === 4 ? v < 10 ? 8 : 16 : v < 10 ? 9 : v < 27 ? 11 : 13;
const need = (list, v) => list.reduce((n, s) => n + 4 + count(s, v) + (s.mode === 4 ? s.bytes.length * 8 : Math.floor(s.chars.length / 2) * 11 + s.chars.length % 2 * 6), 0);

// Gives back { size, dark(x, y) }, or null when the text is too long.
export function qr(text) {
  const list = parts(text); let v = 1; while (v <= 40 && need(list, v) > holds(v, 'L') * 8) v++; if (v > 40) return null;
  let level = 'L'; for (const l of LEVELS) if (need(list, v) <= holds(v, l) * 8) level = l; // the sturdiest level that costs no extra size
  const bits = [], put = (n, k) => { for (let i = k - 1; i >= 0; i--) bits.push(n >>> i & 1); };
  for (const s of list) {
    put(s.mode, 4); put(s.mode === 4 ? s.bytes.length : s.chars.length, count(s, v)); if (s.mode === 4) { for (const b of s.bytes) put(b, 8); continue; }
    for (let i = 0; i < s.chars.length; i += 2) { const a = ALPHA.indexOf(s.chars[i]); if (i + 1 < s.chars.length) put(a * 45 + ALPHA.indexOf(s.chars[i + 1]), 11); else put(a, 6); }
  }
  const cap = holds(v, level) * 8; put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0); const data = []; for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((n, b) => n * 2 + b, 0)); for (let p = 236; data.length < cap / 8; p ^= 253) data.push(p);
  // into blocks, each with its own repair bytes, then woven together
  const nb = BLOCKS[level][v - 1], ne = REPAIR[level][v - 1], all = room(v) >> 3, short = nb - all % nb, len = Math.floor(all / nb), blocks = []; for (let i = 0, k = 0; i < nb; i++) { const n = len - ne + (i < short ? 0 : 1), d = data.slice(k, k + n); k += n; blocks.push({ d, e: repair(d, ne) }); }
  const stream = []; for (let i = 0; i <= len - ne; i++) for (const b of blocks) if (i < b.d.length) stream.push(b.d[i]); for (let i = 0; i < ne; i++) for (const b of blocks) stream.push(b.e[i]);

  const size = v * 4 + 17, grid = Array.from({ length: size }, () => new Uint8Array(size)), fixed = Array.from({ length: size }, () => new Uint8Array(size)), set = (x, y, on) => { grid[y][x] = on ? 1 : 0; fixed[y][x] = 1; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && y >= 0 && x < size && y < size) set(x, y, d !== 2 && d !== 4); }
  const at = lined(v); at.forEach((a, i) => at.forEach((b, j) => { if ((!i && !j) || (!i && j === at.length - 1) || (i === at.length - 1 && !j)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const form = mask => { const d = BITS[level] << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 1335; const f = (d << 10 | r) ^ 21522, bit = i => f >>> i & 1; for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i)); set(8, size - 8, 1); };
  form(0); if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 7973; const f = v << 12 | r; for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, f >>> i & 1); set(b, a, f >>> i & 1); } }
  let k = 0; for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let n = 0; n < size; n++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - n : n; if (!fixed[y][x] && k < stream.length * 8) { grid[y][x] = stream[k >> 3] >>> 7 - (k & 7) & 1; k++; } } }
  // eight patterns can be laid over the code; the one that is easiest to scan wins
  const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[m](x, y) === 0) grid[y][x] ^= 1; };
  let best = 0, low = Infinity; for (let m = 0; m < 8; m++) { flip(m); form(m); const c = cost(grid, size); if (c < low) { low = c; best = m; } flip(m); } flip(best); form(best);
  return { size, level, version: v, dark: (x, y) => grid[y]?.[x] === 1 };
}
function cost(g, n) {
  let c = 0, black = 0; const line = get => { let run = 0, was = -1, bits = 0; for (let i = 0; i < n; i++) { const b = get(i); if (b === was) { run++; if (run === 5) c += 3; else if (run > 5) c++; } else { run = 1; was = b; } bits = (bits << 1 | b) & 2047; if (i >= 10 && (bits === 1488 || bits === 93)) c += 40; } };
  for (let y = 0; y < n; y++) { line(x => g[y][x]); line(x => g[x][y]); } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { black += g[y][x]; if (x && y && g[y][x] === g[y - 1][x] && g[y][x] === g[y][x - 1] && g[y][x] === g[y - 1][x - 1]) c += 3; }
  return c + Math.floor(Math.abs(black * 20 - n * n * 10) / (n * n)) * 10;
}
// As a drawing: black on white with the empty edge a scanner needs around it.
export function qrSvg(code, attrs = '') {
  const n = code.size, edge = 4; let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.dark(x, y)) { let w = 1; while (code.dark(x + w, y)) w++; d += `M${x + edge} ${y + edge}h${w}v1h-${w}z`; x += w; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + edge * 2} ${n + edge * 2}" shape-rendering="crispEdges" ${attrs}><path fill="#fff" d="M0 0h${n + edge * 2}v${n + edge * 2}H0z"/><path fill="#1e1036" d="${d}"/></svg>`;
}
// On a canvas, w wide with its white edge. Every square is a whole number of dots, so a printer keeps them sharp.
export function drawQr(ctx, code, x, y, w) {
  const n = code.size + 8, k = Math.max(1, Math.floor(w / n)), off = Math.round((w - k * n) / 2); ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, w); ctx.fillStyle = '#1e1036';
  for (let j = 0; j < code.size; j++) for (let i = 0; i < code.size; i++) if (code.dark(i, j)) ctx.fillRect(x + off + (i + 4) * k, y + off + (j + 4) * k, k, k);
}
