// Voice notes: recording one for a step, keeping them in this browser, playing them, and packing them into a play file.
// Where a step has none, the browser can read the words out loud instead.
import { clean } from './engine.js';

const db = () => db.open ??= new Promise((ok, no) => { const r = indexedDB.open('whatsthecall', 1); r.onupgradeneeded = () => r.result.createObjectStore('voice'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(e => { db.open = null; throw e; });
async function run(mode, f) { const t = (await db()).transaction('voice', mode), out = f(t.objectStore('voice')); return new Promise((ok, no) => { t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || new Error('This browser is not letting it save.')); }); }
const all = play => IDBKeyRange.bound(play + '/', play + '0'); // "/" comes right before "0", so this is every note of one play

// Every voice note of a play, by step: { data, type, secs }.
export async function notesOf(play) {
  try { const [keys, vals] = await run('readonly', s => [s.getAllKeys(all(play)), s.getAll(all(play))]).then(l => l.map(r => r.result)); return new Map(keys.map((k, i) => [k.slice(play.length + 1), vals[i]])); } catch { return new Map(); }
}
export const keep = (play, step, note) => run('readwrite', s => s.put(note, `${play}/${step}`));
export const drop = (play, step) => run('readwrite', s => s.delete(`${play}/${step}`));
export const copyAll = async (from, to) => keepAll(to, await notesOf(from));
export const dropAll = play => run('readwrite', s => s.delete(all(play))).catch(() => {});
export const keepAll = (play, notes) => notes.size ? run('readwrite', s => { for (const [step, note] of notes) s.put(note, `${play}/${step}`); }) : null;
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ---------- recording ---------- */
const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'], LONGEST = 60;
export const canRecord = () => !!(window.MediaRecorder && navigator.mediaDevices?.getUserMedia && window.indexedDB);
// Starts listening. tick(seconds, loudness) runs while it does, and done(note) once it stops, by hand or after a minute.
export async function record(tick, done) {
  let mic; try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { throw new Error(e?.name === 'NotFoundError' ? 'No microphone found on this device.' : 'The microphone is off for this page. Allow it in your browser, then try again.'); }
  const type = TYPES.find(t => MediaRecorder.isTypeSupported(t)) || '', rec = new MediaRecorder(mic, type ? { mimeType: type, audioBitsPerSecond: 48000 } : {}), bits = [], t0 = performance.now(); let ears, level = null, on = true;
  try { ears = new AudioContext(); level = ears.createAnalyser(); level.fftSize = 512; ears.createMediaStreamSource(mic).connect(level); } catch { /* then without the level */ }
  const wave = level && new Uint8Array(level.fftSize), secs = () => (performance.now() - t0) / 1000;
  const look = () => { if (!on) return; let loud = 0; if (level) { level.getByteTimeDomainData(wave); for (const v of wave) loud = Math.max(loud, Math.abs(v - 128) / 128); } tick(secs(), loud); if (secs() >= LONGEST) stop(); else requestAnimationFrame(look); };
  const quit = () => { on = false; mic.getTracks().forEach(t => t.stop()); ears?.close().catch(() => {}); };
  rec.ondataavailable = e => e.data.size && bits.push(e.data); let kept = true, long = 0;
  rec.onstop = async () => { quit(); if (kept && bits.length && long > .3) done({ data: await new Blob(bits).arrayBuffer(), type: rec.mimeType.split(';')[0], secs: Math.round(long * 10) / 10 }); else done(null); };
  const stop = (keepIt = true) => { if (rec.state === 'inactive') return; kept = keepIt; long = secs(); rec.stop(); };
  rec.start(); look(); return stop;
}

/* ---------- playing ---------- */
// One player for the whole page. A phone only lets sound start from a tap, and after that this same one can carry on by itself.
const player = typeof Audio === 'undefined' ? null : new Audio(); let url = '', over = null;
export function hush() { over?.(); over = null; if (player && !player.paused) player.pause(); if (window.speechSynthesis?.speaking || window.speechSynthesis?.pending) speechSynthesis.cancel(); }
export const canSpeak = () => !!window.speechSynthesis && !!window.SpeechSynthesisUtterance;
// Plays a note, or reads the words out loud, and answers when it has finished, with 'blocked' if the browser wants a tap first.
// It never answers late: a browser that stays silent is given up on.
export function say(note, words) {
  hush(); return new Promise(ok => {
    const end = why => { clearTimeout(limit); if (over === end) over = null; ok(why); }, limit = setTimeout(end, (note ? note.secs + 1.5 : 3 + words.length / 9) * 1000); over = end;
    if (note) { URL.revokeObjectURL(url); player.src = url = URL.createObjectURL(new Blob([note.data], { type: note.type })); player.onended = player.onerror = () => end(); player.play().catch(e => end(e?.name === 'NotAllowedError' ? 'blocked' : '')); return; }
    if (!words || !canSpeak()) { end(); return; } const u = new SpeechSynthesisUtterance(words); u.lang = 'en-CA'; u.rate = 1.02; u.onend = () => end(); u.onerror = e => end(e.error === 'not-allowed' ? 'blocked' : ''); speechSynthesis.speak(u);
  });
}

/* ---------- a play file: the play and its voice notes in one ---------- */
const pack = buf => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
// A play's notes as text by step, and back again.
export const packed = async play => Object.fromEntries([...await notesOf(play.id)].filter(([k]) => play.steps.some(s => s.id === k)).map(([k, n]) => [k, { type: n.type, secs: n.secs, data: pack(n.data) }]));
export function unpacked(voice, play) {
  const notes = new Map(), ids = new Set(play.steps.map(s => s.id));
  for (const [k, n] of Object.entries(voice || {})) if (ids.has(k) && /^audio\/[a-z0-9.+-]{2,20}$/i.test(n?.type) && typeof n.data === 'string') try { notes.set(k, { type: n.type, secs: Math.min(LONGEST + 1, Math.max(.1, +n.secs || 1)), data: Uint8Array.from(atob(n.data), c => c.charCodeAt(0)).buffer }); } catch { /* a broken note is left out */ }
  return notes;
}
export const playFile = async play => new Blob([JSON.stringify({ site: "What's the call?", play, voice: await packed(play) })], { type: 'application/json' });
export function fromFile(d) { const play = clean(d.play || d); return { play, notes: unpacked(d.voice, play) }; }
