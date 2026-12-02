// La app abre aunque no haya señal y siempre trae la última versión cuando hay internet.
// Solo guarda los archivos de la app: tus datos van directo (y cifrados) a tu base de Supabase.
const CACHE = 'mi-coach-v5';
const ARCHIVOS = ['./', './index.html', './core.js', './config.js', './manifest.json', './icon-192.png', './icon-512.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const libreria = u.hostname === 'cdn.jsdelivr.net';
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !libreria)) return; // la base y la IA nunca pasan por acá
  if (libreria) { e.respondWith(caches.match(e.request).then(g => g || fetch(e.request))); return; } // versión fija: primero lo guardado
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(g => g || caches.match('./index.html'))));
});
