# 文档索引

两条线，别混：

## 面向用户（进 App）

- `docs/user/`：用户协议、隐私政策、第三方服务与署名。构建期内联进 App，App 里看到的与这里逐字一致。

## 面向开发者（不进 App）

- `docs/开发设计-v0.10.md`：架构与模块设计
- `docs/需求文档.txt`：需求与验收口径，完成的条目在原文后标「（已完成）」
- `docs/代码规范.md`、`docs/代码规范落实.md`：代码规范与落实情况
- `docs/Git提交规范.md`、`docs/版本与分支.md`：分支、提交、发版
- `docs/构建与环境.md`、`docs/安卓APK打包.md`、`docs/移动端调试.md`：怎么跑起来、怎么打包
- `docs/存储设计.md`、`docs/数据备份与导入导出.md`、`docs/批量粘贴格式.md`：数据与格式
- `docs/界面导航.md`、`docs/图标资源.md`、`docs/字体与许可.md`、`docs/网页与PWA.md`：界面与素材
- `docs/legal/`：LICENSE、CLA、COPYRIGHT、TRADEMARK 等权利文件（不进 App）

判断标准：一份文档如果要在 App 里展示，放 `docs/user/`；如果只是让人看懂怎么开发、怎么发版，留 `docs/` 根下。
