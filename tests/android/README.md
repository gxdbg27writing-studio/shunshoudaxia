# Android 真机验收

`native-acceptance.mjs` 用 ADB + Capacitor WebView CDP 驱动已安装的测试包，覆盖首次同意、农事建计划、完成节点、安全间隔、测试通知、精确闹钟、定时农事通知、语音原生桥、关于页版本、冷启动持久化和崩溃日志。

## 前置

- Android 设备开启 USB 调试并授权本机；默认取第一台在线设备，也可用 `ANDROID_SERIAL` 指定。
- 已安装 debug 测试包 `io.github.shunshoudaxia.app.p1test`（与正式包 `io.github.shunshoudaxia.app` 独立，不会覆盖正式版数据）。
- Node 22+（脚本使用内置 WebSocket）；`adb` 可在 `PATH`，或通过 `ADB` / `ANDROID_HOME` 指定。

## 构建并安装测试包

```powershell
$env:JAVA_HOME='E:\DevWorkspace\tools\jdk\jdk-21'
$env:ANDROID_HOME='E:\DevWorkspace\tools\android-sdk'
npx cap sync android
.\android\gradlew.bat -p android assembleDebug
$env:ADB='E:\DevWorkspace\tools\android-sdk\platform-tools\adb.exe'
& $env:ADB -s <serial> install -r .\android\app\build\outputs\apk\debug\app-debug.apk
```

测试包 `applicationId` 为 `io.github.shunshoudaxia.app.p1test`，版本名 `1.0.4-p1test`；桌面名称在 debug 构建中显示为「顺手大匣 P1测试」。华为等厂商安装器可能要求两次「继续安装」确认。

## 运行

```powershell
$env:ADB='E:\DevWorkspace\tools\android-sdk\platform-tools\adb.exe'
$env:ANDROID_SERIAL='YXDBB20B18205173'
$env:SSXD_ANDROID_SHOT_DIR='D:\下载\顺手大匣-1.0.5Android测试-20261202\screenshots'
npm run test:android
```

脚本默认会 `pm clear` 测试包数据、授予录音权限、冷启动应用，再建立固定测试计划；定时通知用例会把「查苗补苗」节点设为当天，并等待通知到点。完整跑一轮约 4 分钟。

可选环境变量：

| 变量 | 默认 | 作用 |
| --- | --- | --- |
| `ANDROID_SERIAL` | 第一台在线设备 | 指定设备序列号 |
| `ANDROID_APP_ID` | `io.github.shunshoudaxia.app.p1test` | 指定被测包名 |
| `ANDROID_CDP_PORT` | `9333` | WebView DevTools 转发端口 |
| `SSXD_ANDROID_SHOT_DIR` | `tests/android/.artifacts` | 截图与 JSON 报告目录 |
| `SSXD_ANDROID_SKIP_RESET` | 未设置 | 设为 `1` 跳过 `pm clear`，保留现有数据 |
| `SSXD_ANDROID_WAIT_MS` | `240000` | 定时通知等待上限（毫秒） |

## 产物

- `native-acceptance.json`：设备、包名、版本、16 项检查结果、通知记录、定时目标时间。
- `NN-*.png`：关键步骤截图；失败时会额外留下 `failure-*.png`。

## 已知边界

- 语音用例只验证原生插件可用、录音权限已授予和输入入口存在；不注入音频，不验证普通话识别成功链路。
- 通知动作只断言系统记录的动作数量与名称；不自动点击通知动作。
- CSV 分享面板未纳入自动断言。
