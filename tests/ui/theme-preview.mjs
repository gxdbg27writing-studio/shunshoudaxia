/**
 * 1.0.4 主题预览截图：四套主题 × 手机/桌面，便于人工检查配色与 Logo。
 * 用法：npm run build && node tests/ui/theme-preview.mjs
 * 产物：D:\下载\顺手大匣-1.0.4\截图\主题预览
 */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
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
const OUT = process.env.SSXD_THEME_SHOT_DIR || 'D:\\下载\\顺手大匣-1.0.4\\截图\\主题预览';
const PORT = 4176;
const BASE = `http://localhost:${PORT}`;

if (!CHROME) throw new Error('找不到 Chrome，请设置 CHROME_PATH');
if (!existsSync(path.join(ROOT, 'dist', 'index.html')))
  throw new Error('dist/index.html 不存在，先 npm run build');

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
      /* 等 server 起 */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('vite preview 没有起来');
}

async function stopServer() {
  if (!server) return;
  if (process.platform === 'win32')
    spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  else server.kill('SIGTERM');
  server = null;
}

function seedScript(theme) {
  return `
    localStorage.setItem('ssdx.ui.consent', JSON.stringify('1'));
    localStorage.setItem('ssdx.ui.locale', JSON.stringify('zh-CN'));
    localStorage.setItem('ssdx.ui.theme', JSON.stringify('${theme}'));
    localStorage.setItem('ssdx.ui.scale', JSON.stringify('中'));
    localStorage.setItem('ssdx.shelf.options', JSON.stringify('15'));
    localStorage.setItem('ssdx.shelf.items', JSON.stringify([
      { id: 'pv-m1', name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天', createdAt: 1 },
      { id: 'pv-m2', name: '鸡蛋', mode: 'prod', prod: '2026-11-01', shelf: '21天', createdAt: 2 },
      { id: 'pv-m3', name: '酱油', mode: 'exp', prod: '2026-10-01', exp: '2027-10-01', createdAt: 3 }
    ]));
    localStorage.setItem('ssdx.notes.items', JSON.stringify([
      { id: 'pv-n1', title: '周末采购', body: '牛奶 2 盒、鸡蛋 1 盘、酱油 1 瓶', updatedAt: Date.now() }
    ]));
    localStorage.setItem('ssdx.app.records', JSON.stringify([
      { id: 'pv-r1', at: Date.now(), text: '牛奶 · 商品日期', route: 'shelf' }
    ]));
  `;
}

async function shotTheme(browser, theme, label, colorScheme) {
  for (const [device, width, height, route] of [
    ['390', 390, 844, '/'],
    ['390', 390, 844, '/settings'],
    ['1280', 1280, 900, '/'],
  ]) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme });
    await ctx.addInitScript(seedScript(theme));
    const page = await ctx.newPage();
    await page.goto(`${BASE}/#${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const suffix = device === '390' ? (route === '/' ? '首页' : '设置') : '桌面';
    await page.screenshot({
      path: path.join(OUT, `${label}-${device}-${suffix}.png`),
      fullPage: false,
    });
    await ctx.close();
  }
}

async function shotExtraPages(browser, theme, label, colorScheme) {
  for (const [route, name] of [
    ['/shelf', '商品日期'],
    ['/convert?cat=weight', '单位换算'],
    ['/notes', '记事本'],
    ['/records', '操作记录'],
    ['/settings/data', '数据备份'],
    ['/settings/network', '联网数据'],
    ['/about', '关于'],
  ]) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme,
    });
    await ctx.addInitScript(seedScript(theme));
    const page = await ctx.newPage();
    await page.goto(`${BASE}/#${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT, `${label}-390-${name}.png`), fullPage: false });
    await ctx.close();
  }
}

await mkdir(OUT, { recursive: true });
await startServer();
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
try {
  await shotTheme(browser, 'eye', '01-护眼', 'light');
  await shotTheme(browser, 'dark', '02-深色', 'dark');
  await shotTheme(browser, 'system', '03-随系统-浅色', 'light');
  await shotTheme(browser, 'system', '04-随系统-深色', 'dark');
  await shotTheme(browser, 'light', '05-浅色', 'light');
  await shotExtraPages(browser, 'dark', '02-深色', 'dark');
  await shotExtraPages(browser, 'light', '05-浅色', 'light');
  console.info('主题截图已输出到', OUT);
} finally {
  await browser.close();
  await stopServer();
}
