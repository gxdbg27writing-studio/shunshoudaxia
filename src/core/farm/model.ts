/**
 * 农事提醒纯逻辑：不碰 DOM、不读存储，便于单测。
 * 时间语义：节点日期是“当天”，提醒默认落在前一天 19:00 与当天 06:00。
 */
import { addDays, diffDays, fmtDate, parseDate } from '../date/shelf';
import { findTemplate, templateCrop, templateNodeName } from './templates';
import type {
  AgendaItem,
  FarmNode,
  FarmPlan,
  FarmReminderOverride,
  FarmSafetyRecord,
  FarmSettings,
  PlanInput,
  ReminderSlot,
  SafetyState,
  YMD,
} from './types';

export const FARM_PRESETS: Record<Exclude<FarmSettings['preset'], 'custom'>, [string, string]> = {
  standard: ['19:00', '06:00'],
  summer: ['19:30', '05:30'],
  winter: ['18:30', '06:30'],
};

export const DEFAULT_FARM_SETTINGS: FarmSettings = {
  preset: 'standard',
  customTimes: ['19:00', '06:00'],
  quietStart: '21:00',
  quietEnd: '05:00',
  notify: true,
};

export function defaultSettings(): FarmSettings {
  return {
    ...DEFAULT_FARM_SETTINGS,
    customTimes: [...DEFAULT_FARM_SETTINGS.customTimes] as [string, string],
  };
}

function newId(prefix = 'farm'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

export function ymd(input: string): YMD | null {
  return parseDate(input);
}

export function ymdString(input: YMD): string {
  return fmtDate(input);
}

export function todayString(now: Date = new Date()): string {
  return fmtDate({ y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() });
}

/** 新建一套作物计划；日期不合法时返回 null，由界面提示 */
export function createPlan(input: PlanInput): FarmPlan | null {
  const template = findTemplate(input.templateId);
  const start = parseDate(input.startDate);
  if (!template || !start) return null;
  const locale = input.locale ?? 'zh-CN';
  const planId = input.id ?? newId('plan');
  const nodes: FarmNode[] = template.nodes.map((node, index) => ({
    id: `${planId}-${node.key}-${index}`,
    name: templateNodeName(node, locale),
    kind: node.kind,
    date: fmtDate(addDays(start, node.offsetDays)),
    done: false,
    skipped: false,
    sourceKey: node.key,
  }));

  return {
    id: planId,
    crop: input.crop?.trim() || templateCrop(template, locale),
    plot: input.plot.trim(),
    templateId: template.id,
    startDate: fmtDate(start),
    nodes,
    createdAt: input.now ?? Date.now(),
  };
}

export function addCustomNode(
  plan: FarmPlan,
  input: { name: string; date: string; kind?: FarmNode['kind']; id?: string },
): FarmPlan | null {
  const name = input.name.trim();
  if (!name || !parseDate(input.date)) return null;
  const node: FarmNode = {
    id: input.id ?? newId('node'),
    name,
    kind: input.kind ?? 'custom',
    date: input.date,
    done: false,
    skipped: false,
  };
  return { ...plan, nodes: [...plan.nodes, node] };
}

export function removeNode(plan: FarmPlan, nodeId: string): FarmPlan {
  return { ...plan, nodes: plan.nodes.filter((n) => n.id !== nodeId) };
}

export function updateNode(plan: FarmPlan, nodeId: string, patch: Partial<FarmNode>): FarmPlan {
  return {
    ...plan,
    nodes: plan.nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
  };
}

/** 改日期后回到待办：避免旧完成状态把新日期的提醒吞掉 */
export function changeNodeDate(plan: FarmPlan, nodeId: string, date: string): FarmPlan {
  if (!parseDate(date)) return plan;
  return updateNode(plan, nodeId, {
    date,
    done: false,
    skipped: false,
    doneAt: undefined,
  });
}

/** 完成：只记状态与时间，不强制备注 */
export function completeNode(plan: FarmPlan, nodeId: string, now = Date.now()): FarmPlan {
  return updateNode(plan, nodeId, { done: true, skipped: false, doneAt: now });
}

/** 跳过：保留节点，标记为已跳过，不再提醒 */
export function skipNode(plan: FarmPlan, nodeId: string): FarmPlan {
  return updateNode(plan, nodeId, { skipped: true, done: false, doneAt: undefined });
}

/** 推迟：已过期节点从今天起算，未来节点从原日期起算 */
export function postponeNode(plan: FarmPlan, nodeId: string, days: number, today = todayString()): FarmPlan {
  const node = plan.nodes.find((n) => n.id === nodeId);
  if (!node) return plan;
  const base = parseDate(node.date);
  if (!base) return plan;
  const t = parseDate(today);
  const start = t && diffDays(t, base) < 0 ? t : base;
  return updateNode(plan, nodeId, {
    date: fmtDate(addDays(start, Math.max(1, Math.round(days)))),
    done: false,
    skipped: false,
    doneAt: undefined,
  });
}

/** 今日与已过期：今天最要紧的先露出来，过期项排前 */
export function collectAgenda(plans: FarmPlan[], today = todayString()): AgendaItem[] {
  const t = parseDate(today);
  if (!t) return [];
  const out: AgendaItem[] = [];
  for (const plan of plans) {
    for (const node of plan.nodes) {
      if (node.done || node.skipped) continue;
      const d = parseDate(node.date);
      if (!d) continue;
      const diff = diffDays(t, d);
      if (diff > 0) continue;
      out.push({ plan, node, daysFromToday: diff, overdue: diff < 0 });
    }
  }
  return out.sort((a, b) => a.node.date.localeCompare(b.node.date) || a.plan.plot.localeCompare(b.plan.plot));
}

/** 未来 N 天窗口（含今天），用于时间轴 */
export function collectWindow(plans: FarmPlan[], today = todayString(), days = 7): AgendaItem[] {
  const t = parseDate(today);
  if (!t) return [];
  const out: AgendaItem[] = [];
  for (const plan of plans) {
    for (const node of plan.nodes) {
      if (node.done || node.skipped) continue;
      const d = parseDate(node.date);
      if (!d) continue;
      const diff = diffDays(t, d);
      if (diff < 0 || diff > days) continue;
      out.push({ plan, node, daysFromToday: diff, overdue: false });
    }
  }
  return out.sort((a, b) => a.node.date.localeCompare(b.node.date) || a.plan.plot.localeCompare(b.plan.plot));
}

export interface PlanProgress {
  total: number;
  done: number;
  skipped: number;
  pending: number;
  next: FarmNode | null;
}

export function planProgress(plan: FarmPlan): PlanProgress {
  const total = plan.nodes.length;
  const done = plan.nodes.filter((n) => n.done).length;
  const skipped = plan.nodes.filter((n) => n.skipped).length;
  const pending = plan.nodes.filter((n) => !n.done && !n.skipped);
  const next = [...pending].sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
  return { total, done, skipped, pending: total - done - skipped, next };
}

/** 记录打药安全间隔；只算日期，不推算“可以采”的农艺结论 */
export function recordSafety(
  plan: FarmPlan,
  nodeId: string,
  input: { pesticide?: string; intervalDays: number; appliedDate: string },
): FarmPlan | null {
  const applied = parseDate(input.appliedDate);
  const interval = Math.round(input.intervalDays);
  if (!applied || !isFinite(interval) || interval < 1 || interval > 365) return null;
  const safety: FarmSafetyRecord = {
    pesticide: input.pesticide?.trim() ?? '',
    intervalDays: interval,
    appliedDate: fmtDate(applied),
    safeDate: fmtDate(addDays(applied, interval)),
  };
  return updateNode(plan, nodeId, { safety });
}

export function safetyState(node: FarmNode, today = todayString()): SafetyState {
  if (!node.safety) return { status: 'unknown', daysLeft: null, safeDate: null };
  const t = parseDate(today);
  const safe = parseDate(node.safety.safeDate);
  if (!t || !safe) return { status: 'unknown', daysLeft: null, safeDate: node.safety.safeDate };
  const daysLeft = diffDays(t, safe);
  return {
    status: daysLeft > 0 ? 'waiting' : 'ready',
    daysLeft,
    safeDate: node.safety.safeDate,
  };
}

export function reminderTimes(settings: FarmSettings, node: FarmNode): [string, string] | null {
  if (node.reminder?.enabled === false) return null;
  if (node.reminder?.times?.length === 2) return node.reminder.times;
  if (settings.preset === 'custom') return settings.customTimes;
  return FARM_PRESETS[settings.preset];
}

export function normalizeHm(value: unknown, fallback = '19:00'): string {
  const s = String(value ?? '').trim();
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : fallback;
}

export function normalizeSettings(input: Partial<FarmSettings> | null | undefined): FarmSettings {
  const d = defaultSettings();
  if (!input) return d;
  const preset = ['standard', 'summer', 'winter', 'custom'].includes(String(input.preset))
    ? (input.preset as FarmSettings['preset'])
    : d.preset;
  const custom =
    Array.isArray(input.customTimes) && input.customTimes.length === 2
      ? ([normalizeHm(input.customTimes[0]), normalizeHm(input.customTimes[1], '06:00')] as [string, string])
      : d.customTimes;
  return {
    preset,
    customTimes: custom,
    quietStart: normalizeHm(input.quietStart, '21:00'),
    quietEnd: normalizeHm(input.quietEnd, '05:00'),
    notify: input.notify !== false,
  };
}

function minutesOf(hm: string): number {
  const m = hm.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return -1;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** 安静时段跨午夜：21:00–05:00 视为 21:00 之后或 05:00 之前 */
export function inQuietHours(hm: string, settings: FarmSettings): boolean {
  const v = minutesOf(hm);
  const start = minutesOf(settings.quietStart);
  const end = minutesOf(settings.quietEnd);
  if (v < 0 || start < 0 || end < 0) return false;
  if (start <= end) return v >= start && v < end;
  return v >= start || v < end;
}

function atLocal(d: YMD, hm: string): Date {
  const [h, m] = hm.split(':').map(Number);
  return new Date(d.y, d.m - 1, d.d, h || 0, m || 0, 0, 0);
}

/**
 * 未来一段时间要触发的提醒；安静时段的槽位直接跳过，不硬排到半夜。
 * 默认最多 30 天，应用启动/数据变更时重新生成，不依赖后台常驻。
 */
export function nextReminderSlots(
  plans: FarmPlan[],
  settings: FarmSettings,
  now: Date = new Date(),
  horizonDays = 30,
): ReminderSlot[] {
  const today = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  const end = addDays(today, horizonDays);
  const out: ReminderSlot[] = [];
  for (const plan of plans) {
    for (const node of plan.nodes) {
      if (node.done || node.skipped) continue;
      const times = reminderTimes(settings, node);
      if (!times) continue;
      const nodeDate = parseDate(node.date);
      if (!nodeDate) continue;
      if (diffDays(today, nodeDate) > horizonDays || diffDays(today, nodeDate) < -1) continue;

      for (const [slot, shift] of [
        ['prev', -1],
        ['day', 0],
      ] as const) {
        const targetDate = addDays(nodeDate, shift);
        if (diffDays(today, targetDate) < 0 || diffDays(today, targetDate) > horizonDays) continue;
        const hm = times[slot === 'prev' ? 0 : 1];
        if (inQuietHours(hm, settings)) continue;
        const at = atLocal(targetDate, hm);
        if (at.getTime() <= now.getTime() || at.getTime() > atLocal(end, '23:59').getTime()) continue;
        out.push({
          planId: plan.id,
          nodeId: node.id,
          nodeName: node.name,
          crop: plan.crop,
          plot: plan.plot,
          at,
          nodeDate: node.date,
          slot,
        });
      }
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** 用于通知 ID：稳定、32 位正整数，避免重排后 ID 漂移 */
export function notificationId(slot: ReminderSlot): number {
  const s = `${slot.planId}|${slot.nodeId}|${slot.nodeDate}|${slot.slot}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 2147483647 || 1;
}

function csvCell(value: unknown): string {
  const s = String(value ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function farmCsv(plans: FarmPlan[], locale = 'zh-CN'): string {
  const zh = locale === 'zh-CN';
  const headers = zh
    ? [
        '计划',
        '作物',
        '地块',
        '节点',
        '日期',
        '状态',
        '完成时间',
        '备注',
        '农药',
        '安全间隔天数',
        '可采收日期',
      ]
    : [
        'Plan',
        'Crop',
        'Plot',
        'Task',
        'Date',
        'Status',
        'Done at',
        'Note',
        'Pesticide',
        'Interval days',
        'Safe date',
      ];
  const lines = [headers.map(csvCell).join(',')];
  for (const plan of plans) {
    for (const node of nodeStatusOrder(plan)) {
      const status = node.done
        ? zh
          ? '已完成'
          : 'Done'
        : node.skipped
          ? zh
            ? '已跳过'
            : 'Skipped'
          : zh
            ? '待办'
            : 'Pending';
      lines.push(
        [
          `${plan.crop}·${plan.plot}`,
          plan.crop,
          plan.plot,
          node.name,
          node.date,
          status,
          node.doneAt ? new Date(node.doneAt).toISOString() : '',
          node.note ?? '',
          node.safety?.pesticide ?? '',
          node.safety?.intervalDays ?? '',
          node.safety?.safeDate ?? '',
        ]
          .map(csvCell)
          .join(','),
      );
    }
  }
  return lines.join('\r\n');
}

function nodeStatusOrder(plan: FarmPlan): FarmNode[] {
  return [...plan.nodes].sort((a, b) => a.date.localeCompare(b.date));
}

export function setNodeReminder(plan: FarmPlan, nodeId: string, reminder: FarmReminderOverride): FarmPlan {
  return updateNode(plan, nodeId, { reminder });
}
