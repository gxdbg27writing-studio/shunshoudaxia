<script setup lang="ts">
/**
 * 首启「开始之前」页：不勾同意就不放行。
 * 三个要点讲清数据边界，两个条款可直接点开看，拒绝则退出应用。
 */
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import UiIcon from '../../ui/components/ui-icon.vue';
import { acceptConsent } from '../../ui/consent';

const { t } = useI18n();
const router = useRouter();

const checked = ref(false);
const notice = ref('');

const points = computed(() => [t('consent.p1'), t('consent.p2'), t('consent.p3')]);

function start() {
  if (!checked.value) {
    notice.value = t('consent.needAgree');
    return;
  }
  acceptConsent();
  router.replace({ name: 'home' });
}

function open(name: 'terms' | 'privacy') {
  router.push({ name });
}

function decline() {
  if (Capacitor.isNativePlatform()) {
    void CapApp.exitApp();
    return;
  }
  notice.value = t('consent.declinedWeb');
}
</script>

<template>
  <div class="welcome">
    <div class="inner">
      <div class="mark">
        <span class="seal">匣</span>
        <span class="brand">{{ t('app.name') }}</span>
      </div>

      <h1>{{ t('consent.title') }}</h1>
      <p class="lead">{{ t('consent.lead') }}</p>

      <ul class="points">
        <li v-for="(p, i) in points" :key="i">
          <span class="dot" />
          <span>{{ p }}</span>
        </li>
      </ul>

      <label class="agree" :class="{ on: checked }">
        <input v-model="checked" type="checkbox" />
        <span class="box"><UiIcon v-if="checked" name="check" size="0.9rem" /></span>
        <span class="txt">{{ t('consent.agree') }}</span>
      </label>

      <div class="links">
        <button type="button" class="link" @click="open('terms')">
          {{ t('consent.readTerms') }}
        </button>
        <span class="sep">·</span>
        <button type="button" class="link" @click="open('privacy')">
          {{ t('consent.readPrivacy') }}
        </button>
      </div>

      <p v-if="notice" class="notice" role="alert">{{ notice }}</p>

      <button class="primary" type="button" :disabled="!checked" @click="start">
        {{ t('consent.start') }}
      </button>
      <button class="decline" type="button" @click="decline">{{ t('consent.decline') }}</button>
    </div>
  </div>
</template>

<style scoped>
.welcome {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(var(--space-5) + env(safe-area-inset-top)) var(--space-4)
    calc(var(--space-4) + env(safe-area-inset-bottom));
  background: var(--c-bg);
  overflow-y: auto;
}

.inner {
  width: 100%;
  max-width: 32rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.mark {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.seal {
  width: 2.5rem;
  height: 2.5rem;
  display: grid;
  place-items: center;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-accent);
  font-family: var(--font-brand);
  font-size: 1.4rem;
  line-height: 1;
}
.brand {
  font-family: var(--font-brand);
  font-size: 1.5rem;
  letter-spacing: 0.12em;
  color: var(--c-ink);
}

h1 {
  margin: var(--space-1) 0 0;
  font-family: var(--font-body);
  font-size: 1.5rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--c-ink);
}
.lead {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.8;
  color: var(--c-ink-soft);
}

.points {
  margin: 0;
  padding: var(--space-3) var(--space-4);
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
.points li {
  display: flex;
  gap: 0.6rem;
  font-size: 0.88rem;
  line-height: 1.75;
  color: var(--c-ink);
}
.dot {
  flex: 0 0 auto;
  width: 0.4rem;
  height: 0.4rem;
  margin-top: 0.55rem;
  border-radius: 50%;
  background: var(--c-accent);
}

.agree {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  cursor: pointer;
  transition:
    border-color 120ms ease,
    background 120ms ease;
}
.agree.on {
  border-color: var(--c-accent);
  background: var(--c-accent-soft);
}
.agree input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.box {
  flex: 0 0 auto;
  width: 1.15rem;
  height: 1.15rem;
  margin-top: 0.15rem;
  display: grid;
  place-items: center;
  border: 1px solid var(--c-line-strong);
  border-radius: 4px;
  background: var(--c-bg);
  color: var(--c-surface);
}
.agree.on .box {
  background: var(--c-accent);
  border-color: var(--c-accent);
}
.txt {
  font-size: 0.85rem;
  line-height: 1.7;
  color: var(--c-ink);
}

.links {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
}
.link {
  border: 0;
  background: none;
  padding: 0.2rem 0.1rem;
  cursor: pointer;
  font-size: 0.85rem;
  color: var(--c-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.sep {
  color: var(--c-ink-faint);
  font-size: 0.8rem;
}

.notice {
  margin: 0;
  font-size: 0.82rem;
  color: var(--c-danger);
  text-align: center;
}

.primary {
  min-height: 3rem;
  border: 1px solid var(--c-accent);
  border-radius: var(--radius-s);
  background: var(--c-accent);
  color: var(--c-surface);
  font-size: 1rem;
  letter-spacing: 0.06em;
  cursor: pointer;
}
.primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.decline {
  border: 0;
  background: none;
  padding: var(--space-1);
  cursor: pointer;
  font-size: 0.8rem;
  color: var(--c-ink-faint);
}
</style>
