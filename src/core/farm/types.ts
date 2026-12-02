/**
 * 农事提醒数据模型（1.0.5 P1）
 * 只做可编辑的作物计划、节点提醒、安全间隔倒计时与完成记录；
 * 不内置农药配比、用量和病害判断。
 */
import type { YMD } from '../date/types';

export type { YMD } from '../date/types';

export type FarmNodeKind = 'land' | 'sow' | 'thin' | 'fertilize' | 'spray' | 'harvest' | 'cleanup' | 'custom';

export type ReminderPreset = 'standard' | 'summer' | 'winter' | 'custom';

/** 单节点提醒覆盖：enabled=false 关闭；times=[前一天, 当天] */
export interface FarmReminderOverride {
  enabled: boolean;
  times?: [string, string];
}

/** 打药后的安全间隔记录；只做倒计时与采收提示 */
export interface FarmSafetyRecord {
  pesticide: string;
  intervalDays: number;
  appliedDate: string;
  safeDate: string;
}

export interface FarmNode {
  id: string;
  name: string;
  kind: FarmNodeKind;
  /** YYYY-MM-DD */
  date: string;
  done: boolean;
  skipped: boolean;
  doneAt?: number;
  note?: string;
  reminder?: FarmReminderOverride;
  safety?: FarmSafetyRecord;
  /** 模板节点来源 key，自定义节点为空 */
  sourceKey?: string;
}

export interface FarmPlan {
  id: string;
  crop: string;
  plot: string;
  templateId: string;
  /** 播种/移栽日，YYYY-MM-DD */
  startDate: string;
  nodes: FarmNode[];
  createdAt: number;
}

export interface FarmSettings {
  preset: ReminderPreset;
  /** 自定义预设的两档时间：[前一天, 当天]，HH:mm */
  customTimes: [string, string];
  quietStart: string;
  quietEnd: string;
  notify: boolean;
}

export interface TemplateNode {
  key: string;
  zh: string;
  en: string;
  kind: FarmNodeKind;
  offsetDays: number;
}

export interface CropTemplate {
  id: string;
  zh: string;
  en: string;
  sourceZh: string;
  sourceEn: string;
  nodes: TemplateNode[];
}

export interface AgendaItem {
  plan: FarmPlan;
  node: FarmNode;
  /** 距今天的天数；负数=已过期 */
  daysFromToday: number;
  overdue: boolean;
}

export interface SafetyState {
  status: 'unknown' | 'waiting' | 'ready';
  daysLeft: number | null;
  safeDate: string | null;
}

export interface ReminderSlot {
  planId: string;
  nodeId: string;
  nodeName: string;
  crop: string;
  plot: string;
  /** 通知触发时间 */
  at: Date;
  /** 节点本身的日期，YYYY-MM-DD */
  nodeDate: string;
  slot: 'prev' | 'day';
}

export interface PlanInput {
  templateId: string;
  crop?: string;
  plot: string;
  startDate: string;
  locale?: string;
  id?: string;
  now?: number;
}

export type YMDInput = YMD | string;
