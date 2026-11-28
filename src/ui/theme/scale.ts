/**
 * 界面字号档位。
 * 设置页负责选择，应用根节点负责把档位落到 --fs-scale 上；
 * 两边共用这里，避免档位表各写一份。
 */
import { kv, StorageKeys } from '../../platform/storage/kv';

export type Scale = 'small' | 'medium' | 'large';

export const SCALES: { key: Scale; value: number }[] = [
  { key: 'small', value: 0.92 },
  { key: 'medium', value: 1 },
  { key: 'large', value: 1.14 },
];

/** 读已存的档位，缺省用中号 */
export function readScale(): Scale {
  return kv.get<Scale>(StorageKeys.uiScale, 'medium');
}

/** 把档位落到根节点 CSS 变量上 */
export function applyScale(key: Scale): void {
  const found = SCALES.find((s) => s.key === key) ?? SCALES[1];
  document.documentElement.style.setProperty('--fs-scale', String(found.value));
}

/** 切档并记住，重开应用沿用 */
export function setScale(key: Scale): void {
  applyScale(key);
  kv.set(StorageKeys.uiScale, key);
}
