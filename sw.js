// Service worker for the hub and every game: one worker at the root keeps them all playable
// offline, whether the hub or a single game was installed as an app (each has its own manifest).
//
// Pages, code and data are fetched from the network first, so a new deploy shows up on the next
// load, and fall back to the cache when offline. Icons and pictures rarely change and are served
// from the cache first. Other sites and non-GET requests are never touched. Everything is small,
// so every game is cached when the worker installs.

const BUILD = '__BUILD__'; // replaced with the commit id when deploying (.github/workflows/pages.yml)
const CACHE = `mobilegames-${BUILD}`;
const GAMES = {
  gems: ['app.js'],
  mahjong: ['mahjong.css', 'app.js', 'game.js', 'tiles.js', 'layouts.js'],
  mosaic: ['mosaic.css', 'app.js', 'levels.js'],
  paint: ['paint.css', 'app.js', 'levels.js'],
  queens: ['queens.css', 'app.js', 'logic.js', 'puzzles.js'],
};
const ICONS = ['icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png'];
const FILES = [
  './', 'index.html', 'icon.svg', 'manifest.webmanifest',
  'shared/base.css', 'shared/match3.css', 'shared/util.js', 'shared/wavedash.js', 'shared/gems.js', 'shared/match3.js',
  ...Object.entries(GAMES).flatMap(([g, files]) => [
    `${g}/`, `${g}/index.html`, `${g}/manifest.webmanifest`,
    ...files.map((f) => `${g}/${f}`),
    ...ICONS.map((f) => `${g}/icons/${f}`),
  ]),
];
const STATIC = /\.(png|svg)$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // Only this site's old caches: other games may share the origin.
  e.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('mobilegames-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (req.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  e.respondWith(STATIC.test(url.pathname) ? cacheFirst(req) : networkFirst(req));
});

async function cacheFirst(req) {
  const hit = await (await caches.open(CACHE)).match(req);
  return hit || refresh(req);
}

async function networkFirst(req) {
  try {
    return await refresh(req);
  } catch (err) {
    // Pages are opened with query strings (gems/?mode=blitz); any copy of the page will do.
    const hit = await (await caches.open(CACHE)).match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    throw err;
  }
}

async function refresh(req) {
  const res = await fetch(req);
  if (res.ok && res.type === 'basic') {
    const copy = res.clone();
    // Not once a newer build has deleted this cache: opening it would bring it back.
    caches.has(CACHE).then((has) => has && caches.open(CACHE).then((c) => c.put(req, copy)));
  }
  return res;
}
