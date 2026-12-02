<script setup lang="ts">
/**
 * 图标组件：Lucide SVG 用 ?raw 内联，stroke 走 currentColor，
 * 颜色跟着父级文字色变，深底浅底都能用。
 * 新增图标：svg 放进 src/assets/icons，在 REGISTRY 登记 key。
 */
import arrowLeft from '../../assets/icons/arrow-left.svg?raw';
import arrowLeftRight from '../../assets/icons/arrow-left-right.svg?raw';
import bell from '../../assets/icons/bell.svg?raw';
import calendar from '../../assets/icons/calendar.svg?raw';
import calendarDays from '../../assets/icons/calendar-days.svg?raw';
import check from '../../assets/icons/check.svg?raw';
import chevronDown from '../../assets/icons/chevron-down.svg?raw';
import chevronLeft from '../../assets/icons/chevron-left.svg?raw';
import chevronRight from '../../assets/icons/chevron-right.svg?raw';
import chevronUp from '../../assets/icons/chevron-up.svg?raw';
import house from '../../assets/icons/house.svg?raw';
import image from '../../assets/icons/image.svg?raw';
import languages from '../../assets/icons/languages.svg?raw';
import mic from '../../assets/icons/mic.svg?raw';
import minus from '../../assets/icons/minus.svg?raw';
import notebookPen from '../../assets/icons/notebook-pen.svg?raw';
import plus from '../../assets/icons/plus.svg?raw';
import scale from '../../assets/icons/scale.svg?raw';
import search from '../../assets/icons/search.svg?raw';
import settings from '../../assets/icons/settings.svg?raw';
import trash from '../../assets/icons/trash-2.svg?raw';
import x from '../../assets/icons/x.svg?raw';
import aLargeSmall from '../../assets/icons/a-large-small.svg?raw';
import bookOpen from '../../assets/icons/book-open.svg?raw';
import calendarClock from '../../assets/icons/calendar-clock.svg?raw';
import clipboardPaste from '../../assets/icons/clipboard-paste.svg?raw';
import database from '../../assets/icons/database.svg?raw';
import download from '../../assets/icons/download.svg?raw';
import globe from '../../assets/icons/globe.svg?raw';
import infoIcon from '../../assets/icons/info.svg?raw';
import pencil from '../../assets/icons/pencil.svg?raw';
import ruler from '../../assets/icons/ruler.svg?raw';
import searchX from '../../assets/icons/search-x.svg?raw';
import slidersHorizontal from '../../assets/icons/sliders-horizontal.svg?raw';
import sun from '../../assets/icons/sun.svg?raw';
import tag from '../../assets/icons/tag.svg?raw';
import upload from '../../assets/icons/upload.svg?raw';
import weight from '../../assets/icons/weight.svg?raw';
import circleHelp from '../../assets/icons/circle-help.svg?raw';
import refreshCw from '../../assets/icons/refresh-cw.svg?raw';
import triangleAlert from '../../assets/icons/triangle-alert.svg?raw';

const REGISTRY: Record<string, string> = {
  'arrow-left': arrowLeft,
  'arrow-left-right': arrowLeftRight,
  bell,
  calendar,
  'calendar-days': calendarDays,
  check,
  'chevron-down': chevronDown,
  'chevron-left': chevronLeft,
  'chevron-right': chevronRight,
  'chevron-up': chevronUp,
  house,
  image,
  languages,
  mic,
  minus,
  'notebook-pen': notebookPen,
  plus,
  scale,
  search,
  settings,
  trash,
  x,
  'a-large-small': aLargeSmall,
  'book-open': bookOpen,
  'calendar-clock': calendarClock,
  'clipboard-paste': clipboardPaste,
  database,
  download,
  globe,
  info: infoIcon,
  'circle-help': circleHelp,
  refresh: refreshCw,
  alert: triangleAlert,
  pencil,
  ruler,
  'search-x': searchX,
  'sliders-horizontal': slidersHorizontal,
  sun,
  tag,
  upload,
  weight,
};

defineProps<{ name: string; size?: string }>();

function svgOf(name: string): string {
  return REGISTRY[name] ?? REGISTRY.x;
}
</script>

<template>
  <span
    class="ui-icon"
    :style="{ width: size || '1.35rem', height: size || '1.35rem' }"
    aria-hidden="true"
    v-html="svgOf(name)"
  />
</template>

<style scoped>
.ui-icon {
  display: inline-flex;
  flex: 0 0 auto;
}
.ui-icon :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
