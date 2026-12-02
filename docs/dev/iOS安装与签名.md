# iOS 未签名公测包安装说明

本项目的 iOS 包是**未签名 IPA**，不是 App Store / TestFlight 安装包，也不能直接双击安装。它只适合愿意自己用 Apple ID 重签的测试者。

## 下载

从 GitHub Releases 下载：

- `ShunshouDaxia-{版本}-unsigned-beta.ipa`
- 同名 `.sha256`
- `SHA256SUMS.txt`

先核对 SHA-256；对不上就不要安装。

> GitHub Release 资产用 ASCII 名 `ShunshouDaxia-{版本}-unsigned-beta.ipa`，避免 CI 上传时被截断；本地交付目录可另存为中文名 `顺手大匣-{版本}-未签名公测.ipa`，两者内容相同。

## 安装方式：Sideloadly（Windows / macOS）

1. 在电脑安装 [Sideloadly](https://sideloadly.io/)。
2. 用数据线连接 iPhone，解锁并点「信任此电脑」。
3. 把 IPA 拖进 Sideloadly，Apple ID 填自己的账号。
4. 点 Start；首次会要求输入 Apple ID 密码/双重认证。
5. 安装完成后，在 iPhone「设置 → 通用 → VPN 与设备管理」信任对应开发者描述文件。
6. iOS 16 及以上如提示「开发者模式」，到「设置 → 隐私与安全性 → 开发者模式」打开，重启后再打开应用。

## 签名有效期

- 免费 Apple ID：**7 天**，到期应用打不开，需要重新签名；同一账号最多 3 个自签应用。
- 付费 Apple Developer 账号：可签 Ad Hoc，有效期一年，但需要把目标设备 UDID 登记到开发者后台；本项目当前不提供 Ad Hoc 包。

## 数据

- 应用数据只存在 iPhone 本机，不上传服务器。
- 重新签名覆盖安装通常保留数据；卸载会删除本机数据，先导出备份再卸载。

## 已知边界

- 未签名包不能给普通用户「一键安装」，也不进 App Store / TestFlight。
- 不提供企业证书、共享签名或代签服务。
- 如果 IPA 无法安装，先检查 iOS 版本（最低 iOS 14）、开发者模式、设备信任和签名是否过期。
