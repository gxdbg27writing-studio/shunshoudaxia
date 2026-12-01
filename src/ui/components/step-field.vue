<script setup lang="ts">
/**
 * 数量步进控件：− / 输入框 / +。
 * 用 type="text" 而不是 number：桌面端不要再冒出原生上下箭头与分隔线（需求 -24）。
 */
import { computed } from 'vue';
import UiIcon from './ui-icon.vue';
import { normalizeNumber, stepValue } from '../../core/step';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    min?: number;
    max?: number;
    step?: number;
    placeholder?: string;
    ariaLabel?: string;
    disabled?: boolean;
  }>(),
  { min: undefined, max: undefined, step: 1, placeholder: '—', ariaLabel: undefined, disabled: false },
);

const emit = defineEmits<{ 'update:modelValue': [string] }>();

const bounds = computed(() => ({ min: props.min, max: props.max }));

function bump(delta: number) {
  if (props.disabled) return;
  emit('update:modelValue', stepValue(props.modelValue, delta, bounds.value));
}

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value;
  emit('update:modelValue', normalizeNumber(raw));
}
</script>

<template>
  <div class="stepper" :class="{ disabled }">
    <button class="btn" type="button" :disabled="disabled" aria-label="minus" @click="bump(-step)">
      <UiIcon name="minus" size="0.95rem" />
    </button>
    <input
      :value="modelValue"
      type="text"
      inputmode="decimal"
      :placeholder="placeholder"
      :aria-label="ariaLabel"
      :disabled="disabled"
      @input="onInput"
    />
    <button class="btn" type="button" :disabled="disabled" aria-label="plus" @click="bump(step)">
      <UiIcon name="plus" size="0.95rem" />
    </button>
  </div>
</template>

<style scoped>
.stepper {
  display: inline-flex;
  align-items: stretch;
  min-height: 2.4rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  overflow: hidden;
}
.stepper.disabled {
  opacity: 0.55;
}

.btn {
  flex: 0 0 2.5rem;
  min-width: 2.5rem;
  border: 0;
  background: var(--c-surface-2);
  color: var(--c-ink-soft);
  cursor: pointer;
  line-height: 1;
  display: grid;
  place-items: center;
  transition:
    background 120ms ease,
    color 120ms ease;
}
.btn:hover:not(:disabled) {
  background: var(--c-accent-soft);
  color: var(--c-accent);
}
.btn:active:not(:disabled) {
  background: var(--c-accent);
  color: var(--c-on-accent);
}
.btn:disabled {
  cursor: default;
}

input {
  flex: 1 1 4.5rem;
  min-width: 4.5rem;
  width: auto;
  border: 0;
  border-left: 1px solid var(--c-line);
  border-right: 1px solid var(--c-line);
  background: var(--c-surface);
  color: var(--c-ink);
  font-family: var(--font-body);
  font-size: 0.95rem;
  text-align: center;
  padding: 0 0.2rem;
}
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  appearance: none;
  margin: 0;
}
input:focus {
  outline: none;
  background: var(--c-surface-2);
}
</style>
