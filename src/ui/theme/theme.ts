/**
 * 主题模式：标准暖墨 / 色盲关怀。
 * 色盲模式不靠红绿区分状态，改用蓝、青、橙、紫红，并把对比度保持在 4.5:1 以上。
 */
import { reactive } from 'vue';
import { kv, StorageKeys } from '../../platform/storage/kv';

export type ThemeMode = 'normal' | 'colorblind';

const KEY = StorageKeys.uiTheme;

export const themes: { key: ThemeMode; label: string; hint: string }[] = [
  { key: 'normal', label: '标准主题', hint: '暖纸墨色，日常阅读' },
  { key: 'colorblind', label: '色盲关怀', hint: '蓝橙青配色，不依赖红绿' },
];

export const theme = reactive({
  mode:
    kv.get<ThemeMode>(KEY, 'normal') === 'colorblind' ? ('colorblind' as ThemeMode) : ('normal' as ThemeMode),
});

export function readTheme(): ThemeMode {
  return theme.mode;
}

export function applyTheme(mode: ThemeMode): void {
  const next = mode === 'colorblind' ? 'colorblind' : 'normal';
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = 'light';
}

/** 切换并记住；重开应用沿用 */
export function setTheme(mode: ThemeMode): void {
  theme.mode = mode === 'colorblind' ? 'colorblind' : 'normal';
  applyTheme(theme.mode);
  kv.set(KEY, theme.mode);
}
