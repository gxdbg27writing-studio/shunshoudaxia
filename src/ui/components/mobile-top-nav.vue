<script setup lang="ts">
/**
 * 手机端顶部导航（v3）：
 * - 左侧：返回 + 主页（子页才出）
 * - 中间：首页出「找功能」输入框，其他页出页面标题
 * 设置入口放在底栏「首页 / 设置」，顶栏不再重复放齿轮。
 */
import { useI18n } from 'vue-i18n';
import SearchField from './search-field.vue';
import UiIcon from './ui-icon.vue';

defineProps<{
  title: string;
  showBack?: boolean;
  showHome?: boolean;
  showSearch?: boolean;
  keyword?: string;
}>();

const emit = defineEmits<{
  back: [];
  home: [];
  'update:keyword': [value: string];
}>();

const { t } = useI18n();
</script>

<template>
  <header class="mtop">
    <!-- 返回 / 首页各自一颗独立圆角按钮，等宽，图标在按钮内居中 -->
    <div class="mtop-left">
      <button
        v-if="showBack"
        class="mtop-btn"
        type="button"
        :aria-label="t('nav.back')"
        @click="emit('back')"
      >
        <UiIcon name="chevron-left" size="1.15rem" />
      </button>
      <button
        v-if="showHome"
        class="mtop-btn"
        type="button"
        :aria-label="t('nav.home')"
        @click="emit('home')"
      >
        <UiIcon name="house" size="1.15rem" />
      </button>
    </div>

    <SearchField
      v-if="showSearch"
      class="mtop-find"
      dense
      :model-value="keyword ?? ''"
      :placeholder="t('home.search')"
      @update:model-value="emit('update:keyword', $event)"
    />
    <!-- 标题以父级为基准绝对居中，不再把左侧按钮宽度算进去 -->
    <h1 v-else class="mtop-title">{{ title }}</h1>
  </header>
</template>

<style scoped>
.mtop {
  /* 顶栏是 .shell 的第一员，不吸顶也不 fixed，内容在它下面滚 */
  position: relative;
  z-index: 15;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: calc(var(--space-2) + env(safe-area-inset-top, 0px)) var(--space-2) var(--space-2)
    calc(var(--space-2) + env(safe-area-inset-left, 0px));
  /* 纸色顶栏：跟页面同底，只在底部压一条细线 */
  background: var(--c-bg);
  color: var(--c-ink);
  border-bottom: 1px solid var(--c-line);
}

.mtop-left {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex: 0 0 auto;
  /* 一级页没有按钮时也占住按钮高度，顶栏不塌、标题不被裁掉 */
  min-height: 2.5rem;
}

/* 独立圆角按钮：等宽等高，图标在按钮范围内居中 */
.mtop-btn {
  width: 2.5rem;
  height: 2.5rem;
  display: grid;
  place-items: center;
  padding: 0;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink-soft);
  cursor: pointer;
  transition:
    border-color 140ms ease,
    color 140ms ease;
}
.mtop-btn:hover {
  border-color: var(--c-accent);
  color: var(--c-accent);
}

/* 搜索框吃掉中间剩余宽度 */
.mtop-find {
  flex: 1 1 auto;
  min-width: 0;
}

/* 标题以顶栏父级为基准绝对居中；左右给按钮区让位，超长省略 */
.mtop-title {
  position: absolute;
  left: 50%;
  top: calc(var(--space-2) + env(safe-area-inset-top, 0px));
  bottom: var(--space-2);
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  margin: 0;
  max-width: calc(100% - 12rem);
  font-family: var(--font-body);
  font-size: 1.02rem;
  font-weight: 400;
  letter-spacing: 0.14em;
  color: var(--c-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  pointer-events: none;
}

/* 窄屏（<=23rem，常见 360px 安卓机）：按钮略小，标题至少留四五个字 */
@media (max-width: 23rem) {
  .mtop {
    gap: 0.35rem;
  }
  .mtop-btn {
    width: 2.3rem;
    height: 2.3rem;
  }
  .mtop-left {
    min-height: 2.3rem;
  }
  .mtop-title {
    font-size: 0.95rem;
    letter-spacing: 0.06em;
    max-width: calc(100% - 10rem);
  }
}
</style>
