<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { kv, StorageKeys } from '../../platform/storage/kv';
import iconX from '../../assets/icons/x.svg';
import { isNativeShell } from '../../platform/storage/backend';
import {
  detectPlatform,
  hasInstallPrompt,
  isStandalone,
  onInstallPromptChange,
  promptInstall,
} from '../../platform/pwa';

const { t } = useI18n();

const dismissed = ref<boolean>(kv.get<boolean>(StorageKeys.uiInstallHint, false));
const platform = detectPlatform();
const canPrompt = ref(hasInstallPrompt());
const standalone = isStandalone();
const justInstalled = ref(false);
const result = ref('');

let off: (() => void) | null = null;
onMounted(() => {
  off = onInstallPromptChange(() => {
    canPrompt.value = hasInstallPrompt();
  });
  window.addEventListener('appinstalled', markInstalled);
});
onUnmounted(() => {
  off?.();
  window.removeEventListener('appinstalled', markInstalled);
});

function markInstalled() {
  justInstalled.value = true;
}

const nativeShell = isNativeShell();

const visible = computed(
  () =>
    !nativeShell &&
    !dismissed.value &&
    !standalone &&
    !justInstalled.value &&
    (canPrompt.value || platform !== 'other'),
);

const message = computed(() => {
  if (platform === 'wechat') return t('pwa.wechat');
  if (platform === 'ios') return t('pwa.ios');
  return t('pwa.prompt');
});

async function install() {
  const outcome = await promptInstall();
  result.value = outcome === 'accepted' ? t('pwa.accepted') : '';
  if (outcome === 'accepted') justInstalled.value = true;
  if (outcome !== 'unavailable') {
    canPrompt.value = hasInstallPrompt();
  }
}

function close() {
  dismissed.value = true;
  kv.set(StorageKeys.uiInstallHint, true);
}
</script>

<template>
  <div v-if="visible" class="hint">
    <p class="text">{{ message }}</p>
    <div class="ops">
      <button v-if="canPrompt" class="act" type="button" @click="install">{{ t('pwa.install') }}</button>
      <button class="close" type="button" :aria-label="t('common.close')" @click="close">
        <img :src="iconX" alt="" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.hint {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--c-line);
  border-left: 3px solid var(--c-accent);
  border-radius: var(--radius-s);
  background: var(--c-surface);
}
.text {
  margin: 0;
  flex: 1;
  font-size: 0.85rem;
  color: var(--c-ink-soft);
  line-height: 1.5;
}
.ops {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: 0 0 auto;
}
.act {
  min-height: 2rem;
  padding: 0 0.25rem;
  border: 0;
  background: none;
  color: var(--c-accent);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  cursor: pointer;
}
.act:hover {
  color: var(--c-ink);
}
.act:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 2px;
  border-radius: var(--radius-s);
}
.close {
  width: 2rem;
  height: 2rem;
  border: 0;
  background: none;
  display: grid;
  place-items: center;
  color: var(--c-ink-faint);
  cursor: pointer;
  padding: 0;
}
.close img {
  width: 0.9rem;
  height: 0.9rem;
  display: block;
  opacity: 0.55;
}
.close:hover img {
  opacity: 1;
}
</style>
