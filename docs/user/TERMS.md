# 使用条款 / Terms of Use

> 顺手大匣 / SHUNSHOU DAXIA
> 最后更新：2026-11-27　适用版本：0.1.0 及以上
> 本文为中文正文，末尾附英文要点。冲突时以中文为准。

---

## 1. 这是什么

顺手大匣是一个**免费、开源、无广告、不需要账号**的本地工具应用，覆盖 Windows / macOS / Linux / 网页 / Android / iOS（各端进度不同，以发布说明为准）。绝大多数功能在你的设备上直接完成，不上传文件、不建云端账号。

## 2. 许可与你的权利

- 源代码以 **GPL-3.0-or-later** 授权（见仓库根目录 `LICENSE`）。
- 插件 SDK 与工具模板以 **MIT** 授权。
- 名称「顺手大匣」、英文标识、Logo、图标与界面视觉**不在代码许可范围内**，属著作权人保留的商标与品牌资产（见 `TRADEMARK.md`）。
- 你可以自由使用、修改、分发源码；**修改后对外发布必须换名字、换图标**，并保留原作者署名。

## 3. 免费，但不是"有服务承诺"

本软件免费提供，**不附带任何服务等级承诺**：不保证不间断可用、不保证某个第三方接口长期存在、不保证跨版本数据格式不变。维护者会尽力修 bug，但没有义务在特定时间内响应。

## 4. 无担保与数据风险

- 软件按「现状」提供，不附带明示或默示担保（含适销性、特定用途适用性）。
- **你的数据存在你自己设备上**。硬盘损坏、误删、系统重装都会导致数据丢失，请自行备份重要内容（记事本、临期清单支持导出）。
- 因使用本软件造成的间接损失（含数据丢失、业务中断），在适用法律允许范围内不承担责任。

## 5. 你需要遵守的

1. 不将本软件用于违法用途，包括伪造材料、规避考勤、监控他人、侵犯他人隐私。
2. 不冒用本项目名称与图标发布改版（详见 `TRADEMARK.md` 的三步合规要求）。
3. 不将第三方接口的额度用于批量爬取、转售或其他违背其条款的用途。
4. 提交贡献需签署 `CLA.md`；未签署的贡献不予合并。

## 6. 第三方服务

天气、轻翻译、更新检查等能力调用公开接口，清单与条款见 `THIRD_PARTY_SERVICES.md`。这些服务由第三方提供：

- 其可用性、准确性与条款由第三方决定，本项目无法保证；
- 每个接口都可以在设置里单独关闭，关闭后该功能完全离线；
- 使用某个接口时，对应的最小必要数据会发给该第三方，具体字段在清单里逐项列出。

## 7. 内容与外部链接

菜谱等模块**只保存你粘贴的链接与你自己填写的标签**，不镜像、不缓存第三方平台的图文与视频；点击后跳转到原平台，内容与版权归原平台与创作者。

## 8. 提醒功能的边界

日期提醒依赖系统通知，只在应用运行时（桌面端为托盘存活时）生效。**本软件不做系统级闹钟服务**，应用退出后不再唤醒。权限未授予或系统拦截时，提醒可能不显示，应用会在下次打开时提示"有提醒未送达"。

## 9. 变更

条款随版本更新。重大变更会在版本说明与仓库 `CHANGELOG` 中标注；继续使用新版本即视为接受更新后的条款。

## 10. 适用法律与联系

本项目为开源个人项目，非经营性主体。条款解释适用中华人民共和国法律。问题请通过仓库 Issue 反馈；安全问题请按 `SECURITY.md` 私下报告。

## 11. 未成年人

本软件不收集个人信息，未成年人可在监护人指导下使用。涉及第三方接口的功能会向第三方发送最小必要数据，请监护人知悉。

---

## English Summary (non-binding)

This is a free, open-source, ad-free, account-free local toolbox. Source code is licensed under GPL-3.0-or-later; the plugin SDK and tool templates under MIT. The name, logos and visual assets are reserved trademark/brand assets and are not covered by the code license.

The software is provided "as is" without warranty of any kind. Your data lives on your own device — back it up yourself. Third-party public APIs (weather, light translation, update check) are listed in `THIRD_PARTY_SERVICES.md`; their availability and terms are controlled by their providers, and each integration can be disabled individually. Reminders rely on system notifications and only fire while the app is running; there is no system-level alarm service. Recipe modules store only links and user-entered tags, never mirrored third-party content.
