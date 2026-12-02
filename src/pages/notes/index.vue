/** * 记事本：随手记几笔，纯本地。 * 不做富文本与分类，一条 = 标题 + 正文，改完即存（kb 级数据，同步写 kv
足够）。 */
<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHead from '../../ui/components/page-head.vue';
import { kv } from '../../platform/storage/kv';
import { pushRecord } from '../../platform/storage/records';
import SearchField from '../../ui/components/search-field.vue';
import EmptyState from '../../ui/components/empty-state.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import UiDialog from '../../ui/components/ui-dialog.vue';
import VoiceInputButton from '../../ui/components/voice-input-button.vue';
import { insertAtCursor, restoreCaret } from '../../ui/voice';

interface Note {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

const KEY = 'notes.items';

const { t, locale } = useI18n();
const notes = ref<Note[]>(kv.get<Note[]>(KEY, []));
const keyword = ref('');
const draft = ref({ title: '', body: '' });
const titleInput = ref<HTMLInputElement | null>(null);
const bodyInput = ref<HTMLTextAreaElement | null>(null);
const editing = ref<string | null>(null);

function onTitleVoice(text: string) {
  const el = titleInput.value;
  const inserted = insertAtCursor(draft.value.title, text, el?.selectionStart, el?.selectionEnd);
  draft.value.title = inserted.value;
  void nextTick(() => restoreCaret(el, inserted.caret));
}
function onBodyVoice(text: string) {
  const el = bodyInput.value;
  const inserted = insertAtCursor(draft.value.body, text, el?.selectionStart, el?.selectionEnd);
  draft.value.body = inserted.value;
  void nextTick(() => restoreCaret(el, inserted.caret));
}

watch(notes, (v) => kv.set(KEY, v), { deep: true });

const filtered = computed(() => {
  const k = keyword.value.trim().toLowerCase();
  const list = [...notes.value].sort((a, b) => b.updatedAt - a.updatedAt);
  if (!k) return list;
  return list.filter((n) => n.title.toLowerCase().includes(k) || n.body.toLowerCase().includes(k));
});

function add() {
  const title = draft.value.title.trim() || t('notes.untitled');
  const body = draft.value.body.trim();
  if (!body && !draft.value.title.trim()) return;
  const note: Note = {
    id: String(Date.now()) + Math.random().toString(16).slice(2, 6),
    title,
    body,
    updatedAt: Date.now(),
  };
  notes.value = [note, ...notes.value];
  pushRecord(title, 'notes');
  draft.value = { title: '', body: '' };
  editing.value = note.id;
}

const pendingDelete = ref<Note | null>(null);

function askRemove(note: Note) {
  pendingDelete.value = note;
}

function confirmRemove() {
  if (pendingDelete.value) remove(pendingDelete.value.id);
  pendingDelete.value = null;
}

function remove(id: string) {
  notes.value = notes.value.filter((n) => n.id !== id);
  if (editing.value === id) editing.value = null;
}

function toggle(id: string) {
  editing.value = editing.value === id ? null : id;
}

function stamp(n: Note): string {
  const d = new Date(n.updatedAt);
  const pad = (x: number) => String(x).padStart(2, '0');
  const md =
    locale.value === 'zh-CN'
      ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
      : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return `${md} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
</script>

<template>
  <section class="page">
    <PageHead :title="t('notes.title')" />

    <div class="compose">
      <div class="title-row">
        <input
          ref="titleInput"
          v-model="draft.title"
          type="text"
          :placeholder="t('notes.titlePlaceholder')"
        />
        <VoiceInputButton :lang="locale" @result="onTitleVoice" @keyboard="titleInput?.focus()" />
      </div>
      <div class="body-row">
        <textarea ref="bodyInput" v-model="draft.body" rows="3" :placeholder="t('notes.bodyPlaceholder')" />
        <VoiceInputButton :lang="locale" @result="onBodyVoice" @keyboard="bodyInput?.focus()" />
      </div>
      <div class="ops">
        <small>{{ t('notes.autoSave') }}</small>
        <button class="primary" type="button" @click="add">{{ t('notes.add') }}</button>
      </div>
    </div>

    <SearchField v-model="keyword" :placeholder="t('notes.search')" voice />

    <ul v-if="filtered.length" class="list">
      <li v-for="n in filtered" :key="n.id" class="note">
        <div class="nhead" @click="toggle(n.id)">
          <div class="ntext">
            <strong>{{ n.title }}</strong>
            <span class="nmeta">{{ stamp(n) }} · {{ t('notes.chars', { n: n.body.length }) }}</span>
          </div>
          <button class="del" type="button" :aria-label="t('common.remove')" @click.stop="askRemove(n)">
            <UiIcon name="trash" size="1rem" />
          </button>
        </div>

        <p v-if="editing !== n.id" class="preview" @click="toggle(n.id)">
          {{ n.body || t('notes.emptyBody') }}
        </p>
        <textarea v-else v-model="n.body" class="editor" rows="5" @blur="n.updatedAt = Date.now()" />
      </li>
    </ul>
    <EmptyState
      v-else
      :kind="keyword ? 'search' : 'empty'"
      :text="keyword ? t('notes.notFound') : t('notes.empty')"
    />

    <UiDialog
      :open="Boolean(pendingDelete)"
      :title="t('notes.deleteTitle')"
      :ok-label="t('common.remove')"
      :cancel-label="t('common.cancel')"
      danger
      @ok="confirmRemove"
      @cancel="pendingDelete = null"
      @close="pendingDelete = null"
    >
      <p class="del-note">{{ t('notes.deleteHint') }}</p>
    </UiDialog>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.compose {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
.compose input,
.compose textarea {
  width: 100%;
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  font-size: 0.95rem;
  line-height: 1.7;
}
.compose input {
  min-height: 2.6rem;
}
.compose textarea {
  resize: vertical;
}
.title-row,
.body-row {
  display: flex;
  align-items: flex-start;
  gap: 0.35rem;
  min-width: 0;
}
.title-row input,
.body-row textarea {
  flex: 1 1 auto;
}
.ops {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.ops small {
  font-size: 0.72rem;
  color: var(--c-ink-faint);
}
.primary {
  min-height: 2.4rem;
  padding: 0 var(--space-4);
  border: 1px solid var(--c-accent);
  border-radius: var(--radius-s);
  background: var(--c-accent);
  color: var(--c-on-accent);
  font-size: 0.9rem;
  cursor: pointer;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.note {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3);
  border: 1px solid var(--c-line);
  border-left: 3px solid var(--c-accent);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
.nhead {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
  cursor: pointer;
}
.ntext {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}
.ntext strong {
  font-size: 0.95rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nmeta {
  font-size: 0.72rem;
  color: var(--c-ink-faint);
}

.preview {
  margin: 0;
  font-size: 0.85rem;
  color: var(--c-ink-soft);
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  cursor: pointer;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.editor {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  font-size: 0.9rem;
  line-height: 1.7;
  resize: vertical;
}

.del {
  flex: 0 0 auto;
  width: 2.5rem;
  height: 2.5rem;
  border: 0;
  border-radius: var(--radius-s);
  background: none;
  display: grid;
  place-items: center;
  color: var(--c-danger);
  cursor: pointer;
  padding: 0.3rem;
}
.del:hover,
.del:focus-visible {
  background: var(--c-danger-soft);
}
.del-note {
  margin: 0;
}
</style>
