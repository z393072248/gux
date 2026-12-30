import { ChoiceOption } from '../types/curriculum';

const ORDINALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

/**
 * V2.4.4：把选项标签组织成中文朗读文本。
 * 只读“第几个 + 选项内容”，不读合法答案，也不泄露正确项。
 */
export function buildChoiceOptionsSpeech(options: Array<Pick<ChoiceOption, 'label'>>): string {
  if (!options.length) return '';
  const parts = options.map((option, index) => {
    const label = (option.label || '').replace(/\*\*/g, '').trim();
    return `选项${ORDINALS[index] ?? index + 1}，${label}`;
  });
  return `请听选项。${parts.join('。')}。`;
}