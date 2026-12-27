// Printing: a playbook with one, two or four plays on a page, or cards cut to fit a wristband. Everything is drawn here and saved as a PDF.
import { SPORTS } from './sports.js';
import { compute, stepName, whenText } from './engine.js';
import { box, picture } from './draw.js';
import { ICON } from './icons.js';
import { drawQr, qr } from './qr.js';
import { toCode } from './codes.js';
import { acts, calls, chosen, find, grouped, kindOf, pick, rows, setCalls } from './calls.js';
import { pdf, printOut } from './pdf.js';
import * as store from './store.js';
import { esc } from './util.js';

const INK = '#1e1036', GRAPE = '#7b3fe4', SOFT = '#6f6590', LINE = '#cfc4ea', PALE = '#efe9fb', BODY = 'Figtree, Arial, Helvetica, sans-serif', DISPLAY = '"Big Shoulders Display", Arial, sans-serif';
const PAPER = { letter: { name: 'Letter', w: 8.5, h: 11 }, a4: { name: 'A4', w: 8.27, h: 11.69 } };
// Card sizes, in inches, for the wristbands teams really buy.
const CARDS = { adult: { name: 'Adult, 5 x 3 in', w: 5, h: 3 }, teen: { name: 'Teen, 5 x 2.75 in', w: 5, h: 2.75 }, youth: { name: 'Youth, 3.75 x 2.25 in', w: 3.75, h: 2.25 }, small: { name: 'Youth, 3.5 x 2.75 in', w: 3.5, h: 2.75 } };
const START = { what: 'pages', per: 1, paper: 'letter', tips: true, code: !store.hosted, list: true, title: '', card: 'adult', show: 'names', copies: 1 };

export default kit => {
  const { $, S, paint, sports, toast, busy } = kit; let el, o = { ...START, ...store.recall('print', {}) }, run = 0, made = [];
  const save = () => store.remember('print', o), list = () => calls(S.sport), fonts = () => Promise.all(['800 40px "Big Shoulders Display"', '700 30px Figtree', '600 30px Figtree', '400 30px Figtree'].map(f => document.fonts.load(f))).catch(() => {});

  /* ---------- drawing ---------- */
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); const x = c.getContext('2d', { alpha: false, willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return [c, x]; };
  const text = (x, t, X, Y, font, col = INK, align = 'left') => { x.font = font; x.fillStyle = col; x.textAlign = align; x.fillText(t, X, Y); x.textAlign = 'left'; };
  const fit = (x, t, w, size, font, min = 12) => { do x.font = font(size); while (x.measureText(t).width > w && --size > min); return size; };
  const round = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  const disc = (x, n, X, Y, r) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = GRAPE; x.fill(); text(x, String(n), X, Y + r * .4, `700 ${Math.round(r * (String(n).length > 1 ? 1 : 1.15))}px ${BODY}`, '#fff', 'center'); };
  // One step on white, with players drawn big enough to read at the size it is printed.
  const step = async (p, C, i, w, h, dpi) => { const b = box(p); return store.image(picture(p, C, i, { scale: w / b.w * 96 / dpi, attrs: `width="${Math.ceil(w)}" height="${Math.ceil(h)}"` })); };

  // One play in a box on the page: its name and code, every step with its words, and what to coach. Pictures are as big as they can be with everything still fitting.
  async function drawPlay(x, play, n, R, dpi, links) {
    const p = { ...play, surface: 'white' }, C = compute(p), b = box(p), asp = b.h / b.w, k = dpi / 200, full = o.per === 1, gap = (full ? 30 : 22) * k, tips = o.tips ? play.tips : [];
    let top = R.y, left = R.w; const url = store.site + '#play=' + await toCode(play, true), code = o.code && qr(url), q = Math.min(R.w * .26, (full ? 240 : o.per === 2 ? 200 : 170) * k);
    if (code && q / code.size / dpi * 25.4 > .3) { drawQr(x, code, R.x + R.w - q, top - 10 * k, q); links.push({ x: R.x + R.w - q, y: top, w: q, h: q, url }); left -= q + gap; } // squares under 0.3 mm do not scan well
    const big = (full ? 78 : o.per === 2 ? 60 : 46) * k, r = big * .42; if (n) disc(x, n, R.x + r, top + big * .46, r); const nx = R.x + (n ? r * 2 + 14 * k : 0), size = fit(x, play.name, left - (nx - R.x), big, s => `800 ${s}px ${DISPLAY}`); text(x, play.name, nx, top + big * .78, `800 ${size}px ${DISPLAY}`);
    const sub = Math.max(20, (full ? 28 : 22) * k); text(x, `${SPORTS[play.sport].name}, ${kindOf(play)[0].toLowerCase() + kindOf(play).slice(1)}`, R.x, top + big + sub * 1.1, `600 ${sub}px ${BODY}`, GRAPE); top += Math.max(big + sub * 1.9, left < R.w ? q - 4 * k : 0);
    const tf = (full ? 26 : 21) * k, tip = tips.map(t => { x.font = `400 ${tf}px ${BODY}`; return store.lines(x, t, (R.w - (full ? gap : 0)) / (full ? 2 : 1) - 30 * k); }), rowsT = full ? tip.reduce((m, l, i) => { const q = i >> 1; m[q] = Math.max(m[q] || 0, l.length); return m; }, []) : tip.map(l => l.length), tall = tip.length ? tf * 1.9 + rowsT.reduce((a, l) => a + l * tf * 1.32 + tf * .3, 0) : 0, H = R.y + R.h - top - tall - gap * .4;
    let best = null; for (let fs = (full ? 27 : 23) * k; fs >= 17 * k; fs -= 2 * k) {
      for (let cols = 1; cols <= Math.min(full ? 4 : 5, p.steps.length); cols++) {
        const w = (R.w - gap * (cols - 1)) / cols, cells = p.steps.map((s, i) => { x.font = `700 ${fs}px ${BODY}`; const head = store.lines(x, [stepName(p, i), whenText(p, C, i)].filter(Boolean).join('. '), w); x.font = `400 ${fs}px ${BODY}`; return { head, words: s.note ? store.lines(x, s.note, w) : [] }; }), high = []; cells.forEach((c, i) => { const q = Math.floor(i / cols); high[q] = Math.max(high[q] || 0, (c.head.length + c.words.length) * fs * 1.3 + fs * .5); });
        const free = (H - high.reduce((a, v) => a + v + gap * .7, 0)) / high.length, ph = Math.min(w * asp, free); if (ph > 70 * k && (!best || ph * (ph / asp) > best.ph * best.pw * 1.05)) best = { fs, cols, w, cells, high, ph, pw: ph / asp };
      } if (best && best.ph > (full ? 330 : 210) * k) break;
    }
    if (best) for (const [i, c] of best.cells.entries()) {
      const { fs, cols, w, high, ph, pw } = best, q = Math.floor(i / cols), X = R.x + (i % cols) * (w + gap), Y = top + high.slice(0, q).reduce((a, v) => a + v + ph + gap * .7, 0), mid = X + (w - pw) / 2;
      x.drawImage(await step(p, C, i, pw, ph, dpi), mid, Y, pw, ph); x.strokeStyle = LINE; x.lineWidth = 2 * k; x.strokeRect(mid, Y, pw, ph); let y = Y + ph + fs * 1.15; for (const l of c.head) { text(x, l, X, y, `700 ${fs}px ${BODY}`, GRAPE); y += fs * 1.3; } for (const l of c.words) { text(x, l, X, y, `400 ${fs}px ${BODY}`); y += fs * 1.3; }
    }
    if (tip.length) { // coaching points along the bottom
      let y = R.y + R.h - tall + tf; text(x, 'Coach these', R.x, y, `700 ${tf}px ${BODY}`, GRAPE); y += tf * 1.45; const tw = (R.w - gap) / 2; tip.forEach((l, i) => { const X = R.x + (full && i % 2 ? tw + gap : 0); x.beginPath(); x.arc(X + 8 * k, y - tf * .32, 5 * k, 0, 7); x.fillStyle = GRAPE; x.fill(); l.forEach((s, m) => text(x, s, X + 26 * k, y + m * tf * 1.32, `400 ${tf}px ${BODY}`)); if (!full || i % 2) y += rowsT[full ? i >> 1 : i] * tf * 1.32 + tf * .3; });
    }
  }
  // Numbered names in columns under their situation, in the biggest letters that fit.
  function drawNames(x, plays, R, dpi, max, from = 0) {
    const items = grouped(plays).flatMap(([h, l]) => [{ h }, ...l]), k = dpi / 300; let best = null;
    for (let fs = max * k; fs >= 17 * k && !best; fs -= k) for (let cols = 1; cols <= 4 && !best; cols++) {
      const gap = fs * .7, w = (R.w - gap * (cols - 1)) / cols, num = fs * 1.95, out = [[]]; let y = 0, ok = true; x.font = `700 ${fs}px ${BODY}`;
      for (const [i, it] of items.entries()) { const words = it.h ? store.lines(x, it.h, w - fs) : store.lines(x, it.p.name, w - num); if (words.length > (it.h ? 1 : 2) || words.some(l => x.measureText(l).width > w - (it.h ? fs * .6 : num))) { ok = false; break; } const hi = it.h ? fs * 1.65 : words.length * fs * 1.16 + fs * .5, need = it.h && items[i + 1] ? hi + fs * 1.7 : hi; if (y + need > R.h) { out.push([]); y = 0; } out.at(-1).push({ ...it, words, hi, y }); y += hi; }
      if (ok && out.length <= cols) best = { fs, w, gap, num, out };
    }
    if (!best) return false; const { fs, w, gap, num, out } = best;
    out.forEach((l, c) => l.forEach(it => { const X = R.x + c * (w + gap), Y = R.y + it.y; if (it.h) { x.fillStyle = GRAPE; round(x, X, Y + fs * .12, w, fs * 1.4, fs * .3); x.fill(); text(x, it.words[0], X + fs * .5, Y + fs * 1.16, `700 ${fs}px ${BODY}`, '#fff'); return; } text(x, String(it.n + from), X + num * .78, Y + fs * 1.18, `800 ${fs * 1.08}px ${BODY}`, GRAPE, 'right'); it.words.forEach((s, m) => text(x, s, X + num, Y + fs * 1.18 + m * fs * 1.16, `700 ${fs}px ${BODY}`)); x.fillStyle = LINE; x.fillRect(X, Y + it.hi - fs * .06, w, Math.max(1, fs * .04)); })); return true;
  }
  async function drawPics(x, plays, from, R, dpi, cols, rowsN) {
    const g = .06 * dpi, w = (R.w - g * (cols - 1)) / cols, h = (R.h - g * (rowsN - 1)) / rowsN, fs = .115 * dpi;
    for (const [i, play] of plays.entries()) {
      const X = R.x + (i % cols) * (w + g), Y = R.y + Math.floor(i / cols) * (h + g), p = { ...play, surface: 'white' }, C = compute(p), b = box(p), at = p.steps.reduce((m, s, k) => s.acts.length > p.steps[m].acts.length ? k : m, 0), ih = h - fs * 1.7, k = Math.min(w / b.w, ih / b.h);
      x.fillStyle = GRAPE; round(x, X, Y, w, fs * 1.6, fs * .3); x.fill(); const t = `${from + i + 1}  ${play.name}`, s = fit(x, t, w - fs * .7, fs, z => `700 ${z}px ${BODY}`, 18); text(x, t, X + fs * .35, Y + fs * .8 + s * .36, `700 ${s}px ${BODY}`, '#fff');
      x.drawImage(await step(p, C, at, b.w * k, b.h * k, dpi), X + (w - b.w * k) / 2, Y + fs * 1.7 + (ih - b.h * k) / 2, b.w * k, b.h * k);
    }
  }

  /* ---------- pages ---------- */
  const foot = (x, W, H, D, n, of) => { const y = H - .3 * D, f = `600 ${.1 * D}px ${BODY}`; text(x, "What's the call?", .5 * D, y, f, SOFT); if (o.title) text(x, o.title, W / 2, y, f, SOFT, 'center'); text(x, `${n} of ${of}`, W - .5 * D, y, f, SOFT, 'right'); };
  async function* book(plays) {
    const D = 200, P = PAPER[o.paper], W = P.w * D, H = P.h * D, m = .5 * D, iw = W - 2 * m, ih = H - 2 * m, front = o.list && plays.length > 1, of = Math.ceil(plays.length / o.per) + (front ? 1 : 0); let n = 0;
    if (front) { const [c, x] = canvas(W, H), s = fit(x, o.title || 'Playbook', iw, 120, z => `800 ${z}px ${DISPLAY}`); text(x, o.title || 'Playbook', m, m + 92, `800 ${s}px ${DISPLAY}`); text(x, `${SPORTS[S.sport].name}, ${plays.length} plays`, m, m + 146, `600 30px ${BODY}`, GRAPE); drawNames(x, plays, { x: m, y: m + 190, w: iw, h: ih - 240 }, D, 54); foot(x, W, H, D, ++n, of); yield { canvas: c, w: P.w * 72, h: P.h * 72, links: [] }; }
    for (let i = 0; i < plays.length; i += o.per) {
      const [c, x] = canvas(W, H), links = [], g = .3 * D, cols = o.per === 4 ? 2 : 1, rowsN = o.per === 1 ? 1 : 2, w = (iw - g * (cols - 1)) / cols, h = (ih - .1 * D - g * (rowsN - 1)) / rowsN;
      for (const [k, p] of plays.slice(i, i + o.per).entries()) await drawPlay(x, p, i + k + 1, { x: m + (k % cols) * (w + g), y: m + Math.floor(k / cols) * (h + g), w, h }, D, links);
      x.fillStyle = LINE; if (rowsN > 1 && plays.length > i + cols) x.fillRect(m, m + h + g / 2, iw, 2); if (cols > 1 && plays.length > i + 1) x.fillRect(m + w + g / 2, m, 2, h * (plays.length > i + 2 ? 2 : 1) + (plays.length > i + 2 ? g : 0)); foot(x, W, H, D, ++n, of); yield { canvas: c, w: P.w * 72, h: P.h * 72, links };
    }
  }
  async function* cards(plays) {
    const D = 300, P = PAPER[o.paper], K = CARDS[o.card], m = .4, ways = [[P.w, P.h], [P.h, P.w]].map(([w, h]) => ({ w, h, c: Math.floor((w - 2 * m + .1) / (K.w + .1)), r: Math.floor((h - 2 * m - .25 + .1) / (K.h + .1)) })), G = ways.sort((a, b) => b.c * b.r - a.c * a.r)[0], pad = .1 * D, inner = { w: K.w * D - pad * 2, h: K.h * D - pad * 2 }, set = [];
    if (o.show === 'names') { // as few cards as will hold every name in letters that can be read on a wrist
      const [, t] = canvas(10, 10); let parts = 1; while (parts < 9) { const n = Math.ceil(plays.length / parts); if (chunk(plays, n).every(l => drawNames(t, l, { x: 0, y: 0, ...inner }, D, 60))) break; parts++; } const n = Math.ceil(plays.length / parts); chunk(plays, n).forEach((l, i) => set.push({ l, from: i * n }));
    } else { const n = K.w > 4 ? 6 : 4; chunk(plays, n).forEach((l, i) => set.push({ l, from: i * n })); }
    const all = Array.from({ length: o.copies }, () => set).flat(), each = G.c * G.r, of = Math.ceil(all.length / each), gw = G.c * K.w + (G.c - 1) * .1, gh = G.r * K.h + (G.r - 1) * .1, x0 = (G.w - gw) / 2, y0 = m, ready = new Map();
    for (let n = 0; n < of; n++) {
      const [c, x] = canvas(G.w * D, G.h * D);
      for (const [i, s] of all.slice(n * each, (n + 1) * each).entries()) {
        const X = (x0 + (i % G.c) * (K.w + .1)) * D, Y = (y0 + Math.floor(i / G.c) * (K.h + .1)) * D; if (!ready.has(s)) { const [cc, cx] = canvas(K.w * D, K.h * D), R = { x: pad, y: pad, ...inner }; if (o.show === 'names') drawNames(cx, s.l, R, D, 60, s.from); else await drawPics(cx, s.l, s.from, R, D, K.w > 4 ? 3 : 2, 2); ready.set(s, cc); }
        x.drawImage(ready.get(s), X, Y); x.strokeStyle = SOFT; x.lineWidth = 3; x.setLineDash([18, 12]); x.strokeRect(X, Y, K.w * D, K.h * D); x.setLineDash([]);
      }
      text(x, `${K.name}. Print at actual size (100%), then cut along the lines.`, x0 * D, (G.h - .22) * D, `600 34px ${BODY}`, SOFT); yield { canvas: c, w: G.w * 72, h: G.h * 72, links: [] };
    }
  }
  const chunk = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, (i + 1) * n));

  /* ---------- the page ---------- */
  const seg = (k, opts, v = o[k]) => `<div class="seg" role="group">${opts.map(([v2, n]) => `<button data-act="p-set" data-k="${k}" data-v="${v2}" aria-pressed="${String(v2) === String(v)}">${n}</button>`).join('')}</div>`, tog = (k, n) => `<label class="tog"><span>${n}</span><input type="checkbox" data-act="p-tog" data-v="${k}" ${o[k] ? 'checked' : ''}></label>`, menu = (id, opts, v) => `<select id="${id}">${Object.entries(opts).map(([k, n]) => `<option value="${k}" ${k === String(v) ? 'selected' : ''}>${n.name || n}</option>`).join('')}</select>`;
  function draw() {
    const l = list(), pages = o.what === 'pages'; paint(el, `<div class="wrap pg"><div class="ph"><h1>Playbook</h1><p>Print your plays, or cards for a wristband.</p></div>${sports('', S.sport)}
      <div class="book"><div class="bookset"><section class="card">${seg('what', [['pages', 'Playbook pages'], ['cards', 'Wristband cards']])}
          ${pages ? `<div class="field"><span>Plays on a page</span>${seg('per', [[1, '1'], [2, '2'], [4, '4']])}</div><label class="field"><span>Title</span><input type="text" id="p-title" maxlength="40" value="${esc(o.title)}" placeholder="Our playbook" autocomplete="off"></label><div>${tog('tips', 'Coaching points')}${tog('code', 'QR code for each play')}${tog('list', 'List of plays at the front')}</div>`
            : `<label class="field"><span>Card size</span>${menu('p-card', CARDS, o.card)}</label><div class="field"><span>On the card</span>${seg('show', [['names', 'Names'], ['pics', 'Pictures']])}</div><label class="field"><span>Copies</span>${menu('p-copies', Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, i ? `${i + 1} of each card` : '1 of each card'])), o.copies)}</label>`}
          <div class="field"><span>Paper</span>${seg('paper', [['letter', 'Letter'], ['a4', 'A4']])}</div>
          <div class="${store.hosted ? '' : 'two'}"><button class="btn gold tall ${store.hosted ? 'wide' : ''}" data-act="p-pdf" ${l.length ? '' : 'disabled'}>Save PDF</button>${store.hosted ? '' : `<button class="btn quiet tall" data-act="p-print" ${l.length ? '' : 'disabled'}>Print</button>`}</div></section>
        <section class="card"><div class="sech"><h3 aria-level="2">Plays</h3><button class="btn sm" data-act="p-pick">${l.length ? 'Change plays' : 'Pick plays'}</button></div>${l.length ? `<div class="crows">${rows(l, kit)}</div>` : '<p class="muted">Nothing on the sheet yet. Pick plays from the library or your own.</p>'}<p class="muted small">Game day uses the same plays and numbers.</p></section></div>
        <div class="bookview"><p id="p-count" class="muted" role="status"></p><div id="p-pages" class="sheets" data-keep></div></div></div></div>`, 'print'); preview();
  }
  // Pages appear one after another as they are drawn. Changing something starts them again.
  let soon; function preview() { clearTimeout(soon); const me = ++run; soon = setTimeout(async () => { const plays = list(), into = $('#p-pages'), out = []; if (!plays.length) { made = []; into.replaceChildren(); $('#p-count').textContent = ''; return; } await fonts(); if (me !== run) return; into.classList.add('wait'); try { for await (const p of o.what === 'pages' ? book(plays) : cards(plays)) { if (me !== run || !into.isConnected) return; if (!out.length) into.classList.remove('wait'); p.canvas.className = 'sheet'; const old = into.children[out.length]; if (old) old.replaceWith(p.canvas); else into.append(p.canvas); out.push(p); $('#p-count').textContent = `${out.length} page${out.length > 1 ? 's' : ''}`; await new Promise(r => setTimeout(r)); } while (into.children.length > out.length) into.lastChild.remove(); made = out; made.for = me; } catch (e) { into.classList.remove('wait'); if (me === run) toast('One of the pages did not draw. Try again.'); } }, 120); }
  const ready = async () => { for (let i = 0; i < 600 && made.for !== run; i++) await new Promise(r => setTimeout(r, 50)); if (made.for !== run) throw new Error('The pages are still being drawn. Try again in a moment.'); return made; };
  const title = () => o.what === 'cards' ? `${SPORTS[S.sport].name} wristbands` : o.title || `${SPORTS[S.sport].name} playbook`;
  addEventListener('change', e => { const { id, value } = e.target; if (id === 'p-card') { o.card = value; save(); draw(); } if (id === 'p-copies') { o.copies = +value; save(); draw(); } });
  addEventListener('input', e => { if (e.target.id === 'p-title') { o.title = e.target.value.trim(); save(); preview(); } });
  return {
    // arg.add: a play to print on its own, from the Share window
    open(box, arg) { el = box; if (arg?.add) { const p = find(arg.add); if (p) { S.sport = p.sport; const l = chosen(p.sport) ? calls(p.sport) : []; if (!l.some(q => q.id === p.id)) setCalls(p.sport, [...l, p]); } } draw(); }, leave() { run++; clearTimeout(soon); }, sport: draw, again: draw,
    act: {
      ...acts(kit), 'p-pick': () => pick(kit, S.sport), 'p-set': b => { const { k, v } = b.dataset; o[k] = k === 'per' ? +v : v; save(); draw(); }, 'p-tog': b => { o[b.dataset.v] = b.checked; save(); draw(); },
      'p-pdf': b => busy(b, async () => { b.textContent = 'Making it'; const l = await ready(); await store.saveFile(store.fileName(title(), 'pdf'), await pdf(l, title())); }), 'p-print': b => busy(b, async () => printOut(await ready())),
    },
  };
};
