<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import UiIcon from '../../ui/components/ui-icon.vue';
import { withBrand } from '../../ui/brand';
import { toggleLocale } from '../../i18n';
import { SCALES, readScale, setScale, type Scale } from '../../ui/theme/scale';
import { prefs, setGreeting } from '../../ui/theme/prefs';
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

const { t, tm, locale } = useI18n();

const VERSION = '0.1.0';

const scale = ref<Scale>(readScale());

const isZh = computed(() => locale.value === 'zh-CN');

/** 当前语言先摆出来，按钮只负责切到另一种 */
const langName = computed(() => (isZh.value ? t('settings.langZh') : t('settings.langEn')));
const langSwitch = computed(() =>
  isZh.value ? t('settings.langSwitchToEn') : t('settings.langSwitchToZh'),
);

const steps = computed(() => tm('settings.tutorialSteps') as string[]);

function pickScale(key: Scale) {
  scale.value = key;
  setScale(key);
}

function onLang() {
  toggleLocale();
}

function toggleGreeting() {
  setGreeting(!prefs.greeting);
}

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

    <!-- 外观：字号与语言 -->
    <section class="group">
      <h3 class="gh"><UiIcon name="sliders-horizontal" />{{ t('settings.appearance') }}</h3>
      <p class="sub">{{ t('settings.appearanceHint') }}</p>

      <div class="block">
        <div class="row">
          <span class="rl"><UiIcon name="a-large-small" size="1rem" />{{ t('settings.scale') }}</span>
          <div class="seg" role="group" :aria-label="t('settings.scale')">
            <button
              v-for="s in SCALES"
              :key="s.key"
              type="button"
              :class="{ on: scale === s.key }"
              @click="pickScale(s.key)"
            >
              {{ t('settings.' + s.key) }}
            </button>
          </div>
        </div>
        <div class="row">
          <span class="rl"><UiIcon name="globe" size="1rem" />{{ t('settings.language') }}</span>
          <strong class="lang-now">{{ langName }}</strong>
        </div>
        <button class="ghost lang-switch" type="button" @click="onLang">{{ langSwitch }}</button>

        <div class="row">
          <span class="rl"><UiIcon name="sun" size="1rem" />{{ t('settings.greeting') }}</span>
          <button
            class="switch"
            type="button"
            role="switch"
            :aria-checked="prefs.greeting"
            @click="toggleGreeting"
          >
            <span class="knob" />
            <em>{{ prefs.greeting ? t('common.on') : t('common.off') }}</em>
          </button>
        </div>
        <p class="hint">{{ t('settings.greetingHint') }}</p>
      </div>
    </section>

    <!-- 使用教程：首启弹窗会把人指到这里 -->
    <section class="group">
      <h3 class="gh"><UiIcon name="book-open" />{{ t('settings.tutorial') }}</h3>
      <p class="sub">{{ t('settings.tutorialHint') }}</p>
      <ol class="tutorial">
        <li v-for="(s, i) in steps" :key="i">{{ s }}</li>
      </ol>
    </section>

    <!-- 数据备份 -->
    <section class="group">
      <h3 class="gh"><UiIcon name="database" />{{ t('data.title') }}</h3>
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

        <p v-if="notice" class="notice" v-html="withBrand(notice, t('app.name'))" />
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
      <h3 class="gh"><UiIcon name="info" />{{ t('settings.about') }}</h3>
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

.row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
.gh { display: flex; align-items: center; gap: 0.45rem; }
.gh :deep(.ui-icon) { color: var(--c-accent); }
.rl { display: inline-flex; align-items: center; gap: 0.42rem; }
.rl :deep(.ui-icon) { color: var(--c-ink-faint); }
.row { align-items: center; }
.row span { font-size: 0.9rem; color: var(--c-ink-soft); }
.row strong { font-size: 0.9rem; }

/* 字号三档：分段的方块按钮，选中档靛蓝底白字 */
.seg { display: flex; border: 1px solid var(--c-line-strong); border-radius: var(--radius-s); overflow: hidden; }
.seg button {
  min-width: 2.2rem; min-height: 1.9rem; border: 0;
  background: var(--c-bg); color: var(--c-ink-soft);
  font-size: 0.85rem; cursor: pointer; transition: background 120ms ease, color 120ms ease;
}
.seg button + button { border-left: 1px solid var(--c-line-strong); }
.seg button.on { background: var(--c-accent); color: #fff; }

.seg-btn { padding: 0 var(--space-3); min-height: 1.9rem; font-size: 0.85rem; }

/* 语言：当前值加粗显示，切换按钮独占一行，文案写清「切到哪种」 */
.lang-now { font-size: 0.95rem; }
.lang-switch { width: 100%; }

/* 开关：胶囊 + 滑块，开是靛蓝底 */
.switch {
  display: inline-flex; align-items: center; gap: var(--space-2);
  min-height: 1.9rem; padding: 0 0.85rem 0 0.2rem;
  border: 1px solid var(--c-line-strong); border-radius: 999px;
  background: var(--c-bg); color: var(--c-ink-soft); cursor: pointer;
  font-size: 0.85rem;
}
.switch .knob {
  width: 1.5rem; height: 1.5rem; border-radius: 50%;
  background: var(--c-ink-faint); transition: background 140ms ease, transform 140ms ease;
}
.switch em { font-style: normal; }
.switch[aria-checked='true'] { border-color: var(--c-accent); background: var(--c-accent-soft); color: var(--c-accent); flex-direction: row-reverse; padding: 0 0.2rem 0 0.85rem; }
.switch[aria-checked='true'] .knob { background: var(--c-accent); }

/* 教程：编号清单，一条一件事 */
.tutorial {
  margin: 0; padding: var(--space-3) var(--space-4) var(--space-3) var(--space-5);
  border: 1px solid var(--c-line); border-radius: var(--radius-m);
  background: var(--c-surface);
  display: flex; flex-direction: column; gap: var(--space-2);
  font-size: 0.85rem; line-height: 1.8; color: var(--c-ink-soft);
}
.tutorial li::marker { color: var(--c-accent); }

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
/* 顶栏（手机）与侧栏头部（桌面）都已显示页名，页内不再重复大标题 */
.head h2 { display: none; }
.head { gap: 0; }
</style>





