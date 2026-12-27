// Everything that differs between sports: the playing area, the tools, the formations.
// Coordinates are real units (metres, yards for football, feet for hockey). Attack always goes up, towards y = 0.
import { P, flipX, path, sh, swap } from './setup.js';
import hockey from './sports/hockey.js';
import soccer from './sports/soccer.js';

/* ---------- playing areas ---------- */
function court(c) {
  const hoop = `<g><rect x="5.05" y="0" width="4.9" height="5.8" fill="${c.key}" stroke-width=".07"/>
    ${path('M5.7 5.8A1.8 1.8 0 0 0 9.3 5.8', .07)}${path('M.9 0V2.99A6.75 6.75 0 0 0 14.1 2.99V0', .07)}${path('M6.225 1.2V1.575A1.275 1.275 0 0 0 8.775 1.575V1.2', .05)}
    ${path([1.775, 2.625, 3.025, 3.875, 4.725].map(y => `M5.02 ${y}h-.12M9.98 ${y}h.12`).join('') + 'M0 8.3H-.15M15 8.3H15.15', .05)}
    ${path('M6.6 1.2H8.4', .1)}<circle cx="7.5" cy="1.575" r=".23" fill="none" stroke="${c.hot}" stroke-width=".09"/></g>`;
  return `<rect x="-3" y="-3" width="21" height="34" fill="${c.out}"/><rect width="15" height="28" fill="${c.floor}"/>
    ${c.stripe ? Array.from({ length: 8 }, (_, i) => `<rect x="${i * 1.875}" width=".9375" height="28" fill="${c.stripe}"/>`).join('') : ''}
    <g stroke="${c.line}">${hoop}<g transform="rotate(180 7.5 14)">${hoop}</g>
    <circle cx="7.5" cy="14" r="1.8" fill="${c.key}" stroke-width=".07"/><path d="M0 14H15" stroke-width=".07"/><rect width="15" height="28" fill="none" stroke-width=".09"/></g>`;
}
function gridiron(c) {
  let s = `<rect x="-8" y="-6" width="70" height="132" fill="${c.out}"/><rect width="53.33" height="120" fill="${c.floor}"/>`;
  for (let i = 0; i < 10; i += 2) s += `<rect y="${10 + i * 10}" width="53.33" height="10" fill="${c.stripe || 'none'}"/>`;
  s += `<rect width="53.33" height="10" fill="${c.key}"/><rect y="110" width="53.33" height="10" fill="${c.key}"/><g stroke="${c.line}" stroke-width=".16">`;
  for (let y = 10; y <= 110; y += 5) s += `<path d="M0 ${y}H53.33" ${y % 10 ? 'stroke-opacity=".5"' : ''} ${y === 10 || y === 110 ? 'stroke-width=".4"' : ''}/>`;
  let h = ''; for (let y = 11; y < 110; y++) if (y % 5) h += `M.4 ${y}h.9M17.4 ${y}h.8M35.1 ${y}h.8M52 ${y}h.9`;
  s += `<path d="${h}" stroke-opacity=".6"/><rect width="53.33" height="120" fill="none" stroke-width=".4"/></g>`;
  s += `<path d="M26.17 13h1M26.17 107h1" stroke="${c.line}" stroke-width=".2"/><path d="M22.78 0H30.55M22.78 120H30.55" stroke="${c.hot}" stroke-width=".7" stroke-linecap="round"/>`;
  for (let y = 20; y <= 100; y += 10) { const n = Math.min(y - 10, 110 - y); for (const [x, a] of [[8, 90], [45.33, -90]]) s += `<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})" text-anchor="middle" dominant-baseline="central" font-size="3" font-weight="700" letter-spacing="1" fill="${c.line}" fill-opacity=".45">${n}</text>`; }
  return s;
}
// Flag football: 30 by 70 yards, with a no-run zone 5 yards before each line you have to reach.
function flagField(c) {
  let s = `<rect x="-20" y="20" width="94" height="96" fill="${c.out}"/><rect x="11.67" y="33" width="30" height="70" fill="${c.floor}"/>`;
  for (let y = 43; y < 93; y += 10) s += `<rect x="11.67" y="${y}" width="30" height="5" fill="${c.stripe || 'none'}"/>`;
  s += `<rect x="11.67" y="33" width="30" height="10" fill="${c.key}"/><rect x="11.67" y="93" width="30" height="10" fill="${c.key}"/><g stroke="${c.line}" fill="none" stroke-width=".16">
    <path d="M11.67 53h30M11.67 58h30M11.67 78h30M11.67 83h30" stroke-opacity=".4"/><path d="M11.67 48h30M11.67 63h30M11.67 73h30M11.67 88h30" stroke-dasharray="1 .8" stroke-width=".2"/>
    <path d="M11.67 43h30M11.67 68h30M11.67 93h30" stroke-width=".4"/><rect x="11.67" y="33" width="30" height="70" stroke-width=".4"/></g>`;
  for (const [y, t] of [[38, 'END ZONE'], [45.5, 'NO-RUN ZONE'], [65.5, 'NO-RUN ZONE'], [70.5, 'NO-RUN ZONE'], [90.5, 'NO-RUN ZONE'], [98, 'END ZONE']]) s += `<text x="12.6" y="${y}" dominant-baseline="central" font-size="1.3" font-weight="700" letter-spacing=".1" fill="${c.line}" fill-opacity=".55">${t}</text>`;
  return s;
}
function pitch(c) {
  let s = `<rect x="-8" y="-6" width="86" height="132" fill="${c.out}"/><rect width="70" height="120" fill="${c.floor}"/>`;
  for (let i = 0; i < 10; i += 2) s += `<rect y="${10 + i * 10}" width="70" height="10" fill="${c.stripe || 'none'}"/>`;
  s += `<rect width="70" height="10" fill="${c.key}"/><rect y="110" width="70" height="10" fill="${c.key}"/><g stroke="${c.line}" stroke-width=".2" fill="none">
    <path d="M0 10H70M0 110H70M0 60H70M0 32H70M0 88H70" stroke-width=".28"/><path d="${[50, 70].flatMap(y => [5, 15, 25, 35, 45, 55, 65].map(x => `M${x - 2.5} ${y}h5`)).join('')}M35 59.75v.5"/>
    <path d="${[15, 32, 50, 60, 70, 88, 105].flatMap(y => [5, 15, 55, 65].map(x => `M${x} ${y - 2.5}v5`)).join('')}${[15, 105].flatMap(y => [5, 15, 35, 55, 65].map(x => `M${x - 2.5} ${y}h5`)).join('')}" stroke-opacity=".6"/>
    <rect width="70" height="120" stroke-width=".35"/><g stroke="${c.hot}" stroke-width=".7" stroke-linecap="round"><path d="M32.2 10H37.8M32.2 110H37.8"/></g></g>`;
  for (const [y, t] of [[32, '22'], [50, '10'], [60, '50'], [70, '10'], [88, '22']]) s += `<text x="2.4" y="${y - 1.6}" text-anchor="middle" font-size="2.2" font-weight="700" fill="${c.line}" fill-opacity=".6">${t}</text>`;
  return s;
}

export const SURFACES = {
  purple: { name: 'Purple', c: { out: '#160d2b', floor: '#291950', stripe: '#2f1d5b', key: '#452a86', line: '#b9a8e6', hot: '#f5b400' } },
  real: { name: 'Real' }, // wood, grass or ice, filled in per sport
  white: { name: 'Whiteboard', c: { out: '#ffffff', floor: '#ffffff', stripe: '', key: '#efeaf9', line: '#8d80ad', hot: '#7b3fe4' } },
};
const WOOD = { out: '#6b3f1d', floor: '#d8a566', stripe: '#d19c5b', key: '#b9743a', line: '#ffffff', hot: '#d93a16' };
const GRASS = { out: '#1f5a30', floor: '#2f7d43', stripe: '#33874a', key: '#256a39', line: '#ffffff', hot: '#ffffff' };
export const surface = play => play.surface === 'real' ? SPORTS[play.sport].look || GRASS : (SURFACES[play.surface] || SURFACES.purple).c;

/* ---------- formation helpers ---------- */
const line5 = L => P(['LT', 21.07, L + 1], ['LG', 23.87, L + 1], ['C', 26.67, L + .9], ['RG', 29.47, L + 1], ['RT', 32.27, L + 1]);
const manUp = o => o.map(p => {
  const h = [7.5, 1.575], d = Math.hypot(h[0] - p.x, h[1] - p.y) || 1, k = Math.min(1.45, d * .45), q = { l: p.l, x: p.x + (h[0] - p.x) / d * k, y: Math.max(.6, p.y + (h[1] - p.y) / d * k) };
  return o.some(b => b !== p && Math.hypot(b.x - q.x, b.y - q.y) < 1.1) ? { l: p.l, x: p.x + 1.35, y: p.y } : q; // step to the side when players are stacked
});

// Rugby backs spread to the right (d = 1) or left (d = -1) of a set piece at x. Everyone not in the scrum is 5 m behind it.
const flat = v => Math.min(66, Math.max(4, v));
const backs = (x, L, d) => P([10, flat(x + 12 * d), L + 12.4], [12, flat(x + 20 * d), L + 14], [13, flat(x + 28 * d), L + 15.4], [d > 0 ? 14 : 11, flat(x + 41 * d), L + 16.4], [d > 0 ? 11 : 14, flat(x - 16 * d), L + 13], [15, flat(x + 24 * d), L + 20.6]);
// A scrum: [label, across, back]. 1 and 4 are always on their own left and 3 and 5 on the right. Only 6 (short side) and 7 (open side) change with the touchline.
const PACK = [[1, -2.4, 1.25], [2, 0, 1.25], [3, 2.4, 1.25], [4, -1.2, 3.55], [5, 1.2, 3.55], [6, -3.7, 3.4], [7, 3.7, 3.4], [8, 0, 5.9]];
const set8 = (x, L, open = 1) => P(...PACK.map(([l, dx, dy]) => [l, x + dx * (l > 5 ? open : 1), L + dy]));
// The same football formation to the other side. The line and the quarterback stay where they are.
const across = (form, L) => SPORTS.football.offence[form].at(L).map(p => /^([LR][TG]|C|QB)$/.test(p.l) ? p : { ...p, x: 53.34 - p.x });
// Lineouts stand between the 5 and 15 metre lines. Seven only fit when every second player is drawn a step back.
const LINE5 = [[1, 5.4, 1.25], [4, 7.7, 1.25], [3, 10, 1.25], [5, 12.3, 1.25], [6, 14.6, 1.25]];
const LINE7 = [1, 4, 3, 5, 6, 8, 7].map((l, i) => [l, 5.4 + i * 1.55, i % 2 ? 3 : 1.25]);
const from = (L, rows) => P(...rows.map(([l, x, y]) => [l, x, L + y]));
const deep = l => l.map(p => ({ ...p, y: Math.max(8, p.y) })); // nobody waits further back than just behind their own try line

export const SPORTS = {
  basketball: {
    name: 'Basketball', place: 'court', unit: 'm', area: court, real: 'Hardwood', look: WOOD, W: 15, H: 28, hoop: [7.5, 1.575], gap: 1.45, r: .62, ball: .3, max: 7.5, passV: 12, curve: true, dur: 2, near: 1, fixed: true,
    los: { half: 0, full: 0 },
    views: { half: { name: 'Half court', box: [-.9, -1.9, 16.8, 14.3] }, full: { name: 'Full court', box: [-.9, -1.9, 16.8, 31.8] } },
    acts: {
      cut: { name: 'Cut', verb: 'Cut', style: 'solid', tip: 'Drag from a player to draw where they cut.' },
      dribble: { name: 'Dribble', verb: 'Dribble', style: 'zig', tip: 'Drag from the ball handler to draw the drive.' },
      screen: { name: 'Screen', verb: 'Set a screen', style: 'tee', at: true, tip: 'Drag from a player to the spot where they screen.' },
      pass: { name: 'Pass', verb: 'Pass', ball: true, tip: 'Drag from the ball to a teammate, or to anywhere on their line.' },
      lob: { name: 'Lob', verb: 'Lob', ball: true, high: true, tip: 'Drag from the ball to a teammate. The ball goes over the top.' },
      shot: { name: 'Shot', verb: 'Shoot', ball: true, high: true, goal: [7.5, 1.575], tip: 'Tap the player with the ball to shoot.' },
      slide: { name: 'Slide', verb: 'Slide', style: 'solid', d: true, tip: 'Drag from a defender to draw where they slide.' },
      closeout: { name: 'Close out', verb: 'Close out', style: 'twin', d: true, tip: 'Drag from a defender to the shooter they sprint out to.' },
      trap: { name: 'Trap', verb: 'Trap', style: 'hit', at: true, d: true, tip: 'Drag from a defender to where they double the ball.' },
      boxout: { name: 'Box out', verb: 'Box out', style: 'tee', at: true, d: true, tip: 'Drag from a defender to the player they keep off the rebound.' },
    },
    offence: {
      four: { name: '4 out, 1 in', ball: '1', at: () => P([1, 7.5, 10.2], [2, 13.7, 6.6], [3, 1.3, 6.6], [4, .8, 1.7], [5, 10.4, 3.1]) },
      five: { name: '5 out', ball: '1', at: () => P([1, 7.5, 10.2], [2, 13.2, 7.4], [3, 1.8, 7.4], [4, .8, 1.7], [5, 14.2, 1.7]) },
      horns: { name: 'Horns', ball: '1', at: () => P([1, 7.5, 10.6], [2, 14.2, 1.7], [3, .8, 1.7], [4, 4.7, 6.4], [5, 10.3, 6.4]) },
      high: { name: '1-4 high', ball: '1', at: () => P([1, 7.5, 10.6], [2, 13.7, 6.2], [3, 1.3, 6.2], [4, 5.2, 6], [5, 9.8, 6]) },
      box: { name: 'Box, baseline inbound', ball: '3', at: () => P([1, 4.8, 6.2], [2, 10.2, 6.2], [3, 4, -.7], [4, 4.8, 2.9], [5, 10.2, 2.9]) },
      low14: { name: '1-4 low', ball: '1', at: () => P([1, 7.5, 10.2], [2, 14.2, 1.7], [3, .8, 1.7], [4, 4.6, 2.4], [5, 10.4, 2.4]) },
      twobig: { name: '3 out, 2 in', ball: '1', at: () => P([1, 7.5, 10.2], [2, 13.4, 7], [3, 1.6, 7], [4, 4.6, 3.2], [5, 10.4, 3.2]) },
      stack: { name: 'Stack, baseline inbound', ball: '3', at: () => P([3, 4, -.7], [5, 5.4, 2.4], [4, 5.4, 3.9], [2, 5.4, 5.4], [1, 5.4, 6.9]) },
      side: { name: 'Sideline inbound', ball: '3', at: () => P([3, -.3, 8.4], [1, 6, 8.8], [2, 13.8, 2], [4, 4.7, 5.6], [5, 9.9, 5.8]) },
      break3: { name: 'Fast break, 3 lanes', ball: '1', view: 'full', at: () => P([1, 7.5, 20], [2, 13.4, 19], [3, 1.6, 19]) },
      break5: { name: 'Fast break, everyone', ball: '1', view: 'full', at: () => P([1, 7.5, 20], [2, 13.4, 19], [3, 1.6, 19], [4, 5.4, 24.4], [5, 9.6, 22.4]) },
      inb: { name: 'Full court inbound', ball: '3', view: 'full', at: () => P([3, 9.8, 28.7], [1, 7.5, 23.4], [2, 11.8, 20.6], [4, 4.4, 15.6], [5, 10.4, 6.6]) },
      three: { name: '3 on 3', ball: '1', at: () => P([1, 7.5, 9.8], [2, 13, 6.2], [3, 2, 6.2]) },
      empty: { name: 'Empty court', at: () => [] },
    },
    defence: {
      none: { name: 'No defence', at: () => [] },
      man: { name: 'Man to man', at: (L, o) => manUp(o) },
      z23: { name: '2-3 zone', at: () => P([1, 5.6, 7.6], [2, 9.4, 7.6], [3, 2.8, 4], [4, 12.2, 4], [5, 7.5, 3.6]) },
      z32: { name: '3-2 zone', at: () => P([1, 7.5, 8.4], [2, 12, 6.6], [3, 3, 6.6], [4, 4.9, 2.9], [5, 10.1, 2.9]) },
      z122: { name: '1-2-2 zone', at: () => P([1, 7.5, 9], [2, 11.6, 6.4], [3, 3.4, 6.4], [4, 4.9, 2.7], [5, 10.1, 2.7]) },
      box1: { name: 'Box and one', at: (L, o) => { const s = o.find(p => p.l === '1') || { x: 7.5, y: 10.2 }; return [...manUp([s]).map(p => ({ ...p, l: '1' })), ...P([2, 10.6, 6], [3, 4.4, 6], [4, 4.9, 2.8], [5, 10.1, 2.8])]; } },
      two: { name: 'Two back on defence', view: 'full', at: () => P([1, 7.5, 8.6], [2, 7.5, 4]) },
      back3: { name: 'Three back on defence', view: 'full', at: () => P([1, 7.5, 11], [2, 10.6, 6.4], [3, 4.4, 6.4]) },
      p1211: { name: '1-2-1-1 press', view: 'full', at: () => P([4, 9.2, 26.8], [1, 11.2, 22.4], [2, 4.4, 22.4], [3, 7.5, 16.6], [5, 7.5, 6.4]) },
      p221: { name: '2-2-1 press', view: 'full', at: () => P([1, 10.2, 21.8], [2, 4.8, 21.8], [3, 10.4, 14.2], [4, 4.6, 14.2], [5, 7.5, 5.2]) },
      z131: { name: '1-3-1 zone', at: () => P([1, 7.5, 9], [2, 12.2, 6], [3, 2.8, 6], [4, 7.5, 1.9], [5, 7.5, 5.4]) },
    },
  },
  rugby: {
    name: 'Rugby', place: 'pitch', unit: 'm', pick: 'Pick up the ball', area: pitch, sides: ['Fifteens', 'Sevens'], pairs: [['11', '14']], W: 70, H: 120, r: 1.15, grow: 1.45, ball: .75, max: 9, passV: 16, curve: true, dur: 2, near: 2.2, ovalBall: true, backwards: true,
    los: { half: 48, red: 26, full: 48 },
    views: { half: { name: 'Halfway', box: [-3, 23, 76, 49] }, red: { name: 'Inside the 22', box: [-3, 1, 76, 49] }, full: { name: 'Full pitch', box: [-3, -2, 76, 124] } },
    acts: {
      run: { name: 'Run', verb: 'Run', style: 'solid', tip: 'Drag from a player to draw their running line.' },
      decoy: { name: 'Decoy', verb: 'Run a decoy', style: 'dots', tip: 'Drag from a player to draw a dummy line.' },
      carry: { name: 'Contact', verb: 'Carry into contact', style: 'hit', tip: 'Drag from the ball carrier to where they take the tackle.' },
      pass: { name: 'Pass', verb: 'Pass', ball: true, tip: 'Drag from the ball to a teammate, or to anywhere on their line.' },
      kick: { name: 'Kick', verb: 'Kick', ball: true, high: true, spot: true, tip: 'Drag from the ball to where the kick lands. Whoever gets there first picks it up.' },
      slide: { name: 'Slide', verb: 'Slide', style: 'solid', d: true, tip: 'Drag from a defender to draw where they go.' },
      press: { name: 'Come up', verb: 'Come up hard', style: 'twin', d: true, tip: 'Drag from a defender to draw how far they come up, and at what angle.' },
      tackle: { name: 'Tackle', verb: 'Make the tackle', style: 'hit', d: true, tip: 'Drag from a defender to where they make the tackle.' },
      jackal: { name: 'Jackal', verb: 'Go for the ball', style: 'tee', d: true, tip: 'Drag from a defender to the tackle where they go for the ball.' },
    },
    offence: {
      ruck: { name: 'Ruck, backs right', ball: '9', at: L => P([4, 14.6, L + 1.2], [5, 17.6, L + 1], [6, 11.6, L + 2.2], [9, 18.6, L + 4], [1, 25, L + 5.4], [2, 28.2, L + 4.6], [3, 31.4, L + 5.4], [7, 45, L + 7], [8, 48.4, L + 6.4], [10, 32, L + 10], [12, 41, L + 12], [13, 50, L + 13.6], [14, 65, L + 15], [11, 5, L + 7], [15, 54, L + 19.6]) },
      ruckL: { name: 'Ruck, backs left', ball: '9', at: L => swap(flipX(70, SPORTS.rugby.offence.ruck.at(L)), '11', '14') },
      scrum: { name: 'Scrum on the left', ball: '9', at: L => [...set8(23, L), ...P([9, 25.8, L + 7]), ...backs(23, L, 1)] },
      lineout: { name: 'Lineout on the left', ball: '2', at: L => [...P([2, -.6, L]), ...from(L, LINE5), ...P([9, 10.6, L + 5], [7, 18.6, L + 10.4], [8, 22.8, L + 10.4], [10, 27, L + 11.4], [12, 37, L + 13.4], [13, 46, L + 14.8], [14, 62, L + 16], [11, 9, L + 15], [15, 42, L + 20])] },
      scrumM: { name: 'Scrum in the middle', ball: '9', at: L => [...set8(35, L), ...P([9, 37.8, L + 7], [10, 45, L + 12.4], [12, 52, L + 14], [13, 59, L + 15.4], [14, 66, L + 16.4], [11, 12, L + 14], [15, 29, L + 19])] },
      scrumR: { name: 'Scrum on the right', ball: '9', at: L => [...set8(47, L, -1), ...P([9, 44.2, L + 7]), ...backs(47, L, -1)] },
      line7: { name: 'Lineout, 7 man', ball: '2', at: L => [...P([2, -.6, L]), ...from(L, LINE7), ...P([9, 10, L + 6.2], [10, 27, L + 11.4], [12, 37, L + 13.4], [13, 46, L + 14.8], [14, 62, L + 16], [11, 9, L + 15], [15, 42, L + 20])] },
      lineoutR: { name: 'Lineout on the right', ball: '2', at: L => swap(flipX(70, SPORTS.rugby.offence.lineout.at(L)), '11', '14') },
      tap: { name: 'Tap penalty', ball: '9', at: L => P([9, 27, L + .6], [1, 21, L + 4], [2, 24, L + 4.6], [3, 30, L + 4.6], [4, 33, L + 4], [5, 17, L + 5.4], [6, 37, L + 5.4], [7, 42, L + 6.4], [8, 27, L + 6.2], [10, 48, L + 8], [12, 54, L + 9.4], [13, 60, L + 10.8], [14, 66, L + 12], [11, 6, L + 9], [15, 35, L + 15]) },
      sevens: { name: 'Sevens, open play', g: 7, ball: '4', at: L => P([1, 11, L + 1.2], [2, 14.2, L + 1.2], [4, 17.4, L + 3.6], [5, 29, L + 8], [3, 39, L + 9.6], [6, 50, L + 11], [7, 63, L + 12.6]) },
      sev3: { name: 'Sevens scrum', g: 7, ball: '4', at: L => P([1, 20.6, L + 1.25], [2, 23, L + 1.25], [3, 25.4, L + 1.25], [4, 25, L + 4.2], [5, 36, L + 8.4], [6, 48, L + 10], [7, 62, L + 11.6]) },
      sevm: { name: 'Sevens, ruck in the middle', g: 7, ball: '4', at: L => P([1, 33, L + 1.2], [2, 36.2, L + 1.2], [4, 38, L + 3.6], [5, 49, L + 8], [6, 60, L + 9.6], [3, 24, L + 8], [7, 9, L + 11]) },
      sevl: { name: 'Sevens lineout', g: 7, ball: '2', at: L => P([2, -.6, L], [1, 6.2, L + 1.25], [3, 8.8, L + 1.25], [4, 10.6, L + 5], [5, 24, L + 10.6], [6, 38, L + 12], [7, 56, L + 13.4]) },
      sevt: { name: 'Sevens tap penalty', g: 7, ball: '4', at: L => P([4, 30, L + .6], [1, 22, L + 5], [2, 37, L + 5], [3, 13, L + 8], [5, 45, L + 7.6], [6, 55, L + 9.4], [7, 65, L + 11]) },
      sevk: { name: 'Sevens kick-off', g: 7, ball: '5', at: L => P([5, 35, L + 12.4], [1, 19, L + 13], [2, 27, L + 13], [3, 43, L + 13], [6, 52, L + 13], [7, 63, L + 13], [4, 35, L + 19]) },
      empty: { name: 'Empty pitch', at: () => [] },
    },
    defence: {
      none: { name: 'No defence', at: () => [] },
      // They face the other way, so their left wing (11) stands on our right.
      line: { name: 'Flat line', at: (L, o) => {
        if ((o.length || 15) < 10) return deep(P(...[1, 2, 3, 4, 5, 6].map(i => [i, 9 + i * 8.4, L - 4]), [7, 38, L - 18]));
        if (o.some(p => p.l === '2' && Math.min(p.x, 70 - p.x) < 1)) return SPORTS.rugby.defence.mirror.at(L, o, 'lineout'); // the backs stay 10 m away until a lineout is over
        const l = deep(P([1, 12, L - 2], [2, 17.4, L - 2], [3, 21.6, L - 3], ...[4, 5, 6, 7, 8, 10, 12, 13].map((l, i) => [l, 26.4 + i * 4.7, L - 4]), [11, 64.6, L - 5], [14, 5, L - 5], [9, 30, L - 13], [15, 42, L - 20]));
        return o.find(p => p.l === '9')?.x > 40 ? swap(flipX(70, l), '11', '14') : l;
      } },
      recv: { name: 'Kick-off receivers', at: (L, o) => (o.length || 15) < 10 ? P([1, 23, L], [2, 35, L], [3, 47, L], [4, 29, L - 8], [5, 41, L - 8], [6, 15, L - 13], [7, 55, L - 13]) : P([1, 24, L], [4, 27.6, L - 1.6], [3, 31.2, L], [2, 43, L], [5, 46.6, L - 1.6], [6, 50.2, L], [7, 37, L - 3], [8, 37, L - 11], [9, 30, L - 14], [10, 46, L - 14], [12, 22, L - 9], [13, 56, L - 9], [11, 63, L - 15], [14, 8, L - 15], [15, 37, L - 21]) },
      ten: { name: 'Back 10 metres', at: (L, o) => SPORTS.rugby.defence.line.at(L - 8, o).map(p => ({ ...p, y: Math.max(p.y, L - 22) })) }, // the fullback comes up with them, so they stay on the board
      up: { name: 'Umbrella, outside in', at: (L, o) => { const left = o.find(p => p.l === '9')?.x > 40; return SPORTS.rugby.defence.line.at(L, o).map(p => { const out = ((left ? 70 - p.x : p.x) - 26) / 38; return out < 0 || p.y < L - 9 ? p : { ...p, y: L - 6.4 + out * 4.4 }; }); } },
      mirror: { name: 'Match up', at: (L, o, form) => {
        // whoever throws in is marked from 2 m back, between the touchline and the 5 metre line
        // the backs start in a flat line: 10 m from a lineout, and 5 m behind the back foot of a scrum. Only the wings and the fullback stand deeper.
        const line = L - (/^(line|sevl)/.test(form) ? 10.4 : /^sev3/.test(form) ? 7.6 : 11), back = p => p.y - L < 9 ? 2 * L - p.y : /^1[145]$/.test(p.l) || (o.length < 10 && p.l === '7') ? Math.min(line - 2, 2 * L - p.y) : line;
        let l = deep(o.map(p => p.y === L ? { l: p.l, x: p.x < 35 ? 3 : 67, y: L - 2 } : { l: p.l, x: Math.min(68, Math.max(2, p.x)), y: Math.max(L - 21, back(p)) }));
        if (/^(scrum|sev3)/.test(form)) l = swap(l, '1', '3');
        if (o.length > 9) l = swap(l, '11', '14'); if (/^scrum/.test(form)) l = swap(l, '4', '5'); return l;
      } },
    },
  },
  football: {
    name: 'Football', place: 'field', unit: 'yd', area: gridiron, sides: ['Full side', 'Flag and 7 on 7'], pairs: [['LT', 'RT'], ['LG', 'RG'], ['LH', 'RH']], W: 53.33, H: 120, r: 1.18, ball: .66, max: 9, passV: 20, curve: false, dur: 3, near: 1.6, ovalBall: true, rigid: true,
    los: { half: 60, red: 25, goal: 12, full: 60, flag: 60 },
    views: { half: { name: 'Midfield', box: [-2, 34, 57.33, 38] }, red: { name: 'Red zone', box: [-2, -1, 57.33, 38] }, goal: { name: 'Goal line', box: [-2, -1, 57.33, 28] }, full: { name: 'Full field', box: [-2, -2, 57.33, 124] }, flag: { name: 'Flag field', box: [9.67, 38, 34, 32], area: flagField, edge: 3.4, mid: [26.67, 68] } },
    acts: {
      route: { name: 'Route', verb: 'Run', style: 'solid', tip: 'Drag from a player to draw a route. Turn sharply for a hard break.' },
      motion: { name: 'Motion', verb: 'Go in motion', style: 'dots', tip: 'Drag from a player to show movement before the snap.' },
      block: { name: 'Block', verb: 'Block', style: 'tee', tip: 'Drag from a blocker to the man they block.' },
      pass: { name: 'Pass', verb: 'Throw', ball: true, high: true, tip: 'Drag from the ball to a receiver, or to anywhere on their route.' },
      hand: { name: 'Hand off', verb: 'Hand off', ball: true, close: true, tip: 'Drag from the ball to the runner. It happens where they meet.' },
      snap: { name: 'Snap', verb: 'Snap', ball: true, tip: 'Drag from the centre to whoever takes the snap.' },
      drop: { name: 'Drop', verb: 'Drop', style: 'solid', d: true, tip: 'Drag from a defender to the zone they drop into.' },
      rush: { name: 'Rush', verb: 'Rush', style: 'twin', d: true, tip: 'Drag from a defender to draw the lane they rush through.' },
      tackle: { name: 'Tackle', verb: 'Make the tackle', style: 'hit', d: true, tip: 'Drag from a defender to where they make the tackle.' },
    },
    offence: {
      spread: { name: 'Shotgun spread', ball: 'C', at: L => [...line5(L), ...P(['X', 4.5, L + 1], ['H', 13, L + 2.4], ['Y', 41, L + 2.4], ['Z', 48.8, L + 1], ['QB', 26.67, L + 6.4], ['RB', 30.2, L + 6.6])] },
      trips: { name: 'Trips right', ball: 'C', at: L => [...line5(L), ...P(['X', 4.5, L + 1], ['H', 38, L + 2.4], ['Y', 43.4, L + 2.4], ['Z', 48.8, L + 1], ['QB', 26.67, L + 6.4], ['RB', 23.2, L + 6.6])] },
      iform: { name: 'I formation', ball: 'C', at: L => [...line5(L), ...P(['X', 5, L + 1], ['Y', 35.07, L + 1], ['Z', 47, L + 2.4], ['QB', 26.67, L + 3.5], ['FB', 26.67, L + 6.6], ['TB', 26.67, L + 9.8])] },
      ace: { name: 'Single back', ball: 'C', at: L => [...line5(L), ...P(['X', 5, L + 1], ['Y', 35.07, L + 1], ['H', 12.5, L + 2.4], ['Z', 47, L + 2.4], ['QB', 26.67, L + 3.5], ['RB', 26.67, L + 8.4])] },
      pistol: { name: 'Pistol', ball: 'C', at: L => [...line5(L), ...P(['X', 4.5, L + 1], ['H', 13, L + 2.4], ['Y', 35.07, L + 1], ['Z', 48, L + 2.4], ['QB', 26.67, L + 5], ['RB', 26.67, L + 8.6])] },
      wide5: { name: 'Empty backfield, 5 wide', ball: 'C', at: L => [...line5(L), ...P(['X', 4.5, L + 1], ['H', 10.5, L + 2.4], ['RB', 16, L + 2.4], ['Y', 41, L + 2.4], ['Z', 48.8, L + 1], ['QB', 26.67, L + 6.4])] },
      tripsL: { name: 'Trips left', ball: 'C', at: L => [...line5(L), ...P(['X', 4.5, L + 1], ['H', 9.9, L + 2.4], ['Y', 15.3, L + 2.4], ['Z', 48.8, L + 1], ['QB', 26.67, L + 6.4], ['RB', 30.2, L + 6.6])] },
      bunch: { name: 'Bunch right', ball: 'C', at: L => [...line5(L), ...P(['X', 4.5, L + 1], ['Y', 42, L + 1], ['H', 39.4, L + 3], ['Z', 44.6, L + 3], ['QB', 26.67, L + 6.4], ['RB', 23.2, L + 6.6])] },
      bunchL: { name: 'Bunch left', ball: 'C', at: L => across('bunch', L) },
      pro: { name: 'Pro set, split backs', ball: 'C', at: L => [...line5(L), ...P(['X', 5, L + 1], ['Y', 35.07, L + 1], ['Z', 47, L + 2.4], ['QB', 26.67, L + 3.5], ['FB', 22.6, L + 7.4], ['TB', 30.8, L + 7.4])] },
      twinsI: { name: 'I formation, twins left', ball: 'C', at: L => [...line5(L), ...P(['X', 4.5, L + 1], ['Z', 11, L + 2.4], ['Y', 35.07, L + 1], ['QB', 26.67, L + 3.5], ['FB', 26.67, L + 6.6], ['TB', 26.67, L + 9.8])] },
      twinsR: { name: 'I formation, twins right', ball: 'C', at: L => across('twinsI', L) },
      wingt: { name: 'Wing-T', ball: 'C', at: L => [...line5(L), ...P(['X', 12, L + 1], ['Y', 35.07, L + 1], ['W', 37.9, L + 2.6], ['QB', 26.67, L + 3.5], ['FB', 26.67, L + 6.6], ['HB', 21.6, L + 6.4])] },
      bone: { name: 'Wishbone', ball: 'C', at: L => [...line5(L), ...P(['X', 9, L + 1], ['Y', 35.07, L + 1], ['QB', 26.67, L + 3.5], ['FB', 26.67, L + 6.4], ['LH', 22.6, L + 8.8], ['RH', 30.8, L + 8.8])] },
      dtight: { name: 'Double tight', ball: 'C', at: L => [...line5(L), ...P(['U', 18.27, L + 1], ['Y', 35.07, L + 1], ['H', 10, L + 2.4], ['Z', 44, L + 2.4], ['QB', 26.67, L + 3.5], ['RB', 26.67, L + 8.4])] },
      goal: { name: 'Goal line, heavy', ball: 'C', at: L => [...line5(L), ...P(['U', 18.27, L + 1], ['Y', 35.07, L + 1], ['H', 37.9, L + 2.6], ['QB', 26.67, L + 3.5], ['FB', 26.67, L + 6.4], ['TB', 26.67, L + 9.2])] },
      seven: { name: '7 on 7 spread', g: 7, ball: 'C', at: L => P(['C', 26.67, L + 1], ['QB', 26.67, L + 6.4], ['RB', 30.2, L + 6.6], ['X', 4.5, L + 1], ['H', 13, L + 2.4], ['Y', 41, L + 2.4], ['Z', 48.8, L + 1]) },
      seven3: { name: '7 on 7 trips', g: 7, ball: 'C', at: L => P(['C', 26.67, L + 1], ['QB', 26.67, L + 6.4], ['RB', 23.2, L + 6.6], ['X', 4.5, L + 1], ['H', 38, L + 2.4], ['Y', 43.4, L + 2.4], ['Z', 48.8, L + 1]) },
      // flag: five a side on a field 30 yards wide (11.67 to 41.67)
      flag: { name: 'Flag spread', g: 5, view: 'flag', ball: 'C', at: L => P(['C', 26.67, L + 1], ['QB', 26.67, L + 7], ['X', 16, L + 1], ['Y', 32, L + 2], ['Z', 37.34, L + 1]) },
      flagT: { name: 'Flag trips right', g: 5, view: 'flag', ball: 'C', at: L => P(['C', 26.67, L + 1], ['QB', 26.67, L + 7], ['X', 31.6, L + 2.2], ['Y', 35.4, L + 1], ['Z', 39.2, L + 2.2]) },
      flagTL: { name: 'Flag trips left', g: 5, view: 'flag', ball: 'C', at: L => across('flagT', L) },
      flagB: { name: 'Flag bunch right', g: 5, view: 'flag', ball: 'C', at: L => P(['C', 26.67, L + 1], ['QB', 26.67, L + 7], ['X', 32.8, L + 3], ['Y', 35.4, L + 1], ['Z', 38, L + 3]) },
      flagBL: { name: 'Flag bunch left', g: 5, view: 'flag', ball: 'C', at: L => across('flagB', L) },
      flagI: { name: 'Flag with a back', g: 5, view: 'flag', ball: 'C', at: L => P(['C', 26.67, L + 1], ['QB', 26.67, L + 5], ['RB', 26.67, L + 8.4], ['X', 16, L + 1], ['Z', 37.34, L + 1]) },
      flagS: { name: 'Flag stacks', g: 5, view: 'flag', ball: 'C', at: L => P(['C', 26.67, L + 1], ['QB', 26.67, L + 7], ['X', 16, L + 1], ['Y', 37.34, L + 1], ['Z', 37.34, L + 4]) },
      flag0: { name: 'Empty flag field', g: 5, view: 'flag', at: () => [] },
      empty: { name: 'Empty field', at: () => [] },
    },
    defence: {
      none: { name: 'No defence', at: () => [] },
      d43: { name: '4-3', at: L => P(['E', 19.6, L - 1.2], ['T', 25, L - 1.2], ['N', 28.6, L - 1.2], ['E', 34, L - 1.2], ['W', 19, L - 5.4], ['M', 26.67, L - 5.4], ['S', 35, L - 5.4], ['CB', 6, L - 7], ['CB', 47.4, L - 7], ['FS', 20, L - 14], ['SS', 34, L - 13]) },
      d34: { name: '3-4', at: L => P(['E', 21.6, L - 1.2], ['N', 26.67, L - 1.2], ['E', 31.8, L - 1.2], ['J', 17.4, L - 2.4], ['W', 23.6, L - 5.4], ['M', 29.8, L - 5.4], ['S', 36.6, L - 2.4], ['CB', 6, L - 7], ['CB', 47.4, L - 7], ['FS', 20, L - 14], ['SS', 34, L - 13]) },
      nickel: { name: 'Nickel', at: L => P(['E', 19.6, L - 1.2], ['T', 25, L - 1.2], ['N', 28.6, L - 1.2], ['E', 34, L - 1.2], ['W', 23, L - 5.4], ['M', 31, L - 5.4], ['NB', 40.6, L - 5.6], ['CB', 5.4, L - 7], ['CB', 48, L - 7], ['FS', 15, L - 13], ['SS', 36, L - 14]) },
      dime: { name: 'Dime', at: L => P(['E', 19.6, L - 1.2], ['T', 25, L - 1.2], ['N', 28.6, L - 1.2], ['E', 34, L - 1.2], ['M', 26.67, L - 5.4], ['NB', 41, L - 5.6], ['DB', 12.6, L - 5.6], ['CB', 5, L - 7], ['CB', 48, L - 7], ['FS', 18, L - 14], ['SS', 35, L - 14]) },
      d44: { name: '4-4', at: L => P(['E', 19.6, L - 1.2], ['T', 25, L - 1.2], ['N', 28.6, L - 1.2], ['E', 34, L - 1.2], ['W', 16.4, L - 4.4], ['M', 24, L - 4.8], ['B', 29.6, L - 4.8], ['S', 37.4, L - 4.4], ['CB', 6, L - 7], ['CB', 47.4, L - 7], ['FS', 26.67, L - 13]) },
      d52: { name: '5-2', at: L => P(['E', 17.6, L - 1.2], ['T', 22.4, L - 1.2], ['N', 26.67, L - 1.2], ['T', 31, L - 1.2], ['E', 36, L - 1.2], ['W', 24, L - 5], ['M', 29.6, L - 5], ['CB', 6.6, L - 6.4], ['CB', 46.8, L - 6.4], ['FS', 21, L - 13], ['SS', 34, L - 11]) },
      d62: { name: '6-2 goal line', at: L => P(['E', 16.6, L - 1.2], ['T', 21, L - 1.2], ['G', 25, L - 1.2], ['G', 28.4, L - 1.2], ['T', 32.4, L - 1.2], ['E', 36.8, L - 1.2], ['W', 23.6, L - 4.4], ['M', 30, L - 4.4], ['CB', 11, L - 4.6], ['CB', 43, L - 4.6], ['FS', 26.67, L - 8]) },
      cov2: { name: '4-3, two deep', at: L => P(['E', 19.6, L - 1.2], ['T', 25, L - 1.2], ['N', 28.6, L - 1.2], ['E', 34, L - 1.2], ['W', 17.4, L - 5.4], ['M', 26.67, L - 6], ['S', 36, L - 5.4], ['CB', 5.4, L - 5], ['CB', 48, L - 5], ['FS', 13, L - 15], ['SS', 40, L - 15]) },
      seven: { name: '7 on 7', g: 7, at: L => P(['W', 19, L - 5.4], ['M', 26.67, L - 6], ['S', 35, L - 5.4], ['CB', 5.4, L - 7], ['CB', 48, L - 7], ['FS', 17, L - 14], ['SS', 36, L - 14]) },
      flag23: { name: 'Flag 2-3 zone', g: 5, at: L => P([1, 20.4, L - 5], [2, 32.94, L - 5], [3, 15.4, L - 11], [4, 26.67, L - 13], [5, 37.94, L - 11]) },
      // 1 takes X, 2 takes Z, 3 takes Y or the back, 4 takes the centre from the rush line, 5 is deep
      flag: { name: 'Flag man to man', g: 5, at: (L, o) => { const on = (l, x, y) => { const p = o.find(q => q.l === l); return p ? [p.x + (p.x < 26.67 ? .6 : -.6), L - 5 - Math.max(0, p.y - L - 1)] : [x, y]; }; return P([1, ...on('X', 16.6, L - 5)], [2, ...on('Z', 36.74, L - 5)], [3, ...(o.some(q => q.l === 'RB') ? [31, L - 6] : on('Y', 31.4, L - 6))], [4, 26.67, L - 7], [5, 26.67, L - 15]); } },
    },
  },
  hockey: hockey.sport,
  soccer: soccer.sport,
};
export const SPORT_IDS = ['basketball', 'rugby', 'football', 'hockey', 'soccer'];
// The defence that lines up opposite each formation unless the coach picks another.
export const defaultDef = (sport, form) => sport === 'hockey' ? hockey.match(form) : sport === 'soccer' ? soccer.match(form) : /^(empty|flag0)$/.test(form) ? 'none' : sport === 'basketball' ? { break3: 'two', break5: 'back3', inb: 'p221' }[form] || 'man' : sport === 'rugby' ? (/^(scrum|line|sev3|sevl)/.test(form) ? 'mirror' : /^(tap|sevt)$/.test(form) ? 'ten' : form === 'sevk' ? 'recv' : 'line') : /^flag/.test(form) ? 'flag' : /^seven/.test(form) ? 'seven' : form === 'wide5' ? 'dime' : form === 'goal' ? 'd62' : /^(wingt|bone|dtight)$/.test(form) ? 'd52' : /^(spread|trips|tripsL|bunch|bunchL|pistol)$/.test(form) ? 'nickel' : 'd43';
export const isBall = (sport, type) => !!SPORTS[sport].acts[type]?.ball;

/* ---------- whose side you are on ----------
   In a defensive play your team is the side without the ball. The numbers stay the same, with the attack going towards y = 0, but the play is
   drawn and described from your own end: the picture is turned half way round, so your goal is at the bottom and left is your left. */
export const ours = play => play.side === 'd' ? 'd' : 'o';
export const theirs = play => play.side === 'd' ? 'o' : 'd';
export const middle = play => { const S = SPORTS[play.sport]; return S.views[play.view].mid || [S.W / 2, S.H / 2]; };
export const seen = (play, q) => { if (play.side !== 'd') return q; const [a, b] = middle(play); return [2 * a - q[0], 2 * b - q[1]]; };

// What the numbers and letters stand for. In football, X, Y, Z, H and U depend on where they line up, so the engine works those out.
const NUMBERS = {
  basketball: ['point guard', 'shooting guard', 'small forward', 'power forward', 'centre'],
  rugby: ['loosehead prop', 'hooker', 'tighthead prop', 'lock', 'lock', 'blindside flanker', 'openside flanker', 'number 8', 'scrum-half', 'fly-half', 'left wing', 'inside centre', 'outside centre', 'right wing', 'fullback'],
  sevens: ['prop', 'hooker', 'prop', 'scrum-half', 'fly-half', 'centre', 'wing'],
};
export const POSITIONS = {
  ...Object.fromEntries(Object.entries(NUMBERS).map(([k, l]) => [k, Object.fromEntries(l.map((n, i) => [i + 1, n]))])),
  offence: { C: 'centre', LT: 'left tackle', LG: 'left guard', RG: 'right guard', RT: 'right tackle', QB: 'quarterback', RB: 'running back', FB: 'fullback', TB: 'tailback', HB: 'halfback', LH: 'left halfback', RH: 'right halfback', W: 'wingback' },
  hockey: hockey.positions, soccer: soccer.positions,
  defence: { E: 'defensive end', T: 'defensive tackle', N: 'nose tackle', G: 'defensive guard', W: 'Will linebacker', M: 'Mike linebacker', S: 'Sam linebacker', J: 'Jack linebacker', B: 'Buck linebacker', NB: 'nickel back', DB: 'defensive back', CB: 'cornerback', FS: 'free safety', SS: 'strong safety' },
};

// Plain words for where something ends up, for the job lists.
SPORTS.basketball.spots = [['the rim', 7.5, 1.9], ['the left block', 5, 2.6], ['the right block', 10, 2.6], ['the left elbow', 5.05, 5.8], ['the right elbow', 9.95, 5.8], ['the free throw line', 7.5, 5.8], ['the left corner', 1, 1.6], ['the right corner', 14, 1.6], ['the left wing', 1.8, 7], ['the right wing', 13.2, 7], ['the top', 7.5, 9.6], ['the left slot', 4.2, 9.2], ['the right slot', 10.8, 9.2], ['the middle of the key', 7.5, 3.9], ['half court', 7.5, 14]];
export function place(play, from, to, prev, team = 'o') {
  const S = SPORTS[play.sport], named = S.spots && !S.views[play.view].area, home = play.side === 'd'; if (home) [from, to, prev] = [from, to, prev].map(q => seen(play, q));
  const dx = to[0] - from[0], dy = from[1] - to[1];
  if (named) { if (play.sport === 'basketball') { if (home) to = [to[0], S.H - to[1]]; if (to[1] > 15) return home ? ' up the court' : ' in the backcourt'; } return ' to ' + S.spots.reduce((b, s) => { const d = Math.hypot(s[1] - to[0], s[2] - to[1]); return d < b[1] ? [s[0], d] : b; }, ['', 999])[0]; }
  const side = d => d < 0 ? 'left' : 'right';
  if (play.sport === 'football') {
    const line = SPORTS.football.los[play.view], deep = Math.round(line - (home ? seen(play, to)[1] : to[1])), aside = Math.abs(dx) > 2 ? `, on the ${side(dx)}` : '';
    if (team === 'd') return deep > 1 ? ` to ${deep} yards deep${aside}` : deep < 0 ? ` ${-deep} yard${deep < -1 ? 's' : ''} past the line${aside}` : ` at the line${aside}`;
    const bx = to[0] - prev[0], by = Math.abs(to[1] - prev[1]), br = Math.abs(bx) > 2 && Math.abs(bx) > by * .5;
    return deep > 0 ? ` to ${deep} yard${deep > 1 ? 's' : ''} past the line${br ? `, breaking ${side(bx)}` : ''}` : Math.abs(dx) > 1.5 ? ` ${side(dx)}, behind the line` : ' in the backfield';
  }
  const f = Math.round(Math.abs(dy)), s = Math.abs(dx) > 2 ? side(dx) : '';
  return f < 1 ? (s ? ` across to the ${s}` : '') : ` ${f} m ${dy > 0 ? 'forward' : 'back'}${s ? `, angling ${s}` : ''}`;
}

/* ---------- shapes: a unit put into place in one click ----------
   Each is a list of [label, x from the middle of the shape, y from the line]. x is the shape's usual spot on the field.
   team limits a shape to one side of the ball, and both lets rugby set up the two teams at once.
   pack is a scrum, touch is a lineout on the touchline, and wing is the label that changes with the side of the field.
   g limits a shape to sevens, and line is a unit that flag football does not have. */
const U = (...r) => r;
export const SHAPES = {
  rugby: {
    scrum: sh('Scrum', 35, [...PACK, [9, 2.8, 7]], { both: true, pack: true }),
    sev3: sh('Scrum', 35, [[1, -2.4, 1.25], [2, 0, 1.25], [3, 2.4, 1.25], [4, 2, 4.2]], { both: true, pack: true, g: 7 }),
    line5: sh('5 man lineout', 10, [[2, -10.6, 0], ...LINE5.map(([l, x, y]) => [l, x - 10, y]), [9, .6, 5]], { both: true, touch: true }),
    line7: sh('7 man lineout', 10, [[2, -10.6, 0], ...LINE7.map(([l, x, y]) => [l, x - 10, y]), [9, 0, 6.2]], { both: true, touch: true }),
    ruck: sh('Ruck', 35, U([4, -1.6, 1.2], [5, 1.4, 1], [6, -4.4, 2.2], [9, 2.4, 4]), {}),
    maul: sh('Maul', 35, U([5, 0, 1.4], [3, -2.7, 1.4], [6, 2.7, 1.4], [4, -1.4, 4], [1, 1.4, 4], [2, 0, 6.6], [7, -4, 4.6], [8, 4, 4.6]), {}),
    pod3: sh('Pod of 3', 35, U([1, -3.2, 5.4], [2, 0, 4.6], [3, 3.2, 5.4]), {}),
    pod4: sh('Diamond pod', 35, U([1, -3.2, 6], [2, 0, 4.4], [3, 3.2, 6], [8, 0, 8]), {}),
    backs: sh('Backline', 38, U([10, -18, 10], [12, -9, 12], [13, 0, 13.6], [14, 15, 15], [15, 4, 19.6]), { wing: '14' }),
    wall: sh('Defensive line', 35, U(...[1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 13].map((l, i) => [l, (i - 5) * 4.6, 4])), { team: 'd' }),
  },
  football: {
    oline: sh('Offensive line', 26.67, U(['LT', -5.6, 1], ['LG', -2.8, 1], ['C', 0, .9], ['RG', 2.8, 1], ['RT', 5.6, 1]), { team: 'o', line: true }),
    trips: sh('Trips', 43.4, U(['H', -5.4, 2.4], ['Y', 0, 2.4], ['Z', 5.4, 1]), { team: 'o' }),
    bunch: sh('Bunch', 42, U(['Y', 0, 1], ['H', -2.6, 3], ['Z', 2.6, 3]), { team: 'o' }),
    stack: sh('Stack', 45, U(['Y', 0, 1], ['Z', 0, 3.8]), { team: 'o' }),
    twins: sh('Twins', 45.8, U(['Y', -3.4, 2.4], ['Z', 3, 1]), { team: 'o' }),
    iback: sh('I backs', 26.67, U(['QB', 0, 3.5], ['FB', 0, 6.6], ['TB', 0, 9.8]), { team: 'o' }),
    split: sh('Split backs', 26.67, U(['QB', 0, 3.5], ['FB', -4.1, 7.4], ['TB', 4.1, 7.4]), { team: 'o' }),
    gun: sh('Shotgun back', 26.67, U(['QB', 0, 6.4], ['RB', 3.5, 6.6]), { team: 'o' }),
    four: sh('4 man front', 26.67, U(['E', -7.1, 1.2], ['T', -1.7, 1.2], ['N', 1.9, 1.2], ['E', 7.3, 1.2]), { team: 'd', line: true }),
    three: sh('3 man front', 26.67, U(['E', -5.1, 1.2], ['N', 0, 1.2], ['E', 5.1, 1.2]), { team: 'd', line: true }),
    lbs: sh('3 linebackers', 26.67, U(['W', -7.7, 5.4], ['M', 0, 5.4], ['S', 8.3, 5.4]), { team: 'd', line: true }),
    deep2: sh('Two deep', 26.67, U(['FS', -13, 15], ['SS', 13, 15]), { team: 'd' }),
    deep3: sh('Three deep', 26.67, U(['CB', -19, 12], ['FS', 0, 15], ['CB', 19, 12]), { team: 'd' }),
    press: sh('Press corners', 26.67, U(['CB', -22, 1.6], ['CB', 22, 1.6]), { team: 'd' }),
  },
  basketball: {
    box: sh('Box', 7.5, U([1, -2.7, 6.2], [2, 2.7, 6.2], [4, -2.7, 2.9], [5, 2.7, 2.9])),
    stack: sh('Stack', 5.4, U([5, 0, 2.4], [4, 0, 3.9], [2, 0, 5.4], [1, 0, 6.9])),
    horns: sh('Horns', 7.5, U([1, 0, 10.6], [2, 6.7, 1.7], [3, -6.7, 1.7], [4, -2.8, 6.4], [5, 2.8, 6.4])),
    five: sh('5 out', 7.5, U([1, 0, 10.2], [2, 5.7, 7.4], [3, -5.7, 7.4], [4, -6.7, 1.7], [5, 6.7, 1.7])),
    tri: sh('Triangle', 11.4, U([2, 1.8, 7], [3, 2.8, 1.7], [5, -1.2, 3.2])),
    posts: sh('High and low post', 10, U([4, 0, 6], [5, 0, 2.8])),
    zone23: sh('2-3 zone', 7.5, U([1, -1.9, 7.6], [2, 1.9, 7.6], [3, -4.7, 4], [4, 4.7, 4], [5, 0, 3.6]), { team: 'd' }),
    zone32: sh('3-2 zone', 7.5, U([1, 0, 8.4], [2, 4.5, 6.6], [3, -4.5, 6.6], [4, -2.6, 2.9], [5, 2.6, 2.9]), { team: 'd' }),
    zone131: sh('1-3-1 zone', 7.5, U([1, 0, 9], [2, 4.7, 6], [3, -4.7, 6], [4, 0, 1.9], [5, 0, 5.4]), { team: 'd' }),
  },
  hockey: hockey.shapes, soccer: soccer.shapes,
};
