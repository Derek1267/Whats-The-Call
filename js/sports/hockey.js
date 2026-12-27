// Hockey, in feet on a 200 by 85 foot rink. Attack goes up: their net is at the top and ours is at the bottom.
// Goal lines are 11 feet from the end boards and blue lines 64 feet from the goal lines. End zone dots are 20 feet out and 22 feet each side of the middle.
import { P, across, path, sh } from '../setup.js';

const W = 85, H = 200, MID = 42.5, LEFT = 20.5, RIGHT = 64.5;

function rink(c) {
  const red = c.red || c.line, blue = c.blue || c.line, spot = (x, y) => `<circle cx="${x}" cy="${y}" r="1" fill="${red}" stroke="none"/>`;
  const circle = x => `<circle cx="${x}" cy="31" r="15" fill="none" stroke="${red}" stroke-width=".3"/>${spot(x, 31)}
    <path d="M${x - 15} 29.5h-2M${x - 15} 32.5h-2M${x + 15} 29.5h2M${x + 15} 32.5h2M${x - 6} 30.2h4v-3M${x + 6} 30.2h-4v-3M${x - 6} 31.8h4v3M${x + 6} 31.8h-4v3" fill="none" stroke="${red}" stroke-width=".3"/>`;
  const end = `<path d="M5.75 11H79.25" stroke="${red}" stroke-width=".45"/><path d="M${MID - 6} 11A6 6 0 0 0 ${MID + 6} 11Z" fill="${c.key}" stroke="${red}" stroke-width=".3"/>
    <path d="M${MID - 3} 11L${MID - 3.6} 8.6Q${MID - 3.6} 7.3 ${MID - 2.2} 7.3H${MID + 2.2}Q${MID + 3.6} 7.3 ${MID + 3.6} 8.6L${MID + 3} 11Z" fill="${c.net || c.floor}" stroke="${c.hot}" stroke-width=".6" stroke-linejoin="round"/>
    ${circle(LEFT)}${circle(RIGHT)}${spot(LEFT, 80)}${spot(RIGHT, 80)}<path d="M0 75H85" stroke="${blue}" stroke-width="1"/>`;
  return `<rect x="-40" y="-30" width="165" height="260" fill="${c.out}"/><rect width="${W}" height="${H}" rx="28" fill="${c.floor}"/>
    ${c.stripe ? `<path d="M0 75H85V125H0Z" fill="${c.stripe}"/>` : ''}<g>${end}<g transform="rotate(180 ${MID} 100)">${end}</g></g>
    <circle cx="${MID}" cy="100" r="15" fill="none" stroke="${blue}" stroke-width=".3"/><path d="M0 100H85" stroke="${red}" stroke-width="1" ${c.red ? 'stroke-dasharray="3 1.6"' : 'stroke-dasharray="4 2"'}/><circle cx="${MID}" cy="100" r=".8" fill="${blue}"/>
    <rect width="${W}" height="${H}" rx="28" fill="none" stroke="${c.board || c.line}" stroke-width=".9"/>`;
}
export const ICE = { out: '#33465c', floor: '#f3f8fc', stripe: '', key: '#b9dff5', line: '#7d93a8', hot: '#c8102e', red: '#c8102e', blue: '#1f56b0', board: '#c9a227', net: '#ffffff' };

const PAIRS = [['LW', 'RW'], ['LD', 'RD']], other = l => across(W, l, PAIRS);
// The other team faces us, so their left side is on our right.
const theirs = l => across(W, l, PAIRS);
const side = p => p.x > MID ? 1 : -1;
// Where the puck is when a defence lines up.
const deep = p => p.y > 80 ? p : { x: MID, y: 195 }; // a forecheck is always in our end, so with the puck at their net it is set up behind ours
const puck = (o, play) => play?.players.find(p => p.id === play.ball) || o.find(p => p.l === 'C') || { x: MID, y: 60 };
const NET = P(['G', MID, 14.6]), sees = play => !['own', 'mid'].includes(play?.view); // their goalie is only drawn where their net is
const forms = {
  cycle: { name: 'Set up in the zone, right', in: 'Attacking zone', ball: 'C', at: () => P(['C', 74.5, 21], ['RW', 75, 45], ['LW', 44, 21], ['LD', 29, 68], ['RD', 60, 68]) },
  cycleL: { name: 'Set up in the zone, left', in: 'Attacking zone', ball: 'C', at: () => other(forms.cycle.at()) },
  umb: { name: 'Power play, umbrella', in: 'Attacking zone', ball: 'RD', at: () => P(['RD', MID, 66], ['LD', 17, 49], ['C', 68, 49], ['LW', 35.5, 21.4], ['RW', 49.5, 21.4]) },
  p131: { name: 'Power play, 1-3-1', in: 'Attacking zone', ball: 'LD', at: () => P(['LD', MID, 66], ['LW', 14, 39], ['C', MID, 39], ['RD', 71, 39], ['RW', MID, 20.6]) },
  over: { name: 'Power play, overload right', in: 'Attacking zone', ball: 'RW', at: () => P(['RW', 76, 42], ['C', 66, 14.6], ['LW', 44, 21], ['RD', 59, 66], ['LD', 27, 62]) },
  overL: { name: 'Power play, overload left', in: 'Attacking zone', ball: 'LW', at: () => other(forms.over.at()) },
  faceR: { name: 'Face-off on the right', in: 'Attacking zone', ball: 'C', at: () => P(['C', RIGHT, 34.4], ['LW', 47, 34.4], ['RW', 81, 36], ['LD', 40, 60], ['RD', 66, 60]) },
  faceL: { name: 'Face-off on the left', in: 'Attacking zone', ball: 'C', at: () => other(forms.faceR.at()) },
  fc122: { name: '1-2-2 forecheck', in: 'Attacking zone', at: () => P(['C', MID, 27], ['LW', 17, 40], ['RW', 68, 40], ['LD', 27, 72], ['RD', 58, 72]) },
  fc212: { name: '2-1-2 forecheck', in: 'Attacking zone', at: () => P(['C', 34, 27], ['RW', 62, 24], ['LW', MID, 46], ['LD', 21, 69], ['RD', 64, 69]) },
  rush3: { name: '3 on 2 rush', in: 'Rushes and centre ice', view: 'rush', ball: 'RW', at: () => P(['LW', 12, 95], ['C', MID, 98], ['RW', 73, 95], ['LD', 28, 107], ['RD', 57, 107]) },
  rush2: { name: '2 on 1 rush', in: 'Rushes and centre ice', view: 'rush', ball: 'LW', at: () => P(['LW', 24, 95], ['RW', 61, 95]) },
  centre: { name: 'Centre ice face-off', in: 'Rushes and centre ice', view: 'mid', ball: 'C', at: () => P(['C', MID, 103.4], ['LW', 24.4, 104], ['RW', 60.6, 104], ['LD', 30, 122], ['RD', 55, 122]) },
  regroup: { name: 'Neutral zone regroup', in: 'Rushes and centre ice', view: 'mid', ball: 'LD', at: () => P(['LD', 27, 132], ['RD', 58, 134], ['C', 46, 116], ['LW', 8, 104], ['RW', 77, 104]) },
  out: { name: 'Breakout, puck on the left', in: 'Our own end', view: 'own', ball: 'LD', at: () => P(['G', MID, 185.4], ['LD', 21, 193], ['RD', 52, 180], ['C', 41, 166], ['LW', 6.5, 164], ['RW', 78.5, 164]) },
  outR: { name: 'Breakout, puck on the right', in: 'Our own end', view: 'own', ball: 'RD', at: () => other(forms.out.at()) },
  setup: { name: 'Breakout, set behind the net', in: 'Our own end', view: 'own', ball: 'LD', at: () => P(['G', MID, 185.4], ['LD', MID, 195.8], ['RD', 66, 187], ['C', 28, 172], ['LW', 6.5, 158], ['RW', 78.5, 158]) },
  dfaceL: { name: 'Own end face-off, left', in: 'Our own end', view: 'own', ball: 'C', at: () => P(['G', MID, 185.4], ['C', LEFT, 172.4], ['LW', 4, 173], ['RD', 38, 173], ['LD', 21, 189], ['RW', 46, 164]) },
  dfaceR: { name: 'Own end face-off, right', in: 'Our own end', view: 'own', ball: 'C', at: () => other(forms.dfaceL.at()) },
  five: { name: 'Full ice, 5 on 5', in: 'Full rink', view: 'full', ball: 'LD', at: () => P(['G', MID, 185], ['LD', 28, 160], ['RD', 57, 160], ['C', MID, 134], ['LW', 12, 122], ['RW', 73, 122]) },
  ot: { name: '3 on 3 overtime', in: 'Full rink', view: 'full', g: 4, ball: 'C', at: () => P(['G', MID, 185], ['C', 30, 124], ['RW', 62, 122], ['LD', MID, 144]) },
  empty: { name: 'Empty rink', in: 'Full rink', at: () => [] },
};
// Man to man: who each of their players takes. Their left defence meets our right wing, and their wings take our defence.
const MARKS = { C: 'C', LD: 'RW', RD: 'LW', LW: 'RD', RW: 'LD' };
const between = (p, gap) => { const d = Math.hypot(MID - p.x, 11 - p.y) || 1, k = Math.min(gap, d * .4) / d; return [p.x + (MID - p.x) * k, p.y + (11 - p.y) * k]; };

export default {
  sport: {
    name: 'Hockey', place: 'rink', unit: 'ft', go: 'skate', get: 'Take the pass', pick: 'Pick up the puck', real: 'Ice', look: ICE, area: rink, W, H, hoop: [MID, 11], gap: 5.4, r: 2.6, grow: 1.4, ball: 1.05, max: 32, passV: 58, curve: true, dur: 2, near: 6, puck: true, pairs: PAIRS, marks: MARKS,
    los: { half: 45, rush: 80, mid: 100, own: 160, full: 100 }, fixed: true,
    views: { half: { name: 'Attacking zone', box: [-4, -3.5, 93, 91.5] }, rush: { name: 'Attacking half', box: [-4, -3.5, 93, 116] }, mid: { name: 'Neutral zone', box: [-4, 54.5, 93, 91] }, own: { name: 'Our own end', box: [-4, 112, 93, 91.5] }, full: { name: 'Full rink', box: [-4, -3.5, 93, 207] } },
    acts: {
      skate: { name: 'Skate', verb: 'Skate', style: 'solid', tip: 'Drag from a player to draw where they skate.' },
      carry: { name: 'Carry', verb: 'Carry the puck', style: 'zig', tip: 'Drag from the puck carrier to draw where they take it.' },
      screen: { name: 'Screen', verb: 'Screen the goalie', style: 'tee', tip: 'Drag from a player to where they stand in the goalie\'s eyes.' },
      pass: { name: 'Pass', verb: 'Pass', ball: true, tip: 'Drag from the puck to a teammate, or to anywhere on their line.' },
      dump: { name: 'Dump', verb: 'Send the puck', ball: true, spot: true, tip: 'Drag from the puck to where you put it. Whoever gets there first picks it up.' },
      shot: { name: 'Shot', verb: 'Shoot', ball: true, goal: [MID, 10.4], tip: 'Tap the player with the puck to shoot.' },
      cover: { name: 'Cover', verb: 'Cover', style: 'solid', at: '', d: true, tip: 'Drag from a defender to the ice they cover.' },
      press: { name: 'Pressure', verb: 'Pressure the puck', style: 'twin', at: true, d: true, tip: 'Drag from a defender to the puck carrier they go after.' },
      check: { name: 'Check', verb: 'Finish the check', style: 'hit', at: true, d: true, tip: 'Drag from a defender to where they take the body or the puck.' },
      lane: { name: 'Block', verb: 'Block the lane', style: 'tee', at: true, d: true, tip: 'Drag from a defender to where they block a shot or a pass.' },
    },
    offence: forms,
    defence: {
      none: { name: 'No defence', at: () => [] },
      zone: { name: 'Zone coverage', in: 'In front of their net', at: (L, o, form, play) => {
        const q = puck(o, play), s = side(q), low = q.y < 46, [x, y] = between(q, 6), strong = low ? [x, Math.max(13, y)] : [MID + s * 13, 23];
        const l = P(['LD', ...(s > 0 ? strong : [MID + 5, 21])], ['RD', ...(s < 0 ? strong : [MID - 5, 21])], ['C', MID + s * (low ? 14 : 4), low ? 27 : 33], ['LW', MID + (s > 0 ? 17 : 8), s > 0 ? 54 : 47], ['RW', MID - (s < 0 ? 17 : 8), s < 0 ? 54 : 47]);
        return [...NET, ...l];
      } },
      man: { name: 'Man to man', in: 'In front of their net', at: (L, o, form, play) => [...(sees(play) ? NET : []), ...Object.entries(MARKS).flatMap(([l, m]) => { const p = o.find(q => q.l === m); return p ? P([l, ...between(p, 5.4)]) : []; })] },
      box: { name: 'Penalty kill, box', in: 'In front of their net', at: () => [...NET, ...P(['LD', 53, 25], ['RD', 32, 25], ['C', 29, 46], ['LW', 56, 46])] },
      dia: { name: 'Penalty kill, diamond', in: 'In front of their net', at: () => [...NET, ...P(['C', MID, 54], ['LW', 60, 38], ['RD', 25, 38], ['LD', MID, 27])] },
      two: { name: 'Two back', in: 'In front of their net', at: () => [...NET, ...P(['LD', 56, 74], ['RD', 29, 74])] },
      track: { name: 'Two back, one chasing', in: 'In front of their net', at: () => [...NET, ...P(['LD', 56, 74], ['RD', 29, 74], ['C', 50, 108])] },
      one: { name: 'One back', in: 'In front of their net', at: () => [...NET, ...P(['LD', MID, 74])] },
      face: { name: 'Face-off line-up', in: 'Face-offs and breakouts', at: (L, o, form, play) => {
        if (form === 'centre') return P(['C', MID, 96.6], ['LW', 60.6, 96], ['RW', 24.4, 96], ['LD', 55, 78], ['RD', 30, 78]);
        const right = o.find(p => p.l === 'C')?.x > MID;
        const l = /^dface/.test(form) ? P(['C', LEFT, 165.6], ['RW', 4, 164], ['LW', 38, 165], ['RD', 21, 138], ['LD', 46, 138]) : [...NET, ...P(['C', RIGHT, 27.6], ['LW', 81, 26], ['RD', 47, 27.4], ['LD', 64, 13.6], ['RW', 36, 38])];
        return /^dface/.test(form) ? (right ? theirs(l) : l) : right ? l : theirs(l);
      } },
      bo: { name: 'Their breakout', in: 'Face-offs and breakouts', ball: 'LD', at: () => [...NET, ...P(['LD', 64, 7], ['RD', 33, 20], ['C', 44, 34], ['LW', 78.5, 36], ['RW', 6.5, 36])] },
      f122: { name: '1-2-2 forecheck', in: 'Pressure up the ice', at: (L, o, form, play) => {
        const q = deep(puck(o, play)), s = side(q), y = q.y, back = y > 190 && Math.abs(q.x - MID) < 8; return [...(sees(play) ? NET : []), ...P(['C', back ? q.x + 13 : q.x + (MID - q.x) * .25, y - (back ? 19 : 15)], ['LW', MID + (s > 0 ? 28 : 22), y - (s > 0 ? 36 : 39)], ['RW', MID - (s < 0 ? 28 : 22), y - (s < 0 ? 36 : 39)], ['LD', 58, y - 62], ['RD', 27, y - 62])];
      } },
      f212: { name: '2-1-2 forecheck', in: 'Pressure up the ice', at: (L, o, form, play) => {
        const q = deep(puck(o, play)), s = side(q), y = q.y, back = y > 190 && Math.abs(q.x - MID) < 8, l = P(['C', back ? q.x + 12 : q.x + (MID - q.x) * .2, y - (back ? 18 : 13)], [s > 0 ? 'RW' : 'LW', MID - s * 17, y - 18], [s > 0 ? 'LW' : 'RW', MID + s * 6, y - 38], ['LD', 63, y - 61], ['RD', 22, y - 61]); return [...(sees(play) ? NET : []), ...l];
      } },
      trap: { name: '1-2-2 trap', in: 'Pressure up the ice', at: (L, o, form, play) => [...(sees(play) ? NET : []), ...P(['C', MID, 112], ['LW', 66, 97], ['RW', 19, 97], ['LD', 56, 78], ['RD', 29, 78])] },
    },
    spots: [['the front of the net', 42.5, 19], ['the left side of the net', 33, 15], ['the right side of the net', 52, 15], ['the slot', 42.5, 32], ['the high slot', 42.5, 48], ['the left circle', 20.5, 31], ['the right circle', 64.5, 31], ['the top of the left circle', 21, 47], ['the top of the right circle', 64, 47], ['the left corner', 9, 14], ['the right corner', 76, 14], ['the left half wall', 6, 40], ['the right half wall', 79, 40], ['the space behind the net', 42.5, 4.5], ['the left point', 23, 68], ['the right point', 62, 68], ['the middle of the blue line', 42.5, 68],
      ['the left side of the neutral zone', 12, 100], ['the middle of the neutral zone', 42.5, 100], ['the right side of the neutral zone', 73, 100], ['the left side of our blue line', 12, 126], ['the middle of our blue line', 42.5, 126], ['the right side of our blue line', 73, 126], ['the left wall in our end', 6, 158], ['the right wall in our end', 79, 158], ['the top of our left circle', 21, 152], ['the top of our right circle', 64, 152], ['our slot', 42.5, 166], ['the front of our net', 42.5, 180], ['our left corner', 10, 188], ['our right corner', 75, 188], ['the space behind our net', 42.5, 196], ['our left circle', 20.5, 169], ['our right circle', 64.5, 169]],
  },
  positions: { C: 'centre', LW: 'left wing', RW: 'right wing', LD: 'left defence', RD: 'right defence', G: 'goalie' },
  // Where a shape goes is fixed by the rink, so these are real spots. side turns one around for the left, and views says where it makes sense.
  shapes: {
    face: sh('Face-off', 0, [['C', RIGHT, 34.4], ['LW', 47, 34.4], ['RW', 81, 36], ['LD', 40, 60], ['RD', 66, 60]], { team: 'o', side: true, views: ['half', 'rush', 'full'] }),
    umb: sh('Umbrella', 0, forms.umb.at().map(p => [p.l, p.x, p.y]), { team: 'o', views: ['half', 'rush', 'full'] }),
    p131: sh('1-3-1', 0, forms.p131.at().map(p => [p.l, p.x, p.y]), { team: 'o', views: ['half', 'rush', 'full'] }),
    over: sh('Overload', 0, forms.over.at().map(p => [p.l, p.x, p.y]), { team: 'o', side: true, views: ['half', 'rush', 'full'] }),
    cycle: sh('Cycle', 0, [['C', 74.5, 21], ['RW', 75, 45], ['LW', 44, 21]], { team: 'o', side: true, views: ['half', 'rush', 'full'] }),
    points: sh('Two at the point', 0, [['LD', 26, 68], ['RD', 59, 68]], { team: 'o', views: ['half', 'rush', 'full'] }),
    front: sh('Net front', 0, [['LW', 38, 20], ['C', 51, 27]], { team: 'o', side: true, views: ['half', 'rush', 'full'] }),
    lanes: sh('Three lanes', 0, [['LW', 12, 95], ['C', MID, 98], ['RW', 73, 95]], { team: 'o', views: ['rush', 'mid', 'full'] }),
    out: sh('Breakout', 0, [['RD', 64, 193], ['LD', 33, 180], ['C', 44, 166], ['LW', 6.5, 164], ['RW', 78.5, 164]], { team: 'o', side: true, views: ['own', 'full'] }),
    behind: sh('Set behind the net', 0, [['LD', MID, 195.8], ['RD', 66, 187], ['C', 28, 172], ['LW', 6.5, 158], ['RW', 78.5, 158]], { team: 'o', side: true, views: ['own', 'full'] }),
    regroup: sh('Regroup', 0, [['LD', 27, 132], ['RD', 58, 134], ['C', 46, 116], ['LW', 8, 104], ['RW', 77, 104]], { team: 'o', side: true, views: ['mid', 'full'] }),
    dbox: sh('Box', 0, [['LD', 53, 25], ['RD', 32, 25], ['C', 29, 46], ['LW', 56, 46]], { team: 'd', views: ['half', 'rush', 'full'] }),
    ddia: sh('Diamond', 0, [['C', MID, 54], ['LW', 60, 38], ['RD', 25, 38], ['LD', MID, 27]], { team: 'd', views: ['half', 'rush', 'full'] }),
    dtri: sh('Triangle', 0, [['C', MID, 50], ['LD', 53, 25], ['RD', 32, 25]], { team: 'd', views: ['half', 'rush', 'full'] }),
    dface: sh('Face-off', 0, [['C', RIGHT, 27.6], ['LW', 81, 26], ['RD', 47, 27.4], ['LD', 64, 13.6], ['RW', 36, 38]], { team: 'd', side: true, views: ['half', 'rush', 'full'] }),
    dtwo: sh('Two back', 0, [['LD', 56, 74], ['RD', 29, 74]], { team: 'd', views: ['half', 'rush', 'full'] }),
    d122: sh('1-2-2 forecheck', 0, [['C', 56, 178], ['LW', 70, 157], ['RW', 20, 154], ['LD', 58, 131], ['RD', 27, 131]], { team: 'd', side: true, views: ['own', 'full'] }),
    d212: sh('2-1-2 forecheck', 0, [['C', 60, 180], ['RW', 25, 175], ['LW', 48, 155], ['LD', 63, 132], ['RD', 22, 132]], { team: 'd', side: true, views: ['own', 'full'] }),
    dtrap: sh('1-2-2 trap', 0, [['C', MID, 112], ['LW', 66, 97], ['RW', 19, 97], ['LD', 56, 78], ['RD', 29, 78]], { team: 'd', views: ['mid', 'full'] }),
  },
  // Which defence lines up against each formation unless the coach picks another.
  match: form => ({ umb: 'dia', p131: 'box', over: 'box', overL: 'box', faceR: 'face', faceL: 'face', centre: 'face', dfaceL: 'face', dfaceR: 'face', fc122: 'bo', fc212: 'bo', rush3: 'two', rush2: 'one', regroup: 'trap', out: 'f122', outR: 'f122', setup: 'f122', five: 'f122', ot: 'man', empty: 'none' })[form] || 'zone',
};
