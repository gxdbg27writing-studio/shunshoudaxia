<script setup lang="ts">
/**
 * 条款页：用户协议 / 隐私政策 / 第三方服务三份共用一个渲染页。
 * 正文读仓库 `docs/legal/*.md`（构建期内联，不联网），但**不把 markdown 原样丢给用户**：
 * 这里做了轻量转换，标题、列表、表格、强调、链接都变成真正的排版元素。
 */
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import termsMd from '../../../docs/legal/TERMS.md?raw';
import privacyMd from '../../../docs/legal/PRIVACY.md?raw';
import thirdMd from '../../../docs/legal/THIRD_PARTY_SERVICES.md?raw';

const route = useRoute();

const source = computed(() => {
  if (route.name === 'privacy') return privacyMd;
  if (route.name === 'third') return thirdMd;
  return termsMd;
});

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** 行内转换：粗体、斜体、行内代码、链接，其余按纯文本转义 */
function inline(text: string): string {
  let s = esc(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  s = s.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
  );
  return s;
}

interface TableBuf {
  head: string[];
  rows: string[][];
}

function splitRow(line: string): string[] {
  return line
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

const html = computed(() => {
  const lines = source.value.split(/\r?\n/);
  const out: string[] = [];
  let inList = false;
  let table: TableBuf | null = null;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };
  const closeTable = () => {
    if (!table) return;
    out.push('<div class="tw"><table><thead><tr>');
    out.push(table.head.map((c) => `<th>${inline(c)}</th>`).join(''));
    out.push('</tr></thead><tbody>');
    for (const r of table.rows) {
      out.push('<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>');
    }
    out.push('</tbody></table></div>');
    table = null;
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      closeList();
      closeTable();
      continue;
    }
    // 表格：首行做表头，第二行分隔（|---|---|）跳过
    if (line.trim().startsWith('|')) {
      closeList();
      if (/^\|?[\s:|-]+\|$/.test(line.trim())) continue;
      const cells = splitRow(line.trim());
      if (!table) table = { head: cells, rows: [] };
      else table.rows.push(cells);
      continue;
    }
    if (/^[-*_]{3,}$/.test(line.trim())) {
      closeList();
      closeTable();
      out.push('<hr />');
      continue;
    }
    closeTable();

    if (/^#\s+/.test(line)) {
      closeList();
      out.push(`<h2>${inline(line.replace(/^#\s+/, ''))}</h2>`);
      continue;
    }
    if (/^##\s+/.test(line)) {
      closeList();
      out.push(`<h3>${inline(line.replace(/^##+\s+/, ''))}</h3>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      closeList();
      out.push(`<p class="quote">${inline(line.replace(/^>\s?/, ''))}</p>`);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    if (/^\d+[.、]\s*/.test(line)) {
      closeList();
      out.push(`<p class="num">${inline(line)}</p>`);
      continue;
    }
    closeList();
    out.push(`<p>${inline(line)}</p>`);
  }
  closeList();
  closeTable();
  return out.join('\n');
});
</script>

<template>
  <section class="page">
    <article class="doc" v-html="html" />
  </section>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: var(--space-4); }

.doc {
  padding: var(--space-5) var(--space-4);
  border: 1px solid var(--c-line); border-radius: var(--radius-m);
  background: var(--c-surface);
  font-size: 0.86rem; line-height: 1.9; color: var(--c-ink);
}
.doc :deep(h2) {
  margin: 0 0 var(--space-3); font-family: var(--font-body);
  font-size: 1.15rem; letter-spacing: 0.08em;
}
.doc :deep(h3) { margin: var(--space-4) 0 var(--space-2); font-size: 0.95rem; color: var(--c-accent); }
.doc :deep(p) { margin: 0 0 var(--space-2); }
.doc :deep(ul) { margin: 0 0 var(--space-3); padding-left: 1.1rem; }
.doc :deep(li) { margin: 0.2rem 0; }
.doc :deep(li::marker) { color: var(--c-accent); }
.doc :deep(strong) { color: var(--c-ink); font-weight: 600; }
.doc :deep(code) {
  padding: 0.05rem 0.3rem; border-radius: 4px;
  background: var(--c-surface-2); font-family: var(--font-mono); font-size: 0.8rem;
}
.doc :deep(a) { color: var(--c-accent); text-underline-offset: 3px; word-break: break-all; }
.doc :deep(.quote) {
  margin: var(--space-2) 0; padding: 0.4rem 0.7rem;
  border-left: 3px solid var(--c-accent); background: var(--c-accent-soft);
  color: var(--c-ink-soft); font-size: 0.82rem;
}
.doc :deep(.num) { padding-left: 0.2rem; }
.doc :deep(hr) { margin: var(--space-3) 0; border: 0; border-top: 1px solid var(--c-line); }
.doc :deep(.tw) { overflow-x: auto; margin: 0 0 var(--space-3); }
.doc :deep(table) { border-collapse: collapse; width: 100%; font-size: 0.8rem; }
.doc :deep(th), .doc :deep(td) {
  padding: 0.4rem 0.5rem; border: 1px solid var(--c-line); text-align: left; vertical-align: top;
}
.doc :deep(th) { background: var(--c-surface-2); color: var(--c-ink); font-weight: 600; }
</style>

