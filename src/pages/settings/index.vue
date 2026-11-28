<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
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

const VERSION = '0.1.0';

const stats = ref(summarize(exportAllData()));
const notice = ref('');
const pending = ref<{ data: Record<string, unknown>; items: number; at: string } | null>(null);
const mode = ref<'replace' | 'merge'>('replace');
const fileInput = ref<HTMLInputElement | null>(null);

async function doExport() {
  const payload = createBackup(exportAllData());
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

async function clearAll() {
  const ok = window.confirm(t('data.clearHint'));
  if (!ok) return;
  await clearAllData();
  notice.value = t('data.cleared');
  setTimeout(() => location.reload(), 400);
}
</script>

<template>
  <section class="page">
    <header class="head">
      <h2>{{ t('settings.title') }}</h2>
      <p>{{ t('settings.subtitle') }}</p>
    </header>

    <!-- 数据备份 -->
    <section class="group">
      <h3>{{ t('data.title') }}</h3>
      <p class="sub">{{ t('data.subtitle') }}</p>

      <div class="block">
        <div class="row">
          <span>{{ t('data.current') }}</span>
          <strong>{{ stats.items }} {{ t('data.itemsUnit') }} · {{ stats.keys }} {{ t('data.keysUnit') }}</strong>
        </div>
        <p class="hint">{{ t('data.exportHint') }}</p>
        <button class="primary" type="button" @click="doExport">{{ t('data.export') }}</button>
      </div>

      <div class="block">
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

        <p v-if="notice" class="notice">{{ notice }}</p>
      </div>

      <div class="block danger">
        <div class="row">
          <span>{{ t('data.danger') }}</span>
        </div>
        <p class="hint">{{ t('data.clearHint') }}</p>
        <button class="destructive" type="button" @click="clearAll">{{ t('data.clearAll') }}</button>
      </div>
    </section>

    <!-- 关于 -->
    <section class="group">
      <h3>{{ t('settings.about') }}</h3>
      <div class="meta">
        <div class="mrow"><span>{{ t('settings.version') }}</span><strong>{{ VERSION }}</strong></div>
        <div class="mrow"><span>{{ t('settings.license') }}</span><strong>GPL-3.0</strong></div>
        <div class="mrow"><span>{{ t('settings.storage') }}</span><strong>{{ t('settings.storageValue') }}</strong></div>
      </div>
      <p class="hint">{{ t('settings.aboutHint') }}</p>
    </section>
  </section>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: var(--space-4); }

.head h2 { margin: 0; font-family: var(--font-body); font-size: 1.3rem; letter-spacing: 0.08em; }
.head p { margin: var(--space-1) 0 0; font-size: 0.8rem; color: var(--c-ink-faint); }

.group { display: flex; flex-direction: column; gap: var(--space-2); }
.group h3 { margin: 0; font-size: 0.95rem; font-weight: 600; letter-spacing: 0.06em; color: var(--c-ink); }
.group .sub { margin: 0 0 var(--space-1); font-size: 0.75rem; color: var(--c-ink-faint); }

.block {
  display: flex; flex-direction: column; gap: var(--space-2);
  padding: var(--space-4); border: 1px solid var(--c-line);
  border-radius: var(--radius-m); background: var(--c-surface);
}

.row { display: flex; align-items: baseline; justify-content: space-between; gap: var(--space-2); }
.row span { font-size: 0.9rem; color: var(--c-ink-soft); }
.row strong { font-size: 0.9rem; }

.hint { margin: 0; font-size: 0.78rem; color: var(--c-ink-faint); }

.primary, .ghost, .destructive {
  min-height: 2.75rem; border-radius: var(--radius-s); cursor: pointer; font-size: 0.95rem;
}
.primary { border: 1px solid var(--c-accent); background: var(--c-accent); color: #fff; }
.ghost { border: 1px solid var(--c-line-strong); background: var(--c-bg); color: var(--c-ink); }
.destructive { border: 1px solid var(--c-danger); background: transparent; color: var(--c-danger); }

.preview { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-3); border: 1px dashed var(--c-line-strong); border-radius: var(--radius-s); }
.preview p { margin: 0; font-size: 0.85rem; color: var(--c-ink-soft); }

.opt {
  display: flex; gap: var(--space-2); align-items: flex-start;
  padding: var(--space-2); border: 1px solid var(--c-line); border-radius: var(--radius-s); cursor: pointer;
}
.opt.on { border-color: var(--c-accent); background: var(--c-accent-soft); }
.opt span { display: flex; flex-direction: column; }
.opt strong { font-size: 0.9rem; }
.opt em { font-style: normal; font-size: 0.75rem; color: var(--c-ink-faint); }

.notice { margin: 0; font-size: 0.8rem; color: var(--c-ok); word-break: break-all; line-height: 1.5; }
.danger .row span { color: var(--c-danger); }

.meta { display: flex; flex-direction: column; gap: 0; border: 1px solid var(--c-line); border-radius: var(--radius-m); background: var(--c-surface); overflow: hidden; }
.mrow { display: flex; justify-content: space-between; align-items: baseline; padding: var(--space-3) var(--space-4); font-size: 0.85rem; }
.mrow + .mrow { border-top: 1px solid var(--c-line); }
.mrow span { color: var(--c-ink-soft); }
/* 桌面头部已显示页名，页内不再重复大标题 */
@media (min-width: 44rem) {
  .head h2 { display: none; }
  .head { gap: 0; }
}
</style>


