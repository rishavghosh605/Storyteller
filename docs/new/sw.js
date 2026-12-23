// The app moved from /new to the site root. This takes the old offline copy of /new out of the way.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.registration.unregister()));
