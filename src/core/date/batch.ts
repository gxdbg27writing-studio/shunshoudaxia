/**
 * 批量粘贴解析：一行一条，不猜、不静默丢。
 *
 * 支持的写法（名字里的空格不会被切断，因为有日期当锚点）：
 *   苏打饼干 2026-11-20 90天
 *   鲜牛奶 950ml 2026/11/20 21天
 *   火腿肠 2026年11月20日，6个月
 *   吐司 2026-11-20 到期 2026-11-27      ← 同时给生产日与到期日
 *
 * 解析不出来的行原样进 issues，带行号和原因，交给用户改。
 */
import type { RawRow } from './types';
import { parseDate, parseShelf } from './shelf';

export type BatchReason = 'date' | 'shelf' | 'amount' | 'exp' | 'duplicate';

export interface BatchRow {
  /** 原文行号，从 1 开始 */
  line: number;
  raw: string;
  row: RawRow;
}

export interface BatchIssue {
  line: number;
  raw: string;
  reason: BatchReason;
}

export interface BatchResult {
  rows: BatchRow[];
  issues: BatchIssue[];
}

/** 全角数字、各种横线、中文逗号，统统归一 */
export function normalizeLine(input: string): string {
  return input
    .replace(/[\uFF10-\uFF19]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\uFF0D\u2013\u2014\u2500\u2212]/g, '-')
    .replace(/[，、,;；\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const DATE_RE = /\d{4}\s*[-/.年]\s*\d{1,2}\s*[-/.月]\s*\d{1,2}\s*日?/g;
const SHELF_RE =
  /(\d+(?:\.\d+)?)\s*(个小时|小时|个月|月|天|日|星期|周|年|hours?|days?|months?|years?|weeks?|h\b|d\b|w\b)/i;
const EXP_HINT_RE = /(到期|有效期至|保质期至|失效)/;

function toYmd(raw: string): string | null {
  const d = parseDate(normalizeLine(raw));
  if (!d) return null;
  const pad = (n: number) => (n < 10 ? '0' + n : String(n));
  return `${d.y}-${pad(d.m)}-${pad(d.d)}`;
}

function sameRow(a: RawRow, b: RawRow): boolean {
  return (
    (a.name ?? '').trim() === (b.name ?? '').trim() &&
    a.prod === b.prod &&
    (a.shelf ?? '') === (b.shelf ?? '') &&
    (a.exp ?? '') === (b.exp ?? '')
  );
}

/**
 * 解析一行。
 * @param existing 已有清单，用来识别重复；只比"名字 + 生产日 + 保质期/到期"
 */
export function parseLine(
  raw: string,
  line: number,
  existing: RawRow[] = [],
): { ok: true; row: BatchRow } | { ok: false; issue: BatchIssue } {
  const text = normalizeLine(raw);

  const dates: { text: string; index: number }[] = [];
  DATE_RE.lastIndex = 0;
  for (const m of text.matchAll(DATE_RE)) {
    dates.push({ text: m[0], index: m.index ?? 0 });
  }
  if (dates.length === 0) return { ok: false, issue: { line, raw, reason: 'date' } };

  const hasExpHint = EXP_HINT_RE.test(text);
  const first = dates[0];
  const prod = toYmd(first.text);
  if (!prod) return { ok: false, issue: { line, raw, reason: 'date' } };

  // 名字：日期之前的内容，去掉"到期"这类关键词与残留分隔符
  let name = text
    .slice(0, first.index)
    .replace(EXP_HINT_RE, '')
    .replace(/[:：]$/, '')
    .trim();

  // 情况一：给了两个日期且有"到期"字样 → 生产日 + 到期日
  if (hasExpHint && dates.length >= 2) {
    const exp = toYmd(dates[1].text);
    if (!exp) return { ok: false, issue: { line, raw, reason: 'exp' } };
    const row: RawRow = { name, mode: 'exp', prod, exp };
    if (existing.some((e) => sameRow(e, row)))
      return { ok: false, issue: { line, raw, reason: 'duplicate' } };
    return { ok: true, row: { line, raw, row } };
  }

  // 情况二：只说"到期"却只给一个日期 → 缺生产日，无从算总保质期
  if (hasExpHint) return { ok: false, issue: { line, raw, reason: 'exp' } };

  // 情况三：生产日 + 保质期（最常见）
  const tail = text.slice(first.index + first.text.length);
  const head = text.slice(0, first.index);
  const sm = tail.match(SHELF_RE) ?? head.match(SHELF_RE);
  if (!sm) return { ok: false, issue: { line, raw, reason: 'shelf' } };

  const shelfStr = `${sm[1]}${sm[2]}`;
  const shelf = parseShelf(shelfStr);
  if (!shelf || shelf.n <= 0) return { ok: false, issue: { line, raw, reason: 'amount' } };

  // 保质期写在名字里的情形，把它从名字削掉
  if (head.includes(sm[0])) name = name.replace(sm[0], '').trim();
  name = name.replace(/[:：]$/, '').trim();

  const row: RawRow = { name, mode: 'prod', prod, shelf: shelfStr };
  if (existing.some((e) => sameRow(e, row))) return { ok: false, issue: { line, raw, reason: 'duplicate' } };
  return { ok: true, row: { line, raw, row } };
}

/** 解析整段文本：空行与 # 开头的注释直接跳过 */
export function parseBatch(text: string, existing: RawRow[] = []): BatchResult {
  const rows: BatchRow[] = [];
  const issues: BatchIssue[] = [];

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) return;

    const result = parseLine(trimmed, line, [...existing, ...rows.map((r) => r.row)]);
    if (result.ok) rows.push(result.row);
    else issues.push(result.issue);
  });

  return { rows, issues };
}
