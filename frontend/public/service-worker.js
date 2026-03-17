/**
 * TANIT — Service Worker
 * =========================
 * Enables offline support and push notifications for the student PWA.
 */

const CACHE_NAME = 'tanit-v2';
const PRECACHE_ASSETS = [
    '/',
    '/dashboard',
    '/student',
    '/admin',
    '/icons/tanit-192.png',
    '/icons/tanit-512.png',
    '/manifest.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(PRECACHE_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
        event.respondWith(
            fetch(request)
                .then(response => {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
                    return response;
                })
                .catch(() => caches.match(request))
        );
        return;
    }

    event.respondWith(
        caches.match(request)
            .then(cached => cached || fetch(request))
    );
});

self.addEventListener('push', (event) => {
    let data = { title: '⚠️ TANIT Flood Alert', body: 'Check campus conditions' };

    try {
        data = event.data.json();
    } catch (e) {
        data.body = event.data ? event.data.text() : 'New alert available';
    }

    const options = {
        body: data.body,
        icon: '/icons/tanit-192.png',
        badge: '/icons/tanit-192.png',
        vibrate: [200, 100, 200, 100, 200],
        tag: 'tanit-flood-alert',
        renotify: true,
        requireInteraction: true,
        actions: [
            { action: 'view_route', title: '🗺️ View Safe Route' }
        ],
        data: {
            url: data.url || '/student',
            zone: data.zone || 'unknown'
        }
    };

    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    const url = event.notification.data.url || '/student';
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then(windowClients => {
                for (const client of windowClients) {
                    if (client.url.includes('student') && 'focus' in client) {
                        return client.focus();
                    }
                }
                return clients.openWindow(url);
            })
    );
});
