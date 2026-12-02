# 代码模板与写法约定（-17）

版本：v1.0（2026-11-29）
配套：`docs/dev/代码规范.md`（v1.0）、`docs/dev/Git提交规范.md`（v1.0）、`docs/design/spec/UI设计规范.md`。

## 一、目录职责

| 目录 | 放什么 | 不放什么 |
| --- | --- | --- |
| `src/pages/<名称>/index.vue` | 页面编排、表单、列表渲染 | 复用的视觉块、数据解析算法 |
| `src/ui/components/` | 通用组件（按钮、输入、状态点、空状态） | 业务字段、i18n 文案、路由跳转 |
| `src/ui/theme/` | 令牌、字号档、偏好读写 | 组件样式 |
| `src/core/` | 纯函数与算法（换算、日期、步进、问候、备份格式） | DOM、Vue、平台 API |
| `src/platform/` | 平台适配（Tauri / Capacitor / Web、存储、外链、更新检查） | 业务规则 |
| `src/i18n/` | 中英文案 | 逻辑 |
| `docs/` | 规范、模板、用户文档 | 会被打包进 App 的资源 |
| `docs/design/spec/` | 视觉规范与组件样本站 | 正式包可见的页面 |

## 二、命名

- 文件与目录：`kebab-case`（`step-field.vue`、`app-meta.ts`）；文档用中文名。
- 组件：模板里 `PascalCase`（`StepField`），注册名 `kebab-case`（`'step-field'`）。
- 变量/函数：`camelCase`；类型/接口：`PascalCase`；常量：`UPPER_SNAKE_CASE`。
- 布尔：`is` / `has` / `can` 开头（`isTopLevel`、`hasConsented`、`canBack`）。
- 事件：`onXxx` 处理函数，`emit('update:modelValue')` 抛状态。

## 三、注释

- 文件头必须有块注释：这一段做什么、为什么这么写（尤其是绕过某个坑的原因，如 `el.value=''`）。
- 函数注释只写「为什么」，不复述代码。
- 需求条目号写在注释里，如 `// 需求 -22：日期文字 + 日历双模式`，方便回溯。
- 不写 `// TODO` 不留尾巴；确实未完成的写成 `// 待办：xxx（批次）` 并在需求文档里有对应条目。

## 四、静态数据

- 内置常量表（单位、步长、问候时段）放 `src/core/`，导出为 `const`，并配单测。
- 不进 i18n 的数据（如单位 key）保持英文标识；展示文案走 i18n。
- 大于 50 行的静态表单独成文件（如 `src/core/convert/units.ts`），不塞进页面。

## 五、模板文件

- `docs/design/templates/页面模板.vue`：新页面的骨架（标题、卡片、表单、空状态、样式只用令牌）。
- `docs/design/templates/组件模板.vue`：新组件的骨架（`modelValue` 双向绑定、`aria-label`、两种尺寸、图标走 `UiIcon`）。
- 复制后改名即可用，模板本身不参与构建、不参与 lint。

## 六、提交与校验

- 提交信息格式：`类型(范围): 说明`，类型限定 `feat|fix|refactor|docs|style|test|chore|perf|build|ci`。
- 例：`feat(shelf): 日期输入双模式、多格式解析、商品表格四档状态`。
- 提交前自动跑：ESLint（零警告）+ Prettier（自动格式化）+ commitlint 校验标题格式。
- 单测不进 pre-commit（太慢），用一个统一入口：

```powershell
npm run verify   # typecheck + 单测 + build
```

## 七、新增页面/组件的检查单

1. 有没有写死色值/字号/圆角？→ 改成变量。
2. 文案有没有硬编码中文？→ 进 i18n，中英各一条。
3. 图标是不是 SVG？→ 是文字符号就换 `UiIcon`。
4. 手机宽度下会不会横向滚动？→ 用 `minmax(0, 1fr)`，别用固定 px 列宽。
5. 空数据、加载中、出错三种状态都覆盖了吗？
6. `npm run verify` 过了吗？提交信息合格式吗？
