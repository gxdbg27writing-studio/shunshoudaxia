<div align="center">

<img src="./assets/app-icon.png" width="104" alt="顺手大匣" />

# 顺手大匣

**一个用起来顺手的本地工具匣。**
生活、工作、轻娱乐，一匣全装下。免费、开源、无广告、无捆绑。

[![GitHub Release](https://img.shields.io/github/v/release/gxdbg27writing-studio/shunshoudaxia?style=flat-square&color=9f4c19)](https://github.com/gxdbg27writing-studio/shunshoudaxia/releases)
[![PWA](https://img.shields.io/badge/PWA-在线使用-9f4c19?style=flat-square)](https://gxdbg27writing-studio.github.io/shunshoudaxia/)
[![License](https://img.shields.io/badge/license-GPL--3.0--or--later-322a22?style=flat-square)](./LICENSE)
[![Platform](https://img.shields.io/badge/platform-Android%20%7C%20Windows%20%7C%20Web-6b5d4e?style=flat-square)](#下载)

**[在线使用](https://gxdbg27writing-studio.github.io/shunshoudaxia/)** ·
**[下载最新版](https://github.com/gxdbg27writing-studio/shunshoudaxia/releases)** ·
**[用户手册](./docs/user/用户使用手册-1.0.4.pdf)** ·
**[反馈问题](https://github.com/gxdbg27writing-studio/shunshoudaxia/issues)**

</div>

> 不注册、不登录、不联网也能用。打开即用，关掉即走；数据默认留在你自己的设备里。
>
> 当前应用版本 **1.0.4**，2026-12-01 首个正式发布版。PWA 已热修到 `1.0.4.5`（`BUILD=5`，平板桌面壳、返回/主页按钮组、保质期单位下拉与小时制生产时间）；完整 Release `v1.0.4.5` 已发布，Android / Windows / 离线包 / 手册资产同步更新，iOS 未签名公测包单独提供。

## 截图

|                                      手机首页                                       |                                        商品日期                                         |                                      设置                                       |
| :---------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------: |
| <img src="./docs/user/manual/images/01-手机-首页.png" width="240" alt="手机首页" /> | <img src="./docs/user/manual/images/02-手机-商品日期.png" width="240" alt="商品日期" /> | <img src="./docs/user/manual/images/12-手机-设置.png" width="240" alt="设置" /> |

|                                      桌面首页                                       |                                      桌面换算                                       |
| :---------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------: |
| <img src="./docs/user/manual/images/16-桌面-首页.png" width="560" alt="桌面首页" /> | <img src="./docs/user/manual/images/17-桌面-长度.png" width="560" alt="桌面换算" /> |

## 为什么叫「顺手」

用户不缺工具，缺的是把一件事一次做完。

- **顺手**：不用学、不用找。任一工具从打开到出结果 ≤ 3 步；无引导页、无强制弹窗；键鼠和触屏共用同一套流程。
- **大匣**：不是单个小工具，而是一只装得下工作、生活、休息三类工具的匣子；「大匣」与「大侠」同音，口令好记。

## 现在能用

| 模块         | 能做什么                                                                                                          | 入口            |
| ------------ | ----------------------------------------------------------------------------------------------------------------- | --------------- |
| **单位换算** | 重量、长度、面积、体积/容量、日期与时间、速度、电量、单价、数字量级、货币共 10 类；含担、吨水、碗/杯/勺等生活单位 | 首页 / 侧栏     |
| **商品日期** | 保质期与临期计算，理货、收货、下架清单                                                                            | 首页 / 侧栏     |
| **记事本**   | 随手记几笔，本地保存                                                                                              | 首页 / 侧栏     |
| **四套主题** | 护眼、深色、随系统、浅色；Logo 随主题换色                                                                         | 设置            |
| **数据备份** | 导出、导入、清空；桌面与网页同一套口径                                                                            | 设置 → 数据备份 |

图片压缩、格式转换、语言翻译、万年历、日期提醒等还在路上，首页标为「即将推出」，不提前放半成品。

## 下载

**安装包、校验和与更新说明只通过 GitHub Releases 发布，不上架任何应用商店或第三方下载站。**

| 平台           | 文件                                                                                                                                                                                                                                                    | 说明                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| **网页 / PWA** | [在线打开](https://gxdbg27writing-studio.github.io/shunshoudaxia/)                                                                                                                                                                                      | iPhone Safari / Android Chrome「添加到主屏幕」，不需要签名 |
| **Android**    | [`APK`](https://github.com/gxdbg27writing-studio/shunshoudaxia/releases/download/v1.0.4.5/ShunshouDaxia-1.0.4.apk)                                                                                                                                      | Android 6.0+；首次安装需允许「安装未知来源应用」           |
| **Windows**    | [`MSI`](https://github.com/gxdbg27writing-studio/shunshoudaxia/releases/download/v1.0.4.5/ShunshouDaxia_1.0.4_x64.msi) / [`便携版`](https://github.com/gxdbg27writing-studio/shunshoudaxia/releases/download/v1.0.4.5/ShunshouDaxia-1.0.4-portable.exe) | Windows 10/11 x64；MSI 安装，便携版解压即用                |
| **iOS**        | [未签名公测包](https://github.com/gxdbg27writing-studio/shunshoudaxia/releases/tag/v1.0.4-ios-unsigned-beta)                                                                                                                                            | 需 Sideloadly 自签，7 天有效；不是首发主包                 |
| **用户手册**   | [`PDF`](https://github.com/gxdbg27writing-studio/shunshoudaxia/releases/download/v1.0.4.5/ShunshouDaxia-manual-1.0.4.pdf)                                                                                                                               | 18 页 A4 横向图文手册，含安装、更新、清缓存与自诊附录      |
| **校验**       | [`SHA256SUMS.txt`](https://github.com/gxdbg27writing-studio/shunshoudaxia/releases/download/v1.0.4.5/SHA256SUMS.txt)                                                                                                                                    | 下载后先核对哈希，再安装                                   |

> 网盘、应用市场、第三方下载站里的「顺手大匣」都不是官方版本。官方入口只有本仓库的 Releases 和上面的 PWA 地址。

## 三条原则

1. **本地优先**：文件与内容默认不出设备。联网只有两种：你主动点「更新联网数据」拉汇率；后续智能识别/语音在你明确触发并确认后才发送必要内容，凭证只存本机。
2. **零负担**：免注册、零广告、零捆绑，装完 30 秒内可用。智能识别与语音是可选能力，不登录也能用全部本地工具。
3. **自研识别度**：不复制任何现有产品的视觉，自建 Token 体系与图标。

## 数据与隐私

**没有服务端数据库，也没有账号系统。**

- 桌面端：SQLite（`app.db` 非敏感 / `vault.db` 加密）+ 系统钥匙串。
- 网页端：浏览器本地存储（localStorage）；清站点数据即清空，不做跨设备同步。
- 卸载即删（你自己导出的备份文件除外）。
- 联网接口逐个开关、逐个降级；默认只接无需 key 的公开接口。

完整说明见 [隐私政策](./docs/user/隐私政策.md)、[用户协议](./docs/user/用户协议.md) 与 [第三方服务](./docs/user/第三方服务.md)。

## 快速开始（开发）

需要 **Node.js 20.19+ / 22.12+**（Vite 8 要求）。

```bash
git clone https://github.com/gxdbg27writing-studio/shunshoudaxia.git
cd shunshoudaxia
npm install
npm run dev          # 浏览器开发预览
npm run test         # 单元测试
npm run build        # 类型检查 + 生产构建
npm run test:ui      # 多尺寸 UI 回归（需本机 Chrome）
```

桌面壳用 Tauri 2；Android 用 Capacitor；PWA 由 GitHub Pages 从 `dev` 分支构建。打包与发版细节见 [构建与环境](./docs/dev/构建与环境.md)、[安卓 APK 打包](./docs/dev/安卓APK打包.md) 与 [版本与分支](./docs/dev/版本与分支.md)。

## 技术基线

`Vue 3.5` · `TypeScript` · `Vite` · `Pinia` · `vue-i18n` · `Tauri 2` · `Capacitor 7` · `SQLite` · `Rust oxipng/imagequant`

- 桌面：Tauri 2（Windows 首发，macOS / Linux 紧随）。
- Android：Capacitor 生成原生壳。
- 网页：同一套前端构建，GitHub Pages 托管，可离线安装。
- UI：100% 自研组件，不引入成品组件库。

## 路线图

- **1.0.5 候选**：P0 统一加载反馈已完成待验收（首屏品牌占位、慢路由骨架、联网/检查更新加载与重试）；P1 启动动画 Web 与 Android 10 真机完整播放已验收，农事提醒与语音输入 Web 与 Android 真机自动化通过（iOS 与真实语音识别待验）；原 P1 计算器/分时主题后置。
- **更远**：图片压缩、格式转换、PDF、批量处理、二维码、番茄钟、护眼提醒、白噪音等。
- **不做**：库存进销存、ERP、多店协同、需要自建服务端的功能，以及任何帮助欺骗考勤/伪装工作的功能。

完整排期见 [排期](./docs/product/排期.md)，设计决策见 [设计日志](./docs/product/设计日志.md)，文档入口见 [docs/README](./docs/README.md)，仓库级 Agent 规则见 [AGENTS.md](./AGENTS.md)。

## 参与贡献

- 发现 Bug 或有功能建议：先开 [Issue](https://github.com/gxdbg27writing-studio/shunshoudaxia/issues)，写清复现步骤、系统/版本、截图。
- 提交代码：从 `dev` 切 `feat/*`、`fix/*` 或 `docs/*` 分支，开 PR 回 `dev`；提交信息遵循 [Git 提交规范](./docs/dev/Git提交规范.md)。
- 贡献前请阅读 [CLA](./docs/legal/CLA.md) 与 [功能准入清单](./docs/dev/开发设计-v0.10.md)。

如果这个项目对你有用，点一个 **Star** 就是最实在的支持：

[![Star](https://img.shields.io/github/stars/gxdbg27writing-studio/shunshoudaxia?style=social)](https://github.com/gxdbg27writing-studio/shunshoudaxia/stargazers)

## 赞助

顺手大匣所有功能免费，不打赏也完全不影响使用。如果它帮你省了时间，可以请作者喝杯茶。

|                                   微信赞赏                                    |                                     支付宝                                      |
| :---------------------------------------------------------------------------: | :-----------------------------------------------------------------------------: |
| <img src="./assets/sponsor/wechat-reward.jpg" width="220" alt="微信赞赏码" /> | <img src="./assets/sponsor/alipay-reward.jpg" width="220" alt="支付宝收款码" /> |

## 许可

- 源代码：**GPL-3.0-or-later**，见 [LICENSE](./LICENSE)。
- 插件 SDK 与工具模板：MIT。
- 名称、Logo、图标与视觉资产：保留所有权利，不随代码许可授权，见 [TRADEMARK](./docs/legal/TRADEMARK.md)。

© 2026 顺手大匣 · SHUNSHOU DAXIA
