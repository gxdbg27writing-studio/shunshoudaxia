/* 顺手大匣 · Service Worker
 *
 * 策略：
 * - 导航请求（打开页面）：网络优先，1.5 秒未返回则用缓存并继续后台更新 → 弱网不白等
 * - 静态资源（带哈希文件名的 js/css/图标）：缓存优先 → 不可变文件，长期命中
 * - 跨域请求一律不拦，保持开放接口直连
 *
 * 发版只需改 VERSION，旧缓存会在 activate 时清掉。
 */
const VERSION = '1.0.4.5';
// 同一缓存版本内的补丁构建号：只改样式/布局时也换缓存名，避免旧 CSS 被缓存优先命中
const BUILD = '4';
const BASE = new URL('./', self.location.href).href;
const SHELL = `ssdx-shell-${VERSION}-${BUILD}`;
const RUNTIME = `ssdx-runtime-${VERSION}-${BUILD}`;

const SHELL_PATHS = [
  'index.html',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon-180.png',
  'favicon-64.png',
];
const SHELL_URLS = SHELL_PATHS.map((p) => BASE + p);
const INDEX_URL = BASE + 'index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      // 用 add 而不是 addAll：任何一个 404 都不该让整个安装失败
      .then((cache) => Promise.all(SHELL_URLS.map((u) => cache.add(u)).map((p) => p.catch(() => null))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== SHELL && k !== RUNTIME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 打开页面：网络优先；已有缓存时最多等 1.5 秒，超时先上缓存，网络继续后台更新
  if (req.mode === 'navigate') {
    const network = fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(INDEX_URL, copy));
        }
        return res;
      })
      .catch(() => null);
    event.waitUntil(network.then(() => undefined));
    event.respondWith(
      caches.match(INDEX_URL).then((cached) => {
        if (!cached) return network.then((res) => res || caches.match(BASE));
        const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 1500));
        return Promise.race([network, timeout]).then(
          (res) => res || cached,
        );
      }),
    );
    return;
  }

  // 静态资源：缓存优先
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(RUNTIME).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
