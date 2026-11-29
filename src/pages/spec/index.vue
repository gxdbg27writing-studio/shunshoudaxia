<script setup lang="ts">
/**
 * 规范对照页（开发态可见，正式包不注册路由）。
 * 只做设计核对：颜色、字号、间距、按钮、输入、步进、日期、状态圆点。
 * 完整版样本站是 docs/spec/index.html，这里放常看的那几组。
 */
import { ref } from 'vue';
import StepField from '../../ui/components/step-field.vue';
import DateField from '../../ui/components/date-field.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import UiButton from '../../ui/components/ui-button.vue';
import StatusDot from '../../ui/components/status-dot.vue';
import UiTag from '../../ui/components/ui-tag.vue';

const count = ref('1');
const date = ref('');

const colors = [
  ['纸底', '--c-bg', 'var(--c-bg)'],
  ['面', '--c-surface', 'var(--c-surface)'],
  ['面·下沉', '--c-surface-2', 'var(--c-surface-2)'],
  ['墨', '--c-ink', 'var(--c-ink)'],
  ['墨·次', '--c-ink-soft', 'var(--c-ink-soft)'],
  ['线', '--c-line', 'var(--c-line)'],
  ['赭石', '--c-accent', 'var(--c-accent)'],
  ['赭石·淡', '--c-accent-soft', 'var(--c-accent-soft)'],
  ['正常', '--c-ok', 'var(--c-ok)'],
  ['临期', '--c-warn', 'var(--c-warn)'],
  ['今日到期', '#d2691e', '#d2691e'],
  ['已过期', '--c-danger', 'var(--c-danger)'],
];

const dots = [
  ['正常', 'safe', 'var(--c-ok)'],
  ['临期', 'near', 'var(--c-warn)'],
  ['今日到期', 'due', '#d2691e'],
  ['已过期', 'over', 'var(--c-danger)'],
] as const;

const types = [
  ['页面标题', '1.15rem', '商品日期'],
  ['正文', '0.95rem', '今天到期，先吃掉这一罐。'],
  ['说明', '0.82rem', '不填就不判临期'],
  ['弱提示', '0.75rem', '数据只在本机'],
];
</script>

<template>
  <section class="page">
    <header class="head">
      <h2>组件规范对照</h2>
      <p>暖赭主题 · 自研组件。完整样本站见 docs/spec/index.html。</p>
    </header>

    <section class="card">
      <h3>颜色</h3>
      <div class="sw-grid">
        <div v-for="c in colors" :key="c[1]" class="sw">
          <i :style="{ background: c[2] }" />
          <b>{{ c[0] }}</b>
          <code>{{ c[1] }}</code>
        </div>
      </div>
    </section>

    <section class="card">
      <h3>字号</h3>
      <div v-for="ty in types" :key="ty[1]" class="type-row">
        <span class="lbl">{{ ty[0] }} · {{ ty[1] }}</span>
        <span :style="{ fontSize: ty[1] }">{{ ty[2] }}</span>
      </div>
    </section>

    <section class="card">
      <h3>按钮</h3>
      <div class="row">
        <UiButton variant="primary">加入</UiButton>
        <UiButton>有到期日？</UiButton>
        <UiButton variant="ghost">批量粘贴</UiButton>
        <UiButton variant="primary" size="sm">小号</UiButton>
      </div>
      <div class="row">
        <UiTag>标签</UiTag>
        <UiTag tone="plain">朴素</UiTag>
      </div>
    </section>

    <section class="card">
      <h3>输入与步进</h3>
      <div class="row">
        <StepField v-model="count" :min="0" />
        <span class="unit">天</span>
      </div>
      <div class="row">
        <DateField v-model="date" placeholder="日期" aria-label="日期" />
      </div>
    </section>

    <section class="card">
      <h3>状态圆点</h3>
      <div class="row row--wide">
        <StatusDot v-for="d in dots" :key="d[1]" :status="d[1]" :label="d[0]" />
      </div>
    </section>

    <section class="card">
      <h3>图标</h3>
      <div class="row row--wide">
        <UiIcon name="plus" />
        <UiIcon name="minus" />
        <UiIcon name="calendar" />
        <UiIcon name="chevron-left" />
        <UiIcon name="circle-help" />
      </div>
    </section>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.head h2 {
  margin: 0 0 var(--space-1);
  font-weight: 400;
  letter-spacing: 0.06em;
}
.head p {
  margin: 0;
  color: var(--c-ink-faint);
  font-size: 0.82rem;
}

.card {
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-l);
  padding: var(--space-4);
}
.card h3 {
  margin: 0 0 var(--space-3);
  font-size: 0.95rem;
  font-weight: 400;
  color: var(--c-ink-soft);
  letter-spacing: 0.04em;
}

.sw-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
  gap: var(--space-2);
}
.sw {
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  overflow: hidden;
}
.sw i {
  display: block;
  height: 2.4rem;
}
.sw b {
  display: block;
  font-size: 0.76rem;
  font-weight: 400;
  padding: 0.3rem 0.5rem 0;
}
.sw code {
  display: block;
  font-family: var(--font-mono);
  font-size: 0.64rem;
  color: var(--c-ink-faint);
  padding: 0 0.5rem 0.4rem;
}

.type-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) 0;
  border-bottom: 1px dashed var(--c-line);
}
.type-row:last-child {
  border-bottom: 0;
}
.lbl {
  font-size: 0.75rem;
  color: var(--c-ink-faint);
  white-space: nowrap;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}
.row + .row {
  margin-top: var(--space-3);
}
.row--wide {
  gap: var(--space-4);
}
.unit {
  font-size: 0.82rem;
  color: var(--c-ink-soft);
}

.btn {
  height: 2.5rem;
  padding: 0 1.15rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  color: var(--c-ink);
  font-size: 0.95rem;
  cursor: pointer;
  transition:
    border-color 140ms ease,
    color 140ms ease;
}
.btn:hover {
  border-color: var(--c-accent);
  color: var(--c-accent);
}
.btn--primary {
  background: var(--c-accent);
  border-color: var(--c-accent);
  color: #fffdf6;
}
.btn--primary:hover {
  color: #fffdf6;
  filter: brightness(1.06);
}
.btn--ghost {
  border-color: transparent;
  background: transparent;
  color: var(--c-accent);
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.82rem;
}
.dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  display: inline-block;
}
</style>
