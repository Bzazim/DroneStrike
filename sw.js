// Service worker: רשת קודם (כדי שעדכונים יגיעו מיד), ומטמון כשאין רשת.
const CACHE = 'dronestrike-v19';
const ASSETS = ['./', './index.html', './css/style.css', './css/theme.css', './css/screens.css', './css/hud.css', './js/core.js', './js/art.js', './js/art-gear.js', './js/art-scenes.js', './js/world.js', './js/game.js', './js/missions.js', './js/missions-extra.js', './js/systems.js', './js/cycle.js', './js/render.js', './js/scenery.js', './js/vehicles.js', './js/figures.js', './js/ui-fx.js', './js/hud.js', './js/ui.js', './js/input.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
