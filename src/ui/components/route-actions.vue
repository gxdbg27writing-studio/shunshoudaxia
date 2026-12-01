<script setup lang="ts">
/** 返回 / 主页胶囊按钮组：手机顶栏和平板路由条共用，保证两处交互一致。 */
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import UiIcon from './ui-icon.vue';

const props = defineProps<{
  showBack?: boolean;
  showHome?: boolean;
}>();
const emit = defineEmits<{ back: []; home: [] }>();
const { t } = useI18n();

/** 两颗时左右两端才有半圆；单颗时两端都有半圆，图标保持几何中心 */
const actionCount = computed(() => Number(Boolean(props.showBack)) + Number(Boolean(props.showHome)));
</script>

<template>
  <div v-if="actionCount > 0" class="route-actions" :data-count="actionCount">
    <button
      v-if="showBack"
      class="route-cell route-cell--back"
      type="button"
      :aria-label="t('nav.back')"
      @click="emit('back')"
    >
      <UiIcon name="chevron-left" size="1.15rem" />
    </button>
    <button
      v-if="showHome"
      class="route-cell route-cell--home"
      type="button"
      :aria-label="t('nav.home')"
      @click="emit('home')"
    >
      <UiIcon name="house" size="1.15rem" />
    </button>
  </div>
</template>

<style scoped>
/* 返回 + 首页合成一颗胶囊：外圈一条边框，左右两端半圆，中间一条分隔线 */
.route-actions {
  display: inline-flex;
  align-items: stretch;
  height: 2.5rem;
  border: 1px solid var(--c-line-strong);
  border-radius: 999px;
  background: var(--c-surface);
  overflow: hidden;
}

/* 每格 3rem × 2.5rem；图标按圆角外的可视区相对居中 */
.route-cell {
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
.route-actions[data-count='2'] .route-cell--back {
  padding-left: 12px;
  padding-right: 6px;
}
.route-actions[data-count='2'] .route-cell--home {
  padding-left: 6px;
  padding-right: 12px;
}

.route-cell + .route-cell {
  border-left: 1px solid var(--c-line);
}
.route-cell:hover {
  background: var(--c-accent-soft);
  color: var(--c-accent);
}
.route-cell:active {
  background: var(--c-surface-2);
}

/* 窄屏（<=23rem，常见 360px 安卓机）：格子略收，整体仍比方形宽 */
@media (max-width: 23rem) {
  .route-actions {
    height: 2.3rem;
  }
  .route-cell {
    flex-basis: 2.7rem;
    width: 2.7rem;
  }
}
</style>
