<script setup lang="ts">
/**
 * 设置页：只放入口，不放具体内容。
 * 每一项点进去是独立单页（外观 / 数据 / 说明 / 条款 / 关于），
 * 这样手机上不用一路往下翻，也符合「一页一件事」。
 */
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import UiIcon from '../../ui/components/ui-icon.vue';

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
    <header class="head">
      <h2>{{ t('settings.title') }}</h2>
      <p>{{ t('hub.subtitle') }}</p>
    </header>

    <section v-for="g in groups" :key="g.title" class="group">
      <h3 class="gh">{{ t(g.title) }}</h3>
      <div class="list">
        <button
          v-for="item in g.items"
          :key="item.name"
          class="entry"
          type="button"
          @click="router.push({ name: item.name })"
        >
          <span class="ico"><UiIcon :name="item.icon" size="1.15rem" /></span>
          <span class="txt">
            <strong>{{ t(item.label) }}</strong>
            <em>{{ t(item.hint) }}</em>
          </span>
          <UiIcon name="chevron-right" size="1rem" />
        </button>
      </div>
    </section>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}
.head h2 {
  display: none;
}
.head p {
  margin: 0;
  font-size: 0.8rem;
  color: var(--c-ink-faint);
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

.list {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  overflow: hidden;
}

.entry {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 3.5rem;
  padding: var(--space-3) var(--space-4);
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
  color: var(--c-ink);
  transition: background 120ms ease;
}
.entry + .entry {
  border-top: 1px solid var(--c-line);
}
.entry:hover {
  background: var(--c-accent-soft);
}

.ico {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  color: var(--c-accent);
}
.txt {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
  flex: 1 1 auto;
}
.txt strong {
  font-size: 0.95rem;
  font-weight: 600;
}
.txt em {
  font-style: normal;
  font-size: 0.76rem;
  color: var(--c-ink-faint);
}

.entry :deep(.ui-icon:last-child) {
  color: var(--c-ink-faint);
}
</style>
