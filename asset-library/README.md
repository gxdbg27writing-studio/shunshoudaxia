# asset-library

放图标、图片、设计稿、音效这类原始素材。**这里只存源文件，不存构建产物**——构建用的图标仍以 `assets/app-icon.png` 为准，脚本 `scripts/make-icon.ps1`、`make-pwa-icons.ps1`、`make-android-icons.ps1` 都从那里取。

## 目录约定

按代码规范，目录与文件名一律**全小写 kebab / 小写单词**，不出现中文、空格和大写。

```
asset-library/
├─ icons/
│  ├─ app-icon/          app-icon-1024、A/B/C/D 方案对照、预览图
│  └─ nav/
│     ├─ mobile-bottom/  home / home-green / setting / setting-green
│     └─ mobile-top/     white-home / white-return
├─ screenshots/
│  └─ 0.1.0/             各版本界面截图：桌面 pc-nav-*、网页手机 m-nav-*、APK apk-*
└─ audio/                scan.mp3（留给后续扫码功能）
```

新版本截图放 `screenshots/0.2.0/` 这样的新文件夹，不要往旧版本里掺。新图标进 `icons/app-icon/`，命名带用途和尺寸，比如 `app-icon-1024.png`、`ic-launcher-foreground-432.png`。

## 已知对应关系

| 素材                                                | 用在哪                                                      |
| --------------------------------------------------- | ----------------------------------------------------------- |
| `icons/app-icon/app-icon-1024.png`                  | 桌面/PWA/安卓三端图标的源，等同 `assets/app-icon.png`       |
| `icons/nav/mobile-bottom/home*.png`、`setting*.png` | 早期手机端底栏图标稿（现在底栏改成文字 + 印章，未落地使用） |
| `icons/nav/mobile-top/white-*.png`                  | 早期深色顶栏的白色图标稿（同上，未落地）                    |
| `audio/scan.mp3`                                    | 尚未使用，等扫码录入功能                                    |

## 注意

- 截图原文件同时留在交付目录 `D:\下载\顺手大匣-0.1.0\`，这里存的是归档副本；改界面后记得同步更新。
- 素材多为二进制，改动会在版本库里留下体积，提交前先确认没有被代码引用。
