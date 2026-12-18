export const LANGS = [
  { code: 'zh-CN', label: '简体中文' },
  { code: 'en-US', label: '英语' },
  { code: 'id-ID', label: '印度尼西亚语' },
  { code: 'es', label: '西班牙语' },
  { code: 'pt', label: '葡萄牙语' },
  { code: 'fr', label: '法语' },
  { code: 'th', label: '泰语' },
  { code: 'ar', label: '阿拉伯语' },
  { code: 'ru', label: '俄语' },
  { code: 'de', label: '德语' },
  { code: 'it', label: '意大利语' },
  { code: 'ko', label: '韩语' },
  { code: 'km', label: '高棉语' },
  { code: 'ms', label: '马来语' },
  { code: 'vi', label: '越南语' },
] as const;

export type LangCode = (typeof LANGS)[number]['code'] | 'zh-TW';

export const LEGACY_LANG = { code: 'zh-TW', label: '繁體中文' } as const;
