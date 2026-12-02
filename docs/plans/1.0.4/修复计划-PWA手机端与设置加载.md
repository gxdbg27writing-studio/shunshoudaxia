# PWA 手机端 UI 与设置加载修复计划

日期：2026-12-01

状态：已完成（2026-12-01；PWA 部署 run `46602289879`，`head_sha 8232d8e`）

## 复现与结论

1. **手机端 UI 判定**
   - 现有逻辑只看 `min-width: 44rem`（约 704px），没有识别「手机设备」。
   - 390px 宽的 iPhone 模拟环境实测是手机布局；但手机浏览器开「桌面网站」、横屏或宽视口时，会落到桌面布局。
   - 微信内置浏览器通常强制手机视口，所以只有微信看起来正常。

2. **设置页慢**
   - 设置页是路由懒加载 chunk。实测点击底栏「设置」后，`settings-*.js` 在 GitHub Pages 上耗时约 **29.6 秒**才下载完成，期间 URL 仍是 `#/`，页面没有任何提示，所以看起来像“点了没反应”。
   - 不是设置页组件本身慢，是动态 chunk 的网络等待。

## 改动范围

### A. 手机布局判定

- 文件：`src/ui/layout.ts`
  - 新增 `shouldUsePhoneLayout()`：手机 UA（iPhone / iPod / Android Mobile / Windows Phone / HarmonyOS）或屏幕短边 ≤ 520px 时强制手机布局。
  - 手机识别优先于宽度断点，手机横屏 / 浏览器「桌面网站」模式也走手机布局。
- 文件：`src/app.vue`
  - 用设备判定替代单一 `min-width: 44rem`；`.app.is-phone` 强制显示手机导航，覆盖宽屏媒体查询。
- 回归：`src/ui/layout.test.ts` 覆盖 iPhone 宽视口、Android、桌面 1280、iPad。

### B. 设置页即时打开与加载反馈

- 文件：`src/ui/router.ts`
  - 设置页改为静态导入，取消 `settings` 动态 chunk；设置页本身只有约 5KB，并入首屏成本可接受。
- 文件：`src/app.vue`
  - 用全局路由守卫维护 `navigating`：导航一开始立即显示「正在打开…」，成功、失败或 12 秒兜底后清除。
- 文件：`src/i18n/index.ts`
  - 新增 `common.loading` 中英文案。
- 文件：`public/sw.js`
  - 导航请求保持网络优先，但已有缓存时最多等 1.5 秒，超时先上缓存、网络后台继续更新；弱网不再长时间白等，也不牺牲发版后的 index 新鲜度。

### C. PWA 缓存版本

- 文件：`public/sw.js`
  - `VERSION` 从 `1.0.4.1` 升到 `1.0.4.2`，让已安装 PWA 清旧缓存、拿新构建。
- 应用版本仍为 `1.0.4`；本次只做 PWA 热修并重新部署 GitHub Pages，不重新出 APK / MSI / iOS 包，也不新建 GitHub Release。

### D. 旧链接与旧文档

- 代码：`src/ui/app-meta.ts`、`src/platform/update.ts` 的仓库地址改为 `gxdbg27writing-studio/shunshoudaxia`。
- 文档：`docs/dev/Git提交规范.md`、`docs/product/需求文档.txt` 与归档交付说明同步替换旧 `meng5536`；归档保留「发布时旧仓库名」备注。
- 新增文档链接检查脚本，扫描 README / docs 中的本地相对链接，避免再次出现死链。

### E. README 重排

- 参考热门免费软件自述结构：视觉首屏、Badge、截图、下载矩阵、快速开始、隐私、路线图、贡献、Star、赞助、许可。
- 把 `assets/sponsor/wechat-reward.jpg` 与 `assets/sponsor/alipay-reward.jpg` 放进 README 末尾「赞助」区，不打赏不影响功能。

### F. 星标清单

- 结论：**不单独创建星标清单仓库**。Star 不是安装渠道，单独维护清单会分散精力；优先做 Topics、社交预览图、Release 说明、README 首屏与社区投稿，README 末尾保留自然 Star 入口即可。

## 回归测试

- 修改 `tests/ui/acceptance.mjs`：
  1. iPhone UA + 980px 宽视口：必须没有桌面侧栏，必须出现手机底栏。
  2. 1280px 桌面视口：必须有桌面侧栏，手机底栏不可见。
  3. 390px 手机视口点击底栏「设置」：3 秒内进入 `#/settings`，并出现 `.theme-card`；不能停留在 `#/`。
- 新增 `src/ui/layout.test.ts`：iPhone 宽视口、Android、桌面 1280、iPad 五种输入。
- 运行：
  - `npm run test -- --run`
  - `npm run lint`
  - `npm run build`
  - `npm run test:ui`
  - `pwsh -File scripts/check-version.ps1`

## 验收

- 手机浏览器（含桌面网站模式）打开 PWA 显示手机布局：线上 iPhone UA + 980px 宽视口验证通过（`aside=0`、`mtop` / `mtab` 可见）。
- 桌面浏览器仍显示桌面布局：线上 1280px 验证通过（`aside` 可见、`mtab` 不可见）。
- 手机点「设置」立即切页：线上 390 环境 116ms 出现 `.theme-card`，URL 为 `#/settings`。
- PWA 新缓存版本 `1.0.4.2` 可更新；旧安装不会继续吃旧缓存。

## 风险与不做

- 风险：设置页并入首屏会让首包增加约 5KB；比 29 秒网络等待更可控。
- 风险：手机识别可能影响极窄平板；用「手机 UA 或屏幕短边 ≤ 520px」限制范围，iPad 768 不强制手机布局。
- 不做：不改视觉设计，不加新功能，不重新打 APK / MSI / iOS，不改 1.0.5 候选范围。
