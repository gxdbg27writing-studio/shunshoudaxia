/** 少量界面开关：目前只有问候语。放成响应式对象，改设置不用刷新页面。 */
import { reactive } from 'vue';
import { kv } from '../../platform/storage/kv';

const KEY = 'ui.greeting';

export const prefs = reactive({
  greeting: kv.get<boolean>(KEY, true) !== false,
});

export function setGreeting(on: boolean): void {
  prefs.greeting = on;
  kv.set(KEY, on);
}
