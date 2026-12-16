// Minimal service worker: makes the site installable as a web app.
// It caches nothing and handles no requests, so the wiki always shows the latest hourly sync.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
