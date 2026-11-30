import { createRouter, createWebHashHistory } from 'vue-router';
import HomePage from '../pages/home/index.vue';
import WelcomePage from '../pages/welcome/index.vue';

// 除首页与同意页外一律按需加载：首屏只带必要代码，工具页点开才拉（需求 -18）
const ShelfPage = () => import('../pages/shelf/index.vue');
const ConvertPage = () => import('../pages/convert/index.vue');
const NotesPage = () => import('../pages/notes/index.vue');
const DatePage = () => import('../pages/date/index.vue');
const SettingsPage = () => import('../pages/settings/index.vue');
const AppearancePage = () => import('../pages/appearance/index.vue');
const DataPage = () => import('../pages/data/index.vue');
const NetworkPage = () => import('../pages/network/index.vue');
const GuidePage = () => import('../pages/guide/index.vue');
const RecordsPage = () => import('../pages/records/index.vue');
const FeedbackPage = () => import('../pages/feedback/index.vue');
const AboutPage = () => import('../pages/about/index.vue');
const LegalPage = () => import('../pages/legal/index.vue');
const SpecPage = () => import('../pages/spec/index.vue');
import { hasConsented } from './consent';

/** 规范对照页只在开发态挂进来，正式包不留这个路由（需求 -28） */
const SPEC_ON = Boolean(import.meta.env.DEV);

/** 未同意协议前可以去的页面：同意页本身，以及它引用的两份条款 */
const CONSENT_FREE = new Set(['welcome', 'terms', 'privacy', 'third']);

export const router = createRouter({
  // 哈希路由：Tauri、GitHub Pages 子路径、直接开本地文件都能跑
  history: createWebHashHistory(),
  routes: [
    { path: '/welcome', name: 'welcome', component: WelcomePage, meta: { bare: true } },
    { path: '/', name: 'home', component: HomePage },
    { path: '/shelf', name: 'shelf', component: ShelfPage },
    { path: '/convert', name: 'convert', component: ConvertPage },
    { path: '/date', name: 'date', component: DatePage },
    { path: '/notes', name: 'notes', component: NotesPage },
    { path: '/settings', name: 'settings', component: SettingsPage },
    { path: '/settings/appearance', name: 'appearance', component: AppearancePage },
    { path: '/settings/data', name: 'data', component: DataPage },
    { path: '/settings/network', name: 'network', component: NetworkPage },
    { path: '/records', name: 'records', component: RecordsPage },
    { path: '/feedback', name: 'feedback', component: FeedbackPage },
    { path: '/guide', name: 'guide', component: GuidePage },
    { path: '/about', name: 'about', component: AboutPage },
    // 三份条款共用一个渲染页，靠路由名选正文
    { path: '/terms', name: 'terms', component: LegalPage },
    { path: '/privacy', name: 'privacy', component: LegalPage },
    { path: '/third', name: 'third', component: LegalPage },
    // 开发态才有：组件与视觉规范对照
    ...(SPEC_ON ? [{ path: '/spec', name: 'spec', component: SpecPage }] : []),
    // 旧链接（数据备份曾单独一页）不留死链
    { path: '/data', redirect: '/settings/data' },
    // 手输错路径：一律回首页，不留在白屏
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

/**
 * 首启协议闸门：没同意过的一律先落到同意页。
 * 条款页放行，否则用户点「看协议」会被弹回自己。
 */
router.beforeEach((to) => {
  if (hasConsented()) return true;
  if (CONSENT_FREE.has(String(to.name))) return true;
  return { name: 'welcome' };
});
