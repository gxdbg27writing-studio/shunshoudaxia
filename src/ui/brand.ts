/**
 * 品牌名的行书化：把正文里出现的「顺手大匣」包进 <span class="brand">，
 * 只让这四个字走行书，整句仍然用行楷。用于 v-html 渲染的提示语。
 * 文本全部来自本项目 i18n 常量，仍然做转义，避免路径之类的内容被当成标签。
 */
const ESC: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ESC[c] ?? c);
}

export function withBrand(text: string, name: string): string {
  if (!text) return '';
  const html = escapeHtml(text);
  if (!name) return html;
  const target = escapeHtml(name);
  return html.split(target).join(`<span class="brand">${target}</span>`);
}
