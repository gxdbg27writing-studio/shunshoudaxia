/**
 * 华南/广西常见作物模板（可编辑参考，不是法定农技标准）。
 * 首批只放水稻、甘蔗、柑橘、叶菜、玉米；节点日期按播种/移栽日相对偏移。
 */
import type { CropTemplate, TemplateNode } from './types';

export const FARM_TEMPLATES: CropTemplate[] = [
  {
    id: 'rice',
    zh: '水稻',
    en: 'Rice',
    sourceZh: '参考华南双季稻常见农时，按当地农技部门与产品标签调整。',
    sourceEn: 'Reference for common South China rice timing; adjust to local advice and product labels.',
    nodes: [
      { key: 'land', zh: '整地', en: 'Land prep', kind: 'land', offsetDays: -7 },
      { key: 'sow', zh: '播种 / 移栽', en: 'Sow / transplant', kind: 'sow', offsetDays: 0 },
      { key: 'thin', zh: '查苗补苗', en: 'Check seedlings', kind: 'thin', offsetDays: 7 },
      { key: 'fertilize', zh: '追肥', en: 'Top dressing', kind: 'fertilize', offsetDays: 21 },
      { key: 'spray', zh: '打药', en: 'Spray', kind: 'spray', offsetDays: 35 },
      { key: 'harvest', zh: '采收', en: 'Harvest', kind: 'harvest', offsetDays: 110 },
      { key: 'cleanup', zh: '清园', en: 'Clean up', kind: 'cleanup', offsetDays: 120 },
    ],
  },
  {
    id: 'sugarcane',
    zh: '甘蔗',
    en: 'Sugarcane',
    sourceZh: '参考桂南甘蔗春植/秋植常见农时，宿根与品种差异请按当地调整。',
    sourceEn: 'Reference for common Guangxi sugarcane timing; adjust for ratoon and variety.',
    nodes: [
      { key: 'land', zh: '整地', en: 'Land prep', kind: 'land', offsetDays: -10 },
      { key: 'sow', zh: '下种', en: 'Plant', kind: 'sow', offsetDays: 0 },
      { key: 'thin', zh: '查苗补苗', en: 'Check seedlings', kind: 'thin', offsetDays: 20 },
      { key: 'fertilize', zh: '追肥', en: 'Top dressing', kind: 'fertilize', offsetDays: 60 },
      { key: 'spray', zh: '打药', en: 'Spray', kind: 'spray', offsetDays: 120 },
      { key: 'harvest', zh: '采收', en: 'Harvest', kind: 'harvest', offsetDays: 300 },
      { key: 'cleanup', zh: '清园', en: 'Clean up', kind: 'cleanup', offsetDays: 315 },
    ],
  },
  {
    id: 'citrus',
    zh: '柑橘',
    en: 'Citrus',
    sourceZh: '参考广西柑橘周年管理常见节点，品种与树龄差异请按当地调整。',
    sourceEn: 'Reference for common Guangxi citrus care; adjust for variety and tree age.',
    nodes: [
      { key: 'land', zh: '整地', en: 'Land prep', kind: 'land', offsetDays: -14 },
      { key: 'sow', zh: '定植', en: 'Plant out', kind: 'sow', offsetDays: 0 },
      { key: 'thin', zh: '查苗补苗', en: 'Check seedlings', kind: 'thin', offsetDays: 14 },
      { key: 'fertilize', zh: '追肥', en: 'Top dressing', kind: 'fertilize', offsetDays: 30 },
      { key: 'spray', zh: '打药', en: 'Spray', kind: 'spray', offsetDays: 60 },
      { key: 'harvest', zh: '采收', en: 'Harvest', kind: 'harvest', offsetDays: 240 },
      { key: 'cleanup', zh: '清园', en: 'Clean up', kind: 'cleanup', offsetDays: 255 },
    ],
  },
  {
    id: 'leafy',
    zh: '叶菜',
    en: 'Leafy greens',
    sourceZh: '参考华南叶菜短周期种植，播期与品种差异请按当地调整。',
    sourceEn: 'Reference for short-cycle South China leafy greens; adjust for sowing date and variety.',
    nodes: [
      { key: 'land', zh: '整地', en: 'Land prep', kind: 'land', offsetDays: -3 },
      { key: 'sow', zh: '播种', en: 'Sow', kind: 'sow', offsetDays: 0 },
      { key: 'thin', zh: '间苗', en: 'Thin out', kind: 'thin', offsetDays: 10 },
      { key: 'fertilize', zh: '追肥', en: 'Top dressing', kind: 'fertilize', offsetDays: 18 },
      { key: 'spray', zh: '打药', en: 'Spray', kind: 'spray', offsetDays: 25 },
      { key: 'harvest', zh: '采收', en: 'Harvest', kind: 'harvest', offsetDays: 35 },
      { key: 'cleanup', zh: '清园', en: 'Clean up', kind: 'cleanup', offsetDays: 40 },
    ],
  },
  {
    id: 'corn',
    zh: '玉米',
    en: 'Corn',
    sourceZh: '参考华南甜玉米/糯玉米常见农时，品种与播期差异请按当地调整。',
    sourceEn: 'Reference for common South China corn timing; adjust for variety and sowing date.',
    nodes: [
      { key: 'land', zh: '整地', en: 'Land prep', kind: 'land', offsetDays: -5 },
      { key: 'sow', zh: '播种', en: 'Sow', kind: 'sow', offsetDays: 0 },
      { key: 'thin', zh: '查苗补苗', en: 'Check seedlings', kind: 'thin', offsetDays: 10 },
      { key: 'fertilize', zh: '追肥', en: 'Top dressing', kind: 'fertilize', offsetDays: 25 },
      { key: 'spray', zh: '打药', en: 'Spray', kind: 'spray', offsetDays: 40 },
      { key: 'harvest', zh: '采收', en: 'Harvest', kind: 'harvest', offsetDays: 95 },
      { key: 'cleanup', zh: '清园', en: 'Clean up', kind: 'cleanup', offsetDays: 105 },
    ],
  },
];

export function findTemplate(id: string): CropTemplate | undefined {
  return FARM_TEMPLATES.find((t) => t.id === id);
}

export function templateCrop(template: CropTemplate, locale = 'zh-CN'): string {
  return locale === 'en' ? template.en : template.zh;
}

export function templateSource(template: CropTemplate, locale = 'zh-CN'): string {
  return locale === 'en' ? template.sourceEn : template.sourceZh;
}

export function templateNodeName(node: TemplateNode, locale = 'zh-CN'): string {
  return locale === 'en' ? node.en : node.zh;
}
