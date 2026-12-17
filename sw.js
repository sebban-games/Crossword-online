// Prosty service worker: najpierw sieć, a gdy jej brak, kopia z pamięci.
// Przy każdej nowej wersji gry podbij numer w nazwie CACHE (tylko część po prefiksie).
// Pamięć podręczna (Cache Storage) jest wspólna dla całej domeny sebban-games.github.io, bo GitHub Pages daje wszystkim projektom jedno origin.
// Dlatego wszystkie pamięci tej gry mają prefiks CACHE_PREFIX i tylko takie są usuwane albo czytane. Nie zmieniaj prefiksu i nie usuwaj cudzych pamięci.
// Inne gry na tej domenie używają przedrostków inhumachine- (DEMO), inhumachine. (pełna gra) oraz kf- (Koło Fortuny).
const CACHE_PREFIX = 'krzyzowka-duel-';
const CACHE = CACHE_PREFIX + 'v5';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
// Czcionki Google są zapisywane w pamięci, żeby gra wyglądała tak samo bez internetu.
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(CACHE_PREFIX) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
// Odczyt tylko z własnej pamięci, żeby gra nigdy nie dostała odpowiedzi zapisanej przez inną aplikację z tej domeny.
const fromCache = req => caches.open(CACHE).then(c => c.match(req));
const save = (req, r) => { if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; };
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (FONT_HOSTS.includes(u.hostname)) {
    e.respondWith(fromCache(e.request).then(hit => hit || fetch(e.request).then(r => save(e.request, r))));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => save(e.request, r)).catch(() => fromCache(e.request).then(r => r || fromCache('index.html'))));
});
