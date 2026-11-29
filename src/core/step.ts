/**
 * 数值步进：给「临期天数」「换算数量」这类需要 +/− 的字段用。
 * 只做纯计算，抽出来是为了能单测——UI 里点错一次，用户看到的数字就错了。
 */

interface Bounds {
  min?: number;
  max?: number;
}

/** 当前值加减一格，空值按 0 起算，结果夹在 min/max 之间，最多留 3 位小数 */
export function stepValue(current: string, delta: number, bounds: Bounds = {}): string {
  const trimmed = (current ?? '').trim();
  const parsed = Number(trimmed);
  const base = trimmed !== '' && Number.isFinite(parsed) ? parsed : 0;
  let next = base + delta;
  if (bounds.min != null) next = Math.max(bounds.min, next);
  if (bounds.max != null) next = Math.min(bounds.max, next);
  next = Math.round(next * 1000) / 1000;
  return String(next);
}

/** 只保留数字和一个小数点，顺手挡掉用户粘进来的单位字 */
export function normalizeNumber(input: string): string {
  return (input ?? '')
    .replace(/[^\d.]/g, '')
    .replace(/^(\d*\.?\d*).*$/, '$1');
}
