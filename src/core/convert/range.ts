/**
 * 超大数值的保护策略：超过软上限先提示用户确认，超过硬上限直接拒绝。
 * 逻辑在内核里，界面只负责展示；所有阈值都以基准单位计算，避免「1000 毫秒」和「1000 年」被同等对待。
 */
import { factorOfUnit, type Category, type CurrencyCode } from './index';

export interface RangePolicy {
  /** 基准单位下的软上限：超过只警告，用户可继续 */
  soft: number;
  /** 基准单位下的硬上限：超过不允许计算 */
  hard: number;
}

const POLICIES: Record<Category, RangePolicy> = {
  weight: { soft: 1e9, hard: 1e12 }, // 克：1000 吨 / 100 万吨
  length: { soft: 1e9, hard: 1e12 }, // 米
  area: { soft: 1e9, hard: 1e12 }, // 平方米
  volume: { soft: 1e9, hard: 1e12 }, // 毫升
  datetime: { soft: 3_153_600_000, hard: 31_536_000_000 }, // 100 年 / 1000 年
  speed: { soft: 1e6, hard: 1e9 }, // 米/秒
  electricity: { soft: 1e6, hard: 1e9 }, // 千瓦时
  price: { soft: 1e6, hard: 1e9 }, // 输入值本身（元/单位）
  number: { soft: 1e12, hard: 1e15 }, // 数字本身
  currency: { soft: 1e9, hard: 1e12 }, // 人民币
};

export type RangeLevel = 'ok' | 'warn' | 'blocked';

export interface RangeInfo {
  level: RangeLevel;
  /** 换算成基准单位后的绝对值 */
  base: number;
  /** 当前所选单位下的软/硬上限，便于界面显示「建议不超过…」 */
  softInUnit: number;
  hardInUnit: number;
  policy: RangePolicy;
}

/**
 * 判断输入是否超限。单价和数字类直接看输入值；其余按基准单位判断。
 * 单位不存在或输入非法返回 null，由调用方统一显示错误。
 */
export function checkRange(
  category: Category,
  value: number,
  from: string,
  rates?: Record<CurrencyCode, number>,
): RangeInfo | null {
  if (!Number.isFinite(value)) return null;
  const factor = factorOfUnit(category, from, rates);
  if (factor === null) return null;
  const policy = POLICIES[category];
  const base = category === 'price' || category === 'number' ? Math.abs(value) : Math.abs(value * factor);
  const divisor = category === 'price' || category === 'number' ? 1 : factor;
  const softInUnit = divisor === 0 ? policy.soft : policy.soft / divisor;
  const hardInUnit = divisor === 0 ? policy.hard : policy.hard / divisor;
  const level: RangeLevel = base > policy.hard ? 'blocked' : base > policy.soft ? 'warn' : 'ok';
  return { level, base, softInUnit, hardInUnit, policy };
}
