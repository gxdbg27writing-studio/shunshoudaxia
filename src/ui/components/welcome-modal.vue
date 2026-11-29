/** * 首次启动欢迎弹窗：只说一句话，把用户指到设置页的使用教程。 * 只在没存过 ui.welcomed
时出现一次；点「知道了」或遮罩外区域都算看过。 */
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { kv } from '../../platform/storage/kv';
import { withBrand } from '../brand';

const KEY = 'ui.welcomed';

const router = useRouter();
const { t } = useI18n();
const hello = ref<string>(kv.get<string>(KEY, '') === '1' ? '' : t('welcome.hello'));
const helloHtml = computed(() => withBrand(hello.value, t('app.name')));

function close() {
  kv.set(KEY, '1');
  hello.value = '';
}

function openTutorial() {
  close();
  router.push({ name: 'settings' });
}
</script>

<template>
  <div
    v-if="hello"
    class="mask"
    role="dialog"
    aria-modal="true"
    :aria-label="t('app.name')"
    @click.self="close"
  >
    <div class="card">
      <span class="seal">匣</span>
      <h2>{{ t('app.name') }}</h2>
      <p class="hello" v-html="helloHtml" />
      <div class="ops">
        <button class="ghost" type="button" @click="openTutorial">{{ t('welcome.tutorial') }}</button>
        <button class="primary" type="button" @click="close">{{ t('welcome.ok') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mask {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  padding: var(--space-4);
  background: rgba(42, 46, 51, 0.42);
  backdrop-filter: blur(2px);
}

.card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  width: min(22rem, 100%);
  padding: var(--space-5) var(--space-4) var(--space-4);
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-l);
  background: var(--c-surface);
  box-shadow: var(--shadow-2);
  text-align: center;
}

.seal {
  width: 3rem;
  height: 3rem;
  display: grid;
  place-items: center;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  color: var(--c-accent);
  font-family: var(--font-brand);
  font-size: 1.5rem;
  line-height: 1;
}

.card h2 {
  margin: 0;
  font-family: var(--font-brand);
  font-size: 1.4rem;
  font-weight: 400;
  letter-spacing: 0.12em;
  color: var(--c-ink);
}

.hello {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.9;
  color: var(--c-ink-soft);
  text-align: left;
}

.ops {
  display: flex;
  gap: var(--space-2);
  width: 100%;
}
.ghost,
.primary {
  flex: 1;
  min-height: 2.75rem;
  border-radius: var(--radius-s);
  font-size: 0.9rem;
  cursor: pointer;
}
.ghost {
  border: 1px solid var(--c-line-strong);
  background: var(--c-bg);
  color: var(--c-ink);
}
.primary {
  border: 1px solid var(--c-accent);
  background: var(--c-accent);
  color: #fff;
}
</style>
