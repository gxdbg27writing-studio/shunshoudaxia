import { createRouter, createWebHashHistory } from 'vue-router';
import HomePage from '../pages/home/index.vue';
import ShelfPage from '../pages/shelf/index.vue';
import ConvertPage from '../pages/convert/index.vue';
import NotesPage from '../pages/notes/index.vue';
import SettingsPage from '../pages/settings/index.vue';

export const router = createRouter({
  // 哈希路由：Tauri、GitHub Pages 子路径、直接开本地文件都能跑
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/shelf', name: 'shelf', component: ShelfPage },
    { path: '/convert', name: 'convert', component: ConvertPage },
    { path: '/notes', name: 'notes', component: NotesPage },
    { path: '/settings', name: 'settings', component: SettingsPage },
    // 旧链接（数据备份曾单独一页）不留死链
    { path: '/data', redirect: '/settings' },
    // 手输错路径：一律回首页，不留在白屏
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});
