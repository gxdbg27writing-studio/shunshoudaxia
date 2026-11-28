# 顺手大匣 · Git 提交规范

版本：v1.0（2026-11-29）
适用范围：`meng5536/shunshoudaxia` 全部提交与推送。
配套文件：`docs/代码规范.md`（代码怎么写）、`docs/版本与分支.md`（发版流程）。本文件只管「怎么分分支、怎么写提交、怎么推」。

---

## 一、分支模型

| 分支 | 角色 | 谁能进来 | 生命周期 |
| --- | --- | --- | --- |
| `dev` | 开发主线，日常提交都落这里 | 功能 / 修复提交直接提，文档分支合进来 | 长期存在，不删 |
| `main` | 发布主干，只放「可对外发版」的树 | **只接受从 `dev` 整体合并**，不在上面写功能提交 | 长期存在，每次发版打 tag |
| `docs/<主题>` | 纯文档 / 规范 / 说明类改动 | 从 `dev` 切出，写完合回 `dev` | 合完即删 |
| `fix/<主题>` | 需要多人交接或跨天的修补 | 可选；单点小修直接提 `dev` 也行 | 合完即删 |

规则：

1. **首版先走 `dev`**。0.1.0 阶段 `dev` 是唯一开发入口，功能没验收完不进 `main`。
2. **`dev` 稳定后才准进 `main`**。进 `main` 的动作就是一次发布：合并 → 打 tag → 推。
3. **`main` 上永远不要出现「改了一行又没发版」的提交**。要改就回 `dev` 改，等下一个版本一起发。
4. 分支命名全小写 + 中划线，中文主题也写成 `docs/代码规范`、`fix/顶栏配色` 这种形式即可，不要用 `tmp`、`test1`、`new`。

### 规范 / 文档类改动必须走分支提交

凡是只动 `docs/`、`README.md`、`.gitattributes` 这类「规范与说明」的改动，**都要新开 `docs/*` 分支提交，再合回 `dev`**，不直接往 `dev` 上堆。理由：规范是长期引用的东西，单独成一支，改了什么、什么时候改的，用一条合并记录就能查清；也避免和功能提交缠在一起、回滚功能时把文档一起带走。

标准动作（本仓库已按这个跑过一次）：

```bash
git switch -c docs/代码规范          # 从 dev 切出
git add docs/代码规范.md
git commit -m "docs(规范): 新增代码规范 v1.0（分层/命名/组件/样式/i18n/存储/测试/分支）"
git switch dev
git merge --ff-only docs/代码规范      # 无分叉时快进，历史保持一条线
git push origin dev
git branch -d docs/代码规范            # 本地分支清掉
```

要点：**先切分支、再写文件、最后才合并**。合回 `dev` 用 `--ff-only`，失败说明 `dev` 期间有新提交，先 `git fetch && git rebase dev` 再合，不要用 `-f` 硬来。

---

## 二、提交信息格式

```
类型(范围): 说明
```

- **类型**：小写，限下列 7 种，不用别的词。
- **范围**：中文或英文短词，写清改的是哪一块，与仓库目录对得上（`安卓`、`界面`、`布局`、`换算`、`仓库`、`规范`、`构建`）。不确定就不写范围，别硬编一个。
- **说明**：中文，一句话讲结果，不加句号，不超过 50 字。要讲「改完是什么样」，不是「我做了什么动作」。

### 允许的类型

| 类型 | 用于 | 例 |
| --- | --- | --- |
| `feat` | 新增功能、新增页面、新增组件 | `feat(换算): 增加单价反向换算（元/斤 ↔ 元/公斤）` |
| `fix` | 修 bug、修视觉错位、修溢出 | `fix(安卓): 状态栏与顶栏之间的纸色夹层，补 android:background` |
| `docs` | 只动文档、注释性说明 | `docs(界面): 补记窄屏放大字号下栅格列必须用 minmax(0,1fr)` |
| `style` | 纯样式/格式，不改行为 | `style(界面): 统一卡片圆角为 --radius-m` |
| `refactor` | 重构，行为不变 | `refactor(存储): kv 的 JSON 序列化收进一处` |
| `test` | 只加/改用例 | `test(换算): 补市制单位的边界用例` |
| `chore` | 构建、脚本、依赖、仓库杂务 | `chore(构建): build-tools 升到 35.0.0` |

`fix` 和 `style` 的界线：**改完用户看到的颜色/间距/位置算 style 还是 fix？** 如果是「本来不对、现在对了」（比如溢出、夹层、错位）就是 `fix`；如果是「本来没错、只是调好看」就是 `style`。

### 正例 / 反例

```
✅ fix(安卓): 顶部改为纸色浅导航，状态栏同色 + 1px 分割线
✅ docs(仓库): 补版本与分支规范（dev 开发主线 / main 发布主干 / docs 分支）
✅ feat(布局): 滚动容器重构 + 表单宽度溢出修复 + 系统状态栏同色

❌ update
❌ 修改了一下
❌ fix bug
❌ 改了很多东西：顶栏、图标、文档、版本号
```

一次提交只做一件事。如果说明里出现「顺便」「另外」「以及」，基本就该拆成两条。

### 需要写正文的时候

标题装不下「为什么改、影响面、怎么验的」，就在标题下空一行写正文（每条一行，`-` 开头），末尾可选写 `Refs`：

```bash
git commit -m "fix(安卓): 顶部改为纸色浅导航，去深色大块" -m "- 顶栏底色改 var(--c-bg)，底部压 1px --c-line
- 胶囊改白底细边框，图标换 UiIcon
- styles.xml 状态栏改纸色 + windowLightStatusBar=true
- 验证：真机 YXDBB20B18205173 装机，像素采样状态栏到标题栏全为 #F7F4EC"
```

正文里**不要写「我」「我们」**，写事实。涉及真机验证的，把设备、采样结果、截图目录写进去，后面查问题时能直接对上。

---

## 三、原子提交

一个提交 = 一个可独立回滚的改动。判断标准：

- 只回滚这一条，项目还能构建、测试还能过吗？能，就是原子的。
- 「改功能 + 改文档 + 升版本号」不要混在一条。版本号跟发版走，文档走文档分支。
- 提交前 `git status` 看一遍：`release/`、`node_modules/`、`*.db`、`*.jks` 这些都在 `.gitignore` 里，如果出现在待提交列表，说明规则被破坏了，先查原因再提交，别用 `git add -A` 一把梭。

推荐：`git add <具体文件>`，逐个确认。

---

## 四、换行与二进制

`.gitattributes` 已统一：源码 `* text=auto eol=lf`，`.ps1`/`.bat` 用 `eol=crlf`（Windows 脚本必须 CRLF），图片/字体/压缩包/安装包标记 `binary`。

- 提交时出现 `warning: CRLF will be replaced by LF` 属正常，仓库里存 LF、工作区按需转换，**不要为了消警告改 `.gitattributes`**。
- 新增二进制类型（比如以后加 `.mp4`、`.webm`），在 `.gitattributes` 补一行 `binary`，别让它被当文本 diff。
- 不改 `.gitattributes` 的既有规则；确实要改，走 `docs/*` 分支并在提交里说明原因。

---

## 五、推送与合并

```bash
# 日常
git add <文件>
git commit -m "fix(界面): ..."
git push origin dev

# 发布：dev → main
git switch dev && git pull --ff-only
git switch main
git merge --no-ff dev -m "release(0.1.0): dev 合入 main"
git tag -a v0.1.0 -m "顺手大匣 0.1.0 · 三端首版"
git push origin main --tags
```

规则：

1. **只推 `dev` 日常提交**；`main` 只在发布时推。
2. 发布合并用 `--no-ff`，保留「这次发布包含哪些提交」的合并点；日常文档/修复合 `dev` 用 `--ff-only`，历史保持直线。
3. tag 命名 `v<主版本>.<次版本>.<修订>`（`v0.1.0`），用附注 tag（`-a`），消息写版本号 + 一句范围。**tag 只打在 `main` 上**。
4. 禁止 `git push --force` 到 `dev` / `main`。确实要改已推送的提交，先确认没有别人基于它工作，再单独说明。
5. 网络抽风（`Connection reset`、`Failed to connect`）是 GitHub 443 的老问题，重试即可；重试前先 `git fetch` 确认远端有没有收到，**不要盲目再推一次**。
6. 凭据走 Windows 凭据管理器（`credential.helper=manager`），不把 token 写进 remote URL，不提交任何密钥；`android/keystore/`、`*.jks` 已在忽略列表里。

---

## 六、版本号与 tag 的对应

| 位置 | 值 | 什么时候改 |
| --- | --- | --- |
| `package.json` `version` | `0.1.0` | 发版前，与下面两处一起改 |
| `src-tauri/tauri.conf.json` `version` | `0.1.0` | 同上 |
| `android/app/build.gradle` `versionName` / `versionCode` | `0.1.0` / 递增整数 | 同上，`versionCode` 每次发版必须加 1 |
| `public/sw.js` `VERSION` | `0.1.0.14` | **每轮改动都递增**，不用等发版 |
| git tag | `v0.1.0` | 只在 `main` 上打 |

三处版本号不一致，或 `sw.js` 没递增，等于用户装了新版还在看旧缓存界面 —— 这是发版级事故，提交前必查。

---

## 七、禁止事项

- 提交 `release/`、`dist/`、`node_modules/`、`src-tauri/target/`、`*.db`、`*.jks`、`.env`。
- 提交信息写 `update`、`fix`、`1`、`test`、`asdf`，或用英文半句中文半句。
- 一条提交跨多个不相关主题（顶栏 + 图标 + 文档 + 版号）。
- 在 `main` 上直接改代码、直接 `git commit`。
- `git commit --amend` 改**已推送**的提交（会把别人的历史打乱）。
- 用 `--no-verify` 跳过检查。
- 把 token / keystore 口令写进任何被跟踪的文件（本项目口令只存在于本机签名命令里）。

---

## 八、提交前自检

- [ ] 当前分支对不对（日常 `dev`，文档 `docs/*`，绝不在 `main` 上改）
- [ ] `git status` 里的文件都是本次要提交的，没有产物、没有数据库、没有签名库
- [ ] 提交信息符合 `类型(范围): 说明`，一句话讲结果，≤ 50 字
- [ ] 只做了一件事，能独立回滚
- [ ] `npm test`、`npm run build` 通过（动过 `core/` 必跑测试）
- [ ] 动过手机端：真机装过、截图留档
- [ ] 动过文案：中英双语都补了
- [ ] 发版提交：三处版本号一致、`sw.js` 已递增

---

## 九、速查

```bash
git switch -c docs/<主题>        # 文档/规范分支
git switch -c fix/<主题>         # 需要交接的修补
git log --oneline -8             # 看最近提交风格
git status --short               # 提交前必看
git push origin dev              # 日常推
git merge --ff-only docs/<主题>   # 文档合回 dev
git tag -a v0.1.0 -m "顺手大匣 0.1.0"   # 只在 main
```
