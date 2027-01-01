// Guarda la app en la tableta para abrirla sin internet. Primero busca la versión nueva; si no hay red, usa la guardada.
const CAJA = 'garabatos', BASE = ['./', 'index.html', 'estilos.css', 'temas.js', 'motor.js', 'nube.js', 'app.js', 'manifest.json', 'icono.png',
  ...['baloo-2-latin-500', 'baloo-2-latin-700', 'baloo-2-latin-800', 'chakra-petch-latin-500', 'chakra-petch-latin-700'].map(n => `letras/${n}-normal.woff2`)];
addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(e.request, k))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
