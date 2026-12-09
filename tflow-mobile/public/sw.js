/**
 * TFlow 移动端 Service Worker
 *
 * 策略刻意保守 —— 这是审批系统，数据和版本都不能靠缓存凑合：
 *
 *   - 接口（/api/**）完全不拦，一律走网络。审批数据读缓存会出事故。
 *   - 导航请求（打开页面）走 NetworkFirst，拿不到网才回退缓存的壳，
 *     保证发版后用户刷新一次就是新版本。
 *   - 其余静态资源走 CacheFirst，产物带 hash，不存在串版本问题。
 *
 * 只在 production 注册（见 src/app.tsx），开发期开着会干扰热更新。
 */

const VERSION = 'tflow-mobile-v1';
const SHELL = ['/', '/index.html', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 跨域资源（CDN、头像）交给浏览器默认处理
  if (url.origin !== self.location.origin) return;

  // 接口不缓存
  if (url.pathname.startsWith('/api/')) return;

  // 页面导航：先网络，失败回退壳
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || Response.error())),
    );
    return;
  }

  // 静态资源：缓存优先，命中后后台更新
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || network;
    }),
  );
});
