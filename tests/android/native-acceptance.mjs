#!/usr/bin/env node
/**
 * 顺手大匣 Android 真机验收（P1）。
 *
 * 前置：
 * - 已连接一台开启 USB 调试的 Android 设备；
 * - 已安装 debug 测试包（默认 io.github.shunshoudaxia.app.p1test）；
 * - 本机有 adb 与 Node 22+（Node 内置 WebSocket）。
 *
 * 原理：
 * - 通过 adb forward 暴露 Capacitor WebView 的 DevTools 端口，再用 CDP 驱动页面；
 * - 通过 adb dumpsys 检查系统通知、精确闹钟与通知动作元数据；
 * - 覆盖首次同意、农事建计划/完成/安全间隔、测试通知、定时提醒、语音插件桥、冷启动持久化。
 *
 * 用法：
 *   set ADB=E:\DevWorkspace\tools\android-sdk\platform-tools\adb.exe
 *   npm run test:android
 *
 * 可选环境变量：
 *   ANDROID_SERIAL       指定设备序列号；只有一台时自动取
 *   ANDROID_APP_ID       默认 io.github.shunshoudaxia.app.p1test
 *   ANDROID_CDP_PORT     默认 9333
 *   SSXD_ANDROID_SHOT_DIR 截图目录，默认 tests/android/.artifacts
 *   SSXD_ANDROID_SKIP_RESET=1  跳过 pm clear（保留现有数据）
 *   SSXD_ANDROID_WAIT_MS  定时提醒等待上限，默认 240000
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT_DIR = process.env.SSXD_ANDROID_SHOT_DIR || path.join(ROOT, 'tests', 'android', '.artifacts');
const CDP_PORT = Number(process.env.ANDROID_CDP_PORT || 9333);
const APP_ID = process.env.ANDROID_APP_ID || 'io.github.shunshoudaxia.app.p1test';
const ACTIVITY = 'io.github.shunshoudaxia.app.MainActivity';
const SKIP_RESET = process.env.SSXD_ANDROID_SKIP_RESET === '1';
const WAIT_MS = Number(process.env.SSXD_ANDROID_WAIT_MS || 240000);
const ADB = findAdb();

let SERIAL = process.env.ANDROID_SERIAL || '';
let cdp = null;
let passed = 0;
let skipped = 0;
const startedAt = new Date();
const results = [];

function findAdb() {
  const candidates = [
    process.env.ADB,
    process.env.ANDROID_HOME && path.join(process.env.ANDROID_HOME, 'platform-tools', 'adb.exe'),
    process.env.ANDROID_SDK_ROOT && path.join(process.env.ANDROID_SDK_ROOT, 'platform-tools', 'adb.exe'),
    'adb',
  ].filter(Boolean);
  const found = candidates.find((p) => p === 'adb' || existsSync(p));
  if (!found) throw new Error('找不到 adb，请设置 ADB 或 ANDROID_HOME');
  return found;
}

function adb(args, opts = {}) {
  try {
    return execFileSync(ADB, args, {
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: 16 * 1024 * 1024,
      ...opts,
    }).trim();
  } catch (err) {
    const detail = err.stderr?.toString?.() || err.stdout?.toString?.() || err.message;
    throw new Error(`adb ${args.join(' ')} 失败：${detail}`);
  }
}

function adbRaw(args) {
  const res = spawnSync(ADB, args, {
    encoding: 'buffer',
    windowsHide: true,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (res.status !== 0) throw new Error(`adb ${args.join(' ')} 失败：${res.stderr?.toString?.()}`);
  return res.stdout;
}

function sh(command, opts = {}) {
  return adb(['-s', SERIAL, 'shell', command], opts);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function log(message) {
  console.info(message);
}

function pass(name, detail = '') {
  passed += 1;
  results.push({ status: 'PASS', name, detail });
  log(`PASS ${name}${detail ? `（${detail}）` : ''}`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function shotName(name) {
  return path.join(SHOT_DIR, `${String(results.length + 1).padStart(2, '0')}-${name}.png`);
}

async function capture(name) {
  mkdirSync(SHOT_DIR, { recursive: true });
  const file = shotName(name);
  await cdp.capture(file);
  return file;
}

function nativeCapture(name) {
  mkdirSync(SHOT_DIR, { recursive: true });
  const file = shotName(name);
  writeFileSync(file, adbRaw(['-s', SERIAL, 'exec-out', 'screencap', '-p']));
  return file;
}

function readDeviceInfo() {
  const model = sh('getprop ro.product.model');
  const release = sh('getprop ro.build.version.release');
  const sdk = Number(sh('getprop ro.build.version.sdk'));
  const size = sh('wm size').replace('Physical size: ', '').trim();
  const pkg = sh(`dumpsys package ${APP_ID}`);
  const versionName = pkg.match(/versionName=([^\s]+)/)?.[1] || '';
  const versionCode = pkg.match(/versionCode=([0-9]+)/)?.[1] || '';
  return { model, release, sdk, size, versionName, versionCode };
}

function selectDevice() {
  const out = adb(['devices']);
  const devices = out
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.endsWith('\tdevice') || line.endsWith(' device'))
    .map((line) => line.split(/\s+/)[0]);
  if (!SERIAL) {
    if (devices.length === 0) throw new Error('没有已连接的 Android 设备');
    if (devices.length > 1) throw new Error(`连接了多台设备，请设置 ANDROID_SERIAL：${devices.join(', ')}`);
    SERIAL = devices[0];
  }
  if (!devices.includes(SERIAL)) throw new Error(`设备 ${SERIAL} 不在线`);
  log(`设备：${SERIAL}`);
}

function appPid() {
  try {
    return sh(`pidof ${APP_ID}`).split(/\s+/)[0] || '';
  } catch {
    return '';
  }
}

function forwardWebview() {
  const pid = appPid();
  if (!pid) throw new Error('应用进程未启动');
  try {
    adb(['-s', SERIAL, 'forward', '--remove', `tcp:${CDP_PORT}`]);
  } catch {
    /* 没有旧转发时忽略 */
  }
  adb(['-s', SERIAL, 'forward', `tcp:${CDP_PORT}`, `localabstract:webview_devtools_remote_${pid}`]);
}

async function getPageInfo(timeoutMs = 20000) {
  const end = Date.now() + timeoutMs;
  let last = '';
  while (Date.now() < end) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json();
      const page = pages.find((p) => p.type === 'page' && p.url?.startsWith('https://localhost'));
      if (page) return page;
      last = JSON.stringify(pages);
    } catch (err) {
      last = err.message;
    }
    await sleep(300);
  }
  throw new Error(`等待 WebView DevTools 超时（${last}）`);
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.seq = 0;
    this.pending = new Map();
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (!message.id) return;
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(JSON.stringify(message.error)));
      else pending.resolve(message.result);
    };
    ws.onclose = () => {
      for (const pending of this.pending.values()) pending.reject(new Error('WebView CDP 连接已关闭'));
      this.pending.clear();
    };
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    return new Cdp(ws);
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.seq;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      const description = result.exceptionDetails.exception?.description || result.exceptionDetails.text;
      throw new Error(`页面 JS 异常：${description}`);
    }
    return result.result?.value;
  }

  async capture(file) {
    await this.send('Page.enable');
    const result = await this.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    writeFileSync(file, Buffer.from(result.data, 'base64'));
  }

  close() {
    try {
      this.ws.close();
    } catch {
      /* ignore */
    }
  }
}

async function connect() {
  const info = await getPageInfo();
  cdp = await Cdp.connect(info.webSocketDebuggerUrl);
  return info;
}

async function reconnectAfterReload() {
  cdp?.close();
  await sleep(1200);
  await connect();
}

async function waitFor(expression, timeoutMs = 8000, intervalMs = 250) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    try {
      const value = await cdp.eval(expression);
      if (value) return value;
      last = value;
    } catch (err) {
      last = err.message;
    }
    await sleep(intervalMs);
  }
  throw new Error(`等待条件超时：${expression}（最后值：${JSON.stringify(last)}）`);
}

async function waitText(text, timeoutMs = 8000) {
  return waitFor(`document.body.innerText.includes(${JSON.stringify(text)})`, timeoutMs);
}

async function clickExact(text, selector = 'button') {
  return cdp.eval(`(() => {
    const element = Array.from(document.querySelectorAll(${JSON.stringify(selector)}))
      .find((x) => x.innerText.trim() === ${JSON.stringify(text)});
    if (!element) return false;
    element.click();
    return true;
  })()`);
}

async function clickContains(text, selector = 'button') {
  return cdp.eval(`(() => {
    const element = Array.from(document.querySelectorAll(${JSON.stringify(selector)}))
      .find((x) => x.innerText.includes(${JSON.stringify(text)}));
    if (!element) return false;
    element.click();
    return true;
  })()`);
}

function jsString(value) {
  return JSON.stringify(value);
}

async function setInputByAria(aria, value) {
  return cdp.eval(`(() => {
    const input = Array.from(document.querySelectorAll('input'))
      .find((i) => i.getAttribute('aria-label') === ${jsString(aria)});
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, ${jsString(value)});
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return input.value;
  })()`);
}

async function setInputByPlaceholder(placeholder, value) {
  return cdp.eval(`(() => {
    const input = Array.from(document.querySelectorAll('input'))
      .find((i) => i.placeholder === ${jsString(placeholder)});
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, ${jsString(value)});
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return input.value;
  })()`);
}

async function completeTodayNode(nodeText) {
  return cdp.eval(`(() => {
    const item = Array.from(document.querySelectorAll('.today-card .agenda-item'))
      .find((x) => x.innerText.includes(${jsString(nodeText)}));
    if (!item) return 'no-item';
    const button = Array.from(item.querySelectorAll('button'))
      .find((x) => x.innerText.trim() === '完成');
    if (!button) return 'no-button';
    button.click();
    return 'clicked';
  })()`);
}

async function openFarm() {
  await cdp.eval(`location.hash = '#/farm'; 'farm'`);
  await waitFor(`location.hash.startsWith('#/farm')`);
  await waitText('农事提醒');
}

function notificationDump() {
  return sh('dumpsys notification --noredact');
}

function notificationRecord(text) {
  const dump = notificationDump();
  const blocks = dump.split(/\r?\n\s*NotificationRecord\(/).slice(1);
  for (const block of blocks) {
    if (block.includes(`pkg=${APP_ID}`) && block.includes(text)) return `NotificationRecord(${block}`;
  }
  return '';
}

async function waitForNotification(text, timeoutMs = 12000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const record = notificationRecord(text);
    if (record) return record;
    await sleep(500);
  }
  throw new Error(`等待系统通知失败：${text}`);
}

function notificationActionCount(record) {
  const match = record.match(/actions=(\d+)/);
  return match ? Number(match[1]) : 0;
}

function parseAlarmTargets() {
  const dump = sh('dumpsys alarm');
  return dump;
}

async function waitForAlarm(packageId, timeText, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const dump = parseAlarmTargets();
    if (dump.includes(packageId) && dump.includes(`when=${timeText}`)) return dump;
    await sleep(300);
  }
  throw new Error(`等待精确闹钟失败：${timeText}`);
}

async function prepareTestReminder(target) {
  const today = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
  const hhmm = `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`;
  const nodeId = await cdp.eval(`(() => {
    const plans = JSON.parse(localStorage.getItem('ssdx.farm.plans') || '[]');
    const plan = plans[0];
    const node = plan?.nodes?.find((n) => n.name.includes('查苗')) || plan?.nodes?.find((n) => !n.done && !n.skipped);
    if (!node) return '';
    node.date = ${jsString(today)};
    node.done = false;
    node.skipped = false;
    delete node.reminder;
    localStorage.setItem('ssdx.farm.plans', JSON.stringify(plans));
    localStorage.setItem('ssdx.farm.settings', JSON.stringify({
      preset: 'custom',
      customTimes: ['00:00', ${jsString(hhmm)}],
      quietStart: '00:00',
      quietEnd: '00:00',
      notify: true
    }));
    return node.id;
  })()`);
  assert(nodeId, '没有可用的测试节点');
  return { nodeId, today, hhmm };
}

async function reloadPage() {
  await cdp.eval(`location.reload(); 'reloading'`);
  await reconnectAfterReload();
}

async function startApp() {
  sh(`am force-stop ${APP_ID}`);
  const start = sh(`am start -W -n ${APP_ID}/${ACTIVITY}`);
  log(start.split(/\r?\n/).slice(0, 3).join(' | '));
  await sleep(800);
  forwardWebview();
}

async function restartApp() {
  cdp?.close();
  sh(`am force-stop ${APP_ID}`);
  await sleep(500);
  await startApp();
  await connect();
}

function setupArtifacts() {
  mkdirSync(SHOT_DIR, { recursive: true });
  const reportPath = path.join(SHOT_DIR, 'native-acceptance.json');
  return reportPath;
}

async function testBootSplash() {
  const state = await waitFor(
    `(() => {
      const state = window.__ssdxBootSplash?.state?.();
      return state?.dismissed ? state : false;
    })()`,
    15000,
  );
  assert(state.animationDone, '启动动画未走完就退场');
  assert(state.finalPainted, '品牌名与文案尚未绘制就退场');
  assert(state.finalPaintedAt >= 2500, `末帧出现过早：${state.finalPaintedAt}ms`);
  assert(
    state.dismissedAt - state.finalPaintedAt >= 250,
    `末帧停留过短：${state.dismissedAt - state.finalPaintedAt}ms`,
  );
  const played = state.finalPaintedAt - state.startedAt;
  assert(played >= state.totalMs - 40, `时间轴没播满：${played}ms / ${state.totalMs}ms`);
  assert(state.perf.frames >= 12, `真机出帧过少：${state.perf.frames}`);
  assert(state.perf.particles > 0, '真机没有粒子参与');
  assert(state.perf.drawMs <= 20, `真机单帧绘制过重：${state.perf.drawMs}ms`);
  pass(
    '启动动画完整播放到品牌名与文案',
    `播放 ${played}ms，${state.perf.frames} 帧 / 单帧 ${state.perf.drawMs}ms / P95 ${state.perf.p95Ms}ms / ${state.perf.quality}`,
  );
}

async function testFirstRun() {
  await waitFor(`location.hash.includes('welcome')`, 12000);
  await waitText('开始之前');
  await waitText('我已阅读并同意');
  await capture('welcome');
  pass('首次启动进入同意页');

  const checked = await cdp.eval(`(() => {
    const checkbox = document.querySelector('input[type=checkbox]');
    if (!checkbox) return false;
    checkbox.click();
    return checkbox.checked;
  })()`);
  assert(checked, '同意复选框没有选中');
  const clicked = await clickExact('开始使用');
  assert(clicked, '没有「开始使用」按钮');
  await waitFor(`location.hash === '#/'`, 6000);
  await waitText('农事提醒');
  pass('同意后进入首页');
}

async function testFarmFlow() {
  await openFarm();
  await waitText('还没有计划', 6000);
  await capture('farm-empty');
  pass('农事页空状态');

  assert(await clickExact('新建计划'), '没有新建计划按钮');
  await waitText('选模板');
  const templateText = await cdp.eval('document.body.innerText');
  for (const crop of ['水稻', '甘蔗', '柑橘', '叶菜', '玉米']) {
    assert(templateText.includes(crop), `缺少作物模板：${crop}`);
  }
  await capture('farm-new-plan');
  pass('新建计划显示 5 套作物模板');

  const plot = await setInputByAria('地块', '真机自动化地块');
  assert(plot === '真机自动化地块', '地块没有写入');
  assert(await clickExact('生成计划'), '没有生成计划按钮');
  await waitText('计划已生成');
  await waitText('已完成 0/7');
  for (const node of ['整地', '播种 / 移栽', '查苗补苗', '追肥', '打药', '采收', '清园']) {
    assert((await cdp.eval('document.body.innerText')).includes(node), `缺少节点：${node}`);
  }
  await capture('farm-created');
  pass('新建水稻计划生成 7 个节点');

  assert((await completeTodayNode('播种 / 移栽')) === 'clicked', '没有今天播种节点');
  await waitText('已完成 1/7');
  await capture('farm-progress');
  pass('完成今日播种节点，进度变为 1/7');

  assert(await clickExact('记录打药'), '没有记录打药按钮');
  await waitText('安全间隔');
  assert((await setInputByPlaceholder('可选，例如 百菌清', '百菌清')) === '百菌清', '农药名没有写入');
  assert((await setInputByPlaceholder('例如 7', '7')) === '7', '安全间隔天数没有写入');
  assert(await clickExact('保存'), '没有保存安全间隔按钮');
  await waitText('还要等 7 天');
  await waitText('可采收日期');
  await capture('farm-safety');
  pass('记录打药安全间隔并显示可采收日期');
}

async function testTestNotification() {
  await openFarm();
  await waitText('系统通知');
  assert((await cdp.eval('document.body.innerText')).includes('通知已开启'), '权限未显示已开启');
  assert(await clickContains('发一条测试通知'), '没有测试通知按钮');
  const record = await waitForNotification('农事提醒测试', 10000);
  assert(record.includes('通知通道正常'), '测试通知正文缺失');
  assert(record.includes('farm-reminders'), '没有使用 farm-reminders 通道');
  pass('测试通知送达系统通知栏');
  return record;
}

async function testScheduledNotification() {
  const target = new Date(Math.ceil((Date.now() + 3 * 60 * 1000) / 60000) * 60000);
  const fixture = await prepareTestReminder(target);
  await reloadPage();
  await waitFor(`location.hash.startsWith('#/farm')`, 6000);
  await waitText('农事提醒');
  const targetText = `${fixture.today} ${fixture.hhmm}:00.000`;
  await waitForAlarm(APP_ID, targetText, 15000);
  pass('原生精确闹钟已排到目标时间', targetText);

  const wait = Math.max(10000, target.getTime() + 15000 - Date.now());
  assert(wait <= WAIT_MS, `定时通知等待 ${Math.round(wait / 1000)}s 超过上限 ${Math.round(WAIT_MS / 1000)}s`);
  log(`等待定时通知触发：${fixture.hhmm}（${Math.round(wait / 1000)}s）`);
  await sleep(wait);
  const record = await waitForNotification('查苗补苗', 20000);
  assert(record.includes('今日农事'), '通知标题不是今日农事');
  assert(record.includes('查苗补苗'), '通知正文不是查苗补苗');
  assert(notificationActionCount(record) === 3, `通知动作数不是 3：${notificationActionCount(record)}`);
  assert(record.includes('完成') && record.includes('推迟1天') && record.includes('推迟3天'), '通知动作名称不完整');
  pass('定时农事通知触达，含完成/推迟动作');

  sh('cmd statusbar expand-notifications');
  await sleep(1000);
  nativeCapture('scheduled-notification');
  sh('cmd statusbar collapse');
  pass('定时通知在系统通知栏可见');
  return { record, fixture, target };
}

async function testVoiceBridge() {
  await cdp.eval(`location.hash = '#/notes'; 'notes'`);
  await waitFor(`location.hash.startsWith('#/notes')`);
  await waitText('记事本');
  const voiceCount = await cdp.eval(`document.querySelectorAll('button[aria-label="语音输入"]').length`);
  assert(voiceCount >= 3, `语音按钮数量不足：${voiceCount}`);
  const available = await cdp.eval(`(async () => {
    try { return JSON.stringify(await window.Capacitor.Plugins.SpeechRecognition.available()); }
    catch (e) { return 'ERR:' + e.message; }
  })()`);
  assert(available.includes('"available":true'), `原生语音插件不可用：${available}`);
  const permission = await cdp.eval(`(async () => {
    try { return JSON.stringify(await window.Capacitor.Plugins.SpeechRecognition.checkPermissions()); }
    catch (e) { return 'ERR:' + e.message; }
  })()`);
  assert(permission.includes('"speechRecognition":"granted"'), `语音权限未授予：${permission}`);
  await capture('voice-input');
  pass('原生语音插件可用且麦克风权限已授予，3 个输入入口有语音按钮');
}

async function testAbout() {
  await cdp.eval(`location.hash = '#/about'; 'about'`);
  await waitFor(`location.hash.startsWith('#/about')`);
  await waitText('顺手大匣');
  const body = await cdp.eval('document.body.innerText');
  assert(body.includes('1.0.4'), '关于页没有显示 1.0.4');
  pass('关于页显示版本 1.0.4');
}

async function testColdRestart() {
  await restartApp();
  await waitFor(`location.hash === '#/'`, 12000);
  await waitText('农事提醒');
  await openFarm();
  await waitText('真机自动化地块');
  await waitText('已完成 1/7');
  const expanded = await cdp.eval(`(() => {
    const head = document.querySelector('.plan-head');
    if (!head) return 'none';
    if (head.getAttribute('aria-expanded') === 'false') {
      head.click();
      return 'expanded';
    }
    return head.getAttribute('aria-expanded');
  })()`);
  assert(expanded !== 'none', '冷启动后找不到计划卡');
  await waitText('还要等 7 天');
  await capture('cold-restart');
  pass('强停冷启动后计划、进度与安全间隔仍在');
}

function checkCrashLog() {
  let crash = '';
  try {
    crash = sh('logcat -d -b crash');
  } catch {
    /* 部分机型没有 crash 缓冲区 */
  }
  const fatals = sh('logcat -d -v brief').split(/\r?\n/).filter((line) => line.includes('FATAL EXCEPTION'));
  assert(!crash.includes(APP_ID) && !crash.includes('io.github.shunshoudaxia'), `crash 缓冲区有应用异常：${crash.slice(-500)}`);
  assert(fatals.length === 0, `logcat 有 FATAL EXCEPTION：${fatals.slice(0, 3).join(' | ')}`);
  pass('无崩溃日志');
}

async function wakeDevice() {
  // 安装脚本跑完会主动息屏；屏幕熄灭时 WebView 的 requestAnimationFrame 会暂停，
  // 启动动画用例会一直等不到 finalPainted 而挂到超时。
  try {
    sh('input keyevent 224');
  } catch {
    /* 部分机型熄屏时 keyevent 也可能失败，忽略 */
  }
  await sleep(600);
  try {
    sh('wm dismiss-keyguard');
  } catch {
    /* 没有锁屏时命令会报错，忽略 */
  }
  await sleep(600);
}

async function run() {
  selectDevice();
  const info = readDeviceInfo();
  log(`型号：${info.model} / Android ${info.release} (API ${info.sdk}) / ${info.size}`);
  log(`测试包：${APP_ID} ${info.versionName} (${info.versionCode})`);
  const reportPath = setupArtifacts();

  await wakeDevice();

  if (!SKIP_RESET) {
    sh(`pm clear ${APP_ID}`);
    try {
      sh(`pm grant ${APP_ID} android.permission.RECORD_AUDIO`);
    } catch (err) {
      log(`授权麦克风失败（后续语音检查会报）：${err.message}`);
    }
  }
  sh('logcat -c');
  await startApp();
  await connect();
  pass('安装包启动并连上 WebView DevTools');

  // Android WebView 的 CDP 截图抓不到 canvas 图层（首屏会是空白底 + 跳过按钮），
  // 首屏证据改用原生 screencap，跟用户实际看到的一致。
  if (await cdp.eval(`!!document.querySelector('#boot-splash')`)) nativeCapture('boot-splash');
  await testBootSplash();
  await testFirstRun();
  await testFarmFlow();
  const testNotification = await testTestNotification();
  const scheduled = await testScheduledNotification();
  await testVoiceBridge();
  await testAbout();
  await testColdRestart();
  checkCrashLog();

  const summary = {
    startedAt: startedAt.toISOString(),
    finishedAt: new Date().toISOString(),
    device: { serial: SERIAL, ...info },
    app: { package: APP_ID, component: ACTIVITY, versionName: info.versionName, versionCode: info.versionCode },
    passed,
    skipped,
    results,
    artifacts: {
      dir: SHOT_DIR,
      testNotification: testNotification.slice(0, 400),
      scheduledNotification: scheduled.record.slice(0, 500),
      scheduledTarget: `${scheduled.fixture.today} ${scheduled.fixture.hhmm}`,
    },
    notes: [
      '真实语音识别成功链路未注入音频，仅验证原生插件可用、权限 granted、输入入口按钮存在。',
      '通知动作按钮由原生 PendingIntent 提供，系统通知记录中 actions=3；本轮另在真机手动点击完成验证进度从 1/7 到 2/7。',
      'CSV 分享与 Android 系统分享面板属于系统 UI，未纳入本脚本自动断言。',
    ],
  };
  writeFileSync(reportPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
  log(`全部 Android 真机检查通过。通过 ${passed} 项，跳过 ${skipped} 项。`);
  log(`报告：${reportPath}`);
  cdp.close();
}

run().catch(async (err) => {
  console.error(`FAIL ${err.message}`);
  try {
    if (cdp) {
      const file = path.join(SHOT_DIR, `failure-${Date.now()}.png`);
      mkdirSync(SHOT_DIR, { recursive: true });
      await cdp.capture(file);
      console.error(`失败截图：${file}`);
    }
  } catch {
    /* ignore */
  }
  try {
    cdp?.close();
  } catch {
    /* ignore */
  }
  process.exitCode = 1;
});
