// App do Vitor tirada do ar (15/12/2026). Este sw apaga a cópia guardada no telemóvel e desliga-se.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^vitor-v/.test(k)).map(k => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then(ws => ws.forEach(w => w.navigate(w.url))));
});
