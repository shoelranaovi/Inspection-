import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';

// Writes sw.js listing every built file, so the whole app works offline after the first visit.
const offline = () => ({
  name: 'offline',
  generateBundle(_, bundle) {
    const files = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', ...Object.keys(bundle).filter((f) => f !== 'index.html').map((f) => '/' + f)];
    const html = bundle['index.html']?.source || '';
    const cache = 'app-' + createHash('sha1').update(files.join() + html).digest('hex').slice(0, 10);
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `
const CACHE = '${cache}', FILES = ${JSON.stringify(files)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? '/' : e.request;
  e.respondWith(caches.match(key, { ignoreVary: true }).then((hit) => hit || fetch(e.request)));
});
` });
  },
});

export default defineConfig({ plugins: [react(), offline()] });
