# 安卓 APK 打包与签名（0.1.0）

手机端不再走 PWA 安装，直接侧载 APK。实现方式是 Capacitor 7 把 `dist/` 塞进一个 Android WebView 壳，包名 `io.github.shunshoudaxia.app`。

## 结论速览

- 产物：`D:\下载\顺手大匣-0.1.0\顺手大匣-0.1.0.apk`，3.53 MB，**release 签名**，可直接侧载。
- 数据：与网页版同一套 `localStorage`（前缀 `ssdx.`），装在应用私有目录里，卸载即清空。
- 备份导出：写进应用缓存目录，再拉起系统分享面板，由用户选"保存到文件 / 微信 / 邮件"等去向。

## 工具链位置

| 用途 | 路径 |
| --- | --- |
| JDK 21 | `E:\DevWorkspace\tools\jdk\jdk-21` |
| Android SDK | `E:\DevWorkspace\tools\android-sdk`（platform-tools / platforms;android-35 / build-tools;35.0.0） |
| Gradle 缓存 | `E:\DevWorkspace\cache\gradle` |
| 签名库 | `android\keystore\ssdx-release.jks`（别名 `ssdx`，不入库） |
| 雷电 adb | `E:\leidian\LDPlayer9\adb.exe`，设备 `127.0.0.1:5555` |

每个新 shell 都要自带环境变量：

```powershell
$env:JAVA_HOME='E:\DevWorkspace\tools\jdk\jdk-21'
$env:ANDROID_HOME='E:\DevWorkspace\tools\android-sdk'
$env:Path="$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;" + $env:Path
$env:GRADLE_USER_HOME='E:\DevWorkspace\cache\gradle'
```

Gradle 走腾讯镜像（`android\gradle\wrapper\gradle-wrapper.properties`），依赖走阿里云镜像（`android\build.gradle` 的两处 repositories）。

## 出包：优先用脚本

```powershell
npm run release        # 网页 + APK + 桌面，全量
npm run release:fast   # 只出网页包 + APK（跳过桌面，约 1-2 分钟）
```

脚本 `scripts/build-release.ps1` 会先删旧产物再重建、校验签名、生成 SHA256 清单，并把正式包复制到 `D:\下载\顺手大匣-{版本}\`。细节见 `docs\dev\构建与环境.md` 的「正式发版」一节。

下面是脚本内部实际执行的手工步骤，排查问题时对照用。

## 手工出包四步

```powershell
cd E:\DevWorkspace\projects\shunshoudaxia
npm run build                      # 前端产物进 dist
npx cap sync android               # 拷进 android 工程，缺这步会打进旧 dist

cd android
./gradlew.bat assembleRelease --no-daemon
```

签名（未签名产物在 `android\app\build\outputs\apk\release\app-release-unsigned.apk`）：

```powershell
$bt='E:\DevWorkspace\tools\android-sdk\build-tools\35.0.0'
& "$bt\zipalign.exe" -p 4 app-release-unsigned.apk aligned.apk
& "$env:JAVA_HOME\bin\java.exe" -jar "$bt\lib\apksigner.jar" sign `
  --ks ..\android\keystore\ssdx-release.jks --ks-key-alias ssdx `
  --ks-pass pass:ssdx2026 --key-pass pass:ssdx2026 `
  --out 'D:\下载\顺手大匣-0.1.0\顺手大匣-0.1.0.apk' aligned.apk
& "$env:JAVA_HOME\bin\java.exe" -jar "$bt\lib\apksigner.jar" verify 'D:\下载\顺手大匣-0.1.0\顺手大匣-0.1.0.apk'
```

签名库密码目前是 `ssdx2026`。**这个 jks 一定要单独备份**，丢了就无法用同一签名覆盖升级，只能换包名重装。

## 装到手机

1. 手机允许"安装未知来源应用"。
2. 直接把 `顺手大匣-0.1.0.apk` 拷进手机点击安装，或用 `adb install -r`。
3. 首启为空清单，直接录第一条商品即可。

## 版本号

`android\app\build.gradle` 里 `versionName "0.1.0"`、`versionCode 1`。以后每次发版两个都要加，否则覆盖安装会失败。

## 与桌面/网页的差异

- 桌面 Tauri 版导出直接写系统下载目录并回传绝对路径；APK 版只能经分享面板落盘（安卓分区存储限制），页内提示"备份已生成，请在分享面板里选保存位置"。
- APK 内不注册 Service Worker、不显示 PWA 安装提示（原生壳里没意义），`install-hint.vue` 自动隐藏。
- 图标为传统图标（纸底圆角 + 靛蓝匣框 + 顺手），启动图用同款印章，`scripts\make-android-icons.ps1` 可重出。
