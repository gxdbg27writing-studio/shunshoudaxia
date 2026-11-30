<script setup lang="ts">
/**
 * 手机端顶部导航（v3）：
 * - 左侧：返回 + 主页（子页才出）
 * - 中间：首页出「找功能」输入框，其他页出页面标题
 * - 右侧：设置齿轮（设置页自己不出），设置只走这一处，底栏不再重复
 */
import { useI18n } from 'vue-i18n';
import SearchField from './search-field.vue';
import UiIcon from './ui-icon.vue';

defineProps<{
  title: string;
  showBack?: boolean;
  showHome?: boolean;
  showSearch?: boolean;
  showSettings?: boolean;
  keyword?: string;
}>();

const emit = defineEmits<{
  back: [];
  home: [];
  settings: [];
  'update:keyword': [value: string];
}>();

const { t } = useI18n();
</script>

<template>
  <header class="mtop">
    <div class="mtop-left">
      <!-- 返回 + 主页拼成一颗胶囊，中间一条竖线；单独一个时才用小方块 -->
      <div v-if="showBack && showHome !== false" class="mtop-capsule">
        <button class="mtop-icon" type="button" :aria-label="t('nav.back')" @click="emit('back')">
          <UiIcon name="chevron-left" size="1.15rem" />
        </button>
        <button class="mtop-icon" type="button" :aria-label="t('nav.home')" @click="emit('home')">
          <UiIcon name="house" size="1.15rem" />
        </button>
      </div>
      <button
        v-else-if="showHome !== false"
        class="mtop-icon solo"
        type="button"
        :aria-label="t('nav.home')"
        @click="emit('home')"
      >
        <UiIcon name="house" size="1.15rem" />
      </button>
      <button
        v-else-if="showBack"
        class="mtop-icon solo"
        type="button"
        :aria-label="t('nav.back')"
        @click="emit('back')"
      >
        <UiIcon name="chevron-left" size="1.15rem" />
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
    <h1 v-else class="mtop-title">{{ title }}</h1>

    <button
      v-if="showSettings"
      class="mtop-icon solo gear"
      type="button"
      :aria-label="t('nav.settings')"
      @click="emit('settings')"
    >
      <UiIcon name="settings" size="1.15rem" />
    </button>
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
  display: flex;
  align-items: center;
  min-width: 0;
  /* 一级页面没有按钮也占住同样的高度，保证顶栏高度不随页面变化 */
  min-height: 2.4rem;
  justify-self: start;
}

/* 返回 + 主页是一颗胶囊：共用一个外框，中间一条竖线分开 */
.mtop-capsule {
  display: flex;
  align-items: stretch;
  height: 2.4rem;
  border: 1px solid var(--c-line-strong);
  border-radius: 999px;
  background: var(--c-surface);
  overflow: hidden;
}

.mtop-capsule .mtop-icon + .mtop-icon {
  border-left: 1px solid var(--c-line);
}

.mtop-icon {
  flex: 0 0 auto;
  width: 3rem;
  height: 2.4rem;
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  cursor: pointer;
  transition: background 140ms ease;
}
.mtop-icon:hover {
  background: var(--c-accent-soft);
}

/* 只有单个按钮时才自带边框与圆角 */
.mtop-icon.solo {
  width: 2.4rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
}
.mtop-icon.solo:hover {
  border-color: var(--c-accent);
  color: var(--c-accent);
}

.mtop-icon {
  color: var(--c-ink-soft);
}
.mtop-icon:hover {
  color: var(--c-accent);
}

/* 搜索框吃掉中间剩余宽度 */
.mtop-find {
  flex: 1 1 auto;
  min-width: 0;
}

.mtop-title {
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  font-family: var(--font-body);
  font-size: 1.02rem;
  font-weight: 400;
  letter-spacing: 0.14em;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 窄屏（<=23rem，常见 360px 安卓机）：收到最紧，保证标题至少留出四五个字的位置 */
@media (max-width: 23rem) {
  .mtop {
    gap: 0.35rem;
    padding-right: var(--space-2);
  }
  .mtop-left {
    min-height: 2.2rem;
  }
  .mtop-capsule {
    height: 2.2rem;
  }
  .mtop-icon {
    width: 2.7rem;
    height: 2.2rem;
  }
  .mtop-icon.solo {
    width: 2.2rem;
  }
  .mtop-title {
    font-size: 0.95rem;
    letter-spacing: 0.06em;
  }
}
</style>
