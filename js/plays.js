// The play library, built from js/library. It is the biggest part of the site, so a play that someone sent does not wait for it.
// Whatever lists plays, or opens one of these, first waits for library().
import { build } from './make.js';
import { SPORT_IDS } from './sports.js';

export const LEVELS = ['', 'First plays', 'Next step', 'Ready for more'];

// The attack first and then the defence, from the first plays to learn to the ones for later.
const sorted = list => [...list].sort((a, b) => (a.side === 'd') - (b.side === 'd') || a.level - b.level);
// Each entry is what the library says about a play, and the play itself, which is put together the first time something asks for it.
// Finding one by its id, and knowing whether it has a read, does not need the play: use the entry's own id and read for that.
const entry = (sport, d) => ({
  id: 'ready_' + d.key, sport, side: d.side || 'o', name: d.name, level: d.level, kind: d.kind, why: d.why, tips: d.tips, read: d.steps.some(s => s.some(x => x.read)),
  get play() { const play = build(sport, d); Object.defineProperty(this, 'play', { value: play, enumerable: true }); return play; },
});
export const LIBRARY = [], ofLibrary = id => /^ready_/.test(id); // empty until library() is done
let coming = null;
export const library = () => coming ??= Promise.all(SPORT_IDS.map(s => import(`./library/${s}.js`))).then(files => {
  files.forEach((f, i) => LIBRARY.push(...sorted(f.default).map(d => entry(SPORT_IDS[i], d)))); return LIBRARY;
}).catch(e => { coming = null; throw e; }); // so it can be asked for again
