const CACHE_NAME = 'calendar-v1';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './css/normalize.css',
  './js/main.js',
  './manifest.json',
  './img/calendar_icon_192x192.png',
  './img/calendar_icon_512x512.png'
];

// Установка — кэшируем все файлы
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

// Активация — удаляем старые кэши
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
});

// Перехват запросов — отдаём из кэша если нет сети
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});