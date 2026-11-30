<script setup lang="ts">
/** 外观设置：字号档位、语言切换、问候语开关。改完即时生效，不用刷新。 */
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHead from '../../ui/components/page-head.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import { toggleLocale } from '../../i18n';
import { SCALES, readScale, setScale, type Scale } from '../../ui/theme/scale';
import { setTheme, theme, themes, type ThemeMode } from '../../ui/theme/theme';
import { prefs, setGreeting } from '../../ui/theme/prefs';

const { t, locale } = useI18n();
const scale = ref<Scale>(readScale());

const isZh = computed(() => locale.value === 'zh-CN');
const langName = computed(() => (isZh.value ? t('settings.langZh') : t('settings.langEn')));
const langSwitch = computed(() => (isZh.value ? t('settings.langSwitchToEn') : t('settings.langSwitchToZh')));

function pick(key: Scale) {
  scale.value = key;
  setScale(key);
}

function pickTheme(key: ThemeMode) {
  setTheme(key);
}
</script>

<template>
  <section class="page">
    <PageHead :title="t('hub.appearance')" />

    <div class="card">
      <div class="row">
        <span class="rl"><UiIcon name="a-large-small" size="1rem" />{{ t('settings.scale') }}</span>
        <div class="seg" role="group" :aria-label="t('settings.scale')">
          <button
            v-for="s in SCALES"
            :key="s.key"
            type="button"
            :class="{ on: scale === s.key }"
            @click="pick(s.key)"
          >
            {{ t('settings.' + s.key) }}
          </button>
        </div>
      </div>
      <p class="hint">{{ t('settings.scaleHint') }}</p>

      <div class="row">
        <span class="rl"><UiIcon name="sliders-horizontal" size="1rem" />{{ t('settings.theme') }}</span>
        <div class="seg" role="group" :aria-label="t('settings.theme')">
          <button
            v-for="th in themes"
            :key="th.key"
            type="button"
            :class="{ on: theme.mode === th.key }"
            @click="pickTheme(th.key)"
          >
            {{ th.key === 'colorblind' ? t('settings.themeColorblind') : t('settings.themeNormal') }}
          </button>
        </div>
      </div>
      <p class="hint">{{ t('settings.themeHint') }}</p>

      <div class="row">
        <span class="rl"><UiIcon name="globe" size="1rem" />{{ t('settings.language') }}</span>
        <strong class="now">{{ langName }}</strong>
      </div>
      <button class="ghost" type="button" @click="toggleLocale()">{{ langSwitch }}</button>

      <div class="row">
        <span class="rl"><UiIcon name="sun" size="1rem" />{{ t('settings.greeting') }}</span>
        <button
          class="switch"
          type="button"
          role="switch"
          :aria-checked="prefs.greeting"
          @click="setGreeting(!prefs.greeting)"
        >
          <span class="knob" />
          <em>{{ prefs.greeting ? t('common.on') : t('common.off') }}</em>
        </button>
      </div>
      <p class="hint">{{ t('settings.greetingHint') }}</p>
    </div>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.rl {
  display: inline-flex;
  align-items: center;
  gap: 0.42rem;
  font-size: 0.9rem;
  color: var(--c-ink-soft);
}
.rl :deep(.ui-icon) {
  color: var(--c-ink-faint);
}

.seg {
  display: flex;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  overflow: hidden;
}
.seg button {
  min-width: 2.4rem;
  min-height: 2rem;
  border: 0;
  background: var(--c-bg);
  color: var(--c-ink-soft);
  font-size: 0.85rem;
  cursor: pointer;
  transition:
    background 120ms ease,
    color 120ms ease;
}
.seg button + button {
  border-left: 1px solid var(--c-line-strong);
}
.seg button.on {
  background: var(--c-accent);
  color: var(--c-surface);
}

.now {
  font-size: 0.95rem;
}
.ghost {
  width: 100%;
  min-height: 2.6rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  color: var(--c-ink);
  font-size: 0.92rem;
  cursor: pointer;
}

.switch {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2rem;
  padding: 0 0.85rem 0 0.2rem;
  border: 1px solid var(--c-line-strong);
  border-radius: 999px;
  background: var(--c-bg);
  color: var(--c-ink-soft);
  cursor: pointer;
  font-size: 0.85rem;
}
.switch .knob {
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  background: var(--c-ink-faint);
  transition: background 140ms ease;
}
.switch em {
  font-style: normal;
}
.switch[aria-checked='true'] {
  border-color: var(--c-accent);
  background: var(--c-accent-soft);
  color: var(--c-accent);
  flex-direction: row-reverse;
  padding: 0 0.2rem 0 0.85rem;
}
.switch[aria-checked='true'] .knob {
  background: var(--c-accent);
}

.hint {
  margin: 0;
  font-size: 0.78rem;
  color: var(--c-ink-faint);
}
</style>
