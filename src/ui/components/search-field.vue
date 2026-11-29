<script setup lang="ts">
/*
 * 搜索框：统一首页/记事本的输入样式。
 * 图标在前，边框挂在外层 label 上，input 自身不带边框（见 .search input:focus）。
 */
import UiIcon from './ui-icon.vue';

withDefaults(defineProps<{ modelValue: string; placeholder: string; ariaLabel?: string }>(), {
  ariaLabel: '',
});

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
</script>

<template>
  <label class="search">
    <UiIcon name="search" size="1rem" />
    <input
      :value="modelValue"
      type="search"
      :placeholder="placeholder"
      :aria-label="ariaLabel || placeholder"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
  </label>
</template>

<style scoped>
.search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.6rem;
  min-width: 0;
  padding: 0 var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: 0.6rem;
  background: var(--c-surface);
  color: var(--c-ink-faint);
}
.search:focus-within {
  border-color: var(--c-accent);
  box-shadow: 0 0 0 2px var(--c-accent-soft);
}
.search input {
  flex: 1;
  min-width: 0;
  padding: 0.45rem 0;
  border: 0;
  background: none;
  color: var(--c-ink);
  font: inherit;
  font-size: 0.92rem;
}
.search input:focus {
  outline: none;
}
.search input::-webkit-search-cancel-button {
  display: none;
}
</style>
