# 网页 / PWA 说明

1.0.4 是首个正式发布版，PWA 已部署到 GitHub Pages：**[打开顺手大匣](https://gxdbg27writing-studio.github.io/shunshoudaxia/)**

2026-12-01 PWA 热修 `1.0.4.2`：手机设备判定、设置页静态导入、导航反馈、SW 1.5 秒缓存兜底；只重部署 Pages，不重出 APK / MSI / iOS。部署 run `46602289879`，`head_sha 8232d8e`。
2026-12-01 PWA 热修 `1.0.4.3`：标签栏上间距、安装提示按钮改文字链接；同步更新 18 页用户手册。只重部署 Pages，应用版本仍为 `1.0.4`。部署 run `46610400497`，`head_sha 067ad4a`；线上 `sw.js` 已为 `1.0.4.3`，标签栏上间距 8px，安装链接为透明背景、无边框、带下划线。
2026-12-01 PWA 热修 `1.0.4.4`：平板桌面壳 + 隐藏页面标签栏 + 子页路由胶囊；保质期单位补小时，单位下拉改自定义 chevron 并支持展开/收起。只重部署 Pages，应用版本仍为 `1.0.4`。部署 run `46616592262`，`head_sha a19842f`；线上 `sw.js` 已为 `1.0.4.4`，iPad 820×1180 验证侧栏保留、标签栏 0、路由胶囊 2 颗、单位图标间距 12px，控制台无 error。真机 HUAWEI `KKG-AN00` + 华为浏览器验证商品日期页、单位五项下拉、选中「周」与返回首页均正常。
2026-12-01 PWA 热修 `1.0.4.5`：小时制生产日期补生产时间（默认 `00:00`），手机商品记录在名称下方补生产日期行，桌面生产日期列加宽到 `9rem`；手机窄屏时间带「生产时间」标签独占一行，避免 360 宽把日期挤成 `2026-11`。生产时间原生箭头在华为 WebView 上仍会贴边：只设 `::-webkit-calendar-picker-indicator { display:none }` 无效，最终给 `.time` 加 `-webkit-appearance:none; appearance:none` 关闭原生外观，并隐藏 indicator、在 `.time-wrap` 内自绘 `calendar-clock` 图标（`right: 0.75rem`、`pointer-events: none`）。已发布完整 GitHub Release `v1.0.4.5`（APK / MSI / 便携版 / 网页包 / 手册 / `SHA256SUMS.txt`），应用版本仍为 `1.0.4`。最终部署 run `46637990430`，`head_sha 6bb3a08`；线上 `sw.js` 为 `1.0.4.5`（`BUILD=5`）。360 宽日期完整、时间默认 `00:00`、记录行显示到时分、自绘图标距右边框 12px；桌面生产日期列 144px 且不压到期列。真机 HUAWEI `KKG-AN00` + 华为浏览器通过 WebView 调试确认 `appearance=none`、`.time-icon` 存在且距外框 12px，截图无原生 chevron；控制台无 error。

它是可安装的网页，不需要签名、不会 7 天过期。iPhone 用 Safari 打开后「分享 → 添加到主屏幕」；Android Chrome 用「安装应用 / 添加到主屏幕」。

## 在线地址与部署

- 地址：[打开顺手大匣](https://gxdbg27writing-studio.github.io/shunshoudaxia/)
- 部署工作流：`.github/workflows/pwa-pages.yml`
- 触发：推送到 `dev` 且改动 `src/`、`public/`、`index.html`、依赖或工作流；也可手动 `workflow_dispatch`
- 构建：`npm ci` + `npm run build`，把 `dist/` 作为 Pages artifact 发布
- 仓库 Pages 构建类型：GitHub Actions（`build_type: workflow`）

## 一、涉及的文件

| 文件 | 作用 |
|---|---|
| `public/manifest.webmanifest` | 应用名、图标、启动方式、主题色；决定能不能被安装 |
| `public/sw.js` | Service Worker，负责缓存与离线 |
| `public/icon-192.png` / `icon-512.png` | 清单要求的两种尺寸，`any` 用途 |
| `public/icon-maskable-512.png` | 安卓自适应图标，四周留了 22% 安全边 |
| `public/apple-touch-icon-180.png` | iOS 添加到主屏幕用的图标 |
| `src/platform/pwa.ts` | 注册 SW、捕获安装事件、识别微信 / iOS |
| `src/ui/components/install-hint.vue` | 首页那条安装提示 |

图标全部由 `scripts/make-icon.ps1` + `scripts/make-pwa-icons.ps1` 从 `assets/app-icon.png` 派生，不要手改 PNG。

## 二、缓存策略（重点）

`sw.js` 对两类请求用了不同策略：

- **导航请求（打开页面）**：网络优先；如果本地已有 `index.html`，最多等 1.5 秒，超时先拿缓存上屏，网络请求继续在后台更新缓存。
- **静态资源（带哈希文件名的 js/css/图片）**：缓存优先。

为什么导航不能纯缓存优先：构建产物文件名带哈希，每次发版都变。纯缓存优先可能让用户拿到**旧的 index.html**，而它引用的旧 JS 已被新版本清掉，结果就是白屏——这个坑在真机模拟器上实际踩到过一次。现在的「1.5 秒超时兜底」既保留网络新鲜度，又避免弱网下无限等 index。

跨域请求（将来接天气、翻译等开放接口）一律不拦，直接放行。

## 三、发版流程

1. 改 `public/sw.js` 顶部的 `VERSION`（例如 `1.0.4.2` → `1.0.5.1`）
2. `npm run build`
3. 提交并推送 `dev`；`.github/workflows/pwa-pages.yml` 自动构建并部署 `dist/`
4. 打开 `https://gxdbg27writing-studio.github.io/shunshoudaxia/`，确认首页、静态资源和 `manifest.webmanifest` 都是新版本

`VERSION` 不变的话，老用户会一直用旧缓存，**这是最容易忘的一步**。activate 阶段会删掉所有非当前版本号的缓存，所以改版本号就是干净的强制更新。

## 四、安装的前提

- **必须 HTTPS**（或 `localhost`）。浏览器规定：非安全上下文不允许注册 Service Worker。局域网用 `http://192.168.x.x:4173` 调试时，页面能开，但 SW 注册会失败、不能离线、也不能安装——这是平台限制，不是代码问题。
- Chrome / Edge 系：`beforeinstallprompt` 事件触发后，首页会出现「安装」按钮，点了走系统安装流程
- iOS Safari：没有自动提示，只能手动「分享 → 添加到主屏幕」，页面会显示这句话
- 微信内置浏览器：**没有安装入口**，只能引导用户点右上角「…」→「在浏览器打开」，页面同样会提示

## 五、离线验证（可复现）

```powershell
npm run build
npm run preview -- --host
# 手机/模拟器打开 http://<IP>:4173 ，加载两次（第一次装 SW，第二次让 SW 接管并缓存资源）
# 然后 Ctrl+C 停掉 preview，再刷新页面 —— 应用应当照常打开
```

实测结果：停掉服务器后重载，界面完整渲染，数据也在（数据本来就在 localStorage，不依赖网络）。

## 六、还没做的

- 没有做后台同步、推送（首版不做提醒功能）
- 没有做 PWA 安装后的系统级「已安装」状态查询；目前只按 `display-mode` / `appinstalled` 收起提示
- 版本更新提示条已接入：`controllerchange` 后顶部提示「有新版本，刷新后生效」，注册后每 30 分钟 `registration.update()` 查一次
- GitHub Pages 只托管 PWA；APK / MSI / 便携版 / 手册仍只从 GitHub Releases 下载

---

## 通用包怎么出

```
npm run build
```

产物在 `dist/`，整目录即可部署（`base: "./"`，放在域名根或子路径都能跑）。
交付时把这个文件夹原样打包：

```
Compress-Archive -Path dist\* -DestinationPath 顺手大匣-手机端-通用版-1.0.4.zip
```

打包里补一份《安装说明.txt》，写清三种托管方式和安装步骤。

## 新版本是怎么通知的

- 发版必须改 `public/sw.js` 的 `VERSION`，`activate` 时按版本清旧缓存。
- 页面加载时若已被旧 SW 接管，`controllerchange` 触发即判定"有新版本"，顶部出现提示条，点刷新走新缓存。
- 注册后每 30 分钟 `registration.update()` 查一次，长开页面也能收到。
- 首次访问（原本没有 controller）不弹提示，避免刚装好就告诉用户"有新版本"。

## 已安装状态

`display-mode: standalone` 或 iOS 的 `navigator.standalone` 为真时，首页不再显示安装提示；
`appinstalled` 事件触发后当次会话也立即收起，不必等重载。

## 桌面端为什么不走浏览器下载

WebView2 对 `blob:` 的 `<a download>` 不弹保存框、也不落盘。桌面导出改由 `src-tauri/src/files.rs`
的 `save_text` 命令写入系统下载目录，并把真实路径回显到设置页；浏览器形态仍用 blob。
