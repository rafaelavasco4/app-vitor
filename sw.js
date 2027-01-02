// App do Vitor: funciona sem internet e mostra o aviso de sábado.
const CACHE = 'vitor-v63';
// Vídeos dos exercícios para ver sem internet. Ficam guardados quando a app muda; mudar o número só quando se trocar um vídeo por outro com o mesmo nome (aqui e em index.html).
const VIDEOS = 'vitor-videos-2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './compras/pao.jpg', './compras/maca.jpg', './compras/saquetas.jpg', './compras/sabores.jpg'];
// Primeira imagem de cada vídeo: aparece logo, enquanto o vídeo abre.
const CAPAS = ['./video/acima2L.jpg', './video/baixa2L.jpg', './video/chestL.jpg', './video/cordaL.jpg', './video/curlcaboL.jpg', './video/extensoraL.jpg', './video/flexdeitL.jpg', './video/gemeos2L.jpg', './video/inclinadoL.jpg', './video/lateralL.jpg', './video/ombrosL.jpg', './video/pecdeckL.jpg', './video/pecinvL.jpg', './video/prensa2L.jpg', './video/puxada3L.jpg', './video/romenoL.jpg', './video/tbar2L.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.concat(CAPAS))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== VIDEOS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Primeiro tenta a internet SEM cache do telemóvel (para a versão nova aparecer logo); sem internet usa a cópia guardada.
self.addEventListener('fetch', e => {
  const r = e.request;
  const vu = new URL(r.url);
  if (r.method === 'GET' && vu.origin === self.location.origin && /\/video\/[^/]+\.mp4$/.test(vu.pathname)) { e.respondWith(video(r)); return; }
  if (r.method === 'GET' && vu.origin === self.location.origin && /\/video\/[^/]+\.jpg$/.test(vu.pathname)) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r))); return; }
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin || /\.mp4$/.test(new URL(r.url).pathname)) return;
  e.respondWith(
    fetch(r.mode === 'navigate' ? new Request(r.url, { cache: 'no-store', credentials: 'same-origin' }) : new Request(r, { cache: 'no-store' })).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html')))
  );
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Projeto Vitor', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || './#peso' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) { if ('focus' in w) { if ('navigate' in w) w.navigate(url); return w.focus(); } }
    return self.clients.openWindow(url);
  }));
});
// O iPhone pede os vídeos aos bocados (Range): responde com o bocado pedido, tirado da cópia guardada.
async function video(r) {
  const g = await caches.match(r.url, { cacheName: VIDEOS, ignoreSearch: true, ignoreVary: true });
  if (!g) return fetch(r);
  const m = /^bytes=(\d*)-(\d*)$/.exec(r.headers.get('range') || '');
  if (!m || (!m[1] && !m[2])) return g;
  const b = await g.blob(), n = b.size;
  const a = m[1] ? +m[1] : Math.max(0, n - m[2]), z = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a >= n || a > z) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
  return new Response(b.slice(a, z + 1, 'video/mp4'), { status: 206, headers: { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${z}/${n}`, 'Content-Length': String(z - a + 1) } });
}
