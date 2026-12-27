// Opening from the copy of the site that sw.js keeps on the device, with or without a signal. This starts it, says when the copy is ready,
// and shows how to put the site on a home screen. js/start.js swaps in a newer version when there is one.
import { ICON } from './icons.js';
import { allPlays, hosted } from './store.js';

export const can = !hosted && 'serviceWorker' in navigator && location.protocol === 'https:';
export function start() {
  if (can) navigator.serviceWorker.register('sw.js').catch(() => {});
  // Ask the browser not to clear the plays when the device runs low on room. Firefox would put up a question, so not there.
  if (allPlays().length && !CSS.supports('-moz-appearance', 'none')) navigator.storage?.persist?.().catch(() => {});
}
export const onHome = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// Chrome and Edge let a page offer this itself, once they have asked it to wait.
let offer = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
export async function install() { const o = offer; offer = null; await o.prompt(); return (await o.userChoice).outcome === 'accepted'; }
// Ready once the copy is there. A browser that never gets that far is given up on.
const ready = () => Promise.race([navigator.serviceWorker.ready.then(async () => (await caches.keys()).some(n => n.startsWith('whats-the-call'))), new Promise(ok => setTimeout(ok, 20000, false))]).catch(() => false);

/* ---------- the window ---------- */
export const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(navigator.userAgent);
const HOW = {
  iphone: ['iPhone or iPad', ['Open the site in Safari.', 'Tap Share. If it is not there, tap the three dots beside the address first.', 'Scroll down, tap Add to Home Screen, then tap Add.'],
    // Apple gives the home screen copy its own storage, and lets Safari clear a site that has gone a week without a visit.
    'Safari can clear your plays when a week goes by without a visit. The one on your home screen keeps them. It starts out empty, so save a copy of everything here, then open that file there.'],
  android: ['Android', ['Open the site in Chrome.', 'Tap the three dots at the top right.', 'Tap Add to Home screen, then tap Install or Add.'], 'Your plays come along on their own.'],
  computer: ['Computer', ['In Chrome or Edge, click the install button at the end of the address bar.', 'In Safari on a Mac, click File at the top of the screen, then Add to Dock.'], 'The one Safari puts in the Dock starts out empty, so save a copy of everything here, then open that file there.'],
};
export function show({ open, $ }) {
  start(); const now = APPLE ? 'iphone' : ANDROID ? 'android' : 'computer', each = f => Object.entries(HOW).map(([k, h]) => f(k, h, k === now)).join('');
  open('Use it with no signal', `<div class="okline" id="o-ready"><i>${ICON.check}</i><p>Saving a copy of the site on this device.</p></div>` + (onHome() ? '' : `<div><h3>Put it on your home screen</h3><p class="muted">It opens full screen, like an app.</p></div>${offer ? '<button class="btn gold" data-act="o-add">Add it to this device</button>' : ''}
    <div class="seg" role="group" aria-label="Your device">${each((k, [name], on) => `<button data-act="o-tab" data-v="${k}" aria-pressed="${on}">${name}</button>`)}</div>
    <div class="hows" id="o-how">${each((k, [, steps, then], on) => `<div data-v="${k}" class="${on ? '' : 'off'}"><${k === 'computer' ? 'ul' : 'ol'} class="nums">${steps.map(s => `<li><span>${s}</span></li>`).join('')}</${k === 'computer' ? 'ul' : 'ol'}><p class="muted">${then}</p></div>`)}</div>`) + (onHome() ? '' : '<button class="btn quiet" data-act="saveall">Save a copy of everything</button>'));
  ready().then(ok => { const e = $('#o-ready'); if (!e) return; e.classList.toggle('on', ok); e.lastElementChild.textContent = ok ? 'Ready. This device has its own copy of the site, so it opens with no signal.' : 'This browser is not keeping a copy yet. Open the site with a good signal and give it a few seconds.'; });
}
export function tab(v) { document.querySelectorAll('[data-act=o-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); document.querySelectorAll('#o-how > div').forEach(d => d.classList.toggle('off', d.dataset.v !== v)); }
