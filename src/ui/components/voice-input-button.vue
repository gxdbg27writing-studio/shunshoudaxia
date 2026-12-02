<script setup lang="ts">
/**
 * 语音输入按钮：点一下开始、再点结束；识别文本只 emit，不自动提交。
 * 失败时弹窗给「重试 / 改用键盘」，不把用户卡死。
 */
import { computed, onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import UiIcon from './ui-icon.vue';
import UiDialog from './ui-dialog.vue';
import {
  startVoice,
  voiceSupported,
  VoiceError,
  type VoiceErrorCode,
  type VoiceHandle,
} from '../../platform/voice';

const props = withDefaults(defineProps<{ lang?: string; disabled?: boolean }>(), {
  lang: 'zh-CN',
  disabled: false,
});
const emit = defineEmits<{ result: [text: string]; keyboard: [] }>();
const { t } = useI18n();

const listening = ref(false);
const busy = ref(false);
const error = ref<VoiceErrorCode | null>(null);
const errorOpen = ref(false);
let handle: VoiceHandle | null = null;

const canRetry = computed(() => error.value !== 'unsupported');

const errorText = computed(() => t(`voice.error.${error.value ?? 'unknown'}`));

function showError(code: VoiceErrorCode) {
  error.value = code;
  errorOpen.value = true;
}

async function toggle() {
  if (props.disabled) return;
  if (listening.value && handle) {
    busy.value = true;
    try {
      await handle.stop();
    } finally {
      handle = null;
      listening.value = false;
      busy.value = false;
    }
    return;
  }
  if (!voiceSupported()) {
    showError('unsupported');
    return;
  }
  busy.value = true;
  try {
    handle = await startVoice(
      props.lang,
      (text) => emit('result', text),
      (value) => {
        listening.value = value;
      },
    );
  } catch (err) {
    listening.value = false;
    handle = null;
    showError(err instanceof VoiceError ? err.code : 'unknown');
  } finally {
    busy.value = false;
  }
}

function retry() {
  errorOpen.value = false;
  void toggle();
}

function useKeyboard() {
  errorOpen.value = false;
  emit('keyboard');
}

onBeforeUnmount(() => {
  void handle?.stop();
});
</script>

<template>
  <button
    class="voice-btn"
    :class="{ 'is-listening': listening }"
    type="button"
    :disabled="disabled || busy"
    :aria-label="listening ? t('voice.stop') : t('voice.start')"
    :aria-pressed="listening"
    :title="listening ? t('voice.stop') : t('voice.start')"
    @click="toggle"
  >
    <span v-if="listening" class="voice-pulse" aria-hidden="true" />
    <UiIcon name="mic" size="1rem" />
  </button>

  <UiDialog
    :open="errorOpen"
    :title="t('voice.unavailableTitle')"
    :ok-label="canRetry ? t('voice.retry') : t('voice.useKeyboard')"
    :cancel-label="canRetry ? t('voice.useKeyboard') : undefined"
    @ok="canRetry ? retry() : useKeyboard()"
    @cancel="useKeyboard"
    @close="errorOpen = false"
  >
    <p class="voice-error">{{ errorText }}</p>
  </UiDialog>
</template>

<style scoped>
.voice-btn {
  position: relative;
  flex: 0 0 auto;
  width: 2.2rem;
  height: 2.2rem;
  display: grid;
  place-items: center;
  padding: 0;
  border: 1px solid var(--c-line-strong);
  border-radius: 50%;
  background: var(--c-surface);
  color: var(--c-accent);
  cursor: pointer;
  transition:
    background 140ms ease,
    border-color 140ms ease,
    color 140ms ease;
}
.voice-btn:hover:not(:disabled) {
  background: var(--c-accent-soft);
  border-color: var(--c-accent);
}
.voice-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.voice-btn.is-listening {
  border-color: var(--c-accent);
  background: var(--c-accent);
  color: var(--c-on-accent);
}
.voice-pulse {
  position: absolute;
  inset: -4px;
  border: 2px solid var(--c-accent);
  border-radius: 50%;
  opacity: 0.7;
  animation: voice-pulse 1.1s ease-out infinite;
  pointer-events: none;
}
@keyframes voice-pulse {
  0% {
    transform: scale(0.9);
    opacity: 0.7;
  }
  100% {
    transform: scale(1.35);
    opacity: 0;
  }
}
.voice-error {
  margin: 0;
  line-height: 1.7;
}
@media (prefers-reduced-motion: reduce) {
  .voice-pulse {
    animation: none;
  }
}
</style>
