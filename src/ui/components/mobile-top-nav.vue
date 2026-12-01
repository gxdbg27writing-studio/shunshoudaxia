<script setup lang="ts">
/**
 * 手机端顶部导航（v3）：
 * - 左侧：返回 + 主页（子页才出）
 * - 中间：首页出「找功能」输入框，其他页出页面标题
 * 设置入口放在底栏「首页 / 设置」，顶栏不再重复放齿轮。
 */
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SearchField from './search-field.vue';
import UiIcon from './ui-icon.vue';

const props = defineProps<{
  title: string;
  showBack?: boolean;
  showHome?: boolean;
  showSearch?: boolean;
  keyword?: string;
}>();

/** 两颗时左右两端才有半圆；单颗时两端都有半圆，图标保持几何中心 */
const actionCount = computed(() => Number(Boolean(props.showBack)) + Number(Boolean(props.showHome)));

const emit = defineEmits<{
  back: [];
  home: [];
  'update:keyword': [value: string];
}>();

const { t } = useI18n();
</script>

<template>
  <header class="mtop">
    <!-- 返回 / 首页合并成一颗胶囊；两颗时只给最外侧让出圆角 -->
    <div class="mtop-left">
      <div v-if="actionCount > 0" class="mtop-actions" :data-count="actionCount">
        <button
          v-if="showBack"
          class="mtop-cell mtop-cell--back"
          type="button"
          :aria-label="t('nav.back')"
          @click="emit('back')"
        >
          <UiIcon name="chevron-left" size="1.15rem" />
        </button>
        <button
          v-if="showHome"
          class="mtop-cell mtop-cell--home"
          type="button"
          :aria-label="t('nav.home')"
          @click="emit('home')"
        >
          <UiIcon name="house" size="1.15rem" />
        </button>
      </div>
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
    <h1 v-else class="mtop-title">
      <span class="mtop-title__text">{{ title }}</span>
    </h1>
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
  flex: 0 0 auto;
  /* 一级页没有按钮时也占住按钮高度，顶栏不塌、标题不被裁掉 */
  min-height: 2.5rem;
}

/* 返回 + 首页合成一颗胶囊：外圈一条边框，左右两端半圆，中间一条分隔线 */
.mtop-actions {
  display: inline-flex;
  align-items: stretch;
  height: 2.5rem;
  border: 1px solid var(--c-line-strong);
  border-radius: 999px;
  background: var(--c-surface);
  overflow: hidden;
}

/* 每格 3rem × 2.5rem；图标按圆角外的可视区相对居中 */
.mtop-cell {
  flex: 0 0 3rem;
  width: 3rem;
  height: 100%;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--c-ink-soft);
  font: inherit;
  cursor: pointer;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    background 140ms ease,
    color 140ms ease;
}

/* 两颗时只让最外侧那颗避开圆角：返回右让 3px，首页左让 3px */
.mtop-actions[data-count='2'] .mtop-cell--back {
  padding-left: 12px;
  padding-right: 6px;
}
.mtop-actions[data-count='2'] .mtop-cell--home {
  padding-left: 6px;
  padding-right: 12px;
}

.mtop-cell + .mtop-cell {
  border-left: 1px solid var(--c-line);
}
.mtop-cell:hover {
  background: var(--c-accent-soft);
  color: var(--c-accent);
}
.mtop-cell:active {
  background: var(--c-surface-2);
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
  justify-content: center;
  margin: 0;
  max-width: calc(100% - 14rem);
  font-family: var(--font-body);
  font-size: 1.02rem;
  font-weight: 400;
  letter-spacing: 0.14em;
  color: var(--c-ink);
  pointer-events: none;
}

.mtop-title__text {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* 窄屏（<=23rem，常见 360px 安卓机）：格子略收，整体仍比方形宽 */
@media (max-width: 23rem) {
  .mtop {
    gap: 0.35rem;
  }
  .mtop-actions {
    height: 2.3rem;
  }
  .mtop-cell {
    flex-basis: 2.7rem;
    width: 2.7rem;
  }
  .mtop-left {
    min-height: 2.3rem;
  }
  .mtop-title {
    font-size: 0.95rem;
    letter-spacing: 0.06em;
    max-width: calc(100% - 13rem);
  }
}
</style>
