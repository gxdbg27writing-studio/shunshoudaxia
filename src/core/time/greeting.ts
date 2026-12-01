/**
 * 时间问候语：按本机时间分九段，返回 i18n 键名后缀。
 * 时间窗参考《中国居民膳食指南 2022》与多家三甲医院科普：
 * 早饭宜在 8:00 前、午饭 11:30–13:30、晚饭 18:00–20:00、22:00 后可准备入睡。
 * 纯函数，方便测试。
 */
export type GreetingKey =
  'dawn' | 'breakfast' | 'forenoon' | 'lunch' | 'afternoon' | 'supper' | 'evening' | 'rest' | 'night';

const MIN = 60;

/** 5–7 天刚亮 / 7–9 早饭 / 9–11 上午 / 11–13:30 午饭 / 13:30–17 下午 / 17–19:30 晚饭 / 19:30–21:30 晚上 / 21:30–23 准备休息 / 23–5 深夜 */
export function greetingKey(date: Date = new Date()): GreetingKey {
  const m = date.getHours() * MIN + date.getMinutes();
  if (m < 5 * MIN) return 'night';
  if (m < 7 * MIN) return 'dawn';
  if (m < 9 * MIN) return 'breakfast';
  if (m < 11 * MIN) return 'forenoon';
  if (m < 13 * MIN + 30) return 'lunch';
  if (m < 17 * MIN) return 'afternoon';
  if (m < 19 * MIN + 30) return 'supper';
  if (m < 21 * MIN + 30) return 'evening';
  if (m < 23 * MIN) return 'rest';
  return 'night';
}
