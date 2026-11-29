<script setup lang="ts">
/** 关于：版本、检查更新、许可、源码地址、条款入口、来源与免责。 */
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import UiIcon from '../../ui/components/ui-icon.vue';
import { APP_VERSION, BUILD_ID, LICENSE, REPO_URL } from '../../ui/app-meta';
import { checkUpdate } from '../../platform/update';

const { t } = useI18n();
const router = useRouter();

const checking = ref(false);
const result = ref<{ kind: 'latest' | 'newer' | 'failed'; latest?: string; url?: string } | null>(null);

async function onCheck() {
  if (checking.value) return;
  checking.value = true;
  result.value = null;
  const r = await checkUpdate();
  checking.value = false;
  if (!r.ok) result.value = { kind: 'failed' };
  else if (r.newer) result.value = { kind: 'newer', latest: r.latest, url: r.url };
  else result.value = { kind: 'latest', latest: r.latest };
}

function openLink(url?: string) {
  if (url) window.open(url, '_blank', 'noopener');
}
</script>

<template>
  <section class="page">
    <header class="head">
      <h2>{{ t('about.title') }}</h2>
    </header>

    <div class="mark">
      <span class="seal">匣</span>
      <div>
        <strong>{{ t('app.name') }}</strong>
        <em>{{ t('app.tagline') }}</em>
      </div>
    </div>

    <div class="meta">
      <div class="mrow">
        <span>{{ t('about.version') }}</span><strong>{{ APP_VERSION }}</strong>
      </div>
      <div v-if="BUILD_ID" class="mrow">
        <span>{{ t('about.build') }}</span><strong>{{ BUILD_ID }}</strong>
      </div>
      <div class="mrow">
        <span>{{ t('about.license') }}</span><strong>{{ LICENSE }}</strong>
      </div>
      <div class="mrow">
        <span>{{ t('about.dataPath') }}</span><strong>{{ t('about.dataPathValue') }}</strong>
      </div>
    </div>

    <div class="card">
      <h3><UiIcon name="database" size="1rem" />{{ t('about.source') }}</h3>
      <p class="hint">{{ t('about.sourceHint') }}</p>
      <a class="link" :href="REPO_URL" target="_blank" rel="noopener noreferrer">{{ REPO_URL }}</a>
    </div>

    <div class="card">
      <h3><UiIcon name="download" size="1rem" />{{ t('about.check') }}</h3>
      <button class="btn" type="button" :disabled="checking" @click="onCheck">
        {{ checking ? t('about.checking') : t('about.check') }}
      </button>
      <p v-if="result?.kind === 'latest'" class="note ok">{{ t('about.latest') }}</p>
      <p v-else-if="result?.kind === 'failed'" class="bad">{{ t('about.failed') }}</p>
      <template v-else-if="result?.kind === 'newer'">
        <p class="ok">{{ t('about.newer', { v: result.latest ?? '' }) }}</p>
        <button class="btn is-accent" type="button" @click="openLink(result.url)">
          {{ t('about.download') }}
        </button>
      </template>
    </div>

    <div class="card">
      <h3><UiIcon name="info" size="1rem" />{{ t('about.sources') }}</h3>
      <p class="hint">{{ t('about.sourcesText') }}</p>
      <p class="note">
        <strong>{{ t('about.disclaimer') }}：</strong>{{ t('about.disclaimerText') }}
      </p>
    </div>

    <div class="card">
      <button class="entry" type="button" @click="router.push({ name: 'terms' })">
        <span>{{ t('about.terms') }}</span><UiIcon name="chevron-right" size="1rem" />
      </button>
      <button class="entry" type="button" @click="router.push({ name: 'privacy' })">
        <span>{{ t('about.privacy') }}</span><UiIcon name="chevron-right" size="1rem" />
      </button>
      <button class="entry" type="button" @click="router.push({ name: 'third' })">
        <span>{{ t('about.third') }}</span><UiIcon name="chevron-right" size="1rem" />
      </button>
      <button class="entry" type="button" @click="router.push({ name: 'feedback' })">
        <span>{{ t('feedback.title') }}</span><UiIcon name="chevron-right" size="1rem" />
      </button>
    </div>

    <p class="thanks">{{ t('about.thanks') }}</p>
    <p class="copy">{{ t('about.copyright') }}</p>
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

.mark {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}
.seal {
  width: 2.6rem;
  height: 2.6rem;
  display: grid;
  place-items: center;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-accent);
  font-family: var(--font-brand);
  font-size: 1.45rem;
  line-height: 1;
}
.mark strong {
  display: block;
  font-family: var(--font-brand);
  font-size: 1.25rem;
  letter-spacing: 0.1em;
}
.mark em {
  display: block;
  margin-top: 0.15rem;
  font-style: normal;
  font-size: 0.78rem;
  color: var(--c-ink-faint);
}

.meta {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  overflow: hidden;
}
.mrow {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: var(--space-3) var(--space-4);
  font-size: 0.85rem;
}
.mrow + .mrow {
  border-top: 1px solid var(--c-line);
}
.mrow span {
  color: var(--c-ink-soft);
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
  color: var(--c-ink-faint);
}
.link {
  font-size: 0.82rem;
  color: var(--c-accent);
  word-break: break-all;
  text-underline-offset: 3px;
}

.entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 2.6rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--c-ink);
  font-size: 0.88rem;
  cursor: pointer;
}
.entry + .entry {
  border-top: 1px solid var(--c-line);
  padding-top: var(--space-2);
  margin-top: var(--space-2);
}
.entry :deep(.ui-icon) {
  color: var(--c-ink-faint);
}

.note {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.7;
  color: var(--c-ink-soft);
}
.note strong {
  color: var(--c-ink);
  font-weight: 600;
}

.btn {
  align-self: flex-start;
  min-height: 2.5rem;
  padding: 0 1.4rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink);
  font-family: var(--font-body);
  font-size: 0.85rem;
  letter-spacing: 0.04em;
  cursor: pointer;
}
.btn:disabled {
  opacity: 0.55;
  cursor: default;
}
.btn.is-accent {
  border-color: var(--c-accent);
  background: var(--c-accent);
  color: #fffdf6;
}

.thanks,
.copy {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.7;
  color: var(--c-ink-faint);
}
.copy {
  text-align: center;
}
</style>
