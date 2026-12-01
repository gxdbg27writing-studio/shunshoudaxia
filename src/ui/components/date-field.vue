<script setup lang="ts">
/**
 * 日期输入：文字 + 日期选择双模式（需求 -22）。
 * - 文字模式：能接受 2026-11-20 / 11-20 / 20261120 / 2026年11月20日 等写法（解析在 core/date）；
 * - 选择模式：右侧日历按钮拉起系统原生日历，选完回填标准 YYYY-MM-DD。
 * 不用 <input type="date"> 当主输入：桌面端会冒出原生小图标与分隔线，与主题不搭。
 */
import { computed, ref } from 'vue';
import UiIcon from './ui-icon.vue';
import { fmtDate, parseDate, todayParts } from '../../core/date/shelf';

const props = defineProps<{
  modelValue: string;
  placeholder?: string;
  ariaLabel?: string;
  /** 生产日期选小时制时，在同一行补一个时分输入 */
  withTime?: boolean;
  timeValue?: string;
  timeAriaLabel?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [string];
  'update:time': [string];
}>();

const native = ref<HTMLInputElement | null>(null);

/** 原生输入框只认 YYYY-MM-DD，先把用户写的各种写法归一化 */
const nativeValue = computed(() => {
  const d = parseDate(props.modelValue);
  return d ? fmtDate(d) : fmtDate(todayParts());
});

function onInput(e: Event) {
  emit('update:modelValue', (e.target as HTMLInputElement).value);
}

function pick() {
  const el = native.value;
  if (!el) return;
  // 先清空：不然用户选中的正好是当前值，change 不触发，日期回填不了
  el.value = '';
  const withPicker = el as HTMLInputElement & { showPicker?: () => void };
  try {
    if (typeof withPicker.showPicker === 'function') withPicker.showPicker();
    else el.click();
  } catch {
    el.click();
  }
}

function onNative(e: Event) {
  const v = (e.target as HTMLInputElement).value;
  if (v) emit('update:modelValue', v);
}

function onTime(e: Event) {
  emit('update:time', (e.target as HTMLInputElement).value);
}
</script>

<template>
  <div class="date-field" :class="{ 'has-time': withTime }">
    <input
      class="text"
      type="text"
      inputmode="numeric"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="ariaLabel"
      @input="onInput"
    />
    <input
      v-if="withTime"
      class="time"
      type="time"
      step="60"
      :value="timeValue"
      :aria-label="timeAriaLabel"
      @input="onTime"
    />
    <button class="pick" type="button" :aria-label="ariaLabel" @click="pick">
      <UiIcon name="calendar" size="1rem" />
    </button>
    <input
      ref="native"
      class="native"
      type="date"
      tabindex="-1"
      aria-hidden="true"
      :value="nativeValue"
      @change="onNative"
      @input="onNative"
    />
  </div>
</template>

<style scoped>
.date-field {
  position: relative;
  display: flex;
  align-items: stretch;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  overflow: hidden;
}
.date-field:focus-within {
  border-color: var(--c-accent);
}

.text {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0 var(--space-3);
  border: 0;
  background: transparent;
  color: var(--c-ink);
  font-size: 0.95rem;
}
.text:focus {
  outline: none;
}

/* 小时制：日期与时分共用一个外框，日期仍占主要宽度 */
.date-field.has-time .text {
  flex: 1 1 6rem;
}
.time {
  flex: 0 0 6.2rem;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0 0.3rem;
  border: 0;
  border-left: 1px solid var(--c-line);
  background: transparent;
  color: var(--c-ink);
  font-size: 0.88rem;
  font-variant-numeric: tabular-nums;
}
.time:focus {
  outline: none;
}
.time::-webkit-calendar-picker-indicator {
  opacity: 0.55;
}

.pick {
  flex: 0 0 2.75rem;
  min-width: 2.75rem;
  border: 0;
  border-left: 1px solid var(--c-line);
  background: var(--c-surface-2);
  color: var(--c-ink-soft);
  cursor: pointer;
  display: grid;
  place-items: center;
}
.pick:hover {
  background: var(--c-accent-soft);
  color: var(--c-accent);
}
.pick:active {
  background: var(--c-accent);
  color: var(--c-on-accent);
}

/* 原生日历只用来弹选择器，不参与布局 */
.native {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
</style>
