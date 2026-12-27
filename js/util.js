export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => 'a' + Math.random().toString(36).slice(2, 8);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const hypot = (x, y) => Math.sqrt(x * x + y * y); // Math.hypot is slower, and its last digit is not the same in every browser
export const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const r2 = v => Math.round(v * 100) / 100;
export const isId = s => typeof s === 'string' && /^[a-z0-9_]{1,24}$/i.test(s);
export const isHex = s => /^#[0-9a-f]{6}$/i.test(s);
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// Keeps the colour if it shows up on the background, otherwise the best of ink or white.
export const readable = (c, bg, min = 2.4) => contrast(c, bg) >= min ? c : contrast('#1e1036', bg) > contrast('#ffffff', bg) ? '#1e1036' : '#ffffff';
