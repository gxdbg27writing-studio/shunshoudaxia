# 文档索引

先看当前版，再看开发文档；历史版本统一放 `docs/archive/`，不再混在根目录。

## 当前版本

- `docs/排期.md`：下一步做什么、什么状态
- `docs/交付记录.md`：各版本交付口径、本地留存与发布状态
- `docs/发布说明-1.0.4.md`：1.0.4 首发下载、安装与边界
- `docs/计划-1.0.4首发与PWA部署.md`：首发与 GitHub Pages 部署验收
- `docs/交付包说明-1.0.4.md`：1.0.4 安装包清单、校验和与验收结果
- `docs/计划-1.0.4.md`：1.0.4 范围、执行结果与遗留事项
- `docs/计划-iOS打包.md`：iOS IPA 的工程改造、macOS 构建、签名路径与验收
- `docs/iOS安装与签名.md`：未签名公测包的下载、Sideloadly 安装与 7 天签名说明
- `docs/网页与PWA.md`：PWA 在线地址、GitHub Pages 部署与离线策略
- `docs/修复计划-PWA手机端与设置加载.md`：手机 UI 判定、设置页加载、缓存与 README 热修记录
- `docs/需求文档.txt`：需求与验收口径，完成的条目在原文后标「（已完成）」
- `CHANGELOG.md`：版本级变化
- `docs/设计日志.md`：为什么这样设计，按决策编号追加
- `docs/日志设计.md`：设计日志、变更日志、操作记录、程序诊断日志的边界与预算

## 面向用户（进 App）

- `docs/user/`：用户协议、隐私政策、第三方服务与署名。构建期内联进 App，App 里看到的与这里逐字一致。
- `docs/user/用户使用手册-1.0.4.pdf`：当前版图文手册，独立交付，不随 App 内置。
- `docs/user/manual/`：手册 HTML 源、截图与生成脚本。

## 面向开发者（不进 App）

- `docs/开发设计-v0.10.md`：架构与模块设计基线（文件名保留历史版本号）
- `docs/代码规范.md`、`docs/代码规范落实.md`：代码规范与落实情况
- `docs/Git提交规范.md`、`docs/版本与分支.md`：分支、提交、发版
- `docs/构建与环境.md`、`docs/安卓APK打包.md`、`docs/移动端调试.md`：怎么跑起来、怎么打包
- `docs/存储设计.md`、`docs/数据备份与导入导出.md`、`docs/批量粘贴格式.md`：数据与格式
- `docs/界面导航.md`、`docs/图标资源.md`、`docs/字体与许可.md`、`docs/网页与PWA.md`：界面与素材
- `docs/发布与分发渠道.md`、`docs/商标与软著办理清单.md`：发布边界与权利事项
- `docs/spec/`：组件与视觉规范样本
- `docs/legal/`：LICENSE、CLA、COPYRIGHT、TRADEMARK 等权利文件（不进 App）

## 归档

`docs/archive/` 只放历史版本的计划、交付说明、旧 UI 审计与旧设计稿，作为追溯材料，不作为当前实现依据。

判断标准：一份文档如果要在 App 里展示，放 `docs/user/`；如果只是让人看懂怎么开发、怎么发版，留 `docs/` 根下；已经被新版本取代的，移入 `docs/archive/`。
