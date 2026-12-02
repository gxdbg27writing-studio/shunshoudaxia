/**
 * 语音结果插入：保留光标位置，识别文本只进入输入框，不触发提交。
 * 语音组件只负责识别，插入与光标恢复由调用方用这个小工具完成。
 */
export interface InsertedText {
  value: string;
  caret: number;
}

export function insertAtCursor(
  current: string,
  insert: string,
  selectionStart?: number | null,
  selectionEnd?: number | null,
): InsertedText {
  const start = Math.min(Math.max(selectionStart ?? current.length, 0), current.length);
  const end = Math.min(Math.max(selectionEnd ?? start, start), current.length);
  const clean = insert.trim();
  if (!clean) return { value: current, caret: end };
  const needsSpace =
    start > 0 && !/\s$/.test(current.slice(0, start)) && !/^[，。！？、；：,.!?;:]/.test(clean);
  const prefix = needsSpace ? ' ' : '';
  const next = current.slice(0, start) + prefix + clean + current.slice(end);
  return { value: next, caret: start + prefix.length + clean.length };
}

export function restoreCaret(el: HTMLInputElement | HTMLTextAreaElement | null, caret: number): void {
  if (!el) return;
  el.focus();
  try {
    el.setSelectionRange(caret, caret);
  } catch {
    // 某些输入类型不支持 setSelectionRange，忽略即可。
  }
}
