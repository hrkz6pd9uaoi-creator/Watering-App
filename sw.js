// Service Worker for 水やりカレンダー PWA
const CACHE_NAME = 'watering-calendar-v1';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './src/style.css',
    './src/main.js',
    './src/store.js',
    './src/components/plantCard.js',
    './src/components/plantModal.js',
    './src/components/historyModal.js',
    './src/components/weather.js',
    './src/components/settings.js',
    './default-plant.png',
    './icon-192.png',
    './icon-512.png',
    './manifest.json',
];

// Install: cache core assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
        })
    );
    self.clients.claim();
});

// Fetch: network-first for API calls, cache-first for assets
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Network-first for external API calls (weather, geocoding, fonts)
    if (url.origin !== location.origin) {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    // Cache successful font responses
                    if (url.hostname.includes('fonts')) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                    }
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    // Cache-first for local assets
    event.respondWith(
        caches.match(event.request).then((cached) => {
            return (
                cached ||
                fetch(event.request).then((response) => {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                    return response;
                })
            );
        })
    );
});
