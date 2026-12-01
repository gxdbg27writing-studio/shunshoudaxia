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
    <div v-if="withTime" class="time-wrap">
      <span class="time-label">{{ timeAriaLabel }}</span>
      <input
        class="time"
        type="time"
        step="60"
        :value="timeValue"
        :aria-label="timeAriaLabel"
        @input="onTime"
      />
      <UiIcon class="time-icon" name="calendar-clock" size="1rem" aria-hidden="true" />
    </div>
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
.time-wrap {
  position: relative;
  display: flex;
  flex: 0 0 7.3rem;
  align-items: center;
  min-width: 0;
  border-left: 1px solid var(--c-line);
}
.time-label {
  display: none;
}
.time {
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  min-height: 2.75rem;
  /* 华为 WebView 不认 ::-webkit-calendar-picker-indicator 的 display:none，原生 chevron 仍贴边；用 appearance:none 关闭原生外观 */
  -webkit-appearance: none;
  appearance: none;
  padding: 0 2.05rem 0 0.35rem;
  border: 0;
  background: transparent;
  color: var(--c-ink);
  font-size: 0.88rem;
  font-variant-numeric: tabular-nums;
}
.time:focus {
  outline: none;
}
/* 原生时间控件的右侧箭头在不同 WebView 里贴边不一致，隐藏后统一用自绘图标 */
.time::-webkit-calendar-picker-indicator {
  display: none;
}
.time-icon {
  position: absolute;
  top: 50%;
  right: 0.75rem;
  transform: translateY(-50%);
  color: var(--c-ink-soft);
  pointer-events: none;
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

/* 手机窄屏：日期单独一行，生产时间带标签独占下一行，避免日期被时分挤掉 */
@media (max-width: 25rem) {
  .date-field.has-time {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 2.75rem;
    grid-template-rows: auto auto;
  }
  .date-field.has-time .text {
    grid-column: 1;
    grid-row: 1;
  }
  .date-field.has-time .pick {
    grid-column: 2;
    grid-row: 1;
  }
  .date-field.has-time .time-wrap {
    grid-column: 1 / -1;
    grid-row: 2;
    border-left: 0;
    border-top: 1px solid var(--c-line);
  }
  .date-field.has-time .time-label {
    display: inline;
    flex: none;
    padding-left: var(--space-3);
    color: var(--c-ink-soft);
    font-size: 0.8rem;
    white-space: nowrap;
  }
  .date-field.has-time .time {
    min-height: 2.4rem;
  }
}
</style>
