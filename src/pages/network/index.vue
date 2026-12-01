<script setup lang="ts">
/**
 * 联网数据更新：全应用唯一的手动更新入口。
 * 现在接入的是货币汇率；以后新增需要联网的数据也挂到这里，不做后台定时拉取。
 */
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHead from '../../ui/components/page-head.vue';
import UiButton from '../../ui/components/ui-button.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import LoadingState from '../../ui/components/loading-state.vue';
import { fmtRateTime, ratesFresh, readRates, refreshRates, type RateSet } from '../../platform/rates';

const { t } = useI18n();

const rates = ref<RateSet>(readRates());
const loading = ref(false);
const done = ref(false);
const failed = ref(false);

const fresh = computed(() => ratesFresh(rates.value));
const sourceText = computed(() => {
  if (rates.value.source === 'online') return t('network.sourceOnline');
  if (rates.value.source === 'cache')
    return fresh.value ? t('network.sourceCache') : t('network.sourceStale');
  return t('network.sourceFallback');
});
const timeText = computed(() =>
  rates.value.at ? t('network.rateAt', { time: fmtRateTime(rates.value.at) }) : t('network.rateNever'),
);

async function updateAll() {
  if (loading.value) return;
  loading.value = true;
  done.value = false;
  failed.value = false;
  const before = rates.value.at;
  rates.value = await refreshRates();
  loading.value = false;
  if (rates.value.source === 'online') {
    done.value = true;
  } else if (rates.value.at === before) {
    failed.value = true;
  }
}
</script>

<template>
  <section class="page">
    <PageHead :title="t('network.title')" />

    <div class="card">
      <div class="card-head">
        <span class="card-icon"><UiIcon name="globe" /></span>
        <div>
          <h2>{{ t('network.rateTitle') }}</h2>
          <p class="muted">{{ t('network.rateDesc') }}</p>
        </div>
      </div>

      <dl class="meta">
        <div>
          <dt>{{ t('network.status') }}</dt>
          <dd>
            <span class="dot" :class="{ ok: fresh, warn: !fresh }" aria-hidden="true"></span>
            {{ sourceText }}
          </dd>
        </div>
        <div>
          <dt>{{ t('network.updatedAt') }}</dt>
          <dd>{{ timeText }}</dd>
        </div>
        <div>
          <dt>{{ t('network.currencyCount') }}</dt>
          <dd>{{ t('network.currencyValue', { n: Object.keys(rates.rates).length }) }}</dd>
        </div>
      </dl>
    </div>

    <div class="actions" :aria-busy="loading">
      <UiButton variant="primary" :disabled="loading" :aria-busy="loading" @click="updateAll">
        <UiIcon name="refresh" size="0.95rem" />
        {{ t('network.updateAll') }}
      </UiButton>
    </div>

    <LoadingState v-if="loading" :label="t('network.updating')" />

    <p v-if="done" class="notice ok" role="status">
      <UiIcon name="check" size="0.95rem" />
      {{ t('network.done') }}
    </p>
    <div v-if="failed" class="notice warn" role="alert">
      <UiIcon name="alert" size="0.95rem" />
      <span>{{ t('network.failed') }}</span>
      <UiButton variant="ghost" size="sm" @click="updateAll">{{ t('common.retry') }}</UiButton>
    </div>

    <p class="hint">{{ t('network.note') }}</p>
    <p class="hint">{{ t('network.offlineHint') }}</p>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
}
.card {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
}
.card-head {
  display: flex;
  gap: var(--space-3);
  align-items: flex-start;
}
.card-icon {
  display: grid;
  place-items: center;
  width: 2.2rem;
  height: 2.2rem;
  flex: none;
  border-radius: var(--radius-s);
  background: var(--c-accent-soft);
  color: var(--c-accent);
}
.card-head h2 {
  margin: 0;
  font-size: 1rem;
  color: var(--c-ink);
}
.card-head p {
  margin: 0.2rem 0 0;
  font-size: 0.82rem;
  line-height: 1.5;
}
.meta {
  display: grid;
  gap: 0.45rem;
  margin: 0;
  padding-top: var(--space-3);
  border-top: 1px dashed var(--c-line);
}
.meta div {
  display: flex;
  gap: var(--space-2);
  justify-content: space-between;
  font-size: 0.84rem;
}
.meta dt {
  color: var(--c-ink-soft);
}
.meta dd {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--c-ink);
  text-align: right;
}
.dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--c-warn);
}
.dot.ok {
  background: var(--c-ok);
}
.actions {
  display: flex;
}
.actions :deep(.ui-button) {
  width: 100%;
}
.notice {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  padding: var(--space-3);
  border-radius: var(--radius-s);
  font-size: 0.86rem;
  line-height: 1.5;
}
.notice span {
  flex: 1;
  min-width: 0;
}
.notice :deep(.ui-button) {
  flex: 0 0 auto;
}
.notice.ok {
  background: var(--c-ok-soft, #eef3ea);
  color: var(--c-ok);
}
.notice.warn {
  background: var(--c-warn-soft, #fbf0dc);
  color: var(--c-warn-deep, #7a520f);
}
.hint {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.6;
  color: var(--c-ink-soft);
}
.muted {
  color: var(--c-ink-soft);
}
</style>
