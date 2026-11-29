<script setup lang="ts">
/** 操作记录：最近 100 条，点一条就回到对应的功能页。 */
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import UiIcon from '../../ui/components/ui-icon.vue';
import EmptyState from '../../ui/components/empty-state.vue';
import {
  loadRecords,
  clearRecords,
  fmtRecordTime,
  RECORD_LIMIT,
  type ActionRecord,
} from '../../platform/storage/records';

const { t } = useI18n();
const router = useRouter();
const list = ref<ActionRecord[]>(loadRecords());

function open(r: ActionRecord) {
  router.push({ name: r.route });
}

function reset() {
  if (!list.value.length) return;
  if (!window.confirm(t('records.clearHint'))) return;
  clearRecords();
  list.value = [];
}
</script>

<template>
  <section class="page">
    <header class="list-head">
      <p class="lede">{{ t('records.lede', { n: RECORD_LIMIT }) }}</p>
      <button v-if="list.length" class="clear" type="button" @click="reset">
        {{ t('records.clear') }}
      </button>
    </header>

    <EmptyState v-if="!list.length" :text="t('records.empty')" />

    <ul v-else class="list">
      <li v-for="r in list" :key="r.id">
        <button class="row" type="button" @click="open(r)">
          <span class="when">{{ fmtRecordTime(r.at) }}</span>
          <span class="what">{{ r.text }}</span>
          <span class="where">{{ t('records.go') }}</span>
          <UiIcon name="chevron-right" size="0.9rem" />
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
/* 记录页头部只有一行说明和「清空」，不是页面标题区 */
.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}
.list-head .lede {
  margin: 0;
  font-size: 0.8rem;
  color: var(--c-ink-faint);
}
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.lede {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.6;
  color: var(--c-ink-faint);
}
.clear {
  flex: 0 0 auto;
  padding: 0.3rem 0.6rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink-soft);
  font-size: 0.75rem;
  cursor: pointer;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  overflow: hidden;
}
.list li + li {
  border-top: 1px solid var(--c-line);
}
.row {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: 0;
  background: none;
  cursor: pointer;
  font-family: var(--font-body);
  text-align: left;
}
.row:hover {
  background: var(--c-accent-soft);
}
.when {
  flex: 0 0 auto;
  font-size: 0.72rem;
  color: var(--c-ink-faint);
  font-variant-numeric: tabular-nums;
}
.what {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.85rem;
  color: var(--c-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.where {
  flex: 0 0 auto;
  font-size: 0.72rem;
  color: var(--c-accent);
}
.row :deep(.ui-icon) {
  flex: 0 0 auto;
  color: var(--c-ink-faint);
}
</style>
