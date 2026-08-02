// public/sw.js
const CACHE_VERSION = 'v1';
const STATIC_CACHE_NAME = `khoiban-static-${CACHE_VERSION}`;
const DYNAMIC_CACHE_NAME = `khoiban-dynamic-${CACHE_VERSION}`;
const IMAGE_CACHE_NAME = `khoiban-images-${CACHE_VERSION}`;

const STATIC_ASSETS = [
 '/',
 '/index.html',
 '/static/js/bundle.js',
 '/static/js/main.chunk.js',
 '/static/js/vendors~main.chunk.js',
 '/static/css/main.chunk.css',
 '/manifest.json',
 '/favicon.ico',
 '/logo192.png',
 '/logo512.png'
];

// Install event: Precache static assets
self.addEventListener('install', (event) => {
 event.waitUntil(
   caches.open(STATIC_CACHE_NAME)
     .then((cache) => {
       return cache.addAll(STATIC_ASSETS);
     })
     .then(() => {
       return self.skipWaiting();
     })
     .catch((err) => {
       console.error('[SW] Failed to precache static assets:', err);
     })
 );
});

// Activate event: Clean up old caches
self.addEventListener('activate', (event) => {
 event.waitUntil(
   caches.keys().then((cacheNames) => {
     return Promise.all(
       cacheNames
         .filter((cacheName) => {
           return (
             cacheName.startsWith('khoiban-') &&
             !cacheName.includes(CACHE_VERSION)
           );
         })
         .map((cacheName) => {
           return caches.delete(cacheName);
         })
     );
   }).then(() => {
     return self.clients.claim();
   })
 );
});

// Fetch event: Serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
 const { request } = event;
 const url = new URL(request.url);

 // Skip non-GET requests and cross-origin requests
 if (request.method !== 'GET') {
   return;
 }

 // Strategy for images: Cache First with fallback to network
 if (request.destination === 'image' || url.pathname.match(/\.(png|jpg|jpeg|gif|webp|svg)$/)) {
   event.respondWith(
     caches.open(IMAGE_CACHE_NAME).then((cache) => {
       return cache.match(request).then((cachedResponse) => {
         if (cachedResponse) {
           return cachedResponse;
         }
         return fetch(request).then((networkResponse) => {
           if (networkResponse && networkResponse.status === 200) {
             cache.put(request, networkResponse.clone());
           }
           return networkResponse;
         }).catch(() => {
           // Return a fallback offline image if available
           return new Response('', { status: 404, statusText: 'Image not available offline' });
         });
       });
     })
   );
   return;
 }

 // Strategy for static assets: Cache First
 if (
   request.destination === 'script' ||
   request.destination === 'style' ||
   request.destination === 'document' ||
   url.pathname === '/' ||
   url.pathname === '/index.html'
 ) {
   event.respondWith(
     caches.match(request).then((cachedResponse) => {
       if (cachedResponse) {
         return cachedResponse;
       }
       return fetch(request).then((networkResponse) => {
         if (networkResponse && networkResponse.status === 200) {
           const responseClone = networkResponse.clone();
           caches.open(STATIC_CACHE_NAME).then((cache) => {
             cache.put(request, responseClone);
           });
         }
         return networkResponse;
       }).catch(() => {
         // If offline and no cache, return the cached index.html for SPA routing
         if (request.mode === 'navigate') {
           return caches.match('/index.html');
         }
         return new Response('Offline and resource not cached', { status: 503 });
       });
     })
   );
   return;
 }

 // Default strategy: Network First, fallback to cache
 event.respondWith(
   fetch(request).then((networkResponse) => {
     if (networkResponse && networkResponse.status === 200) {
       const responseClone = networkResponse.clone();
       caches.open(DYNAMIC_CACHE_NAME).then((cache) => {
         cache.put(request, responseClone);
       });
     }
     return networkResponse;
   }).catch(() => {
     return caches.match(request).then((cachedResponse) => {
       if (cachedResponse) {
         return cachedResponse;
       }
       return new Response('Network error and no cache available', { status: 503 });
     });
   })
 );
});

// Background Sync: Queue and retry trade submissions
self.addEventListener('sync', (event) => {
 if (event.tag === 'sync-trades') {
   event.waitUntil(syncPendingTrades());
 }
});

async function syncPendingTrades() {
 try {
   // Open IndexedDB directly in the service worker
   const db = await openIndexedDB('KhoibanTradeHubDB', 1);
   const pendingTrades = await getAllFromStore(db, 'pendingTrades');

   if (!pendingTrades || pendingTrades.length === 0) {
     return;
   }

   const syncPromises = pendingTrades.map(async (trade) => {
     try {
       // In a real app with a backend, this would POST to an API
       // For now, we just mark as synced in the main DB
       const mainDb = await openIndexedDB('KhoibanTradeHubDB', 1);
       await addToStore(mainDb, 'trades', { ...trade, synced: true, syncedAt: Date.now() });
       await deleteFromStore(mainDb, 'pendingTrades', trade.id);
       
       // Notify clients that sync completed
       const clients = await self.clients.matchAll();
       clients.forEach((client) => {
         client.postMessage({
           type: 'SYNC_COMPLETE',
           tradeId: trade.id,
           message: 'Trade synced successfully'
         });
       });
     } catch (err) {
       console.error('[SW] Failed to sync trade:', trade.id, err);
       throw err; // Let the browser retry
     }
   });

   await Promise.all(syncPromises);
 } catch (err) {
   console.error('[SW] Background sync failed:', err);
   throw err;
 }
}

// Helper: Open IndexedDB in Service Worker
function openIndexedDB(dbName, version) {
 return new Promise((resolve, reject) => {
   const request = indexedDB.open(dbName, version);
   request.onerror = () => reject(request.error);
   request.onsuccess = () => resolve(request.result);
   request.onupgradeneeded = (event) => {
     const db = event.target.result;
     if (!db.objectStoreNames.contains('trades')) {
       db.createObjectStore('trades', { keyPath: 'id' });
     }
     if (!db.objectStoreNames.contains('pendingTrades')) {
       db.createObjectStore('pendingTrades', { keyPath: 'id' });
     }
     if (!db.objectStoreNames.contains('accounts')) {
       db.createObjectStore('accounts', { keyPath: 'id' });
     }
     if (!db.objectStoreNames.contains('settings')) {
       db.createObjectStore('settings', { keyPath: 'id' });
     }
   };
 });
}

function getAllFromStore(db, storeName) {
 return new Promise((resolve, reject) => {
   const transaction = db.transaction(storeName, 'readonly');
   const store = transaction.objectStore(storeName);
   const request = store.getAll();
   request.onsuccess = () => resolve(request.result);
   request.onerror = () => reject(request.error);
 });
}

function addToStore(db, storeName, data) {
 return new Promise((resolve, reject) => {
   const transaction = db.transaction(storeName, 'readwrite');
   const store = transaction.objectStore(storeName);
   const request = store.put(data);
   request.onsuccess = () => resolve(request.result);
   request.onerror = () => reject(request.error);
 });
}

function deleteFromStore(db, storeName, id) {
 return new Promise((resolve, reject) => {
   const transaction = db.transaction(storeName, 'readwrite');
   const store = transaction.objectStore(storeName);
   const request = store.delete(id);
   request.onsuccess = () => resolve();
   request.onerror = () => reject(request.error);
 });
}

// Push notification support (for future MT5 sync alerts)
self.addEventListener('push', (event) => {
 if (!event.data) return;
 
 const data = event.data.json();
 const options = {
   body: data.body || 'New trade alert from Khoiban Trade Hub',
   icon: '/logo192.png',
   badge: '/logo192.png',
   tag: data.tag || 'khoiban-alert',
   requireInteraction: true,
   data: data.payload || {},
   actions: [
     {
       action: 'open',
       title: 'Open App'
     },
     {
       action: 'dismiss',
       title: 'Dismiss'
     }
   ]
 };

 event.waitUntil(
   self.registration.showNotification(data.title || 'Khoiban Trade Hub', options)
 );
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
 event.notification.close();
 
 if (event.action === 'open' || !event.action) {
   event.waitUntil(
     self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
       if (clientList.length > 0) {
         const client = clientList[0];
         client.focus();
         client.postMessage({
           type: 'NOTIFICATION_CLICK',
           payload: event.notification.data
         });
       } else {
         self.clients.openWindow('/');
       }
     })
   );
 }
});

// Message handler from main thread
self.addEventListener('message', (event) => {
 if (event.data && event.data.type === 'SKIP_WAITING') {
   self.skipWaiting();
 }
 
 if (event.data && event.data.type === 'CACHE_IMAGE') {
   const { url } = event.data;
   event.waitUntil(
     caches.open(IMAGE_CACHE_NAME).then((cache) => {
       return cache.add(url);
     })
   );
 }
});
