// The practice planner: blocks of time, some of them your own plays, and a clock that runs the whole thing on the field.
import { SPORTS } from './sports.js';
import { compute } from './engine.js';
import { box, picture } from './draw.js';
import { Board, calm } from './board.js';
import { ICON } from './icons.js';
import { calls, find, inLib, kindOf, pick } from './calls.js';
import { LIBRARY } from './plays.js';
import { pdf, printOut } from './pdf.js';
import { keepAwake, letSleep } from './awake.js';
import * as store from './store.js';
import { clamp, esc, isId, uid } from './util.js';

const SKILLS = {
  basketball: [['Ball handling', 'Both hands, eyes up.'], ['Finishing at the rim', 'Right and left, off one foot and two.'], ['Shooting', 'Game spots at game speed.']],
  rugby: [['Handling', 'Pass both ways, hands up early.'], ['Tackling', 'Eyes up, tight grip, drive the legs.'], ['Rucks and support', 'First to the ball, stay on your feet.']],
  football: [['Position groups', 'Line, backs and receivers on their own.'], ['Blocking and tackling', 'Good form first, then speed.'], ['Routes and catching', 'Timing with the quarterback.']],
  hockey: [['Skating', 'Edges, starts and stops.'], ['Passing', 'Tape to tape, then on the move.'], ['Shooting', 'Quick release, eyes on the net.']],
  soccer: [['Passing and first touch', 'Two touches, then one.'], ['Finishing', 'Hit the target first.'], ['1 v 1 defending', 'Slow them down, stay on your feet.']],
};
// How a practice of each length is split up, in minutes: warm-up, each skill, how many skills, each play, how many plays, scrimmage, cool down.
const SPLIT = { 60: [10, 10, 2, 10, 1, 10, 5], 75: [10, 10, 2, 10, 2, 15, 5], 90: [10, 10, 3, 10, 2, 20, 5], 120: [15, 10, 3, 10, 3, 25, 10] };
// Every kind of block: its icon, its name, its minutes and what to say about it.
const KINDS = {
  warm: ['loop', 'Warm-up', 10, 'Get moving, then stretch on the move.'], skill: ['cone', 'Skill work', 10, 'One thing at a time, lots of reps.'], walk: ['next', 'Walk through', 5, 'Everyone in their spot, then talk it over.'], live: ['play', 'Run it live', 5, 'Full speed, both ways.'],
  game: ['whistle', 'Scrimmage', 15, 'Call your plays by number.'], water: ['water', 'Water', 5, 'Drink, then two minutes on what is next.'], cool: ['team', 'Cool down and talk', 5, 'What went well, and one thing to fix.'], own: ['plan', 'New block', 10, ''],
};
const ADD = [['warm', 'Warm-up'], ['skill', 'Skill work'], ['walk', 'Walk through a play'], ['live', 'Run a play live'], ['game', 'Scrimmage'], ['water', 'Water'], ['cool', 'Cool down and talk'], ['own', 'Something else']], MOST = 32;
const clock = m => { const v = ((m % 1440) + 1440) % 1440, h = Math.floor(v / 60); return `${h % 12 || 12}:${String(v % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const mins = p => p.blocks.reduce((n, b) => n + b.mins, 0), left = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// A block about a play goes by the play's name, and says what is done with it underneath.
const name = b => find(b.play)?.name || b.name, note = b => (b.play ? [b.name, b.note].filter(Boolean).join('. ') : b.note);

export default kit => {
  const { $, S, sports, paint, fill, pic, open, shut, toast, busy, dlg } = kit; let el, plan = null, run = null, board = null, beat = 0, ears = null, at = 0;

  /* ---------- the practices ---------- */
  const str = (v, n) => String(v ?? '').slice(0, n), block = b => ({ id: isId(b.id) ? b.id : uid(), kind: KINDS[b.kind] ? b.kind : 'own', name: str(b.name, 40).trim() || KINDS[b.kind]?.[1] || 'New block', mins: clamp(Math.round(+b.mins) || 5, 1, 90), note: str(b.note, 80), play: find(b.play) ? b.play : null });
  const all = () => (store.recall('plans', []) || []).filter(p => SPORTS[p?.sport] && Array.isArray(p.blocks) && isId(p.id)).map(p => ({ id: p.id, name: str(p.name, 40) || 'Practice', sport: p.sport, at: +p.at || 0, start: clamp(+p.start || 0, 0, 1439), len: SPLIT[p.len] ? +p.len : 90, blocks: p.blocks.slice(0, MOST).map(block) })).sort((a, b) => b.at - a.at);
  const save = () => { plan.at = Date.now(); if (!store.remember('plans', [plan, ...all().filter(p => p.id !== plan.id)])) toast('This browser is not letting the practice save.'); };
  const fresh = () => ({ id: uid(), name: 'Practice', sport: S.sport, at: 0, start: 1080, len: 90, blocks: [] }), latest = () => all().find(p => p.sport === S.sport) || fresh();
  const make = (kind, more = {}) => block({ kind, name: KINDS[kind][1], mins: KINDS[kind][2], note: KINDS[kind][3], ...more });
  function build() {
    const [warm, sk, nsk, pl, npl, game, cool] = SPLIT[plan.len], plays = calls(plan.sport).slice(0, npl), spare = (npl - plays.length) * pl;
    plan.blocks = [make('warm', { mins: warm }), ...SKILLS[plan.sport].slice(0, nsk).map(([name, note]) => make('skill', { name, note, mins: sk })), make('water'), ...plays.flatMap(p => [make('walk', { play: p.id, mins: pl / 2 }), make('live', { play: p.id, mins: pl / 2 })]), ...(plan.len >= 120 ? [make('water')] : []), make('game', { mins: game + spare }), make('cool', { mins: cool })];
    save(); draw(); toast(`${mins(plan)} minutes, ready to go.`);
  }

  /* ---------- the page ---------- */
  function row(b, i, t) {
    const n = plan.blocks.length, k = `data-v="${i}"`; return `<div class="blk" data-key="${b.id}"><b class="when">${clock(t)}</b>${b.play ? `<button class="pic" data-act="pl-look" data-id="${b.play}" data-keep data-of="${b.play}" title="Look at the play"></button>` : `<span class="pic bare">${ICON[KINDS[b.kind][0]]}</span>`}
      <button class="bt" data-act="pl-edit" ${k} title="Change this block"><b>${esc(name(b))}</b><small>${esc(note(b))}</small></button>
      <div class="mins"><button class="ib sm" data-act="pl-less" ${k} aria-label="One minute less" ${b.mins > 1 ? '' : 'disabled'}>${ICON.minus}</button><output>${b.mins} min</output><button class="ib sm" data-act="pl-more" ${k} aria-label="One minute more" ${b.mins < 90 ? '' : 'disabled'}>${ICON.plus}</button></div>
      <div class="bb"><button class="ib sm" data-act="pl-up" ${k} aria-label="Move ${esc(name(b))} up" title="Up" ${i ? '' : 'disabled'}>${ICON.up}</button><button class="ib sm" data-act="pl-down" ${k} aria-label="Move ${esc(name(b))} down" title="Down" ${i < n - 1 ? '' : 'disabled'}>${ICON.down}</button>${kit.binButton('Take ' + esc(name(b)) + ' out', `data-act="pl-off" ${k}`)}</div></div>`;
  }
  function draw() {
    if (run) return; const mine = all().filter(p => p.sport === S.sport), total = mins(plan), off = total - plan.len, has = plan.blocks.length > 0, stay = kept(); let t = plan.start; const list = plan.blocks.map((b, i) => { const r = row(b, i, t); t += b.mins; return r; }).join('');
    paint(el, `<div class="wrap pg"><div class="ph"><h1>Practice planner</h1><p>Timed practices built from your plays.</p></div>${sports('', S.sport)}
      <div class="book"><section class="card"><label class="field"><span>Practice</span><input type="text" id="pl-name" maxlength="40" value="${esc(plan.name)}" autocomplete="off"></label>
          <label class="field"><span>Starts at</span><select id="pl-start">${Array.from({ length: 69 }, (_, i) => 300 + i * 15).map(m => `<option value="${m}" ${m === plan.start ? 'selected' : ''}>${clock(m)}</option>`).join('')}</select></label>
          <div class="field"><span>Minutes</span><div class="seg" role="group">${Object.keys(SPLIT).map(k => `<button data-act="pl-len" data-v="${k}" aria-pressed="${+k === plan.len}">${k}</button>`).join('')}</div></div>
          ${has ? `${stay ? `<button class="btn gold tall" data-act="pl-stay">Carry on at ${stay.i + 1} of ${plan.blocks.length}</button><button class="btn quiet tall" data-act="pl-run">Start from the top</button>` : '<button class="btn gold tall" data-act="pl-run">Start practice</button>'}
            <div class="two"><button class="btn quiet" data-act="pl-pdf">Save PDF</button>${store.hosted ? '' : '<button class="btn quiet" data-act="pl-print">Print</button>'}<button class="btn quiet" data-act="pl-copy">Copy as text</button><button class="btn quiet ${store.hosted ? 'span' : ''}" data-act="pl-new">New practice</button></div><button class="btn quiet" data-act="pl-build">Build it again</button>` : '<button class="btn gold tall" data-act="pl-build">Build me a plan</button>'}
          <p class="muted small">A built plan uses the first plays on your call sheet. <button class="lk" data-act="pl-pick">Change the plays</button></p>
          ${mine.length > 1 || (mine.length && !mine.some(p => p.id === plan.id)) ? `<div class="oldps"><h3 aria-level="2">Saved practices</h3>${mine.map(p => `<div class="oldp" data-key="${p.id}"><button data-act="pl-open" data-id="${p.id}" aria-pressed="${p.id === plan.id}"><b>${esc(p.name)}</b><small>${mins(p)} minutes, ${p.blocks.length} block${p.blocks.length === 1 ? '' : 's'}</small></button>${kit.binButton('Delete ' + esc(p.name), `data-act="pl-del" data-id="${p.id}"`)}</div>`).join('')}</div>` : ''}</section>
        <div class="line"><div class="total ${off > 0 ? 'over' : ''}"><b>${total} of ${plan.len} minutes</b><span>${has ? `${clock(plan.start)} to ${clock(plan.start + total)}${off > 0 ? `, ${off} too many` : off < 0 ? `, ${-off} to fill` : ''}` : 'Nothing planned yet'}</span><div class="vbar"><i style="transform: scaleX(${Math.min(1, total / plan.len)})"></i></div></div>
          ${has ? `<div class="blks">${list}</div>` : '<div class="card nothing"><h2>An empty practice</h2><p class="muted">Press Build me a plan for a full one, or add the blocks yourself.</p></div>'}
          <section class="card"><h3 aria-level="2">Add to the practice</h3><div class="adds">${ADD.map(([k, n]) => `<button class="btn quiet" data-act="pl-add" data-v="${k}" ${plan.blocks.length < MOST ? '' : 'disabled'}>${n}</button>`).join('')}</div></section></div></div></div>`, 'plan');
    el.querySelectorAll('.blk [data-of]').forEach(e => { if (e.of === e.dataset.of) return; e.of = e.dataset.of; const p = find(e.of); e.innerHTML = `<span class="sr">Look at ${esc(p.name)}</span>${pic(p)}`; }); fill(el);
  }
  const edit = fn => { fn(plan.blocks); save(); draw(); }, move = (l, a, b) => l.splice(b, 0, l.splice(a, 1)[0]);
  const shelf = () => { const l = calls(plan.sport), ids = new Set(l.map(p => p.id)); return [['On your call sheet', l], ['My plays', store.allPlays().filter(p => p.sport === plan.sport && !ids.has(p.id))], ['Play library', LIBRARY.filter(e => e.sport === plan.sport && !ids.has(e.id)).map(e => e.play)]].filter(([, a]) => a.length); };
  // Which play? Asked when one goes into the practice.
  const which = kind => open('Which play?', shelf().map(([h, l]) => `<h3>${h}</h3><div class="picks add">${l.map(p => `<button class="pickt" data-act="pl-play" data-id="${p.id}" data-v="${kind}">${pic(p)}<span><b>${esc(p.name)}</b><small>${esc(kindOf(p))}</small></span><i>${ICON.plus}</i></button>`).join('')}</div>`).join(''), true);
  // Everything about one block, in a window of its own.
  function change(i) {
    at = i; const b = plan.blocks[i], opt = (v, n, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(n)}</option>`;
    open('Change this block', `<div class="pled"><label class="field"><span>Name</span><input type="text" data-pl="name" maxlength="40" value="${esc(b.name)}" autocomplete="off"></label><label class="field"><span>Play</span><select data-pl="play">${opt('', 'No play', !b.play)}${shelf().map(([h, l]) => `<optgroup label="${h}">${l.map(p => opt(p.id, p.name, p.id === b.play)).join('')}</optgroup>`).join('')}</select></label>
      <label class="field"><span>Minutes</span><select data-pl="mins">${[...new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90, b.mins])].sort((x, y) => x - y).map(m => opt(m, m === 1 ? '1 minute' : `${m} minutes`, m === b.mins)).join('')}</select></label><label class="field"><span>Note</span><textarea data-pl="note" maxlength="80" rows="2">${esc(b.note)}</textarea></label></div><button class="btn gold tall wide" data-act="close">Done</button>`);
  }
  dlg.addEventListener('input', e => { const k = e.target.dataset.pl, b = plan?.blocks[at]; if (!k || !b) return; const v = e.target.value; b[k] = k === 'mins' ? +v : k === 'play' ? v || null : k === 'name' ? v.trim() || KINDS[b.kind][1] : v.replace(/\s+/g, ' ').trim(); save(); draw(); });

  /* ---------- running it ---------- */
  // The clock goes by the time of day, so a phone that dozed off for a minute is still right when it wakes up, and a page that got closed can pick up again.
  const now = () => run.paused ? run.left : (run.ends - Date.now()) / 1000, note1 = () => store.remember('run', { id: plan.id, i: run.i, paused: run.paused, left: run.paused ? run.left : 0, ends: run.ends, at: Date.now() });
  function kept() {
    const r = store.recall('run'); if (!r || r.id !== plan.id || Date.now() - r.at > 3 * 36e5) return null; const o = { i: r.i | 0, paused: false, left: 0, ends: r.paused ? Date.now() + r.left * 1000 : +r.ends || 0 };
    while (!plan.blocks[o.i] || o.ends <= Date.now()) { if (!plan.blocks[++o.i]) return null; o.ends += plan.blocks[o.i].mins * 6e4; } return o;
  }
  function whistle(n = 1) { navigator.vibrate?.(Array(n * 2 - 1).fill(260)); try { ears ??= new AudioContext(); ears.resume(); for (let k = 0; k < n; k++) for (const f of [2050, 2160]) { const o = ears.createOscillator(), g = ears.createGain(), t = ears.currentTime + .05 + k * .42; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .02); g.gain.setValueAtTime(.05, t + .26); g.gain.linearRampToValueAtTime(0, t + .32); o.connect(g).connect(ears.destination); o.start(t); o.stop(t + .34); } } catch { /* then without a sound */ } }
  function start(from) {
    kit.deeper(); document.body.classList.add('showing'); scrollTo(0, 0); keepAwake(); run = from || { i: 0, paused: false, left: 0, ends: Date.now() + plan.blocks[0].mins * 6e4 }; show(); whistle(); clearInterval(beat); beat = setInterval(tick, 200);
  }
  const go = i => { const s = plan.blocks[i].mins * 60; run.i = i; if (run.paused) run.left = s; else run.ends = Date.now() + s * 1000; show(); };
  function show() {
    board?.quit(); board = null; const { i } = run, b = plan.blocks[i], next = plan.blocks[i + 1], p = find(b.play); note1();
    el.innerHTML = `<div class="stage timing"><div class="shead"><h1 class="${plan.name.length > 28 ? 'wordy' : ''}">${esc(plan.name)}</h1><button class="btn quiet" data-act="pl-end">End practice</button></div><div class="stageb ${p ? '' : 'bigt'}" id="pl-board">${p ? '' : `${ICON[KINDS[b.kind][0]]}<b class="tick" role="timer"></b>`}</div>
      <div class="sside"><div class="qtop ${p ? 'clocked' : ''}"><b>${i + 1} of ${plan.blocks.length}</b><span>${b.mins} min</span>${p ? '<b class="tick" role="timer"></b>' : ''}</div><div class="qbar">${plan.blocks.map((_, k) => `<i class="${k < i ? 'yes' : k === i ? 'at' : ''}"></i>`).join('')}</div>${p ? '<b class="tick" role="timer"></b>' : ''}<h2 class="${name(b).length > 28 ? 'wordy' : ''}">${esc(name(b))}</h2><p class="bnote">${esc(note(b))}</p>
        <div class="qdo tfoot"><p>${next ? `<b>Next</b> ${esc(name(next))}, ${next.mins} min` : '<b>Last one.</b> Finish strong.'}</p><div class="two"><button class="btn quiet" data-act="pl-back" ${i ? '' : 'disabled'}>Back</button><button class="btn quiet" data-act="pl-min">Add a minute</button><button class="btn quiet" data-act="pl-skip">${next ? 'Next' : 'Finish'}</button><button class="btn gold" data-act="pl-pause"></button></div></div></div></div>`; el.key = 'run';
    if (p) { board = new Board($('#pl-board')); board.loop = true; board.load(p); board.go(0); if (!calm.matches && !run.paused) board.start(); } face();
  }
  const face = () => { const s = Math.max(0, Math.ceil(now())), t = left(s), b = $('[data-act=pl-pause]'), w = kit.playLabel({ running: !run.paused }); for (const e of el.querySelectorAll('.tick')) if (e.textContent !== t) { e.textContent = t; e.classList.toggle('soon', s <= 10); e.classList.toggle('long', t.length > 4); } if (b.html !== w) b.innerHTML = b.html = w; };
  function toggle() { if (run.paused) { run.ends = Date.now() + run.left * 1000; run.paused = false; if (!calm.matches) board?.start(); } else { run.left = now(); run.paused = true; board?.stop(); } note1(); face(); }
  function tick() { if (!run || run.paused) return; if (now() > 0) { face(); return; } const late = -now(); if (run.i + 1 >= plan.blocks.length) { finish(); return; } if (late < 3) whistle(); go(run.i + 1); if (late > 1) { run.ends -= late * 1000; note1(); } }
  function finish() { whistle(3); store.remember('run', null); toast(`Practice done. ${mins(plan)} minutes, ${plan.blocks.length} blocks.`); kit.up(); }
  function stop() { clearInterval(beat); if (run) { if (store.recall('run')) { run.left = Math.max(0, now()); run.paused = true; note1(); } run = null; } board?.quit(); board = null; letSleep(); document.body.classList.remove('showing'); }

  /* ---------- on paper ---------- */
  async function sheets() {
    const [w, h] = store.recall('print', {}).paper === 'a4' ? [595, 842] : [612, 792], D = 200 / 72, W = Math.round(w * D), H = Math.round(h * D), m = 100, B = 'Figtree, Arial, sans-serif', per = 16, out = []; let t = plan.start;
    await Promise.all(['800 40px "Big Shoulders Display"', '700 30px Figtree', '600 30px Figtree', '400 30px Figtree'].map(f => document.fonts.load(f))).catch(() => {});
    for (let k = 0; k < plan.blocks.length; k += per) {
      const l = plan.blocks.slice(k, k + per), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { alpha: false, willReadFrequently: true }), T = (s, X, Y, font, col = '#1e1036', a = 'left') => { x.font = font; x.fillStyle = col; x.textAlign = a; x.fillText(s, X, Y); x.textAlign = 'left'; };
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.fillStyle = '#1e1036'; store.fitText(x, plan.name, m, m + 80, W - 2 * m, 104); T(`${SPORTS[plan.sport].name}, ${clock(plan.start)} to ${clock(plan.start + mins(plan))}, ${mins(plan)} minutes`, m, m + 134, `600 30px ${B}`, '#7b3fe4');
      const top = m + 176, rowH = Math.min(150, (H - top - 110) / Math.min(per, l.length));
      for (const [i, b] of l.entries()) {
        const y = top + i * rowH, p = find(b.play), mid = y + rowH / 2, X = m + 420, room = W - m - 160 - X; x.fillStyle = '#cfc4ea'; x.fillRect(m, y, W - 2 * m, 2); T(clock(t), m, mid + 11, `700 30px ${B}`, '#7b3fe4'); t += b.mins;
        if (p) { const q = { ...p, surface: 'white' }, bx = box(q), f = Math.min(200 / bx.w, (rowH - 18) / bx.h), pw = bx.w * f, ph = bx.h * f; x.drawImage(await store.image(picture(q, compute(q), 0, { scale: f / D * 1.333, attrs: `width="${Math.ceil(pw)}" height="${Math.ceil(ph)}"` })), m + 180 + (200 - pw) / 2, mid - ph / 2, pw, ph); }
        x.font = `700 32px ${B}`; let s = 32; while (x.measureText(name(b)).width > room && s > 20) x.font = `700 ${--s}px ${B}`; const say = note(b); T(name(b), X, say ? mid - 6 : mid + 11, `700 ${s}px ${B}`); if (say) { s = 24; x.font = `400 24px ${B}`; while (x.measureText(say).width > room && s > 16) x.font = `400 ${--s}px ${B}`; T(say, X, mid + 30, `400 ${s}px ${B}`, '#6f6590'); } T(`${b.mins} min`, W - m, mid + 11, `700 30px ${B}`, '#1e1036', 'right');
      }
      T("What's the call?", m, H - 56, `600 20px ${B}`, '#6f6590'); if (plan.blocks.length > per) T(`${k / per + 1} of ${Math.ceil(plan.blocks.length / per)}`, W - m, H - 56, `600 20px ${B}`, '#6f6590', 'right'); out.push({ canvas: c, w, h, links: [] });
    }
    return out;
  }
  addEventListener('input', e => { if (e.target.id === 'pl-name') { plan.name = e.target.value.trim() || 'Practice'; save(); } });
  addEventListener('change', e => { if (e.target.id === 'pl-start') { plan.start = +e.target.value; save(); draw(); } });
  const load = () => { plan = latest(); draw(); }, held = fn => b => edit(l => fn(l, +b.dataset.v));
  return {
    open(into) { el = into; stop(); load(); }, leave: stop, sport: load, again: () => draw(), back() { if (run) { stop(); draw(); scrollTo(0, 0); } }, space() { if (run) toggle(); return !!run; },
    act: {
      'pl-build': () => { if (!plan.blocks.length) { build(); return; } open('Build it again?', '<p>The blocks in this practice are swapped for a fresh plan. Your other practices stay as they are.</p><div class="two"><button class="btn quiet" data-act="close">Keep this one</button><button class="btn gold" data-act="pl-again">Build it again</button></div>'); }, 'pl-again': () => { shut(); build(); },
      'pl-pick': () => pick(kit, S.sport), 'pl-len': b => { plan.len = +b.dataset.v; save(); draw(); }, 'pl-less': held((l, i) => { l[i].mins = Math.max(1, l[i].mins - 1); }), 'pl-more': held((l, i) => { l[i].mins = Math.min(90, l[i].mins + 1); }), 'pl-edit': b => change(+b.dataset.v),
      'pl-up': held((l, i) => move(l, i, i - 1)), 'pl-down': held((l, i) => move(l, i, i + 1)), 'pl-off': held((l, i) => l.splice(i, 1)), 'pl-add': b => { const { v } = b.dataset; if (v === 'walk' || v === 'live') { which(v); return; } edit(l => l.push(make(v))); if (v === 'own' || v === 'skill') change(plan.blocks.length - 1); else toast(`${KINDS[v][1]} added at the end.`); },
      'pl-play': b => { shut(); edit(l => l.push(make(b.dataset.v, { play: b.dataset.id }))); toast(`${find(b.dataset.id).name} added at the end.`); }, 'pl-look': b => { const { id } = b.dataset; if (inLib(id)) kit.look(id); else kit.watch(find(id)); },
      'pl-new': () => { const n = all().filter(p => p.sport === S.sport).length; plan = fresh(); plan.name = n ? `Practice ${n + 1}` : 'Practice'; draw(); scrollTo(0, 0); }, 'pl-open': b => { plan = all().find(p => p.id === b.dataset.id); save(); draw(); }, 'pl-del': b => { store.remember('plans', all().filter(p => p.id !== b.dataset.id)); if (plan.id === b.dataset.id) plan = latest(); draw(); toast('Practice deleted.'); },
      'pl-run': () => start(), 'pl-stay': () => start(kept()), 'pl-end': () => kit.up(), 'pl-pause': toggle, 'pl-skip': () => { if (run.i + 1 < plan.blocks.length) go(run.i + 1); else finish(); }, 'pl-back': () => go(run.i - 1), 'pl-min': () => { if (run.paused) run.left += 60; else run.ends += 6e4; note1(); face(); },
      'pl-pdf': b => busy(b, async () => store.saveFile(store.fileName(plan.name, 'pdf'), await pdf(await sheets(), plan.name))), 'pl-print': b => busy(b, async () => printOut(await sheets())),
      'pl-copy': b => busy(b, async () => { let t = plan.start; const l = plan.blocks.map(k => { const s = `${clock(t)}  ${name(k)}, ${k.mins} min${note(k) ? `. ${note(k)}` : ''}`; t += k.mins; return s; }); await store.copyText(Promise.resolve([`${plan.name}, ${mins(plan)} minutes`, ...l].join('\n'))); toast('Copied.'); }),
    },
  };
};
