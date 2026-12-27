// Turns a play from js/library into one the rest of the site can use.
import { SPORTS, isBall } from './sports.js';
import { clean, newPlay, newStep, order, setView, tall } from './engine.js';

export function build(sport, d) {
  const S = SPORTS[sport], play = newPlay(sport, d.form, d.def, d.name, d.side), id = p => /^x/.test(p) ? 'd' + p.slice(1) : 'o' + p;
  play.id = 'ready_' + d.key; play.follow = d.def === 'man'; play.kind = d.kind; play.tips = d.tips; if (d.view) { setView(play, d.view); play.rot = tall(sport, d.view) ? 1 : 0; } if (Array.isArray(d.ball)) { play.ball = null; play.ballAt = d.ball; } else if (d.ball) { play.ball = id(String(d.ball)); play.ballAt = null; }
  play.steps = d.steps.map(([note, dur, ...rest]) => {
    const meta = rest.find(x => !Array.isArray(x)) || {}, acts = rest.filter(Array.isArray).map((line, k) => {
      const a = [...line], o = Array.isArray(a[a.length - 1]) || typeof a[a.length - 1] !== 'object' ? {} : a.pop(), [type, pid, ...to] = a, close = S.acts[type].close;
      const act = { id: 'k' + k, type, pid: id(String(pid)), t0: o.t ? o.t[0] : close ? null : 0, t1: o.t ? o.t[1] : close ? null : 1 };
      if (isBall(sport, type)) { if (Array.isArray(to[0])) act.pts = [to[0]]; else if (to[0]) act.to = id(String(to[0])); } else { act.pts = to; act.curve = S.curve; }
      return act;
    });
    return Object.assign(newStep(sport, acts, note, dur), { read: meta.read ? (d.side === 'd' ? 'o' : 'd') + meta.read : null, from: meta.from, when: meta.when || '' });
  });
  play.steps.forEach((s, i) => { s.prev = i ? play.steps[s.from ?? i - 1].id : null; delete s.from; }); order(play);
  return clean(play);
}
