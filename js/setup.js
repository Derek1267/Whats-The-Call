// Small helpers for writing down formations and shapes. Used by js/sports.js and js/sports/*.js.
export const path = (d, w, extra = '') => `<path d="${d}" fill="none" stroke-width="${w}" ${extra}/>`;
// Rows of [label, x, y] become players.
export const P = (...rows) => rows.map(([l, x, y]) => ({ l: String(l), x, y }));
export const flipX = (W, l) => l.map(p => ({ ...p, x: W - p.x }));
export const swap = (l, a, b) => l.map(p => ({ ...p, l: p.l === a ? b : p.l === b ? a : p.l }));
// The same players on the other side of the field. Pairs such as the left and right wing trade labels, so the left wing is still on the left.
export const across = (W, l, pairs) => pairs.reduce((out, [a, b]) => swap(out, a, b), flipX(W, l));
// A shape: its name, its usual spot across the field, its rows of [label, x from there, y] and any options.
export const sh = (name, x, rows, o = {}) => ({ name, x, at: P(...rows), ...o });
