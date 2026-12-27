// Keeps the screen on during a game or a practice. The browser lets go of it whenever the page is hidden, so it is asked for again on the way back.
let lock = null, want = false;
async function ask() { if (!want || lock || document.hidden) return; try { const l = await navigator.wakeLock?.request('screen'); if (!l) return; if (!want) { l.release(); return; } lock = l; l.addEventListener('release', () => { lock = null; }); } catch { /* the phone keeps its own time */ } }
export const canStay = 'wakeLock' in navigator;
export const keepAwake = () => { want = true; ask(); };
export const letSleep = () => { want = false; lock?.release(); };
document.addEventListener('visibilitychange', ask);
