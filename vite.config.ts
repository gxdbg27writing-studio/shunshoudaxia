import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
// @ts-expect-error type error without @types/node package
import process from "node:process";
const host = process.env.TAURI_DEV_HOST;

export default defineConfig(() => ({
  base: "./",
  plugins: [vue()],

  clearScreen: false,

  build: {
    // 目标放到较老的安卓 WebView（Chrome 87）：
    // 否则 lightningcss 会把媒体查询压成 width>=44rem 的 Level 4 区间写法，
    // 老 WebView 不认识，整条媒体查询直接失效（表现为桌面栏和手机栏同时乱套）
    cssTarget: 'chrome87',
  },
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
    watch: { ignored: ["**/src-tauri/**"] },
  },

  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
}));
