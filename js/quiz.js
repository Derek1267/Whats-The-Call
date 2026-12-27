// The quiz: where do you go next? Every question comes straight from a play, so there is nothing for a coach to write.
import { LIBRARY } from './plays.js';
import { SPORTS, ours, theirs } from './sports.js';
import { compute, isRead, jobs, kids, position, sentence, whenText, who } from './engine.js';
import { letters, radius, wayOff } from './draw.js';
import { Board, calm, put } from './board.js';
import { ICON } from './icons.js';
import * as store from './store.js';
import { clamp, dist, esc, r2 } from './util.js';

const SPOT = 2.2, CLOSE = 4.6, LONG = 10; // how close counts, in player sizes, and how many questions in a mixed quiz
const UNIT = { m: 'm', yd: 'yards', ft: 'feet' }, KINDS = [
  ['next', 'Where do you finish?', 'Tap the board where your run ends.'], ['pass', 'Who gets it next?', 'Tap the teammate you give it to.'],
  ['quiz', 'What if?', 'The other team reacts. Pick your answer.'], ['play', 'What\'s the call?', 'Watch the first step, then name the play.'],
];
const mix = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);

export default kit => {
  const { $, S, cap, paint, side, sports, stepTitle, show, watch, mePlays, iPlay } = kit;
  let el, Q = null, board = null, from = null, over = null, set = { pool: 'lib', me: null }; // over: the quiz just finished, to come back to after watching a play

  /* ---------- making the questions ---------- */
  // Everything there is to ask one player about one play, in the order it happens.
  function questions(play, C, pid) {
    const r = SPORTS[play.sport].r, J = jobs(play, C, pid), out = [];
    play.steps.forEach((s, i) => {
      const c = C[i], run = dist(c.start[pid], c.end[pid]), pass = s.acts.map(a => c.flights[a.id]).find((f, k) => f?.to && s.acts[k].pid === pid && s.acts[k].type !== 'snap');
      const alone = !!c.run?.path[pid]; // somebody without a line of their own only gets asked about a real move
      if (run > r * (alone ? 3 : 2.4)) out.push({ kind: 'go', i }); else if (alone) { /* nothing to ask */ } else if (run < r * .3 && !J[i].length) out.push({ kind: 'go', i, stay: true });
      if (pass) out.push({ kind: 'pass', i, to: pass.to });
      const K = kids(play, i), say = K.map(k => J[k].length ? sentence(J[k]) : 'Hold your spot.'), all = [...new Set(say)];
      if (isRead(play, i) && s.read && (C[i].to.hold === pid || (play.side === 'd' && all.length > 1))) out.push({ kind: 'read', i, to: s.read });
      if (K.length > 1 && all.length > 1) K.forEach((k, n) => out.push({ kind: 'if', i: k, right: say[n], opts: all }));
    });
    return out.map(q => ({ ...q, play, C, pid, say: J[q.i].length ? sentence(J[q.i]) : 'Hold your spot.' }));
  }
  const LIB = { lib: ['play library'], libo: ['attack plays', 'o'], libd: ['defence plays', 'd'] };
  const plays = pool => LIB[pool] ? LIBRARY.filter(e => e.sport === S.sport && (!LIB[pool][1] || e.side === LIB[pool][1])).map(e => e.play) : pool === 'mine' ? store.allPlays().filter(p => p.sport === S.sport) : [find(pool)].filter(Boolean);
  const find = id => from?.play.id === id ? from.play : store.allPlays().find(p => p.id === id) || LIBRARY.find(e => e.id === id)?.play;
  // Watch the first step and name the play. The wrong names come from plays of the same kind first.
  function nameIt(play) {
    const near = LIBRARY.filter(e => e.sport === play.sport && e.name !== play.name), kind = LIBRARY.find(e => e.id === play.id)?.kind || play.kind, wrong = [...mix(near.filter(e => e.kind === kind)), ...mix(near.filter(e => e.kind !== kind))].slice(0, 3).map(e => e.name);
    return { kind: 'name', i: 0, play: { ...play, name: 'A play' }, real: play, C: compute(play), pid: null, right: play.name, opts: mix([play.name, ...wrong]), say: `This one is ${play.name}.` };
  }
  function build() {
    const list = plays(set.pool), one = list.length === 1;
    if (one) { const p = list[0], C = compute(p), P = side(p, ours(p)).find(q => q.l === set.me) || mix(side(p, ours(p))).find(q => questions(p, C, q.id).length); let stays = 0; return P ? questions(p, C, P.id).filter(q => !q.stay || ++stays < 3).slice(0, 14) : []; }
    const ask = []; for (const p of mix(list.filter(p => !set.me || side(p, ours(p)).some(q => q.l === set.me))).slice(0, 16)) { const C = compute(p), team = side(p, ours(p)); for (const P of set.me ? team.filter(q => q.l === set.me) : mix(team).slice(0, 3)) ask.push(...questions(p, C, P.id)); }
    // a bit of everything, and no play twice in a row where that can be helped
    const by = k => mix(ask.filter(q => q.kind === k && !q.stay)), box = { go: by('go'), pass: by('pass'), read: by('read'), if: by('if'), stay: mix(ask.filter(q => q.stay)) }, out = mix(list).slice(0, 2).map(nameIt), want = ['go', 'if', 'go', 'pass', 'go', 'read', 'go', 'stay', 'go', 'pass', 'if', 'go', 'go', 'go', 'stay', 'pass'];
    for (const k of want) { if (out.length >= LONG) break; const b = box[k], n = b.findIndex(q => out.filter(o => (o.real || o.play).id === q.play.id).length < 2); if (n >= 0) out.push(b.splice(n, 1)[0]); }
    const rest = mix(out), last = []; while (rest.length) { const n = rest.findIndex(q => (q.real || q.play).id !== (last.at(-1)?.real || last.at(-1)?.play)?.id); last.push(rest.splice(Math.max(0, n), 1)[0]); } return last;
  }

  /* ---------- picking a quiz ---------- */
  const key = () => [S.sport, set.pool, set.me || ''].join('|');
  function people() { // every position in these plays, by the name it has most often
    const all = new Map(); for (const p of plays(set.pool)) for (const q of side(p, ours(p))) { const n = q.name && !LIB[set.pool] ? q.name : cap(position(p, q) || ''); if (!all.has(q.l)) all.set(q.l, { k: 0, names: {} }); const a = all.get(q.l); a.k++; a.names[n] = (a.names[n] || 0) + 1; }
    for (const a of all.values()) a.n = Object.entries(a.names).sort((x, y) => y[1] - x[1])[0][0]; const l = [...all].filter(([, a]) => a.k > 1 || plays(set.pool).length < 3); return l.every(([k]) => +k) ? l.sort((a, b) => a[0] - b[0]) : l.sort((a, b) => b[1].k - a[1].k);
  }
  function setup() {
    stop(); document.body.classList.remove('showing'); const mine = store.allPlays().filter(p => p.sport === S.sport), one = !LIB[set.pool] && set.pool !== 'mine' && find(set.pool); if ((!one || one.sport !== S.sport) && !LIB[set.pool] && set.pool !== 'mine') set.pool = 'lib'; if (set.pool === 'mine' && !mine.length) set.pool = 'lib';
    const l = people(); if (set.me && !l.some(([k]) => k === set.me)) set.me = null; const best = store.recall('best', {})[key()], opt = (v, n, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(n)}</option>`, grp = (n, ps) => ps.length ? `<optgroup label="${n}">${ps.map(p => opt(p.id, p.name, set.pool === p.id)).join('')}</optgroup>` : '';
    paint(el, `<div class="wrap pg"><div class="ph"><h1>Quiz</h1><p>Where do you go next? Find out before the whistle does.</p></div>
      ${sports('', S.sport)}
      <div class="split"><section class="card"><label class="field"><span>Which plays?</span><select id="q-pool"><optgroup label="Mixed">${Object.entries(LIB).map(([k, [n]]) => opt(k, `${SPORTS[S.sport].name} ${n}`, set.pool === k)).join('')}${mine.length ? opt('mine', 'All my plays', set.pool === 'mine') : ''}</optgroup>${grp('My plays', mine)}${['o', 'd'].map(t => grp(t === 'd' ? 'One defence play' : 'One attack play', LIBRARY.filter(e => e.sport === S.sport && e.side === t))).join('')}</select></label>
        <label class="field"><span>Who are you?</span><select id="q-me">${opt('', 'Anyone, mix it up', !set.me)}${l.map(([k, a]) => opt(k, a.n ? `${k}, ${a.n}` : k, k === set.me)).join('')}</select></label>
        <button class="btn gold tall" data-act="q-go">Start the quiz</button><p class="muted">${best ? `Your best here is ${best[0]} of ${best[1]}.` : 'No score here yet. Go set one.'}</p></section>
        <section class="qkinds">${KINDS.map(([i, h, t]) => `<div>${ICON[i]}<h3 aria-level="2">${h}</h3><p>${t}</p></div>`).join('')}</section></div></div>`, 'setup');
  }
  function begin(list) {
    if (!list.length) { kit.toast(set.me ? `${set.me} does not have to go anywhere there. Pick somebody else.` : 'There is nothing to ask about that yet. Draw some lines first.'); return; }
    if (set.me) iPlay(S.sport, set.me); Q = { list, n: 0, marks: [] }; if (!from) kit.deeper(); document.body.classList.add('showing'); scrollTo(0, 0);
    el.innerHTML = `<div class="stage quizzing"><div class="shead"><h1 id="q-name"></h1><button class="btn quiet" data-act="q-quit">End quiz</button></div><div class="stageb" id="q-board" tabindex="0" role="application" aria-label="Board. Arrow keys move your marker."></div>
      <div class="sside"><div class="qtop"><b id="q-count"></b><span id="q-right"></span></div><div class="qbar">${list.map(() => '<i></i>').join('')}</div><div id="q-who"></div><div class="qask"><p id="q-when"></p><h2 id="q-ask"></h2></div><div id="q-opts"></div><div class="qres" id="q-res" aria-live="polite"></div><div class="two qdo" id="q-do"></div></div></div>`; el.key = 'quiz';
    board = new Board($('#q-board'), {
      opts: () => ({ sel: Q.q.pid, secret: !Q.done, blind: !Q.done && Q.q.kind === 'read', group: Q.done && Q.q.to ? [Q.q.to] : Q.tap ? [Q.tap] : [] }), draw: mark,
      // one step at a time. The first step of a play to name runs over and over, and the whole play follows once it has its name.
      wait: () => { if (Q.q.kind !== 'name') { board.stop(); board.draw(); return true; } if (Q.done) return false; board.t = 0; board.hold = .7; board.draw(); return true; },
    });
    wire($('#q-board')); ask();
  }
  const stop = () => { board?.quit(); board = null; };

  /* ---------- one question ---------- */
  const ASK = { go: 'Where do you finish?', pass: 'You have the ball. Who gets it next?', read: 'Who do you read?', if: 'What do you do?', name: 'Which play is this?' };
  const HINT = { go: 'Tap the board where you end up. Drag to adjust it.', pass: 'Tap a teammate on the board.', read: 'Tap one of their players on the board.', if: 'Pick one. Then watch it happen.', name: 'Watch the first step as often as you like.' };
  function ask() {
    const q = Q.q = Q.list[Q.n], { play, C, pid, i, kind } = q, P = play.players.find(p => p.id === pid); Object.assign(Q, { done: false, tap: null, at: null, dragging: false }); board.stop();
    $('#q-name').textContent = kind === 'name' ? 'What\'s the call?' : play.name; $('#q-name').className = $('#q-name').textContent.length > 28 ? 'wordy' : ''; $('#q-count').textContent = `Question ${Q.n + 1} of ${Q.list.length}`;
    $('#q-who').innerHTML = P ? `<div class="meline"><span class="bdg o" style="--c:${play.off}">${esc(P.l)}</span><div><h2>You are ${esc(P.name || P.l)}</h2><p>${esc(cap(position(play, P) || 'player'))}</p></div></div>` : ''; $('.quizzing').classList.toggle('choices', !!q.opts);
    $('#q-when').textContent = kind === 'if' ? whenText(play, C, i) : kind === 'name' ? 'First step' : stepTitle(play, C, i); $('#q-ask').textContent = ASK[kind];
    $('#q-opts').innerHTML = q.opts ? `<div class="opts">${q.opts.map((o, n) => `<button data-act="q-pick" data-v="${n}"><b>${'ABCD'[n]}</b><span>${esc(o)}</span></button>`).join('')}</div>` : '';
    say('', HINT[kind]); acts(); score(); board.load(play, C, i); board.t = kind === 'read' ? 1 : 0; board.step = null; board.draw(); // a read is made at the end of the step
    if (kind === 'name' && !calm.matches) board.start(); $('.quizzing .sside').scrollTop = 0;
  }
  const say = (h, t, cls = '') => { const e = $('#q-res'); e.className = 'qres ' + cls; e.innerHTML = `${h ? `<h3>${cls ? ICON[cls === 'no' ? 'close' : 'check'] : ''}${h}</h3>` : ''}<p>${esc(t)}</p>`; };
  const acts = () => { const k = Q.q.kind; paint($('#q-do'), Q.done ? `<button class="btn quiet" data-act="q-again">${ICON.loop}Watch it again</button><button class="btn gold" data-act="q-next">${Q.n + 1 < Q.list.length ? 'Next' : 'See my score'}</button>` : Q.q.opts ? '<button class="btn quiet span" data-act="q-skip">Not sure</button>' : `<button class="btn quiet" data-act="${k === 'go' ? 'q-stay' : 'q-skip'}">${k === 'go' ? 'I stay here' : 'Not sure'}</button><button class="btn gold" data-act="q-check" ${Q.tap || Q.at ? '' : 'disabled'}>Check</button>`, Q.done ? 'done' : 'ask'); };
  const score = () => { $('#q-right').textContent = `${Q.marks.filter(Boolean).length} right`; [...el.querySelectorAll('.qbar i')].forEach((e, n) => { e.className = n === Q.n && Q.marks[n] == null ? 'at' : Q.marks[n] == null ? '' : Q.marks[n] ? 'yes' : 'no'; }); };
  function answer(right, h, t) {
    Q.done = true; Q.marks[Q.n] = right; if (Q.q.kind === 'name') { $('#q-name').textContent = Q.q.right; } say(h, t, right ? 'yes' : 'no'); acts(); score(); board.go(Q.q.i); if (calm.matches) { board.t = 1; board.draw(); } else board.start();
  }
  const right = () => mix(['Spot on.', 'That\'s it.', 'Yes. Nailed it.'])[0];
  function check() {
    const { q } = Q, { play, C, i, pid, kind } = q; if (Q.done) return;
    if (kind === 'go') { const d = dist(Q.at, C[i].end[pid]) / SPORTS[play.sport].r, off = Math.max(1, Math.round(d * SPORTS[play.sport].r)); answer(d <= CLOSE, d <= SPOT ? right() : d <= CLOSE ? 'Close enough.' : 'Not quite.', (d <= SPOT ? '' : `You were ${off} ${off === 1 ? { m: 'm', yd: 'yard', ft: 'foot' }[SPORTS[play.sport].unit] : UNIT[SPORTS[play.sport].unit]} off. `) + q.say); }
    else { const ok = Q.tap === q.to, w = cap(who(play, q.to)); answer(ok, ok ? right() : 'Not this time.', kind === 'pass' ? `${w} gets it. ${q.say}` : `${w} is the one to read. What they do next decides your next step.`); }
  }
  // Where the player thinks they end up: a copy of them in gold, with a dashed line from where they start.
  function mark() {
    if (!board?.svg) return; const { q, at } = Q; if (!at) { put(board.over, ''); return; } const { play, C, i, pid } = q, r = radius(play, board.scale), a = C[i].start[pid], far = dist(a, at) > r * 2.2, P = play.players.find(p => p.id === pid), fs = letters(P.l, r);
    put(board.over, `<g opacity="${Q.done ? .75 : 1}">${far && !Q.done ? `<path d="M${a.map(r2).join(' ')}L${at.map(r2).join(' ')}" stroke="#f5b400" stroke-width="${r * .2}" stroke-dasharray="${r * .5} ${r * .42}" stroke-linecap="round"/>` : ''}<g transform="translate(${at.map(r2).join(' ')})${board.turn}"><circle r="${r * 1.05}" fill="#f5b400" fill-opacity=".9" stroke="#1e1036" stroke-width="${r * .14}"/><text text-anchor="middle" y="${r2(fs * .355)}" font-size="${r2(fs)}" font-weight="700" fill="#1e1036">${esc(P.l)}</text></g></g>`);
  }
  function wire(b) {
    const place = e => {
      if (!Q || Q.done || !board?.svg) return false; const { kind, play, C, i } = Q.q, pt = board.pt(e), [x, y, w, h] = SPORTS[play.sport].views[play.view].box;
      if (kind === 'go') { Q.at = [clamp(pt[0], x + .4, x + w - .4), clamp(pt[1], y + .4, y + h - .4)]; acts(); mark(); return true; }
      if (kind !== 'pass' && kind !== 'read') return false; const team = kind === 'read' ? theirs(play) : ours(play), max = Math.max(radius(play, board.scale) * 1.8, 30 / board.scale);
      const hit = play.players.filter(p => p.team === team && p.id !== Q.q.pid).map(p => [dist(C[i].at(p.id, board.t), pt), p.id]).sort((p, q) => p[0] - q[0])[0]; if (hit && hit[0] < max) { Q.tap = hit[1]; acts(); board.draw(); } else say('', kind === 'read' ? 'Tap one of their players. They are the square ones.' : 'Tap one of your teammates. They are the round ones.'); return false;
    };
    b.addEventListener('pointerdown', e => { if (e.button) return; if (place(e)) { Q.dragging = true; b.setPointerCapture(e.pointerId); } }); b.addEventListener('pointermove', e => { if (Q?.dragging) place(e); });
    for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { if (Q) Q.dragging = false; });
    b.addEventListener('keydown', e => {
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (e.key === 'Enter' && Q.at) { e.preventDefault(); check(); return; } if (!d || Q.q.kind !== 'go' || Q.done) return; e.preventDefault();
      const { play, C, i, pid } = Q.q, k = SPORTS[play.sport].r, [x, y, w, h] = SPORTS[play.sport].views[play.view].box, [dx, dy] = wayOff(play, d), a = Q.at || C[i].start[pid]; Q.at = [clamp(a[0] + dx * k, x + .4, x + w - .4), clamp(a[1] + dy * k, y + .4, y + h - .4)]; acts(); mark();
    });
  }

  /* ---------- the score ---------- */
  function finish() {
    const n = Q.marks.filter(Boolean).length, of = Q.list.length, best = store.recall('best', {}), was = best[key()]; stop(); if (!Q.redo && (!was || n / of > was[0] / was[1])) store.remember('best', { ...best, [key()]: [n, of] }); document.body.classList.remove('showing'); scrollTo(0, 0); Q.over = true; total();
  }
  function total() {
    const n = Q.marks.filter(Boolean).length, of = Q.list.length, miss = of - n, words = n === of ? 'You know this one cold.' : n / of >= .8 ? 'Nearly there. Clean up the ones you missed.' : n / of >= .5 ? 'A good start. Run it back.' : 'Watch the plays a few times, then try again.';
    paint(el, `<div class="wrap pg"><div class="ph"><h1>${n} of ${of}</h1><p>${words}</p></div><div class="acts3"><button class="btn gold" data-act="q-go">Try again</button><button class="btn quiet" data-act="q-redo" ${miss ? '' : 'disabled'}>The ones I missed</button><button class="btn quiet" data-act="q-quit">${from ? 'Back to the play' : 'Pick another quiz'}</button></div>
      <ul class="qlist">${Q.list.map((q, k) => `<li class="${Q.marks[k] ? 'yes' : 'no'}"><i>${ICON[Q.marks[k] ? 'check' : 'close']}</i><div><b>${esc((q.real || q.play).name)}</b><span>${esc(q.kind === 'name' ? 'Which play is this?' : `${stepTitle(q.play, q.C, q.i)}. ${q.say}`)}</span></div><button class="btn quiet sm" data-act="q-see" data-v="${k}">Watch it</button></li>`).join('')}</ul></div>`, 'score' + of + n);
  }
  const quit = () => { stop(); document.body.classList.remove('showing'); if (from) { const { play, me, guest } = from; Q = null; show(play, guest, false, me); } else { Q = null; scrollTo(0, 0); setup(); } };
  addEventListener('change', e => { if (e.target.id === 'q-pool') { set.pool = e.target.value; setup(); } if (e.target.id === 'q-me') { set.me = e.target.value || null; setup(); } });
  return {
    // arg: { play, me, guest } from the team view. Without it, the page asks what to be quizzed on.
    open(box, arg, moved) {
      el = box; if (moved && over && over.sport === S.sport) { ({ Q, from, set } = over); over = null; total(); return; } over = Q = null; from = arg?.play ? { play: arg.play, me: arg.play.players.find(p => p.id === arg.me)?.l || null, guest: arg.guest } : null; set = { pool: from ? from.play.id : 'lib', me: from ? from.me : mePlays(S.sport) || null }; if (from) { S.sport = from.play.sport; if (from.me) { begin(build()); return; } } setup();
    },
    leave() { stop(); over = Q?.over ? { Q, from, set, sport: S.sport } : null; Q = null; }, back() { if (Q) quit(); }, space() { if (!Q || Q.over || !board) return false; board.go(Q.q.i); board.start(); return true; }, sport() { set.me = mePlays(S.sport) || null; from = null; set.pool = 'lib'; setup(); },
    act: {
      'q-go': () => begin(build()), 'q-quit': () => { if (from) quit(); else kit.up(); }, 'q-check': check, 'q-next': () => { if (++Q.n < Q.list.length) ask(); else finish(); }, 'q-again': () => { board.go(Q.q.i); board.start(); }, 'q-skip': () => { const { q } = Q; answer(false, 'Here it is.', q.kind === 'read' ? `${cap(who(q.play, q.to))} is the one to read.` : q.say); },
      'q-stay': () => { Q.at = [...Q.q.C[Q.q.i].start[Q.q.pid]]; mark(); check(); }, 'q-pick': b => { const { q } = Q; if (Q.done) return; const o = q.opts[+b.dataset.v], ok = o === q.right; el.querySelectorAll('.opts button').forEach((e, n) => e.classList.add(q.opts[n] === q.right ? 'yes' : n === +b.dataset.v ? 'no' : 'dim')); answer(ok, ok ? right() : 'Not this time.', q.kind === 'name' ? q.say : q.right); },
      'q-redo': () => { const l = Q.list.filter((q, k) => !Q.marks[k]); begin(l); Q.redo = true; }, 'q-see': b => { const q = Q.list[+b.dataset.v], p = q.real || q.play; watch(p, p.players.find(x => x.id === q.pid)?.l); },
    },
  };
};
