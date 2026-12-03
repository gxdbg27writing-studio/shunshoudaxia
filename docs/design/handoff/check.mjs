/**
 * 设计交付站 · 冒烟走查
 *
 * 不重新出图，只打开已生成的 设计交付站.html，验证一级菜单、悬浮
 * 二级/三级弹层、搜索、三端页数与标注盒子是否仍可用。改了交付站 HTML 或重采后跑一遍。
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

ok((await count('.nav-root')) === 4, '一级菜单 4 项');
await page.locator('[data-nav-group="start"]').hover();
await page.waitForTimeout(250);
ok(await page.locator('#navFlyout').isVisible(), '悬浮一级菜单出现弹层');
ok((await count('#navFlyout .nf-col')) === 2, '开始组 2 个二级栏目');
ok((await count('#navFlyout .nf-leaf')) === 2, '开始组首页自身补为三级');
ok((await count('#navFlyout .nf-leaf[data-page="smart-voice"]')) === 1, '语音模式在三级菜单里');
await page.locator('#navFlyout .nf-leaf[data-page="smart-voice"]').click();
await page.waitForTimeout(300);
ok((await page.locator('.shotwrap img').getAttribute('src')).endsWith('m-smart-voice.png'), '切到语音模式快照');
ok((await page.locator('#inspector').innerText()).includes('语音输入'), '右栏说明语音输入');
ok(await page.locator('#navFlyout').isHidden(), '选页后弹层关闭');

await page.locator('[data-nav-group="tools"]').hover();
await page.waitForTimeout(250);
ok((await count('#navFlyout .nf-col')) === 4, '工具组 4 个二级栏目');
ok((await count('#navFlyout .nf-leaf')) === 13, '工具组 13 个三级项');
ok((await count('#navFlyout .nf-leaf[data-page="convert-area"]')) === 1, '换算面积在三级菜单里');
await page.locator('#navFlyout .nf-leaf[data-page="convert-area"]').click();
await page.waitForTimeout(300);
ok((await page.locator('.shotwrap img').getAttribute('src')).endsWith('m-convert-area.png'), '切到面积子页');
ok((await page.locator('#inspector').innerText()).includes('面积'), '右栏切到面积');

await page.locator('[data-nav-group="help"]').hover();
await page.waitForTimeout(250);
ok((await count('#navFlyout .nf-col')) === 7, '帮助组 7 个二级栏目');
ok((await count('#navFlyout .nf-leaf')) === 7, '帮助组 7 个无子页栏目各补自身');
const colTops = await page
  .locator('#navFlyout .nf-col')
  .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
ok(colTops.filter((top) => top === colTops[0]).length === 4, '帮助组第一行 4 栏');
ok(new Set(colTops).size === 2, '帮助组第 5 栏换到第二行');
await page.mouse.move(700, 650);
await page.waitForTimeout(320);
ok(await page.locator('#navFlyout').isHidden(), '移出后弹层延迟关闭');

await page.locator('[data-nav-group="settings"]').click();
await page.waitForTimeout(200);
ok(await page.locator('#navFlyout').isVisible(), '点击一级菜单可打开（触屏）');
await page.keyboard.press('Escape');
ok(await page.locator('#navFlyout').isHidden(), 'Escape 关闭弹层');

await page.locator('#pageFilter').fill('隐私');
await page.waitForTimeout(300);
ok((await count('#navFlyout .nf-search-list .page-item')) === 1, '搜索「隐私」只剩 1 项');
ok((await page.locator('#pageCount').innerText()) === '1 / 28 页', '搜索计数');
await page.locator('#pageFilter').fill('');
await page.waitForTimeout(200);

await page.locator('#platTabs button[data-plat="desktop"]').click();
ok((await page.locator('#pageCount').innerText()) === '23 页', '桌面 23 页');
await page.locator('#platTabs button[data-plat="web"]').click();
ok((await page.locator('#pageCount').innerText()) === '17 页', '网页 17 页');
await page.locator('#platTabs button[data-plat="mobile"]').click();

ok((await count('[data-nav-group="settings"] .nr-count')) === 1, '一级菜单带页数');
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

