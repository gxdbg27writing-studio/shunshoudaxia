/** 年月日（不依赖 Date 对象，避免时区偏移） */
export interface YMD {
  y: number;
  m: number;
  d: number;
}

export type ShelfUnit = 'hour' | 'day' | 'month' | 'year' | 'week';

/** 保质期，"21天" / "6个月" / "1年" / "2周" */
export interface ShelfLife {
  n: number;
  unit: ShelfUnit;
}

export type RowMode = 'prod' | 'exp';

/** 一行原始输入：按生产日+保质期推到期日，或直接给到期日 */
export interface RawRow {
  name?: string;
  mode: RowMode;
  prod: string;
  shelf?: string;
  exp?: string;
}

export interface EvalOptions {
  /** 临期阈值天数，null 表示用户未设置，此时不做临期判定 */
  thresholdDays: number | string | null;
  /** 是否把生产当天计入保质期 */
  includeFirst: boolean;
  /** 是否启用 2/3 收货期验收建议 */
  acceptRule: boolean;
}

export type RowStatus = 'over' | 'due' | 'near' | 'safe';

export interface EvalSuccess {
  ok: true;
  prod: YMD;
  exp: YMD;
  shelf: ShelfLife | null;
  totalDays: number;
  remain: number;
  threshold: number | null;
  status: RowStatus;
  dueToday: boolean;
  accept: 'yes' | 'no' | 'na';
}

export interface EvalFailure {
  ok: false;
  reason: 'date' | 'shelf' | 'exp';
}

export type EvalResult = EvalSuccess | EvalFailure;
