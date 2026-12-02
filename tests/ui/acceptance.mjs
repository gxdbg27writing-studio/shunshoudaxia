/**
 * 1.0.4 自动化 UI 回归：多尺寸、单位符号、裸 key、四套主题、输入宽度、图标内边距。
 * 依赖：playwright-core + 本机 Chrome；默认自动启动 vite preview。
 * 用法：npm run test:ui
 * 可选环境变量：SSXD_UI_BASE（复用已有服务），SSXD_UI_SHOT_DIR（失败截图目录）。
 */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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

const SHOT_DIR = process.env.SSXD_UI_SHOT_DIR || path.join(ROOT, 'tests', 'ui', '.artifacts');
const PORT = Number(process.env.SSXD_UI_PORT || 4174);
const OWN_SERVER = !process.env.SSXD_UI_BASE;
const BASE = process.env.SSXD_UI_BASE || `http://localhost:${PORT}`;

let server = null;
let browser = null;
const failures = [];

function ok(cond, msg) {
  if (!cond) {
    const err = new Error(msg);
    err.isAssertion = true;
    throw err;
  }
  console.info('PASS', msg);
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function startServer() {
  if (!OWN_SERVER) return;
  if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) {
    throw new Error('dist/index.html 不存在，先 npm run build');
  }
  server = spawn(
    process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['run', 'preview', '--', '--port', String(PORT), '--strictPort', '--bypass-lock'],
    { cwd: ROOT, stdio: 'ignore', shell: process.platform === 'win32' },
  );
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(BASE + '/');
      if (res.ok) return;
    } catch {
      /* 等 server 起 */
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

const seed = `
(() => {
  const put = (k, v) => localStorage.setItem('ssdx.' + k, JSON.stringify(v));
  put('ui.consent', '1');
  put('ui.locale', 'zh-CN');
  if (!localStorage.getItem('ssdx.ui.theme')) put('ui.theme', 'normal');
  put('ui.scale', '中');
  put('shelf.options', '15');
  put('shelf.items', [
    { id: 'ui-m1', name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天', createdAt: 1 },
    { id: 'ui-m2', name: '鸡蛋', mode: 'prod', prod: '2026-11-01', shelf: '21天', createdAt: 2 },
    { id: 'ui-m3', name: '酱油', mode: 'exp', prod: '2026-10-01', exp: '2027-10-01', createdAt: 3 }
  ]);
  put('notes.items', [
    { id: 'ui-n1', title: '周末采购', body: '牛奶 2 盒、鸡蛋 1 盘、酱油 1 瓶', updatedAt: 1 }
  ]);
})();
`;

async function dismissBoot(page) {
  const splash = page.locator('#boot-splash');
  if (!(await splash.count())) return;
  await page.evaluate(() => window.__ssdxBootSplash?.skip?.());
  await splash.waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
}

async function open(width, height, scale = 1, options = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    userAgent: options.userAgent,
    screen: options.screen,
    isMobile: options.isMobile,
    hasTouch: options.hasTouch,
    serviceWorkers: options.serviceWorkers,
    reducedMotion: options.reducedMotion,
  });
  await ctx.addInitScript(seed);
  await ctx.route('**/open.er-api.com/**', (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  await dismissBoot(page);
  return { ctx, page, errors };
}

async function go(page, hash) {
  await page.goto(BASE + '/#' + hash, { waitUntil: 'networkidle' });
  await page.waitForTimeout(200);
  await dismissBoot(page);
}

async function bodyText(page) {
  return page.locator('body').innerText();
}

async function noHorizontalOverflow(page, label) {
  const o = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
    body: document.body.scrollWidth,
  }));
  ok(o.doc <= o.client + 1 && o.body <= o.client + 1, `${label} 无横向溢出（${o.doc}/${o.client}）`);
}

async function noRawKeys(page, label) {
  const text = await bodyText(page);
  ok(
    !/\b(convert|shelf|notes|farm|settings|app|common|about|guide|data|network|records)\.[a-zA-Z]/.test(text),
    `${label} 无裸 i18n key`,
  );
}

async function auditIconButtons(page, label) {
  const icons = await page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .map((b) => {
        const svg = b.querySelector('svg, img');
        if (!svg) return null;
        const br = b.getBoundingClientRect();
        const sr = svg.getBoundingClientRect();
        return {
          cls: String(b.className),
          text: (b.textContent || '').trim().slice(0, 24),
          dx: (br.width - sr.width) / 2,
          dy: (br.height - sr.height) / 2,
        };
      })
      .filter(Boolean),
  );
  const badIcons = icons.filter((c) => c.dx < 5 || c.dy < 5);
  ok(
    badIcons.length === 0,
    `${label} 图标按钮都有内边距（检查 ${icons.length} 个${badIcons.length ? '，异常：' + JSON.stringify(badIcons) : ''}）`,
  );
}

async function shotOnFailure(page, name) {
  await mkdir(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, name + '.png'), fullPage: false });
  return path.join(SHOT_DIR, name + '.png');
}

async function main() {
  await startServer();
  await rm(SHOT_DIR, { recursive: true, force: true });
  browser = await chromium.launch({ executablePath: CHROME, headless: true });

  /* ---------- 1.0.5 P0：首屏品牌占位 ---------- */
  const bootCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  await bootCtx.addInitScript(() => {
    localStorage.setItem('ssdx.ui.consent', '1');
    localStorage.setItem('ssdx.ui.theme', JSON.stringify('dark'));
  });
  const bootPage = await bootCtx.newPage();
  await bootPage.goto(BASE + '/', { waitUntil: 'commit' });
  const splash = bootPage.locator('#boot-splash');
  await splash.waitFor({ state: 'visible', timeout: 3000 });
  const boot = await bootPage.evaluate(() => {
    const el = document.querySelector('#boot-splash');
    const img = el?.querySelector('img');
    return {
      theme: document.documentElement.dataset.theme,
      bg: el ? getComputedStyle(el).backgroundColor : '',
      logoLoaded: Boolean(img && img.naturalWidth > 0),
      text: (el?.textContent || '').replace(/\s+/g, ''),
      line: (el?.querySelector('.boot-splash__line')?.textContent || '').trim(),
      hasSkip: Boolean(el?.querySelector('.boot-splash__skip')),
      role: el?.getAttribute('role'),
      live: el?.getAttribute('aria-live'),
      label: el?.getAttribute('aria-label'),
    };
  });
  ok(boot.theme === 'dark', '首屏按已保存深色主题上屏');
  ok(boot.bg === 'rgb(20, 18, 16)', `首屏深色底正确（${boot.bg}）`);
  ok(boot.logoLoaded, '首屏使用真实应用图标');
  ok(boot.text.includes('顺手大匣') && boot.text.includes('科技改变生活'), '首屏有品牌名与标语');
  ok(boot.line === '科技改变生活，提高工作效率', '首屏文案使用确认版');
  ok(boot.hasSkip, '启动动画提供跳过入口');
  ok(boot.role === 'status' && boot.live === 'polite', '首屏占位可被读屏识别');
  ok(boot.label === '正在打开顺手大匣', '首屏占位有明确中文标签');
  await splash.waitFor({ state: 'detached', timeout: 6000 });
  ok(true, 'Vue 挂载后首屏占位自动移除');
  const bootState = await bootPage.evaluate(() => window.__ssdxBootSplash?.state?.() ?? null);
  ok(bootState?.animationDone, '启动动画时间轴走完才退场');
  ok(bootState?.finalPainted, '末帧品牌名与文案已实际绘制');
  ok(
    bootState.finalPaintedAt - bootState.startedAt >= bootState.totalMs - 40,
    `动画播满 ${bootState.totalMs}ms 才进入停留（实际 ${bootState.finalPaintedAt - bootState.startedAt}ms）`,
  );
  ok(
    bootState.dismissedAt - bootState.finalPaintedAt >= 250,
    `末帧停留 ${bootState.dismissedAt - bootState.finalPaintedAt}ms`,
  );
  ok(bootState.perf.frames >= 40, `启动动画实际出帧 ${bootState.perf.frames} 帧`);
  ok(bootState.perf.particles > 0, '启动动画有粒子参与');
  ok(
    bootState.perf.quality === 'full' || bootState.perf.quality === 'lite',
    `启动动画质量档位有效（${bootState.perf.quality}）`,
  );
  ok(bootState.perf.drawMs <= 8, `单帧 JS 绘制耗时 ${bootState.perf.drawMs}ms，未阻塞主线程`);
  ok(bootState.perf.p95Ms <= 40, `帧间隔 P95 ${bootState.perf.p95Ms}ms`);
  await bootCtx.close();

  /* ---------- 1.0.5 P1：逐帧渲染（导出与回归共用同一套时间轴） ---------- */
  const captureCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await captureCtx.addInitScript(() => {
    localStorage.setItem('ssdx.ui.consent', '1');
    localStorage.setItem('ssdx.ui.theme', JSON.stringify('eye'));
  });
  const capturePage = await captureCtx.newPage();
  await capturePage.goto(BASE + '/?splashCapture=1', { waitUntil: 'load' });
  await capturePage.waitForFunction(() => typeof window.__ssdxBootSplash?.renderAt === 'function', null, {
    timeout: 5000,
  });
  await capturePage.waitForTimeout(300);
  const capture = await capturePage.evaluate(async () => {
    const probe = async (t) => {
      await window.__ssdxBootSplash.renderAt(t);
      const canvas = document.querySelector('.boot-splash__particles');
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let lit = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) lit += 1;
      const brand = document.querySelector('.boot-splash__brand');
      const line = document.querySelector('.boot-splash__line');
      const logo = document.querySelector('.boot-splash__logo');
      return {
        lit,
        brand: Number.parseFloat(getComputedStyle(brand).opacity) || 0,
        line: Number.parseFloat(getComputedStyle(line).opacity) || 0,
        logo: Number.parseFloat(getComputedStyle(logo).opacity) || 0,
      };
    };
    return {
      start: await probe(0),
      taiji: await probe(1200),
      logo: await probe(2300),
      final: await probe(3050),
    };
  });
  ok(capture.start.lit === 0, '第 0ms 尚未落笔，画布为空');
  ok(capture.taiji.lit > 300, `1200ms 太极段有实际像素（${capture.taiji.lit}）`);
  ok(capture.taiji.brand < 0.05, '1200ms 品牌名尚未出现，分镜顺序正确');
  ok(capture.logo.lit > 150, `2300ms Logo 段有实际像素（${capture.logo.lit}）`);
  ok(capture.final.brand >= 0.95 && capture.final.line >= 0.65, '3050ms 品牌名与文案完整');
  await capturePage.waitForTimeout(1200);
  ok(
    await capturePage.evaluate(() => Boolean(document.querySelector('#boot-splash'))),
    '逐帧模式不会自动退场，素材可以稳定抓帧',
  );
  await capturePage.evaluate(() => window.__ssdxBootSplash.renderAt(1200));
  await mkdir(SHOT_DIR, { recursive: true });
  await capturePage.screenshot({ path: path.join(SHOT_DIR, 'splash-taiji.png') });
  await capturePage.evaluate(() => window.__ssdxBootSplash.renderAt(3050));
  await capturePage.screenshot({ path: path.join(SHOT_DIR, 'splash-final.png') });
  ok(true, '启动动画截帧产物已留存');
  await captureCtx.close();

  const skipCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const skipPage = await skipCtx.newPage();
  await skipPage.goto(BASE + '/', { waitUntil: 'commit' });
  const skipSplash = skipPage.locator('#boot-splash');
  await skipSplash.waitFor({ state: 'visible', timeout: 3000 });
  await skipPage.locator('.boot-splash__skip').click();
  await skipSplash.waitFor({ state: 'detached', timeout: 3000 });
  ok(true, '启动动画可跳过');
  await skipCtx.close();

  /* ---------- 1.0.5 P0：慢路由 300ms 后骨架，完成后消失 ---------- */
  const routeProbe = await open(390, 844, 1, { serviceWorkers: 'block' });
  await routeProbe.page.route(/\/assets\/network-[^/]+\.js$/, async (route) => {
    await delay(850);
    await route.continue();
  });
  await routeProbe.page.evaluate(() => {
    window.location.hash = '#/settings/network';
  });
  await routeProbe.page.waitForTimeout(400);
  const skeleton = routeProbe.page.locator('.route-skeleton');
  ok(await skeleton.isVisible(), '路由超过 300ms 显示骨架');
  ok((await skeleton.getAttribute('role')) === 'status', '骨架带 role=status');
  ok((await skeleton.getAttribute('aria-live')) === 'polite', '骨架带 aria-live=polite');
  ok((await routeProbe.page.locator('.route-skeleton__card').count()) === 3, '骨架为三组卡片');
  await routeProbe.page.waitForTimeout(900);
  ok(!(await skeleton.isVisible().catch(() => false)), '路由完成后骨架消失');
  await routeProbe.ctx.close();

  /* ---------- 1.0.5 P0：联网更新加载态与失败重试 ---------- */
  const networkProbe = await open(390, 844, 1, { serviceWorkers: 'block' });
  await go(networkProbe.page, '/settings/network');
  await networkProbe.page.unroute('**/open.er-api.com/**');
  await networkProbe.page.route('**/open.er-api.com/**', async (route) => {
    await delay(800);
    await route.fulfill({ status: 200, contentType: 'text/plain', body: 'not-json' });
  });
  const updateButton = networkProbe.page.locator('.actions .ui-button');
  await updateButton.click();
  const networkLoading = networkProbe.page.locator('.loading-state');
  await networkLoading.waitFor({ state: 'visible', timeout: 2000 });
  ok(await updateButton.isDisabled(), '联网更新中按钮禁用');
  ok((await networkLoading.getAttribute('role')) === 'status', '联网加载态 role=status');
  ok((await networkLoading.getAttribute('aria-live')) === 'polite', '联网加载态 aria-live=polite');
  ok((await updateButton.getAttribute('aria-busy')) === 'true', '联网更新中按钮 aria-busy=true');
  await networkProbe.page.waitForTimeout(900);
  ok(await networkProbe.page.locator('.notice.warn').isVisible(), '联网失败提示可见');
  ok(await networkProbe.page.locator('.notice.warn .ui-button').isVisible(), '联网失败可重试');
  await networkProbe.ctx.close();

  /* ---------- 1.0.5 P0：检查更新加载态与失败重试 ---------- */
  const aboutProbe = await open(390, 844, 1, { serviceWorkers: 'block' });
  await go(aboutProbe.page, '/about');
  await aboutProbe.page.route('https://api.github.com/**', async (route) => {
    await delay(800);
    await route.fulfill({ status: 200, contentType: 'text/plain', body: 'not-json' });
  });
  const checkButton = aboutProbe.page.getByRole('button', { name: '检查更新' });
  await checkButton.click();
  const aboutLoading = aboutProbe.page.locator('.loading-state');
  await aboutLoading.waitFor({ state: 'visible', timeout: 2000 });
  ok(await checkButton.isDisabled(), '检查更新中按钮禁用');
  ok((await aboutLoading.getAttribute('role')) === 'status', '检查更新加载态 role=status');
  ok((await aboutLoading.getAttribute('aria-live')) === 'polite', '检查更新加载态 aria-live=polite');
  ok((await checkButton.getAttribute('aria-busy')) === 'true', '检查更新中按钮 aria-busy=true');
  await aboutProbe.page.waitForTimeout(900);
  ok(await aboutProbe.page.locator('.bad').isVisible(), '检查更新失败提示可见');
  ok(await aboutProbe.page.locator('.bad .btn.is-retry').isVisible(), '检查更新失败可重试');
  await aboutProbe.ctx.close();

  /* ---------- 1.0.5 P0：减少动态时加载环保持静态 ---------- */
  const reducedProbe = await open(390, 844, 1, { serviceWorkers: 'block', reducedMotion: 'reduce' });
  await go(reducedProbe.page, '/settings/network');
  await reducedProbe.page.unroute('**/open.er-api.com/**');
  await reducedProbe.page.route('**/open.er-api.com/**', async (route) => {
    await delay(700);
    await route.fulfill({ status: 200, contentType: 'text/plain', body: 'not-json' });
  });
  await reducedProbe.page.locator('.actions .ui-button').click();
  const reducedLoading = reducedProbe.page.locator('.loading-state');
  await reducedLoading.waitFor({ state: 'visible', timeout: 2000 });
  const ring = await reducedProbe.page.locator('.loading-ring').evaluate((el) => {
    const cs = getComputedStyle(el);
    return { animation: cs.animationName, duration: cs.animationDuration };
  });
  ok(ring.animation === 'none', `减少动态时加载环不旋转（${ring.animation}）`);
  await reducedProbe.ctx.close();

  /* ---------- 设备判定：手机 UA + 宽视口仍走手机布局 ---------- */
  const iphoneUA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
  const phoneWide = await open(980, 980, 1, { userAgent: iphoneUA, hasTouch: true });
  ok((await phoneWide.page.locator('aside.side').count()) === 0, 'iPhone 宽视口没有桌面侧栏');
  ok((await phoneWide.page.locator('nav.mtab').count()) === 1, 'iPhone 宽视口出现手机底栏');
  ok(await phoneWide.page.locator('.only-mobile').first().isVisible(), 'iPhone 宽视口手机导航可见');
  await phoneWide.ctx.close();

  const desktop = await open(1280, 800);
  ok((await desktop.page.locator('aside.side').count()) === 1, '1280 桌面有桌面侧栏');
  ok(!(await desktop.page.locator('nav.mtab').isVisible()), '1280 桌面手机底栏不可见');
  ok((await desktop.page.locator('.tabs').count()) === 1, '1280 桌面显示页面标签栏');
  await desktop.ctx.close();

  /* ---------- 平板：桌面壳，不显示标签栏，只留返回/主页胶囊 ---------- */
  const ipadUA =
    'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
  const tablet = await open(820, 1180, 1, {
    userAgent: ipadUA,
    hasTouch: true,
    isMobile: true,
    screen: { width: 820, height: 1180 },
  });
  await go(tablet.page, '/shelf');
  ok((await tablet.page.locator('aside.side').count()) === 1, '平板保留桌面侧栏');
  ok(!(await tablet.page.locator('nav.mtab').isVisible()), '平板不显示手机底栏');
  ok((await tablet.page.locator('.tabs').count()) === 0, '平板不显示页面标签栏');
  ok(await tablet.page.locator('.tablet-routebar .route-actions').isVisible(), '平板子页显示路由按钮组');
  ok((await tablet.page.locator('.tablet-routebar .route-cell').count()) === 2, '平板路由组有返回和主页两颗');
  await go(tablet.page, '/');
  ok((await tablet.page.locator('.tablet-routebar').count()) === 0, '平板首页不显示空的路由条');
  await tablet.ctx.close();

  /* ---------- 设置页：点击底栏 3 秒内出内容，不再无限等待 ---------- */
  const settingsProbe = await open(390, 844);
  const t0 = Date.now();
  await settingsProbe.page.locator('nav.mtab .mtab-item').filter({ hasText: '设置' }).click();
  await settingsProbe.page.locator('.theme-card').waitFor({ state: 'visible', timeout: 3000 });
  ok(Date.now() - t0 < 3000, `390 点击设置 3 秒内进入设置页（${Date.now() - t0}ms）`);
  ok(settingsProbe.page.url().includes('#/settings'), '点击设置后 URL 进入 #/settings');
  await settingsProbe.ctx.close();

  /* ---------- 390：全页基础检查、单位、数字、日期、主题、品牌 ---------- */
  const m = await open(390, 844);
  const { page, errors } = m;

  for (const [hash, label] of [
    ['/', '首页'],
    ['/shelf', '商品日期'],
    ['/convert?cat=weight', '单位换算'],
    ['/notes', '记事本'],
    ['/farm', '农事提醒'],
    ['/settings', '设置'],
    ['/settings/appearance', '外观'],
    ['/about', '关于'],
    ['/records', '操作记录'],
  ]) {
    await go(page, hash);
    await noHorizontalOverflow(page, `390 ${label}`);
    await noRawKeys(page, `390 ${label}`);
  }

  await go(page, '/convert?cat=weight');
  ok((await page.getByRole('tab').count()) === 10, '10 个换算分类都存在');
  const weightText = await bodyText(page);
  for (const word of ['公斤 (kg)', '吨 (t)', '担', '斤', '两', '钱', '克 (g)', '毫克 (mg)']) {
    ok(weightText.includes(word), `重量含「${word}」`);
  }
  ok((await page.locator('.result .rline').count()) === 8, '重量结果表 8 行');

  await page.getByRole('tab', { name: '长度' }).click();
  await page.waitForTimeout(200);
  for (const word of ['公里 (km)', '米 (m)', '尺', '寸', '毫米 (mm)']) {
    ok((await bodyText(page)).includes(word), `长度含「${word}」`);
  }
  ok(!/convert\.unit/.test(await bodyText(page)), '长度页无 convert.unit 裸 key');

  await page.getByRole('tab', { name: '体积容量' }).click();
  await page.waitForTimeout(200);
  const volumeText = await bodyText(page);
  for (const word of [
    '吨水 (t)',
    '斗',
    '升 (L)',
    '碗 (约250mL)',
    '杯 (约240mL)',
    '汤匙 (约15mL)',
    '茶匙 (约5mL)',
  ]) {
    ok(volumeText.includes(word), `体积容量含「${word}」`);
  }
  ok(!/碗 \(约250mL\) \(碗\)/.test(volumeText), '厨房单位不重复显示中文名');

  await page.getByRole('tab', { name: '数字' }).click();
  await page.locator('.amount input').fill('1234567890');
  await page.waitForTimeout(250);
  const numberText = await bodyText(page);
  for (const word of ['这是 10 位数', '十亿位', '十二亿三千四百五十六万七千八百九十']) {
    ok(numberText.includes(word), `数字读法含「${word}」`);
  }
  ok(numberText.includes('1,234,567,890'), '10 位数结果不缩成科学计数法');
  ok(numberText.includes('单项换算仅供日常生活参考'), '换算页有免责声明');

  await page.getByRole('tab', { name: '重量' }).click();
  await page.locator('.amount input').fill('1200000000000');
  await page.waitForTimeout(200);
  ok((await page.locator('.range-box.blocked').count()) === 1, '超硬上限被拒绝');
  ok((await bodyText(page)).includes('超出可计算范围'), '拒绝文案可见');

  await page.locator('.amount input').fill('2000000000');
  await page.waitForTimeout(200);
  ok((await page.locator('.range-box').count()) === 1, '超软上限出现继续/返回');
  await page.getByRole('button', { name: '返回修改' }).click();
  await page.waitForTimeout(150);
  ok((await page.locator('.empty').count()) >= 1, '返回修改后暂停结果');

  await page.getByRole('tab', { name: '日期与时间' }).click();
  await page.waitForTimeout(200);
  ok((await page.getByRole('tab', { name: '时长换算' }).count()) === 1, '日期与时间含时长换算');
  ok((await page.getByRole('tab', { name: '日期计算' }).count()) === 1, '日期与时间含日期计算');
  await page.getByRole('tab', { name: '日期计算' }).click();
  await page.waitForTimeout(200);
  ok((await bodyText(page)).includes('相差多少'), '日期计算显示相差多少');
  ok((await bodyText(page)).includes('日期加减'), '日期计算显示日期加减');

  await page.goto(BASE + '/#/date', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  ok(page.url().includes('/convert') && page.url().includes('cat=datetime'), '/date 重定向到日期与时间');

  for (const [tab, word] of [
    ['速度', '公里/小时 (km/h)'],
    ['电量', '度 (kWh)'],
    ['单价', '元/公斤'],
    ['货币', '人民币 (CNY)'],
  ]) {
    await page.getByRole('tab', { name: tab }).click();
    await page.waitForTimeout(250);
    ok((await bodyText(page)).includes(word), `${tab}含「${word}」`);
  }

  await go(page, '/about');
  ok((await bodyText(page)).includes('1.0.4'), '关于页版本号 1.0.4');
  const brand = await page.locator('.brand-lockup').evaluate((el) => {
    const cs = getComputedStyle(el);
    const logo = el.querySelector('svg, img');
    const name = el.querySelector('.lockup-name');
    const a = logo.getBoundingClientRect();
    const b = name.getBoundingClientRect();
    return {
      display: cs.display,
      direction: cs.flexDirection,
      sameLine: Math.abs(a.top + a.height / 2 - (b.top + b.height / 2)) < 3,
      gap: b.left - a.right,
    };
  });
  ok(brand.display === 'flex' && brand.direction === 'row', '关于页品牌为横向 flex');
  ok(brand.sameLine && brand.gap >= 6, 'logo 与名称同一行、有间距');

  const head = await page.locator('.page-head').evaluate((el) => {
    const h = el.querySelector('h2');
    const r = h.getBoundingClientRect();
    return {
      visibleParagraphs: [...el.querySelectorAll('p')].length,
      h2W: r.width,
      h2H: r.height,
      text: el.innerText.trim(),
    };
  });
  ok(head.visibleParagraphs === 0, '页面头部不再显示副标题');
  ok(head.h2W <= 2 && head.h2H <= 2, '页面标题只保留 sr-only 隐藏 h2');

  await go(page, '/shelf');
  const summary = (await page.locator('.summary').innerText()).replace(/\s+/g, '');
  ok(summary.includes('共3件'), '汇总条先给总数，不再只摆裸数字');
  ok(summary.includes('临期1'), '有阈值时汇总条统计临期');
  ok(!summary.includes('—'), '汇总条不再用破折号占位');

  await page.locator('.threshold input').fill('');
  await page.waitForTimeout(80);
  const noThreshold = (await page.locator('.summary').innerText()).replace(/\s+/g, '');
  ok(!noThreshold.includes('临期'), '未设阈值时隐藏临期 chip');
  ok(await page.locator('.summary-note').isVisible(), '未设阈值时给出说明');
  await page.locator('.threshold input').fill('15');

  const firstRow = page.locator('.tr').first();
  await firstRow.hover();
  await firstRow.locator('.del').click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ state: 'visible' });
  ok(
    await dialog.getByRole('button', { name: '取消' }).evaluate((el) => el === document.activeElement),
    '删除确认默认焦点在取消',
  );
  await dialog.getByRole('button', { name: '取消' }).click();
  ok((await page.locator('.tr').count()) === 3, '取消删除后商品还在');

  await go(page, '/settings');

  async function snapshotTheme() {
    return page.evaluate(() => ({
      attr: document.documentElement.dataset.theme,
      preference: document.documentElement.dataset.themePreference,
      accent: getComputedStyle(document.documentElement).getPropertyValue('--c-accent').trim(),
      logo: getComputedStyle(document.documentElement).getPropertyValue('--c-logo').trim(),
      stored: localStorage.getItem('ssdx.ui.theme'),
    }));
  }

  // 1.0.3 的 normal 旧值要自动迁到护眼，不能把旧用户留在已作废主题里
  let theme = await snapshotTheme();
  ok(theme.attr === 'eye', '旧 normal 自动迁移到护眼主题');
  ok(theme.accent === '#9f4c19', '护眼主题强调色为赭石');
  ok(theme.logo === '#a9551f', '护眼主题 Logo 为暖色');
  ok(theme.stored === '"eye"', '迁移后的护眼主题持久化');

  await page.getByRole('radio', { name: /^深色/ }).click();
  await page.waitForTimeout(200);
  theme = await snapshotTheme();
  ok(theme.attr === 'dark', '深色主题写入 html[data-theme]');
  ok(theme.accent === '#e0a46c', '深色主题强调色切到暖金');
  ok(theme.logo === '#fffdf6', '深色主题 Logo 切到白色');
  ok(theme.stored === '"dark"', '深色主题持久化');

  await go(page, '/convert?cat=weight');
  await noHorizontalOverflow(page, '390 深色主题换算');
  await go(page, '/settings');

  await page.getByRole('radio', { name: /^随系统/ }).click();
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForTimeout(120);
  theme = await snapshotTheme();
  ok(theme.attr === 'light', '随系统浅色解析为 light');
  ok(theme.preference === 'system', '保留随系统偏好，不写成 light');
  ok(theme.logo === '#315b7d', '随系统浅色 Logo 为冷色');

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(120);
  theme = await snapshotTheme();
  ok(theme.attr === 'dark', '系统切深色时页面跟随');
  ok(theme.logo === '#fffdf6', '随系统深色 Logo 为白色');
  ok(theme.stored === '"system"', '随系统偏好持久化');

  await page.getByRole('radio', { name: /^浅色/ }).click();
  await page.waitForTimeout(200);
  theme = await snapshotTheme();
  ok(theme.attr === 'light', '浅色主题写入 html[data-theme]');
  ok(theme.accent === '#111' || theme.accent === '#111111', '浅色主题强调色为黑');
  ok(theme.logo === '#171717', '浅色主题 Logo 为黑色');
  ok(theme.stored === '"light"', '浅色主题持久化');

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(200);
  ok((await page.locator('html').getAttribute('data-theme')) === 'light', '重载后保留浅色主题');
  await go(page, '/convert?cat=weight');
  await noHorizontalOverflow(page, '390 浅色主题换算');

  await go(page, '/settings/appearance');
  const appearanceThemeRadios = page.getByRole('radio');
  ok((await appearanceThemeRadios.count()) === 4, '外观页也有四套主题可选');

  for (const [route, label] of [
    ['/', '首页'],
    ['/shelf', '商品日期'],
    ['/convert?cat=weight', '单位换算'],
    ['/convert?cat=datetime', '日期与时间'],
    ['/notes', '记事本'],
    ['/farm', '农事提醒'],
    ['/settings', '设置'],
    ['/settings/appearance', '外观'],
    ['/settings/data', '数据'],
    ['/settings/network', '联网数据'],
    ['/records', '操作记录'],
    ['/guide', '使用说明'],
    ['/about', '关于'],
  ]) {
    await go(page, route);
    await auditIconButtons(page, `390 ${label}`);
  }

  /* ---------- 商品日期单位下拉：图标留白 + 展开/收起箭头 ---------- */
  await go(page, '/shelf');
  const unitSelect = page.locator('.shelf-life select');
  const unitIcon = page.locator('.unit-select__icon');
  const unitStyle = await unitSelect.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { appearance: cs.appearance, paddingRight: parseFloat(cs.paddingRight) };
  });
  ok(unitStyle.appearance === 'none', '单位下拉已移除系统贴边箭头');
  ok(unitStyle.paddingRight >= 32, `单位下拉右侧留白 ≥ 32px（${unitStyle.paddingRight}px）`);
  const unitOptions = await unitSelect.locator('option').allTextContents();
  ok(
    unitOptions.includes('小时') && unitOptions.includes('天') && unitOptions.includes('年'),
    `单位下拉含小时/天/年（${unitOptions.join('、')}）`,
  );
  const selectBox = await unitSelect.boundingBox();
  const iconBox = await unitIcon.boundingBox();
  const iconGap = selectBox.x + selectBox.width - (iconBox.x + iconBox.width);
  ok(iconGap >= 10, `单位图标距右边框 ≥ 10px（${iconGap.toFixed(1)}px）`);
  ok(
    (await unitIcon.locator('svg path').getAttribute('d')).includes('m6 9 6 6 6-6'),
    '单位下拉收起时是向下箭头',
  );
  await unitSelect.click();
  await page.waitForTimeout(80);
  ok((await page.locator('.unit-select').getAttribute('data-open')) === 'true', '单位下拉点击时进入展开态');
  ok(
    (await unitIcon.locator('svg path').getAttribute('d')).includes('m18 15-6-6-6 6'),
    '单位下拉展开时是向上箭头',
  );
  await page.locator('.shelf-life input').focus();
  await page.waitForTimeout(80);
  ok((await page.locator('.unit-select').getAttribute('data-open')) === 'false', '单位下拉失焦后恢复收起态');
  ok(
    (await unitIcon.locator('svg path').getAttribute('d')).includes('m6 9 6 6 6-6'),
    '单位下拉收起后恢复向下箭头',
  );

  const seededProd = page.locator('.tr').filter({ hasText: '牛奶' }).first().locator('.prod-mobile');
  ok(await seededProd.isVisible(), '手机商品记录显示生产日期');
  ok((await seededProd.innerText()).includes('2026-11-20'), '手机商品记录生产日期值与数据一致');

  await unitSelect.selectOption('hour');
  await page.waitForTimeout(80);
  const prodTime = page.locator('.date-field input[type="time"]');
  ok(await prodTime.isVisible(), '选小时单位后出现生产时间输入');
  ok(await page.locator('.date-field .time-label').isVisible(), '生产时间有可见标签');
  ok((await prodTime.inputValue()) === '00:00', '生产时间默认 00:00');
  const timePad = await prodTime.evaluate((el) => parseFloat(getComputedStyle(el).paddingRight));
  ok(timePad >= 12, `生产时间右侧留白 ≥ 12px（${timePad}px）`);
  const timeAppearance = await prodTime.evaluate((el) => getComputedStyle(el).appearance);
  ok(timeAppearance === 'none', `生产时间已关闭原生外观，避免华为 WebView 残留贴边箭头（${timeAppearance}）`);
  const timeIcon = page.locator('.date-field .time-icon');
  ok(await timeIcon.isVisible(), '生产时间有自绘图标');
  const timeIconGap = await timeIcon.evaluate((el) => parseFloat(getComputedStyle(el).right));
  ok(timeIconGap >= 12, `生产时间图标距右边框 ≥ 12px（${timeIconGap}px）`);
  await page.locator('.form input[type="text"]').first().fill('小时奶');
  await page.locator('.date-field .text').first().fill('2026-11-20');
  await page.locator('.shelf-life input').fill('12');
  await prodTime.fill('08:30');
  await page.locator('.actions .is-primary').click();
  await page.waitForTimeout(120);
  const hourRow = page.locator('.tr').filter({ hasText: '小时奶' }).first();
  const hourProd = await hourRow.locator('.prod-mobile').innerText();
  ok(hourProd.includes('2026-11-20 08:30'), `小时商品生产日期显示到时分（${hourProd}）`);
  await unitSelect.selectOption('day');
  await page.waitForTimeout(80);
  ok(!(await prodTime.isVisible()), '切回天后隐藏生产时间输入');

  await go(page, '/convert?cat=weight');

  const inputCheck = await page.locator('.amount input').evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const text = '1234567890';
    const c = document.createElement('canvas').getContext('2d');
    c.font = cs.font;
    const tw = c.measureText(text).width;
    return { width: r.width, textWidth: tw, pad: parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) };
  });
  ok(inputCheck.width >= 72, '390 数字输入框宽度 ≥ 4.5rem');
  ok(inputCheck.textWidth <= inputCheck.width - inputCheck.pad + 2, '390 十位数字不被输入框裁切');

  /* ---------- 1.0.5 P1：语音降级与农事全流程 ---------- */
  await go(page, '/notes');
  ok((await page.locator('.compose .voice-btn').count()) === 2, '记事本标题与正文都带语音按钮');
  ok((await page.locator('.search .voice-btn').count()) === 1, '记事本搜索框带语音按钮');
  await page.locator('.compose .title-row .voice-btn').click();
  const voiceDialog = page.locator('[role="dialog"]');
  await voiceDialog.waitFor({ state: 'visible', timeout: 2000 });
  ok((await voiceDialog.innerText()).length > 4, '语音失败时给出可读说明，而不是静默失败');
  ok(await voiceDialog.getByRole('button', { name: '改用键盘' }).isVisible(), '语音失败弹窗提供键盘降级');
  await voiceDialog.getByRole('button', { name: '改用键盘' }).click();
  await page.waitForTimeout(120);
  const focused = await page.evaluate(() => ({
    tag: document.activeElement?.tagName ?? '',
    parent: document.activeElement?.parentElement?.className ?? '',
  }));
  ok(focused.tag === 'INPUT' && focused.parent.includes('title-row'), '改用键盘后回到标题输入');

  await go(page, '/shelf');
  ok((await page.locator('.name-row .voice-btn').count()) === 1, '商品名输入带语音按钮');
  await noHorizontalOverflow(page, '390 商品日期带语音');

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const safe = new Date(now.getTime() + 7 * 86400000);
  const safeIso = `${safe.getFullYear()}-${String(safe.getMonth() + 1).padStart(2, '0')}-${String(
    safe.getDate(),
  ).padStart(2, '0')}`;
  await go(page, '/farm');
  await page.getByRole('button', { name: '新建计划' }).click();
  ok((await page.locator('.template-chip').count()) === 5, '农事首批提供 5 个作物模板');
  let templateText = '';
  for (const chip of await page.locator('.template-chip').all())
    templateText += (await chip.innerText()) + ' ';
  for (const crop of ['水稻', '甘蔗', '柑橘', '叶菜', '玉米']) {
    ok(templateText.includes(crop), `农事模板含${crop}`);
  }
  ok(await page.locator('.creator .voice-btn').isVisible(), '农事地块输入带语音按钮');
  await page.locator('.creator input[type="text"]').first().fill('UI测试田');
  await page.locator('.creator .date-field .text').fill(todayIso);
  await page.getByRole('button', { name: '生成计划' }).click();
  await page.waitForTimeout(300);
  ok((await page.locator('.plan-head').count()) === 1, '新建计划后出现计划卡');
  ok((await page.locator('.node').count()) === 7, '水稻模板生成 7 个节点');
  ok((await page.locator('.agenda-item').count()) >= 2, '今日卡包含过期项与当天节点');

  const sowItem = page.locator('.agenda-item').filter({ hasText: '播种' }).first();
  await sowItem.getByRole('button', { name: '完成', exact: true }).click();
  await page.waitForTimeout(200);
  ok((await page.locator('.plan-meta').first().innerText()).includes('1/7'), '今日卡完成节点后进度更新');

  const sprayNode = page.locator('.node').filter({ hasText: '打药' }).first();
  await sprayNode.locator('.icon-op').first().click();
  await page.locator('[role="dialog"] .date-field .text').fill(todayIso);
  await page.getByRole('button', { name: '保存' }).click();
  await page.waitForTimeout(250);
  const sprayToday = page.locator('.node').filter({ hasText: '打药' }).first();
  await sprayToday.getByRole('button', { name: '记录打药' }).click();
  await page.locator('[role="dialog"] input[type="number"]').fill('7');
  await page.getByRole('button', { name: '保存' }).click();
  await page.waitForTimeout(250);
  const sprayText = await page.locator('.node').filter({ hasText: '打药' }).first().innerText();
  ok(sprayText.includes('还要等 7 天'), '打药后显示安全间隔倒计时');
  ok(sprayText.includes('后可采收'), '安全间隔给出可采收日期');

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /导出农事记录 CSV/ }).click();
  const download = await downloadPromise;
  const csvPath = await download.path();
  const csv = await readFile(csvPath, 'utf8');
  ok(download.suggestedFilename().endsWith('.csv'), 'CSV 导出文件名为 .csv');
  ok(csv.includes('计划,作物,地块') && csv.includes('水稻'), 'CSV 含表头与计划数据');
  ok(csv.includes('安全间隔天数') && csv.includes(safeIso), 'CSV 含安全间隔与可采收日期');

  await page.getByRole('button', { name: /复制到下一季/ }).click();
  await page.waitForTimeout(250);
  ok((await page.locator('.plan-head').count()) === 2, '复制到下一季生成第二套计划');
  const copied = await page.evaluate(() => JSON.parse(localStorage.getItem('ssdx.farm.plans') || '[]')[0]);
  ok(
    copied.startDate.startsWith(String(now.getFullYear() + 1) + '-'),
    `复制计划播种日顺延一年（${copied.startDate}）`,
  );
  ok(
    copied.nodes.every((node) => node.done === false),
    '复制计划节点全部重置为待办',
  );

  await page.getByRole('button', { name: '发一条测试通知' }).click();
  await page.waitForTimeout(200);
  ok((await page.locator('.notice').innerText()).includes('还没开启通知'), '网页未授权时测试通知降级提示');
  await noHorizontalOverflow(page, '390 农事提醒');

  await m.ctx.close();
  ok(errors.length === 0, `390 控制台无 error（${errors.join(' | ')}）`);

  /* ---------- 320：极窄屏与临期输入 ---------- */
  const n = await open(320, 568);
  await go(n.page, '/shelf');
  await noHorizontalOverflow(n.page, '320 商品日期');
  const threshold = await n.page.locator('.threshold input').evaluate((el) => ({
    width: el.getBoundingClientRect().width,
    scroll: el.scrollWidth,
    client: el.clientWidth,
  }));
  ok(threshold.width >= 72, '320 临期输入至少 4.5rem');
  ok(threshold.scroll <= threshold.client + 1, '320 临期输入不溢出');
  await n.page.locator('.threshold input').fill('365');
  const thresholdText = await n.page.locator('.threshold input').evaluate((el) => ({
    scroll: el.scrollWidth,
    client: el.clientWidth,
  }));
  ok(thresholdText.scroll <= thresholdText.client + 1, '320 三位数临期值不裁切');
  await n.page.locator('.shelf-life select').selectOption('hour');
  await n.page.waitForTimeout(80);
  ok(await n.page.locator('.date-field input[type="time"]').isVisible(), '320 选小时后显示生产时间');
  const date320 = await n.page
    .locator('.date-field .text')
    .first()
    .evaluate((el) => ({
      width: el.clientWidth,
    }));
  ok(date320.width >= 176, `320 日期输入仍有足够宽度（${date320.width}px）`);
  await noHorizontalOverflow(n.page, '320 商品日期小时制');

  await go(n.page, '/convert?cat=number');
  await noHorizontalOverflow(n.page, '320 数字');
  await n.page.locator('.amount input').fill('1234567890');
  const amount320 = await n.page.locator('.amount input').evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const c = document.createElement('canvas').getContext('2d');
    c.font = cs.font;
    return {
      width: r.width,
      textWidth: c.measureText('1234567890').width,
      pad: parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight),
    };
  });
  ok(amount320.width >= 72, '320 金额输入至少 4.5rem');
  ok(amount320.textWidth <= amount320.width - amount320.pad + 2, '320 十位数字不被输入框裁切');
  await n.page.locator('.amount input').fill('');
  const emptyInput = await n.page.locator('.amount input').getAttribute('placeholder');
  ok(Boolean(emptyInput), '数字输入有占位提示');
  await n.page.locator('.amount input').fill('1234567890');
  await n.page.waitForTimeout(200);
  ok((await bodyText(n.page)).includes('十二亿三千四百五十六万七千八百九十'), '320 数字读法可见');

  await go(n.page, '/farm');
  await noHorizontalOverflow(n.page, '320 农事提醒');
  await n.page.getByRole('button', { name: '新建计划' }).click();
  await noHorizontalOverflow(n.page, '320 农事新建计划');
  ok(await n.page.locator('.creator .voice-btn').isVisible(), '320 农事地块语音按钮可见');
  await n.ctx.close();

  /* ---------- 1280：桌面分类不落单、结果两列 ---------- */
  const d = await open(1280, 900);
  await go(d.page, '/convert?cat=length');
  await noHorizontalOverflow(d.page, '1280 长度');
  const tabs = await d.page
    .getByRole('tab')
    .evaluateAll((els) =>
      els.map((e) => ({ text: e.textContent.trim(), top: e.getBoundingClientRect().top })),
    );
  const firstTop = tabs[0].top;
  ok(
    tabs.slice(1).every((t) => Math.abs(t.top - firstTop) <= 3),
    '1280 十个分类在同一行',
  );
  const gridCols = await d.page
    .locator('.result')
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(/\s+/).filter(Boolean).length);
  ok(gridCols >= 2, '1280 结果表两列');

  await go(d.page, '/shelf');
  ok(await d.page.locator('.col-prod').first().isVisible(), '桌面列表显示生产日期列');
  ok(!(await d.page.locator('.prod-mobile').first().isVisible()), '桌面列表不重复显示手机生产日期行');

  await go(d.page, '/farm');
  await noHorizontalOverflow(d.page, '1280 农事提醒');
  ok(await d.page.getByRole('button', { name: '新建计划' }).isVisible(), '1280 农事页有新建计划入口');

  // 标签栏：标签上沿要和顶栏分隔线留出间距，不能贴边。
  const tabTrack = await d.page.locator('.tabs .track').evaluate((el) => {
    const cs = getComputedStyle(el);
    const first = el.querySelector('.tab');
    return {
      paddingTop: parseFloat(cs.paddingTop),
      trackTop: el.getBoundingClientRect().top,
      tabTop: first ? first.getBoundingClientRect().top : 0,
    };
  });
  ok(tabTrack.paddingTop >= 6, `标签栏上间距至少 6px（实际 ${tabTrack.paddingTop}px）`);
  ok(tabTrack.tabTop >= tabTrack.trackTop + 4, '标签上沿不贴标签栏顶部');

  // 安装提示：有安装事件时，操作必须是文字链接，不是实心按钮。
  await go(d.page, '/');
  await d.page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    event.prompt = async () => {};
    event.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(event);
  });
  const installLink = d.page.locator('.hint .act');
  await installLink.waitFor({ state: 'visible', timeout: 2000 });
  const installStyle = await installLink.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      background: cs.backgroundColor,
      borderWidth: cs.borderTopWidth,
      decoration: cs.textDecorationLine,
      height: el.getBoundingClientRect().height,
    };
  });
  ok(
    installStyle.background === 'rgba(0, 0, 0, 0)' || installStyle.background === 'transparent',
    '安装操作没有实心背景',
  );
  ok(installStyle.borderWidth === '0px', '安装操作没有边框');
  ok(installStyle.decoration.includes('underline'), '安装操作是带下划线的文字链接');
  ok(installStyle.height >= 24, '安装文字链接仍有可点击高度');

  await go(d.page, '/about');
  ok((await bodyText(d.page)).includes('1.0.4'), '1280 关于页版本 1.0.4');
  await noHorizontalOverflow(d.page, '1280 关于');
  await d.ctx.close();
  ok(d.errors.length === 0, `1280 控制台无 error（${d.errors.join(' | ')}）`);

  console.info(`\n全部 UI 检查通过。失败截图目录（如有）：${SHOT_DIR}`);
}

try {
  await main();
} catch (err) {
  console.error('\nUI 回归失败：', err);
  failures.push({ name: 'suite', error: err });
} finally {
  if (browser) {
    if (failures.length) {
      // 如果还有打开的页面，尽量截一张图留证；上下文已关闭时忽略。
      for (const ctx of browser.contexts()) {
        for (const p of ctx.pages()) {
          await shotOnFailure(p, 'failure-' + Date.now()).catch(() => {});
        }
      }
    }
    await browser.close().catch(() => {});
  }
  await stopServer();
  if (failures.length) process.exitCode = 1;
}
