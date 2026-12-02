/**
 * 农事本地提醒：
 * - Android / iOS 原生壳：Capacitor LocalNotifications，可脱离页面在系统里触发。
 * - 网页 / PWA：只在页面打开时挂定时器，不承诺后台横幅；应用内今日卡始终保留。
 * 通知只带节点跳转与完成/推迟动作，不携带备注、照片等隐私内容。
 */
import { Capacitor } from '@capacitor/core';
import { kv, StorageKeys } from './storage/kv';
import { loadFarmPlans, loadFarmSettings, saveFarmPlans } from './storage/farm';
import {
  completeNode,
  nextReminderSlots,
  notificationId,
  postponeNode,
  todayString,
} from '../core/farm/model';
import type { ReminderSlot } from '../core/farm/types';

export type FarmPermission = 'granted' | 'denied' | 'prompt' | 'unsupported';
export type FarmExactAlarm = 'granted' | 'denied' | 'unsupported';

const CHANNEL_ID = 'farm-reminders';
const ACTION_TYPE = 'farm-node';
let webTimers: number[] = [];
let handlerBound = false;

function locale(): 'zh-CN' | 'en' {
  return kv.get<string>(StorageKeys.locale, 'zh-CN') === 'en' ? 'en' : 'zh-CN';
}

function titleFor(slot: ReminderSlot): string {
  const zh = locale() === 'zh-CN';
  const when = slot.slot === 'prev' ? (zh ? '明日农事' : 'Farm tomorrow') : zh ? '今日农事' : 'Farm today';
  return `${when} · ${slot.crop}·${slot.plot}`;
}

function bodyFor(slot: ReminderSlot): string {
  const zh = locale() === 'zh-CN';
  return zh
    ? `${slot.nodeName}（${slot.nodeDate}）· 点开可完成或推迟`
    : `${slot.nodeName} (${slot.nodeDate}) · open to complete or postpone`;
}

function openFarm(planId?: string, nodeId?: string): void {
  const query = new URLSearchParams();
  if (planId) query.set('plan', planId);
  if (nodeId) query.set('node', nodeId);
  const suffix = query.toString();
  location.hash = '#/farm' + (suffix ? '?' + suffix : '');
}

function normalizeWebPermission(p: NotificationPermission): FarmPermission {
  return p === 'default' ? 'prompt' : p;
}

function normalizeNativePermission(p: string): FarmPermission {
  if (p === 'granted' || p === 'denied') return p;
  return 'prompt';
}

export async function farmPermission(): Promise<FarmPermission> {
  if (Capacitor.isNativePlatform()) {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const p = await LocalNotifications.checkPermissions();
      return normalizeNativePermission(p.display);
    } catch {
      return 'unsupported';
    }
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  return normalizeWebPermission(Notification.permission);
}

async function ensureChannel(): Promise<void> {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: locale() === 'zh-CN' ? '农事提醒' : 'Farm reminders',
    description:
      locale() === 'zh-CN'
        ? '作物节点、打药安全间隔与采收提醒'
        : 'Crop tasks, spray intervals and harvest reminders',
    importance: 5,
    visibility: 1,
    vibration: true,
  });
  await LocalNotifications.registerActionTypes({
    types: [
      {
        id: ACTION_TYPE,
        actions: [
          { id: 'complete', title: locale() === 'zh-CN' ? '完成' : 'Done', destructive: false },
          { id: 'postpone1', title: locale() === 'zh-CN' ? '推迟1天' : 'Postpone 1 day' },
          { id: 'postpone3', title: locale() === 'zh-CN' ? '推迟3天' : 'Postpone 3 days' },
        ],
      },
    ],
  });
}

export async function requestFarmPermission(): Promise<FarmPermission> {
  if (Capacitor.isNativePlatform()) {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const p = await LocalNotifications.requestPermissions();
    if (p.display === 'granted') await ensureChannel();
    return normalizeNativePermission(p.display);
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  const result = await Notification.requestPermission();
  return normalizeWebPermission(result);
}

/** Android 12+ 精确闹钟是单独的开关；没开时只能近似时间触发。 */
export async function checkFarmExactAlarm(): Promise<FarmExactAlarm> {
  if (Capacitor.getPlatform() !== 'android') return 'unsupported';
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const status = await LocalNotifications.checkExactNotificationSetting();
    return status.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

/** 跳到系统「闹钟和提醒」授权页；返回是否已经很接近授权。 */
export async function openFarmExactAlarmSetting(): Promise<FarmExactAlarm> {
  if (Capacitor.getPlatform() !== 'android') return 'unsupported';
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const status = await LocalNotifications.changeExactNotificationSetting();
    return status.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

async function cancelNativeFarmNotifications(): Promise<void> {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const pending = await LocalNotifications.getPending();
  const ours = pending.notifications
    .filter((n) => (n.extra as { source?: string } | undefined)?.source === 'farm')
    .map((n) => ({ id: n.id }));
  if (ours.length) await LocalNotifications.cancel({ notifications: ours });
}

function clearWebTimers(): void {
  for (const id of webTimers) window.clearTimeout(id);
  webTimers = [];
}

async function scheduleNative(): Promise<number> {
  const settings = loadFarmSettings();
  if (!settings.notify) {
    await cancelNativeFarmNotifications();
    return 0;
  }
  const permission = await farmPermission();
  if (permission !== 'granted') return 0;
  await ensureChannel();
  await cancelNativeFarmNotifications();
  const slots = nextReminderSlots(loadFarmPlans(), settings, new Date(), 30);
  if (!slots.length) return 0;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.schedule({
    notifications: slots.map((slot) => ({
      id: notificationId(slot),
      title: titleFor(slot),
      body: bodyFor(slot),
      schedule: { at: slot.at, allowWhileIdle: true },
      channelId: CHANNEL_ID,
      actionTypeId: ACTION_TYPE,
      autoCancel: true,
      extra: {
        source: 'farm',
        planId: slot.planId,
        nodeId: slot.nodeId,
        slot: slot.slot,
      },
    })),
  });
  return slots.length;
}

function scheduleWeb(): number {
  clearWebTimers();
  const settings = loadFarmSettings();
  if (!settings.notify || typeof Notification === 'undefined' || Notification.permission !== 'granted')
    return 0;
  const now = Date.now();
  const until = now + 24 * 60 * 60 * 1000;
  const slots = nextReminderSlots(loadFarmPlans(), settings, new Date(), 1).filter(
    (slot) => slot.at.getTime() <= until,
  );
  for (const slot of slots) {
    const timer = window.setTimeout(
      () => {
        try {
          const note = new Notification(titleFor(slot), {
            body: bodyFor(slot),
            tag: `farm-${slot.planId}-${slot.nodeId}`,
            data: { planId: slot.planId, nodeId: slot.nodeId },
          });
          note.onclick = () => {
            window.focus();
            openFarm(slot.planId, slot.nodeId);
            note.close();
          };
        } catch (err) {
          console.warn('[farm-notify] web notification failed', err);
        }
      },
      Math.max(0, slot.at.getTime() - now),
    );
    webTimers.push(timer);
  }
  return slots.length;
}

/** 数据变更后重排；返回实际排入的提醒数量。权限未开时静默返回 0。 */
export async function syncFarmNotifications(): Promise<number> {
  if (Capacitor.isNativePlatform()) {
    try {
      return await scheduleNative();
    } catch (err) {
      console.warn('[farm-notify] native schedule failed', err);
      return 0;
    }
  }
  return scheduleWeb();
}

export async function sendTestFarmNotification(): Promise<boolean> {
  const permission = await farmPermission();
  if (permission !== 'granted') return false;
  if (Capacitor.isNativePlatform()) {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await ensureChannel();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 3001,
          title: locale() === 'zh-CN' ? '农事提醒测试' : 'Farm reminder test',
          body: locale() === 'zh-CN' ? '通知通道正常，到点会响。' : 'Notification channel is working.',
          schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
          channelId: CHANNEL_ID,
          autoCancel: true,
          extra: { source: 'farm', test: true },
        },
      ],
    });
    return true;
  }
  try {
    new Notification(locale() === 'zh-CN' ? '农事提醒测试' : 'Farm reminder test', {
      body: locale() === 'zh-CN' ? '通知通道正常，到点会响。' : 'Notification channel is working.',
    });
    return true;
  } catch {
    return false;
  }
}

/** 应用启动后注册通知动作；动作会直接改本地数据，再重排提醒。 */
export async function bindFarmNotificationActions(): Promise<void> {
  if (!Capacitor.isNativePlatform() || handlerBound) return;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  handlerBound = true;
  await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const extra = event.notification.extra as
      { source?: string; planId?: string; nodeId?: string; test?: boolean } | undefined;
    if (extra?.source !== 'farm') return;
    if (extra.test) {
      openFarm();
      return;
    }
    if (!extra.planId || !extra.nodeId) return;
    const plans = loadFarmPlans();
    const plan = plans.find((p) => p.id === extra.planId);
    if (!plan) return;
    let next = plan;
    if (event.actionId === 'complete') next = completeNode(plan, extra.nodeId);
    else if (event.actionId === 'postpone1') next = postponeNode(plan, extra.nodeId, 1, todayString());
    else if (event.actionId === 'postpone3') next = postponeNode(plan, extra.nodeId, 3, todayString());
    if (next !== plan) {
      saveFarmPlans(plans.map((p) => (p.id === plan.id ? next : p)));
      window.dispatchEvent(new CustomEvent('ssdx:farm-changed'));
      void syncFarmNotifications();
    }
    openFarm(extra.planId, extra.nodeId);
  });
}
