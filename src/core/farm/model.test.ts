import { describe, expect, it } from 'vitest';
import {
  addCustomNode,
  changeNodeDate,
  collectAgenda,
  collectWindow,
  completeNode,
  createPlan,
  farmCsv,
  inQuietHours,
  nextReminderSlots,
  notificationId,
  planProgress,
  postponeNode,
  recordSafety,
  reminderTimes,
  safetyState,
  skipNode,
} from './model';
import { defaultSettings } from './model';

function planAt(start: string, plot = '3号地', id = 'p1') {
  return createPlan({ templateId: 'rice', plot, startDate: start, locale: 'zh-CN', id, now: 1000 })!;
}

describe('农事计划内核', () => {
  it('按模板生成 7 个节点，日期按播种日偏移', () => {
    const p = planAt('2026-12-02');
    expect(p.nodes).toHaveLength(7);
    expect(p.nodes.map((n) => n.name)).toEqual([
      '整地',
      '播种 / 移栽',
      '查苗补苗',
      '追肥',
      '打药',
      '采收',
      '清园',
    ]);
    expect(p.nodes[0].date).toBe('2026-11-25');
    expect(p.nodes[1].date).toBe('2026-12-02');
    expect(p.nodes[5].date).toBe('2027-03-22');
  });

  it('拒绝不合法日期与未知模板', () => {
    expect(createPlan({ templateId: 'rice', plot: '1号地', startDate: '2026-02-30' })).toBeNull();
    expect(createPlan({ templateId: 'unknown', plot: '1号地', startDate: '2026-12-02' })).toBeNull();
  });

  it('自定义节点可增可删，日期不合法不落地', () => {
    const p = planAt('2026-12-02');
    const withNode = addCustomNode(p, { name: '补苗', date: '2026-12-05', id: 'custom-1' })!;
    expect(withNode.nodes[withNode.nodes.length - 1]?.name).toBe('补苗');
    expect(addCustomNode(p, { name: '补苗', date: '2026-13-40' })).toBeNull();
  });

  it('今日与未来窗口不串地块', () => {
    const a = planAt('2026-12-02', '3号地', 'a');
    const b = planAt('2026-12-02', '1号地', 'b');
    const c = planAt('2026-11-20', '2号地', 'c');
    const today = '2026-12-02';
    const agenda = collectAgenda([a, b, c], today);
    expect(
      agenda.every((x) => x.plan.plot === '3号地' || x.plan.plot === '1号地' || x.plan.plot === '2号地'),
    ).toBe(true);
    expect(agenda.filter((x) => x.overdue).length).toBeGreaterThan(0);
    const week = collectWindow([a, b, c], today, 7);
    expect(week.every((x) => x.daysFromToday >= 0 && x.daysFromToday <= 7)).toBe(true);
  });

  it('完成 / 跳过 / 改日期后状态互斥', () => {
    const p = planAt('2026-12-02');
    const id = p.nodes[1].id;
    expect(completeNode(p, id, 5000).nodes[1]).toMatchObject({ done: true, skipped: false, doneAt: 5000 });
    expect(skipNode(p, id).nodes[1]).toMatchObject({ done: false, skipped: true });
    const changed = changeNodeDate(completeNode(p, id, 5000), id, '2026-12-09');
    const node = changed.nodes[1];
    expect(node.date).toBe('2026-12-09');
    expect(node.done).toBe(false);
    expect(node.doneAt).toBeUndefined();
  });

  it('推迟：已过期从今天算，未来从原日期算', () => {
    const p = planAt('2026-11-20', '3号地', 'old');
    const sow = p.nodes[1];
    const postponed = postponeNode(p, sow.id, 3, '2026-12-02');
    expect(postponed.nodes[1].date).toBe('2026-12-05');

    const future = planAt('2026-12-02', '3号地', 'future');
    const next = postponeNode(future, future.nodes[1].id, 1, '2026-12-02');
    expect(next.nodes[1].date).toBe('2026-12-03');
  });

  it('安全间隔只倒计时，未填不推算可以采收', () => {
    const p = planAt('2026-12-02');
    const spray = p.nodes.find((n) => n.kind === 'spray')!;
    expect(safetyState(spray, '2026-12-10')).toEqual({ status: 'unknown', daysLeft: null, safeDate: null });

    const recorded = recordSafety(p, spray.id, {
      pesticide: '某药剂',
      intervalDays: 7,
      appliedDate: '2026-12-02',
    })!;
    const node = recorded.nodes.find((n) => n.id === spray.id)!;
    expect(node.safety?.safeDate).toBe('2026-12-09');
    expect(safetyState(node, '2026-12-03')).toMatchObject({ status: 'waiting', daysLeft: 6 });
    expect(safetyState(node, '2026-12-09')).toMatchObject({ status: 'ready', daysLeft: 0 });
  });

  it('拒绝空安全间隔和非法天数', () => {
    const p = planAt('2026-12-02');
    const spray = p.nodes.find((n) => n.kind === 'spray')!;
    expect(recordSafety(p, spray.id, { intervalDays: 0, appliedDate: '2026-12-02' })).toBeNull();
    expect(recordSafety(p, spray.id, { intervalDays: 400, appliedDate: '2026-12-02' })).toBeNull();
  });

  it('预设与单节点提醒覆盖生效，安静时段跳过', () => {
    const p = planAt('2026-12-02');
    const node = p.nodes[1];
    const d = defaultSettings();
    expect(reminderTimes(d, node)).toEqual(['19:00', '06:00']);
    expect(reminderTimes({ ...d, preset: 'summer' }, node)).toEqual(['19:30', '05:30']);
    expect(reminderTimes({ ...d, preset: 'custom', customTimes: ['18:00', '07:00'] }, node)).toEqual([
      '18:00',
      '07:00',
    ]);
    expect(reminderTimes(d, { ...node, reminder: { enabled: false } })).toBeNull();
    expect(inQuietHours('23:30', d)).toBe(true);
    expect(inQuietHours('06:00', d)).toBe(false);
  });

  it('只生成未来 30 天内、非安静时段的提醒，ID 稳定', () => {
    const p = planAt('2026-12-04');
    const d = defaultSettings();
    const now = new Date(2026, 11, 2, 12, 0, 0);
    const slots = nextReminderSlots([p], d, now, 30).filter((s) => s.nodeId === p.nodes[1].id);
    expect(slots.map((s) => [s.slot, s.at.getDate(), s.at.getHours(), s.at.getMinutes()])).toEqual([
      ['prev', 3, 19, 0],
      ['day', 4, 6, 0],
    ]);
    expect(notificationId(slots[0])).toBe(notificationId(slots[0]));
    expect(notificationId(slots[0])).not.toBe(notificationId(slots[1]));
  });

  it('完成进度与下一次节点正确', () => {
    const base = planAt('2026-12-02');
    const p = completeNode(base, base.nodes[0].id, 100);
    const progress = planProgress(p);
    expect(progress.total).toBe(7);
    expect(progress.done).toBe(1);
    expect(progress.pending).toBe(6);
    expect(progress.next?.date).toBe('2026-12-02');
  });

  it('CSV 带安全间隔字段，可被表格打开', () => {
    const p = planAt('2026-12-02');
    const spray = p.nodes.find((n) => n.kind === 'spray')!;
    const withSafety = recordSafety(p, spray.id, {
      pesticide: '百,菌清',
      intervalDays: 7,
      appliedDate: '2026-12-02',
    })!;
    const csv = farmCsv([withSafety], 'zh-CN');
    expect(csv.split('\r\n')[0]).toContain('安全间隔天数');
    expect(csv).toContain('"百,菌清"');
    expect(csv).toContain('2026-12-09');
  });
});
