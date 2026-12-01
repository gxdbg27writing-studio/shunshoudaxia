<script setup lang="ts">
/**
 * 设置页：只放入口，不放具体内容。
 * 每一项点进去是独立单页（外观 / 数据 / 说明 / 条款 / 关于），
 * 这样手机上不用一路往下翻，也符合「一页一件事」。
 */
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import PageHead from '../../ui/components/page-head.vue';
import SettingRow from '../../ui/components/setting-row.vue';
import UiList from '../../ui/components/ui-list.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import ThemePicker from '../../ui/components/theme-picker.vue';

const { t } = useI18n();
const router = useRouter();

interface Entry {
  name: string;
  icon: string;
  label: string;
  hint: string;
}

const groups: { title: string; items: Entry[] }[] = [
  {
    title: 'hub.groupBasic',
    items: [
      { name: 'appearance', icon: 'sliders-horizontal', label: 'hub.appearance', hint: 'hub.appearanceHint' },
      { name: 'data', icon: 'database', label: 'hub.data', hint: 'hub.dataHint' },
      { name: 'network', icon: 'globe', label: 'hub.network', hint: 'hub.networkHint' },
      { name: 'records', icon: 'calendar-clock', label: 'hub.records', hint: 'hub.recordsHint' },
    ],
  },
  {
    title: 'hub.groupHelp',
    items: [
      { name: 'guide', icon: 'book-open', label: 'hub.guide', hint: 'hub.guideHint' },
      { name: 'terms', icon: 'clipboard-paste', label: 'hub.terms', hint: 'hub.termsHint' },
      { name: 'privacy', icon: 'info', label: 'hub.privacy', hint: 'hub.privacyHint' },
      { name: 'third', icon: 'book-open', label: 'hub.third', hint: 'hub.thirdHint' },
    ],
  },
  {
    title: 'hub.groupAbout',
    items: [
      { name: 'about', icon: 'info', label: 'hub.about', hint: 'hub.aboutHint' },
      { name: 'feedback', icon: 'bell', label: 'hub.feedback', hint: 'hub.feedbackHint' },
    ],
  },
];

// 规范对照页只在开发态出现，正式包看不到（需求 -28）
if (import.meta.env.DEV) {
  groups[2].items.push({
    name: 'spec',
    icon: 'clipboard-paste',
    label: '组件规范对照',
    hint: '颜色 / 字号 / 控件样本',
  });
}
</script>

<template>
  <section class="page">
    <PageHead :title="t('settings.title')" />

    <section class="theme-card">
      <div class="row">
        <span class="rl"><UiIcon name="sliders-horizontal" size="1rem" />{{ t('settings.theme') }}</span>
      </div>
      <ThemePicker />
      <p class="hint">{{ t('settings.themeHint') }}</p>
    </section>

    <section v-for="g in groups" :key="g.title" class="group">
      <h3 class="gh">{{ t(g.title) }}</h3>
      <UiList>
        <SettingRow
          v-for="item in g.items"
          :key="item.name"
          :icon="item.icon"
          :label="t(item.label)"
          :hint="t(item.hint)"
          @click="router.push({ name: item.name })"
        />
      </UiList>
    </section>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.gh {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--c-ink-faint);
}

.entry :deep(.ui-icon:last-child) {
  color: var(--c-ink-faint);
}

.theme-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  flex-wrap: wrap;
}
.rl {
  display: inline-flex;
  align-items: center;
  gap: 0.42rem;
  font-size: 0.9rem;
  color: var(--c-ink-soft);
}
.hint {
  margin: 0;
  font-size: 0.78rem;
  color: var(--c-ink-faint);
}
</style>
