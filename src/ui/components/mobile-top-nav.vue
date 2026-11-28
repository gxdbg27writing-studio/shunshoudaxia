/**
 * 移动端自定义顶部导航。
 * 深墨底 + 白色图标：一级页面（首页/设置）只有标题，不放主页键；
 * 工具子页左侧给「返回 + 主页」两个图标。
 * 字号与语言已迁到设置页，这里只留标题与导航按钮，桌面端不渲染本组件。
 */
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import navBack from '../../assets/nav/nav-back.png';
import navTopHome from '../../assets/nav/nav-top-home.png';

defineProps<{
  title: string;
  showBack?: boolean;
  /** 一级页面（首页/设置）不挂主页键：已经在首页了，点了也没意义 */
  showHome?: boolean;
}>();

const emit = defineEmits<{
  back: [];
  home: [];
}>();

const { t } = useI18n();
</script>

<template>
  <header class="mtop">
    <div class="mtop-left">
      <!-- 返回 + 主页拼成一颗胶囊，中间一条竖线；单独一个时才用小方块 -->
      <div v-if="showBack && showHome !== false" class="mtop-capsule">
        <button class="mtop-icon" type="button" :aria-label="t('nav.back')" @click="emit('back')">
          <img :src="navBack" alt="" />
        </button>
        <button class="mtop-icon" type="button" :aria-label="t('nav.home')" @click="emit('home')">
          <img :src="navTopHome" alt="" />
        </button>
      </div>
      <button
        v-else-if="showHome !== false"
        class="mtop-icon solo"
        type="button"
        :aria-label="t('nav.home')"
        @click="emit('home')"
      >
        <img :src="navTopHome" alt="" />
      </button>
      <button
        v-else-if="showBack"
        class="mtop-icon solo"
        type="button"
        :aria-label="t('nav.back')"
        @click="emit('back')"
      >
        <img :src="navBack" alt="" />
      </button>
    </div>

    <h1 class="mtop-title" :class="{ 'has-icons': showBack, 'is-brand': title === t('app.name') }">{{ title }}</h1>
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
  background: var(--c-ink);
  color: #f7f4ec;
  /* 顶栏与页面之间只留一条细分割线 + 极浅投影，不再靠两色硬接 */
  border-bottom: 1px solid rgba(0, 0, 0, 0.32);
  box-shadow: 0 2px 8px rgba(42, 46, 51, 0.10);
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
  border: 1px solid rgba(247, 244, 236, 0.18);
  border-radius: 999px;
  background: rgba(247, 244, 236, 0.06);
  overflow: hidden;
}

.mtop-capsule .mtop-icon + .mtop-icon {
  border-left: 1px solid rgba(247, 244, 236, 0.18);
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
.mtop-icon:hover { background: rgba(247, 244, 236, 0.14); }

/* 只有单个按钮时才自带边框与圆角 */
.mtop-icon.solo {
  width: 2.4rem;
  border: 1px solid rgba(247, 244, 236, 0.16);
  border-radius: var(--radius-s);
  background: rgba(247, 244, 236, 0.06);
}
.mtop-icon.solo:hover { border-color: rgba(247, 244, 236, 0.3); }

.mtop-icon img {
  height: 1.2rem;
  width: auto;
  display: block;
  opacity: 0.94;
}

.mtop-title {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  min-width: 0;
  /* 一级页面没有图标，标题可以占满；子页左右各留一个图标位 */
  max-width: calc(100% - 1rem);
  margin: 0;
  font-family: var(--font-body);
  font-size: 1.02rem;
  font-weight: 400;
  letter-spacing: 0.14em;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  pointer-events: none;
}

.mtop-title.is-brand {
  font-family: var(--font-brand);
  letter-spacing: 0.12em;
}

.mtop-title.has-icons {
  /* 胶囊约 6rem，标题左右各留同样空间，避免压到按钮 */
  max-width: calc(100% - 13rem);
}

/* 窄屏（<=23rem，常见 360px 安卓机）：收到最紧，保证标题至少留出四五个字的位置 */
@media (max-width: 23rem) {
  .mtop {
    gap: 0.35rem;
    padding-right: var(--space-2);
  }
  .mtop-left { min-height: 2.2rem; }
  .mtop-capsule { height: 2.2rem; }
  .mtop-icon {
    width: 2.7rem;
    height: 2.2rem;
  }
  .mtop-icon.solo { width: 2.2rem; }
  .mtop-icon img {
    height: 1.05rem;
  }
  .mtop-title.has-icons { max-width: calc(100% - 12rem); }
  .mtop-title {
    font-size: 0.95rem;
    letter-spacing: 0.06em;
  }
}
</style>


