/**
 * 导出启动动画素材：用 Playwright 按固定时间轴逐帧渲染首屏，再交给 ffmpeg 合成 GIF。
 * 依赖：playwright-core + 本机 Chrome + ffmpeg（默认沿用剪映自带的 ffmpeg，可用 FFMPEG_PATH 覆盖）。
 *
 * 用法：
 *   npm run asset:splash-gif
 *   node scripts/export-splash-gif.mjs --out "D:\下载\顺手大匣-1.0.5启动动画动图-20261202"
 * 可选：--fps 25 / --colors 128 / --keep-frames / --port 4189 / --base <已有服务地址>
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME =
  process.env.CHROME_PATH ||
  [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ].find((p) => existsSync(p));

const FFMPEG =
  process.env.FFMPEG_PATH ||
  [
    'E:\\DevWorkspace\\tools\\ffmpeg\\ffmpeg-9.1-essentials_build\\bin\\ffmpeg.exe',
    'C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe',
    'D:\\JianyingPro\\Apps\\11.9.3.14945\\ffmpeg.exe',
  ].find((p) => existsSync(p));

const args = process.argv.slice(2);
const argOf = (name, fallback) => {
  const index = args.indexOf('--' + name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const flag = (name) => args.includes('--' + name);

const FPS = Number(argOf('fps', 25));
const COLORS = Number(argOf('colors', 128));
const PORT = Number(argOf('port', 4189));
const BASE = argOf('base', `http://localhost:${PORT}`);
const OUT_DIR = path.resolve(argOf('out', path.join('D:', '下载', '顺手大匣-1.0.5启动动画动图-20261202')));
const KEEP_FRAMES = flag('keep-frames');
const WIDTH = 390;
const HEIGHT = 844;
const DPR = 2;
const BG = '0xFAF3E6';

if (!CHROME) throw new Error('找不到 Chrome，请设置 CHROME_PATH');
if (!FFMPEG) throw new Error('找不到 ffmpeg，请设置 FFMPEG_PATH');
if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) {
  throw new Error('dist/index.html 不存在，先 npm run build');
}

// 时间轴：0–3050 动画，3050–3370 定帧停留，3370–3670 淡出，凑成可无缝循环的 GIF。
function buildTimeline(fps) {
  const step = 1000 / fps;
  const times = [];
  for (let t = 0; t < 3050; t += step) times.push(Math.round(t));
  for (let t = 3050; t <= 3370; t += step) times.push(Math.round(t));
  for (let t = 3370; t <= 3670; t += step) times.push(Math.round(t));
  times.push(3680);
  return times;
}

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (chunk) => (out += chunk));
    child.stderr.on('data', (chunk) => (out += chunk));
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(out.slice(-900)))));
  });
}

async function startServer() {
  if (args.includes('--base')) return null;
  const server = spawn(
    'npm.cmd',
    ['run', 'preview', '--', '--port', String(PORT), '--strictPort', '--bypass-lock'],
    { cwd: ROOT, stdio: 'ignore', shell: true },
  );
  for (let i = 0; i < 80; i += 1) {
    try {
      if ((await fetch(BASE + '/')).ok) return server;
    } catch {
      /* 等 server 起 */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`vite preview 没有在 ${BASE} 起来`);
}

async function main() {
  const server = await startServer();
  await mkdir(OUT_DIR, { recursive: true });
  const frameDir = await mkdtemp(path.join(os.tmpdir(), 'ssdx-splash-'));
  const times = buildTimeline(FPS);
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });

  try {
    const context = await browser.newContext({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: DPR,
      isMobile: true,
      hasTouch: true,
    });
    await context.addInitScript(() => {
      localStorage.setItem('ssdx.ui.consent', '1');
      localStorage.setItem('ssdx.ui.theme', JSON.stringify('eye'));
    });
    const page = await context.newPage();
    await page.goto(BASE + '/?splashCapture=1', { waitUntil: 'load' });
    await page.waitForFunction(() => typeof window.__ssdxBootSplash?.renderAt === 'function', null, {
      timeout: 8000,
    });
    // 素材只要首屏，退场时不能把底下的同意页透出来，否则淡出帧会花掉。
    await page.evaluate(() => {
      const app = document.querySelector('#app');
      if (app) app.style.visibility = 'hidden';
    });
    await page.waitForTimeout(300);

    for (let i = 0; i < times.length; i += 1) {
      await page.evaluate((ms) => window.__ssdxBootSplash.renderAt(ms), times[i]);
      await page.screenshot({ path: path.join(frameDir, `f_${String(i + 1).padStart(4, '0')}.png`) });
      if (i % 20 === 0) console.info(`帧 ${i + 1}/${times.length}（${times[i]}ms）`);
    }

    const framePattern = path.join(frameDir, 'f_%04d.png');
    const filters = (scale, extra) =>
      `[0:v]${scale}${extra},split[a][b];[a]palettegen=max_colors=${COLORS}:stats_mode=diff[p];` +
      `[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle`;
    const common = ['-y', '-framerate', String(FPS), '-i', framePattern, '-loop', '0'];

    const phoneGif = path.join(OUT_DIR, '顺手大匣-启动动画-手机原比例-540x1168.gif');
    await run(FFMPEG, [...common, '-filter_complex', filters('scale=540:1168:flags=lanczos', ''), phoneGif]);
    const verticalGif = path.join(OUT_DIR, '顺手大匣-启动动画-9x16-720x1280.gif');
    await run(FFMPEG, [
      ...common,
      '-filter_complex',
      filters('scale=592:1280:flags=lanczos', `,pad=720:1280:64:0:color=${BG}`),
      verticalGif,
    ]);

    // 顺带给宣传视频一条同源 MP4，剪进时间线时不必再转格式。
    const verticalMp4 = path.join(OUT_DIR, '顺手大匣-启动动画-9x16-720x1280.mp4');
    await run(FFMPEG, [
      ...common,
      '-vf',
      'scale=592:1280:flags=lanczos,pad=720:1280:64:0:color=' + BG,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '18',
      '-movflags',
      '+faststart',
      verticalMp4,
    ]);

    console.info('完成：', { phoneGif, verticalGif, verticalMp4, frames: times.length });
  } finally {
    await browser.close();
    if (server) {
      if (process.platform === 'win32')
        spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
      else server.kill('SIGTERM');
    }
    if (!KEEP_FRAMES) await rm(frameDir, { recursive: true, force: true });
    else console.info('帧序列保留在', frameDir);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exitCode = 1;
});
