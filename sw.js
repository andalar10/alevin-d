/* Service worker de Alevín D.
   - La app (index.html, manifest, iconos) se sirve primero de la red y, si no hay
     conexión, de la copia guardada: así una versión nueva llega en cuanto se publica.
   - Las librerías están en vendor/, con la versión fijada en el nombre. Las fuentes y los datos del OCR vienen de fuera y se guardan tras el primer uso.
   - Los datos (Supabase: base de datos, login y fotos) NUNCA se guardan: siempre van a la red. */
const VERSION = 'alevin-d-v2';
const APP_CACHE = VERSION + '-app';
const LIBS_CACHE = VERSION + '-libs';
const APP_SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'vendor/supabase-2.121.0.js',
  'vendor/jspdf-2.5.1.umd.min.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png'
];
const HOSTS_LIBS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((c) => c.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function guardable(resp) {
  return resp && (resp.ok || resp.type === 'opaque');
}

async function redPrimero(request) {
  const cache = await caches.open(APP_CACHE);
  try {
    const resp = await fetch(request);
    // La vuelta del login con Google (?code=…) no se guarda
    if (guardable(resp) && !new URL(request.url).search) cache.put(request, resp.clone());
    return resp;
  } catch (e) {
    const guardada = await cache.match(request, { ignoreSearch: true });
    if (guardada) return guardada;
    if (request.mode === 'navigate') {
      const inicio = await cache.match('index.html');
      if (inicio) return inicio;
    }
    throw e;
  }
}

async function guardadaYActualiza(request) {
  const cache = await caches.open(LIBS_CACHE);
  const guardada = await cache.match(request);
  const red = fetch(request).then((resp) => {
    if (guardable(resp)) cache.put(request, resp.clone());
    return resp;
  }).catch(() => null);
  return guardada || (await red) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(redPrimero(req));
  } else if (HOSTS_LIBS.includes(url.hostname)) {
    event.respondWith(guardadaYActualiza(req));
  }
  // Cualquier otra cosa (Supabase, etc.): sin tocar, directa a la red.
});
