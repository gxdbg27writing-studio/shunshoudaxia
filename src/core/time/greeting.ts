/** 时间问候语：按本机时间分五段，返回 i18n 键名后缀。纯函数，方便测试。 */
export type GreetingKey = 'night' | 'morning' | 'noon' | 'afternoon' | 'evening';

/** 0–5 深夜、5–11 早上、11–13 中午、13–18 下午、18–24 晚上 */
export function greetingKey(date: Date = new Date()): GreetingKey {
  const h = date.getHours();
  if (h < 5) return 'night';
  if (h < 11) return 'morning';
  if (h < 13) return 'noon';
  if (h < 18) return 'afternoon';
  return 'evening';
}
