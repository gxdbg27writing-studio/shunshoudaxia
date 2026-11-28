# 网页 / PWA 说明

首版的手机端不是一个原生安装包，而是一个**可安装的网页（PWA）**。用户点开链接就能用，在浏览器菜单里「添加到主屏幕」之后，图标、启动画面、全屏打开都跟 App 一样，还能离线用。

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

`sw.js` 对两类请求用了完全相反的策略：

- **导航请求（打开页面）**：网络优先，失败才用缓存里的 `index.html`。
- **静态资源（带哈希文件名的 js/css/图片）**：缓存优先。

为什么导航必须网络优先：构建产物的文件名带哈希，每次发版都变。如果首页也走缓存优先，用户会拿到**旧的 index.html**，而它引用的旧 JS 已经被新版本删掉，结果就是白屏——这个坑在真机模拟器上实际踩到过一次。

代价是断网时打开会有一次网络超时等待；换来的是永远不会因为缓存而白屏。

跨域请求（将来接天气、翻译等开放接口）一律不拦，直接放行。

## 三、发版流程

1. 改 `public/sw.js` 顶部的 `VERSION`（例如 `0.1.0.1` → `0.1.1`）
2. `npm run build`
3. 上传 `dist/` 到托管（GitHub Pages 或任意静态托管）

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

- 安装成功后没有做「已安装」状态持久化提示，只是把提示条隐藏
- 没有做后台同步、推送（首版不做提醒功能）
- 没有做版本更新后的「有新版本，刷新」提示条；当前靠导航网络优先自动拿到新版

---

## 通用包怎么出

```
npm run build
```

产物在 `dist/`，整目录即可部署（`base: "./"`，放在域名根或子路径都能跑）。
交付时把这个文件夹原样打包：

```
Compress-Archive -Path dist\* -DestinationPath 顺手大匣-手机端-通用版-0.1.0.zip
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
