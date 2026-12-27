// Keeps a copy of the whole site on the device. Every visit after the first opens from that copy, so it starts at once and works with no signal.
// While the page opens, the copy is checked against the site. Anything newer is fetched as one whole new copy, and js/start.js shows it.
// When you add a file to the site, add it to FILES too.
const COPY = 'whats-the-call', FILES = [
  './', 'styles.css', 'logo.svg', 'manifest.webmanifest', 'icons/favicon-32.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png',
  'fonts/ui-big-shoulders-display-800.woff2', 'fonts/ui-figtree.woff2',
  ...['app', 'awake', 'backup', 'board', 'browse', 'calls', 'codes', 'defence', 'draw', 'dropdown', 'engine', 'gameday', 'icons', 'make', 'morph', 'offline', 'pdf', 'planner', 'playbook', 'plays', 'qr', 'quiz', 'roster', 'setup', 'sports', 'start', 'store', 'team', 'util', 'video', 'voice'].map(f => `js/${f}.js`),
  ...['basketball', 'first', 'football', 'hockey', 'rugby', 'soccer'].map(f => `js/library/${f}.js`), ...['hockey', 'soccer'].map(f => `js/sports/${f}.js`),
];

// The newest whole copy. The page itself goes in last, so a copy that has it has everything.
let latest = null;
const newest = async () => {
  if (latest) return latest;
  for (const name of (await caches.keys()).filter(n => n.startsWith(COPY)).sort().reverse()) { const c = await caches.open(name); if (await c.match('./')) return latest = c; }
  return null;
};
const stamp = r => r.headers.get('etag') || r.headers.get('last-modified') || '', bytes = async r => new Uint8Array(await r.clone().arrayBuffer());
async function alike(a, b) { if (!b) return false; const [x, y] = await Promise.all([bytes(a), bytes(b)]); return x.length === y.length && x.every((v, i) => v === y[i]); }

let checking = null;
const check = () => checking ??= (async () => {
  const old = await newest(), got = await Promise.all(FILES.map(async f => { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' is missing'); return [f, r, await old?.match(f)]; }));
  if (got.every(([, r, was]) => was && stamp(r) && stamp(r) === stamp(was))) return;
  const changed = old && !(await Promise.all(got.map(([, r, was]) => alike(r, was)))).every(Boolean), name = `${COPY} ${Date.now()}`, c = await caches.open(name), [page, ...rest] = got;
  await Promise.all(rest.map(([f, r]) => c.put(f, r))); await c.put(page[0], page[1]); latest = c;
  // The copy before this one stays until the next change, for pages that are still open.
  for (const n of (await caches.keys()).filter(n => n.startsWith(COPY)).sort().slice(0, -2)) await caches.delete(n);
  if (changed) for (const p of await clients.matchAll({ includeUncontrolled: true, type: 'window' })) p.postMessage('new');
})().finally(() => checking = null);

self.addEventListener('install', e => e.waitUntil(check().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const from = new Map(); // the copy each open page started from, so files from two versions never meet
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  const home = r.mode === 'navigate' && /\/(index\.html)?$/.test(new URL(r.url).pathname); if (home) e.waitUntil(check().catch(() => { /* no signal */ }));
  e.respondWith((async () => {
    const c = (!home && from.get(e.clientId)) || await newest(), saved = await c?.match(home ? './' : r, { ignoreSearch: true }); if (!saved) return fetch(r);
    if (home && e.resultingClientId) from.set(e.resultingClientId, c); return saved;
  })());
});
