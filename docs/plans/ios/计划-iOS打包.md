# iOS 安装包（IPA）打包计划

日期：2026-12-01
状态：打包与发布已完成（GitHub Actions run 46585879344，构建提交 `47fddc3`，GitHub Pre-release `v1.0.4-ios-unsigned-beta`）；iOS 工程、资产、构建与安装说明均已落地，真机侧载安装与功能验证待做。1.0.4 首发主 Release 不包含 iOS 未签名包，iOS 仍单独走 Pre-release。
目标：在不上架 App Store / TestFlight 的前提下，产出一个可从 GitHub Releases 下载的 iOS 安装包。

## 一、先说结论

当前工程只有 Android，没有 `ios/` 工程；本机是 Windows，没有 Xcode，不能直接产出 IPA。要解决 iOS 打包，必须补三件事：

1. **iOS 工程**：加 `@capacitor/ios`，生成 `ios/App` 的 Xcode 工程。
2. **macOS 构建机**：用 GitHub Actions 的 macOS runner，或一台可用的 Mac。
3. **Apple 签名**：决定是「未签名 IPA + 用户自己侧载签名」，还是「付费开发者账号 + Ad Hoc 已签名 IPA」。

已确认：**没有 Apple 开发者账号，先走 A（未签名 IPA），直接发布到 GitHub Releases，文件名和 Release 说明都标明「未签名公测」。** 构建机用 GitHub Actions macOS。

## 二、三种可行路径

| 方案 | 产出 | 安装方式 | 成本 | 适合 |
| --- | --- | --- | --- | --- |
| A. 未签名 IPA | GitHub Actions macOS 构建，`CODE_SIGNING_ALLOWED=NO` | 用户用 Sideloadly / AltStore 以自己 Apple ID 重签后安装 | 0 美元；免费 Apple ID 签名 7 天有效，最多 3 个 App | **本轮采用**：自己真机验证、GitHub 未签名公测 |
| B. Ad Hoc 已签名 IPA | 付费 Apple Developer Program（99 美元/年）+ 设备 UDID + 证书/描述文件 | 直接把 IPA 装到已登记设备，或经 Apple Configurator / OTA 安装 | 年费 + 设备管理 | 少量固定测试机、正式对外下载 |
| C. PWA | 现有网页包，Safari「添加到主屏幕」 | 无需签名 | 0 | 不想碰 Apple 签名时的兜底 |

> 免费 Apple ID 不能生成可分发的 Ad Hoc IPA；只能在本机用 Xcode / Sideloadly 做 7 天签名。公开下载想「装上就能用」，必须走 B。

## 三、工程改造清单

### 3.1 加 iOS 平台

- 安装与 Android 同版本的 `@capacitor/ios@7.6.11`。
- 生成 `ios/App` 工程，Bundle ID 保持 `io.github.shunshoudaxia.app`，显示名 `顺手大匣`。
- 用 SPM（`ios/App/CapApp-SPM`），不生成 Podfile；`ios/App/App.xcodeproj`、`CapApp-SPM/Package.swift` 入库，`public/`、`Pods/`、`build/`、`DerivedData/` 不入库。
- Deployment Target 为 iOS 14.0，构建机用 Xcode 16。
- `capacitor.config.ts` 只加 iOS 必要项，不复制 Android 的 `adjustMarginsForEdgeToEdge`。

### 3.2 启动与状态栏

- `src/ui/theme/theme.ts` 的 `initSystemTheme()` 目前会调用 Android 专用 `SystemBars.isSystemDark()`；iOS 没有这个插件，会白等 800ms 超时才回退 `matchMedia`。上 iOS 前必须按平台分流：
  - Android：继续读原生 `uiMode`。
  - iOS / Web / Tauri：直接使用 `prefers-color-scheme`，不调用 `SystemBars`。
- iOS 状态栏继续用 `@capacitor/status-bar` 的 `setStyle`；不要调用仅 Android 有意义的 `setBackgroundColor` / `setNavigationBar`。
- `index.html` 已有 `viewport-fit=cover`，继续用 `env(safe-area-inset-*)`；真机检查刘海/底部 Home Indicator 不压住顶栏和底栏。

### 3.3 图标与启动屏

- 现有 `assets/app-icon.png` 是 1024×1024 且带透明通道；iOS 应用图标必须**不透明**才能稳定通过校验。构建前生成一张无 alpha 的 1024 图标，再写入 `AppIcon.appiconset`。
- 启动屏用纸色底 + 品牌标，避免冷启动白屏；与 1.0.4「先上屏再校正主题」的口径一致。
- 生成后检查 `CFBundleDisplayName`、`CFBundleShortVersionString`、`CFBundleVersion` 与 `1.0.4 / 6` 一致。

### 3.4 文件导出与分享

- 现有 `src/platform/fileio.ts` 对 Capacitor 用 `Filesystem` + `Share`；iOS 的分享面板与 Android 不同，需真机验证备份导出、诊断日志导出（如果后续实现）能正常弹出。
- 不额外申请无关权限；iOS 不需要存储权限。

## 四、构建链路

### 4.1 未签名 IPA（已落地）

GitHub Actions `macos-15` 任务，工作流 `.github/workflows/ios-unsigned-beta.yml`：

1. `npm ci`
2. `npm run build`
3. `npx cap sync ios`
4. `xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath $RUNNER_TEMP/App.xcarchive archive CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO`
5. 从 `.xcarchive/Products/Applications/App.app` 打 `Payload/`，压缩为 `ShunshouDaxia-{版本}-unsigned-beta.ipa`（本地交付可另存中文名）
6. 上传 Actions artifact；手动勾选 `publish` 时发布为 GitHub Pre-release，标题和正文都标「未签名公测」

本机 Windows 只做前端构建、单测、lint 和源码检查；不假装能在 Windows 上出 IPA。

### 4.2 已签名 Ad Hoc IPA（暂不启用）

没有付费 Apple 账号，本轮不做。将来若要做，在 4.1 基础上加：

- GitHub Secrets：`BUILD_CERTIFICATE_BASE64`、`P12_PASSWORD`、`PROVISIONING_PROFILE_BASE64`、`APPLE_TEAM_ID`、`KEYCHAIN_PASSWORD`
- 导入证书到临时 keychain，安装描述文件
- `xcodebuild archive` 开签名，`-exportArchive` 用 `ExportOptions.plist`，method 为 `ad-hoc`
- 收集目标设备 UDID 并加入 Apple Developer 后台；每台设备每年重新登记
- 产物命名 `顺手大匣-{版本}.ipa`，附 `SHA256SUMS.txt`

## 五、验收标准

- [x] macOS 构建成功，IPA 非空，`Info.plist` 的 Bundle ID / 版本 / 显示名正确（run 46585879344）。
- [x] IPA 内只含 `Payload/App.app`，不含源码、`node_modules`、签名证书或用户数据。
- [ ] 用 Sideloadly / AltStore 能安装到目标 iPhone，首次启动不白屏。
- [ ] 四套主题、随系统深浅、Logo 换色、状态栏与安全区在 iOS 真机正常。
- [ ] 商品日期、记事本、单位换算、操作记录、数据备份导出可用；分享面板能弹出。
- [ ] 冷启动、切后台再回、横竖屏切换不丢数据、不压底栏。
- [x] 网页构建、单测、lint、`check-version` 全绿；iOS 构建日志与产物校验和归档。
- [x] GitHub Release 标题/正文/文件名均标明「未签名公测」，不出现 App Store / TestFlight 链接。

## 六、风险与边界

- **没有 Mac 是硬约束**：Windows 不能跑 Xcode；必须用 macOS CI 或外部 Mac。
- **未签名包不是一键安装**：用户必须自己用 Apple ID 重签；免费签名 7 天过期，最多 3 个 App。
- **iOS 16+ 开发者模式**：Development 签名安装可能需要在设置里打开开发者模式；Ad Hoc 不需要。
- **Capacitor 7 的 iOS 最低版本**：以生成工程的 Deployment Target 为准，不能照搬 Android 的 minSdk。
- **不上架商店**：不提交 App Store 审核、不走 TestFlight；iOS 未签名包仍只走 GitHub Releases 的独立 Pre-release，不并入首发主 Release。
- **签名材料不入库**：`.p12`、描述文件、密码只放本机或 GitHub Secrets，`.gitignore` 继续排除。

## 七、已确认

1. Apple 开发者账号：**没有**，本轮只出未签名 IPA。
2. 安装范围：**GitHub Releases 公开下载**，但文件名和 Release 说明明确标注「未签名公测」，不冒充可直接安装的正式包。
3. 构建机：**GitHub Actions macOS**，不购买 Mac、不购买开发者账号。

结论：走 A，不启用 Ad Hoc 签名，不提交 App Store / TestFlight。
