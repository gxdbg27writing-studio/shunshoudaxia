import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.shunshoudaxia.app',
  appName: '顺手大匣',
  webDir: 'dist',
  android: {
    // 目标 SDK 35 在 Android 15 上强制边到边，系统手势条会压在底栏上把点击吃掉；
    // 这里让原生层给 WebView 留出系统栏边距，底栏和顶栏都拿得到真实可点区域。
    adjustMarginsForEdgeToEdge: 'force',
  },
};

export default config;



