<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { kv, StorageKeys } from '../../platform/storage/kv';
import { loadRecords, fmtRecordTime } from '../../platform/storage/records';
import InstallHint from '../../ui/components/install-hint.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import EmptyState from '../../ui/components/empty-state.vue';
import GreetingLine from '../../ui/components/greeting-line.vue';
import UiDialog from '../../ui/components/ui-dialog.vue';
import { keyword } from '../../ui/search';

interface MenuItem {
  id: string;
  route?: string;
  icon: string;
  zh: string;
  en: string;
  zhDesc: string;
  enDesc: string;
  ready?: boolean;
}

const MENU: MenuItem[] = [
  {
    id: 'shelf',
    route: '/shelf',
    icon: 'calendar-days',
    zh: '商品日期',
    en: 'Product dates',
    zhDesc: '保质期与临期计算',
    enDesc: 'Shelf life & expiry',
    ready: true,
  },
  {
    id: 'unit',
    route: '/convert',
    icon: 'scale',
    zh: '单位换算',
    en: 'Unit converter',
    zhDesc: '斤两尺寸、日期时间、速度电量、货币',
    enDesc: 'Weight, length, date, speed, power, currency',
    ready: true,
  },
  {
    id: 'notes',
    route: '/notes',
    icon: 'notebook-pen',
    zh: '记事本',
    en: 'Notes',
    zhDesc: '随手记几笔',
    enDesc: 'Quick notes',
    ready: true,
  },
  {
    id: 'farm',
    route: '/farm',
    icon: 'calendar-clock',
    zh: '农事提醒',
    en: 'Farm reminders',
    zhDesc: '作物节点、打药安全间隔',
    enDesc: 'Crop tasks & spray intervals',
    ready: true,
  },
  {
    id: 'image',
    icon: 'image',
    zh: '图片压缩',
    en: 'Image compress',
    zhDesc: '压到指定大小',
    enDesc: 'Shrink to a target size',
  },
  {
    id: 'convert',
    icon: 'arrow-left-right',
    zh: '格式转换',
    en: 'Format convert',
    zhDesc: '图片文档互转',
    enDesc: 'Swap image & doc formats',
  },
  {
    id: 'translate',
    icon: 'languages',
    zh: '语言翻译',
    en: 'Translate',
    zhDesc: '整段文字互译',
    enDesc: 'Paragraph translation',
  },
  {
    id: 'calendar',
    icon: 'calendar',
    zh: '万年历',
    en: 'Calendar',
    zhDesc: '农历节气与节假日',
    enDesc: 'Lunar dates & holidays',
  },
  {
    id: 'reminder',
    icon: 'bell',
    zh: '日期提醒',
    en: 'Reminders',
    zhDesc: '快到期时提醒',
    enDesc: 'Nudge before due',
  },
];

const router = useRouter();
const { t, locale } = useI18n();

const isZh = computed(() => locale.value === 'zh-CN');

const filtered = computed(() => {
  const k = keyword.value.trim().toLowerCase();
  if (!k) return MENU;
  return MENU.filter(
    (m) =>
      m.zh.toLowerCase().includes(k) ||
      m.en.toLowerCase().includes(k) ||
      m.zhDesc.toLowerCase().includes(k) ||
      m.enDesc.toLowerCase().includes(k),
  );
});

const ready = computed(() => filtered.value.filter((m) => m.ready));
const soon = computed(() => filtered.value.filter((m) => !m.ready));

const lastAction = computed(() => {
  const r = loadRecords()[0];
  if (r) return { text: r.text, at: fmtRecordTime(r.at) };
  return kv.get<{ text: string; at: string } | null>(StorageKeys.lastAction, null);
});

function open(item: MenuItem) {
  if (item.route) router.push(item.route);
}

/** 还没开放的功能：点一下弹出说明，讲清楚它是干什么的 */
const soonItem = ref<MenuItem | null>(null);

function openSoon(item: MenuItem) {
  soonItem.value = item;
}
</script>

<template>
  <section class="home">
    <InstallHint />
    <!-- 问候语：手机首页显示一句，桌面已挪到顶部栏（v2-4-4） -->
    <GreetingLine class="home-greeting" />
    <button v-if="lastAction" class="last" type="button" @click="router.push({ name: 'records' })">
      <span class="dot" />
      <span class="last-text">{{ lastAction.text }}</span>
      <span class="last-at">{{ lastAction.at }}</span>
      <UiIcon name="chevron-right" size="0.9rem" />
    </button>
    <p v-else class="last muted">{{ t('home.noRecord') }}</p>

    <section v-if="ready.length" class="group">
      <h2 class="group-title"><span class="tick" />{{ t('home.sectionReady') }}</h2>
      <ul class="grid ready">
        <li v-for="item in ready" :key="item.id">
          <button class="card" type="button" @click="open(item)">
            <span class="glyph"><UiIcon :name="item.icon" size="1.5rem" /></span>
            <span class="text">
              <span class="label">{{ isZh ? item.zh : item.en }}</span>
              <span class="desc">{{ isZh ? item.zhDesc : item.enDesc }}</span>
            </span>
          </button>
        </li>
      </ul>
    </section>

    <section v-if="soon.length" class="group">
      <h2 class="group-title"><span class="tick dim" />{{ t('home.sectionSoon') }}</h2>
      <ul class="grid">
        <li v-for="item in soon" :key="item.id">
          <button class="card off" type="button" @click="openSoon(item)">
            <span class="glyph"><UiIcon :name="item.icon" size="1.5rem" /></span>
            <span class="text">
              <span class="label">{{ isZh ? item.zh : item.en }}</span>
              <span class="desc">{{ isZh ? item.zhDesc : item.enDesc }}</span>
            </span>
            <span class="soon">{{ t('common.comingSoon') }}</span>
          </button>
        </li>
      </ul>
    </section>

    <EmptyState v-if="!filtered.length" kind="search" :text="t('home.empty')" />

    <UiDialog
      :open="Boolean(soonItem)"
      :title="soonItem ? (isZh ? soonItem.zh : soonItem.en) : ''"
      :ok-label="t('common.close')"
      @close="soonItem = null"
    >
      <p class="soon-desc">{{ soonItem ? (isZh ? soonItem.zhDesc : soonItem.enDesc) : '' }}</p>
      <p class="soon-note">{{ t('home.soonNote') }}</p>
    </UiDialog>
  </section>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* 桌面顶栏已经有问候语，首页这边收起来，避免同一句话出现两次 */
.home-greeting {
  display: none;
}
@media (max-width: 43.99rem) {
  .home-greeting {
    display: block;
  }
}

.last {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-size: 0.85rem;
  color: var(--c-ink-soft);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.last {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  font-family: var(--font-body);
  font-size: 0.85rem;
  color: var(--c-ink-soft);
  overflow: hidden;
  white-space: nowrap;
  text-align: left;
}
.last-text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.last-at {
  flex: 0 0 auto;
  font-size: 0.75rem;
  color: var(--c-ink-faint);
}
.last :deep(.ui-icon) {
  flex: 0 0 auto;
  color: var(--c-ink-faint);
}
.last.muted {
  color: var(--c-ink-faint);
  cursor: default;
}
.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--c-accent);
  flex: 0 0 auto;
}

/* 分组标题：细竖条 + 小标题，参考作业端首页的分区样式 */
.group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.group-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 0.85rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  color: var(--c-ink-soft);
}
.tick {
  width: 3px;
  height: 0.95rem;
  border-radius: 1px;
  background: var(--c-accent);
  flex: 0 0 auto;
}
.tick.dim {
  background: var(--c-ink-faint);
}

.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-3);
  grid-template-columns: repeat(2, 1fr);
}

.card {
  width: 100%;
  height: 100%;
  min-height: 8.5rem;
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  position: relative;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  box-shadow: var(--shadow-1);
  cursor: pointer;
  transition:
    transform 120ms ease,
    box-shadow 120ms ease,
    border-color 120ms ease;
}
.card:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: var(--shadow-2);
  border-color: var(--c-line-strong);
}
.card.off {
  cursor: pointer;
  opacity: 0.65;
}
.card.off:hover {
  opacity: 1;
}

.soon-desc {
  margin: 0 0 var(--space-2);
  font-size: 0.92rem;
  color: var(--c-ink);
}
.soon-note {
  margin: 0;
  color: var(--c-ink-faint);
}

.glyph {
  /* 不加底色方块：跟导航图标一致，只留线条图标本身 */
  width: 2.75rem;
  height: 2.75rem;
  display: grid;
  place-items: center;
  color: var(--c-accent);
  font-family: var(--font-body);
  font-size: 1.3rem;
  line-height: 1;
}
.card.off .glyph {
  color: var(--c-ink-faint);
}

.text {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  text-align: center;
}
.label {
  font-size: 0.95rem;
  color: var(--c-ink);
  letter-spacing: 0.02em;
}
.desc {
  font-size: 0.72rem;
  color: var(--c-ink-faint);
  line-height: 1.4;
}

.soon {
  position: absolute;
  top: 0.5rem;
  right: 0.55rem;
  font-size: 0.65rem;
  color: var(--c-ink-faint);
}

/* 手机上卡片两列排；落单的最后一张撑满一行，别留半格空位 */
@media (max-width: 43.99rem) {
  .grid li:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
  .grid li:last-child:nth-child(odd) .card {
    min-height: 5.2rem;
    flex-direction: row;
    justify-content: flex-start;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
  }
  .grid li:last-child:nth-child(odd) .text {
    align-items: flex-start;
    text-align: left;
  }
}

@media (min-width: 44rem) {
  .grid {
    grid-template-columns: repeat(4, 1fr);
  }
  .card {
    min-height: 9rem;
  }

  /* 可用工具常常只有一两件，横排卡片比空一整行好看 */
  .grid.ready {
    grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
  }
  .grid.ready li {
    max-width: 24rem;
  }
  .grid.ready .card {
    min-height: 5.6rem;
    flex-direction: row;
    justify-content: flex-start;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
  }
  .grid.ready .text {
    align-items: flex-start;
    text-align: left;
  }
}
</style>
