<script setup lang="ts">
/**
 * 意见反馈：只走 GitHub Issues，不建服务端、不收邮箱。
 * 好处是反馈公开可查、能跟进；代价是需要一个 GitHub 账号。
 */
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import UiIcon from '../../ui/components/ui-icon.vue';
import { REPO_URL } from '../../ui/app-meta';
import { openExternal } from '../../platform/open-external';

const { t } = useI18n();

const NEW_ISSUE = `${REPO_URL}/issues/new?labels=feedback&title=${encodeURIComponent('[反馈] ')}`;
const ALL_ISSUES = `${REPO_URL}/issues`;
const SIGNUP = 'https://github.com/signup';

const tip = ref('');

async function go(url: string) {
  tip.value = '';
  const ok = await openExternal(url);
  if (!ok) tip.value = t('feedback.openFailed');
}

async function copy() {
  try {
    await navigator.clipboard.writeText(NEW_ISSUE);
    tip.value = t('feedback.copied');
  } catch {
    tip.value = NEW_ISSUE;
  }
}
</script>

<template>
  <section class="page">
    <div class="card intro">
      <h3><UiIcon name="bell" size="1.05rem" />{{ t('feedback.way') }}</h3>
      <p class="hint">{{ t('feedback.wayHint') }}</p>
    </div>

    <div class="card">
      <button class="entry primary" type="button" @click="go(NEW_ISSUE)">
        <span>{{ t('feedback.newIssue') }}</span>
        <UiIcon name="chevron-right" size="1rem" />
      </button>
      <button class="entry" type="button" @click="go(ALL_ISSUES)">
        <span>{{ t('feedback.allIssues') }}</span>
        <UiIcon name="chevron-right" size="1rem" />
      </button>
      <button class="entry" type="button" @click="copy">
        <span>{{ t('feedback.copyLink') }}</span>
        <UiIcon name="clipboard-paste" size="1rem" />
      </button>
    </div>

    <div class="card">
      <h3><UiIcon name="circle-help" size="1.05rem" />{{ t('feedback.firstTitle') }}</h3>
      <p class="hint">{{ t('feedback.firstHint') }}</p>
      <ul class="tips steps">
        <li>{{ t('feedback.step1') }}</li>
        <li>{{ t('feedback.step2') }}</li>
        <li>{{ t('feedback.step3') }}</li>
      </ul>
      <button class="entry primary" type="button" @click="go(SIGNUP)">
        <span>{{ t('feedback.signup') }}</span>
        <UiIcon name="chevron-right" size="1rem" />
      </button>
    </div>

    <div class="card">
      <h3><UiIcon name="info" size="1.05rem" />{{ t('feedback.tipsTitle') }}</h3>
      <ul class="tips">
        <li>{{ t('feedback.tip1') }}</li>
        <li>{{ t('feedback.tip2') }}</li>
        <li>{{ t('feedback.tip3') }}</li>
      </ul>
    </div>

    <p v-if="tip" class="tip">{{ tip }}</p>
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
  font-size: 0.92rem;
}
h3 :deep(.ui-icon) {
  color: var(--c-accent);
}
.hint {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.7;
  color: var(--c-ink-soft);
}

.entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 2.8rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--c-ink);
  font-family: var(--font-body);
  font-size: 0.88rem;
  cursor: pointer;
  text-align: left;
}
.entry + .entry {
  border-top: 1px solid var(--c-line);
  padding-top: var(--space-2);
  margin-top: var(--space-2);
}
.entry.primary {
  color: var(--c-accent);
}
.entry :deep(.ui-icon) {
  flex: 0 0 auto;
  color: var(--c-ink-faint);
}
.entry.primary :deep(.ui-icon) {
  color: var(--c-accent);
}

.tips {
  margin: 0;
  padding-left: 1.1rem;
  font-size: 0.78rem;
  line-height: 1.8;
  color: var(--c-ink-soft);
}
.tips li::marker {
  color: var(--c-accent);
}
.steps {
  margin-bottom: var(--space-1);
}
.steps li {
  margin: 0.15rem 0;
}

.tip {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.6;
  color: var(--c-ink-soft);
  word-break: break-all;
}
</style>
