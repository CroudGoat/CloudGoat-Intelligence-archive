import type { Language, TagDefinition } from '../types/archive';

/**
 * Curated bilingual tag vocabulary used across articles, filtering, and search.
 * Using canonical slug IDs prevents tag drift and keeps EN/JA labels synchronized.
 */
export const TAG_REGISTRY: Record<string, TagDefinition> = {
  architecture: {
    id: 'architecture',
    labels: { en: 'Architecture', ja: 'アーキテクチャ' },
  },
  'self-attention': {
    id: 'self-attention',
    labels: { en: 'Self-Attention', ja: '自己注意' },
  },
  'positional-encoding': {
    id: 'positional-encoding',
    labels: { en: 'Positional Encoding', ja: '位置表現' },
  },
  geometry: {
    id: 'geometry',
    labels: { en: 'Vector Geometry', ja: 'ベクトル幾何' },
  },
  efficiency: {
    id: 'efficiency',
    labels: { en: 'Efficiency', ja: '効率化' },
  },
  'gradient-flow': {
    id: 'gradient-flow',
    labels: { en: 'Gradient Flow', ja: '勾配伝播' },
  },
  'weight-space': {
    id: 'weight-space',
    labels: { en: 'Weight Space', ja: '重み空間' },
  },
  interference: {
    id: 'interference',
    labels: { en: 'Interference', ja: '干渉解消' },
  },
  'tokenizer-free': {
    id: 'tokenizer-free',
    labels: { en: 'Tokenizer-free', ja: 'トークナイザーレス' },
  },
  hierarchy: {
    id: 'hierarchy',
    labels: { en: 'Hierarchy', ja: '階層構造' },
  },
  multilingual: {
    id: 'multilingual',
    labels: { en: 'Multilingual', ja: '多言語' },
  },
  entropy: {
    id: 'entropy',
    labels: { en: 'Entropy', ja: 'エントロピー' },
  },
  coding: {
    id: 'coding',
    labels: { en: 'Source & Channel Coding', ja: '符号化・圧縮' },
  },
  divergence: {
    id: 'divergence',
    labels: { en: 'Divergence', ja: 'ダイバージェンス' },
  },
  'rate-distortion': {
    id: 'rate-distortion',
    labels: { en: 'Rate-Distortion', ja: 'レート歪み' },
  },
  'statistical-inference': {
    id: 'statistical-inference',
    labels: { en: 'Statistical Inference', ja: '統計・大偏差' },
  },
};

export function getTagLabel(tagId: string, language: Language): string {
  const entry = TAG_REGISTRY[tagId];
  if (entry) return entry.labels[language];
  return tagId
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
