// Turns a play into a video for the group chat: the play on a board, the words in letters big enough for a phone,
// and the coach's voice where a step has a recording. It is filmed as it plays, so it takes as long as it lasts.
import { SPORTS, ours, surface } from './sports.js';
import { compute, isRead, jobs, parent, position, sentence, stepName, whenText } from './engine.js';
import { FONT, box, field, layers, onScreen, radius, wrap } from './draw.js';
import { ICON } from './icons.js';
import * as store from './store.js';
import * as voice from './voice.js';
import { clamp, esc } from './util.js';

// Where everything goes, in pixels: the name, the board, the words and the logo.
const SHAPE = {
  tall: { name: 'Tall', w: 720, h: 1280, title: [36, 44, 648, 132], board: [0, 196, 720, 610], words: [36, 836, 648, 332], logo: [36, 1200] },
  square: { name: 'Square', w: 960, h: 960, title: [36, 22, 650, 62], board: [0, 100, 960, 600], words: [36, 722, 888, 204], logo: [714, 34] },
  wide: { name: 'Wide', w: 1280, h: 720, title: [872, 36, 372, 128], board: [0, 0, 836, 710], words: [872, 190, 372, 430], logo: [872, 646] },
};
const NIGHT = '#1e1036', GOLD = '#f5b400', FACE = 'Figtree, Arial, Helvetica, sans-serif';
const TYPES = sound => { const a = sound ? ',mp4a.40.2' : ''; return ['video/mp4;codecs=avc1.4D401F' + a, 'video/mp4;codecs=avc1.42E01F' + a, 'video/mp4', 'video/webm;codecs=vp9' + (sound ? ',opus' : ''), 'video/webm']; };
const typeFor = sound => window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && TYPES(sound).find(t => MediaRecorder.isTypeSupported(t));
const raster = async (svg, w, h) => { const i = await store.image(svg), c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; };

export default kit => {
  const { $, dlg, open, busy, side, toast, evenly } = kit; let V = null, job = null;

  /* ---------- what happens when ---------- */
  // Each step gets a moment to read it, the run itself, and a moment to take it in. A voice note can make a step longer.
  function script(play, C, notes) {
    const speed = V.slow ? .5 : 1, P = play.players.find(p => p.id === V.me), J = P && jobs(play, C, P.id), parts = []; let at = 1.7;
    play.steps.forEach((s, i) => {
      const jump = i > 0 && parent(play, i) !== i - 1, when = whenText(play, C, i), text = P ? J[i].length ? sentence(J[i]) : 'Hold your spot.' : s.note || 'Watch the board.', n = V.voice && notes.get(s.id);
      const run = s.dur / speed, read = .9 + (when + ' ' + text).split(/\s+/).length / 3.4, plain = (jump ? .9 : .5) + run + (isRead(play, i) ? 1 : .6), len = Math.max(plain, read + run * .4, n ? n.secs + .5 : 0), lead = (jump ? .9 : .5) + (len - plain) * .5;
      parts.push({ i, at, len, lead, run, jump, when, text, name: stepName(play, i), note: n }); at += len;
    }); return { parts, total: at + .9 };
  }

  /* ---------- drawing ---------- */
  async function film(play, C, notes) {
    const L = SHAPE[V.shape], { parts, total } = script(play, C, notes), P = play.players.find(p => p.id === V.me), c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false }); c.width = L.w; c.height = L.h;
    await Promise.all(['800 60px "Big Shoulders Display"', '700 30px Figtree', '600 30px Figtree', '400 30px Figtree'].map(f => document.fonts.load(f))).catch(() => {});
    const b = box(play), [bx, by, bw, bh] = L.board, k = Math.min(bw / b.w, bh / b.h), w = b.w * k, h = b.h * k, X = bx + (bw - w) / 2, Y = by + (bh - h) / 2, o = { focus: V.me || null, scale: k * (V.shape === 'wide' ? .8 : .56) }, r = radius(play, o.scale);
    // The field, the lines and each player are drawn once. After that they only move, so a phone keeps up.
    const size = `width="${Math.ceil(w)}" height="${Math.ceil(h)}"`, kept = new Map(), one = async (svg, half) => { if (kept.has(svg)) return; kept.set(svg, null); const n = Math.ceil(half * 2 * k); kept.set(svg, { c: await raster(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-half} ${-half} ${2 * half} ${2 * half}" width="${n}" height="${n}" font-family="${FONT}">${svg}</svg>`, n, n), half }); };
    const floor = await raster(wrap(play, field(play), size), w, h), lines = [], logo = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL('../logo.svg', import.meta.url); });
    for (const p of parts) { for (const t of [0, 1]) { const l = layers(play, C, p.i, { ...o, t }); lines[p.i] ??= await raster(wrap(play, l.lines, size, 'none'), w, h); for (const q of l.toks) { await one(q.svg, r * 2.1); if (q.name) await one(q.name, Math.max(q.half + r, r * 3.2)); } if (l.ball) await one(l.ball.svg, r * 1.6); } }
    const stamp = (svg, px, py, g = 1) => { const s = kept.get(svg), n = s.half * k * g; x.drawImage(s.c, X + (px - b.x) * k - n, Y + (py - b.y) * k - n, n * 2, n * 2); };
    // words, as big as they can all be
    const [wx, wy, ww, wh] = L.words, big = V.shape === 'tall' ? 44 : V.shape === 'wide' ? 36 : 38; let fs = big, laid; const setWords = () => { laid = parts.map(p => { x.font = `600 ${fs}px ${FACE}`; const text = store.lines(x, p.text, ww); x.font = `700 ${Math.round(fs * .74)}px ${FACE}`; return { text, when: p.when ? store.lines(x, p.when, ww) : [] }; }); return Math.max(...laid.map(l => fs * .95 + l.when.length * fs * .92 + l.text.length * fs * 1.24)); }; while (setWords() > wh && fs > 20) fs--;
    const [tx, ty, tw, th] = L.title; let ts = V.shape === 'square' ? 58 : 64, title; const setTitle = () => { x.font = `800 ${ts}px "Big Shoulders Display", Arial, sans-serif`; title = store.lines(x, play.name, tw); return title.length * ts * 1.02; }; while ((setTitle() > th || title.some(l => x.measureText(l).width > tw)) && ts > 22) ts -= 2;
    const write = (t, f, col, px, py) => { x.font = f; x.fillStyle = col; x.fillText(t, px, py); };
    function draw(time) {
      const p = parts.findLast(p => time >= p.at) || parts[0], u = time - p.at, t = clamp((u - p.lead) / p.run, 0, 1), l = layers(play, C, p.i, { ...o, t }), fresh = p.jump ? clamp(u / .35, 0, 1) : 1;
      x.globalAlpha = 1; x.fillStyle = NIGHT; x.fillRect(0, 0, L.w, L.h); x.fillStyle = surface(play).out; x.fillRect(bx, by, bw, bh); x.drawImage(floor, X, Y); x.save(); x.beginPath(); x.rect(bx, by, bw, bh); x.clip();
      x.globalAlpha = fresh * (t > 0 && t < 1 ? .5 : 1); x.drawImage(lines[p.i], X, Y); const at = (q, g) => { const [a, c] = onScreen(play, [q.x, q.y]); stamp(q.svg, a, c, g); if (q.name && !q.hide) stamp(q.name, a + q.nx, c + q.ny); };
      for (const q of l.toks) { x.globalAlpha = fresh * (q.dim ? .26 : 1); at(q); } x.globalAlpha = fresh; if (l.ball) at(l.ball, l.ball.k); x.restore();
      title.forEach((s, n) => write(s, `800 ${ts}px "Big Shoulders Display", Arial, sans-serif`, '#ffffff', tx, ty + ts * .86 + n * ts * 1.02));
      const s = laid[parts.indexOf(p)]; let y = wy + fs * .72; x.globalAlpha = p === parts[0] ? 1 : clamp(u / .2, 0, 1); write(P ? `${p.name} for ${P.l}${P.name ? ' ' + P.name : ''}` : p.name, `700 ${Math.round(fs * .72)}px ${FACE}`, '#a884ff', wx, y); y += fs * .95;
      for (const q of s.when) { write(q, `700 ${Math.round(fs * .74)}px ${FACE}`, GOLD, wx, y); y += fs * .92; } y += fs * .22; for (const q of s.text) { write(q, `600 ${fs}px ${FACE}`, '#ffffff', wx, y); y += fs * 1.24; } x.globalAlpha = 1;
      if (logo) x.drawImage(logo, L.logo[0] - 8, L.logo[1] - 4, 44, 44); write('What\'s the call?', '800 28px "Big Shoulders Display", Arial, sans-serif', '#cfc4ea', L.logo[0] + 42, L.logo[1] + 28);
      x.fillStyle = '#473a70'; x.fillRect(0, L.h - 10, L.w, 10); x.fillStyle = GOLD; x.fillRect(0, L.h - 10, L.w * clamp((time - 1.7) / (total - 2.6), 0, 1), 10);
      if (time < 1.7) { // the name of the play first, on its own
        const a = clamp((1.7 - time) / .35, 0, 1); x.globalAlpha = a; x.fillStyle = NIGHT; x.fillRect(0, 0, L.w, L.h); x.textAlign = 'center'; const m = L.w * .84; let n = 150, big; do { x.font = `800 ${n -= 4}px "Big Shoulders Display", Arial, sans-serif`; big = store.lines(x, play.name, m); } while ((big.length > 3 || big.some(l => x.measureText(l).width > m)) && n > 40);
        const mid = L.h / 2, top = mid - big.length * n * .5; if (logo) x.drawImage(logo, L.w / 2 - 60, top - 150, 120, 120); big.forEach((l, i) => write(l, `800 ${n}px "Big Shoulders Display", Arial, sans-serif`, '#ffffff', L.w / 2, top + n * (.86 + i)));
        write(P ? `For ${P.l}${P.name ? ' ' + P.name : ''}, ${position(play, P) || 'player'}` : SPORTS[play.sport].name + (play.kind ? ', ' + play.kind[0].toLowerCase() + play.kind.slice(1) : ''), `700 34px ${FACE}`, GOLD, L.w / 2, top + big.length * n + 56); x.textAlign = 'left'; x.globalAlpha = 1;
      }
    }
    draw(0); return { c, draw, parts, total };
  }

  /* ---------- filming ---------- */
  async function shoot(play, C, notes, onTick) {
    const me = job = { stop: null }, F = await film(play, C, notes); if (job !== me) return null; const talk = F.parts.filter(p => p.note), stream = F.c.captureStream(30); let ears = null, lost = 0;
    if (talk.length) { // the voice notes, each one starting with its step
      ears = new AudioContext(); await ears.resume().catch(() => {}); const out = ears.createMediaStreamDestination(); me.play = []; for (const p of talk) try { const s = ears.createBufferSource(); s.buffer = await ears.decodeAudioData(p.note.data.slice(0)); s.connect(out); me.play.push([s, p.at + .15]); } catch { lost++; } stream.addTrack(out.stream.getAudioTracks()[0]);
    }
    if (job !== me) { ears?.close(); return null; } $('#v-stage')?.replaceChildren(F.c);
    const type = typeFor(!!ears), bits = [], rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5e6 }); rec.ondataavailable = e => e.data.size && bits.push(e.data);
    const done = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = () => no(new Error('This browser could not film the play. The link and the play sheet still work.')); }); let why = ''; me.stop = w => { why = w || 'stop'; };
    const away = () => { if (document.hidden) me.stop('away'); }; document.addEventListener('visibilitychange', away); rec.start(500); const t0 = performance.now(); if (ears) for (const [s, at] of me.play) s.start(ears.currentTime + at);
    for (let t = 0; t < F.total && !why; t = (performance.now() - t0) / 1000) { F.draw(t); onTick(t / F.total, F.total - t); await new Promise(r => setTimeout(r, 16)); }
    document.removeEventListener('visibilitychange', away); rec.stop(); await done; stream.getTracks().forEach(t => t.stop()); ears?.close().catch(() => {}); if (job === me) job = null;
    if (why === 'away') throw new Error('Filming stopped because the page was out of sight. Keep it open and try again.'); if (why) return null;
    return { blob: new Blob(bits, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm', lost };
  }

  /* ---------- the window ---------- */
  const seg = (act, opts, v) => `<div class="seg" role="group">${opts.map(([k, n]) => `<button data-act="${act}" data-v="${k}" aria-pressed="${k === v}">${n}</button>`).join('')}</div>`;
  async function form() {
    const { play } = V, C = V.C ??= compute(play), notes = V.notes ??= await voice.notesOf(play.id); if (V?.play !== play) return; const said = play.steps.filter(s => notes.has(s.id)).length; V.voice ??= said > 0; if (!said) V.voice = false; const secs = Math.round(script(play, C, notes).total), can = typeFor(V.voice);
    open('Make a video', `<div class="vmake"><div class="vstage" id="v-stage"></div><div class="vset"><div class="field"><span>Shape</span>${seg('vid-shape', Object.entries(SHAPE).map(([k, s]) => [k, s.name]), V.shape)}</div>
        <label class="field"><span>Who is it for?</span><select id="vidme"><option value="">Everyone</option>${side(play, ours(play)).map(p => `<option value="${p.id}" ${p.id === V.me ? 'selected' : ''}>${esc([p.l, p.name || position(play, p)].filter(Boolean).join(', '))}</option>`).join('')}</select></label>
        <div class="field"><span>Speed</span>${seg('vid-slow', [['1', 'Walk it'], ['', 'Full speed']], V.slow ? '1' : '')}</div>
        <label class="tog"><span>${said ? `Voice notes on ${said} step${said > 1 ? 's' : ''}` : 'No voice notes on this play yet'}</span><input type="checkbox" data-act="vid-voice" ${V.voice ? 'checked' : ''} ${said ? '' : 'disabled'}></label>
        <button class="btn gold tall" data-act="vid-go" ${can ? '' : 'disabled'}>${ICON.video}Make the video</button><p class="muted small">${can ? `${secs} seconds long, and it takes that long to film. Keep this page open.` : 'This browser cannot film. Try Safari, Chrome or Edge, or send the link instead.'}</p></div></div>`, true); V.key = ''; still();
  }
  // The first moment of the video, so the shape is clear before anyone waits for it.
  async function still() { const v = V, key = v.key = [v.shape, v.me, v.slow].join(); try { const F = await film(v.play, v.C, v.notes); if (V !== v || v.key !== key || job || !$('#v-stage')) return; F.draw(2.1); $('#v-stage').replaceChildren(F.c); } catch { /* the video itself will say what is wrong */ } }
  async function make() {
    const v = V, { play } = v; $('.vset').innerHTML = `<div class="vwait"><h3>Filming</h3><p class="muted">Keep this page open and in front.</p><div class="vbar"><i id="v-bar"></i></div><p id="v-left" class="muted"></p><button class="btn quiet" data-act="vid-stop">Stop</button></div>`;
    try {
      const out = await shoot(play, v.C, v.notes, (p, left) => { const e = $('#v-bar'); if (e) e.style.transform = `scaleX(${p})`; const l = $('#v-left'), s = Math.ceil(left) + ' s left'; if (l && l.textContent !== s) l.textContent = s; }); if (V !== v) return; if (!out) { if (dlg.open) form(); return; }
      v.file = new File([out.blob], store.fileName(play.name, out.ext), { type: out.blob.type }); URL.revokeObjectURL(v.url); v.url = URL.createObjectURL(out.blob); const can = navigator.canShare?.({ files: [v.file] });
      $('#v-stage').innerHTML = `<video src="${v.url}" controls playsinline loop></video>`; $('#v-stage video').onerror = () => { $('#v-stage').innerHTML = '<p class="muted">The video is ready. It cannot play inside this window, so save it to watch it.</p>'; }; if (v.voice) $('#v-stage video').play().catch(() => {}); else { $('#v-stage video').muted = true; $('#v-stage video').play().catch(() => {}); }
      $('.vset').innerHTML = `<div class="vwait"><h3>Your video is ready</h3><p class="muted">${(out.blob.size / 1e6).toFixed(1)} MB.${out.lost ? ' One voice note was made on another kind of device and could not be added.' : ''}${out.ext === 'webm' ? ' This browser makes WebM videos. If the chat does not take it, make it in Safari or Chrome on a phone.' : ''}</p>${can ? `<button class="btn gold tall" data-act="vid-send">${ICON.share}Send it</button>` : ''}<button class="btn ${can ? 'quiet' : 'gold'} tall" data-act="vid-save">Save video</button><button class="btn quiet" data-act="vid-back">Change something</button></div>`;
    } catch (e) { job = null; toast(e.message || 'The video did not work. Try again.'); if (V === v && dlg.open) form(); }
  }
  dlg.addEventListener('close', () => { job?.stop?.(); job = null; if (V?.url) URL.revokeObjectURL(V.url); V = null; });
  document.addEventListener('change', e => { if (e.target.id === 'vidme' && V) { V.me = e.target.value; form(); } });
  return {
    open({ play, me }) { V = { play, me: me || '', shape: store.recall('shape', 'tall') in SHAPE ? store.recall('shape', 'tall') : 'tall', slow: false }; form(); }, leave() {},
    act: {
      'vid-shape': b => { V.shape = b.dataset.v; store.remember('shape', V.shape); form(); }, 'vid-slow': b => { V.slow = !!b.dataset.v; form(); }, 'vid-voice': b => { V.voice = b.checked; form(); }, 'vid-go': make, 'vid-stop': () => { job?.stop?.(); }, 'vid-back': () => form(),
      'vid-save': b => busy(b, () => store.saveFile(V.file.name, V.file)), 'vid-send': b => busy(b, () => navigator.share({ files: [V.file], title: V.play.name }).catch(e => { if (e.name !== 'AbortError') throw new Error('Sending did not work. Save the video and attach it yourself.'); })),
    },
  };
};
