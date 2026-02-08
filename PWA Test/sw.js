const CACHE_NAME = 'daecheon-cache-v7'; // 버전 7
const OFFLINE_URL = './offline.html';

const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  OFFLINE_URL,
  './icons/icon-192x192.png',
  './icons/icon-512x512.png'
];

// 1. 설치 (Install)
self.addEventListener('install', (event) => {
  self.skipWaiting(); // 대기 없이 즉시 설치
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

// 2. 활성화 (Activate) - 구버전 정리
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim()); // 즉시 제어권 가져오기
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
});

// 3. 네트워크 요청 처리 (Fetch) - 오프라인 대응
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match(OFFLINE_URL);
      })
    );
  } else {
    event.respondWith(
      caches.match(event.request).then((response) => {
        return response || fetch(event.request);
      })
    );
  }
});

// 4. 푸시 알림 수신 (Push) - 7장 내용
self.addEventListener('push', (event) => {
  const options = {
    body: event.data ? event.data.text() : '새로운 알림',
    icon: './icons/icon-192x192.png',
    badge: './icons/icon-192x192.png'
  };
  event.waitUntil(self.registration.showNotification('대천상사 알림', options));
});

// 5. 알림 클릭 (Notification Click) - 8장 내용
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === '/' && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('./');
    })
  );
});

// --- [오늘의 핵심: 12장] 백그라운드 동기화 (Sync) ---
self.addEventListener('sync', (event) => {
  if (event.tag === 'send-inventory') {
    console.log('[서비스 워커] 백그라운드 동기화 작업 감지됨!');
    event.waitUntil(sendDataToServer());
  }
});

// 가상의 서버 전송 함수 (실제로는 fetch로 서버에 데이터를 보냅니다)
function sendDataToServer() {
  return new Promise((resolve) => {
    // 1초 뒤에 전송 완료 알림을 띄웁니다.
    setTimeout(() => {
      self.registration.showNotification('동기화 완료', {
        body: '오프라인에서 입력한 재고가 서버로 전송되었습니다.',
        icon: './icons/icon-192x192.png'
      });
      resolve();
    }, 1000);
  });
}