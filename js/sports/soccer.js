// Soccer, in metres on a 105 by 68 metre pitch. Attack goes up: their goal is at the top and ours is at the bottom.
// The small pitches share the top goal, so shots always go to the same spot. 9 a side is 70 by 50 and 7 or 5 a side is 55 by 36.
import { P, across, path, sh } from '../setup.js';

const W = 68, H = 105, MID = 34;

// One pitch: length, width, penalty area [across, deep], goal area [across, deep], spot, circle, goal width.
const pitch = (long, wide, box, six, spot, ring, goal) => {
  const f = c => {
    const x0 = MID - wide / 2, bands = Math.round(long / 10.5) * 2, h = long / bands, arc = Math.sqrt(Math.max(0, ring * ring - (box[1] - spot) ** 2));
    const end = `<path d="M${MID - box[0] / 2} 0V${box[1]}H${MID + box[0] / 2}V0M${MID - six[0] / 2} 0V${six[1]}H${MID + six[0] / 2}V0M${MID - arc} ${box[1]}A${ring} ${ring} 0 0 0 ${MID + arc} ${box[1]}M${x0} 1A1 1 0 0 0 ${x0 + 1} 0M${x0 + wide} 1A1 1 0 0 1 ${x0 + wide - 1} 0" fill="none"/>
      <circle cx="${MID}" cy="${spot}" r=".22" fill="${c.line}" stroke="none"/><path d="M${MID - goal / 2} 0V-2H${MID + goal / 2}V0" fill="none" stroke="${c.hot}" stroke-width=".4" stroke-linejoin="round" stroke-linecap="round"/>`;
    return `<rect x="-30" y="-20" width="128" height="150" fill="${c.out}"/><rect x="${x0}" width="${wide}" height="${long}" fill="${c.floor}"/>
      ${c.stripe ? Array.from({ length: bands / 2 }, (_, i) => `<rect x="${x0}" y="${i * 2 * h}" width="${wide}" height="${h}" fill="${c.stripe}"/>`).join('') : ''}
      <rect x="${MID - box[0] / 2}" width="${box[0]}" height="${box[1]}" fill="${c.key}" fill-opacity=".5"/><rect x="${MID - box[0] / 2}" y="${long - box[1]}" width="${box[0]}" height="${box[1]}" fill="${c.key}" fill-opacity=".5"/>
      <g stroke="${c.line}" stroke-width=".18">${end}<g transform="rotate(180 ${MID} ${long / 2})">${end}</g>${path(`M${x0} ${long / 2}H${x0 + wide}`, .18)}<circle cx="${MID}" cy="${long / 2}" r="${ring}" fill="none"/><circle cx="${MID}" cy="${long / 2}" r=".22" fill="${c.line}" stroke="none"/>
      <rect x="${x0}" width="${wide}" height="${long}" fill="none" stroke-width=".26"/></g>`;
  };
  Object.defineProperty(f, 'name', { value: `pitch${long}` }); return f; // the drawing is kept by name
};
// Man to man: who each of their players takes.
const MARKS = { 2: '11', 3: '7', 4: '9', 5: '10', 6: '8', 8: '6', 10: '5', 7: '3', 11: '2', 9: '4' };
const PAIRS = [['11', '7'], ['3', '2'], ['5', '4']], other = l => across(W, l, PAIRS);
// The same team facing the other way, on a pitch this long. Their left back is on our right.
const facing = (l, long) => l.map(p => ({ l: p.l, x: W - p.x, y: long - p.y }));
const LONG = { full: 105, nine: 70, small: 55 };
const holder = (o, play) => play?.players.find(p => p.id === play.ball);
const between = (p, gap) => { const d = Math.hypot(MID - p.x, p.y) || 1, k = Math.min(gap, d * .4) / d; return [p.x + (MID - p.x) * k, p.y - p.y * k]; };
const forms = {
  att: { name: 'Attack, 4-3-3', in: 'Attacking half', ball: '8', at: () => P([2, 57, 43], [3, 11, 43], [6, MID, 48], [8, 45, 36], [10, 23, 34], [7, 60, 24], [9, MID, 18.5], [11, 8, 24]) },
  att442: { name: 'Attack, 4-4-2', in: 'Attacking half', ball: '8', at: () => P([2, 57, 45], [3, 11, 45], [8, 42, 40], [6, 26, 42], [7, 60, 28], [11, 8, 28], [9, 39.6, 18.5], [10, 28, 23]) },
  break3: { name: '3 against 2', in: 'Attacking half', ball: '10', at: () => P([10, MID, 50], [7, 55, 46], [11, 13, 46]) },
  cornR: { name: 'Corner on the right', in: 'Corners', view: 'box', ball: '7', at: () => P([7, 68.8, -.8], [2, 58.5, 5.5], [8, 47, 22], [9, 37, 13], [4, 31, 15.4], [5, 26.4, 13], [11, 24, 6.4], [10, 40.6, 9.6], [6, 32, 24], [3, 22, 34]) },
  cornL: { name: 'Corner on the left', in: 'Corners', view: 'box', ball: '11', at: () => other(forms.cornR.at()) },
  fkC: { name: 'Free kick in the middle', in: 'Free kicks and throw-ins', view: 'box', ball: '10', at: () => P([10, 38, 27.4], [8, 42, 28.6], [11, 16.6, 21], [5, 22.4, 18.8], [9, 28, 19.4], [4, 49, 18.4], [7, 55.6, 21], [6, 31, 32], [2, 52, 35], [3, 17, 34]) },
  fkR: { name: 'Free kick on the right', in: 'Free kicks and throw-ins', view: 'box', ball: '7', at: () => P([7, 59.4, 24.6], [2, 62, 32], [8, 46, 25], [4, 42, 17], [9, 37.4, 17.8], [5, 32.4, 17.4], [10, 27.6, 18.4], [11, 21.6, 19.6], [6, 33, 30], [3, 20, 36]) },
  fkL: { name: 'Free kick on the left', in: 'Free kicks and throw-ins', view: 'box', ball: '11', at: () => other(forms.fkR.at()) },
  throwR: { name: 'Throw-in on the right', in: 'Free kicks and throw-ins', ball: '2', at: () => P([2, 69, 28], [7, 61, 17], [8, 56, 32], [9, 48, 17], [6, 45, 40], [10, 36, 27], [4, 51, 49], [11, 14, 22], [5, 26, 49], [3, 14, 42]) },
  throwL: { name: 'Throw-in on the left', in: 'Free kicks and throw-ins', ball: '3', at: () => other(forms.throwR.at()) },
  goalk: { name: 'Goal kick, play it short', in: 'Our own half', view: 'own', ball: '1', at: () => P([1, 31.6, 100.4], [4, 47.4, 95], [5, 20.6, 95], [2, 62, 80], [3, 6, 80], [6, MID, 83], [8, 47, 69], [10, 21, 69], [7, 61, 55], [9, MID, 53], [11, 7, 55]) },
  f433: { name: '4-3-3', in: 'Full pitch', view: 'full', ball: '4', at: () => P([1, MID, 99], [2, 59, 78], [4, 43, 84], [5, 25, 84], [3, 9, 78], [6, MID, 71], [8, 46, 60], [10, 22, 60], [7, 58, 41], [9, MID, 36], [11, 10, 41]) },
  f442: { name: '4-4-2', in: 'Full pitch', view: 'full', ball: '4', at: () => P([1, MID, 99], [2, 59, 78], [4, 43, 84], [5, 25, 84], [3, 9, 78], [7, 59, 58], [8, 42, 64], [6, 26, 64], [11, 9, 58], [9, 41, 39], [10, 27, 41]) },
  f4231: { name: '4-2-3-1', in: 'Full pitch', view: 'full', ball: '4', at: () => P([1, MID, 99], [2, 59, 78], [4, 43, 84], [5, 25, 84], [3, 9, 78], [6, 26, 69], [8, 42, 69], [7, 58, 49], [10, MID, 52], [11, 10, 49], [9, MID, 35]) },
  f352: { name: '3-5-2', in: 'Full pitch', view: 'full', ball: '4', pos: { 2: 'right wing-back', 3: 'left wing-back', 6: 'centre back', 7: 'centre midfielder', 11: 'striker' }, at: () => P([1, MID, 99], [6, 18, 83], [5, MID, 85.6], [4, 50, 83], [3, 7, 61], [2, 61, 61], [8, MID, 69], [7, 46, 57], [10, 22, 57], [9, 41, 37], [11, 27, 37]) },
  kick: { name: 'Kick-off', in: 'Full pitch', view: 'full', ball: '9', at: () => P([9, MID, 54], [10, 26, 58], [7, 57, 54.6], [11, 11, 54.6], [8, 44, 64], [6, 30, 70], [2, 58, 77], [4, 43, 83], [5, 25, 83], [3, 10, 77], [1, MID, 99]) },
  n323: { name: '9 a side, 3-2-3', in: 'Small-sided', g: 9, view: 'nine', ball: '4', pos: { 4: 'centre back', 6: 'centre midfielder' }, at: () => P([1, MID, 65], [3, 17, 51], [4, MID, 54], [2, 51, 51], [6, 26, 40], [8, 42, 40], [11, 15.4, 25], [9, MID, 20.6], [7, 52.6, 25]) },
  n332: { name: '9 a side, 3-3-2', in: 'Small-sided', g: 9, view: 'nine', ball: '4', pos: { 4: 'centre back' }, at: () => P([1, MID, 65], [3, 17, 51], [4, MID, 54], [2, 51, 51], [11, 15.4, 35], [8, MID, 39], [7, 52.6, 35], [9, 41, 22], [10, 27, 23]) },
  s231: { name: '7 a side, 2-3-1', in: 'Small-sided', g: 7, view: 'small', ball: '4', at: () => P([1, MID, 51], [5, 26, 42], [4, 42, 42], [11, 20.4, 28], [8, MID, 31], [7, 47.6, 28], [9, MID, 16]) },
  s321: { name: '7 a side, 3-2-1', in: 'Small-sided', g: 7, view: 'small', ball: '4', pos: { 4: 'centre back' }, at: () => P([1, MID, 51], [3, 21.4, 40], [4, MID, 43], [2, 46.6, 40], [10, 27, 27], [8, 41, 29], [9, MID, 14.6]) },
  d121: { name: '5 a side, diamond', in: 'Small-sided', g: 5, view: 'small', ball: '4', pos: { 4: 'defender', 9: 'striker' }, at: () => P([1, MID, 51], [4, MID, 40], [11, 21.4, 28], [7, 46.6, 28], [9, MID, 15]) },
  d22: { name: '5 a side, square', in: 'Small-sided', g: 5, view: 'small', ball: '4', pos: { 4: 'right back', 5: 'left back' }, at: () => P([1, MID, 51], [5, 24.6, 39], [4, 43.4, 39], [11, 24.6, 19], [7, 43.4, 19]) },
  empty: { name: 'Empty pitch', in: 'Full pitch', at: () => [] },
  small0: { name: 'Empty small pitch', in: 'Small-sided', g: 7, view: 'small', at: () => [] },
};
// A block in front of their goal, moved a little towards the ball. Rows are [label, x, y] as we see them.
const block = rows => (L, o, form, play) => { const q = holder(o, play), k = q ? Math.max(-6, Math.min(6, (q.x - MID) * .22)) : 0; return P([1, MID, 3], ...rows.map(([l, x, y]) => [l, x + k, y])); };
const FOUR = [[3, 53, 13.6], [5, 40.6, 11.4], [4, 27.4, 11.4], [2, 15, 13.6]];

export default {
  sport: {
    name: 'Soccer', place: 'pitch', unit: 'm', get: 'Take the pass', pick: 'Get to the ball', area: pitch(105, 68, [40.32, 16.5], [18.32, 5.5], 11, 9.15, 7.32), W, H, hoop: [MID, 0], gap: 1.9, r: 1.2, grow: 1.45, ball: .5, max: 8.6, passV: 17, curve: true, dur: 2, near: 1.8, round: true, pairs: PAIRS,
    marks: MARKS,
    los: { half: 30, box: 21, own: 78, full: 52.5, nine: 35, small: 27.5 }, fixed: true,
    views: {
      half: { name: 'Attacking half', box: [-3, -3.5, 74, 59] }, box: { name: 'Around the box', box: [-2.5, -3.5, 73, 42] }, own: { name: 'Our own half', box: [-3, 49.5, 74, 59] }, full: { name: 'Full pitch', box: [-3, -3.5, 74, 112] },
      nine: { name: '9 a side pitch', box: [6, -3.5, 56, 77], area: pitch(70, 50, [32.9, 12.8], [14.6, 4.6], 9.1, 7.3, 5.5), edge: 4.2, mid: [MID, 35] }, small: { name: 'Small pitch', box: [13, -3.5, 42, 62], area: pitch(55, 36, [22, 11], [9, 3.7], 8, 6, 5), edge: 4.2, mid: [MID, 27.5] },
    },
    acts: {
      run: { name: 'Run', verb: 'Run', style: 'solid', tip: 'Drag from a player to draw their run.' },
      dribble: { name: 'Dribble', verb: 'Dribble', style: 'zig', tip: 'Drag from the player on the ball to draw where they take it.' },
      decoy: { name: 'Decoy', verb: 'Make a decoy run', style: 'dots', tip: 'Drag from a player to draw a run that pulls a defender away.' },
      pass: { name: 'Pass', verb: 'Pass', ball: true, spot: true, tip: 'Drag from the ball to a teammate, or into space. Whoever gets there first picks it up.' },
      cross: { name: 'Cross', verb: 'Cross', get: 'Meet the cross', ball: true, high: true, spot: true, tip: 'Drag from the ball to a teammate or a spot. The ball goes through the air.' },
      shot: { name: 'Shot', verb: 'Shoot', ball: true, goal: [MID, -.6], tip: 'Tap the player with the ball to shoot.' },
      slide: { name: 'Slide', verb: 'Slide', style: 'solid', d: true, tip: 'Drag from a defender to draw where they slide.' },
      press: { name: 'Press', verb: 'Press', style: 'twin', at: true, d: true, tip: 'Drag from a defender to the player they press.' },
      tackle: { name: 'Tackle', verb: 'Win the ball', style: 'hit', at: true, d: true, tip: 'Drag from a defender to where they win the ball.' },
    },
    offence: forms,
    defence: {
      none: { name: 'No defence', at: () => [] },
      b442: { name: '4-4-2 block', in: 'In front of their goal', at: block([...FOUR, [11, 53, 24], [8, 40.4, 22.4], [6, 27.6, 22.4], [7, 15, 24], [10, 40, 33], [9, 28, 33]]) },
      b433: { name: '4-3-3 block', in: 'In front of their goal', at: block([...FOUR, [6, MID, 21], [10, 46, 25], [8, 22, 25], [11, 55, 35], [9, MID, 37], [7, 13, 35]]) },
      b451: { name: '4-5-1, sitting deep', in: 'In front of their goal', at: block([[3, 50, 10], [5, 39.6, 8.6], [4, 28.4, 8.6], [2, 18, 10], [11, 54, 19], [10, 43.6, 17.4], [6, MID, 16.6], [8, 24.4, 17.4], [7, 14, 19], [9, MID, 29]]) },
      two: { name: 'Two back', in: 'In front of their goal', at: () => P([1, MID, 3], [5, 39.4, 30], [4, 28.6, 30]) },
      man: { name: 'Man to man', in: 'In front of their goal', at: (L, o, form, play) => { const taken = o.filter(p => p.l !== '1' && !(p.x < 0 || p.x > W)); return [...(play?.view === 'own' ? [] : P([1, MID, 3])), ...Object.entries(MARKS).flatMap(([l, who]) => { const p = taken.find(q => q.l === who); return p ? P([l, ...between(p, 1.9)]) : []; })]; } },
      same: { name: 'Same formation', in: 'Across the pitch', at: (L, o, form, play) => { const long = LONG[play?.view] || 105, f = forms[form] && !/^(empty|small0)$/.test(form) ? form : { nine: 'n323', small: 's231' }[play?.view] || 'f442'; return facing(forms[LONG[forms[f].view] === long ? f : 'f442'].at(), long).map(p => f === 'kick' && Math.abs(p.y - 52.5) < 9.4 && Math.abs(p.x - MID) < 9.4 ? { ...p, y: 42.6 } : o.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 3.4) ? { ...p, y: p.y - 2.4 } : p); } },
      press: { name: 'High press', in: 'Across the pitch', at: (L, o, form, play) => P([9, 38, 86.4], [7, 18.6, 85.4], [11, 49.6, 85.4], [10, MID, 77], [6, 24, 68], [8, 44, 68], [2, 8, 63], [3, 60, 63], [4, 28, 53], [5, 40, 53]).map(p => ({ ...p, y: p.y * (LONG[play?.view] || 105) / 105 })) },
      cz: { name: 'Corner, zones', in: 'Corners and free kicks', at: (L, o, form) => { const l = P([1, 33, 1.6], [3, 39.4, 1.9], [9, 41.6, 5.2], [4, 36.6, 5.4], [5, 31.6, 5.4], [6, 26.8, 6], [2, 38.6, 10.6], [8, 31.4, 11], [10, 44.6, 14.6], [7, 34, 18.6], [11, 56, 9.6]); return form === 'cornL' ? l.map(p => ({ ...p, x: W - p.x })) : l; } },
      cm: { name: 'Corner, man to man', in: 'Corners and free kicks', at: (L, o, form) => { const left = form === 'cornL', near = left ? 28.6 : 39.4, pick = l => o.find(p => p.l === l), on = (l, m) => { const p = pick(m); return p ? P([l, ...between(p, 1.9)]) : []; }; return [...P([1, 33, 1.6], [left ? 2 : 3, near, 1.9]), ...on('4', '9'), ...on('5', left ? '5' : '4'), ...on('6', left ? '4' : '5'), ...on('8', left ? '7' : '11'), ...on('10', '10'), ...on(left ? '3' : '2', '8'), ...on(left ? '11' : '7', '6'), ...on(left ? '7' : '11', left ? '3' : '2')]; } },
      wall: { name: 'Wall and a line', in: 'Corners and free kicks', at: (L, o, form, play) => {
        const q = holder(o, play) || { x: 38, y: 27 }, ball = [q.x, q.y - 1.2], d = Math.hypot(ball[0] - MID, ball[1]) || 1, wide = Math.abs(q.x - MID) > 15, n = wide ? 2 : 4, sg = q.x > MID ? 1 : -1;
        const u = [(MID + sg * 1.4 - ball[0]) / d, -ball[1] / d], c = [ball[0] + u[0] * 9.4, ball[1] + u[1] * 9.4], along = [-u[1], u[0]], row = wide ? ['11', '10'] : ['8', '10', '6', '11'], men = row.map((l, i) => { const k = (i - (n - 1) / 2) * 2.4; return [l, c[0] + along[0] * k, c[1] + along[1] * k]; });
        const line = wide ? [[4, 42], [5, 37.6], [6, 33.2], [8, 28.8], [2, 23.4]].map(([l, x]) => [l, sg > 0 ? x : W - x, 14.6]) : [[2, 19.4, 17.2], [5, 25.2, 16.6], [4, sg > 0 ? 46.6 : 21.4, 16.8], [3, sg > 0 ? 54 : 14, 18]];
        return P([1, MID - sg * 1.6, 2], ...men, ...line, wide ? [3, sg > 0 ? 60 : 8, 28] : [7, 50, 26], [9, sg > 0 ? 30 : 38, 28]);
      } },
    },
    spots: [['the front of the goal', 34, 3], ['the left post', 29.4, 2.6], ['the right post', 38.6, 2.6], ['the penalty spot', 34, 11], ['the edge of the box', 34, 18], ['the left side of the box', 21, 12], ['the right side of the box', 47, 12], ['the left byline', 13, 3], ['the right byline', 55, 3], ['the left corner', 2, 2], ['the right corner', 66, 2], ['the left wing', 7, 22], ['the right wing', 61, 22], ['the left half space', 20, 24], ['the right half space', 48, 24], ['the middle, outside the box', 34, 27],
      ['the left wing, near halfway', 7, 45], ['the right wing, near halfway', 61, 45], ['the middle, near halfway', 34, 47], ['the left of midfield', 20, 40], ['the right of midfield', 48, 40], ['our left wing', 7, 72], ['our right wing', 61, 72], ['the middle of our half', 34, 74], ['the left of our box', 18, 93], ['the right of our box', 50, 93], ['the edge of our box', 34, 87], ['our goal', 34, 102]],
  },
  positions: { 1: 'goalkeeper', 2: 'right back', 3: 'left back', 4: 'right centre back', 5: 'left centre back', 6: 'defensive midfielder', 7: 'right winger', 8: 'centre midfielder', 9: 'striker', 10: 'attacking midfielder', 11: 'left winger' },
  // y is counted from the middle of the view: towards our goal for my team, and towards theirs for the defence. fixed shapes stay at the goal they belong to.
  shapes: {
    four: sh('Back four', 0, [[3, 9, 14], [5, 25, 17], [4, 43, 17], [2, 59, 14]]),
    three: sh('Back three', 0, [[5, 18, 15], [6, 34, 17], [4, 50, 15]]),
    mid3: sh('Midfield three', 0, [[10, 23, 3], [6, 34, 10], [8, 45, 3]]),
    dia: sh('Midfield diamond', 0, [[6, 34, 11], [11, 22, 4], [8, 46, 4], [10, 34, -3]]),
    pivot: sh('Two in midfield', 0, [[6, 27, 7], [8, 41, 7]]),
    front3: sh('Front three', 0, [[11, 9, -7], [9, 34, -12], [7, 59, -7]]),
    front2: sh('Front two', 0, [[10, 28, -9], [9, 40, -12]]),
    run: sh('Box runners', 0, [[9, 39, 9], [10, 33.6, 12], [11, 27, 7.4], [8, 38, 19]], { team: 'o', side: true, fixed: true, views: ['half', 'box', 'full'] }),
    corner: sh('Corner', 0, [[7, 68.8, -.8], [2, 58.5, 5.5], [9, 37, 13], [4, 31, 15.4], [5, 26.4, 13], [11, 24, 6.4], [6, 32, 24]], { team: 'o', side: true, fixed: true, views: ['half', 'box', 'full'] }),
    overlap: sh('Wide pair', 0, [[7, 59, 22], [2, 52, 33]], { team: 'o', side: true, fixed: true, views: ['half', 'box', 'full'] }),
    wall: sh('Wall of four', 0, [[8, 31.6, 15.6], [10, 34, 15.6], [6, 36.4, 15.6], [11, 38.8, 15.6]], { team: 'd', side: true, fixed: true, views: ['half', 'box', 'full'] }),
    zone: sh('Zonal line', 0, [[9, 41.6, 5.2], [4, 36.6, 5.4], [5, 31.6, 5.4], [6, 26.8, 6]], { team: 'd', side: true, fixed: true, views: ['half', 'box', 'full'] }),
    posts: sh('Keeper and posts', 0, [[1, 34, 2.4], [2, 29.4, 1.6], [3, 38.6, 1.6]], { team: 'd', fixed: true, views: ['half', 'box', 'full'] }),
  },
  match: form => ({ cornR: 'cz', cornL: 'cz', fkC: 'wall', fkR: 'wall', fkL: 'wall', throwR: 'man', throwL: 'man', goalk: 'press', break3: 'two', att: 'b442', att442: 'b442', empty: 'none', small0: 'none' })[form] || 'same',
};
