// Saving in this browser, sharing by link or code, and downloads.
import { caption, clean, compute } from './engine.js';
import { SPORTS, surface } from './sports.js';
import { box, picture } from './draw.js';

const KEY = 'whatsthecall.plays';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };
const safe = d => { try { return clean(d); } catch { return null; } };
export const allPlays = () => Object.values(read()).map(safe).filter(Boolean).sort((a, b) => b.at - a.at);
export const savePlay = p => { const all = read(); all[p.id] = p; return write(all); };
export const addPlays = l => { const all = read(); for (const p of l) all[p.id] = p; return write(all); };
export const removePlay = id => { const all = read(); delete all[id]; write(all); if (lastOpen()?.id === id) keepOpen(null); };
// The play on screen, even one that is not saved yet, so a reload in the same tab brings it back.
const OKEY = 'whatsthecall.open';
export const keepOpen = p => { try { sessionStorage.setItem(OKEY, JSON.stringify(p)); } catch { /* then a reload goes to the front page */ } };
export const lastOpen = () => { try { return safe(JSON.parse(sessionStorage.getItem(OKEY))); } catch { return null; } };

/* ---------- your own line-ups and shapes ----------
   Positions are kept from the line of scrimmage or the mark, so they fit any view of the field. */
const LKEY = 'whatsthecall.lineups';
const cleanLineup = l => { const n = v => Math.max(-130, Math.min(130, +v || 0)); return l && SPORTS[l.sport] && Array.isArray(l.players) && /^[a-z0-9_]{1,24}$/i.test(l.id) ? { id: l.id, sport: l.sport, kind: l.kind === 'shape' ? 'shape' : 'full', name: String(l.name || 'My line-up').slice(0, 40), flag: l.flag === true, view: SPORTS[l.sport].views[l.view] ? l.view : null, ball: /^[a-z0-9_]{1,24}$/i.test(l.ball) ? l.ball : null, players: l.players.slice(0, 40).map(p => ({ team: p.team === 'd' ? 'd' : 'o', id: /^[a-z0-9_]{1,24}$/i.test(p.id) ? p.id : 'p' + Math.random().toString(36).slice(2, 8), l: String(p.l ?? '').slice(0, 3), name: String(p.name ?? '').slice(0, 20), x: n(p.x), y: n(p.y) })) } : null; };
export const lineups = sport => { try { return Object.values(JSON.parse(localStorage.getItem(LKEY)) || {}).map(cleanLineup).filter(l => l && (!sport || l.sport === sport)); } catch { return []; } };
const putLineups = l => { try { localStorage.setItem(LKEY, JSON.stringify(Object.fromEntries(l.map(x => [x.id, x])))); return true; } catch { return false; } };
export const saveLineup = l => putLineups([...lineups().filter(x => x.id !== l.id), l]);
export function addLineups(list) { const have = new Set(lineups().map(l => l.id)), more = list.map(cleanLineup).filter(l => l && !have.has(l.id)); return more.length && putLineups([...lineups(), ...more]) ? more.length : 0; }
export const removeLineup = id => putLineups(lineups().filter(x => x.id !== id));

/* ---------- small things to remember ---------- */
export const recall = (k, or = null) => { try { return JSON.parse(localStorage.getItem('whatsthecall.' + k)) ?? or; } catch { return or; } };
export const remember = (k, v) => { try { localStorage.setItem('whatsthecall.' + k, JSON.stringify(v)); return true; } catch { dispatchEvent(new Event('notsaved')); return false; } };

/* ---------- downloads ---------- */
export const hosted = !!window.claude?.use; // previewing inside Claude, where downloads go through it and links have nowhere to open
export const site = hosted || !/^https?:$/.test(location.protocol) ? 'https://derek1267.github.io/Whats-The-Call/' : location.href.split('#')[0]; // where links and QR codes point
export async function saveFile(filename, blob) {
  if (hosted) { const dl = await window.claude.use('downloads'); if (!dl) throw new Error('Downloads are not available here.'); await dl.save({ filename, data: blob }); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// A QR code big enough to print, with the play's name under it.
export async function qrPng(code, name) {
  const { drawQr } = await import('./qr.js'), [c, x] = canvas(1000, 1120, '#ffffff'); drawQr(x, code, 0, 0, 1000); await document.fonts.ready; x.fillStyle = '#1e1036'; x.textAlign = 'center'; fitText(x, name, 500, 1066, 900, 72); return png(c);
}
// The biggest letters that fit, up to a size.
export function fitText(x, text, X, Y, w, size, face = '800 # "Big Shoulders Display", Arial, sans-serif') { do x.font = face.replace('#', size + 'px'); while (x.measureText(text).width > w && (size -= 2) > 14); x.fillText(text, X, Y); return size; }
// Pictures come from the same drawing as the board. A picture cannot use the page's font, so the font travels inside it.
let face; const font = () => face ??= fetch(new URL('../fonts/ui-figtree.woff2', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => `<style>@font-face{font-family:Figtree;font-weight:700;src:url(data:font/woff2;base64,${btoa(Array.from(new Uint8Array(b), c => String.fromCharCode(c)).join(''))})}</style>`).catch(() => '');
export const image = async svg => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/(<svg[^>]*>)/, '$1' + await font())); await i.decode(); return i; };
const shot = (play, C, i, w, h) => image(picture(play, C, i, { attrs: `width="${w}" height="${h}"` }));
const png = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Could not make the picture.')), 'image/png'));
const canvas = (w, h, bg) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); return [c, x]; };
export function lines(x, text, w) {
  const cut = w => { const out = ['']; for (const word of text.split(/\s+/)) { const l = out[out.length - 1], n = l ? l + ' ' + word : word; if (x.measureText(n).width > w && l) out.push(word); else out[out.length - 1] = n; } return out; };
  const out = cut(w); if (out.length < 2 || x.measureText(out[out.length - 1]).width > w * .4) return out;
  let lo = w * .5, hi = w; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (cut(m).length > out.length) lo = m; else hi = m; } return cut(hi); // no word is left alone on the last line
}

export async function stepPng(play, i) {
  const b = box(play), k = 1600 / Math.max(b.w, b.h), w = Math.round(b.w * k), h = Math.round(b.h * k), [c, x] = canvas(w, h, surface(play).out);
  x.drawImage(await shot(play, compute(play), i, w, h), 0, 0, w, h); return png(c);
}
// One white page with every step and its instructions, for printing.
export async function sheetPng(play) {
  const p = { ...play, surface: 'white' }, C = compute(p), b = box(p), n = p.steps.length, cols = n === 1 ? 1 : b.w > b.h * 2.2 ? 1 : 2, W = 1700, gap = 50, cw = (W - gap * (cols + 1)) / cols, ch = Math.round(cw * b.h / b.w);
  const [, m] = canvas(1, 1, '#fff'); m.font = '400 28px Figtree, Arial, sans-serif';
  const text = p.steps.map((s, i) => lines(m, caption(p, C, i), cw)), tall = Math.max(...text.map(t => t.length)) * 38 + 30, rows = Math.ceil(n / cols), H = 170 + rows * (ch + tall + gap);
  const [c, x] = canvas(W, H, '#ffffff'); x.fillStyle = '#1e1036';
  let size = 76; do x.font = `800 ${size}px "Big Shoulders Display", Arial, sans-serif`; while (x.measureText(p.name).width > W - gap * 2 - 200 && (size -= 4) > 30); x.fillText(p.name, gap, 104); // long names shrink to fit
  x.font = '600 28px Figtree, Arial, sans-serif'; x.textAlign = 'right'; x.fillStyle = '#7b3fe4'; x.fillText(SPORTS[p.sport].name, W - gap, 100); x.textAlign = 'left';
  for (let i = 0; i < n; i++) {
    const X = gap + (i % cols) * (cw + gap), Y = 150 + Math.floor(i / cols) * (ch + tall + gap); x.drawImage(await shot(p, C, i, Math.round(cw), ch), X, Y, cw, ch); x.strokeStyle = '#cfc4ea'; x.lineWidth = 2; x.strokeRect(X, Y, cw, ch);
    x.fillStyle = '#1e1036'; x.font = '400 28px Figtree, Arial, sans-serif'; text[i].forEach((l, k) => x.fillText(l, X, Y + ch + 42 + k * 38));
  }
  return png(c);
}
// Safari only lets a page copy straight from the tap, so it gets the promise of the text rather than waiting for it first.
export async function copyText(text) {
  if (window.ClipboardItem && navigator.clipboard?.write) try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then(t => new Blob([t], { type: 'text/plain' })) })]); return; } catch { /* try the plain way */ }
  const t = await text; try { await navigator.clipboard.writeText(t); return; } catch { /* older browsers and pages inside pages */ }
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; (document.querySelector('dialog[open]') || document.body).append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) throw new Error('This browser is not letting the page copy. Save the play sheet instead.');
}
export const fileName = (s, ext) => (s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'play') + '.' + ext;
