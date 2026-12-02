# 顺手大匣 · Agent 协作规范

版本：v1.0（2026-12-02）
适用范围：在本仓库内工作的 Agent、自动化脚本和维护者。

## 一、归属边界

1. **只服务本仓库的规则必须入库**：仓库专用流程、检查清单、模板、Agent 规则放在本仓库版本控制内；根入口是 `AGENTS.md`，细则放 `docs/`。
2. **通用能力不复制进仓库**：跨项目复用的用户级 Skill（如 `dev-efficiency-flywheel`）留在全局 Skill 目录；仓库只记录本仓库特有的差异，不把通用 Skill 整包复制一份。
3. **专用 Skill 的落点**：以后若确需为本仓库新增 Agent Skill，放 `.agents/skills/<name>/SKILL.md`，并在 `AGENTS.md` 登记触发场景；不得放在 `E:\DevWorkspace\docs` 或临时目录里。
4. **凭据永不入库**：AppSecret、签名私钥、数据库密码、Token 只留本机密码库或系统凭据存储；仓库只提交 `.env.example` 之类的占位说明。
5. **外部通用规范不搬家**：`E:\DevWorkspace\docs\代码规范`、`git提交规范.md` 等跨项目文档继续留在工作区；本仓库只引用与自身相关的口径，不把别的项目规范复制进来。

## 二、开工前

1. 读 `README.md`、`docs/README.md`、`docs/product/排期.md`，确认当前版本、冻结线和本轮范围。
2. 读 `docs/dev/代码规范.md`、`docs/dev/Git提交规范.md`、`docs/dev/版本与分支.md`。
3. 查 `git status`、当前分支、最近提交；工作区不干净时先说明，不覆盖别人的改动。
4. 新需求先出计划，计划放 `docs/plans/<版本>/`，写清范围、改动文件、验收标准、风险和明确不做的事；用户确认前不改代码。

## 三、文档落点

- 当前产品事实：`docs/product/`，原地更新。
- 一次性计划：`docs/plans/<版本>/`；被下个版本取代后进 `docs/archive/`。
- 工程规范、架构、构建、调试：`docs/dev/`。
- 界面与视觉规范、模板：`docs/design/`。
- 发布流程与交付记录：`docs/release/`；单版本材料进 `docs/release/<版本>/`。
- 用户协议、隐私、手册：`docs/user/`，修改后必须跑构建和手册校验。
- `docs/` 根只允许 `README.md`；新增文档必须归入上述目录并更新索引。

## 四、验证门禁

按改动范围从小到大执行，不能只看功能，也要看 UI：

```powershell
npm run lint
npm run check:docs
npm run check:release
npm run verify        # vue-tsc + vitest + vite build
npm run test:ui       # 涉及 UI 时必须跑
```

- 人工复查发现的 bug，先补一条能失败的回归测试，再修到绿。
- UI 改动至少检查 320 / 390 / 1280 三档，键盘焦点和屏幕阅读器语义不能丢。
- 图标只用真实图标资源，不用文字符号代替。
- 构建产物 `dist/`、`release/`、`node_modules/` 不入库；交付物按版本目录归档。

## 五、发布与分发

1. 发布前必须通过 `npm run check:release`，版本号、锁文件、PWA `VERSION`/`BUILD`、README、CHANGELOG、发布说明、交付记录、排期、功能/需求文档和交付包说明逐项对齐。
2. 发布只走 GitHub Releases，全套资产同步上传；PWA 由 GitHub Pages 从 `dev` 分支构建，不上架任何应用商店。
3. 发布说明、交付包说明写清在线版版本、离线包/手册是否重出；PWA-only 热修必须写明豁免项。
4. 发布后跑 `npm run check:release:post -- -RunId <id>` 回填线上事实，不能只写“部署成功”。

## 六、禁止事项

- 不把凭据、密钥、签名库提交到仓库。
- 不把通用 Skill 或跨项目规范复制进本仓库。
- 不在 `docs/` 根下新增散装文档。
- 不用文字符号替代图标，不引入成品组件库。
- 不绕过 `check:docs` / `check:release` 发布，不用“待补”“TBD”占位。
