/**
 * 设计交付站 · 冒烟走查
 *
 * 不重新出图，只打开已生成的 设计交付站.html，验证目录分组、子页折叠、
 * 搜索、三端页数与标注盒子是否仍可用。改了交付站 HTML 或重采后跑一遍。
 *
 * 用法（仓库根目录）：
 *   node docs/design/handoff/check.mjs
 */
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const HTML = path.join(ROOT, 'docs', 'design', 'handoff', '设计交付站.html');
const TARGET = process.env.HANDOFF_URL || pathToFileURL(HTML).href;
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
if (!existsSync(HTML)) throw new Error('设计交付站.html 不存在');

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
await page.goto(TARGET);
await page.evaluate(() => {
  localStorage.removeItem('ssdx.handoff.nav');
  localStorage.removeItem('ssdx.handoff.ui');
});
await page.reload();
await page.waitForTimeout(600);

const count = (sel) => page.locator(sel).count();
const failed = [];
const ok = (v, label) => {
  console.log(v ? 'PASS' : 'FAIL', label);
  if (!v) failed.push(label);
};

ok((await page.locator('#pageCount').innerText()) === '28 页', '手机默认 28 页');
ok((await page.locator('html').getAttribute('data-ui-theme')) === 'light', '交付站默认浅色');
ok((await page.locator('.brand img').evaluate((el) => getComputedStyle(el).filter)) === 'none', '浅色下 Logo 为黑');
await page.locator('#btnUiTheme').click();
ok((await page.locator('html').getAttribute('data-ui-theme')) === 'dark', '可切深色');
ok((await page.locator('.brand img').evaluate((el) => getComputedStyle(el).filter)).includes('invert(1)'), '深色下 Logo 转白');
await page.locator('#btnUiTheme').click();
ok((await count('.nav-group')) === 4, '目录 4 组');
ok((await count('[data-group="tools"] .page-item')) > 4, '工具组默认展开');
ok((await count('[data-group="tools"] .nav-subs .page-item')) === 10, '换算 10 个子页默认展开');
ok((await count('.page-item[data-page="smart-voice"]')) === 1, '智能识别语音模式在目录里');
await page.locator('.page-item[data-page="smart-voice"]').click();
await page.waitForTimeout(300);
ok((await page.locator('.shotwrap img').getAttribute('src')).endsWith('m-smart-voice.png'), '切到语音模式快照');
ok((await page.locator('#inspector').innerText()).includes('语音输入'), '右栏说明语音输入');

await page.locator('[data-group-toggle="tools"]').click();
ok((await count('[data-group="tools"] .page-item')) === 0, '工具组可收起');
await page.locator('[data-group-toggle="tools"]').click();
ok((await count('[data-group="tools"] .page-item')) > 4, '工具组可展开');

await page.locator('[data-group-toggle="settings"]').click();
ok((await count('[data-group="settings"] .page-item')) === 5, '设置组含 3 个子页可展开');
await page.locator('[data-parent-toggle="convert-weight"]').click();
ok((await count('[data-group="tools"] .nav-subs')) === 0, '换算子项可收起');
await page.locator('[data-parent-toggle="convert-weight"]').click();
ok((await count('[data-group="tools"] .nav-subs .page-item')) === 10, '换算子项可展开');

await page.locator('.nav-subs .page-item[data-page="convert-area"]').click();
await page.waitForTimeout(300);
ok((await page.locator('.shotwrap img').getAttribute('src')).endsWith('m-convert-area.png'), '切到面积子页');
ok((await page.locator('#inspector').innerText()).includes('面积'), '右栏切到面积');

await page.locator('#pageFilter').fill('隐私');
await page.waitForTimeout(300);
ok((await count('.page-item')) === 1, '搜索「隐私」只剩 1 项');
ok((await page.locator('#pageCount').innerText()) === '1 / 28 页', '搜索计数');
await page.locator('#pageFilter').fill('');
await page.waitForTimeout(200);

await page.locator('#platTabs button[data-plat="desktop"]').click();
ok((await page.locator('#pageCount').innerText()) === '23 页', '桌面 23 页');
await page.locator('#platTabs button[data-plat="web"]').click();
ok((await page.locator('#pageCount').innerText()) === '17 页', '网页 17 页');
await page.locator('#platTabs button[data-plat="mobile"]').click();

ok((await count('[data-group="settings"] .page-item')) === 5, '折叠状态写入本机');
await page.locator('.box').first().waitFor({ timeout: 3000 });
ok((await count('.box')) > 20, '面积页标注盒子存在');

/* 空格 + 左键平移，且不选中画布文字 */
for (let i = 0; i < 5; i++) await page.locator('#zoomIn').click();
await page.waitForTimeout(300);
const before = await page.locator('#canvas').evaluate((el) => ({ left: el.scrollLeft, top: el.scrollTop }));
await page.keyboard.down('Space');
await page.waitForTimeout(100);
const panBox = await page.locator('#canvas').boundingBox();
await page.mouse.move(panBox.x + panBox.width / 2, panBox.y + panBox.height / 2);
await page.mouse.down();
await page.mouse.move(panBox.x + panBox.width / 2 - 120, panBox.y + panBox.height / 2 - 80, { steps: 8 });
await page.mouse.up();
await page.keyboard.up('Space');
const after = await page.locator('#canvas').evaluate((el) => ({ left: el.scrollLeft, top: el.scrollTop }));
ok(after.left > before.left || after.top > before.top, '按住空格可拖动画布');
ok((await page.evaluate(() => getSelection()?.toString() || '')) === '', '拖动后没有选中文字');
ok(!(await page.locator('body').getAttribute('class') || '').includes('space-held'), '松开空格退出平移态');

if (errors.length) failed.push(`控制台报错 ${errors.length} 条`);
console.log('errors', JSON.stringify(errors));
await browser.close();
if (failed.length) {
  console.error('FAILED', failed.length, failed);
  process.exit(1);
}
console.log('OK 交付站冒烟通过');
