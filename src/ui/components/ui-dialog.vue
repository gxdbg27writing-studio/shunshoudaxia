<script setup lang="ts">
/**
 * 通用弹窗（v3）：纸底 + 圆角卡片，点遮罩、点按钮或按 Esc 都关。
 * 只做展示，开关由调用方控制；打开时把焦点落在确认按钮上，键盘也能关。
 */
import { nextTick, ref, watch } from 'vue';

const props = defineProps<{
  open: boolean;
  title: string;
  okLabel: string;
  /** 可选的第二按钮；给了才显示，用于“返回修改”这类需要明确拒绝的操作 */
  cancelLabel?: string;
}>();
const emit = defineEmits<{ close: []; cancel: [] }>();

const okRef = ref<HTMLButtonElement | null>(null);

watch(
  () => props.open,
  (v) => {
    if (v) nextTick(() => okRef.value?.focus());
  },
);

function close() {
  emit('close');
}
</script>

<template>
  <teleport to="body">
    <div v-if="open" class="mask" @click.self="close" @keydown.esc="close">
      <div class="box" role="dialog" aria-modal="true" :aria-label="title">
        <h2 class="title">{{ title }}</h2>
        <div class="body"><slot /></div>
        <div class="actions">
          <button v-if="cancelLabel" class="cancel" type="button" @click="emit('cancel')">
            {{ cancelLabel }}
          </button>
          <button ref="okRef" class="ok" type="button" @click="close">{{ okLabel }}</button>
        </div>
      </div>
    </div>
  </teleport>
</template>

<style scoped>
.mask {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: var(--space-4);
  background: rgba(50, 42, 34, 0.28);
}

.box {
  width: min(22rem, 100%);
  padding: var(--space-4);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  box-shadow: var(--shadow-2);
}

.title {
  margin: 0 0 var(--space-2);
  font-family: var(--font-body);
  font-size: 1.05rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--c-ink);
}

.body {
  font-size: 0.86rem;
  line-height: 1.7;
  color: var(--c-ink-soft);
}

.actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.ok {
  display: block;
  flex: 1 1 auto;
  height: 2.5rem;
  border: 1px solid var(--c-accent);
  border-radius: var(--radius-s);
  background: var(--c-accent);
  color: #fffdf6;
  font-size: 0.9rem;
  letter-spacing: 0.06em;
  cursor: pointer;
}
.cancel {
  display: block;
  flex: 1 1 auto;
  height: 2.5rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink-soft);
  font-size: 0.9rem;
  cursor: pointer;
}
.ok:hover {
  filter: brightness(1.06);
}
.ok:focus-visible {
  outline: 2px solid var(--c-accent-soft);
  outline-offset: 2px;
}
</style>
