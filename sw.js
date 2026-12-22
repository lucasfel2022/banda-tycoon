// Banda Tycoon · service worker
// Guarda el juego en el celular para que abra rápido y ande sin internet.
// Cambiá VERSION en cada actualización para que los jugadores reciban la nueva.
const VERSION = 'bt-1.7.2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'three.min.js',
  'js/data.js', 'js/logic.js', 'js/audio.js', 'js/ui.js', 'js/quality.js', 'js/scene2d.js', 'js/scene3d.js', 'js/vendor/GLTFLoader.js', 'js/chars.js', 'js/props.js', 'js/title3d.js', 'js/logo.js', 'fonts/bungee.woff2', 'fonts/monoton.woff2',
  'js/save.js', 'js/career.js', 'js/pwa.js', 'js/main.js', 'models/arc-floor-lamp-fa0b5f.json', 'models/back-bar-shelf-and-f5f279.json', 'models/backlit-onyx-back-bar-0cb6e3.json', 'models/bar-counter-run-ab3b08.json', 'models/bar-stool-0de3c8.json', 'models/baroque-panelled-wall-8658ed.json', 'models/boombox-d0048f.json', 'models/concert-hall-floor-tile-c35ae9.json', 'models/concert-seat-row-b11dd8.json', 'models/floodlight-mast-4482be.json', 'models/grandstand-seating-run-fc9023.json', 'models/hall-stage-deck-1f5a11.json', 'models/jukebox-1e2ea6.json', 'models/library-shelf-run-570904.json', 'models/lounge-sofa-c34b3e.json', 'models/neon-sign-pylon-dcc03c.json', 'models/opera-proscenium-arch-19e969.json', 'models/painted-cyclorama-backdrop-a50fc3.json', 'models/portable-party-speaker-92cdc1.json', 'models/proscenium-curtain-bay-4fac1f.json', 'models/stage-lighting-truss-run-34a824.json', 'models/stage-riser-deck-6f7c04.json', 'models/stage-stair-unit-63da58.json', 'models/stand-roof-run-cfd457.json', 'models/vintage-microphone-stand-c5ba82.json',
  'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Archivos del juego: primero la red (para recibir actualizaciones) y, sin internet, la copia guardada.
// Fuentes y librerías externas: la copia guardada primero.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
      return r;
    }).catch(() => caches.match(req, {ignoreSearch:true}).then(r => r || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(url.host)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return r;
    })));
  }
});
