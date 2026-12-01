<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { applyUpdate, isUpdateReady, onUpdateReadyChange } from '../../platform/pwa';

const { t } = useI18n();
const ready = ref(isUpdateReady());
let off: (() => void) | null = null;

onMounted(() => {
  off = onUpdateReadyChange(() => {
    ready.value = true;
  });
});
onUnmounted(() => off?.());
</script>

<template>
  <div v-if="ready" class="upd">
    <p class="text">{{ t('pwa.update') }}</p>
    <button class="act" type="button" @click="applyUpdate">{{ t('pwa.reload') }}</button>
  </div>
</template>

<style scoped>
.upd {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--c-line);
  background: color-mix(in srgb, var(--c-accent) 10%, var(--c-surface));
}
.text {
  margin: 0;
  flex: 1;
  font-size: 0.82rem;
  color: var(--c-ink-soft);
}
.act {
  min-height: 2rem;
  padding: 0 var(--space-3);
  flex: 0 0 auto;
  border: 1px solid var(--c-accent);
  border-radius: var(--radius-s);
  background: var(--c-accent);
  color: var(--c-on-accent);
  font-size: 0.82rem;
  cursor: pointer;
}
</style>
