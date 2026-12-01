<script setup lang="ts">
/**
 * 数据备份页：导出 / 导入（整体替换或合并）/ 清空。
 * 逻辑与之前内嵌在设置页时一致，只是拆出来单独一页。
 */
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHead from '../../ui/components/page-head.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import UiDialog from '../../ui/components/ui-dialog.vue';
import { withBrand } from '../../ui/brand';
import { APP_VERSION } from '../../ui/app-meta';
import {
  backupFileName,
  createBackup,
  parseBackup,
  stringifyBackup,
  summarize,
} from '../../core/data/backup';
import { clearAllData, exportAllData, importData } from '../../platform/storage/kv';
import { saveTextFile } from '../../platform/fileio';
import { isCapacitor } from '../../platform/storage/backend';

const { t } = useI18n();

const stats = ref(summarize(exportAllData()));
const notice = ref('');
const pending = ref<{ data: Record<string, unknown>; items: number; at: string } | null>(null);
const mode = ref<'replace' | 'merge'>('replace');
const fileInput = ref<HTMLInputElement | null>(null);
const confirmOpen = ref(false);

async function doExport() {
  const payload = createBackup(exportAllData(), APP_VERSION);
  const text = stringifyBackup(payload);
  try {
    const path = await saveTextFile(backupFileName(), text);
    if (isCapacitor()) notice.value = t('data.exportShare');
    else notice.value = path ? t('data.exportedTo', { path }) : t('data.exportDone');
  } catch (err) {
    console.error('[backup] 导出失败', err);
    notice.value = t('data.exportFailed');
  }
}

function pickFile() {
  fileInput.value?.click();
}

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  notice.value = '';
  pending.value = null;

  const text = await file.text();
  const parsed = parseBackup(text);
  if (!parsed.ok) {
    notice.value = parsed.reason === 'version' ? t('data.futureFile') : t('data.badFile');
    return;
  }
  const s = summarize(parsed.payload.data);
  pending.value = {
    data: parsed.payload.data,
    items: s.items,
    at: parsed.payload.exportedAt.slice(0, 10),
  };
}

async function confirmImport() {
  if (!pending.value) return;
  await importData(pending.value.data, mode.value);
  notice.value = t('data.imported');
  setTimeout(() => location.reload(), 400);
}

async function clearConfirmed() {
  confirmOpen.value = false;
  await clearAllData();
  notice.value = t('data.cleared');
  setTimeout(() => location.reload(), 400);
}
</script>

<template>
  <section class="page">
    <PageHead :title="t('data.title')" />

    <div class="card">
      <div class="row">
        <span>{{ t('data.current') }}</span>
        <strong>
          {{ stats.items }} {{ t('data.itemsUnit') }} · {{ stats.keys }} {{ t('data.keysUnit') }}
        </strong>
      </div>
      <p class="hint">{{ t('data.exportHint') }}</p>
      <button class="primary" type="button" @click="doExport">{{ t('data.export') }}</button>
    </div>

    <div class="card">
      <p class="hint">{{ t('data.importHint') }}</p>
      <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="onFile" />
      <button class="ghost" type="button" @click="pickFile">{{ t('data.pick') }}</button>

      <div v-if="pending" class="preview">
        <p>{{ t('data.preview', { n: pending.items, at: pending.at }) }}</p>
        <label class="opt" :class="{ on: mode === 'replace' }">
          <input v-model="mode" type="radio" value="replace" />
          <span>
            <strong>{{ t('data.modeReplace') }}</strong>
            <em>{{ t('data.modeReplaceHint') }}</em>
          </span>
        </label>
        <label class="opt" :class="{ on: mode === 'merge' }">
          <input v-model="mode" type="radio" value="merge" />
          <span>
            <strong>{{ t('data.modeMerge') }}</strong>
            <em>{{ t('data.modeMergeHint') }}</em>
          </span>
        </label>
        <button class="primary" type="button" @click="confirmImport">
          {{ t('data.confirmImport') }}
        </button>
      </div>

      <p v-if="notice" class="notice" v-html="withBrand(notice, t('app.name'))" />
    </div>

    <div class="card danger">
      <div class="row">
        <span>{{ t('data.danger') }}</span>
      </div>
      <p class="hint">{{ t('data.clearHint') }}</p>
      <button class="destructive" type="button" @click="confirmOpen = true">
        <UiIcon name="trash" size="1rem" />{{ t('data.clearAll') }}
      </button>
    </div>

    <UiDialog
      :open="confirmOpen"
      :title="t('data.clearTitle')"
      :ok-label="t('data.clearAll')"
      :cancel-label="t('common.cancel')"
      danger
      @ok="clearConfirmed"
      @cancel="confirmOpen = false"
      @close="confirmOpen = false"
    >
      <p class="clear-note">{{ t('data.clearHint') }}</p>
    </UiDialog>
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
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.row span {
  font-size: 0.9rem;
  color: var(--c-ink-soft);
}
.row strong {
  font-size: 0.9rem;
}

.hint {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.7;
  color: var(--c-ink-faint);
}

.primary,
.ghost,
.destructive {
  min-height: 2.75rem;
  border-radius: var(--radius-s);
  cursor: pointer;
  font-size: 0.95rem;
}
.primary {
  border: 1px solid var(--c-accent);
  background: var(--c-accent);
  color: var(--c-on-accent);
}
.ghost {
  border: 1px solid var(--c-line-strong);
  background: var(--c-bg);
  color: var(--c-ink);
}
.destructive {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border: 1px solid var(--c-danger);
  background: transparent;
  color: var(--c-danger);
}
.clear-note {
  margin: 0;
}

.preview {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px dashed var(--c-line-strong);
  border-radius: var(--radius-s);
}
.preview p {
  margin: 0;
  font-size: 0.85rem;
  color: var(--c-ink-soft);
}

.opt {
  display: flex;
  gap: var(--space-2);
  align-items: flex-start;
  padding: var(--space-2);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  cursor: pointer;
}
.opt.on {
  border-color: var(--c-accent);
  background: var(--c-accent-soft);
}
.opt span {
  display: flex;
  flex-direction: column;
}
.opt strong {
  font-size: 0.9rem;
}
.opt em {
  font-style: normal;
  font-size: 0.75rem;
  color: var(--c-ink-faint);
}

.notice {
  margin: 0;
  font-size: 0.8rem;
  color: var(--c-ok);
  word-break: break-all;
  line-height: 1.5;
}
.danger .row span {
  color: var(--c-danger);
}
</style>
