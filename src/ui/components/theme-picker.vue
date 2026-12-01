<script setup lang="ts">
/**
 * 主题选择器：设置页与外观页共用。
 * 四张卡片各自带色板、名称、一句适用场景，选中态用勾 + 强调边框。
 */
import { useI18n } from 'vue-i18n';
import UiIcon from './ui-icon.vue';
import { setTheme, theme, themes, type ThemeMode } from '../theme/theme';

const { t } = useI18n();

function pick(key: ThemeMode) {
  setTheme(key);
}
</script>

<template>
  <div class="theme-picker" role="radiogroup" :aria-label="t('settings.theme')">
    <button
      v-for="th in themes"
      :key="th.key"
      class="theme-opt"
      :class="{ on: theme.mode === th.key }"
      type="button"
      role="radio"
      :aria-checked="theme.mode === th.key"
      @click="pick(th.key)"
    >
      <span class="swatches" aria-hidden="true">
        <i v-for="(color, i) in th.swatches" :key="i" :style="{ background: color }" />
      </span>
      <span class="copy">
        <strong>{{ t(th.labelKey) }}</strong>
        <small>{{ t(th.hintKey) }}</small>
      </span>
      <span class="tick" aria-hidden="true"><UiIcon name="check" size="0.8rem" /></span>
    </button>
  </div>
</template>

<style scoped>
.theme-picker {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8.4rem, 1fr));
  gap: var(--space-2);
  min-width: 0;
}

.theme-opt {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.45rem;
  min-width: 0;
  min-height: 5.4rem;
  padding: 0.65rem 0.7rem;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-surface-2);
  color: var(--c-ink);
  text-align: left;
  cursor: pointer;
  transition:
    background 140ms ease,
    border-color 140ms ease,
    color 140ms ease;
}
.theme-opt:hover {
  border-color: var(--c-line-strong);
  background: var(--c-surface);
}
.theme-opt.on {
  border-color: var(--c-accent);
  background: var(--c-accent-soft);
}

.swatches {
  display: flex;
  gap: 2px;
  height: 1.05rem;
  min-width: 0;
}
.swatches i {
  flex: 1 1 0;
  min-width: 0;
  border-radius: 3px;
}

.copy {
  display: flex;
  flex-direction: column;
  gap: 0.08rem;
  min-width: 0;
}
.copy strong {
  font-size: 0.86rem;
  font-weight: 600;
  line-height: 1.35;
  color: var(--c-ink);
}
.copy small {
  font-size: 0.68rem;
  line-height: 1.45;
  color: var(--c-ink-faint);
  word-break: break-word;
}

.tick {
  position: absolute;
  top: 0.42rem;
  right: 0.42rem;
  display: none;
  width: 1.25rem;
  height: 1.25rem;
  place-items: center;
  border-radius: 50%;
  background: var(--c-accent);
  color: var(--c-on-accent);
}
.theme-opt.on .tick {
  display: grid;
}
</style>
