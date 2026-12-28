import { useCallback } from 'react';
import { EnglishPhraseBehavior } from '../../types/englishIsland';
import { isLearningPhraseId } from '../../data/englishIsland';
import { useEnglishAudio } from './useEnglishAudio';
import { useEnglishLearning } from './EnglishLearningContext';

/**
 * 播放并只在“自然播完”时记录 heard。
 * 页面加载、预取、渲染、被下一句打断都不会增加短语次数。
 */
export function useEnglishPhraseAudio() {
  const { play } = useEnglishAudio();
  const { recordPhrase } = useEnglishLearning();

  const playPhrase = useCallback(async (
    audioId: string,
    phraseId: string,
    behavior: EnglishPhraseBehavior = 'heard',
    options?: { rate?: number; silentError?: boolean }
  ): Promise<boolean> => {
    const ok = await play(audioId, options);
    if (ok && phraseId && isLearningPhraseId(phraseId)) {
      recordPhrase(phraseId, behavior);
    }
    return ok;
  }, [play, recordPhrase]);

  return { play, playPhrase };
}