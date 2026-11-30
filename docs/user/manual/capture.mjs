/**
 * 1.0.3 用户手册截图：550×891 手机视图 + 1280×900 桌面视图。
 * 数据只存在浏览器上下文，不污染本机真实数据。
 * 用法：node docs/user/manual/capture.mjs [baseUrl]
 */
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.argv[2] || 'http://localhost:4173';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'images');
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

if (!existsSync(CHROME)) throw new Error(`找不到 Chrome：${CHROME}`);

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });

const now = Date.now();
const seed = `
(() => {
  const put = (k, v) => localStorage.setItem('ssdx.' + k, JSON.stringify(v));
  put('ui.consent', '1');
  put('ui.theme', 'normal');
  put('shelf.options', '15');
  put('shelf.items', [
    { id: 'm1', name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天', createdAt: ${now} },
    { id: 'm2', name: '酸奶', mode: 'prod', prod: '2026-11-18', shelf: '14天', createdAt: ${now + 1} },
    { id: 'm3', name: '面包', mode: 'prod', prod: '2026-11-28', shelf: '7天', createdAt: ${now + 2} },
    { id: 'm4', name: '鸡蛋', mode: 'prod', prod: '2026-11-01', shelf: '21天', createdAt: ${now + 3} },
    { id: 'm5', name: '酱油', mode: 'exp', prod: '2026-10-01', exp: '2027-10-01', createdAt: ${now + 4} }
  ]);
  put('notes.items', [
    { id: 'n1', title: '周末采购', body: '牛奶 2 盒、鸡蛋 1 盘、酱油 1 瓶', updatedAt: ${now} }
  ]);
})();
`;

async function open(width, height, scale) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  await ctx.addInitScript(seed);
  await ctx.route('**/open.er-api.com/**', (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  return { ctx, page };
}

async function shot(page, name) {
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, name + '.png'), type: 'png', fullPage: false });
  console.log('shot', name);
}

async function go(page, hash) {
  await page.goto(BASE + '/#' + hash, { waitUntil: 'networkidle' });
  await page.waitForTimeout(220);
}

/* ---------- 手机 ---------- */
const m = await open(550, 891, 2);
await shot(m.page, '01-手机-首页');
await go(m.page, '/shelf');
await shot(m.page, '02-手机-商品日期');

await go(m.page, '/convert?cat=weight');
await m.page.getByRole('button', { name: /^斤$/ }).click();
await shot(m.page, '03-手机-换算重量');

await m.page.getByRole('tab', { name: '体积容量' }).click();
await m.page.getByRole('button', { name: /杯/ }).first().click();
await shot(m.page, '04-手机-换算体积容量');

await m.page.getByRole('tab', { name: '数字' }).click();
await m.page.locator('.amount input').fill('1234567890');
await shot(m.page, '05-手机-数字10位');

await m.page.getByRole('tab', { name: '日期与时间' }).click();
await m.page.locator('.amount input').fill('1');
await shot(m.page, '06-手机-日期与时间');
await m.page.getByRole('tab', { name: '日期计算' }).click();
await shot(m.page, '07-手机-日期计算');

await m.page.getByRole('tab', { name: '速度' }).click();
await m.page.locator('.amount input').fill('120');
await shot(m.page, '08-手机-速度');

await m.page.getByRole('tab', { name: '电量' }).click();
await m.page.locator('.amount input').fill('1');
await shot(m.page, '09-手机-电量');

await m.page.getByRole('tab', { name: '单价' }).click();
await m.page.locator('.amount input').fill('6');
await shot(m.page, '09b-手机-单价');

await m.page.getByRole('tab', { name: '货币' }).click();
await m.page.locator('.amount input').fill('100');
await m.page.waitForTimeout(600);
await shot(m.page, '10-手机-货币');

await go(m.page, '/notes');
await shot(m.page, '11-手机-记事本');

await go(m.page, '/settings');
await shot(m.page, '12-手机-设置');

await m.page.getByRole('button', { name: '色盲关怀' }).first().click();
await m.page.waitForTimeout(300);
await shot(m.page, '13-手机-设置-色盲');

await go(m.page, '/settings/appearance');
await shot(m.page, '14-手机-外观-色盲');

await go(m.page, '/about');
await shot(m.page, '15-手机-关于');
await m.ctx.close();

/* ---------- 桌面 ---------- */
const d = await open(1280, 900, 1.5);
await shot(d.page, '16-桌面-首页');
await go(d.page, '/convert?cat=length');
await shot(d.page, '17-桌面-长度');
await go(d.page, '/convert?cat=number');
await d.page.locator('.amount input').fill('1234567890');
await shot(d.page, '18-桌面-数字');
await go(d.page, '/about');
await shot(d.page, '19-桌面-关于');
await d.ctx.close();

await browser.close();
console.log('done', OUT);
