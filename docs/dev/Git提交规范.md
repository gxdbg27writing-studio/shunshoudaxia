# 顺手大匣 · Git 提交规范

版本：v1.0（2026-11-29）
适用范围：`gxdbg27writing-studio/shunshoudaxia` 全部提交与推送。
配套文件：`docs/dev/代码规范.md`（代码怎么写）、`docs/dev/版本与分支.md`（发版流程）。本文件只管「怎么分分支、怎么写提交、怎么推」。

---

## 一、分支模型

| 分支 | 角色 | 谁能进来 | 生命周期 |
| --- | --- | --- | --- |
| `dev` | 开发主线，日常开发都落这里 | **只接受 PR 合入**，由仓库所有者（`gxdbg27writing-studio`）批准；所有者本人有 bypass，可应急直推 | 长期存在，不删 |
| `main` | 发布主干，只放「可对外发版」的树 | **只接受从 `dev` 来的 PR**，所有者批准 + 打 tag，不在上面写功能提交 | 长期存在，每次发版打 tag |
| `feat/<主题>` | 功能开发 | 协作者从 `dev` 切出，写完开 PR 回 `dev` | PR 合并后删 |
| `docs/<主题>` | 纯文档 / 规范 / 说明类改动 | 同上，走 PR 回 `dev` | 合完即删 |
| `fix/<主题>` | 需要交接或跨天的修补 | 同上，走 PR 回 `dev` | 合完即删 |

规则：

1. **首版先走 `dev`**。0.1.0 阶段 `dev` 是唯一开发入口，功能没验收完不进 `main`。
2. **`dev` 稳定后才准进 `main`**。进 `main` 的动作就是一次发布：PR → 批准 → 合并 → 打 tag → 推。
3. **`main` 上永远不要出现「改了一行又没发版」的提交**。要改就回 `dev` 改，等下一个版本一起发。
4. 分支命名全小写 + 中划线，中文主题也写成 `docs/代码规范`、`fix/顶栏配色` 这种形式即可，不要用 `tmp`、`test1`、`new`。
5. **`dev` / `main` 都不许直推**（所有者 bypass 除外）。协作者只能把改动推到自己的 `feat/*`、`docs/*`、`fix/*` 分支，然后开 PR 等批。

### 远端权限与审核（已开启的规则集）

仓库 `gxdbg27writing-studio/shunshoudaxia` 上有两个 Ruleset，都处于 `active`：

| 规则集 | 目标 | 规则 |
| --- | --- | --- |
| `dev`（id 28288083） | `refs/heads/dev` | 禁止删除分支、禁止非快进推送（禁强推）、**必须走 PR**：至少 1 个批准、推送后旧批准作废、需解决全部讨论串 |
| `main`（id 28307930） | `refs/heads/main` | 同上 |

- **只有仓库所有者 `gxdbg27writing-studio` 能批、能合**。协作者加进来时给 **Write** 角色（不要给 Admin / Maintain，那两个能改规则）；Write 角色只能推自己的分支、开 PR，PR 必须拿到 1 个批准才能合 —— 而 GitHub 不允许自己批自己的 PR，所以协作者无法自行合并。
- **所有者本人是 `bypass_actors`（mode: always）**。这是有意留的：单人仓库如果强制「1 个批准」，所有者自己的 PR 没人能批，会把自己锁死。所以自己的改动可以直接合 / 应急直推，别人的改动一律要你点批准。
- 改规则只在 GitHub 网页 `Settings → Rules → Rulesets` 操作，改完同步更新本表。

### 协作者的标准动作

```bash
git switch -c feat/单位换算加强   # 从最新 dev 切出
# ... 改代码、提交 ...
git push -u origin feat/单位换算加强
# 然后到 GitHub 开 PR：base = dev，等所有者批准后由所有者合并
```

PR 里要写清：改了什么、为什么、怎么验的（真机截图 / 测试结果）。批准前所有者会先看这三项。

### 规范 / 文档类改动必须走分支提交

凡是只动 `docs/`、`README.md`、`.gitattributes` 这类「规范与说明」的改动，**都要新开 `docs/*` 分支提交，再合回 `dev`**，不直接往 `dev` 上堆。理由：规范是长期引用的东西，单独成一支，改了什么、什么时候改的，用一条合并记录就能查清；也避免和功能提交缠在一起、回滚功能时把文档一起带走。

标准动作（本仓库已按这个跑过一次）：

```bash
git switch -c docs/代码规范          # 从 dev 切出
git add docs/dev/代码规范.md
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

因为 `dev` / `main` 都开了「必须走 PR」，日常分支不能直推（所有者 bypass 除外）。分两种情况操作：

```bash
# 协作者：推自己的分支 + 开 PR
git push -u origin feat/<主题>     # PR base=dev，等所有者批准后由所有者合并

# 所有者自己开发：本地提交后直接合入 dev 也可（bypass），或演练一遍审核走 PR
git switch dev && git pull --ff-only
git merge --ff-only feat/<主题>
git push origin dev

# 发布：dev → main（建议走 PR，批准后合并，再打 tag）
git switch dev && git pull --ff-only
git tag -a v0.1.0 -m "顺手大匣 0.1.0 · 三端首版"
git push origin v0.1.0
```

发布 PR 由 `dev` 指向 `main`，标题写 `release(<版本>): dev 合入 main`，正文列出本次含哪些提交与产物；批准合并后再在 `main` 上打 tag。

规则：

1. **`dev` 只收 PR**（本人 bypass 可直接合）；`main` 只在发布时通过 PR 从 `dev` 进来，tag 打在 `main` 上。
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


