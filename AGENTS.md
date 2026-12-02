# AGENTS.md

本文件是「顺手大匣」仓库的 Agent 入口，只适用于本仓库。通用开发流程仍使用用户级 Skill `dev-efficiency-flywheel`，不把通用 Skill 复制进仓库。

## 开工先读

1. `README.md`：仓库入口、命令、版本与分发边界。
2. `docs/README.md`：文档索引与新文档落点。
3. `docs/dev/Agent协作规范.md`：仓库专用 Agent 规则。
4. `docs/product/排期.md` 与本轮 `docs/plans/<版本>/` 计划：当前范围、冻结线与验收口径。

## 硬规则

- 先计划后执行：计划写清范围、改动文件、验收标准、风险和明确不做的事；用户确认前不改代码。
- 需求先落仓库文档，完成时回写状态和验证结果。
- 仓库专用 skill、规范、检查清单必须放在本仓库；跨项目通用能力留在用户级 Skill，不复制进仓库。
- 凭据、AppSecret、签名私钥、Token 永不入库。
- `docs/` 根只允许 `README.md`；新文档按 `product / plans / dev / design / release / user / legal / archive` 归位。
- `dist/`、`release/`、`node_modules/` 不入库；交付物按版本目录归档。
- 图标只用真实图标资源，不用文字符号代替；UI 改动同时检查 320 / 390 / 1280 三档。
- 新增功能先核对 `docs/product/排期.md` 与冻结线，先说明对首发排期的影响，不默认插队。

## 验证

```powershell
npm run lint
npm run check:docs
npm run check:release
npm run verify
npm run test:ui   # 涉及 UI 时
```

## 发布

- 只走 GitHub Releases，全套资产同步上传；PWA 由 GitHub Pages 从 `dev` 分支构建，不上架应用商店。
- 发布前必须通过 `npm run check:release`；发布后跑 `npm run check:release:post -- -RunId <id>` 回填线上事实。
