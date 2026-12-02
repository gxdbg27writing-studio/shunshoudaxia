/**
 * 导航与页面标题的唯一出口（需求 v2-4-3：抽出路由和菜单组件）
 * 侧栏菜单、顶部标题、历史标签栏都从这里取值，避免三处各写一份。
 */
export interface MenuItem {
  /** 路由 name */
  name: string;
  /** ui-icon 图标名 */
  icon: string;
  /** i18n 键 */
  key: string;
}

/** 侧栏一级菜单：设置只在顶栏齿轮里出现，这里不重复 */
export const APP_MENU: MenuItem[] = [{ name: 'home', icon: 'house', key: 'nav.home' }];

/**
 * 已实现、可以开放使用的功能（需求 v2-4-6）
 * 侧栏「功能」分组由它遍历生成；还没做完的功能不放进来，免得点了是空的。
 */
export const FEATURE_MENU: MenuItem[] = [
  { name: 'shelf', icon: 'calendar-days', key: 'shelf.title' },
  { name: 'convert', icon: 'scale', key: 'convert.title' },
  { name: 'notes', icon: 'notebook-pen', key: 'notes.title' },
  { name: 'farm', icon: 'calendar-clock', key: 'farm.title' },
];

/** 路由 name → 页面标题的 i18n 键；没登记的按首页标题兜底 */
const TITLE_KEYS: Record<string, string> = {
  home: 'nav.home',
  settings: 'settings.title',
  shelf: 'shelf.title',
  convert: 'convert.title',
  notes: 'notes.title',
  farm: 'farm.title',
  appearance: 'hub.appearance',
  data: 'data.title',
  network: 'network.title',
  guide: 'guide.title',
  records: 'records.title',
  feedback: 'feedback.title',
  about: 'about.title',
  terms: 'legal.termsTitle',
  privacy: 'legal.privacyTitle',
  third: 'legal.thirdTitle',
  welcome: 'consent.title',
  spec: '组件规范对照',
};

export function titleKeyOf(name?: string | symbol | null): string {
  return TITLE_KEYS[String(name ?? 'home')] ?? 'app.name';
}
