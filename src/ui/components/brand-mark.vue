<script setup lang="ts">
/**
 * 品牌图形标（v2 追加）：矢量「顺手」框标，颜色跟随父级文字色。
 * SVG 以 ?raw 内联，mask 的 id 每次实例化都换一份，避免同页面多枚 logo 互相覆盖。
 */
import raw from '../../assets/brand/logo-mark.svg?raw';

withDefaults(defineProps<{ size?: string }>(), { size: '2.15rem' });

const uid = `bm-${Math.random().toString(36).slice(2, 8)}`;
const html = raw.replace(/notch/g, uid);
</script>

<template>
  <span class="brand-mark" :style="{ width: size, height: size }" aria-hidden="true" v-html="html" />
</template>

<style scoped>
.brand-mark {
  display: inline-block;
  flex: 0 0 auto;
  color: var(--c-accent);
  line-height: 0;
}
.brand-mark :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
