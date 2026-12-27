// Game day: every play on the call sheet as a big button, sorted by situation, with a count of what worked.
import { kids, isRead, stepName, whenText } from './engine.js';
import { SPORTS } from './sports.js';
import { Board, calm } from './board.js';
import { ICON } from './icons.js';
import { acts, calls, find, grouped, kindOf, pick } from './calls.js';
import { canStay, keepAwake, letSleep } from './awake.js';
import { can } from './offline.js';
import * as store from './store.js';
import { esc } from './util.js';

export default kit => {
  const { $, S, sports, paint, fill, pic, open, shut, toast, page } = kit; let el, kind = '', on = null, board = null, awake = store.recall('awake', true), y = 0;

  /* ---------- the count ---------- */
  // Today's calls in order, as [play id, 1 if it worked]. The numbers on the buttons are added up from it, so one can be taken back.
  const log = () => store.recall('game', {})[S.sport] || [], write = l => store.remember('game', { ...store.recall('game', {}), [S.sport]: l });
  const sum = id => log().reduce(([a, b], [p, ok]) => p === id ? [a + 1, b + ok] : [a, b], [0, 0]), words = ([a, b]) => a ? `${b} of ${a} worked` : 'Not called yet';

  /* ---------- the buttons ---------- */
  function draw() {
    if (on) return; const l = calls(S.sport), all = grouped(l), kinds = all.map(([k]) => k); if (!kinds.includes(kind)) kind = ''; const day = log(), good = day.filter(c => c[1]).length;
    paint(el, `<div class="wrap pg"><div class="ph with"><div><h1>Game day</h1><p>Tap a play to see it, then say how it went.</p></div><div class="pha"><button class="btn quiet" data-act="g-pick">${l.length ? 'Change plays' : 'Pick plays'}</button><button class="btn quiet" data-act="g-cards">Wristbands</button></div></div>
      ${sports('', S.sport)}
      ${kinds.length > 1 ? `<div class="filters" style="--n:${kinds.length + 1}">${['', ...kinds].map(k => `<button class="chip" data-act="g-kind" data-v="${esc(k)}" aria-pressed="${k === kind}">${k ? esc(k) : 'All'}</button>`).join('')}</div>` : ''}
      ${l.length ? all.filter(([k]) => !kind || k === kind).map(([k, items]) => `<section class="gset" data-key="${esc(k)}"><h2>${esc(k)}</h2><div class="bigs">${items.map(({ p, n }) => { const t = sum(p.id); return `<button class="gbig" data-act="g-call" data-id="${p.id}" data-n="${n}"><b class="num">${n}</b><span><b>${esc(p.name)}</b><small class="${t[0] ? 'has' : ''}">${words(t)}</small></span><span class="pic" data-keep data-of="${p.id}"></span></button>`; }).join('')}</div></section>`).join('') : '<div class="card nothing"><h2>No plays on the sheet</h2><p class="muted">Pick the plays you want on the sideline. They get a number, and the wristbands use the same ones.</p><button class="btn gold tall" data-act="g-pick">Pick plays</button></div>'}
      <section class="card gsum"><div><h3>This game</h3><p class="muted">${day.length ? `${day.length} call${day.length > 1 ? 's' : ''}, ${good} worked.` : 'No calls yet.'}</p></div><div class="gbtns"><button class="btn quiet" data-act="g-undo" ${day.length ? '' : 'disabled'}>Undo last</button><button class="btn quiet" data-act="g-copy" ${day.length ? '' : 'disabled'}>Copy count</button><button class="btn quiet" data-act="g-new" ${day.length ? '' : 'disabled'}>New game</button></div>
        ${canStay ? `<label class="tog"><span>Keep the screen on</span><input type="checkbox" data-act="g-awake" ${awake ? 'checked' : ''}></label>` : ''}${can ? '<div class="tog"><span>Use it with no signal</span><button class="btn quiet" data-act="offline">Set it up</button></div>' : ''}</section></div>`, 'calls');
    // a small picture on each button, made once and then left alone
    el.querySelectorAll('.gbig .pic').forEach(e => { if (e.of === e.dataset.of) return; e.of = e.dataset.of; e.innerHTML = pic(find(e.of)); }); fill(el);
  }

  /* ---------- one call ---------- */
  function call(id, n) {
    const p = find(id); if (!p) return; on = p; kit.deeper(); document.body.classList.add('showing'); const t = sum(id); let turn = 0;
    el.innerHTML = `<div class="stage calling"><div class="shead"><h1 class="${p.name.length > 28 ? 'wordy' : ''}">${esc(p.name)}</h1><button class="btn quiet" data-act="g-back">Back to calls</button></div><div class="stageb" id="g-board"></div>
      <div class="sside"><div class="meline"><b class="num">${n}</b><div><h2>${esc(kindOf(p))}</h2><p>${words(t)}</p></div></div><ol id="g-steps">${p.steps.map((s, i) => `<li><b>${esc(stepName(p, i))}</b><span></span></li>`).join('')}</ol><div class="two qdo"><button class="btn quiet" data-act="g-no">${ICON.close}It did not</button><button class="btn gold" data-act="g-yes">${ICON.check}It worked</button></div></div></div>`; el.key = 'call';
    // Around and around, taking the next option at every read, so a coach sees each answer.
    board = new Board($('#g-board'), { step: () => { if (!board.i) { p.steps.forEach((s, i) => { if (isRead(p, i)) { const k = kids(p, i); board.pick[s.id] = p.steps[k[turn % k.length]].id; } }); turn++; } [...$('#g-steps').children].forEach((e, i) => e.classList.toggle('on', i === board.i)); } });
    board.loop = true; board.load(p); [...$('#g-steps').children].forEach((e, i) => { const w = whenText(p, board.C, i); if (w) e.firstChild.textContent += '. ' + w; e.lastChild.textContent = p.steps[i].note || 'Watch the board.'; }); board.go(0); if (!calm.matches) board.start(); scrollTo(0, 0);
  }
  const quit = () => { board?.quit(); board = null; on = null; document.body.classList.remove('showing'); };
  function count(ok) { const p = on; write([...log(), [p.id, ok]]); const t = sum(p.id); toast(`${p.name}: ${t[1]} of ${t[0]} worked.`); kit.up(); }

  return {
    open(box) { el = box; quit(); draw(); if (awake) keepAwake(); }, leave() { quit(); letSleep(); }, sport() { kind = ''; draw(); }, again: draw, back() { if (!on) return; quit(); draw(); scrollTo(0, y); }, space() { board?.toggle(); return !!board; },
    act: {
      ...acts(kit), 'g-pick': () => pick(kit, S.sport), 'g-cards': () => { store.remember('print', { ...store.recall('print', {}), what: 'cards' }); page('print'); }, 'g-kind': b => { kind = b.dataset.v; draw(); }, 'g-call': b => { y = scrollY; call(b.dataset.id, b.dataset.n); }, 'g-back': () => kit.up(), 'g-yes': () => count(1), 'g-no': () => count(0),
      'g-undo': () => { const l = log(), [id] = l.pop(); write(l); draw(); toast(`Took back the last ${find(id)?.name || 'call'}.`); }, 'g-new': () => open('Start a new game?', `<p>The count for this game goes back to zero. Your plays and their numbers stay.</p><div class="two"><button class="btn quiet" data-act="close">Keep it</button><button class="btn gold" data-act="g-zero">New game</button></div>`), 'g-zero': () => { write([]); shut(); draw(); },
      'g-copy': b => kit.busy(b, async () => { const ids = [...new Set(log().map(c => c[0]))], l = ids.map(id => [find(id)?.name || 'A play that is gone', sum(id)]).sort((a, b) => b[1][0] - a[1][0]); await store.copyText(Promise.resolve(`${SPORTS[S.sport].name} calls\n` + l.map(([n, [a, w]]) => `${n}: ${w} of ${a} worked`).join('\n'))); toast('Copied.'); }),
      'g-awake': b => { awake = b.checked; store.remember('awake', awake); if (awake) keepAwake(); else letSleep(); },
    },
  };
};
