<script setup lang="ts">
/**
 * 问候语一行（v2-1）：文案不含钟点，字号按视口 0.82–1.02rem 夹取，永远单行。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { greetingKey } from '../../core/time/greeting';
import { prefs } from '../theme/prefs';

const props = withDefaults(defineProps<{ align?: 'left' | 'right' }>(), { align: 'left' });

const { t } = useI18n();

/** 每分钟对齐一次本机时间；跨段、跨天、切回前台都会重算 */
const now = ref(new Date());
let timer: number | undefined;

function tick() {
  now.value = new Date();
}

function sync() {
  tick();
  window.clearInterval(timer);
  timer = window.setInterval(tick, 60_000);
}

onMounted(() => {
  sync();
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('focus', tick);
});

onBeforeUnmount(() => {
  window.clearInterval(timer);
  document.removeEventListener('visibilitychange', onVisible);
  window.removeEventListener('focus', tick);
});

function onVisible() {
  if (document.visibilityState === 'visible') sync();
}

const text = computed(() => (prefs.greeting ? t('greeting.' + greetingKey(now.value)) : ''));
</script>

<template>
  <p v-if="text" class="greeting" :class="`is-${props.align}`" :title="text">{{ text }}</p>
</template>

<style scoped>
.greeting {
  /* 小屏 0.82rem，宽屏最多 1.02rem；用户调大字号时 rem 基数也跟着放大 */
  font-size: clamp(0.82rem, 0.62rem + 0.9vw, 1.02rem);
  line-height: 1.35;
  letter-spacing: 0.04em;
  color: var(--c-ink-soft);
  margin: 0;
  max-width: min(22rem, 62vw);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.greeting.is-right {
  text-align: right;
}
</style>
