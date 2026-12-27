// The plays on the front page. They live here so that page can open without the whole library, and the library has them too.
// basketball
export const pickAndRoll = { key: 'pnr', name: 'Pick and roll', form: 'four', def: 'man', level: 2, kind: 'Against man',
  why: 'One screen makes two defenders guard one ball. Someone has to be open, and 1 just has to see who.',
  tips: ['1 waits until the screen is set.', 'Drive tight to the screen so nobody fits between.', '5 opens up to the ball while rolling.'],
  steps: [
    ['5 comes up and sets the screen on 1\'s defender.', 1.8, ['screen', 5, [9, 9]], ['cut', 'x5', [8.9, 6.9]], ['cut', 2, [14.2, 2.2], { t: [.3, 1] }], ['cut', 'x2', [12.4, 2.6], { t: [.35, 1] }]],
    ['1 drives off the screen, shoulder to shoulder. 5 rolls hard to the rim.', 2, ['dribble', 1, [9.8, 10.2], [11.2, 8.2], [10.6, 5.6]], ['cut', 5, [8.7, 6.2], [7.9, 3.4], { t: [.4, 1] }], ['cut', 'x5', [9.2, 5.2], { t: [.2, .9] }], ['cut', 'x1', [8.2, 10], [11.8, 6.9], { t: [.25, 1] }], { read: 5 }],
    ['Two on the ball. Drop it to 5 for the layup.', 1.4, { from: 1, when: 'defender 5 steps up to stop the ball' }, ['cut', 'x5', [10.2, 4.7], { t: [0, .35] }], ['pass', 1, 5, { t: [.1, .35] }], ['cut', 5, [7.4, 2.5], { t: [.2, .6] }], ['shot', 5, { t: [.65, .9] }], ['cut', 3, [2.4, 8.4]]],
    ['Nobody helps. 1 keeps it and finishes.', 1.4, { from: 1, when: 'defender 5 stays back with the roll' }, ['cut', 'x5', [7.6, 4.6], { t: [0, .4] }], ['dribble', 1, [9.9, 4], [8.9, 2.6], { t: [0, .7] }], ['cut', 'x1', [10.9, 4.2], { t: [.1, .9] }], ['shot', 1, { t: [.74, .94] }]],
  ] };
// rugby
export const cutBack = { key: 'switch', name: 'Switch', form: 'ruck', def: 'line', level: 2, kind: 'Open play',
  why: 'A defender chasing 10 across the field cannot stop someone cutting back the other way.',
  tips: ['10 has to run hard enough to be believed.', '12 starts wide and changes angle late.', 'The pass is short and soft, off the hip.'],
  steps: [
    ['9 clears to 10, and 12 holds depth and gives nothing away.', 1.6, ['pass', 9, 10, { t: [.15, .75] }], ['decoy', 13, [52, 58]], { read: 7 }],
    ['10 drags the defence across. 12 cuts back behind and takes it off 10\'s hip.', 2, ['run', 10, [36, 54.6], [41, 52.4], [46, 51.8]], ['run', 12, [41.4, 57], [39.8, 53.6], [36.4, 48.6], { t: [.15, 1] }], ['pass', 10, 12, { t: [.52, .62] }], ['run', 'x7', [43.6, 47], { t: [.1, 1] }], ['run', 'x8', [46.8, 47.4], { t: [.1, 1] }], { from: 0, when: 'defender 7 chases 10 across' }],
    ['12 straightens through the hole. 3 and 10 follow for the offload.', 2, ['run', 12, [34.4, 42], [34, 35]], ['run', 3, [32.6, 46], [32.4, 39.4]], ['run', 10, [43, 47], [38.4, 41]]],
    ['12 is covered. 10 keeps going and sends 13 through the outside gap.', 2, { from: 0, when: 'defender 7 stays home on 12' }, ['run', 10, [36, 54.6], [41, 52.4], [44, 52], { t: [0, .8] }], ['run', 12, [41.4, 57], [38.4, 52.4], { t: [.15, 1] }], ['run', 'x7', [38.6, 48.4], { t: [.1, 1] }], ['run', 13, [52, 55.6], [52.8, 49.4], { t: [.4, 1] }], ['pass', 10, 13, { t: [.34, .66] }]],
  ] };
export const handsToTheEdge = { key: 'wide', name: 'Hands to the edge', form: 'ruck', def: 'line', level: 1, kind: 'Open play',
  why: 'The ball moves faster than anyone can run. Four quick passes, and the fullback makes one more than they have.',
  tips: ['Catch it early, with your hands up and towards the passer.', 'Pass before you reach the defender, not when you get there.', 'Everyone outside the ball holds their depth.'],
  steps: [
    ['9 passes to 10. Everyone outside stays deep.', 1.5, ['pass', 9, 10, { t: [.08, .55] }], ['run', 10, [33.4, 56.6], { t: [.45, 1] }], ['run', 12, [42, 59], { t: [.5, 1] }], ['run', 15, [57, 65.4]]],
    ['10 to 12 to 13. Catch it and pass it straight on.', 2.2, ['run', 10, [35, 54.6], { t: [0, .4] }], ['pass', 10, 12, { t: [.1, .28] }], ['run', 12, [43.6, 56.8], { t: [.05, .6] }], ['pass', 12, 13, { t: [.42, .6] }], ['run', 13, [52, 58.6], { t: [.3, 1] }], ['run', 15, [60, 61.6]], ['run', 14, [65.8, 61]]],
    ['15 comes into the line outside 13. Their wing cannot mark two people.', 2.3, ['pass', 13, 15, { t: [.06, .22] }], ['run', 13, [53, 56.4], { t: [0, .3] }], ['run', 15, [61.2, 56.2], { t: [0, .6] }], ['pass', 15, 14, { t: [.36, .51] }], ['run', 14, [66.4, 57], [66.8, 48.4], { t: [.32, 1] }]],
    ['14 goes for the corner. 15 stays inside for the pass back.', 2, ['run', 14, [66.8, 31]], ['run', 15, [62.4, 42]], ['run', 13, [56, 46]]],
  ] };
export const drift = { key: 'ddrift', name: 'Drift to the touchline', side: 'd', form: 'ruck', def: 'line', level: 2, kind: 'Open play',
  why: 'They have more people out wide. Push them sideways and the touchline tackles for you.',
  tips: ['Stay on the inside shoulder of the player you mark.', 'Leave your player as soon as they pass, and move out one.', '11 hangs back between the last two and goes last.'],
  steps: [
    ['Their 9 passes to 10. Come up, but stay on the inside.', 1.5, ['pass', 9, 10, { t: [.08, .55] }], ['run', 10, [33.4, 56.6], { t: [.45, 1] }], ['run', 15, [57, 64.6]]],
    ['The ball goes to 12, then 13. Everyone leaves their player and moves out one.', 2.3, ['run', 10, [35, 55], { t: [0, .3] }], ['pass', 10, 12, { t: [.08, .26] }], ['run', 12, [44, 57], { t: [.05, .55] }], ['pass', 12, 13, { t: [.42, .6] }], ['run', 13, [53, 57.6], { t: [.3, 1] }], ['run', 15, [61, 59.6]], ['slide', 'x8', [44.6, 52], { t: [.05, .8] }], ['slide', 'x10', [52, 53], { t: [.1, 1] }]],
    ['13 passes to 15. Out wide 11 waits, then moves as the last pass leaves.', 2, ['run', 13, [55, 55], { t: [0, .3] }], ['pass', 13, 15, { t: [.1, .26] }], ['run', 15, [62.4, 55.4], { t: [0, .6] }], ['pass', 15, 14, { t: [.5, .62] }], ['run', 14, [66.4, 57], [67, 52.4], { t: [.2, 1] }], ['slide', 'x13', [61.4, 53.2], { t: [0, .7] }], ['slide', 'x11', [64.6, 48.4], { t: [.3, 1] }]],
    ['Nowhere left to go. 11 and 13 finish it at the touchline.', 1.4, ['run', 14, [67.6, 47.4], { t: [0, .8] }], ['tackle', 'x11', [66.4, 45.8], { t: [0, .85] }], ['tackle', 'x13', [65.4, 48.6], { t: [0, .95] }]],
  ] };
// football
export const slantAndFlat = { key: 'slant', name: 'Slant and flat', form: 'spread', def: 'nickel', level: 2, kind: 'Pass',
  why: 'A short, quick throw. Two routes put one corner in a bind, so the quarterback only reads one player.',
  tips: ['The ball comes out fast.', 'X plants the outside foot and cuts in flat.', 'Throw it in front of the receiver.'],
  steps: [
    ['Quick game. Outside receivers run slants, slots run to the flat.', 1.7, { read: 'CB' }, ['snap', 'C', 'QB', { t: [0, .22] }], ['route', 'X', [4.5, 57.4], [8.6, 54.6]], ['route', 'H', [11, 58.6], [8, 57.8]], ['route', 'Z', [48.8, 57.4], [44.8, 54.6]], ['route', 'Y', [43.4, 58.6], [46.6, 57.8]], ['route', 'QB', [26.67, 68], { t: [.16, .8] }], ['block', 'RB', [35.6, 64.6], { t: [.2, 1] }], ['block', 'LT', [19.8, 62.4], { t: [0, .8] }], ['block', 'RT', [33.8, 62.4], { t: [0, .8] }], ['block', 'LG', [23.4, 62.5], { t: [0, .8] }], ['block', 'C', [26.67, 62.4], { t: [.2, .8] }], ['block', 'RG', [30, 62.5], { t: [0, .8] }], ['route', 'xE', [20.4, 60.4], { t: [.1, 1] }], ['route', 'xE_2', [33.2, 60.4], { t: [.1, 1] }]],
    ['Slant is open. Throw it in front of X.', 1.5, { from: 0, when: 'the left corner drops towards the flat' }, ['route', 'xCB', [5.6, 56], { t: [0, .7] }], ['route', 'X', [13.4, 52.6]], ['route', 'H', [3.6, 56.6]], ['route', 'xW', [20.4, 56.6], { t: [0, 1] }], ['pass', 'QB', 'X', { t: [.1, .7] }]],
    ['X turns it straight upfield.', 1.8, ['route', 'X', [18, 47.4], [20, 40]], ['block', 'H', [5.4, 54.4]]],
    ['Slant is covered. H is alone in the flat.', 1.7, { from: 0, when: 'the left corner jumps the slant' }, ['route', 'xCB', [10.6, 52.8], { t: [0, .7] }], ['route', 'X', [15, 50.2]], ['route', 'H', [3.6, 56.6], { t: [0, .8] }], ['pass', 'QB', 'H', { t: [.04, .82] }]],
    ['H turns up the sideline.', 1.8, ['route', 'H', [2.8, 46]]],
  ] };
// hockey
export const twoOnOne = { key: 'two', name: '2 on 1', form: 'rush2', def: 'one', level: 1, kind: 'Rush',
  why: 'Two of you against one defender. They can stop the shot or the pass, but not both.',
  tips: ['Stay wide, one lane each. Two players close together are easy to cover.', 'The puck goes over the blue line first.', 'Decide early, before you get too close to the goalie.'],
  steps: [
    ['LW and RW go in together, one lane each. LW looks at the net the whole way.', 2.4, ['carry', 'LW', [24, 70], [25, 46]], ['skate', 'RW', [61.5, 76], [60, 47], { t: [.06, 1] }], ['skate', 'xLD', [42.5, 50], [42.5, 33]], ['skate', 'xG', [39.4, 17.4], { t: [.4, 1] }], { read: 'LD' }],
    ['The defender goes to LW, so pass across. RW has an open net.', 1.6, { from: 0, when: 'the defender comes over to LW' }, ['skate', 'xLD', [32, 34], { t: [0, .6] }], ['carry', 'LW', [26, 38], { t: [0, .5] }], ['pass', 'LW', 'RW', { t: [.24, .52] }], ['skate', 'RW', [55, 26], { t: [0, .8] }], ['shot', 'RW', { t: [.74, .9] }], ['skate', 'xG', [45.6, 16.4], { t: [.45, 1] }]],
    ['The defender stays with RW, so LW shoots. RW goes to the net for the rebound.', 1.6, { from: 0, when: 'the defender stays back to stop the pass' }, ['skate', 'xLD', [47, 28]], ['carry', 'LW', [30, 32], { t: [0, .6] }], ['shot', 'LW', { t: [.58, .76] }], ['skate', 'RW', [53, 21]]],
  ] };
// soccer
export const throughBall = { key: 'thru', name: 'Through ball', form: 'att', def: 'b442', ball: 10, level: 3, kind: 'Open play',
  why: '9 drops off and their centre back has to choose: go along and leave a gap, or stay and leave 9 free.',
  tips: ['11 waits until 10 looks up, then goes. That is how you stay onside.', 'The run bends, so 11 can see the ball and the line.', 'Hit the pass soft enough that 11 gets there before the keeper.'],
  steps: [
    ['10 dribbles at their midfield. 9 drops off. Watch their right centre back.', 1.9, ['dribble', 10, [26, 29.6]], ['run', 9, [31, 23.4]], ['run', 11, [10, 19.4]], ['run', 'x9', [26, 34.6]], ['run', 'x6', [27.2, 23.8]], ['run', 'x7', [16.6, 22.6]], { read: '4' }],
    ['They follow 9. Play it into the gap, and 11 is in behind.', 2.7, { from: 0, when: 'defender 4 follows 9 out' }, ['run', 'x4', [30, 19.6], { t: [0, .5] }], ['pass', 10, [22.6, 8.8], { t: [.16, .62] }], ['run', 11, [14, 16.4], [22.4, 9], { t: [.06, .82] }], ['shot', 11, { t: [.86, .97] }], ['run', 'x2', [17, 9.6], { t: [.2, 1] }], ['run', 'x1', [29.6, 4], { t: [.4, 1] }]],
    ['They stay back. 9 has time to turn and shoot.', 2, { from: 0, when: 'defender 4 stays in the line' }, ['pass', 10, 9, { t: [.08, .28] }], ['dribble', 9, [33, 17.6], { t: [.24, .68] }], ['shot', 9, { t: [.68, .88] }], ['run', 'x4', [30.6, 12.6], { t: [.3, 1] }], ['run', 11, [13.6, 13.8]], ['run', 'x6', [28.6, 20.6]]],
  ] };
