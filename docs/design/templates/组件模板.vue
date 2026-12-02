<script setup lang="ts">
/**
 * 组件模板（复制到 src/ui/components/<kebab-name>.vue 后改名使用）
 *
 * 约定：
 * 1. 文件名 kebab-case；组件名在模板里用 PascalCase。
 * 2. 组件不感知业务：只接收 props、抛事件，不读 store、不读路由、不调 i18n。
 * 3. 状态用 v-model（modelValue + update:modelValue），不要用自定义的 value/input 命名。
 * 4. 尺寸只允许两档：默认与 sm；颜色只取自 tokens。
 * 5. 可访问性：交互控件必须带 ariaLabel 或 aria-label，纯图标按钮必须补 aria-label。
 */
import { computed } from 'vue';
import UiIcon from './ui-icon.vue';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    placeholder?: string;
    ariaLabel?: string;
    disabled?: boolean;
  }>(),
  { placeholder: '', ariaLabel: undefined, disabled: false },
);

const emit = defineEmits<{ 'update:modelValue': [string] }>();

const text = computed(() => props.modelValue ?? '');

function onInput(e: Event) {
  emit('update:modelValue', (e.target as HTMLInputElement).value);
}

function clear() {
  emit('update:modelValue', '');
}
</script>

<template>
  <div class="comp" :class="{ 'is-disabled': disabled }">
    <input
      class="comp-input"
      type="text"
      :value="text"
      :placeholder="placeholder"
      :aria-label="ariaLabel"
      :disabled="disabled"
      @input="onInput"
    />
    <button
      v-if="text"
      class="comp-clear"
      type="button"
      aria-label="clear"
      :disabled="disabled"
      @click="clear"
    >
      <UiIcon name="x" />
    </button>
  </div>
</template>

<style scoped>
.comp {
  display: flex;
  align-items: center;
  height: 2.75rem;
  padding: 0 0.5rem 0 0.85rem;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}

.comp:focus-within {
  border-color: var(--c-accent);
  box-shadow: 0 0 0 3px var(--c-accent-soft);
}

.comp.is-disabled {
  opacity: 0.45;
}

.comp-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  font-size: 0.95rem;
  outline: none;
}

.comp-input::placeholder {
  color: var(--c-ink-faint);
}

.comp-clear {
  width: 1.75rem;
  height: 1.75rem;
  border: 0;
  border-radius: var(--radius-s);
  background: transparent;
  color: var(--c-ink-faint);
  font-size: 0.95rem;
  cursor: pointer;
}

.comp-clear:hover {
  color: var(--c-accent);
  background: var(--c-accent-soft);
}
</style>

