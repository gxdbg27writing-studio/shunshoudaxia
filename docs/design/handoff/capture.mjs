/**
 * 设计交付站 · 截图与标注采集
 *
 * 用生产构建（dist）+ 本机 Chrome，真实渲染三端页面，输出：
 *   assets/screens/*.png      页面整图（390 / 1100 / 1440）
 *   assets/screens.json       每页尺寸、元素盒子与实测计算样式
 *   设计交付站.html            同时回写内嵌的 screens-data，单文件即可打开
 *
 * 用法（仓库根目录）：
 *   npx vite build
 *   node docs/design/handoff/capture.mjs
 */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(ROOT, 'docs', 'design', 'handoff', 'assets', 'screens');
const DATA = path.join(ROOT, 'docs', 'design', 'handoff', 'assets', 'screens.json');
const HTML = path.join(ROOT, 'docs', 'design', 'handoff', '设计交付站.html');
const PORT = Number(process.env.SSXD_HANDOFF_PORT || 4179);
const BASE = `http://localhost:${PORT}`;
const CHROME =
  process.env.CHROME_PATH ||
  [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((p) => existsSync(p));

if (!CHROME) throw new Error('找不到 Chrome，请设置 CHROME_PATH');
if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) {
  throw new Error('dist/index.html 不存在，先跑 npx vite build');
}

const FRAMES = {
  mobile: { width: 390, height: 844, dpr: 2, label: '手机 · 390 × 844' },
  desktop: { width: 1100, height: 760, dpr: 2, label: '桌面 · 1100 × 760' },
  web: { width: 1440, height: 900, dpr: 2, label: '网页 · 1440 × 900' },
};

/** 单位换算的 10 个子分类，采集时按真实标签逐页出图 */
const CONVERT_CATS = [
  ['weight', '重量'],
  ['length', '长度'],
  ['area', '面积'],
  ['volume', '体积容量'],
  ['datetime', '日期与时间'],
  ['speed', '速度'],
  ['electricity', '电量'],
  ['price', '单价'],
  ['number', '数字读法'],
  ['currency', '货币'],
];

/** 每个页面只采一次，变体（主题/字号）复用同一份盒子 */
const SCREENS = [
  { id: 'm-home', platform: 'mobile', name: '首页', route: '/', full: true, file: 'src/pages/home/index.vue' },
  { id: 'm-smart', platform: 'mobile', name: '智能识别', route: '/smart', full: true, file: 'src/pages/smart/index.vue' },
  { id: 'm-smart-voice', platform: 'mobile', name: '智能识别 · 语音', route: '/smart?mode=voice', full: true, voice: true, file: 'src/pages/smart/index.vue' },
  { id: 'm-shelf', platform: 'mobile', name: '商品日期', route: '/shelf', full: true, file: 'src/pages/shelf/index.vue' },
  ...CONVERT_CATS.map(([cat, name]) => ({
    id: `m-convert-${cat}`,
    platform: 'mobile',
    name: `单位换算 · ${name}`,
    route: `/convert?cat=${cat}`,
    full: true,
    file: 'src/pages/convert/index.vue',
  })),
  { id: 'm-notes', platform: 'mobile', name: '记事本', route: '/notes', full: true, file: 'src/pages/notes/index.vue' },
  { id: 'm-farm', platform: 'mobile', name: '农事提醒', route: '/farm', full: true, file: 'src/pages/farm/index.vue' },
  { id: 'm-settings', platform: 'mobile', name: '设置', route: '/settings', full: true, file: 'src/pages/settings/index.vue' },
  { id: 'm-appearance', platform: 'mobile', name: '外观设置', route: '/settings/appearance', full: true, file: 'src/pages/settings/subpages/appearance/index.vue' },
  { id: 'm-data', platform: 'mobile', name: '数据备份', route: '/settings/data', full: true, file: 'src/pages/settings/subpages/data/index.vue' },
  { id: 'm-network', platform: 'mobile', name: '联网数据', route: '/settings/network', full: true, file: 'src/pages/settings/subpages/network/index.vue' },
  { id: 'm-records', platform: 'mobile', name: '操作记录', route: '/settings/records', full: true, file: 'src/pages/settings/subpages/records/index.vue' },
  { id: 'm-guide', platform: 'mobile', name: '使用说明', route: '/settings/guide', full: true, file: 'src/pages/settings/subpages/guide/index.vue' },
  { id: 'm-feedback', platform: 'mobile', name: '问题反馈', route: '/settings/feedback', full: true, file: 'src/pages/settings/subpages/feedback/index.vue' },
  { id: 'm-about', platform: 'mobile', name: '关于', route: '/settings/about', full: true, file: 'src/pages/settings/subpages/about/index.vue' },
  { id: 'm-terms', platform: 'mobile', name: '服务条款', route: '/settings/terms', full: true, file: 'src/pages/settings/subpages/legal/index.vue' },
  { id: 'm-privacy', platform: 'mobile', name: '隐私政策', route: '/settings/privacy', full: true, file: 'src/pages/settings/subpages/legal/index.vue' },
  { id: 'm-third', platform: 'mobile', name: '第三方许可', route: '/settings/third', full: true, file: 'src/pages/settings/subpages/legal/index.vue' },
  { id: 'm-welcome', platform: 'mobile', name: '首启同意', route: '/welcome', full: true, noConsent: true, file: 'src/pages/welcome/index.vue' },
  { id: 'm-home-dark', platform: 'mobile', name: '首页 · 深色', route: '/', full: true, theme: 'dark', file: 'src/pages/home/index.vue', base: 'm-home' },
  { id: 'm-shelf-dark', platform: 'mobile', name: '商品日期 · 深色', route: '/shelf', full: true, theme: 'dark', file: 'src/pages/shelf/index.vue', base: 'm-shelf' },
  { id: 'm-home-light', platform: 'mobile', name: '首页 · 浅色', route: '/', full: true, theme: 'light', file: 'src/pages/home/index.vue', base: 'm-home' },
  { id: 'm-home-small', platform: 'mobile', name: '首页 · 小字号', route: '/', full: true, scale: 'small', file: 'src/pages/home/index.vue', base: 'm-home' },
  { id: 'm-home-large', platform: 'mobile', name: '首页 · 大字号', route: '/', full: true, scale: 'large', file: 'src/pages/home/index.vue', base: 'm-home' },
  { id: 'm-shelf-small', platform: 'mobile', name: '商品日期 · 小字号', route: '/shelf', full: true, scale: 'small', file: 'src/pages/shelf/index.vue', base: 'm-shelf' },
  { id: 'm-shelf-large', platform: 'mobile', name: '商品日期 · 大字号', route: '/shelf', full: true, scale: 'large', file: 'src/pages/shelf/index.vue', base: 'm-shelf' },

  { id: 'd-home', platform: 'desktop', name: '首页', route: '/', file: 'src/pages/home/index.vue' },
  { id: 'd-shelf', platform: 'desktop', name: '商品日期', route: '/shelf', file: 'src/pages/shelf/index.vue' },
  ...CONVERT_CATS.map(([cat, name]) => ({
    id: `d-convert-${cat}`,
    platform: 'desktop',
    name: `单位换算 · ${name}`,
    route: `/convert?cat=${cat}`,
    file: 'src/pages/convert/index.vue',
  })),
  { id: 'd-notes', platform: 'desktop', name: '记事本', route: '/notes', file: 'src/pages/notes/index.vue' },
  { id: 'd-smart', platform: 'desktop', name: '智能识别', route: '/smart', file: 'src/pages/smart/index.vue' },
  { id: 'd-smart-voice', platform: 'desktop', name: '智能识别 · 语音', route: '/smart?mode=voice', voice: true, file: 'src/pages/smart/index.vue' },
  { id: 'd-farm', platform: 'desktop', name: '农事提醒', route: '/farm', file: 'src/pages/farm/index.vue' },
  { id: 'd-settings', platform: 'desktop', name: '设置', route: '/settings', file: 'src/pages/settings/index.vue' },
  { id: 'd-guide', platform: 'desktop', name: '使用说明', route: '/settings/guide', file: 'src/pages/settings/subpages/guide/index.vue' },
  { id: 'd-feedback', platform: 'desktop', name: '问题反馈', route: '/settings/feedback', file: 'src/pages/settings/subpages/feedback/index.vue' },
  { id: 'd-about', platform: 'desktop', name: '关于', route: '/settings/about', file: 'src/pages/settings/subpages/about/index.vue' },
  { id: 'd-terms', platform: 'desktop', name: '服务条款', route: '/settings/terms', file: 'src/pages/settings/subpages/legal/index.vue' },
  { id: 'd-privacy', platform: 'desktop', name: '隐私政策', route: '/settings/privacy', file: 'src/pages/settings/subpages/legal/index.vue' },
  { id: 'd-third', platform: 'desktop', name: '第三方许可', route: '/settings/third', file: 'src/pages/settings/subpages/legal/index.vue' },
  { id: 'd-home-dark', platform: 'desktop', name: '首页 · 深色', route: '/', theme: 'dark', file: 'src/pages/home/index.vue', base: 'd-home' },

  { id: 'w-home', platform: 'web', name: '首页', route: '/', file: 'src/pages/home/index.vue' },
  { id: 'w-shelf', platform: 'web', name: '商品日期', route: '/shelf', file: 'src/pages/shelf/index.vue' },
  ...CONVERT_CATS.map(([cat, name]) => ({
    id: `w-convert-${cat}`,
    platform: 'web',
    name: `单位换算 · ${name}`,
    route: `/convert?cat=${cat}`,
    file: 'src/pages/convert/index.vue',
  })),
  { id: 'w-guide', platform: 'web', name: '使用说明', route: '/settings/guide', file: 'src/pages/settings/subpages/guide/index.vue' },
  { id: 'w-feedback', platform: 'web', name: '问题反馈', route: '/settings/feedback', file: 'src/pages/settings/subpages/feedback/index.vue' },
  { id: 'w-terms', platform: 'web', name: '服务条款', route: '/settings/terms', file: 'src/pages/settings/subpages/legal/index.vue' },
  { id: 'w-privacy', platform: 'web', name: '隐私政策', route: '/settings/privacy', file: 'src/pages/settings/subpages/legal/index.vue' },
  { id: 'w-third', platform: 'web', name: '第三方许可', route: '/settings/third', file: 'src/pages/settings/subpages/legal/index.vue' },
];

function seedScript(theme, scale, noConsent) {
  return `
(() => {
  const put = (k, v) => localStorage.setItem('ssdx.' + k, JSON.stringify(v));
  if (!${noConsent ? 'true' : 'false'}) put('ui.consent', '1');
  put('ui.locale', 'zh-CN');
  put('ui.theme', '${theme}');
  put('ui.scale', '${scale}');
  put('shelf.options', '15');
  put('shelf.items', [
    { id: 'ui-m1', name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天', createdAt: 1 },
    { id: 'ui-m2', name: '鸡蛋', mode: 'prod', prod: '2026-11-01', shelf: '21天', createdAt: 2 },
    { id: 'ui-m3', name: '酱油', mode: 'exp', prod: '2026-10-01', exp: '2027-10-01', createdAt: 3 },
    { id: 'ui-m4', name: '面包', mode: 'prod', prod: '2026-11-26', shelf: '7天', createdAt: 4 },
    { id: 'ui-m5', name: '酸奶', mode: 'prod', prod: '2026-11-25', shelf: '14天', createdAt: 5 },
    { id: 'ui-m6', name: '菜籽油', mode: 'exp', prod: '2026-01-10', exp: '2026-11-20', createdAt: 6 }
  ]);
  put('notes.items', [
    { id: 'ui-n1', title: '周末采购', body: '牛奶 2 盒、鸡蛋 1 盘、酱油 1 瓶', updatedAt: 1 },
    { id: 'ui-n2', title: '社区书法课', body: '周四下午三点，带作品纸和毛笔', updatedAt: 2 },
    { id: 'ui-n3', title: '菜地', body: '三号地追肥，打完药七天后再采收', updatedAt: 3 }
  ]);
  put('farm.plans', [
    {
      id: 'ui-p1', crop: '水稻', plot: '三号地', templateId: 'rice', startDate: '2026-11-20', createdAt: 1,
      nodes: [
        { id: 'ui-f1', name: '播种', kind: 'sow', date: '2026-11-20', done: true, skipped: false, doneAt: 1 },
        { id: 'ui-f2', name: '追肥', kind: 'fertilize', date: '2026-12-03', done: false, skipped: false },
        { id: 'ui-f3', name: '打药', kind: 'spray', date: '2026-12-06', done: false, skipped: false,
          safety: { pesticide: '常规杀虫剂', intervalDays: 7, appliedDate: '2026-12-01', safeDate: '2026-12-08' } },
        { id: 'ui-f4', name: '采收', kind: 'harvest', date: '2026-12-20', done: false, skipped: false }
      ]
    },
    {
      id: 'ui-p2', crop: '柑橘', plot: '坡地果园', templateId: 'citrus', startDate: '2026-10-01', createdAt: 2,
      nodes: [
        { id: 'ui-f5', name: '修剪', kind: 'cleanup', date: '2026-11-28', done: true, skipped: false, doneAt: 2 },
        { id: 'ui-f6', name: '施肥', kind: 'fertilize', date: '2026-12-10', done: false, skipped: false }
      ]
    }
  ]);
  put('farm.settings', { preset: 'standard', customTimes: ['19:00', '06:00'], quietStart: '22:00', quietEnd: '06:00', notify: false });
  const now = Date.now();
  put('app.records', [
    { id: 'ui-r1', at: now - 3 * 3600e3, text: '牛奶 · 商品日期', route: 'shelf' },
    { id: 'ui-r2', at: now - 26 * 3600e3, text: '周末采购 · 记事本', route: 'notes' },
    { id: 'ui-r3', at: now - 50 * 3600e3, text: '三号地追肥 · 农事提醒', route: 'farm' }
  ]);
  put('app.lastAction', { text: '牛奶 · 商品日期', at: '12-03 09:20' });
})();
`;
}

/** 收集元素盒子与实测样式：只采有边界感的组件，避免上百个纯文本 span */
async function collectBoxes(page) {
  return page.evaluate(() => {
    const controls = new Set(['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT']);
    const componentish =
      /(card|panel|btn|button|field|input|row|line|item|tag|dot|chip|tab|nav|sidebar|topbar|head|title|label|group|list|table|thead|tbody|summary|form|banner|hint|dialog|compose|note|editor|preview|result|amount|units|rate|range|empty|brand|greet|search|batch|totals|copy|page|shell|main|welcome|legal|grid|glyph|text|desc|soon|last|seg|mode|select|stepper|stat|meta|actions|ops|del|value|unit|name|time|rule)/i;
    const vh = document.documentElement.clientHeight;
    const vw = document.documentElement.clientWidth;
    const out = [];
    const seen = new Set();
    for (const el of document.querySelectorAll('body *')) {
      if (!(el instanceof HTMLElement)) continue;
      if (['SCRIPT', 'STYLE', 'SVG', 'PATH', 'CANVAS', 'IMG', 'BR'].includes(el.tagName)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) continue;
      if (r.width * r.height < 320) continue;
      if (r.bottom <= 0 || r.top >= vh) continue;
      // 跳过几乎占满整页的壳层，只保留真正的组件
      if (r.width > vw * 0.985 && r.height > vh * 0.9) continue;
      const cls = (typeof el.className === 'string' ? el.className : '').trim();
      const isControl = controls.has(el.tagName);
      if (!cls && !isControl) continue;
      if (cls && !isControl && !componentish.test(cls) && r.height > vh * 0.7) continue;
      const key = `${Math.round(r.left)}|${Math.round(r.top)}|${Math.round(r.width)}|${Math.round(r.height)}|${cls}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const cs = getComputedStyle(el);
      const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28);
      out.push({
        tag: el.tagName.toLowerCase(),
        cls: cls.split(/\s+/).filter(Boolean).slice(0, 3).join(' '),
        text,
        x: +r.left.toFixed(1),
        y: +r.top.toFixed(1),
        w: +r.width.toFixed(1),
        h: +r.height.toFixed(1),
        fs: cs.fontSize,
        lh: cs.lineHeight,
        fw: cs.fontWeight,
        color: cs.color,
        bg: cs.backgroundColor,
        bd: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
        radius: cs.borderRadius,
        pad: cs.padding,
        gap: cs.gap,
        display: cs.display,
      });
    }
    // 大容器先画、小组件压在上层；点击时取最小命中框
    out.sort((a, b) => b.w * b.h - a.w * a.h);
    return out.slice(0, 120);
  });
}

/** 手机长页：把视口撑到内容高度，避免只截到一屏 */
async function expandToContent(page, width) {
  await page.evaluate(() => {
    const main = document.querySelector('.main');
    if (main) main.scrollTop = 0;
  });
  for (let i = 0; i < 3; i += 1) {
    const info = await page.evaluate(() => {
      const main = document.querySelector('.main');
      return {
        need: main ? main.scrollHeight : document.body.scrollHeight,
        client: main ? main.clientHeight : window.innerHeight,
        vh: window.innerHeight,
        extra: document.querySelector('.only-mobile .mobile-top-nav, .mtop') ? 56 : 0,
      };
    });
    if (info.need <= info.client + 2) return;
    const height = Math.min(7000, Math.round(info.vh + (info.need - info.client) + 12));
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(220);
  }
}

async function open(browser, screen, theme, scale) {
  const frame = FRAMES[screen.platform];
  const ctx = await browser.newContext({
    viewport: { width: frame.width, height: frame.height },
    deviceScaleFactor: frame.dpr,
    locale: 'zh-CN',
  });
  await ctx.addInitScript(seedScript(theme, scale, screen.noConsent));
  await ctx.route('**/open.er-api.com/**', (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(`${BASE}/#${screen.route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(320);
  await page.evaluate(() => window.__ssdxBootSplash?.skip?.());
  await page
    .locator('#boot-splash')
    .waitFor({ state: 'detached', timeout: 5000 })
    .catch(() => console.warn('splash 未在 5s 内退场', screen.id));
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(260);
  return { ctx, page };
}

let server = null;

async function startServer() {
  server = spawn(
    process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['run', 'preview', '--', '--port', String(PORT), '--strictPort', '--bypass-lock'],
    { cwd: ROOT, stdio: 'ignore', shell: process.platform === 'win32' },
  );
  for (let i = 0; i < 80; i += 1) {
    try {
      const res = await fetch(BASE + '/');
      if (res.ok) return;
    } catch {
      /* 等服务起来 */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`vite preview 没有在 ${BASE} 起来`);
}

async function stopServer() {
  if (!server) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    server.kill('SIGTERM');
  }
  server = null;
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await startServer();

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const screens = [];

try {
  for (const screen of SCREENS) {
    const theme = screen.theme || 'eye';
    const scale = screen.scale || 'medium';
    const { ctx, page } = await open(browser, screen, theme, scale);
    const frame = FRAMES[screen.platform];
    try {
      if (screen.voice) {
        await page.getByRole('button', { name: '语音识别' }).click();
        await page.waitForTimeout(160);
      }
      if (screen.full) await expandToContent(page, frame.width);
      const size = await page.evaluate(() => ({
        w: document.documentElement.clientWidth,
        h: document.documentElement.clientHeight,
      }));
      const file = `assets/screens/${screen.id}.png`;
      await page.screenshot({ path: path.join(OUT, `${screen.id}.png`), fullPage: false, animations: 'disabled' });
      const boxes = await collectBoxes(page);
      screens.push({
        ...screen,
        theme,
        scale,
        width: size.w,
        height: size.h,
        dpr: frame.dpr,
        file,
        boxes,
      });
      console.info('shot', screen.id, `${size.w}x${size.h}`, `boxes=${boxes.length}`);
    } finally {
      await ctx.close();
    }
  }

  /* 启动动画关键帧：capture 模式 + renderAt，时间轴确定性渲染 */
  const splashFrames = [
    { id: 'splash-1', ms: 520, name: '粒子入场', note: '屏幕边缘粒子向中心聚拢' },
    { id: 'splash-2', ms: 1280, name: '太极旋转', note: '双色实心太极进入旋转' },
    { id: 'splash-3', ms: 1960, name: '重组成形', note: '太极散点开始向 Logo 归位' },
    { id: 'splash-4', ms: 3050, name: '品牌落定', note: 'Logo、行书品牌名与标语到位，停留 320ms' },
  ];
  const splashCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'zh-CN',
  });
  await splashCtx.addInitScript(seedScript('eye', 'medium', false));
  const splashPage = await splashCtx.newPage();
  await splashPage.goto(`${BASE}/?splashCapture=1#/`, { waitUntil: 'networkidle' });
  await splashPage.evaluate(() => document.fonts?.ready);
  for (const f of splashFrames) {
    await splashPage.evaluate((ms) => window.__ssdxBootSplash.renderAt(ms), f.ms);
    await splashPage.waitForTimeout(160);
    await splashPage.screenshot({ path: path.join(OUT, `${f.id}.png`), animations: 'disabled' });
    console.info('splash', f.id, f.ms + 'ms');
  }
  await splashCtx.close();

  const payload = {
    generatedAt: new Date().toISOString(),
    source: { app: '顺手大匣', version: '1.0.5 开发快照', build: 'dist（生产构建）' },
    frames: FRAMES,
    splash: splashFrames.map((f) => ({
      id: f.id,
      ms: f.ms,
      name: f.name,
      note: f.note,
      file: `assets/screens/${f.id}.png`,
    })),
    screens,
  };
  const json = JSON.stringify(payload, null, 0);
  await writeFile(DATA, json, 'utf8');

  /* 交付站是单文件，页面把同一份数据内嵌在 <script id="screens-data">；一并回写，避免漏同步 */
  const html = await readFile(HTML, 'utf8');
  const next = html.replace(
    /(<script id="screens-data" type="application\/json">)[\s\S]*?(<\/script>)/,
    `$1${json}$2`,
  );
  if (next === html) throw new Error('交付站 HTML 里没找到 screens-data 标签，未写入内嵌数据');
  await writeFile(HTML, next, 'utf8');
  console.info('data', DATA, `${screens.length} screens`);
  console.info('html', HTML, `${next.length} bytes`);
} finally {
  await browser.close();
  await stopServer();
}
