<script setup lang="ts">
/** 使用说明：单独一页，按工具分节，照着做即可。 */
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import UiIcon from '../../ui/components/ui-icon.vue';

const { t, tm } = useI18n();

const flow = computed(() => tm('settings.tutorialSteps') as string[]);

const tools = computed(() => [
  {
    key: 'shelf',
    icon: 'calendar-days',
    title: t('guide.shelfTitle'),
    steps: tm('guide.shelfSteps') as string[],
  },
  {
    key: 'convert',
    icon: 'scale',
    title: t('guide.convertTitle'),
    steps: tm('guide.convertSteps') as string[],
  },
  {
    key: 'notes',
    icon: 'notebook-pen',
    title: t('guide.notesTitle'),
    steps: tm('guide.notesSteps') as string[],
  },
]);

const tips = computed(() => tm('guide.tips') as string[]);
</script>

<template>
  <section class="page">
    <header class="head">
      <h2>{{ t('guide.title') }}</h2>
      <p>{{ t('guide.lead') }}</p>
    </header>

    <div class="card flow">
      <h3><UiIcon name="book-open" size="1rem" />{{ t('guide.flowTitle') }}</h3>
      <ol>
        <li v-for="(s, i) in flow" :key="i">{{ s }}</li>
      </ol>
    </div>

    <div v-for="tool in tools" :key="tool.key" class="card">
      <h3><UiIcon :name="tool.icon" size="1rem" />{{ tool.title }}</h3>
      <ol>
        <li v-for="(s, i) in tool.steps" :key="i">{{ s }}</li>
      </ol>
    </div>

    <div class="card tips">
      <h3><UiIcon name="info" size="1rem" />{{ t('guide.tipsTitle') }}</h3>
      <ul>
        <li v-for="(s, i) in tips" :key="i">{{ s }}</li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.head h2 {
  display: none;
}
.head p {
  margin: 0;
  font-size: 0.8rem;
  color: var(--c-ink-faint);
}

.card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
h3 {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--c-ink);
}
h3 :deep(.ui-icon) {
  color: var(--c-accent);
}

ol,
ul {
  margin: 0;
  padding-left: 1.15rem;
  font-size: 0.86rem;
  line-height: 1.85;
  color: var(--c-ink-soft);
}
li {
  margin: 0.15rem 0;
}
li::marker {
  color: var(--c-accent);
}
</style>
