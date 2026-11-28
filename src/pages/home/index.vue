<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { kv, StorageKeys } from '../../platform/storage/kv';
import InstallHint from '../../ui/components/install-hint.vue';

interface MenuItem {
  id: string;
  route?: string;
  glyph: string;
  zh: string;
  en: string;
  zhDesc: string;
  enDesc: string;
  ready?: boolean;
}

const MENU: MenuItem[] = [
  { id: 'shelf', route: '/shelf', glyph: '日', zh: '商品日期', en: 'Product dates', zhDesc: '保质期与临期计算', enDesc: 'Shelf life & expiry', ready: true },
  { id: 'unit', glyph: '秤', zh: '单位换算', en: 'Unit converter', zhDesc: '长度重量体积互转', enDesc: 'Length, weight, volume' },
  { id: 'image', glyph: '图', zh: '图片压缩', en: 'Image compress', zhDesc: '压到指定大小', enDesc: 'Shrink to a target size' },
  { id: 'convert', glyph: '换', zh: '格式转换', en: 'Format convert', zhDesc: '图片文档互转', enDesc: 'Swap image & doc formats' },
  { id: 'translate', glyph: '译', zh: '语言翻译', en: 'Translate', zhDesc: '整段文字互译', enDesc: 'Paragraph translation' },
  { id: 'calendar', glyph: '历', zh: '万年历', en: 'Calendar', zhDesc: '农历节气与节假日', enDesc: 'Lunar dates & holidays' },
  { id: 'notes', glyph: '记', zh: '记事本', en: 'Notes', zhDesc: '随手记几笔', enDesc: 'Quick notes' },
  { id: 'reminder', glyph: '铃', zh: '日期提醒', en: 'Reminders', zhDesc: '快到期时提醒', enDesc: 'Nudge before due' },
];

const router = useRouter();
const { t, locale } = useI18n();
const keyword = ref('');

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

const lastAction = computed(() =>
  kv.get<{ text: string; at: string } | null>(StorageKeys.lastAction, null),
);

function open(item: MenuItem) {
  if (item.route) router.push(item.route);
}
</script>

<template>
  <section class="home">
    <InstallHint />
    <p v-if="lastAction" class="last">
      <span class="dot" />
      {{ t('home.lastAction') }}：{{ lastAction.text }} · {{ lastAction.at }}
    </p>
    <p v-else class="last muted">{{ t('home.noRecord') }}</p>

    <label class="search">
      <input v-model="keyword" type="search" :placeholder="t('home.search')" />
    </label>

    <section v-if="ready.length" class="group">
      <h2 class="group-title"><span class="tick" />{{ t('home.sectionReady') }}</h2>
      <ul class="grid ready">
        <li v-for="item in ready" :key="item.id">
          <button class="card" type="button" @click="open(item)">
            <span class="glyph">{{ item.glyph }}</span>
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
          <button class="card off" type="button" disabled>
            <span class="glyph">{{ item.glyph }}</span>
            <span class="text">
              <span class="label">{{ isZh ? item.zh : item.en }}</span>
              <span class="desc">{{ isZh ? item.zhDesc : item.enDesc }}</span>
            </span>
            <span class="soon">{{ t('common.comingSoon') }}</span>
          </button>
        </li>
      </ul>
    </section>

    <p v-if="!filtered.length" class="empty">{{ t('home.empty') }}</p>
  </section>
</template>

<style scoped>
.home { display: flex; flex-direction: column; gap: var(--space-4); }

.last {
  display: flex; align-items: center; gap: var(--space-2);
  margin: 0; font-size: 0.85rem; color: var(--c-ink-soft);
  overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
}
.last.muted { color: var(--c-ink-faint); }
.dot { width: 6px; height: 6px; border-radius: 50%; background: var(--c-accent); flex: 0 0 auto; }

.search input {
  width: 100%; min-height: 2.75rem; padding: 0 var(--space-3);
  border: 1px solid var(--c-line); border-radius: var(--radius-m);
  background: var(--c-surface); font-size: 0.95rem;
}

/* 分组标题：细竖条 + 小标题，参考作业端首页的分区样式 */
.group { display: flex; flex-direction: column; gap: var(--space-2); }

.group-title {
  display: flex; align-items: center; gap: 0.5rem;
  margin: 0; font-size: 0.85rem; font-weight: 500; letter-spacing: 0.06em;
  color: var(--c-ink-soft);
}
.tick { width: 3px; height: 0.95rem; border-radius: 1px; background: var(--c-accent); flex: 0 0 auto; }
.tick.dim { background: var(--c-ink-faint); }

.grid {
  list-style: none; margin: 0; padding: 0;
  display: grid; gap: var(--space-3);
  grid-template-columns: repeat(2, 1fr);
}

.card {
  width: 100%; height: 100%; min-height: 8.5rem; padding: var(--space-3);
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 0.55rem; position: relative;
  border: 1px solid var(--c-line); border-radius: var(--radius-m);
  background: var(--c-surface); box-shadow: var(--shadow-1);
  cursor: pointer; transition: transform 120ms ease, box-shadow 120ms ease, border-color 120ms ease;
}
.card:hover:not(:disabled) { transform: translateY(-2px); box-shadow: var(--shadow-2); border-color: var(--c-line-strong); }
.card.off { cursor: default; opacity: 0.6; }

.glyph {
  width: 2.75rem; height: 2.75rem; display: grid; place-items: center;
  border-radius: var(--radius-s); background: var(--c-accent-soft); color: var(--c-accent);
  font-family: var(--font-body); font-size: 1.3rem; line-height: 1;
}
.card.off .glyph { background: var(--c-bg); color: var(--c-ink-faint); }

.text { display: flex; flex-direction: column; align-items: center; gap: 0.2rem; text-align: center; }
.label { font-size: 0.95rem; color: var(--c-ink); letter-spacing: 0.02em; }
.desc { font-size: 0.72rem; color: var(--c-ink-faint); line-height: 1.4; }

.soon {
  position: absolute; top: 0.5rem; right: 0.55rem;
  font-size: 0.65rem; color: var(--c-ink-faint);
}

.empty { margin: 0; padding: var(--space-4); text-align: center; font-size: 0.85rem; color: var(--c-ink-faint); }

@media (min-width: 44rem) {
  .grid { grid-template-columns: repeat(4, 1fr); }
  .card { min-height: 9rem; }

  /* 可用工具常常只有一两件，横排卡片比空一整行好看 */
  .grid.ready { grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); }
  .grid.ready li { max-width: 24rem; }
  .grid.ready .card {
    min-height: 5.6rem; flex-direction: row; justify-content: flex-start;
    gap: var(--space-3); padding: var(--space-3) var(--space-4);
  }
  .grid.ready .text { align-items: flex-start; text-align: left; }
}
</style>

