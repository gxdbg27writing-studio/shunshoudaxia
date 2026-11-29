<script setup lang="ts">
/**
 * 条款页：用户协议 / 隐私政策 / 第三方服务三份共用一个渲染页。
 * 正文直接读仓库 `docs/legal/*.md`（构建期内联，不联网），保证
 * App 里看到的和仓库里的是同一份文本。
 */
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import termsMd from '../../../docs/legal/TERMS.md?raw';
import privacyMd from '../../../docs/legal/PRIVACY.md?raw';
import thirdMd from '../../../docs/legal/THIRD_PARTY_SERVICES.md?raw';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const source = computed(() => {
  if (route.name === 'privacy') return privacyMd;
  if (route.name === 'third') return thirdMd;
  return termsMd;
});

/** 极简 Markdown 渲染：标题 / 列表 / 引用 / 段落，够这四份文档用 */
function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const html = computed(() => {
  const lines = source.value.split(/\r?\n/);
  const out: string[] = [];
  let inList = false;
  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      closeList();
      continue;
    }
    if (/^#\s+/.test(line)) {
      closeList();
      out.push(`<h2>${esc(line.replace(/^#\s+/, ''))}</h2>`);
      continue;
    }
    if (/^##\s+/.test(line)) {
      closeList();
      out.push(`<h3>${esc(line.replace(/^##+\s+/, ''))}</h3>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      closeList();
      out.push(`<blockquote>${esc(line.replace(/^>\s?/, ''))}</blockquote>`);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${esc(line.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${esc(line)}</p>`);
  }
  closeList();
  return out.join('\n');
});

function back() {
  if (window.history.state?.back) router.back();
  else router.push({ name: 'home' });
}
</script>

<template>
  <section class="page">
    <article class="doc" v-html="html" />
    <button class="back" type="button" @click="back">{{ t('legal.back') }}</button>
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
.doc h2 {
  margin: 0 0 var(--space-3); font-family: var(--font-body);
  font-size: 1.15rem; letter-spacing: 0.08em;
}
.doc h3 { margin: var(--space-4) 0 var(--space-2); font-size: 0.95rem; color: var(--c-accent); }
.doc p { margin: 0 0 var(--space-2); color: var(--c-ink); }
.doc ul { margin: 0 0 var(--space-3); padding-left: 1.1rem; }
.doc li { margin: 0.2rem 0; }
.doc li::marker { color: var(--c-accent); }
.doc blockquote {
  margin: var(--space-2) 0; padding: 0.4rem 0.7rem;
  border-left: 3px solid var(--c-accent); background: var(--c-accent-soft);
  color: var(--c-ink-soft); font-size: 0.82rem;
}

.back {
  align-self: flex-start; min-height: 2.5rem; padding: 0 var(--space-4);
  border: 1px solid var(--c-line-strong); border-radius: var(--radius-s);
  background: var(--c-bg); color: var(--c-ink); font-size: 0.9rem; cursor: pointer;
}
</style>
